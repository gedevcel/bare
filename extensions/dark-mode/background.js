// Only acts on sites where the icon was clicked: each one is registered and saved in storage.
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

// Green dot. Chrome clears it on navigation, so each page reports in when it loads.
const icon = (tabId, on) =>
  chrome.action.setIcon({ tabId, path: on ? "icon-on.png" : "icon.png" }).catch(() => {});

// chrome://, Web Store, error pages...: gray icon with the reason on hover.
// Chrome resets it by itself when the page changes.
function unavailable(tabId) {
  chrome.action.disable(tabId).catch(() => {});
  chrome.action.setTitle({ tabId, title: "Chrome doesn't allow dark mode on this page" }).catch(() => {});
}

// Fine if it wasn't registered.
const unregister = (host) => chrome.scripting.unregisterContentScripts({ ids: [host] }).catch(() => {});

async function toggle({ id, url }) {
  const { protocol, hostname } = new URL(url);
  if (!protocol.startsWith("http")) throw protocol;
  const on = !(await isOn(hostname));
  if (on) {
    await chrome.storage.local.set({ [hostname]: true }); // before run: dark.js checks it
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
  if (msg === "frames") run(tab.id).then(reply, reply); // cross-origin iframes
  else isOn(new URL(tab.url).hostname).then((on) => {
    icon(tab.id, on);
    reply(on);
  });
  return true;
});

// On install or update, Chrome drops the registered scripts and disconnects the ones already
// running in open tabs: register them again and replace those.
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
