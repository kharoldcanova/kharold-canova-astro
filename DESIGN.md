# DESIGN.md - Sistema de Diseño

> Este documento es la fuente de la verdad para la interfaz (UI) y la experiencia (UX) del portafolio.
> **Instrucción para la IA:** respeta estrictamente estos tokens, convenciones y reglas en cualquier código generado. No inventes colores, fuentes, sombras ni radios fuera de este sistema. Si un componente nuevo no está aquí, documenta primero sus tokens (Regla 4).
>
> Dirección visual aprobada: concepto **K "Origen"** (blanco y negro, un acento vívido por visita). Referencias en `docs/design/k-origen/`: `BRIEF.md` (brief del concepto) y `reference.dc.html` (mockup de una herramienta de diseño). El mockup es solo referencia de layout, textos, tamaños y colores: se reconstruye con componentes Astro y nunca se copia al sitio. Donde el mockup se aparta de este documento por accesibilidad o por la regla de tokens, manda este documento.

---

## 1. Visión y Filosofía del Producto
* **Propósito:** Portafolio personal, sitio estático en Astro, que muestra el trabajo de Kharold Canova (full stack, AI Engineer, DevOps y apps móviles) con proyectos, trayectoria y canales de contacto.
* **Estética Core:** Blanco y negro con ilustraciones en tinta y un único acento de color vívido por visita, elegido entre cuatro. El color es la única variación entre visitas; el layout es siempre el mismo.
* **Principios de UX:**
  * **Claridad sobre ornamentación:** la información jerárquica debe leerse en menos de 3 segundos.
  * **Un color, sin intención oculta:** el acento cambia el nombre, el fondo de proyectos, las píldoras de contacto y la banda final; nunca filtra, ordena ni oculta contenido.
  * **Feedback inmediato:** toda acción tiene respuesta visual instantánea (hover, active, focus, cambio de acento).
  * **Accesibilidad:** contraste AA, objetivos táctiles de 44px, navegación completa por teclado y lector de pantalla, y todo legible sin JavaScript (con el acento azul por defecto).

---

## 2. Design Tokens (La Fundación)

Los tokens viven como propiedades CSS en `src/styles/tokens.css`. Es el único archivo con valores de color. **Hay un solo tema, claro:** no existe modo oscuro ni variante por sistema; la única variación es el acento (`data-accent` en `<html>`, sección 3.4).

### 2.1. Paleta de Colores
Utiliza nombres semánticos en lugar de valores absolutos en el código.

**Base en blanco y negro** (del brief de K):

| Token semántico | Valor | Uso principal |
| :--- | :--- | :--- |
| `--paper` | `#FFFFFF` | Fondo de la página y de las secciones claras, tarjetas de proyecto, círculos de iconos |
| `--ink` | `#0A0A0A` | Texto principal, sección "¿Qué puedo hacer?", botones primarios, tarjeta de la cifra del banner |
| `--text-2` | `#222222` | Cuerpo sobre blanco: introducción del banner, frase de cada tarjeta de proyecto |
| `--text-3` | `#444444` | Texto secundario sobre blanco: párrafos de "Mi camino" |
| `--text-4` | `#555555` | Metadatos sobre blanco: etiqueta "Color de hoy", roles y etiqueta de la cifra en tarjetas, © del footer |
| `--text-on-ink` | `#FFFFFF` | Texto sobre `--ink`: títulos y texto de la sección oscura, botones `--ink` |
| `--text-on-ink-2` | `#CFCFCF` | Texto secundario sobre `--ink`: frases de "¿Qué puedo hacer?", etiqueta de la tarjeta de cifra |
| `--text-on-ink-3` | `#9A9A9A` | Línea de herramientas en la sección `--ink` (12px) |
| `--line` | `#EDEDED` | Divisores generales y borde inferior del header |
| `--line-strong` | `#E3E3E3` | Separador del grupo "Color de hoy" en el header |
| `--focus-ring` | `var(--accent-ink)` | Anillo de foco sobre fondo claro; sobre un fondo de acento se usa `var(--on-accent)` en ese contexto |
| `--content-max` | `1360px` | Ancho máximo del contenido |

**Acentos** (`data-accent` en `<html>`; cada uno define `--accent`, `--on-accent`, `--accent-ink` y `--accent-on-dark`). El `azul` es el valor por defecto del HTML servido: sin JavaScript, siempre azul.

| Nombre | `data-accent` | `--accent` | `--on-accent` | `--accent-ink` (texto pequeño sobre blanco) | `--accent-on-dark` (sobre `--ink`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Azul (por defecto) | `azul` | `#1F4FD8` | `#FFFFFF` | `#1F4FD8` | `#7FA2FF` |
| Naranja | `naranja` | `#F4511E` | `#0A0A0A` | `#C2360B` | `#FF8A65` |
| Verde | `verde` | `#00A152` | `#0A0A0A` | `#007A3D` | `#4CE08A` |
| Rojo | `rojo` | `#F0163F` | `#0A0A0A` | `#C8102E` | `#FF6B86` |

Reglas de uso del acento (de ellas depende el contraste de abajo):

* `--accent` como texto solo a 48px o más (el nombre del banner). Todo texto de acento menor usa `--accent-ink`.
* El texto y los iconos sobre un relleno de acento usan `--on-accent` (nunca otro color).
* Sobre `--ink` el acento se escribe con `--accent-on-dark`; nunca con `--accent` (en azul, `#1F4FD8` sobre `#0A0A0A` da 2.99:1 y no pasa ni como texto grande).
* Los swatches son la única excepción de color por elemento: cada botón lleva su propio color definido en `tokens.css` por su opción de acento, nunca un literal en el componente.

**Contraste AA verificado** (WCAG, calculado sobre estos valores; lo comprueba una prueba unitaria en la implementación):

| Par texto/fondo | Azul | Naranja | Verde | Rojo | Exigencia |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--accent-ink` sobre `--paper` (texto normal) | 6.63:1 | 5.49:1 | 5.45:1 | 5.88:1 | AA normal 4.5:1 |
| `--on-accent` sobre `--accent` (texto normal) | 6.63:1 | 5.70:1 | 5.86:1 | 4.61:1 | AA normal 4.5:1 |
| `--accent-on-dark` sobre `--ink` (texto normal) | 8.03:1 | 8.56:1 | 11.63:1 | 7.26:1 | AA normal 4.5:1 |
| `--accent` sobre `--paper` (solo ≥48px) | 6.63:1 | 3.48:1 | 3.38:1 | 4.29:1 | AA texto grande 3:1 |

En naranja, verde y rojo, `--accent` sobre blanco **no** pasa AA normal (4.5:1); por eso la regla de los 48px. Los pares de la base también pasan AA normal: `--ink`/`--paper` 19.80:1, `--text-2`/`--paper` 15.91:1, `--text-3`/`--paper` 9.74:1, `--text-4`/`--paper` 7.46:1, `--text-on-ink-2`/`--ink` 12.71:1, `--text-on-ink-3`/`--ink` 7.04:1.

**Reservados para estados** (nunca para decorar, y ningún componente de K los usa por defecto): `--success` `#166534`, `--warning` `#92400E`, `--error` `#B91C1C`.

### 2.2. Tipografía
* **Poppins para todo** (`--font-sans`), autoalojada (Fontsource), sin Google Fonts en tiempo de ejecución. Pesos usados: 300, 400, 500, 600, 700, 800 y 900. Sin familia monoespaciada: ningún texto de K la necesita.
* El nombre del banner usa el peso **300**; es el único texto en ese peso.
* Las cifras usan `font-variant-numeric: tabular-nums` cuando el número se alinea en columnas.

| Estilo | Tamaño (Desktop) | Tamaño (Mobile) | Peso | Line Height | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Nombre del banner** (h1, dos líneas) | `clamp(56px, 9.6vw, 148px)` | `clamp(56px, 9.6vw, 148px)` | Light (300) | 0.92 | -0.035em |
| **Título de sección** | `clamp(32px, 4vw, 52px)` | `clamp(32px, 4vw, 52px)` | ExtraBold (800) | 1.1 | -0.03em |
| **Título de contacto** | `clamp(36px, 6vw, 84px)` | `clamp(36px, 6vw, 84px)` | Black (900) | 0.95 | -0.04em |
| **Nombre de proyecto** | 30px | 30px | ExtraBold (800) | 1.1 | -0.02em |
| **Cifra de proyecto / de la tarjeta del banner** | 30px / 34px | 30px / 34px | ExtraBold (800) | 1.1 | -0.03em |
| **Heading 3** (habilidad, título de fila) | 22px | 20px | Bold (700) | 1.3 | -0.01em |
| **Intro del banner** | 21px | 18px | Regular (400) | 1.6 | 0 |
| **Body Large** | 17px | 16px | Regular (400) | 1.55 | 0 |
| **Body Regular** | 15px | 15px | Regular (400) | 1.55 | 0 |
| **Caption** | 13px | 13px | Regular (400) | 1.45 | 0 |
| **Label** | 12px | 12px | Medium (500) | 1.4 | 0 |

### 2.3. Espaciado y Dimensiones (Grid de 4px / 8px)
* `xs`: 4px · `sm`: 8px · `md`: 16px · `lg`: 24px · `xl`: 32px · `2xl`: 48px · `3xl`: 64px
* **Objetivo táctil:** 44px mínimo para todo botón y enlace de control (`--touch-min`). En los swatches de acento, el área táctil es de 44×44px y el círculo visible mide 22px (el mockup dibuja solo el círculo; manda esta regla de accesibilidad).

### 2.4. Bordes y Radios (Border Radius)
* `radius-md`: 14px (botón "Ir al proyecto")
* `radius-button`: 20px ("Descargar CV", LinkedIn/GitHub, "Envíame un correo", tarjeta de la cifra del banner)
* `radius-card`: 28px (tarjetas de proyecto, las únicas tarjetas grandes de la página)
* `radius-full`: 9999px (píldora de disponibilidad, círculos de iconos, swatches, píldoras "También:")

Sin bordes en las ilustraciones ni en el retrato: van sobre blanco, sin caja.

### 2.5. Layout y Navegación
* **Contenido:** ancho máximo `--content-max` (1360px), centrado, con gutters de 32px (20px bajo 600px). Header, banner y secciones comparten el mismo borde izquierdo.
* **Estructura (de arriba abajo):** Header · Banner (nombre + retrato en tinta) · ¿Qué es lo que puedo hacer? (banda `--ink`) · Proyectos (banda de acento) · Mi camino (imagen ancha en tinta + filas) · Contacto (banda de acento y cierre sobre blanco).
* **Breakpoints:** el banner pasa a una columna bajo ~920px (flex con wrap: izquierda `flex: 999 1 620px`, retrato `flex: 1 1 360px` con `max-width: 480px`); en móvil el retrato va debajo del texto, como máximo a 480px de ancho. Las tarjetas de proyecto van una por fila en móvil. Todo se prueba a 320, 390, 768, 1200 y 1440px, sin scroll horizontal.
* **Header:** fijo al hacer scroll (`sticky`), blanco, con borde inferior de 1px en `--line`.
* **Foco:** anillo visible de 2px con `--focus-ring` y separación de 2px (sobre fondos de acento, `var(--on-accent)`).
* **Separación entre secciones:** las bandas de color a todo ancho (`--ink` y acento); las secciones sobre blanco sin divisor entre sí, salvo las líneas `--line` dentro de "Mi camino".

### 2.6. Voz del contenido
* Primera persona y frases que diría una persona. Nada de fórmulas de CV en el cuerpo de la página ("tiempo completo", "único responsable", listas de palabras clave como eyebrow).
* Español neutro de América Latina, con tono peruano: nada de términos ni giros peninsulares (nada de "ordenador", "coger", "dar de alta" por crear una cuenta, ni el pretérito perfecto para un pasado cerrado tipo "¿dónde has trabajado?"). Se dice "computadora", "teléfono/celular", "trabajaste", "pantalla" e "interfaz". ("Apps móviles" y "móvil" como adjetivo sí son de uso normal en Perú.)
* La única fórmula de estado permitida es la píldora de disponibilidad (`availability` en `profile.yaml`).
* Los datos (cifras, fechas, stack) salen del CV y de los repos, y no se inventan. Si falta un dato, no se muestra.

### 2.7. Movimiento
* `--motion-duration`: 300ms para los cambios de color y fondo del acento; `--motion-curve`: `ease`.
* Solo se animan cambios de estado (color/fondo al cambiar de acento, hover). No hay animaciones de entrada.
* Con `prefers-reduced-motion: reduce` todas las transiciones se anulan (duración 0).

### 2.8. Imágenes e ilustraciones
* Las ilustraciones en tinta son parte de la identidad: el retrato (`ink-portrait-hd.jpg`, 1024×2048, proporción 1:2) y la imagen ancha (`ink-wide-hd.jpg`, 2052×1536, proporción 4:3). Son los originales de 2023, limpiados a blanco puro.
* **Nunca se deforman:** siempre en su proporción natural con `object-fit: contain`, sin recorte forzado. Los archivos viven en `src/assets/` y se sirven con el componente `Image` de Astro (responsive widths, WebP/AVIF). En el mockup la ancha se dibuja a 1368:1024, que es la misma proporción 4:3 del archivo.
* Van sobre `--paper`, sin marco, caja ni sombra. El retrato va alineado abajo en su columna, con `max-height: 820px`.
* Los textos alternativos salen de los datos de contenido (`{ es, en }`), no escritos a mano en el componente.

---

## 3. Componentes Base y Estados Obligatorios

Cualquier componente interactivo **debe** contemplar los siguientes estados visuales:
1. **Default:** estado base del componente.
2. **Hover:** cambio sutil de tono o de borde (nunca opacidad sobre texto: baja el contraste).
3. **Active / Pressed:** al hacer clic o tocar; en los swatches, el seleccionado expone `aria-pressed="true"`.
4. **Focus:** anillo visible con `--focus-ring`.
5. **Disabled:** opacidad `0.5`, cursor `not-allowed`, sin eventos. Ningún enlace de proyecto se renderiza deshabilitado: sin enlace real, no hay botón ni píldora enlazada.

### 3.1. Botones
* **Primario (tinta):** fondo `--ink`, texto `--text-on-ink`, radio `radius-button`, alto mínimo 44px, peso 600. Es el botón "Descargar CV" (alto 60px), "Envíame un correo" (alto 64px, 18px, peso 700) y "Ir al proyecto" (alto 50px, radio `radius-md`, ancho mínimo 180px).
* **Acento:** píldoras LinkedIn/GitHub del banner: fondo `--accent`, texto `--on-accent`, radio `radius-button`, alto 60px, padding 0 28px, peso 600, 16px.
* **Píldora sobre acento ("También:"):** fondo `--paper`, texto `--ink`, radio `radius-full`, alto mínimo 44px, 14px peso 600; la frase que acompaña al nombre va en `--text-4` (nunca con opacidad).

### 3.2. Banner (hero)
* **Izquierda** (`flex: 999 1 620px`, padding 88px 0 72px, columna con gap 28px, centrada en vertical): píldora de disponibilidad (borde 1.5px `--ink`, radio completo, 14px peso 600, punto de 9px en `--accent`), nombre en dos líneas (`KHAROLD` / `CANOVA`, estilo Nombre del banner, color `--accent`), introducción de 21px en `--text-2` (máx. 620px, con los roles en negrita) y los tres botones (CV en tinta, LinkedIn y GitHub en acento).
* **Derecha** (`flex: 1 1 360px`, `max-width: 480px`, relativa): el retrato en tinta a su proporción natural (2.8), alineado abajo. Sobre su esquina inferior izquierda se superpone la tarjeta de la cifra: fondo `--ink`, radio `radius-button`, padding 18px 22px, ancho mínimo 220px; la cifra en `--accent-on-dark` (34px, 800) y la etiqueta en `--text-on-ink-2` (13px). En móvil la tarjeta queda dentro del viewport (sin desplazamiento negativo que desborde).

### 3.3. Navegación
* Header fijo (`sticky`), blanco, borde inferior 1px `--line`, alto mínimo 84px: `KHAROLD.` (22px, 800; el punto va en `--accent-ink` y es decorativo: el nombre se lee en `--ink` sin depender de él) · navegación `Qué hago`, `Proyectos`, `Trayectoria` (15px, 500, `--ink`, anclas `#hago`, `#proyectos`, `#trayectoria`) · cambio de idioma `ES/EN` (15px, 500, conserva el ancla; el mockup solo muestra la versión en español, pero el sitio es bilingüe) · grupo "Color de hoy" (3.4).
* Bajo ~720px los enlaces y controles envuelven en una segunda línea; no hay drawer.

### 3.4. Acento del día y swatches
* El acento activo vive en `data-accent` sobre `<html>` (uno de `azul`, `naranja`, `verde`, `rojo`); el HTML servido trae `azul`.
* Un script inline en `<head>`, antes del primer pintado, pone el acento guardado o uno al azar y añade la clase `js` a `<html>`. Sin JavaScript no se ve ningún swatch (ningún control inerte) y todo se lee en azul.
* Cuatro botones `<button>` de 44×44px de área táctil con un círculo visible de 22px del color de su opción, `aria-label="Usar color …"` y `aria-pressed` según el activo. El seleccionado: borde `--paper` de 2px y outline de 2px en `--ink` (sin sombra: la elevación de este sistema no usa `box-shadow`).
* Al hacer clic, el acento se aplica y se guarda en `localStorage` dentro de un try/catch (si el almacenamiento falla, el acento vale solo para la visita). Los cambios de color/fondo transicionan en 300ms; nada transiciona con `prefers-reduced-motion`.
* El grupo lleva la etiqueta "Color de hoy" (12px en `--text-4`) y un separador izquierdo de 1px en `--line-strong`.

### 3.5. ¿Qué es lo que puedo hacer?
* Sección de fondo `--ink` y texto `--text-on-ink`; interior a 1360px con padding 112px 32px.
* Título de sección centrado (margen inferior 64px). Debajo, cuatro elementos centrados (wrap flexible, cada uno `flex: 1 1 240px`, `max-width: 300px`): círculo blanco de 160px con un icono SVG de trazo de 64px en `--ink` (`currentColor`, `aria-hidden="true"`), título en Heading 3, una frase en `--text-on-ink-2` (15px) y la línea de herramientas en `--text-on-ink-3` (12px).
* Los cuatro elementos son datos de contenido (`skills` en `profile.yaml`); el icono se elige por clave (`phone`, `web`, `ai`, `ops`) desde un mapa del componente, sin textos escritos a mano.

### 3.6. Proyectos
* Sección de fondo `--accent` con texto `--on-accent` (transición de fondo 300ms); interior con padding 112px 32px. Título de sección centrado y, debajo, el subtítulo centrado (17px, máx. 560px): "Cada uno en una frase. Si quieres el detalle, entra al caso."
* **Tarjetas de destacados** (las tres primeras `featured` por orden, en fila flexible `flex: 1 1 340px`): tarjeta `--paper` con texto `--ink`, radio `radius-card`, padding 36px 32px, contenido centrado en columna con gap 16px: círculo de 120px en `--accent` con icono de trazo de 56px en `--on-accent`, etiqueta de roles (12px, 600, mayúsculas, `--text-4`), nombre (30px, 800), una frase en `--text-2` (16px), la cifra entre dos divisores `--line` (30px, 800, `--ink`) con su etiqueta en `--text-4` (13px) y el botón "Ir al proyecto" en tinta. Sin `big` no se deja el bloque de la cifra ni hueco alguno; sin enlace real no se renderiza el botón.
* **Resto:** fila centrada "También:" (15px, 600, `--on-accent`) seguida de píldoras blancas por proyecto (nombre + una frase corta; 3.1). Si un proyecto no tiene enlace, su píldora no es interactiva.
* Los roles de la etiqueta son solo una etiqueta: no filtran, no ordenan criterios visibles ni atenúan nada. La lista completa de proyectos es siempre visible; no hay énfasis por rol.

### 3.7. Mi camino
* Sección sobre blanco; interior flexible (wrap, gap 56px, alineado al centro, padding 112px 32px): a la izquierda la imagen ancha en tinta a su proporción natural (2.8), sin caja; a la derecha, el título de sección y una fila por hito (borde superior `--line`, padding 18px 0): año a la izquierda (`flex: 0 0 72px`, 18px, 800, en `--accent-ink`), título en negrita (18px) y texto en `--text-3` (15px). En móvil se apila en una columna y el año va sobre el título.

### 3.8. Contacto y footer
* **Banda de contacto:** fondo `--accent`, texto `--on-accent` (transición 300ms); interior centrado (padding 120px 32px, gap 28px): título de contacto en dos líneas ("¿Te gustaría trabajar conmigo?"), botón en tinta "Envíame un correo" (`mailto:` con asunto "Contacto" y cuerpo "Hola Kharold: vi tu portafolio, ¿podemos hablar?", ambos desde los datos de contenido) y la línea "Respondo en menos de 24 h · español e inglés (B1)" (15px). Sin números de teléfono.
* **Cierre sobre blanco:** correo, ubicación y © (nombre y año en curso, generados al construir, sin texto escrito a mano), en 15px; las etiquetas en negrita (16px) y el © en `--text-4`.

### 3.9. Imagen para redes (`public/social-preview.png`)
* 1200×630, una sola imagen para los dos idiomas, siempre con el acento `azul` (es fija: no depende de la visita). Composición K: fondo `--paper` con padding de 72px; arriba, el wordmark `KHAROLD.` en `--ink` con el punto en `--accent-ink` (azul); en el centro, el nombre en Poppins 300 en dos líneas en `--accent` (azul sobre blanco pasa AA normal: 6.63:1) y, debajo, los títulos de `jobTitles` en Label (22px) en `--text-4`, separados por `·`; abajo, el dominio en `--accent` y una barra de 10px en `--accent` en el borde inferior.
* La genera `npm run social-preview` desde `content.json` y `tokens.css`; no se dibuja a mano.

---

## 4. Guías de Implementación para la IA

* **Regla 1 (Cero Hardcoding):** nunca uses colores literales (hex, `rgb()`, `hsl()`) en componentes, páginas ni layouts. Usa siempre los tokens de la sección 2. Lo verifica el script de auditoría de tokens en `npm run check`.
* **Regla 2 (Responsive):** mobile-first, con Flexbox o Grid y `flex-wrap`. Sin scroll horizontal en ningún ancho probado.
* **Regla 3 (Naming):** kebab-case para clases CSS y archivos de estilos; PascalCase para componentes Astro.
* **Regla 4 (Componentes nuevos):** si se añade un componente que no está aquí, documenta primero su estructura de tokens en este archivo.
* **Regla 5 (Tema único, acento por visita):** la página es siempre clara. No hay modo oscuro ni se sigue `prefers-color-scheme`. El acento se elige antes del primer pintado (script inline en `<head>`): el guardado si existe, uno al azar si no, y `azul` sin JavaScript. La elección al hacer clic en un swatch se guarda en `localStorage` (try/catch).
* **Regla 6 (Tokens, no hex):** los únicos valores de color viven en `src/styles/tokens.css`, incluidos los colores por opción de los swatches.
* **Regla 7 (Imágenes sin deformar):** las ilustraciones van con el componente `Image` de Astro, en su proporción natural y con `object-fit: contain`. Nunca se estiran ni se recortan para llenar una caja.
* **Regla 8 (Contenido como datos):** ningún texto visible se escribe en un componente; todo sale de `src/data/content.json`.

---

## 5. Elevación

* **Sombra:** ninguna. La jerarquía se expresa con bandas de color (`--ink`, acento), bordes de 1px y la alternancia blanco/negro; no se usa `box-shadow`. El anillo del swatch seleccionado es un outline, no una sombra.
