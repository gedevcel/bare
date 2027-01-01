# Bare Color Picker

Copia el color HEX de cualquier píxel de la página. Ligera y minimalista.

Un clic en el icono abre una lupa que sigue al ratón. Otro clic copia el color. `Esc` cancela.
Si el icono sale en gris, Chrome no permite actuar en esa página (`chrome://`, Web Store...).

## Cómo funciona

La lupa sale al momento y `background.js` pide dos capturas de la pestaña a la vez: un JPEG, que es rápido,
para ir enseñando los píxeles, y un PNG con los colores exactos, que es lo que se copia. Las capturas se
quedan en el service worker: a la página solo le llegan los 13×13 píxeles que hay bajo el ratón, para que
no dé tirones. No salen del navegador ni se guardan.

## Permisos

- `activeTab` + `scripting`: capturar la pestaña donde se pulsa y mostrar la lupa. Solo al pulsar.
