# DESIGN.md - Sistema de Diseño

> Este documento es la fuente de la verdad para la interfaz (UI) y la experiencia (UX) del portafolio.
> **Instrucción para la IA:** respeta estrictamente estos tokens, convenciones y reglas en cualquier código generado. No inventes colores, fuentes, sombras ni radios fuera de este sistema. Si un componente nuevo no está aquí, documenta primero sus tokens (Regla 4).
>
> Dirección visual aprobada: concepto **K "Origen"** (blanco y negro, un acento vívido por visita). Referencias locales (no están en el repo): el brief del concepto y un mockup de una herramienta de diseño. El mockup es solo referencia de layout, textos, tamaños y colores: se reconstruye con componentes Astro y nunca se copia al sitio. El mockup es anterior al modo oscuro, al peso ligero y a la rejilla de proyectos: donde difiera de este documento, manda este documento.

---

## 1. Visión y Filosofía del Producto
* **Propósito:** Portafolio personal, sitio estático en Astro, que muestra el trabajo de Kharold Canova (full stack, AI Engineer, DevOps y apps móviles) con proyectos, trayectoria y canales de contacto.
* **Estética Core:** Blanco y negro con ilustraciones en tinta, tipografía ligera y un único acento de color vívido, elegido al azar entre cuatro en cada carga. Hay tema claro y oscuro; el layout y el acento son siempre los mismos en los dos.
* **Principios de UX:**
  * **Claridad sobre ornamentación:** la información jerárquica debe leerse en menos de 3 segundos.
  * **Un color, sin intención oculta:** el acento cambia el nombre, el fondo de contacto, los botones de redes y los círculos de iconos (en proyectos, solo bajo el cursor); nunca filtra, ordena ni oculta contenido. El visitante no lo elige: sale al azar.
  * **Feedback inmediato:** toda acción tiene respuesta visual instantánea (hover, active, focus).
  * **Accesibilidad:** contraste AA en los dos temas, objetivos táctiles de 44px, navegación completa por teclado y lector de pantalla, y todo legible sin JavaScript (con el acento azul por defecto).

---

## 2. Design Tokens (La Fundación)

Los tokens viven como propiedades CSS en `src/styles/tokens.css`. Es el único archivo con valores de color. **Hay dos temas, claro y oscuro:** cada color de la base se escribe una sola vez como `light-dark(claro, oscuro)`. Por defecto manda la preferencia del sistema (`color-scheme: light dark`); el botón de modo oscuro (3.10) la reemplaza con `data-theme="light|dark"` en `<html>`. El acento es independiente del tema y no cambia con él (`data-accent`, sección 3.4).

### 2.1. Paleta de Colores
Utiliza nombres semánticos en lugar de valores absolutos en el código.

**Base en blanco y negro:**

| Token semántico | Claro | Oscuro | Uso principal |
| :--- | :--- | :--- | :--- |
| `--paper` | `#FFFFFF` | `#000000` | Fondo de la página, del header y de las secciones claras |
| `--surface` | `#FFFFFF` | `#1A1A1A` | Tarjetas de proyecto y panel de canales de contacto |
| `--ink` | `#0A0A0A` | `#F2F2F2` | Texto principal y botones primarios |
| `--text-on-ink` | `#FFFFFF` | `#0A0A0A` | Texto sobre `--ink` |
| `--text-2` | `#222222` | `#DDDDDD` | Cuerpo: introducción del banner, descripción de cada proyecto |
| `--text-3` | `#444444` | `#C4C4C4` | Texto secundario: filas de "Mi camino" |
| `--text-4` | `#555555` | `#A8A8A8` | Metadatos: roles, stack, etiquetas de canal y © |
| `--band` | `#0A0A0A` | `#181818` | Banda "¿Qué puedo hacer?" y nota "Ahora" (oscura en los dos temas) |
| `--band-surface` | `#171717` | `#242424` | Tarjetas de habilidades sobre la banda |
| `--text-on-band` | `#FFFFFF` | `#FFFFFF` | Texto sobre `--band` y `--band-surface` |
| `--text-on-band-2` | `#CFCFCF` | `#CFCFCF` | Texto secundario y borde de chips sobre la banda |
| `--art-paper` | `#FFFFFF` | `#FFFFFF` | Papel de las ilustraciones (en oscuro se ven como una lámina) |
| `--line` | `#EDEDED` | `#2A2A2A` | Divisores generales y borde inferior del header |
| `--line-strong` | `#E3E3E3` | `#3A3A3A` | Separadores del header y borde de chips |

Además: `--focus-ring` es `var(--ink)` (sobre un fondo de acento se usa `var(--on-accent)`), `--content-max` es `1360px` y `--accent-ring` es el acento al 25% (`color-mix`), solo para el anillo decorativo del punto de disponibilidad, nunca para texto.

**Acentos** (`data-accent` en `<html>`; cada uno define `--accent`, `--on-accent` y `--accent-on-dark`). El `azul` es el valor por defecto del HTML servido: sin JavaScript, siempre azul. **Los acentos son los mismos en tema claro y oscuro:** no se escriben con `light-dark()` y ningún componente los cambia según el tema.

| Nombre | `data-accent` | `--accent` | `--on-accent` | `--accent-on-dark` (texto sobre `--band`) |
| :--- | :--- | :--- | :--- | :--- |
| Azul (por defecto) | `azul` | `#1F4FD8` | `#FFFFFF` | `#7FA2FF` |
| Naranja | `naranja` | `#F4511E` | `#0A0A0A` | `#FF8A65` |
| Verde | `verde` | `#00A152` | `#0A0A0A` | `#4CE08A` |
| Rojo | `rojo` | `#F0163F` | `#0A0A0A` | `#FF6B86` |

Reglas de uso del acento (de ellas depende el contraste de abajo):

* `--accent` como texto solo a 24px o más (el nombre del banner y los años de "Mi camino"), en los dos temas. No hay texto de acento más pequeño sobre `--paper` ni sobre `--surface`.
* El texto y los iconos sobre un relleno de acento usan `--on-accent` (nunca otro color).
* Sobre `--band` (oscura en los dos temas) el acento como texto se escribe con `--accent-on-dark`; nunca con `--accent`. Como `--band` no cambia con el tema, ese color tampoco.
* El punto del wordmark (`KHAROLD.`) va en `--accent` y es decorativo: el nombre se lee sin él.

**Contraste AA verificado** (WCAG; lo comprueba una prueba unitaria, que también revisa el tema oscuro):

| Par texto/fondo | Azul | Naranja | Verde | Rojo | Exigencia |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--on-accent` sobre `--accent` (texto normal) | 6.63:1 | 5.70:1 | 5.86:1 | 4.61:1 | AA normal 4.5:1 |
| `--accent-on-dark` sobre `--band` (texto normal) | 8.03:1 | 8.56:1 | 11.63:1 | 7.26:1 | AA normal 4.5:1 |
| `--accent` sobre `--paper` claro (solo ≥24px) | 6.63:1 | 3.48:1 | 3.38:1 | 4.29:1 | AA texto grande 3:1 |
| `--accent` sobre `--paper` oscuro (solo ≥24px) | 3.17:1 | 6.04:1 | 6.22:1 | 4.89:1 | AA texto grande 3:1 |

El acento sobre el papel **no** pasa AA normal (4.5:1) en todos los casos: naranja, verde y rojo sobre blanco, y azul sobre negro. Por eso la regla de los 24px. El papel oscuro es negro puro para que el azul llegue a 3:1.

**Reservados para estados** (nunca para decorar, y ningún componente de K los usa por defecto): `--success` `#166534`, `--warning` `#92400E`, `--error` `#B91C1C`.

### 2.2. Tipografía
* **Poppins para todo** (`--font-sans`), autoalojada (Fontsource), sin Google Fonts en tiempo de ejecución.
* **Peso ligero:** solo se cargan 300, 400 y 500. El **300** es el peso por defecto: nombre del banner, títulos, cifras y cuerpo. El **400** va en texto de 14px o menos (etiquetas, chips, pies), para que no se pierda, y en botones de enlace. El **500** queda para botones primarios, negritas del texto y el wordmark. No se usan pesos mayores.

| Estilo | Tamaño (Desktop) | Tamaño (Mobile) | Peso | Line Height | Tracking |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Nombre del banner** (h1, dos líneas) | `clamp(56px, 9.6vw, 148px)` | `clamp(56px, 9.6vw, 148px)` | 300 | 0.92 | -0.035em |
| **Título de sección** | `clamp(32px, 4vw, 52px)` | `clamp(32px, 4vw, 52px)` | 300 | 1.1 | -0.03em |
| **Título de contacto** | `clamp(36px, 6vw, 84px)` | `clamp(36px, 6vw, 84px)` | 300 | 0.95 | -0.04em |
| **Cifra de proyecto / cifras del banner** | 30px / 34px | 30px / 34px | 300 | 1.1 | 0 |
| **Año de "Mi camino"** (`--text-year`) | 24px | 24px | 300 | 1.2 | 0 |
| **Heading 3** (habilidad, nombre de proyecto, subtítulo) | 22px | 20px | 300 | 1.3 | 0 |
| **Intro del banner** | 21px | 18px | 300 | 1.6 | 0 |
| **Body Large** | 17px | 16px | 300 | 1.55 | 0 |
| **Body Regular** | 15px | 15px | 300 | 1.55 | 0 |
| **Caption** | 13px | 13px | 400 | 1.45 | 0 |
| **Label** | 12px | 12px | 400 | 1.4 | 0 |

### 2.3. Espaciado y Dimensiones (Grid de 4px / 8px)
* `xs`: 4px · `sm`: 8px · `md`: 16px · `lg`: 24px · `xl`: 32px · `2xl`: 48px · `3xl`: 64px
* **Objetivo táctil:** 44px mínimo para todo botón y enlace de control (`--touch-min`).

### 2.4. Bordes y Radios (Border Radius)
* `radius-md`: 14px (zona de clic de las filas de canales de Contacto)
* `radius-button`: 20px ("Descargar CV", "Envíame un correo", nota "Ahora" del banner)
* `radius-card`: 28px (tarjetas de proyecto y de habilidades, e ilustraciones)
* `radius-full`: 9999px (píldora de disponibilidad, círculos de iconos, botones redondos de redes, píldoras de redes del footer, chips de stack, cambio de idioma, botón de tema)

El retrato del banner lleva un borde de 1px en `--line` (se lee como una tarjeta sobre la cuadrícula); la ilustración de "Mi camino" no lleva borde. Las dos van sobre `--art-paper`.

### 2.5. Layout y Navegación
* **Contenido:** ancho máximo `--content-max` (1360px), centrado, con gutters de 32px (20px bajo 600px). Header, banner y secciones comparten el mismo borde izquierdo.
* **Estructura (de arriba abajo):** Header · Banner (nombre + retrato en tinta) · ¿Qué es lo que puedo hacer? (banda `--band`) · Proyectos (sobre `--paper`, tarjetas con borde) · Mi camino (ilustración en tinta + filas) · Contacto (banda de acento y cierre sobre blanco).
* **Breakpoints:** el banner pasa a una columna bajo ~920px (flex con wrap: izquierda `flex: 999 1 620px`, retrato `flex: 1 1 36%`, entre 360px y 480px); en móvil el retrato va debajo del texto, como máximo a 480px de ancho. Las tarjetas de proyecto y de habilidades van una por fila en móvil. Todo se prueba a 320, 390, 768, 1200 y 1440px, sin scroll horizontal.
* **Header:** fijo al hacer scroll (`sticky`), blanco, con borde inferior de 1px en `--line`.
* **Foco:** anillo visible de 2px con `--focus-ring` y separación de 2px (sobre fondos de acento, `var(--on-accent)`).
* **Separación entre secciones:** las bandas de color a todo ancho (`--band` y acento); las secciones sobre blanco sin divisor entre sí, salvo las líneas `--line` dentro de "Mi camino".

### 2.6. Voz del contenido
* Primera persona y frases que diría una persona. Nada de fórmulas de CV en el cuerpo de la página ("tiempo completo", "único responsable", listas de palabras clave como eyebrow).
* Español neutro de América Latina, con tono peruano: nada de términos ni giros peninsulares (nada de "ordenador", "coger", "dar de alta" por crear una cuenta, ni el pretérito perfecto para un pasado cerrado tipo "¿dónde has trabajado?"). Se dice "computadora", "teléfono/celular", "trabajaste", "pantalla" e "interfaz". ("Apps móviles" y "móvil" como adjetivo sí son de uso normal en Perú.)
* No hay fórmulas de estado (ni píldora de disponibilidad) en el banner.
* El sitio no dice dónde vive Kharold: ni ciudad ni país propios, tampoco en SEO ni en JSON-LD.
* Los datos (cifras, fechas, stack) salen del CV y de los repos, y no se inventan. Si falta un dato, no se muestra.

### 2.7. Movimiento
* `--motion-duration`: 300ms para los cambios de color y fondo del acento; `--motion-curve`: `ease`.
* Solo se animan cambios de estado (color, fondo y borde en hover). No hay movimientos de forma ni animaciones de entrada.
* Con `prefers-reduced-motion: reduce` todas las transiciones se anulan (duración 0).

### 2.8. Imágenes e ilustraciones
* Las ilustraciones en tinta son parte de la identidad, las dos en proporción 3:4 (864×1152): `ink-flower.webp` (banner) e `ink-kimono.jpg` (Mi camino). `ink-flower-line.jpg` es una variante a línea que hoy no se usa.
* **Nunca se deforman:** siempre en su proporción natural con `object-fit: contain`, sin recorte forzado. Los archivos viven en `src/assets/` y se sirven con el componente `Image` de Astro.
* Van sobre `--art-paper` con `radius-card`. En tema claro se funden con la página; en oscuro se ven como una lámina. No se invierten ni se tiñen.
* Los textos alternativos salen de los datos de contenido (`{ es, en }`), no escritos a mano en el componente.

---

## 3. Componentes Base y Estados Obligatorios

Cualquier componente interactivo **debe** contemplar los siguientes estados visuales:
1. **Default:** estado base del componente.
2. **Hover:** cambio sutil de tono o de borde (nunca opacidad sobre texto: baja el contraste).
3. **Active / Pressed:** al hacer clic o tocar; en el botón de modo oscuro, `aria-pressed="true"` cuando el tema es oscuro.
4. **Focus:** anillo visible con `--focus-ring`.
5. **Disabled:** opacidad `0.5`, cursor `not-allowed`, sin eventos. Ningún enlace de proyecto se renderiza deshabilitado: sin enlace real, no hay botón ni píldora enlazada.

### 3.1. Botones
* **Primario (tinta):** fondo `--ink`, texto `--text-on-ink`, radio `radius-button`, alto mínimo 44px. Son los botones "Descargar CV" (alto 56px, peso 400) y "Envíame un correo" (alto 64px, 18px, peso 500).
* **Redondo de acento:** LinkedIn, GitHub y Medium del banner: círculo de 56px, fondo `--accent`, logo de 22px en `--on-accent` (`BrandIcon`), `aria-label` con el nombre de la red (de `ui.buttons`). Hover: fondo `--ink` y logo `--text-on-ink`.
* **Píldora de red:** enlaces a redes del footer: borde 1px `--line-strong`, radio completo, alto 44px, logo de 18px y nombre (15px, 400). Hover: fondo `--ink`, texto `--text-on-ink`.
* **Píldora de proyecto:** los enlaces de cada tarjeta de proyecto ("Ver demo", "Ir al proyecto", "GitHub"): la misma píldora de 44px, con texto de 14px y flecha ↗ (3.6).
* **Iconos en botones:** "Descargar CV" lleva el icono de descarga y "Envíame un correo" el de sobre, de trazo (`StrokeIcon`), a la izquierda del texto y con separación de 10–12px.

### 3.2. Banner (hero)
* **Fondo:** una cuadrícula de líneas de 1px en `--line` cada 56px, con una máscara radial que la desvanece hacia la izquierda y hacia abajo (detrás del retrato se ve; detrás del texto casi no). Es decoración pura (`::before`, sin eventos).
* **Izquierda** (`flex: 999 1 620px`, padding 72px 0 64px, columna con gap 28px, centrada en vertical): nombre en dos líneas (`KHAROLD` / `CANOVA`, estilo Nombre del banner), introducción en `--text-2` (máx. 620px, con los roles en peso 500), las acciones y las cifras.
* **Acciones:** "Descargar CV" (primario con icono) y los tres botones redondos de redes (3.1).
* **Cifras** (`hero.stats`, de 1 a 4, del CV): fila bajo un divisor `--line` (máx. 620px), una columna por cifra separadas por líneas verticales `--line`; la cifra a 34px peso 300 en `--ink` y lo que mide debajo (13px, 400, `--text-4`). Bajo 480px van una por fila, cifra (30px) a la izquierda y texto a la derecha, separadas por `--line`.
* **Derecha** (`flex: 1 1 36%`, `min-width: 360px`, `max-width: 480px`, relativa): la ilustración a su proporción natural (2.8) con borde 1px `--line`. Sobre su esquina inferior izquierda, la nota "Ahora" (`hero.now`, opcional): fondo `--band`, radio `radius-button`, padding 16px 20px, máx. 260px; la etiqueta (12px, mayúsculas, `--accent-on-dark`, con un punto del mismo color) y el texto (15px, `--text-on-band`). En móvil la nota queda dentro del retrato.

### 3.3. Navegación
* Header fijo (`sticky`), fondo `--paper`, borde inferior 1px `--line`, alto mínimo 84px, en tres partes: `KHAROLD.` (22px, 500; el punto va en `--accent` y es decorativo) · navegación `Qué hago`, `Proyectos`, `Trayectoria`, `Contacto` (15px, 400, `--ink`, anclas `#hago`, `#proyectos`, `#trayectoria`, `#contacto`; `aria-label` desde los datos) · herramientas: cambio de idioma y botón de modo oscuro (3.10).
* **Cambio de idioma:** píldora de 44px de alto (borde 1px `--line-strong`, radio completo, padding 0 16px 0 14px) con el icono de traducir (文A, trazo de 18px) y el código del otro idioma (`EN` / `ES`, 14px, 500); el nombre completo del idioma va oculto para lectores de pantalla. Conserva el ancla. Hover: borde `--ink`.
* **Bajo 760px**, dos filas y nunca más: en la primera, el wordmark a la izquierda y las herramientas a la derecha (separación mínima 16px, alto mínimo 0 en vez de 84px); en la segunda, los cuatro enlaces en una sola línea, repartidos a todo el ancho (14px, 400, sin salto de línea). Bajo 360px (donde los cuatro no caben en una línea) los enlaces van en una rejilla de 2 × 2. No hay drawer.

### 3.4. Acento aleatorio
* El acento activo vive en `data-accent` sobre `<html>` (uno de `azul`, `naranja`, `verde`, `rojo`); el HTML servido trae `azul`.
* Un script inline en `<head>`, antes del primer pintado, elige uno al azar en **cada carga** y añade la clase `js` a `<html>`. No se guarda nada y el visitante no lo elige: no hay selector de color. Sin JavaScript todo se lee en azul.
* El acento es el mismo en tema claro y oscuro (2.1).

### 3.5. ¿Qué es lo que puedo hacer?
* Sección de fondo `--band` y texto `--text-on-band`; interior a 1360px con padding 112px 32px; título centrado.
* Seis tarjetas (`--band-surface`, `radius-card`), una por grupo de competencias del CV, en rejilla de 1, 2 (≥640px) o 3 columnas (≥1000px): icono de trazo de 32px en un círculo de 64px de `--accent`, título (Heading 3), una o dos frases en `--text-on-band-2` y, alineado abajo tras una línea en `--accent-on-dark`, el stack como **chips** (borde 1px `--text-on-band-2`, 13px).
* Todo sale de `skills` en `profile.yaml` (`tools` es una lista); el icono se elige por clave (`phone`, `server`, `web`, `ai`, `bolt`, `ops`).

### 3.6. Proyectos
* Sección sobre `--paper` con texto `--ink`; interior con padding 112px 32px (72px arriba y abajo bajo 600px). **Sin fondo de acento:** la sección es blanco y negro; el acento solo aparece en el círculo del icono de la tarjeta bajo el cursor o con el foco.
* **Solo se muestran los proyectos marcados:** los de `projects.yaml` y los repos con una entrada en `overrides.yaml` (`autoInclude: false`). Pocos y relevantes: hoy trece.
* **Todo a la vista:** cada tarjeta muestra siempre el icono, el nombre, los roles, la descripción, el stack y sus enlaces. No hay giro, ni capas, ni nada que aparezca solo al pasar el cursor.
* **Cabecera:** título a la izquierda y subtítulo (17px, 400, `--text-3`, máx. 420px) a la derecha, alineados abajo; se apilan en móvil.
* **Dos grupos de proyectos:** primero los marcados `featured`, bajo el título «Proyectos destacados», y después los demás. Cada grupo tiene una rejilla uniforme en el orden de los datos, con gap 16px. Tres columnas desde 1000px, dos de 720 a 999px y una bajo 720px.
  * Desde 720px **todas las tarjetas de cada grupo miden lo mismo** (`grid-auto-rows: 1fr`): la más alta marca el alto de todas. Bajo 720px, una tarjeta por fila, cada una a su altura natural.
  * La última fila puede quedar incompleta: se alinea a la izquierda, sin estirar tarjetas.
* **Tarjeta** (`--surface`, 1px `--line`, `radius-card`, padding 24px, columna con gap 16px). Iguales dentro de cada grupo. Las destacadas tienen un borde superior más marcado y muestran su evidencia cuando existe.
  * **Cabecera:** el icono de 20px en un círculo de 40px con borde 1px `--line-strong`, y a su lado el nombre (Heading 3, 22px, 300) con los roles debajo (12px, 400, mayúsculas, tracking 0.08em, `--text-4`).
  * **Descripción:** 15px, 300, `--text-2`.
  * **Pie** (alineado abajo, para que pies y botones queden a la misma altura en toda la fila): hasta cuatro lenguajes como chips (12px, 400, `--text-4`, borde 1px `--line-strong`, radio completo) y, debajo, los enlaces.
  * **Enlaces:** píldoras de 44px (borde 1px `--line-strong`, radio completo, padding 0 16px, 14px, 400, `--ink`, flecha ↗ de 16px). "Ver demo" si la entrada tiene `links.demo`; si no, "Ir al proyecto" para `links.site` o `links.caseStudy`; y "GitHub" si tiene `links.repo`. Hover: fondo `--ink`, texto `--text-on-ink`. Cada píldora lleva un `aria-label` que empieza por su texto visible y sigue con el nombre del proyecto ("GitHub: pandora"), para que los lectores de pantalla distingan un GitHub de otro. Sin enlace real no hay píldora: la tarjeta queda sin botones.
  * **Hover y foco:** al pasar el cursor sobre la tarjeta o al enfocar uno de sus enlaces, el borde pasa a `--ink` y el círculo del icono se rellena de `--accent` con el icono en `--on-accent`. Nada más cambia: ni tamaño, ni posición, ni contenido.
  * La evidencia (`big`, `bigLabel`) se muestra únicamente en las tarjetas destacadas cuando está disponible, con `--text-figure` y `--text-3`. No se inventan cifras.
* Los iconos de proyecto se eligen por clave: `phone`, `web`, `ai`, `ops`, `eye`, `db`, `server`, `bolt`, `lock`, `mic`, `chat`, `pen`.
* Los roles son solo una etiqueta: no filtran, no ordenan ni atenúan nada.

### 3.7. Mi camino
* Sección sobre `--paper`; interior flexible (wrap, gap 56px, alineado al centro, padding 112px 32px): a la izquierda la ilustración (máx. 480px, 2.8); a la derecha, el título y una fila por hito (borde superior `--line`, padding 18px 0): año (`flex: 0 0 80px`, 24px `--text-year`, 300, en `--accent`: texto grande, el mismo color en los dos temas), título (18px, 400) y texto en `--text-3` (15px). En móvil se apila y el año va sobre el título.

### 3.8. Contacto y footer
* **Sección Contacto** (`#contacto`, dentro de `<main>`, en el menú): fondo `--accent`, texto `--on-accent`, padding 112px 32px. Dos columnas desde 1000px (1.1fr · 1fr), apiladas debajo:
  * **Izquierda:** el título (estilo Título de contacto, máx. 12ch), la línea de respuesta (17px, 400) y el botón "Envíame un correo" con icono de sobre (`mailto:` con asunto y cuerpo desde los datos). Sin números de teléfono.
  * **Derecha, canales:** un panel `--surface` (`radius-card`, padding 8px 32px) con una fila por canal (correo, LinkedIn, GitHub, Medium) separada por `--line`: icono en círculo de 48px de `--accent` (sobre o logo), el nombre del canal (12px, mayúsculas, `--text-4`), la dirección legible (17px, `--ink`; la URL sin protocolo) y una flecha ↗ en `--text-4` (`--ink` en hover). El enlace va en la dirección y cubre toda la fila.
* **Footer sobre `--paper`** (`<footer>`, fuera de `<main>`; padding 56px arriba, 24px abajo), en dos bloques:
  * **Arriba**, tres columnas desde 720px (1.4fr · 1fr · auto): (1) el wordmark `KHAROLD.` (22px, 500, punto en `--accent`, enlace a `#top`) y el correo con icono de sobre (17px, `mailto:`); (2) "Secciones": Qué hago, Proyectos, Trayectoria, Contacto y "Descargar CV" con icono, en columna; (3) "Encuéntrame en": las píldoras de LinkedIn, GitHub y Medium con su logo (3.1), una debajo de otra y todas del ancho de la más ancha. Los títulos de columna van en 12px, mayúsculas, tracking 0.08em, `--text-4`.
  * **Bajo 720px**, la columna (1) ocupa todo el ancho y debajo van (2) y (3) lado a lado, en dos columnas iguales (gap 24px), con la misma lista vertical que en escritorio. Nada se reparte en filas sueltas.
  * **Abajo**, tras una línea `--line`: © (nombre y año generados al construir, 13px, `--text-4`) a la izquierda y "Volver arriba" con flecha a la derecha, siempre en una sola fila: si no caben, el © pasa a dos líneas y "Volver arriba" no se mueve.
  * Los enlaces del footer no van subrayados; se subrayan al pasar el cursor. Toda zona táctil mide 44px. Sin ubicación.

### 3.9. Imagen para redes (`public/social-preview.png`)
* 1200×630, una sola imagen para los dos idiomas, siempre en tema claro y acento `azul`. Fondo `--paper` con padding de 72px; arriba, el wordmark `KHAROLD.` con el punto en `--accent`; en el centro, el nombre en Poppins 300 en dos líneas en `--accent` y debajo los `jobTitles` (22px) en `--text-4`, separados por `·`; abajo, el dominio en `--accent` y una barra de 10px en `--accent`.
* La genera `npm run social-preview` desde `content.json` y `tokens.css`; no se dibuja a mano.

### 3.10. Botón de modo oscuro
* Botón redondo de 44px en el header, borde 1px `--line-strong`, icono de trazo de 20px (luna en claro, sol en oscuro), `aria-label` desde los datos y `aria-pressed="true"` cuando el tema activo es oscuro.
* Sin elección guardada, sigue al sistema. Al pulsarlo pone `data-theme` en `<html>` y lo guarda en `localStorage` (`kc-theme`, try/catch). El script de `<head>` aplica lo guardado antes del primer pintado. Sin JavaScript el botón no se muestra y manda el sistema.

---

## 4. Guías de Implementación para la IA

* **Regla 1 (Cero Hardcoding):** nunca uses colores literales (hex, `rgb()`, `hsl()`) en componentes, páginas ni layouts. Usa siempre los tokens de la sección 2. Lo verifica el script de auditoría de tokens en `npm run check`.
* **Regla 2 (Responsive):** mobile-first, con Flexbox o Grid y `flex-wrap`. Sin scroll horizontal en ningún ancho probado.
* **Regla 3 (Naming):** kebab-case para clases CSS y archivos de estilos; PascalCase para componentes Astro.
* **Regla 4 (Componentes nuevos):** si se añade un componente que no está aquí, documenta primero su estructura de tokens en este archivo.
* **Regla 5 (Tema y acento):** la página sigue `prefers-color-scheme` salvo que el visitante elija tema con el botón (3.10). El acento se elige al azar antes del primer pintado (script inline en `<head>`), en cada carga y sin guardarlo; `azul` sin JavaScript. Cambiar de tema nunca cambia el acento.
* **Regla 6 (Tokens, no hex):** los únicos valores de color viven en `src/styles/tokens.css`.
* **Regla 7 (Imágenes sin deformar):** las ilustraciones van con el componente `Image` de Astro, en su proporción natural y con `object-fit: contain`. Nunca se estiran ni se recortan para llenar una caja.
* **Regla 8 (Contenido como datos):** ningún texto visible se escribe en un componente; todo sale de `src/data/content.json`.

---

## 5. Elevación

* **Sombra:** ninguna. La jerarquía se expresa con bandas de color (`--band`, acento), bordes de 1px y la alternancia de bandas; no se usa `box-shadow`.
