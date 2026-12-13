# AGENTS.md

Portafolio personal de Kharold Canova (Full stack, AI Engineer, DevOps, Mobile).
Es un sitio estático hecho con Astro y publicado en GitHub Pages, en la raíz del dominio.

Migración en curso: el sitio está pasando de Flutter Web a Astro con el cambio de OpenSpec
openspec/changes/migrate-to-astro/. Hasta terminar el grupo de tareas 7 de ese cambio, el código de Flutter
(lib/, test/, pubspec.yaml, web/) sigue en el repo y sus reglas están al final de este archivo.
No borres archivos de Flutter fuera de la tarea que lo indica.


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

El CI (.github/workflows/deploy.yml) hace npm ci, luego npm run build, y publica dist/ en el repo externo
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
    las lentes (los topics, según la tabla de scripts/lens-map.mjs). Un repo sin ninguna lente en esa tabla
    sale solo en la lente all.
  - content/overrides.yaml: la curación de esos repos, toda en un solo archivo. En hide van los repos que no
    quieres mostrar. En repos va una entrada por repo (por su nombre) con los campos que quieras cambiar:
    featured, order, big, bigLabel, summary, lenses, stack, links, entre otros. Lo que pongas ahí reemplaza
    lo que viene de GitHub. Una entrada también trae un repo que no pasaría los filtros (por ejemplo, uno viejo).
  - content/projects.yaml: trabajos sin repo público (mm2, herramientas internas, trabajos para clientes).
  - content/profile.yaml: identidad, lentes, experiencia, educación, certificaciones, "ahora aprendiendo",
    contacto, el título y la descripción para buscadores (seo) y los textos de la interfaz (ui): menú,
    botones y títulos de sección.

  Los componentes leen los datos desde src/lib/content.ts y nunca tienen textos escritos a mano.
  Para agregar o cambiar contenido se edita un YAML de content/, no un componente.
  Los demás repos no se tocan: no necesitan ningún archivo ni topic especial para aparecer.

- Cómo agregar o curar un proyecto:
  - Proyecto nuevo con repo: hazlo público y ponle descripción (gh repo edit --description "..."). Aparece en
    el siguiente build o en el build de cada noche. Los topics deciden sus lentes.
  - Cambiar cómo se ve (cifra grande, resumen en inglés, lentes, destacado, orden): agrega o edita su entrada
    en content/overrides.yaml, a mano, con Pages CMS o con /portfolio-add.
  - Ocultar un repo: agrega su nombre a hide en content/overrides.yaml.
  - Trabajo sin repo público: agrégalo a content/projects.yaml.
  - El build falla si una lente no existe, si overrides.yaml nombra un repo que no existe o si un campo
    { es, en } está incompleto. Una descripción de GitHub sin traducir no es un error.

- Pages CMS. Los tres YAML de content/ se pueden editar con formularios en app.pagescms.org (la versión
  online, sin servidor propio). Los formularios se definen en .pages.yml, en la raíz. Cada guardado es un
  commit a main, que dispara el despliegue. Si agregas un campo nuevo a uno de esos YAML, agrégalo también
  a .pages.yml (hay una prueba que lo revisa). Al guardar, Pages CMS reescribe el archivo y puede borrar los
  comentarios: las instrucciones importantes van en las descripciones de .pages.yml o en este archivo.

- Bilingüe. El español es el idioma por defecto en /, y el inglés está en /en/. Cada campo de texto del YAML
  es un objeto { es, en } y el build falla si falta uno de los dos idiomas. El CV en PDF sigue el idioma de la
  página: public/cv-kharold-canova.pdf (español) y public/cv-kharold-canova-en.pdf (inglés).

- Lentes. El reclutador elige una lente: all, ai, fullstack, devops o mobile. Cada proyecto tiene una lista
  lenses. La lente cambia el texto del hero, sus cifras, los proyectos destacados y la lista de stack.
  Toda esa lógica vive en una sola isla (src/components/LensSwitcher); el resto es HTML estático.
  Sin JavaScript, la página muestra la lente all con todos los proyectos y se puede leer completa.

- Islas solo donde hacen falta: el selector de lente, el botón de tema y el panel "Pregúntale".
  Nada de framework en el cliente para las secciones estáticas. El JavaScript total enviado debe quedar
  por debajo de 50 KB comprimido con gzip (se ve en la salida de npm run build).

- "Pregúntale" es opcional. Es un botón flotante que abre un panel pequeño. Nunca tapa el contenido y el sitio
  funciona igual sin él. Su backend queda fuera de alcance hasta que otro cambio de OpenSpec lo defina.

- El SEO es obligatorio, no un detalle: texto HTML real, title y description por idioma, Open Graph,
  pares hreflang, sitemap.xml, robots.txt y JSON-LD de tipo Person generado desde profile.yaml.


## Diseño

- DESIGN.md es la referencia de diseño. Usa sus tokens (variables CSS en src/styles/tokens.css).
  No pongas colores, sombras ni radios nuevos directamente en los componentes.
- La dirección visual aprobada es el concepto D2 "Lente del reclutador" (azul, modo claro y oscuro).
  Si D2 y DESIGN.md no coinciden, la tarea 1.1 de migrate-to-astro actualiza primero DESIGN.md.
  El código sigue al documento, nunca al revés.
- Primero el modo claro: la primera visita siempre se ve en claro. El modo oscuro se activa con el botón,
  se guarda en localStorage (dentro de un try/catch) y lo aplica un script inline antes de pintar la página,
  para que no haya parpadeo. No sigas la preferencia del sistema (prefers-color-scheme) de forma automática.
- Forma de escribir (DESIGN.md 2.6): en primera persona, frases simples, sin frases típicas de CV en el cuerpo
  de la página. Cifras, fechas y stack salen del CV y de los repos. Nunca inventes un número.
  Si falta un dato, no se muestra.
- Accesibilidad: usa elementos button y a de verdad, foco visible, zonas táctiles de 44 px,
  aria-pressed en los botones de lente y contraste de texto de 4.5:1. Respeta prefers-reduced-motion.


## Pruebas

- Vitest para scripts/ y src/lib/ (estructura del contenido, filtrado por lente, que estén los dos idiomas).
- Prueba rápida con Playwright contra npm run preview: la página carga en español y en inglés, cambiar de
  lente cambia el h1, el tema elegido se mantiene al recargar y no hay scroll horizontal en 320, 390, 768,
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


## Reglas de Flutter (temporales, hasta el grupo de tareas 7 de migrate-to-astro)

- Comandos: flutter pub get, flutter gen-l10n (después de editar los archivos .arb de lib/l10n/),
  flutter analyze y flutter build web --release --base-href "/".
  Nunca edites a mano los archivos app_localizations generados.
- PortfolioRepository tiene el contenido actual y es la fuente que se migra a los YAML de content/.
  El sitio en Flutter sigue siendo desplegable hasta que el despliegue de Astro lo reemplace.
