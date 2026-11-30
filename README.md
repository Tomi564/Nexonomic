# Nexonomic

Sitio de [nexonomic.com](https://nexonomic.com): programa de entrevistas sobre economía, auspiciado por la UCA.

Hecho con [Astro](https://astro.build), Tailwind CSS y [Keystatic](https://keystatic.com) como CMS. Se publica en Netlify.

## Cómo funciona

- **Contenido** (`src/content/`): se edita desde el panel `/keystatic`, que guarda los cambios como commits en este repositorio.
  - `noticias/`: artículos (`/blog/...`)
  - `programas/`: episodios con video de YouTube (`/programas/...`)
  - `citas/`: frases para el carrusel del inicio y `/citas`
  - Invitados (`/invitados/...`): no se cargan aparte. Hay una página por cada "Invitado" de Programas; si una Cita tiene el mismo autor (sin importar tildes), aparece en su página. Los autores de citas que no fueron entrevistados no tienen página
- **Páginas**: se generan estáticas en cada build. Cada commit en `main`, incluidos los que hace Keystatic, dispara un nuevo deploy en Netlify.
- **En servidor (funciones de Netlify)**: solo `/api/subscribe` (newsletter), `/api/keystatic/*` (login del panel) y `/keystatic`.
- **Formulario de contacto**: Netlify Forms (formulario `contacto`; `public/netlify-forms.html` es el formulario de registro).

## Comandos

| Comando           | Acción                                          |
| :---------------- | :---------------------------------------------- |
| `npm install`     | Instala dependencias                            |
| `npm run dev`     | Servidor local en `localhost:4321` (Keystatic usa archivos locales) |
| `npm run build`   | Genera el sitio en `./dist/`                    |

## Variables de entorno (Netlify)

| Variable | Uso |
| :-- | :-- |
| `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET` | Login de GitHub del panel `/keystatic` |
| `KIT_API_KEY` | Suscripción al newsletter (Kit / ConvertKit) |
| `KIT_FORM_ID` | Opcional. ID del formulario de Kit (por defecto `9228149`) |
| `PUBLIC_INSTAGRAM_URL`, `PUBLIC_YOUTUBE_URL`, `PUBLIC_LINKEDIN_URL` | Opcionales. Redes del footer |
| `PUBLIC_UMAMI_WEBSITE_ID` (+ opcional `PUBLIC_UMAMI_SRC`) o `PUBLIC_PLAUSIBLE_DOMAIN` | Opcional. Estadísticas de visitas sin cookies. Si no se cargan, no se agrega ningún script |
| `PUBLIC_RADIO_STREAM_URL`, `PUBLIC_RADIO_PROGRAM_TITLE`, `PUBLIC_RADIO_PROGRAM_TAGLINE` | Opcionales. Sección de radio |

## Otros archivos

- `brand-assets/`: logos originales en alta resolución. No se publican en el sitio.
- `public/og-default.jpg`: imagen por defecto al compartir en redes (1200×630).
