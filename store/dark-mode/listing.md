# Bare Dark Mode: store listing

Upload `dist/dark-mode.zip` (create it with `npm run build -- dark-mode`).

## Store listing tab

**Description**

```
Turn any site dark with one click. Click again to turn it off.

Bare Dark Mode never turns on by itself. You choose the sites, it remembers them, and it stays out of the way everywhere else. A green dot on the icon tells you it's on.

How it works
• If the site is already dark, it's left alone.
• If the site has its own dark theme, that one is used.
• If not, light colors are turned dark while links and buttons keep their hue.

Photos and videos keep their colors, and pages load without a white flash.

Lightweight and minimal: about 10 KB, no settings, no account, no ads, no tracking. Nothing leaves your browser.

Chrome doesn't allow extensions on some pages, like its own settings or the Chrome Web Store. There, the icon turns gray.

Open source: https://github.com/gedevcel/bare
```

**Category:** Accessibility (or Functionality & UI)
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
Show the websites the user chooses in dark mode, turned on and off by clicking the extension's icon.
```

**Justification: scripting**

```
Used to apply dark mode to the page when the user clicks the icon, and to register the same script and stylesheet for that site so it is already dark the next time it loads. Scripts are registered only for the sites the user has turned on. All code is included in the package.
```

**Justification: storage**

```
Used to remember, on the user's device, which sites have dark mode turned on. It stores only the host name of each of those sites, and the entry is deleted when the user turns dark mode off there.
```

**Justification: host permissions**

```
The user can turn on dark mode on any website, so the sites can't be known in advance. activeTab is not enough: it only gives access after a click, while a site the user has turned on must be dark as soon as it loads, before it is painted, to avoid a white flash. Access is also needed for iframes from other domains embedded in those pages. The extension runs only on sites the user has explicitly turned on by clicking the icon, and sends no data anywhere.
```

**Remote code:** No, I am not using remote code

**Data usage:** tick **Web history** (the list of sites turned on is saved on the device) and
**Website content** (page colors and styles are read to make it dark). Then tick the three certifications.

**Privacy policy URL:** https://github.com/gedevcel/bare/blob/main/store/PRIVACY.md
