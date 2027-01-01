// offscreen.js keeps each tab's level: this worker can be killed at any time.
// If the offscreen document doesn't exist, nobody answers and sendMessage rejects.
const send = (msg) => chrome.runtime.sendMessage(msg).catch(() => {});

// Chrome's badge is large and can't be moved, so the level is drawn in the corner of the icon.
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
  const title = level > 1 ? `Volume: x${level}` : chrome.runtime.getManifest().action.default_title;
  const icon = level > 1 ? await draw(`x${level}`) : { path: "icon.png" };
  // These reject if the tab is already closed, which is fine.
  chrome.action.setIcon({ tabId, ...icon }).catch(() => {});
  chrome.action.setTitle({ tabId, title }).catch(() => {});
  chrome.action.setBadgeText({ tabId, text: level ? "" : "×" }).catch(() => {}); // × = can't be captured
}

async function capture(id) {
  const stream = await chrome.tabCapture.getMediaStreamId({ targetTabId: id });
  if (!(await chrome.offscreen.hasDocument())) {
    await chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: ["USER_MEDIA"],
      justification: "Boost the tab's volume",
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

// Queued, so that quick clicks don't step on each other.
let queue = Promise.resolve();
chrome.action.onClicked.addListener(({ id }) => {
  queue = queue.then(() => boost(id));
});

// Chrome resets the icon on navigation, but the boost stays active.
chrome.tabs.onUpdated.addListener(async (id, { status }) => {
  if (!status) return;
  const state = await send({ id });
  if (state) show(id, state.level);
});
