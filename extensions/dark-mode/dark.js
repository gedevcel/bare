// In order of preference: 1) if the site is already dark, leave it alone; 2) if it ships its own
// dark theme, turn it on; 3) otherwise, invert lightness while keeping hues.
// The script may be injected several times into the same page: it only starts once.
globalThis.bareDark ??= (() => {
  const ATTR = "data-bare-dark"; // "0": block with its original look, "1": inverted block
  const THEME = { "data-theme": "dark", "data-bs-theme": "dark", "data-color-mode": "dark" };

  const root = document.documentElement;
  const sheet = new CSSStyleSheet();
  const shadows = new Set();
  // When the extension reloads or updates, this copy stays in the page but can no longer use chrome.*
  const alive = () => !!chrome.runtime?.id;
  let enabled = false;
  let lost = 0; // times the site has undone its dark theme
  let mode = ""; // "" | "native" | "invert"
  let undo = [];

  /* ---------- Colors ---------- */

  const ctx = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  const cache = new Map();

  // Lightness 0-255, or undefined if more transparent than minAlpha. The canvas understands any format.
  function light(color, minAlpha = 230) {
    if (!cache.has(color)) {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      cache.set(color, [0.2126 * r + 0.7152 * g + 0.0722 * b, a]);
    }
    const [l, a] = cache.get(color);
    return a < minAlpha ? undefined : l;
  }
  const isDark = (l) => l < 110;

  function pageColor() {
    for (const el of [root, document.body]) {
      const { backgroundColor } = getComputedStyle(el);
      if (light(backgroundColor) !== undefined) return backgroundColor;
    }
    // Transparent iframe: inferred from the text color.
    if (self !== top) return isDark(light(getComputedStyle(document.body).color)) ? "#fff" : "#000";
    return getComputedStyle(root).colorScheme === "dark" ? "#121212" : "#fff";
  }

  function backgroundOf(el, page) {
    for (; el && el !== root; el = el.parentElement) {
      const l = light(getComputedStyle(el).backgroundColor);
      if (l !== undefined) return l;
    }
    return light(page);
  }

  // Checks what is actually visible on a grid of points, not just the body background.
  function looksDark() {
    const page = pageColor();
    let dark = 0;
    for (const x of [0.1, 0.5, 0.9])
      for (const y of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const el = document.elementFromPoint(innerWidth * x, innerHeight * y);
        // A <dialog> backdrop covers the whole page: there, the page background is what counts.
        dark += isDark(backgroundOf(el?.matches(":modal") ? null : el, page));
      }
    return dark > 7;
  }

  // A half-applied theme leaves dark text on a dark background.
  function readable() {
    const page = pageColor();
    let total = 0, bad = 0;
    for (const el of document.body.querySelectorAll("*")) {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || !el.checkVisibility()) continue;
      const text = light(getComputedStyle(el).color);
      if (text === undefined) continue;
      if (Math.abs(text - backgroundOf(el, page)) < 60) bad++;
      if (++total === 300) break;
    }
    return bad <= total * 0.1;
  }

  /* ---------- The site's own dark theme ---------- */

  function swapMedia(list) {
    const old = list.mediaText;
    const text = old
      .replace(/\(prefers-color-scheme:\s*dark\)/g, "(min-width: 0px)")
      .replace(/\(prefers-color-scheme:\s*light\)/g, "(max-width: 0px)");
    if (text === old) return;
    list.mediaText = text;
    undo.push(() => (list.mediaText = old));
  }

  function swapSheet(s) {
    try {
      if (s.media) swapMedia(s.media);
      for (const rule of s.cssRules) {
        if (rule.styleSheet) swapSheet(rule.styleSheet);
        else if (rule instanceof CSSGroupingRule) swapSheet(rule);
      }
    } catch {} // Cross-origin stylesheet: can't be read.
  }

  function swapAttributes() {
    for (const [name, value] of Object.entries({ ...THEME, class: `${root.className} dark` })) {
      const old = root.getAttribute(name);
      root.setAttribute(name, value);
      undo.push(() => (old === null ? root.removeAttribute(name) : root.setAttribute(name, old)));
    }
  }

  function useNative() {
    const base = "*, ::before, ::after { transition: none !important }";
    sheet.replaceSync(`${base} :root { color-scheme: dark !important }`);
    for (const step of [() => [...document.styleSheets].forEach(swapSheet), swapAttributes]) {
      step();
      if (looksDark() && readable()) {
        sheet.replaceSync(":root { color-scheme: dark !important }");
        return true;
      }
    }
    restore();
    sheet.replaceSync(base); // without color-scheme, which would skew pageColor()
    return false;
  }

  function restore() {
    undo.reverse().forEach((f) => f());
    undo = [];
  }

  /* ---------- Inversion ---------- */

  // Inverts lightness (c + 1 - 2·mean) without touching the hue. invert() + hue-rotate() is similar,
  // but dulls vivid photo colors when undone. "page" ranges from #141414 to #ebebeb.
  const filters = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  filters.style.display = "none";
  for (const [id, k] of [["page", 0.84], ["block", 1]]) {
    const filter = document.createElementNS(filters.namespaceURI, "filter");
    const matrix = document.createElementNS(filters.namespaceURI, "feColorMatrix");
    const area = { x: -1e5, y: -1e5, width: 1e6, height: 1e6 }; // don't clip overflowing content
    const attributes = { id: `bare-dark-${id}`, filterUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB", ...area };
    for (const name in attributes) filter.setAttribute(name, attributes[name]);
    const [same, other, add] = [k / 3, (-2 * k) / 3, (1 + k) / 2];
    const row = (i) => [0, 1, 2].map((j) => (i === j ? same : other)).join(" ") + ` 0 ${add} `;
    matrix.setAttribute("values", row(0) + row(1) + row(2) + "0 0 0 1 0");
    filter.append(matrix);
    filters.append(filter);
  }

  function css() {
    const page = pageColor();
    // The shadow covers whatever is outside <html> when it's shorter or narrower than the window:
    // Chrome doesn't filter the background there.
    return `@media screen {
      :root { filter: url(#bare-dark-page) !important; background-color: ${page} !important; box-shadow: 0 0 0 100vmax ${page} !important; scrollbar-color: #555 #141414 }
      body { scrollbar-color: auto }
      [${ATTR}] { filter: url(#bare-dark-block) !important }
      :is(:modal, :popover-open):not(:fullscreen) { filter: url(#bare-dark-page) !important }
      :is(:modal, :popover-open)[${ATTR}], :fullscreen:not(:root), :fullscreen:not(:root) [${ATTR}] { filter: none !important }
    }`;
  }

  // true: should look inverted, false: keep its original look, undefined: same as its parent.
  function wants(el) {
    if (el.matches("video, iframe, embed, object")) return false;
    // SVGs are usually logos and icons: they are inverted like text.
    if (el.matches("img")) return /\.svg\b|^data:image\/svg/.test(el.currentSrc || el.src) ? undefined : false;

    const { backgroundColor, backgroundImage } = getComputedStyle(el);
    const image = backgroundImage !== "none";
    let l = light(backgroundColor, 90); // includes the translucent backdrops of modals
    if (l === undefined && !image) return;

    const { width, height } = el.getBoundingClientRect();
    const area = width * height;
    if (image && /url\((?!"data:image\/svg|[^)]*\.svg)/.test(backgroundImage)) {
      if (area > 2304 && el.textContent.length < 200) return false; // photo; anything smaller is an icon
    }
    if (area < 40000) return; // buttons and labels follow the rest
    l ??= light(backgroundImage.match(/(?:rgb|color|okl|lab|lch)[^(]*\([^)]+\)/)?.[0] ?? "transparent");
    if (l !== undefined) return !isDark(l);
  }

  function walk(node, inverted) {
    if (node instanceof HTMLElement) {
      const want = node === document.body ? undefined : wants(node);
      if (want !== undefined && want !== inverted) {
        node.setAttribute(ATTR, want ? "1" : "0");
        inverted = want;
      }
      const shadow = alive() ? chrome.dom.openOrClosedShadowRoot(node) : node.shadowRoot;
      if (shadow) {
        if (!shadows.has(shadow)) {
          shadows.add(shadow);
          shadow.adoptedStyleSheets.push(sheet);
          observer.observe(shadow, { childList: true, subtree: true });
        }
        walk(shadow, inverted);
      }
    } else if (node instanceof Element) return; // inline SVG
    for (const child of node.children) walk(child, inverted);
  }

  function isInverted(node) {
    for (let p = node.parentNode; p; p = p.parentNode ?? p.host) {
      const value = p.getAttribute?.(ATTR);
      if (value) return value === "1";
    }
    return true;
  }

  /* ---------- Lifecycle ---------- */

  function clean() {
    for (const scope of [document, ...shadows])
      for (const el of scope.querySelectorAll(`[${ATTR}]`)) el.removeAttribute(ATTR);
  }

  function apply() {
    if (!document.body) return;
    last = performance.now();
    observer.disconnect();
    themes.disconnect();
    restore();
    clean();
    filters.remove();
    root.setAttribute("data-bare-ready", ""); // lifts cover.css
    mode = "";
    sheet.replaceSync("");
    if (!enabled) return;

    if (!document.adoptedStyleSheets.includes(sheet)) document.adoptedStyleSheets.push(sheet);
    sheet.replaceSync("*, ::before, ::after { transition: none !important }");
    if (looksDark()) sheet.replaceSync("");
    else if (lost < 3 && useNative()) mode = "native";
    else {
      mode = "invert";
      sheet.replaceSync(css());
      root.append(filters);
      walk(document.body, true);
    }

    // If the site changes its theme, decide again.
    const attributeFilter = ["class", "style", ...Object.keys(THEME)];
    themes.observe(root, { attributeFilter });
    themes.observe(document.body, { attributeFilter });
    if (mode === "invert")
      for (const scope of [document.body, ...shadows]) observer.observe(scope, { childList: true, subtree: true });
  }

  let last = 0;
  let timer;
  const themes = new MutationObserver(() => {
    if (mode === "native") {
      if (looksDark()) return;
      lost++;
      return apply();
    }
    // Right away, so the change isn't visible, but without repeating it endlessly.
    clearTimeout(timer);
    const wait = last + 300 - performance.now();
    if (wait > 0) timer = setTimeout(apply, wait);
    else apply();
  });

  let frame = 0;
  document.addEventListener("load", async ({ target }) => {
    if (target instanceof HTMLIFrameElement) {
      try {
        if (enabled && alive()) await chrome.runtime.sendMessage("frames");
      } finally {
        target.setAttribute("data-bare-ready", ""); // cover.css hides it until now
      }
    } // A late stylesheet may bring in light colors.
    else if (enabled && target instanceof HTMLLinkElement) frame ||= requestAnimationFrame(() => { frame = 0; apply(); });
  }, true);

  let added = new Set();
  const observer = new MutationObserver((records) => {
    if (!added.size) requestAnimationFrame(walkAdded);
    for (const { addedNodes } of records) for (const node of addedNodes) added.add(node);
  });

  function walkAdded() {
    const nodes = added;
    added = new Set();
    if (mode !== "invert") return;
    for (const node of nodes)
      if (node instanceof HTMLElement && node.isConnected && !node.hasAttribute(ATTR)) walk(node, isInverted(node));
  }

  function set(on) {
    if (on === enabled) return;
    enabled = on;
    if (document.body) apply();
  }

  chrome.runtime.onMessage.addListener(() => set(false));

  // If a copy from before an extension update is still around, it steps down and this one takes over.
  document.dispatchEvent(new Event("bare-dark-replace"));
  document.addEventListener("bare-dark-replace", () => set(false), { once: true });

  // Sets the green dot and, when going back in history, checks whether it's still on.
  const sync = () => self === top && alive() && chrome.runtime.sendMessage("state").then(set);
  if (document.prerendering) document.addEventListener("prerenderingchange", sync, { once: true });
  else sync();
  addEventListener("pageshow", ({ persisted }) => persisted && sync());

  // The first frame with a body comes with the CSS already loaded and before painting.
  const first = () => (document.body ? last || apply() : requestAnimationFrame(first));
  requestAnimationFrame(first);
  document.addEventListener("DOMContentLoaded", apply);
  addEventListener("load", apply);

  return set;
})();
bareDark(true);
