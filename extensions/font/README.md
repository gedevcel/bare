# Bare Font

Reconoce la fuente de cualquier texto y copia su nombre. Ligera y minimalista.

Un clic en el icono la activa. Al pasar por un texto se ve su fuente, tamaño y grosor; otro clic copia
el nombre. `Esc` cancela.
Si el icono sale en gris, Chrome no permite actuar en esa página (`chrome://`, Web Store...).

## Cómo funciona

Las webs declaran una lista de fuentes y el navegador usa la primera que tiene. `background.js` mide el
texto con cada una para saber cuál es. Si la web pide una genérica (`sans-serif`, `system-ui`...), se
muestra tal cual: Chrome no dice con qué fuente del sistema la sustituye.

No funciona dentro de iframes.

## Permisos

- `activeTab` + `scripting`: leer los estilos de la pestaña donde se pulsa. Solo al pulsar.
