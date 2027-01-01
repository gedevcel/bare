// El nivel de cada pestaña lo guarda offscreen.js: este worker puede morir en cualquier momento.
// Si el documento offscreen no existe, nadie responde y sendMessage falla.
const send = (msg) => chrome.runtime.sendMessage(msg).catch(() => {});

// El badge de Chrome es grande y no se puede mover: el nivel se dibuja en la esquina del icono.
async function draw(text) {
  const image = await createImageBitmap(await (await fetch("icon.png")).blob());
  const imageData = {};
  for (const size of [16, 32]) {
    const ctx = new OffscreenCanvas(size, size).getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0, size, size);
    ctx.font = `bold ${size / 2}px sans-serif`;
    const w = Math.ceil(ctx.measureText(text).width + size / 8);
    const h = size / 2;
    const border = size / 16;
    const box = (color, extra) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(size - w - extra, size - h - extra, w + extra, h + extra, size / 8);
      ctx.fill();
    };
    box("#0f0f10", border);
    box("#fff", 0);
    ctx.fillStyle = "#0f0f10";
    ctx.textAlign = "center";
    ctx.fillText(text, size - w / 2, size - size / 14);
    imageData[size] = ctx.getImageData(0, 0, size, size);
  }
  return { imageData };
}

async function show(tabId, level) {
  const title = level > 1 ? `Volumen: x${level}` : chrome.runtime.getManifest().action.default_title;
  const icon = level > 1 ? await draw(`x${level}`) : { path: "icon.png" };
  // Fallan si la pestaña ya se ha cerrado: da igual.
  chrome.action.setIcon({ tabId, ...icon }).catch(() => {});
  chrome.action.setTitle({ tabId, title }).catch(() => {});
  chrome.action.setBadgeText({ tabId, text: level ? "" : "×" }).catch(() => {}); // × = no se puede capturar
}

async function capture(id) {
  const stream = await chrome.tabCapture.getMediaStreamId({ targetTabId: id });
  if (!(await chrome.offscreen.hasDocument())) {
    await chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: ["USER_MEDIA"],
      justification: "Subir el volumen de la pestaña",
    });
  }
  return send({ id, stream });
}

async function boost(id) {
  try {
    const { level, idle } = (await send({ id, next: true })) ?? (await capture(id));
    await show(id, level);
    if (idle) await chrome.offscreen.closeDocument();
  } catch {
    await show(id);
  }
}

// En cola, para que varios clics rápidos no se pisen.
let queue = Promise.resolve();
chrome.action.onClicked.addListener(({ id }) => {
  queue = queue.then(() => boost(id));
});

// Chrome restablece el icono al navegar, pero el boost sigue activo.
chrome.tabs.onUpdated.addListener(async (id, { status }) => {
  if (!status) return;
  const state = await send({ id });
  if (state) show(id, state.level);
});
