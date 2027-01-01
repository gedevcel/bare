# Bare Boost

Boosts a tab's volume past 100% with one click. Lightweight and minimal.

Each click on the icon moves to the next level: x2 → x3 → x5 → normal.
The level is shown in the corner of the icon (x2, x3 or x5) and is kept until the tab is closed.

## How it works

`background.js` receives the click and requests the tab's audio (`tabCapture`). `offscreen.js` plays it
back with more gain and a limiter that holds back the peaks. The offscreen document only exists while
some tab is boosted.

## Permissions

- `activeTab` + `tabCapture`: capture the audio of the tab where you click.
- `offscreen`: play the amplified audio.
