# DESIGN.md - Sistema de Diseño

> Este documento es la fuente de la verdad para la interfaz (UI) y la experiencia (UX) del portafolio.
> **Instrucción para la IA:** respeta estrictamente estos tokens, convenciones y reglas en cualquier código generado. No inventes colores, fuentes, sombras ni radios fuera de este sistema. Si un componente nuevo no está aquí, documenta primero sus tokens (Regla 4).
>
> Dirección visual aprobada: concepto **D2 "Lente del reclutador"** (azul, claro y oscuro). Referencia: el canvas "Propuestas de portafolio — Kharold Canova", artboards *D2 · Lente del reclutador · claro* y *· oscuro*. El canvas es un mockup; donde se aparta de este documento por accesibilidad o por las reglas de abajo, manda este documento.

---

## 1. Visión y Filosofía del Producto
* **Propósito:** Portafolio personal, sitio estático en Astro, que muestra a un reclutador el perfil que busca (Full stack, AI Engineer, DevOps o Mobile) con proyectos, experiencia, lo que estoy aprendiendo y los canales de contacto.
* **Estética Core:** Limpia y directa: el contenido manda, un solo acento azul y superficies neutras.
* **Principios de UX:**
  * **Claridad sobre ornamentación:** la información jerárquica debe leerse en menos de 3 segundos.
  * **El reclutador elige la lente:** una lente cambia el titular, las cifras, el énfasis de los proyectos y el stack; nunca oculta contenido.
  * **Feedback inmediato:** toda acción tiene respuesta visual instantánea (hover, active, focus).
  * **Accesibilidad:** contraste AA, objetivos táctiles de 44px, navegación completa por teclado y lector de pantalla, y todo legible sin JavaScript.

---

## 2. Design Tokens (La Fundación)

Los tokens viven como propiedades CSS en `src/styles/tokens.css`, para `:root` (claro) y `[data-theme="dark"]` (oscuro). Es el único archivo con valores de color.

### 2.1. Paleta de Colores
Utiliza nombres semánticos en lugar de valores absolutos en el código.

**Un solo acento por modo:** `--primary` es el único color de acento (azul `#1F4FD8` en claro, `#7FA2FF` en oscuro). `--primary-soft` es su fondo suave para chips y pills, no un segundo acento. No se usan rojos decorativos ni neón; bordes y superficies son neutros. `--success`, `--warning` y `--error` quedan reservados para estados, nunca para decorar.

| Token Semántico | Valor Hex / Light | Valor Hex / Dark | Uso Principal |
| :--- | :--- | :--- | :--- |
| `--bg-base` | `#F7F8FA` | `#0A0E1A` | Fondo principal de la página |
| `--bg-surface` | `#FFFFFF` | `#111729` | Certificaciones, panel de lentes, panel "Pregúntame", chips de stack, destacada atenuada |
| `--bg-elevated` | `#EEF1F6` | `#1A2238` | Hover de botones ghost; bloque de contacto en oscuro |
| `--text-primary` | `#0E1525` | `#E8ECF6` | Títulos y texto principal |
| `--text-secondary` | `#556074` | `#9AA4BC` | Subtítulos, metadatos, etiquetas, enlaces del header |
| `--primary` | `#1F4FD8` | `#7FA2FF` | Único acento: botón principal, lente activa, tarjeta destacada, cifras, enlaces |
| `--primary-soft` | `#E8F0FF` | `#152045` | Fondo de chips de lente y de la pill de disponibilidad |
| `--on-primary` | `#FFFFFF` | `#0A1433` | Texto e iconos sobre `--primary` |
| `--success` | `#166534` | `#4ADE80` | Estados: punto de disponibilidad, confirmaciones |
| `--warning` | `#92400E` | `#FACC15` | Alertas, advertencias |
| `--error` | `#B91C1C` | `#F87171` | Errores, acciones destructivas |
| `--border` | `#111111` | `#3F3F46` | Bordes fuertes: botón outline |
| `--border-subtle` | `#E3E6ED` | `#232B42` | Bordes de tarjetas y paneles, divisores, header |
| `--focus-ring` | `#1F4FD8` | `#7FA2FF` | Anillo de foco (= `--primary`) |
| `--content-max` | `1200px` | `1200px` | Ancho máximo del contenido |

Todo par texto/fondo usado cumple WCAG AA (4.5:1) en ambos temas; lo comprueba `tests/unit/contrast.test.mjs`.

### 2.2. Tipografía
* **Sans:** `Inter` para todo, en los dos temas (`--font-sans`). Autoalojada (Fontsource), sin Google Fonts en tiempo de ejecución.
* **Monospace:** `JetBrains Mono` (`--font-mono`) solo para chips, kickers y etiquetas pequeñas (pill de disponibilidad, "Estoy contratando para…", contador de casos, "Stack · lente", monograma).
* El modo oscuro solo cambia la paleta, nunca la tipografía. Las cifras usan `font-variant-numeric: tabular-nums`.

| Estilo | Tamaño (Desktop) | Tamaño (Mobile) | Peso | Line Height | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Headline** (h1 de la lente) | 58px | 36px | Bold (700) | 1.04 | -0.035em |
| **Hero Lead** | 19px | 17px | Regular (400) | 1.6 | 0 |
| **Stat** (cifra del hero) | 30px | 24px | Bold (700) | 1.1 | -0.02em |
| **Tile Figure** (cifra de la tarjeta) | 36px | 30px | Bold (700) | 1.0 | -0.03em |
| **Heading 2** (título de sección) | 24px | 20px | SemiBold (600) | 1.3 | -0.01em |
| **Heading 3** (título de tarjeta, rol) | 17px | 16px | SemiBold (600) | 1.4 | 0 |
| **Body Large** | 16px | 15px | Regular (400) | 1.5 | 0 |
| **Body Regular** | 14px | 14px | Regular (400) | 1.5 | 0 |
| **Caption** (sans) | 13px | 13px | Regular (400) | 1.45 | 0 |
| **Label Mono** | 12px | 12px | Medium (500) | 1.4 | 0 |
| **Chip Mono** | 11px | 11px | Medium (500) | 1.3 | 0 |

### 2.3. Espaciado y Dimensiones (Grid de 4px / 8px)
* `xs`: 4px · `sm`: 8px · `md`: 16px · `lg`: 24px · `xl`: 32px · `2xl`: 48px · `3xl`: 64px
* **Objetivo táctil:** 44px mínimo para todo botón y enlace de control (`--touch-min`).

### 2.4. Bordes y Radios (Border Radius)
* `radius-sm`: 6px (chips, monograma)
* `radius-md`: 10px (botones, botones de lente, controles interactivos)
* `radius-lg`: 18px (proyecto destacado, panel de lentes, panel "Pregúntame", contacto)
* `radius-full`: 9999px (pills, botón flotante)

### 2.5. Layout y Navegación
* **Contenido:** ancho máximo `--content-max` (1200px), centrado, con gutters de 32px (20px bajo 600px). Header, hero y secciones comparten el mismo borde izquierdo.
* **Breakpoints:** el hero pasa a una columna bajo ~920px (flex con wrap: izquierda `flex: 999 1 560px`, panel `flex: 1 1 340px`). El índice de proyectos es una sola columna de filas, sin tarjetas (3.5). El nombre del header se oculta bajo 480px. Todo se prueba a 320, 390, 768, 920, 1200 y 1440px.
* **Header:** estático, sobre `--bg-base`, con borde inferior de 1px en `--border-subtle`. Sin fondo que cambie al hacer scroll.
* **Foco:** anillo visible de 2px con `--focus-ring` y separación de 2px.
* **Separación entre secciones:** borde superior de 1px en `--border-subtle`; sin eyebrows numerados, el título basta.

### 2.6. Voz del contenido
* Primera persona y frases que diría una persona. Nada de fórmulas de CV en el cuerpo de la página ("tiempo completo", "único responsable", listas de palabras clave como eyebrow).
* Español neutro de América Latina, con tono peruano: nada de términos ni giros peninsulares (nada de "ordenador", "coger", "dar de alta" por crear una cuenta, ni el pretérito perfecto para un pasado cerrado tipo "¿dónde has trabajado?"). Se dice "computadora", "teléfono/celular", "trabajaste", "pantalla" e "interfaz". ("Apps móviles" y "móvil" como adjetivo sí son de uso normal en Perú.)
* La única fórmula de estado permitida es la pill de disponibilidad (`availability` en `profile.yaml`).
* Los datos (cifras, fechas, stack) salen del CV y de los repos, y no se inventan. Si falta un dato, no se muestra.

### 2.7. Movimiento
* `--motion-duration`: 220ms; `--motion-curve`: `cubic-bezier(0.33, 1, 0.68, 1)` (easeOutCubic).
* Solo se animan cambios de estado (énfasis de tarjetas al cambiar de lente, hover, apertura del panel). No hay animaciones de entrada.
* Con `prefers-reduced-motion: reduce` todas las transiciones se anulan.

---

## 3. Componentes Base y Estados Obligatorios

Cualquier componente interactivo **debe** contemplar los siguientes estados visuales:
1. **Default:** estado base del componente.
2. **Hover:** cambio sutil de tono o de borde.
3. **Active / Pressed:** al hacer clic o tocar.
4. **Focus:** anillo visible con `--focus-ring`.
5. **Disabled:** opacidad `0.5`, cursor `not-allowed`, sin eventos.

### 3.1. Botones
* **Primary:** fondo `--primary`, texto `--on-primary`, radio `radius-md`, alto mínimo 44px, peso 600.
* **Secondary / Outline:** fondo transparente, borde `--border`, texto `--text-primary`.
* **Ghost / Icono:** fondo `--bg-surface`, borde `--border-subtle`, 44×44px; hover con `--bg-elevated`. Los botones de solo icono llevan `aria-label`.

### 3.2. Hero
* **Izquierda:** pill de disponibilidad (`--primary-soft`, texto `--primary`, Label Mono, punto en `--success`: es un estado), h1 de la lente (Hero Headline), descripción de la lente (Hero Lead en `--text-secondary`, máx. 620px) y tres cifras de la lente (Stat en `--primary` + Caption en `--text-secondary`).
* **Derecha:** panel de lentes (3.4).
* Sin imagen de fondo, retrato ni animación. El HTML del servidor trae siempre la lente `all`.

### 3.3. Navegación
* Header: monograma `kc` (28×28, `--primary` con `--on-primary`, Label Mono, `radius-sm`) + nombre · `Trabajo`, `Stack`, `CV.pdf` (Body Regular en `--text-secondary`) · cambio de idioma `ES/EN` (conserva el ancla) · botón de tema (Ghost / Icono, `aria-pressed`) · botón primario `Escríbeme` (mailto).
* Bajo 720px los enlaces y controles envuelven en una segunda línea; no hay drawer.
* Orden de la página: Header · Hero (con panel de lentes) · Proyectos · Ahora estoy aprendiendo · Experiencia y formación · Stack · Contacto · Footer · botón flotante "Pregúntame".

### 3.4. Panel de lentes
* Contenedor `--bg-surface`, borde `--border-subtle`, `radius-lg`, padding 10px. Kicker "Estoy contratando para…" en Label Mono `--text-secondary`.
* Cinco botones `<button>` en este orden: all, AI Engineer, Full stack, DevOps, Apps móviles (Flutter). Cada uno: etiqueta (15px, 600), contador "N casos" (Chip Mono) e hint (Caption). Alto mínimo 44px, `radius-md`, `aria-pressed`.
* Activo: fondo `--primary`, texto `--on-primary`. Inactivo: transparente con hover en `--bg-elevated`.
* Sin JavaScript el panel no se muestra (nada de controles inertes).

### 3.5. Índice de proyectos (editorial, sin tarjetas)
* Una sola columna de filas separadas por 1px `--border-subtle`, sin cajas, bordes redondeados ni chips visibles: el reclutador escanea título → frase → cifra en una pasada. Título de sección visible ("Trabajo", Heading 2).
* Por fila solo tres cosas: título del proyecto (Heading 2, peso 600), una frase en `--text-secondary` (Body Large, máx. 56ch) y la cifra a la derecha en `--primary` (Tile Figure) con su etiqueta debajo en Caption `--text-secondary`. Sin `big` no se deja hueco. Las lentes no se imprimen en la fila (siguen en `data-lenses` para el énfasis por lente).
* Con enlace, la fila entera es un `<a>` con una flecha de trazo a la derecha; hover/foco: fondo `--primary-soft` y flecha en `--primary`. La **primera** destacada es un bloque relleno `--primary` con `--on-primary` (`radius-lg`, padding inline), el único momento de color lleno de la sección. Sin enlace es un `<article>` no enfocable y sin flecha.
* **Atenuada** (no pertenece a la lente elegida): título, frase, cifra y flecha en `--text-secondary`, y la destacada pierde el relleno (fondo `--bg-surface`, borde `--border-subtle`, conserva el radio). Nunca se atenúa con opacidad, para mantener 4.5:1. Sigue visible, enfocable y clicable.
* En móvil la cifra va bajo el título, alineada a la izquierda; la flecha queda a la derecha ocupando ambas filas.

### 3.6. Secciones de contenido
* **Ahora estoy aprendiendo:** lista corta (máx. 5) con fecha en Label Mono `--text-secondary` y texto en Body Large; enlace opcional. Si la lista está vacía, la sección no se renderiza.
* **Experiencia (formato CV):** cada puesto se lee como una entrada de CV, no como un párrafo: riel vertical `--border-subtle` con punto `--primary` por puesto; columna de fechas a la izquierda (periodo `sep 2023 – sep 2026` / `Sep 2023 – Sep 2026` en Label Mono `--primary` y ubicación debajo en `--text-secondary`), rol en Heading 2 con peso 600, empresa en `--primary` con peso 600, y viñetas de logros en primera persona. En móvil las fechas van encima del rol, en una sola columna.
* **Formación:** subtítulo en Heading 3 y una línea por ítem: grado en peso 600 y escuela en `--text-secondary`, periodo al inicio en Label Mono.
* **Certificaciones (destacadas, nunca mezcladas en la lista de formación):** subtítulo en Heading 3 y rejilla de tarjetas (`--bg-surface`, borde `--border-subtle`, `radius-md`, 2 columnas en escritorio y 1 en móvil): arriba, icono de medalla en trazo + emisor en Label Mono `--primary` con peso 600 y chip de año (`--primary-soft`); debajo, el título en Body. Las certificaciones son un logro visible, no una línea más.
* **Stack:** etiqueta "Stack · <lente>" en Label Mono `--text-secondary` y chips (14px, `--bg-surface`, borde `--border-subtle`, `radius-sm`) de la lente activa.
* **Contacto:** en claro, fondo `--primary` con `--on-primary`; en oscuro, `--bg-elevated` con `--text-primary`. Título, una frase y canales como píldoras con icono SVG de trazo (`currentColor`, 20px, `aria-hidden="true"`) + etiqueta: sobre para el email (texto grande y seleccionable, el icono va en un círculo con borde `currentColor`), LinkedIn, GitHub y Medium en píldoras de borde `currentColor` y radio completo; la línea de ubicación e idiomas lleva un pin discreto. Los iconos destacan sin colores nuevos. `radius-lg`.
* **Footer:** `--bg-base` con borde superior `--border-subtle`, nombre y año.

### 3.7. "Pregúntame" (opcional)
* Botón flotante abajo a la derecha: pill `--primary` / `--on-primary`, alto 48px, borde de 1px `--border-subtle` en lugar de sombra.
* Panel: `--bg-surface`, borde `--border-subtle`, `radius-lg`, ancho 330px (máx. `100vw - 48px`). Título, una frase, preguntas sugeridas que enlazan a secciones y un enlace `mailto` de respaldo.
* Usa el atributo HTML `popover`: abre y cierra con el botón, `Escape` o un clic fuera, y el foco vuelve al botón, también sin JavaScript. Seguir una pregunta sugerida cierra el panel. Nunca tapa el contenido de forma permanente.

### 3.8. Imagen para redes (`public/social-preview.png`)
* 1200×630, tema claro, una sola imagen para los dos idiomas (los títulos de `jobTitles` no se traducen).
* Fondo `--bg-base` con padding de 72px. Arriba: monograma (`--primary` con `--on-primary`, `radius-sm`). En el centro: nombre en Hero Headline a 84px en `--text-primary` y, debajo, los títulos de `jobTitles` en Label Mono a 22px en `--text-secondary`, separados por `·` (un título nunca se corta en dos líneas). Abajo: el dominio en Label Mono a 22px en `--primary` y una barra de 10px en `--primary` en el borde inferior.
* La genera `npm run social-preview` desde `content.json` y `tokens.css`; no se dibuja a mano.

---

## 4. Guías de Implementación para la IA

* **Regla 1 (Cero Hardcoding):** nunca uses colores literales (hex, `rgb()`, `hsl()`) en componentes, páginas ni layouts. Usa siempre los tokens de la sección 2. Lo verifica el script de auditoría de tokens en `npm run check`.
* **Regla 2 (Responsive):** mobile-first, con Flexbox o Grid y `flex-wrap`. Sin scroll horizontal en ningún ancho probado.
* **Regla 3 (Naming):** kebab-case para clases CSS y archivos de estilos; PascalCase para componentes Astro.
* **Regla 4 (Componentes nuevos):** si se añade un componente que no está aquí, documenta primero su estructura de tokens en este archivo.
* **Regla 5 (Light-first):** la primera visita siempre usa el tema claro. El oscuro es opt-in con el botón de tema, se guarda en `localStorage` y se aplica antes del primer pintado. No se sigue `prefers-color-scheme`.
* **Regla 6 (Tokens, no hex):** los únicos valores de color viven en `src/styles/tokens.css`.
* **Regla 7 (Hero sin imagen):** el hero no carga imágenes de fondo ni retratos.
* **Regla 8 (Contenido como datos):** ningún texto visible se escribe en un componente; todo sale de `src/data/content.json`.

---

## 5. Elevación

* **Sombra:** ninguna. La jerarquía se expresa con superficies, bordes de 1px y cambios de color; no se usa `box-shadow`. El botón flotante usa un borde de 1px en lugar de la sombra del mockup.
