# Bare Font

Identifies the font of any text and copies its name. Lightweight and minimal.

Click the icon to start. Hover over some text to see its font, size and weight; click to copy the name.
`Esc` cancels.
If the icon turns gray, Chrome doesn't allow extensions on that page (`chrome://`, Web Store...).

## How it works

Sites declare a list of fonts and the browser uses the first one it has. `background.js` measures the text
with each one to find out which it is. If the site asks for a generic font (`sans-serif`, `system-ui`...),
it's shown as is: Chrome doesn't tell which system font it uses instead.

It doesn't work inside iframes.

## Permissions

- `activeTab` + `scripting`: read the styles of the tab where you click. Only when you click.
