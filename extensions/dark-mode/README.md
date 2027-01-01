# Bare Dark Mode

One-click dark mode for any site. Lightweight and minimal.

Click the icon to turn it on for the current site, and again to turn it off. It's remembered per site, and
nothing runs on the others. The green dot on the icon means it's on in that tab.
If the icon turns gray, Chrome doesn't allow extensions on that page (`chrome://`, Web Store...).

## How it decides

1. If the site already looks dark, it's left alone.
2. If it ships its own dark theme (`prefers-color-scheme`, a `dark` class, `data-theme`...), that gets
   turned on, as long as the result is readable.
3. Otherwise, lightness is inverted while keeping hues. Photos, videos and blocks that were already dark
   keep their look.

`background.js` registers `dark.js` and `cover.css` only for the sites you turn on. `cover.css` sets the dark
background before Chrome paints anything, so there's no white flash.

## Permissions

- `scripting` and access to all sites: run at load time on the sites you turn on, including their iframes.
- `storage`: remember which sites you turned on. Nothing leaves the browser.
