// Runs in the page.
function start() {
  if (globalThis.bareFont) return globalThis.bareFont(); // second click on the icon: cancel

  const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|math|emoji|system-ui|ui-[a-z-]+)$/;
  const ctx = document.createElement("canvas").getContext("2d");
  let mouse, name, done;

  // Everything is !important so the page's CSS can't touch it.
  const set = (el, prop, value) => el.style.setProperty(prop, value, "important");
  const add = (parent, tag, css) => {
    const el = document.createElement(tag);
    el.style.cssText = `all: initial; pointer-events: none; ${css}`.replace(/;|$/g, " !important;");
    parent.append(el);
    return el;
  };

  // As a popover it sits above everything, without blocking the mouse.
  const layer = add(document.documentElement, "div", "position: fixed; inset: 0; filter: none");
  const box = add(layer, "div", "position: fixed; border-radius: 4px; box-shadow: 0 0 0 1px #0f0f10, 0 0 0 3px #34d399; opacity: 0");
  const label = add(layer, "div", `position: fixed; top: 0; left: 0; padding: 5px 10px; border: 1px solid #fff; border-radius: 8px;
    background: #0f0f10; color: #fff; font: 600 13px/1.2 system-ui, sans-serif; white-space: nowrap; opacity: 0; transition: opacity .12s`);
  const title = add(label, "span", "color: #fff; font: inherit");
  const detail = add(label, "span", "color: #9a9a9a; font: inherit; font-weight: 400; margin-left: 8px");
  layer.popover = "manual";
  layer.showPopover();

  const sheet = new CSSStyleSheet();
  sheet.replaceSync("* { cursor: crosshair !important }");
  document.adoptedStyleSheets.push(sheet);

  // The first font in the list that exists and has these letters: otherwise the text measures the same
  // as with the fallback. Two fallbacks are tried, in case the font is the same as one of them.
  function usedFont({ fontFamily, fontStyle, fontWeight }, text) {
    const letters = text.match(/\p{L}+/u)?.[0] ?? text; // even fonts without these letters have a space
    const width = (family) => {
      ctx.font = `${fontStyle} ${fontWeight} 72px ${family}`;
      return ctx.measureText(letters).width;
    };
    const found = fontFamily.match(/"[^"]*"|[^\s,][^,]*/g).find((family) =>
      GENERIC.test(family) || ["monospace", "serif"].some((spare) => width(`${family}, ${spare}`) !== width(spare)));
    return (found ?? "Default font")
      .replaceAll('"', "")
      .replace(/^__(.+)_[0-9a-f]{6}$/, (_, real) => real.replaceAll("_", " ")); // Next.js: __Open_Sans_a1b2c3
  }

  // The text right under the cursor, even with a transparent link on top.
  function textAt(x, y, scope = document) {
    for (const el of scope.elementsFromPoint(x, y)) {
      const shadow = el instanceof HTMLElement && chrome.dom.openOrClosedShadowRoot(el);
      if (shadow && shadow !== scope && el.getRootNode() === scope && !/^(INPUT|TEXTAREA)$/.test(el.tagName)) {
        const inside = textAt(x, y, shadow);
        if (inside) return inside;
      }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return { el, text: el.value || el.placeholder || "a" };
      for (const node of el.childNodes) {
        if (node.nodeType !== 3 || !node.data.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects())
          if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return { el, text: node.data.trim().slice(0, 50) };
      }
    }
  }

  function place() {
    const { width: vw, height: vh } = visualViewport;
    const { offsetWidth: w, offsetHeight: h } = label;
    const { clientX: x, clientY: y } = mouse;
    const top = y + 20 + h < vh ? y + 20 : y - 12 - h;
    set(label, "transform", `translate(${Math.min(Math.max(x - w / 2, 1), vw - w - 1)}px, ${top}px)`);
  }

  function update() {
    if (done || !mouse) return;
    const found = textAt(mouse.clientX, mouse.clientY);
    if (found) {
      const style = getComputedStyle(found.el);
      name = usedFont(style, found.text);
      title.textContent = name;
      detail.textContent = `${+parseFloat(style.fontSize).toFixed(1)}px · ${style.fontWeight}`;
      const { left, top, width, height } = found.el.getBoundingClientRect();
      for (const [prop, value] of Object.entries({ left: left - 3, top: top - 3, width: width + 6, height: height + 6 }))
        set(box, prop, `${value}px`);
    } else if (!name) title.textContent = "Hover over some text";
    set(box, "opacity", found ? 1 : 0);
    set(label, "opacity", found || !name ? 1 : 0.5); // dimmed: it belongs to the last text
    place();
  }

  function copy() {
    const fill = (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      event.clipboardData.setData("text/plain", name);
    };
    addEventListener("copy", fill, true);
    const ok = document.execCommand("copy"); // also works on http
    removeEventListener("copy", fill, true);
    return ok;
  }

  // No click reaches the page: links don't open and buttons aren't pressed.
  function block(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type !== "click" || done) return;
    mouse = event;
    update();
    if (!name) return;
    done = true;
    detail.textContent = copy() ? "copied" : "couldn't copy";
    place();
    setTimeout(close, 800);
  }
  const move = (event) => {
    mouse = event;
    update();
  };
  const key = (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    close();
  };

  const listeners = { mousemove: move, scroll: update, keydown: key };
  for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "auxclick"]) listeners[type] = block;
  for (const type in listeners) addEventListener(type, listeners[type], { capture: true, passive: false });

  function close() {
    for (const type in listeners) removeEventListener(type, listeners[type], true);
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet);
    layer.remove();
    globalThis.bareFont = null;
  }
  globalThis.bareFont = close;
}

chrome.action.onClicked.addListener(({ id }) => {
  chrome.scripting.executeScript({ target: { tabId: id }, func: start, injectImmediately: true }).catch(() => {
    // chrome://, Web Store...: gray icon with the reason on hover, until the page changes.
    chrome.action.disable(id).catch(() => {});
    chrome.action.setTitle({ tabId: id, title: "Chrome doesn't allow identifying fonts on this page" }).catch(() => {});
  });
});
