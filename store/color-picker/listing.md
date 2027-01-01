# Bare Color Picker: store listing

Upload `dist/color-picker.zip` (create it with `npm run build -- color-picker`).

## Store listing tab

**Description**

```
Copy the HEX code of any pixel on a web page.

1. Click the icon. A magnifier follows your cursor.
2. Click the color you want. Its HEX code is copied, ready to paste.

Press Esc to cancel. That's all there is to it.

It works on anything you can see on the page: text, images, videos, gradients. The magnifier shows every pixel, so you can hit the exact one.

Lightweight and minimal: about 6 KB, no settings, no history, no account, no ads, no tracking. It only runs when you click its icon, and nothing leaves your browser.

Chrome doesn't allow extensions on some pages, like its own settings or the Chrome Web Store. There, the icon turns gray.

Open source: https://github.com/gedevcel/bare
```

**Category:** Developer Tools
**Language:** English
**Store icon:** `icon-128.png`
**Screenshots:** `screenshot-1.png`, `screenshot-2.png`, `screenshot-3.png`
**Small promo tile:** `promo-440x280.png`
**Homepage URL:** https://github.com/gedevcel/bare
**Support URL:** https://github.com/gedevcel/bare/issues
**Mature content:** No

## Privacy tab

**Single purpose**

```
Let the user pick a color from the current web page and copy its HEX code.
```

**Justification: activeTab**

```
Used to capture the visible part of the current tab when the user clicks the icon, in order to show the magnifier and read the exact color under the cursor. The capture is kept in memory only while the magnifier is open, and is never saved or sent.
```

**Justification: scripting**

```
Used to show the magnifier on the current page after the user clicks the icon. All code is included in the package.
```

**Remote code:** No, I am not using remote code

**Data usage:** tick **Website content** (the tab is captured in memory to read the color).
Then tick the three certifications.

**Privacy policy URL:** https://github.com/gedevcel/bare/blob/main/store/PRIVACY.md
