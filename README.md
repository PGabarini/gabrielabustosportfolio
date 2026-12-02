# Gabriela Bustos — Portfolio

Web portfolio de Gabriela Bustos (Social Media Manager · Content & UGC Creator).

Sitio estático: **HTML + CSS + JavaScript**, con animaciones hechas con [GSAP](https://gsap.com/) + ScrollTrigger y scroll suave con [Lenis](https://lenis.darkroom.engineering/). Las librerías se cargan por CDN, así que no hace falta instalar ni compilar nada.

## Ver en local

```bash
python -m http.server 8000
# abrir http://localhost:8000
```

(También sirve la extensión Live Server de VS Code.)

## Publicar gratis

- **GitHub Pages:** Settings → Pages → Branch `main` / root.
- **Netlify / Vercel:** arrastrar la carpeta o conectar el repo (sin comando de build).

## Estructura

```
index.html        Contenido y secciones
css/styles.css    Estilos y diseño responsive
js/main.js        Animaciones e interacciones
assets/img/       Fotos, logos de clientes, capturas y posters de los videos
assets/video/     Reels y grabaciones comprimidos para web (H.264, faststart)
```

## Editar contenido

- **Clientes y experiencia:** cada marca es una tarjeta `<button class="client" data-detail="nombre">` en `.clients__grid`.
  Al tocarla se abre un panel con la ficha que está en `<template id="detail-nombre">` (descripción, servicios, métricas, videos/capturas).
  Para sumar una marca: copiá una tarjeta y una plantilla y usá el mismo `nombre` en ambas.
- **Trabajos:** paneles `<article class="panel">` en `.work__track` (en escritorio se recorren en horizontal).
  Para sumar un video, usá dentro de un `.reel`:
  `<video src="assets/video/archivo.mp4" poster="assets/img/poster.webp" muted loop playsinline preload="none" data-autoplay></video>`.
  Los videos con `data-autoplay` se reproducen solos (silenciados) sólo mientras están en pantalla.
  Si el video tiene audio, agregá el botón `.sound` (copialo de otro reel) para activar el sonido.
- **Contacto:** mail, Instagram y TikTok en la sección `#contacto` (y en el menú mobile).
