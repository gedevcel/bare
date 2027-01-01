const CELLS = 13; // píxeles que se ven a lo ancho de la lupa

// Se ejecuta en la página. Solo mueve la lupa: las capturas, que pesan varios MB, se quedan en el
// service worker, y aquí llegan únicamente los píxeles que hay bajo el ratón.
function start(CELLS) {
  const ID = "bare-color-picker";
  const opened = document.getElementById(ID);
  if (opened) return opened.close(); // segundo clic en el icono: cancelar

  const RADIUS = CELLS * 5;
  const { width: vw, height: vh } = visualViewport; // sin las barras de scroll
  let mouse, hex, clicked;

  // Todo con !important para que el CSS de la página no lo toque.
  const set = (el, name, value) => el.style.setProperty(name, value, "important");
  const add = (parent, tag, css) => {
    const el = document.createElement(tag);
    el.style.cssText = `all: initial; position: fixed; top: 0; left: 0; ${css}`.replace(/;|$/g, " !important;");
    parent.append(el);
    return el;
  };
  const ring = (color) =>
    `0 0 0 1px #0f0f10, 0 0 0 2px #fff, 0 0 0 7px ${color}, 0 0 0 8px #fff, 0 0 0 9px #0f0f10`;

  // Un <dialog> modal queda por encima de todo, incluidos los modales de la página.
  const dialog = add(document.documentElement, "dialog", "width: 100vw; height: 100vh; cursor: none; filter: none");
  dialog.id = ID;
  const lens = add(dialog, "div", `width: ${RADIUS * 2}px; height: ${RADIUS * 2}px; border-radius: 50%; pointer-events: none;
    box-shadow: ${ring("#fff")}; will-change: transform; opacity: 0; transition: opacity .12s, box-shadow .08s`);
  const canvas = add(lens, "canvas", `width: 100%; height: 100%; border-radius: 50%; overflow: clip; image-rendering: pixelated;
    opacity: 0; transition: opacity .15s`);
  // Píxel elegido: doble borde para que se vea sobre cualquier color.
  add(lens, "div", `width: 10px; height: 10px; top: ${RADIUS - 5}px; left: ${RADIUS - 5}px; box-shadow: 0 0 0 1px #fff, 0 0 0 2px #0f0f10`);
  const label = add(dialog, "div", `padding: 5px 10px; border: 1px solid #fff; border-radius: 8px; background: #0f0f10; color: #fff;
    font: 600 13px/1.2 ui-monospace, monospace; white-space: nowrap; pointer-events: none; will-change: transform;
    opacity: 0; transition: opacity .15s`);
  canvas.width = canvas.height = CELLS;
  const ctx = canvas.getContext("2d");

  const place = (el, x, y) => set(el, "transform", `translate(${x}px, ${y}px)`);

  function write(text) {
    label.textContent = text;
    const { offsetWidth: w, offsetHeight: h } = label;
    const { clientX: x, clientY: y } = mouse;
    const gap = RADIUS + 16;
    place(label, Math.min(Math.max(x - w / 2, 1), vw - w - 1), y + gap + h < vh ? y + gap : y - gap - h);
  }

  function copy() {
    const fill = (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      event.clipboardData.setData("text/plain", hex);
    };
    addEventListener("copy", fill, true);
    const done = document.execCommand("copy"); // funciona también en http
    removeEventListener("copy", fill, true);
    return done;
  }

  const port = chrome.runtime.connect();

  function move(event) {
    if (clicked) return;
    mouse = event;
    clicked = event.type === "click";
    place(lens, mouse.clientX - RADIUS, mouse.clientY - RADIUS);
    set(lens, "opacity", 1);
    if (hex) write(hex);
    // En proporción al ancho, para no depender del zoom ni de la pantalla.
    port.postMessage({ x: mouse.clientX / innerWidth, y: mouse.clientY / innerWidth, final: clicked });
  }
  dialog.onmousemove = dialog.onclick = move;

  port.onMessage.addListener(({ pixels, final }) => {
    ctx.putImageData(new ImageData(Uint8ClampedArray.from(pixels), CELLS), 0, 0);
    const center = (pixels.length - 4) / 2;
    hex = "#" + pixels.slice(center, center + 3).map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase();
    set(lens, "box-shadow", ring(hex));
    set(canvas, "opacity", 1);
    set(label, "opacity", 1);
    write(!final ? hex : copy() ? `${hex} copiado` : "No se ha podido copiar");
    if (final) setTimeout(close, 800);
  });
  port.onDisconnect.addListener(close);

  // La captura se hace con esto ya puesto: el velo del <dialog> la oscurecería.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`#${ID}::backdrop { background: none !important }`);
  document.adoptedStyleSheets.push(sheet);

  function close() {
    dialog.close();
  }
  dialog.addEventListener("wheel", (event) => event.preventDefault(), { passive: false });
  addEventListener("resize", close); // la captura ya no encajaría
  dialog.onclose = () => {
    dialog.remove();
    removeEventListener("resize", close);
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet);
    port.disconnect();
  };
  dialog.showModal();
}

// Chrome limita las capturas a 2 por segundo: si se supera, se espera y se repite.
async function capture(windowId, options, tries = 10) {
  try {
    const url = await chrome.tabs.captureVisibleTab(windowId, options);
    return createImageBitmap(await (await fetch(url)).blob());
  } catch (error) {
    if (!tries || !/MAX_CAPTURE/.test(error.message)) throw error;
    await new Promise((done) => setTimeout(done, 300));
    return capture(windowId, options, tries - 1);
  }
}

// Cada lupa abierta. El JPEG llega mucho antes que el PNG y sirve para ir enseñando los píxeles;
// lo que se copia sale siempre del PNG, que tiene los colores exactos.
chrome.runtime.onConnect.addListener((port) => {
  const { windowId } = port.sender.tab;
  const zoom = new OffscreenCanvas(CELLS, CELLS).getContext("2d", { willReadFrequently: true });
  let open = true;
  let shot, exact, last;

  function reply() {
    if (!open || !shot || !last || (last.final && !exact)) return;
    const half = (CELLS - 1) / 2;
    const at = (value, max) => Math.min(Math.floor(value * shot.width), max - 1);
    zoom.fillStyle = "#0f0f10"; // fuera de la página
    zoom.fillRect(0, 0, CELLS, CELLS);
    zoom.drawImage(shot, half - at(last.x, shot.width), half - at(last.y, shot.height));
    port.postMessage({ pixels: [...zoom.getImageData(0, 0, CELLS, CELLS).data], final: last.final });
  }

  port.onDisconnect.addListener(() => (open = false));
  port.onMessage.addListener((message) => {
    last = message;
    reply();
  });

  const load = async (options, isExact) => {
    const image = await capture(windowId, options);
    if (exact) return;
    shot = image;
    exact = isExact;
    reply();
  };
  load({ format: "jpeg", quality: 90 }, false).catch(() => {});
  load({ format: "png" }, true).catch(() => port.disconnect());
});

chrome.action.onClicked.addListener(({ id }) => {
  chrome.scripting.executeScript({ target: { tabId: id }, func: start, args: [CELLS], injectImmediately: true }).catch(() => {
    // chrome://, Web Store...: icono en gris y el motivo al pasar el ratón, hasta cambiar de página.
    chrome.action.disable(id).catch(() => {});
    chrome.action.setTitle({ tabId: id, title: "Chrome no permite copiar colores en esta página" }).catch(() => {});
  });
});
