# Bare Color Picker

Copies the HEX color of any pixel on the page. Lightweight and minimal.

Click the icon to open a loupe that follows the cursor. Click again to copy the color. `Esc` cancels.
If the icon turns gray, Chrome doesn't allow extensions on that page (`chrome://`, Web Store...).

## How it works

The loupe appears right away while `background.js` takes two screenshots of the tab at once: a JPEG, which
is fast, to start showing pixels, and a PNG with the exact colors, which is what gets copied. The
screenshots stay in the service worker: the page only receives the 13×13 pixels under the cursor, so it
doesn't stutter. They never leave the browser and are never saved.

## Permissions

- `activeTab` + `scripting`: capture the tab where you click and show the loupe. Only when you click.
