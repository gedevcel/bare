![Bare: tiny Chrome extensions, one thing each](store/banner.png)

A pack of minimal Chrome extensions. Each one does **one thing**, weighs a few KB and works with a click on
its icon. No popups, no settings, no accounts, no tracking.

| | Extension | What it does | Size |
|---|---|---|---|
| <img src="extensions/boost/icon.png" width="32" alt=""> | [**Bare Boost**](#bare-boost) | Boosts a tab's volume past 100% | 4.3 KB |
| <img src="extensions/dark-mode/icon.png" width="32" alt=""> | [**Bare Dark Mode**](#bare-dark-mode) | Dark mode for any site | 10.3 KB |
| <img src="extensions/color-picker/icon.png" width="32" alt=""> | [**Bare Color Picker**](#bare-color-picker) | Copies the HEX color of any pixel | 5.6 KB |
| <img src="extensions/font/icon.png" width="32" alt=""> | [**Bare Font**](#bare-font) | Identifies the font of any text | 4.7 KB |

## Bare Boost

Makes a quiet tab louder. Each click moves up one level: **x2 → x3 → x5 → normal**. The level is shown on the
icon, and a limiter holds back the peaks to reduce distortion.

<p>
  <img src="store/boost/screenshot-1.png" width="49%" alt="A video tab boosted to x3, with the level shown on the icon">
  <img src="store/boost/screenshot-2.png" width="49%" alt="The icon at each level: normal, x2, x3 and x5">
</p>

[How it works](extensions/boost)

## Bare Dark Mode

Turns a site dark with one click, and back with another. It remembers the sites you choose and never turns on by
itself. If the site has its own dark theme, it uses that one. Photos keep their colors, and there's no white
flash while loading.

<p>
  <img src="store/dark-mode/screenshot-1.png" width="49%" alt="The same article before and after turning on dark mode">
  <img src="store/dark-mode/screenshot-2.png" width="49%" alt="A shop in dark mode, with its photos in their original colors">
</p>

[How it works](extensions/dark-mode)

## Bare Color Picker

Opens a magnifier that follows the cursor. Click a pixel and its HEX code is copied. `Esc` cancels.

<p>
  <img src="store/color-picker/screenshot-1.png" width="49%" alt="The magnifier showing the pixels under the cursor and their HEX code">
  <img src="store/color-picker/screenshot-2.png" width="49%" alt="The notice after copying a color">
</p>

[How it works](extensions/color-picker)

## Bare Font

Hover over some text to see its font, size and weight. Click to copy the name. It shows the font really being used,
not just the first one the site asks for. `Esc` cancels.

<p>
  <img src="store/font/screenshot-1.png" width="49%" alt="A heading identified as Noto Serif Display, 36px, weight 700">
  <img src="store/font/screenshot-2.png" width="49%" alt="The notice after copying the name of a font">
</p>

[How it works](extensions/font)

## Install

You need Node 22 or later to build them. There's nothing else to install.

```bash
git clone https://github.com/gedevcel/bare.git
cd bare
npm run build
```

Then, in Chrome:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose a folder inside `dist/`, for example `dist/dark-mode`.
3. Pin the extension to the toolbar to have its icon at hand.

Bare Color Picker needs Chrome 140 or later. The others need Chrome 116 or later.

## Privacy and permissions

Nothing leaves your browser. There are no servers, ads or analytics. See the [privacy policy](store/PRIVACY.md).

| Extension | Permissions | Why |
|---|---|---|
| Boost | `activeTab`, `tabCapture`, `offscreen` | Take the tab's audio when you click, and play it louder |
| Dark Mode | `scripting`, `storage`, access to all sites | Darken the sites you choose before they're painted, and remember them |
| Color Picker | `activeTab`, `scripting` | Capture the tab when you click, and show the magnifier |
| Font | `activeTab`, `scripting` | Read the text's styles when you click the icon, and show the label |

Dark Mode is the only one with access to all sites, because it has to act before the page appears. It only runs on
the sites where you turn it on.

## Development

```
extensions/<name>/     code of each extension
shared/                common files, copied into each extension at build time
store/                 Chrome Web Store texts and images, and the privacy policy
scripts/build.mjs      creates dist/<name>/ and dist/<name>.zip
```

```bash
npm run build                 # builds all extensions
npm run build -- boost        # builds just one
```

Plain JavaScript, with no frameworks or dependencies. After a change, build again and click reload (↻) on the
extension in `chrome://extensions`.

To publish an update, raise `version` in the extension's `manifest.json`, build it and upload the `.zip` in `dist/`
to the Chrome Web Store.
