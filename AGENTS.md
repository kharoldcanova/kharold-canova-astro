# AGENTS.md

Portafolio personal de Kharold Canova (Full stack, AI Engineer, DevOps, Mobile).
Es un sitio estático hecho con Astro y publicado en GitHub Pages, en la raíz del dominio.


## Comandos

Se ejecutan desde la raíz del repo:

- npm ci: instala las dependencias.
- npm run content: regenera src/data/content.json a partir de los YAML de content/ y de los repos de GitHub.
- npm run dev: levanta el servidor local.
- npm run check: revisa que no haya colores ni sombras fuera de src/styles/tokens.css, y luego tipos
  (astro check) y lint.
- npm run test: corre las pruebas unitarias (Vitest) y luego las pruebas con Playwright contra el build.
- npm run build: corre primero content, luego genera dist/ y al final revisa que el JavaScript de la
  página no pase de 50 KB con gzip. Si pasa, el build falla.
- npm run preview: sirve dist/ en local.
- npm run social-preview: regenera public/social-preview.png, la imagen que se ve al compartir el enlace
  en redes. Córrelo a mano si cambias el nombre o los títulos en profile.yaml.

npm run content necesita la variable GITHUB_TOKEN para leer los repos. Si no está, o si no hay red, usa la
última copia de los repos guardada en src/data/github-repos.json, aplica igual los YAML de content/ y muestra
un aviso. Nunca subas un token al repo.


## Despliegue

El CI (.github/workflows/deploy.yml) hace npm ci, luego npm run check, npm run test y npm run build
(con GITHUB_TOKEN para leer los repos), y publica dist/ en el repo externo
kharoldcanova/kharoldcanova.github.io (rama main) con peaceiris/actions-gh-pages y el secreto TARGET_REPO_TOKEN.
Se ejecuta al hacer push a main, todas las noches (schedule) y a mano (workflow_dispatch).

El sitio se sirve desde la raíz. En astro.config.mjs deja base: '/' y site: 'https://kharoldcanova.github.io'.
No cambies ninguno de los dos sin revisar antes el destino del despliegue.


## Cómo está armado

- El contenido son datos, no HTML. Todo texto, número y enlace que se ve en el sitio sale de
  src/data/content.json, que lo genera scripts/build-content.mjs a partir de estas fuentes:
  - Los repos públicos de kharoldcanova en GitHub. Entran solos si no son fork, no están archivados,
    tienen descripción y tuvieron push en los últimos 12 meses (ese número es maxAgeMonths en
    content/overrides.yaml). De cada repo se toma: el título (nombre del repo), el resumen (la descripción
    "About", el mismo texto en español y en inglés si no hay traducción), el stack (lenguajes y topics) y
    los roles (los topics, según la tabla de scripts/roles-map.mjs). Los roles son solo la etiqueta que se
    ve en la tarjeta destacada: nunca filtran, ocultan ni atenúan proyectos. Un repo sin ningún rol en
    esa tabla sale igual, con roles vacío y sin etiqueta.
  - content/overrides.yaml: la curación de esos repos, toda en un solo archivo. En hide van los repos que no
    quieres mostrar. En repos va una entrada por repo (por su nombre) con los campos que quieras cambiar:
    featured, order, big, bigLabel, summary, roles, links, entre otros. Lo que pongas ahí reemplaza
    lo que viene de GitHub. Una entrada también trae un repo que no pasaría los filtros (por ejemplo, uno viejo).
  - content/projects.yaml: trabajos sin repo público (mm2, herramientas internas, trabajos para clientes).
  - content/profile.yaml: identidad, la introducción del banner, las habilidades de "¿Qué es lo que puedo
    hacer?", la trayectoria de "Mi camino", contacto, el título y la descripción para buscadores (seo) y
    los textos de la interfaz (ui): menú, botones, títulos de sección, nombres de los acentos y textos
    alternativos de las ilustraciones.

  Los componentes leen los datos desde src/lib/content.ts y nunca tienen textos escritos a mano.
  Para agregar o cambiar contenido se edita un YAML de content/, no un componente.
  Los demás repos no se tocan: no necesitan ningún archivo ni topic especial para aparecer.

- Cómo agregar o curar un proyecto:
  - Proyecto nuevo con repo: hazlo público y ponle descripción (gh repo edit --description "..."). Aparece en
    el siguiente build o en el build de cada noche. Los topics deciden sus roles (scripts/roles-map.mjs);
    si necesitas otra etiqueta, se pone con roles en su entrada de overrides.yaml.
  - Cambiar cómo se ve (cifra grande, resumen en inglés, roles, destacado, orden): agrega o edita su entrada
    en content/overrides.yaml, a mano, con Pages CMS o con /portfolio-add.
  - Ocultar un repo: agrega su nombre a hide en content/overrides.yaml.
  - Trabajo sin repo público: agrégalo a content/projects.yaml.
  - El build falla si un rol o un icono no existe, si overrides.yaml nombra un repo que no existe o si un campo
    { es, en } está incompleto. Una descripción de GitHub sin traducir no es un error.

- Pages CMS. Los tres YAML de content/ se pueden editar con formularios en app.pagescms.org (la versión
  online, sin servidor propio). Los formularios se definen en .pages.yml, en la raíz. Cada guardado es un
  commit a main, que dispara el despliegue. Si agregas un campo nuevo a uno de esos YAML, agrégalo también
  a .pages.yml (hay una prueba que lo revisa). Al guardar, Pages CMS reescribe el archivo y puede borrar los
  comentarios: las instrucciones importantes van en las descripciones de .pages.yml o en este archivo.

- Bilingüe. El español es el idioma por defecto en /, y el inglés está en /en/. Cada campo de texto del YAML
  es un objeto { es, en } y el build falla si falta uno de los dos idiomas. El CV en PDF sigue el idioma de la
  página: public/cv-kharold-canova.pdf (español) y public/cv-kharold-canova-en.pdf (inglés).

- Acento. El color de acento (azul, naranja, verde o rojo) es la única variación entre visitas: vive en
  data-accent sobre <html> y sale de los tokens --accent, --on-accent, --accent-ink y --accent-on-dark.
  Un script inline en <head> lo elige antes del primer pintado: el guardado en localStorage (try/catch) si
  existe, uno al azar si no. El visitante lo cambia con los swatches "Color de hoy" del header
  (aria-pressed, y la elección se guarda). Sin JavaScript, el acento es azul, los swatches no se muestran
  y la página se lee completa. No hay modo oscuro ni selector de roles: los roles nunca cambian qué se ve.

- Islas solo donde hacen falta: el script inline del acento y los swatches del header (AccentSwitcher).
  Nada de framework en el cliente para las secciones estáticas. El JavaScript total enviado debe quedar
  por debajo de 50 KB comprimido con gzip (se ve en la salida de npm run build).

- El panel "Pregúntame" no forma parte del concepto K y no se renderiza. Su backend también queda fuera
  de alcance: si vuelve, será con otro cambio de OpenSpec.

- El SEO es obligatorio, no un detalle: texto HTML real, title y description por idioma, Open Graph,
  pares hreflang, sitemap.xml, robots.txt y JSON-LD de tipo Person generado desde profile.yaml.

- Las ilustraciones en tinta viven en src/assets/ y se sirven con el componente Image de Astro, siempre
  en su proporción natural y con object-fit: contain, nunca estiradas. La copia desde las imágenes
  fuente del diseño es una tarea de implementación (tasks.md 4.1 del change migrate-to-astro).


## Diseño

- DESIGN.md es la referencia de diseño. Usa sus tokens (variables CSS en src/styles/tokens.css).
  No pongas colores, sombras ni radios nuevos directamente en los componentes.
- La dirección visual aprobada es el concepto K "Origen" (base blanco y negro, un acento vívido por
  visita, tema claro único). El brief y el mockup de diseño están en docs/design/k-origen/
  (BRIEF.md y reference.dc.html): úsalo solo como referencia de layout, textos, tamaños y colores; se reconstruye con
  componentes Astro y nunca se copia al sitio. El código sigue a DESIGN.md, nunca al revés.
- Tema claro siempre: no hay modo oscuro, ni botón de tema, ni se sigue la preferencia del sistema
  (prefers-color-scheme). Lo único que cambia entre visitas es el acento (sección "Acento" arriba).
- Forma de escribir (DESIGN.md 2.6): en primera persona, frases simples, sin frases típicas de CV en el cuerpo
  de la página. Cifras, fechas y stack salen del CV y de los repos. Nunca inventes un número.
  Si falta un dato, no se muestra.
- Accesibilidad: usa elementos button y a de verdad, foco visible, zonas táctiles de 44 px,
  aria-pressed en los swatches de acento y contraste AA en cada par texto/fondo (en DESIGN.md 2.1 está la
  tabla por acento: --accent como texto solo a 48px o más, --accent-ink para texto pequeño). Respeta
  prefers-reduced-motion: sin transiciones de color.


## Pruebas

- Vitest para scripts/ y src/lib/ (estructura del contenido, derivación de roles desde los topics de GitHub,
  que estén los dos idiomas, cobertura de .pages.yml).
- Prueba rápida con Playwright contra npm run preview: la página carga en español y en inglés, cambiar el
  acento con un swatch cambia el color y se mantiene al recargar, sin JavaScript el acento es azul y no hay
  swatches visibles, con reduced motion no hay transición, y no hay scroll horizontal en 320, 390, 768,
  1200 y 1440 px de ancho.
- Antes de dar una tarea por terminada deben pasar npm run check, npm run test y npm run build.


## Forma de trabajo

- OpenSpec está configurado en openspec/. Cada cambio vive en openspec/changes/NOMBRE/.
  Para saber el estado usa openspec status --change NOMBRE --json y openspec validate NOMBRE --strict,
  en vez de adivinar.
- El flujo para aplicar tareas está en .opencode/commands/opsx-apply.md
  (en Claude Code es /opsx-apply, ver .claude/commands/).
- Marca una tarea como hecha ([x]) en tasks.md solo después de que pase su verificación.
- Skills: usa design-md (del proyecto) para cualquier cambio en DESIGN.md o en los tokens.
  El índice de skills está en .atl/skill-registry.md.


## Cuidado con

- .playwright-mcp/ guarda capturas locales del MCP. Está en .gitignore y nunca se sube.
- README.md debe describir este proyecto (stack, flujo de contenido, despliegue).
  No lo dejes como la plantilla que trae el framework.
- Las imágenes van en src/assets/ y se usan con el componente Image de Astro. Los videos demo se alojan
  en GitHub (assets del repo) y se insertan con una imagen de portada; nunca se meten en el build.
- public/ se sirve tal cual (PDFs del CV, favicon, imagen para redes sociales). No pasa por el build.


## Límites

Nunca hagas commit de .env ni de ningún archivo que contenga secretos.


## Git

Commits convencionales: feat:, fix:, chore:, docs:.
Usa ramas solo para cambios grandes.
Formato de rama: tipo/descripcion-corta (por ejemplo, feat/author-uth).
