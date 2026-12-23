# Portafolio de Kharold Canova

Sitio personal de Kharold Canova (Full stack, AI Engineer, DevOps, Mobile),
publicado en <https://kharoldcanova.github.io>. Es un sitio estático en
Astro, bilingüe (español en `/`, inglés en `/en/`), con HTML real y sin
framework en el cliente para las secciones estáticas.

El diseño es el concepto **K "Origen"**: base blanco y negro, ilustraciones
en tinta y un único acento de color vívido por visita. El acento se elige
entre cuatro (azul, naranja, verde, rojo) antes del primer pintado o se
recupera el elegido por el visitante; sin JavaScript, el acento es azul y
la página se lee completa.

## Stack

- **Astro 7** con TypeScript estricto, salida estática e i18n (`es` por
  defecto, `en`).
- **Islas mínimas** solo donde hacen falta: el script inline del acento y
  del tema, y el botón de modo oscuro. Nada de framework en el cliente;
  el JavaScript total debe quedar por debajo de 50 KB con gzip (lo revisa
  `npm run build`).
- **Vitest** para `scripts/` y `src/lib/`, **Playwright** contra el build
  para la página en ambos idiomas, acentos y anchos de pantalla.
- Node `>=22.23.4`.

El diseño vive en [DESIGN.md](DESIGN.md) y sus tokens en
`src/styles/tokens.css`: no se ponen colores, sombras ni radios nuevos
fuera de ahí (lo revisa `npm run check`). El brief y el mockup del
concepto son locales (la carpeta `docs/` no está en el repo): el
mockup es solo referencia de layout, textos, tamaños y colores, y nunca
se copia al sitio; las ilustraciones se sirven desde `src/assets/` con el
componente `Image` de Astro, en su proporción natural.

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

1. **Los repos públicos de `kharoldcanova` marcados en
   `content/overrides.yaml`.** Solo se muestran los repos con una entrada;
   el resto no sale en la página. Título = nombre del repo; resumen = descripción "About" (el mismo texto
   en `es` y `en` si no hay traducción); stack = lenguajes y topics;
   roles = topics según la tabla de `scripts/roles-map.mjs`. Los roles son
   solo la etiqueta de la tarjeta: nunca filtran la página. Un
   repo sin rol mapeado aparece igual, sin etiqueta.
2. **`content/overrides.yaml`** — qué repos se muestran y cómo, en un solo
   archivo: `repos` lleva una entrada por repo con los campos a reemplazar
   (`featured`, `order`, `big`, `bigLabel`, `summary`, `roles`, `links`,
   `icon`, …). Con `autoInclude: true` también entran solos los repos que
   no son fork ni están archivados, tienen descripción y tuvieron push en
   los últimos `maxAgeMonths` meses; entonces `hide` deja fuera los que
   no quieras.
3. **`content/projects.yaml`** — trabajos sin repo público, y
   **`content/profile.yaml`** — identidad, la introducción, las cifras y la
   nota "Ahora" del banner, las habilidades de "¿Qué es lo que puedo hacer?", la
   trayectoria de "Mi camino", contacto, SEO y textos de la interfaz
   (incluidos los textos de las imágenes).

### Agregar o curar un proyecto

- **Proyecto nuevo con repo:** hazlo público, ponle descripción
  (`gh repo edit --description "..."`) y agrega su entrada en
  `content/overrides.yaml`. Aparece en el siguiente build; los topics
  deciden sus roles.
- **Cambiar cómo se ve:** edita su entrada en `content/overrides.yaml` (a
  mano o con Pages CMS, ver abajo).
- **Quitar un proyecto:** borra su entrada de `content/overrides.yaml` (o
  de `content/projects.yaml`).
- **Trabajo sin repo público:** agrégalo a `content/projects.yaml`.

El build falla si un rol o un icono no existe, si `overrides.yaml` nombra
un repo que no existe o si un campo `{ es, en }` está incompleto. Una
descripción de GitHub sin traducir no es un error.

### Pages CMS

Los tres YAML de `content/` se pueden editar con formularios en
[app.pagescms.org](https://app.pagescms.org) (sin servidor propio). Los
formularios se definen en [`.pages.yml`](.pages.yml); cada guardado es un
commit a `main` y dispara el despliegue. Si agregas un campo nuevo a un
YAML, decláralo también en `.pages.yml` (una prueba lo revisa) y ten en
cuenta que al guardar, Pages CMS reescribe el archivo y puede borrar los
comentarios: las instrucciones van en las descripciones de `.pages.yml`.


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

- Hay tema claro y oscuro: sigue al sistema y el botón del header lo
  cambia (se guarda en `localStorage`). El acento sale al azar entre los
  cuatro en cada carga: un script inline en `<head>` lo elige antes del
  primer pintado y sin parpadeo. No se guarda ni se elige, y es el mismo
  en tema claro y oscuro. Con `prefers-reduced-motion` no hay transiciones.
- El contraste de cada acento está verificado en `DESIGN.md` 2.1:
  `--accent` como texto solo a 24px o más (el nombre y los años de "Mi
  camino"), `--on-accent` sobre el relleno de acento y `--accent-on-dark`
  sobre las bandas oscuras.
- Los proyectos van en dos grupos (destacados y demás) de tarjetas iguales dentro de cada rejilla sobre fondo blanco
  (tres columnas en escritorio, dos en tablet, una en el teléfono). Cada
  tarjeta muestra todo sin interacción: el nombre, los roles, la descripción,
  el stack y los botones "Ver demo" y "GitHub" cuando hay enlace real. Al
  pasar el cursor solo cambia el borde y el círculo del icono toma el acento.
  Contacto es una sección del menú, con el correo y las redes.
- El SEO es obligatorio: texto HTML real, `title`/`description` por
  idioma, Open Graph, pares `hreflang`, `sitemap.xml`, `robots.txt` y
  JSON-LD `Person` desde `profile.yaml`.
- El panel "Pregúntame" no forma parte del concepto K y no se renderiza;
  su backend queda fuera de alcance por ahora.
- El sitio anterior en Flutter quedó marcado con el tag `flutter-final`
  en el repo `kharoldcanova/kharoldcanova`.
