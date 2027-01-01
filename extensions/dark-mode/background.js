// Solo actúa en las webs donde se ha pulsado: se registran una a una y se guardan en storage.
const script = (host) => ({
  id: host,
  matches: [`*://${host}/*`],
  js: ["dark.js"],
  css: ["cover.css"],
  allFrames: true,
  runAt: "document_start",
});

const isOn = async (host) => (await chrome.storage.local.get(host))[host] === true;

const run = (tabId) =>
  chrome.scripting.executeScript({ target: { tabId, allFrames: true }, files: ["dark.js"], injectImmediately: true });

// Punto verde. Chrome lo quita al navegar, así que cada página avisa al cargar.
const icon = (tabId, on) =>
  chrome.action.setIcon({ tabId, path: on ? "icon-on.png" : "icon.png" }).catch(() => {});

// chrome://, Web Store, páginas de error...: icono en gris y el motivo al pasar el ratón.
// Chrome lo restablece solo al cambiar de página.
function unavailable(tabId) {
  chrome.action.disable(tabId).catch(() => {});
  chrome.action.setTitle({ tabId, title: "Chrome no permite el modo oscuro en esta página" }).catch(() => {});
}

// Si no estaba registrado no pasa nada.
const unregister = (host) => chrome.scripting.unregisterContentScripts({ ids: [host] }).catch(() => {});

async function toggle({ id, url }) {
  const { protocol, hostname } = new URL(url);
  if (!protocol.startsWith("http")) throw protocol;
  const on = !(await isOn(hostname));
  if (on) {
    await chrome.storage.local.set({ [hostname]: true }); // antes de run: dark.js lo consulta
    try {
      await run(id);
    } catch (e) {
      await chrome.storage.local.remove(hostname);
      throw e;
    }
    await unregister(hostname);
    await chrome.scripting.registerContentScripts([script(hostname)]);
  } else {
    await chrome.storage.local.remove(hostname);
    await unregister(hostname);
  }
  for (const tab of await chrome.tabs.query({ url: script(hostname).matches })) {
    icon(tab.id, on);
    if (!on) chrome.tabs.sendMessage(tab.id, "off").catch(() => {});
    else if (tab.id !== id) run(tab.id).catch(() => {});
  }
}

let queue = Promise.resolve();
chrome.action.onClicked.addListener((tab) => {
  queue = queue.then(() => toggle(tab)).catch(() => unavailable(tab.id));
});

chrome.runtime.onMessage.addListener((msg, { tab }, reply) => {
  if (msg === "frames") run(tab.id).then(reply, reply); // iframes de otros dominios
  else isOn(new URL(tab.url).hostname).then((on) => {
    icon(tab.id, on);
    reply(on);
  });
  return true;
});

// Al instalar o actualizar, Chrome borra los scripts registrados y deja sin conexión los que ya
// estaban en las pestañas abiertas: se registran de nuevo y se sustituyen.
async function restore() {
  const stored = await chrome.storage.local.get();
  const scripts = Object.keys(stored).filter((host) => stored[host] === true).map(script);
  await chrome.scripting.unregisterContentScripts();
  if (!scripts.length) return;
  await chrome.scripting.registerContentScripts(scripts);
  const tabs = await chrome.tabs.query({ url: scripts.flatMap(({ matches }) => matches) });
  for (const tab of tabs) run(tab.id).catch(() => {});
}
chrome.runtime.onInstalled.addListener(() => {
  queue = queue.then(restore).catch(console.error);
});
