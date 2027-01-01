# Bare Font: store listing

Upload `dist/font.zip` (create it with `npm run build -- font`).

## Store listing tab

**Description**

```
Find out which font a website is using.

1. Click the icon and hover over any text. You see its font, size and weight.
2. Click the text. The name of the font is copied, ready to paste.

Press Esc to cancel.

Websites list several fonts in case one is missing. Bare Font checks which one is really being used, instead of just showing the first on the list.

Lightweight and minimal: about 5 KB, no panels, no settings, no account, no ads, no tracking. It only runs when you click its icon, and nothing leaves your browser.

Good to know: it reads real text, not text inside images, and it doesn't work inside embedded frames. If a site asks for a generic font such as "sans-serif", that is the name you see. On pages where Chrome doesn't allow extensions, the icon turns gray.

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
Identify the font of the text under the cursor on the current web page and copy its name.
```

**Justification: activeTab**

```
Used to get access to the current tab only when the user clicks the icon, in order to read the font of the text under the cursor.
```

**Justification: scripting**

```
Used to run the font detector on the current page after the user clicks the icon, and to show the label with the font's name. All code is included in the package.
```

**Remote code:** No, I am not using remote code

**Data usage:** tick **Website content** (the text under the cursor and its styles are read to identify the font).
Then tick the three certifications.

**Privacy policy URL:** https://github.com/gedevcel/bare/blob/main/store/PRIVACY.md
