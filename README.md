# Bare

Un pack de extensiones para Chrome minimalistas y muy ligeras.

Cada extensión hace **una sola cosa**, pesa unos pocos KB y pide los permisos mínimos.

## Extensiones

| Extensión | Qué hace | Estado |
|---|---|---|
| [Bare Volume](extensions/volume) | Ajusta el volumen de cada pestaña | Pendiente |
| [Bare Dark Mode](extensions/dark-mode) | Modo oscuro para cualquier web | Pendiente |
| [Bare Color Picker](extensions/color-picker) | Cuentagotas de color (HEX/RGB) | Pendiente |

## Principios

- **Ligeras:** sin frameworks, sin dependencias en runtime, sin analíticas.
- **Un solo propósito:** cada extensión resuelve una cosa y la resuelve bien.
- **Permisos mínimos:** nada de "leer y cambiar tus datos en todos los sitios" si se puede evitar.
- **Misma estética:** todas usan los estilos de `shared/`.

## Estructura

```
extensions/<nombre>/   código de cada extensión (manifest.json en la raíz)
shared/                estilos e iconos comunes, se copian a cada extensión al compilar
scripts/build.mjs      genera dist/<nombre>/ y dist/<nombre>.zip
```

## Uso

```bash
npm run build                 # compila todas las extensiones
npm run build -- volume       # compila solo una
```

Para probar una extensión en Chrome: `chrome://extensions` → activar **Modo de desarrollador** → **Cargar descomprimida** → elegir `dist/<nombre>/`.

El `.zip` de `dist/` es el que se sube a la Chrome Web Store. El build no tiene dependencias (necesita Node 22 o superior).
