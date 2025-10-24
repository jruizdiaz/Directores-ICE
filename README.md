# ABS E‑commerce • Simulador de 3 Agentes (Director de E‑commerce)

Simulador para actividades sincrónicas (ABS) en Tecnicatura en Comercio Electrónico y Marketing Digital. Tres agentes (directores) desafían a los estudiantes en 3 etapas: Descubrimiento, Diseño y Cierre & KPIs. Al final, cada agente emite Aprobado/No Aprobado.

## Estructura
- `index.html` — Página principal
- `assets/style.css` — Estilos
- `assets/app.js` — Lógica del simulador (modo simulación por defecto)
- `.github/workflows/pages.yml` — Workflow para deploy en GitHub Pages

## Uso local
Abra `index.html` en un navegador o sirva el directorio con un servidor estático.

## Deploy en GitHub Pages (opción 1: Workflow por defecto)
1. Cree un repo y suba estos archivos a la rama `main`.
2. Verifique que las acciones estén habilitadas.
3. El workflow `pages.yml` publicará automáticamente el sitio en GitHub Pages.
4. La URL de despliegue quedará en el ambiente `github-pages` del repo.

## Deploy en GitHub Pages (opción 2: Settings)
1. En **Settings → Pages**, seleccione `Source: Deploy from a branch`.
2. Elija `Branch: main` y `Folder: / (root)`.
3. Guarde y use la URL que provee GitHub.

## Integración con LLM (opcional)
- Cambie `const LLM_MODE = true` en `index.html`.
- Provea un endpoint `POST /api/chat` que reciba `{ prompt, context }` y devuelva `{ reply }`.
- GitHub Pages es estático; hospede el backend en otro servicio (p. ej., Cloudflare Workers, Fly.io, Render, Railway) y actualice la URL de `fetch` en `assets/app.js`.

## Licencia
MIT
