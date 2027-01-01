// Orden de preferencia: 1) si la web ya es oscura, no tocarla; 2) si trae su propio tema oscuro,
// activarlo; 3) si no, invertir la luminosidad conservando los tonos.
// El script puede inyectarse varias veces en la misma página: solo se inicia una.
globalThis.bareDark ??= (() => {
  const ATTR = "data-bare-dark"; // "0": bloque con su aspecto original, "1": bloque invertido
  const THEME = { "data-theme": "dark", "data-bs-theme": "dark", "data-color-mode": "dark" };

  const root = document.documentElement;
  const sheet = new CSSStyleSheet();
  const shadows = new Set();
  // Al recargar o actualizar la extensión, esta copia sigue en la página pero ya no puede usar chrome.*
  const alive = () => !!chrome.runtime?.id;
  let enabled = false;
  let lost = 0; // veces que la web ha deshecho su tema oscuro
  let mode = ""; // "" | "native" | "invert"
  let undo = [];

  /* ---------- Colores ---------- */

  const ctx = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
  const cache = new Map();

  // Luminosidad 0-255, o undefined si es más transparente que minAlpha. El canvas entiende cualquier formato.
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
    // Iframe transparente: se deduce del color del texto.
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

  // Mira lo que se ve de verdad en una rejilla de puntos, no solo el fondo del body.
  function looksDark() {
    const page = pageColor();
    let dark = 0;
    for (const x of [0.1, 0.5, 0.9])
      for (const y of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const el = document.elementFromPoint(innerWidth * x, innerHeight * y);
        // El velo de un <dialog> tapa toda la página: ahí cuenta el fondo de esta.
        dark += isDark(backgroundOf(el?.matches(":modal") ? null : el, page));
      }
    return dark > 7;
  }

  // Un tema a medias deja texto oscuro sobre fondo oscuro.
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

  /* ---------- Tema oscuro propio de la web ---------- */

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
    } catch {} // Hoja de otro dominio: no se puede leer.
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
    sheet.replaceSync(base); // sin color-scheme, que falsearía pageColor()
    return false;
  }

  function restore() {
    undo.reverse().forEach((f) => f());
    undo = [];
  }

  /* ---------- Inversión ---------- */

  // Invierte la luminosidad (c + 1 - 2·media) sin tocar el tono. invert() + hue-rotate() hace algo
  // parecido, pero apaga los colores vivos de las fotos al deshacerlo. "page" va de #141414 a #ebebeb.
  const filters = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  filters.style.display = "none";
  for (const [id, k] of [["page", 0.84], ["block", 1]]) {
    const filter = document.createElementNS(filters.namespaceURI, "filter");
    const matrix = document.createElementNS(filters.namespaceURI, "feColorMatrix");
    const area = { x: -1e5, y: -1e5, width: 1e6, height: 1e6 }; // sin recortar lo que desborde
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
    // La sombra cubre lo que queda fuera de <html> si es más bajo o estrecho que la ventana:
    // Chrome no filtra ahí el fondo.
    return `@media screen {
      :root { filter: url(#bare-dark-page) !important; background-color: ${page} !important; box-shadow: 0 0 0 100vmax ${page} !important; scrollbar-color: #555 #141414 }
      body { scrollbar-color: auto }
      [${ATTR}] { filter: url(#bare-dark-block) !important }
      :is(:modal, :popover-open):not(:fullscreen) { filter: url(#bare-dark-page) !important }
      :is(:modal, :popover-open)[${ATTR}], :fullscreen:not(:root), :fullscreen:not(:root) [${ATTR}] { filter: none !important }
    }`;
  }

  // true: debe verse invertido, false: con su aspecto original, undefined: como su padre.
  function wants(el) {
    if (el.matches("video, iframe, embed, object")) return false;
    // Los SVG suelen ser logos e iconos: se invierten como el texto.
    if (el.matches("img")) return /\.svg\b|^data:image\/svg/.test(el.currentSrc || el.src) ? undefined : false;

    const { backgroundColor, backgroundImage } = getComputedStyle(el);
    const image = backgroundImage !== "none";
    let l = light(backgroundColor, 90); // incluye los velos semitransparentes de los modales
    if (l === undefined && !image) return;

    const { width, height } = el.getBoundingClientRect();
    const area = width * height;
    if (image && /url\((?!"data:image\/svg|[^)]*\.svg)/.test(backgroundImage)) {
      if (area > 2304 && el.textContent.length < 200) return false; // foto; más pequeño, icono
    }
    if (area < 40000) return; // botones y etiquetas siguen al resto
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
    } else if (node instanceof Element) return; // SVG en línea
    for (const child of node.children) walk(child, inverted);
  }

  function isInverted(node) {
    for (let p = node.parentNode; p; p = p.parentNode ?? p.host) {
      const value = p.getAttribute?.(ATTR);
      if (value) return value === "1";
    }
    return true;
  }

  /* ---------- Ciclo de vida ---------- */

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
    root.setAttribute("data-bare-ready", ""); // retira cover.css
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

    // Si la web cambia de tema, se vuelve a decidir.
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
    // Enseguida, para que no se vea el cambio, pero sin repetirlo sin parar.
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
        target.setAttribute("data-bare-ready", ""); // cover.css lo oculta hasta aquí
      }
    } // Una hoja de estilos tardía puede traer colores claros.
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

  // Si quedaba una copia de antes de actualizar la extensión, se retira y esta ocupa su sitio.
  document.dispatchEvent(new Event("bare-dark-replace"));
  document.addEventListener("bare-dark-replace", () => set(false), { once: true });

  // Pone el punto verde y, al volver atrás en el historial, comprueba si sigue activado.
  const sync = () => self === top && alive() && chrome.runtime.sendMessage("state").then(set);
  if (document.prerendering) document.addEventListener("prerenderingchange", sync, { once: true });
  else sync();
  addEventListener("pageshow", ({ persisted }) => persisted && sync());

  // El primer frame con body llega con el CSS ya cargado y antes de pintar.
  const first = () => (document.body ? last || apply() : requestAnimationFrame(first));
  requestAnimationFrame(first);
  document.addEventListener("DOMContentLoaded", apply);
  addEventListener("load", apply);

  return set;
})();
bareDark(true);
