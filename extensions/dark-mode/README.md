# Bare Dark Mode

Modo oscuro con un clic para cualquier web. Ligera y minimalista.

Un clic en el icono lo activa en la web actual y otro lo quita. Se recuerda por web, y en las demás
no se ejecuta nada. El punto verde del icono indica que está activado en esa pestaña.
Si el icono sale en gris, Chrome no permite actuar en esa página (`chrome://`, Web Store...).

## Cómo decide

1. Si la web ya se ve oscura, no la toca.
2. Si trae su propio tema oscuro (`prefers-color-scheme`, clase `dark`, `data-theme`...), lo activa,
   siempre que el resultado sea legible.
3. Si no, invierte la luminosidad conservando los tonos. Fotos, vídeos y bloques que ya eran oscuros
   mantienen su aspecto.

`background.js` registra `dark.js` y `cover.css` solo para las webs activadas. `cover.css` pone el fondo
oscuro antes de que Chrome pinte nada, para que no haya fogonazo blanco.

## Permisos

- `scripting` y acceso a todas las webs: aplicarse al cargar en las webs que actives, incluidos sus iframes.
- `storage`: recordar qué webs has activado. No sale nada del navegador.
