# Bare

A pack of minimal, very lightweight Chrome extensions.

Each extension does **one thing**, weighs a few KB and asks for the fewest permissions possible.

## Extensions

| Extension | What it does | Status |
|---|---|---|
| [Bare Boost](extensions/boost) | Boosts a tab's volume past 100% | Ready |
| [Bare Dark Mode](extensions/dark-mode) | Dark mode for any site | Ready |
| [Bare Color Picker](extensions/color-picker) | Copies the HEX color of any pixel | Ready |
| [Bare Font](extensions/font) | Identifies the font of any text | Ready |

## Principles

- **Lightweight:** no frameworks, no runtime dependencies, no analytics.
- **Single purpose:** each extension solves one thing and solves it well.
- **Minimal permissions:** no "read and change all your data on all websites" if it can be avoided.
- **Shared look:** they all use the styles in `shared/`.

## Structure

```
extensions/<name>/     code of each extension (manifest.json at the root)
shared/                common styles and icons, copied into each extension at build time
scripts/build.mjs      creates dist/<name>/ and dist/<name>.zip
```

## Usage

```bash
npm run build                 # builds all extensions
npm run build -- boost        # builds just one
```

To try an extension in Chrome: `chrome://extensions` → enable **Developer mode** → **Load unpacked** → choose `dist/<name>/`.

The `.zip` in `dist/` is the one to upload to the Chrome Web Store. The build has no dependencies (requires Node 22 or later).
