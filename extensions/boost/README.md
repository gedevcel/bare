# Bare Boost

Sube el volumen de la pestaña por encima del 100% con un clic. Ligera y minimalista.

Cada clic en el icono pasa al siguiente nivel: x2 → x3 → x5 → normal.
El nivel se ve en la esquina del icono (x2, x3 o x5) y se mantiene hasta que se cierra la pestaña.

## Cómo funciona

`background.js` recibe el clic y pide la captura de la pestaña (`tabCapture`). `offscreen.js` reproduce
su audio con más ganancia y un limitador que frena los picos. El documento offscreen solo existe
mientras haya alguna pestaña con boost.

## Permisos

- `activeTab` + `tabCapture`: capturar el audio de la pestaña donde se hace clic.
- `offscreen`: reproducir el audio amplificado.
