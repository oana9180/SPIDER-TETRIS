# 🕷️ SPIDER TETRIS

Juego Tetris responsive con una estética inspirada en superhéroes, cómics, telarañas y una ciudad nocturna.

## Tecnologías
- HTML5
- CSS3
- JavaScript Vanilla ES6+
- Bootstrap 5 por CDN
- Google Fonts por CDN
- Web Audio API
- LocalStorage

## Estructura

```text
SPIDER-TETRIS/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── game.js
└── assets/
    ├── images/
    └── sounds/
```

## Ejecutar en Visual Studio Code

1. Abre la carpeta `SPIDER-TETRIS` en Visual Studio Code.
2. Instala la extensión **Live Server** si no la tienes.
3. Haz clic derecho sobre `index.html`.
4. Selecciona **Open with Live Server**.
5. Se abrirá el juego en el navegador.

## Controles
- ← / →: mover
- ↓: caída rápida
- Z / X: rotar
- Space: caída instantánea
- P: pausar
- R: reiniciar
- Mouse: arrastrar horizontalmente y clic para rotar
- Móvil: botones táctiles

## Publicación
El proyecto está preparado para utilizarse como sitio estático en GitHub Pages o Vercel.

No requiere backend, base de datos, API Keys ni archivo `.env`.

> Nota: Bootstrap y Google Fonts se cargan desde CDN, por lo que se necesita conexión a Internet para que esos recursos externos se muestren correctamente.
