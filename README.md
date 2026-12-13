# Portafolio de Kharold Canova

Sitio personal de Kharold Canova (Full stack, AI Engineer, DevOps, Mobile),
publicado en <https://kharoldcanova.github.io>. Es un sitio estático en
Astro, bilingüe (español en `/`, inglés en `/en/`), con HTML real y sin
framework en el cliente para las secciones estáticas.

La pieza central es la "lente del reclutador": el visitante elige un perfil
(`all`, `ai`, `fullstack`, `devops`, `mobile`) y la página cambia el texto
principal, las cifras, los proyectos destacados y la lista de stack. Sin
JavaScript la página se lee completa con la lente `all`.

## Stack

- **Astro 7** con TypeScript estricto, salida estática e i18n (`es` por
  defecto, `en`).
- **Islas mínimas** solo donde hacen falta: el selector de lente, el botón
  de tema y el panel "Pregúntame". Nada de framework en el cliente; el
  JavaScript total debe quedar por debajo de 50 KB con gzip (lo revisa
  `npm run build`).
- **Vitest** para `scripts/` y `src/lib/`, **Playwright** contra el build
  para la página en ambos idiomas, temas y anchos de pantalla.
- Node `>=22.23.4`.

El diseño vive en [DESIGN.md](DESIGN.md) y sus tokens en
`src/styles/tokens.css`: no se ponen colores, sombras ni radios nuevos
fuera de ahí (lo revisa `npm run check`).

## Comandos

Desde la raíz del repo:

| Comando | Qué hace |
| --- | --- |
| `npm ci` | Instala las dependencias |
| `npm run content` | Regenera `src/data/content.json` desde los YAML de `content/` y los repos públicos de GitHub |
| `npm run dev` | Levanta el servidor local (corre `content` antes) |
| `npm run check` | Auditoría de tokens + tipos (`astro check`) + lint |
| `npm run test` | Vitest y luego Playwright contra el build |
| `npm run build` | `content` + genera `dist/` + revisa el presupuesto de JS (50 KB gzip) |
| `npm run preview` | Sirve `dist/` en local |
| `npm run social-preview` | Regenera `public/social-preview.png` (correr a mano si cambian nombre o títulos en `profile.yaml`) |

`npm run content` lee los repos con `GITHUB_TOKEN`. Sin token o sin red usa
la última copia en `src/data/github-repos.json`, aplica igual los YAML y
avisa. Nunca subas un token al repo.

## Contenido: los datos mandan

Ningún componente lleva textos escritos a mano: todo sale de
`src/data/content.json`, que genera `scripts/build-content.mjs` a partir
de tres fuentes:

1. **Los repos públicos de `kharoldcanova` en GitHub.** Entran solos si no
   son fork, no están archivados, tienen descripción y tuvieron push en
   los últimos 12 meses (`maxAgeMonths` en `content/overrides.yaml`).
   Título = nombre del repo; resumen = descripción "About" (el mismo texto
   en `es` y `en` si no hay traducción); stack = lenguajes y topics;
   lentes = topics según la tabla de `scripts/lens-map.mjs`. Un repo sin
   lente mapeada aparece solo en `all`.
2. **`content/overrides.yaml`** — la curación de esos repos, en un solo
   archivo: `hide` oculta repos por nombre, y `repos` lleva una entrada
   por repo con los campos a reemplazar (`featured`, `order`, `big`,
   `bigLabel`, `summary`, `lenses`, `stack`, `links`, …). Una entrada
   también trae un repo que no pasaría los filtros (por ejemplo, uno
   viejo).
3. **`content/projects.yaml`** — trabajos sin repo público, y
   **`content/profile.yaml`** — identidad, lentes con sus cifras y stack,
   experiencia, educación, certificaciones, "ahora aprendiendo",
   contacto, SEO y textos de la interfaz.

### Agregar o curar un proyecto

- **Proyecto nuevo con repo:** hazlo público y ponle descripción
  (`gh repo edit --description "..."`). Aparece en el siguiente build o en
  el de cada noche; los topics deciden sus lentes.
- **Cambiar cómo se ve:** edita su entrada en `content/overrides.yaml` (a
  mano, con Pages CMS, o con el comando `/portfolio-add`, ver abajo).
- **Ocultar un repo:** agrega su nombre a `hide`.
- **Trabajo sin repo público:** agrégalo a `content/projects.yaml`.

El build falla si una lente no existe, si `overrides.yaml` nombra un repo
que no existe o si un campo `{ es, en }` está incompleto. Una descripción
de GitHub sin traducir no es un error.

### Pages CMS y `/portfolio-add`

Los tres YAML de `content/` se pueden editar con formularios en
[app.pagescms.org](https://app.pagescms.org) (sin servidor propio). Los
formularios se definen en [`.pages.yml`](.pages.yml); cada guardado es un
commit a `main` y dispara el despliegue. Si agregas un campo nuevo a un
YAML, decláralo también en `.pages.yml` (una prueba lo revisa) y ten en
cuenta que al guardar, Pages CMS reescribe el archivo y puede borrar los
comentarios: las instrucciones van en las descripciones de `.pages.yml`.

El comando `/portfolio-add` (en `.claude/commands/portfolio-add.md`)
prepara la entrada de un repo en `content/overrides.yaml`: lee el repo,
explica si el build ya lo incluye o qué filtro falla, propone los campos
con evidencia y, con tu aprobación, escribe la entrada y corre
`npm run content`.

## Despliegue

El workflow `.github/workflows/deploy.yml` hace `npm ci`, `npm run check`,
`npm run test` y `npm run build` (con `GITHUB_TOKEN` para leer los repos),
y publica `dist/` en el repo externo
[`kharoldcanova/kharoldcanova.github.io`](https://github.com/kharoldcanova/kharoldcanova.github.io)
(rama `main`) con `peaceiris/actions-gh-pages` y el secreto
`TARGET_REPO_TOKEN`. Se ejecuta al hacer push a `main`, todas las noches
—para recoger cambios de los repos aunque no haya push aquí— y a mano
(`workflow_dispatch`). Si el build de un guardado falla, no se publica
nada y el sitio conserva la última versión buena.

El sitio se sirve desde la raíz: en `astro.config.mjs` quedan
`base: '/'` y `site: 'https://kharoldcanova.github.io'`. No los cambies
sin revisar el destino del despliegue.

## Notas

- El modo oscuro se activa con el botón, se guarda en `localStorage` y lo
  aplica un script inline antes de pintar (sin parpadeo). Nunca sigue
  `prefers-color-scheme` de forma automática.
- El SEO es obligatorio: texto HTML real, `title`/`description` por
  idioma, Open Graph, pares `hreflang`, `sitemap.xml`, `robots.txt` y
  JSON-LD `Person` desde `profile.yaml`.
- "Pregúntame" es solo interfaz (preguntas sugeridas con enlace `mailto`
  de respaldo); su backend queda fuera de alcance por ahora.
- El sitio anterior en Flutter quedó marcado con el tag `flutter-final`
  en el repo `kharoldcanova/kharold-canova`.
