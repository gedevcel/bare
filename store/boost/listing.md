# Bare Boost: store listing

Upload `dist/boost.zip` (create it with `npm run build -- boost`).

## Store listing tab

**Description**

```
Make a quiet tab louder than 100% with one click.

Each click on the icon moves up one level: x2, x3, x5, and back to normal. The level is shown on the icon, so you always know where you are.

• Only the tab where you click is boosted. The others stay as they are.
• A limiter holds back the loudest peaks to reduce distortion.
• The boost is kept until you turn it off or close the tab.

Lightweight and minimal: about 4 KB, no popup, no settings, no account, no ads, no tracking. Audio is never recorded, and nothing leaves your browser.

Chrome doesn't allow extensions on some pages, like its own settings or the Chrome Web Store. There, the icon shows a ×.

Be careful with headphones: x5 is loud.

Open source: https://github.com/gedevcel/bare
```

**Category:** Accessibility (or Functionality & UI)
**Language:** English
**Store icon:** `icon-128.png`
**Screenshots:** `screenshot-1.png`, `screenshot-2.png`
**Small promo tile:** `promo-440x280.png`
**Homepage URL:** https://github.com/gedevcel/bare
**Support URL:** https://github.com/gedevcel/bare/issues
**Mature content:** No

## Privacy tab

**Single purpose**

```
Raise the volume of the current tab above 100% by clicking the extension's icon.
```

**Justification: activeTab**

```
Used to get access to the current tab only when the user clicks the icon, which is required to capture its audio.
```

**Justification: tabCapture**

```
Used to take the audio of the tab where the user clicks the icon, so it can be played back louder. Only audio is captured, never video. It is processed live in memory and is never recorded, saved or sent.
```

**Justification: offscreen**

```
Used to run the Web Audio code that amplifies the sound, which a service worker can't do. The offscreen document exists only while a tab is boosted.
```

**Remote code:** No, I am not using remote code

**Data usage:** tick **Website content** (the tab's audio is processed in memory to make it louder).
Then tick the three certifications.

**Privacy policy URL:** https://github.com/gedevcel/bare/blob/main/store/PRIVACY.md
