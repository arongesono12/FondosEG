# Guía de colores de FondosEG

Esta guía reúne todos los colores de la aplicación: el dashboard, las pantallas de acceso y las páginas públicas.

**Fuente de verdad.** Los valores salen de [app/styles/tokens.css](../app/styles/tokens.css). Hay un espejo en TypeScript en [lib/design-tokens.ts](../lib/design-tokens.ts), y el dashboard tiene sus propios tokens en [app/styles/dashboard-system.css](../app/styles/dashboard-system.css). Si esta guía y el código no coinciden, manda el código.

**Regla general.** En los componentes, usa siempre el token (`var(--primary)`, `bg-primary`, `text-muted-foreground`…) y nunca el valor suelto. Los hexadecimales de esta guía son solo de referencia; los tokens en HSL están redondeados.

---

## 1. Marca

La app tiene un solo acento: el rosa de marca. No hay segundo color de marca.

| Token | Valor | Hex aprox. | Uso |
| --- | --- | --- | --- |
| `--primary` | `hsl(346 80% 55%)` | `#e8305b` | Botones principales, enlaces activos, foco, acentos. Igual en claro y oscuro. |
| `--primary-foreground` | `hsl(0 0% 100%)` | `#ffffff` | Texto sobre `--primary`. |
| `primary-strong` (solo en TS) | `hsl(346 80% 48%)` | `#dc1846` | Hover o pulsado del rosa. |
| `--ring` | `= --primary` | `#e8305b` | Anillo de foco. |
| `--accent` | `--primary` al 10% (claro) / al 20% (oscuro) | — | Fondo suave para hover y elementos seleccionados. |
| `--accent-foreground` | `--primary` (claro) / `hsl(210 20% 98%)` (oscuro) | — | Texto sobre `--accent`. |
| `--marketing-brand` | `linear-gradient(135deg, #ec4899, #f43f5e)` | — | Degradado de marca: CTAs, píldoras y la pestaña activa. |
| `--dashboard-brand` | `linear-gradient(135deg, #ec4899, #f43f5e)` | — | Pestaña activa y fila seleccionada en el dashboard. |
| `--auth-primary` | `#ec4899` | `#ec4899` | Rosa de las pantallas de acceso. |
| `--auth-primary-strong` | `#e11d48` | `#e11d48` | Final del degradado del botón de acceso. |

> Nunca pongas el degradado como texto (`background-clip: text`). Los tests de diseño lo prohíben en la landing.

---

## 2. Base del tema (claro y oscuro)

Estos tokens cambian con el tema: en claro van en `:root` y en oscuro en `.dark`.

| Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `--background` | `hsl(220 33% 98%)` · `#f8f9fc` | `#020611` | Fondo de página. |
| `--foreground` | `hsl(224 71.4% 4.1%)` · `#030712` | `hsl(210 20% 98%)` · `#f9fafb` | Texto principal. |
| `--surface` / `--card` / `--popover` | `#ffffff` | `hsl(217 60% 9%)` · `#091425` | Tarjetas, menús y diálogos de la app. |
| `--surface-2` | `hsl(210 40% 98%)` · `#f8fafc` | `hsl(222 60% 6%)` · `#060c18` | Zona hundida dentro de una superficie. |
| `--surface-fg` | `= --foreground` | `= --foreground` | Texto sobre superficies. |
| `--surface-border` | `hsl(215 25% 89%)` · `#dce2ea` | `hsl(215 20% 40%)` · `#52637a` | Separadores y bordes de superficie. |
| `--secondary` / `--muted` | `hsl(220 14.3% 95.9%)` · `#f3f4f6` | `hsl(222.2 47.4% 11.2%)` · `#0f172a` | Botones secundarios, rellenos neutros. |
| `--secondary-foreground` | `#111827` | `#f9fafb` | Texto sobre `--secondary`. |
| `--muted-foreground` | `hsl(215 19% 35%)` · `#48566a` | `hsl(215 20% 65%)` · `#94a3b8` | Texto secundario, ayudas y etiquetas. |
| `--border` / `--input` | `#e5e7eb` al 30% | `#1e293b` al 20% | Bordes sutiles y de campos. |
| `--destructive` | `hsl(0 84.2% 60.2%)` · `#ef4444` | `hsl(0 62.8% 30.6%)` · `#7f1d1d` | Acciones destructivas. |
| `--destructive-foreground` | `#f9fafb` | `#f9fafb` | Texto sobre `--destructive`. |

### Tarjeta genérica de la app

| Token | Claro | Oscuro |
| --- | --- | --- |
| `--app-card-bg` | `= --surface` | `= --surface` |
| `--app-card-border` | `hsl(215 25% 89% / .78)` | `hsl(215 20% 40% / .34)` |
| `--app-card-shadow` | `0 8px 28px rgba(15,23,42,.06)` | `0 10px 30px rgba(0,0,0,.24)` |

---

## 3. Estados

Solo hay tres colores de estado, además del rosa de marca.

| Token | Claro | Oscuro | Significado |
| --- | --- | --- | --- |
| `--state-success` | `hsl(160 84% 44%)` · `#12ce90` | `hsl(160 70% 48%)` · `#25d097` | Completado, correcto. |
| `--state-warning` | `hsl(38 92% 50%)` · `#f59f0a` | `hsl(38 90% 56%)` · `#f4aa2a` | Pendiente, aviso. |
| `--state-danger` | `hsl(0 78% 55%)` · `#e63333` | `hsl(0 74% 60%)` · `#e44e4e` | Error, rechazado. |

### Clases de Tailwind redirigidas

En [app/globals.css](../app/globals.css), el `@theme` redirige las familias de color de Tailwind a estos cuatro roles. Una clase como `bg-sky-500` o `text-emerald-600` acaba en el color del rol que le toca:

| Familias de Tailwind | Se convierten en |
| --- | --- |
| sky, blue, indigo, violet, purple, fuchsia, pink, teal | `--primary` (marca) |
| emerald, green | `--state-success` |
| amber, yellow, orange | `--state-warning` |
| rose, red | `--state-danger` |
| slate (y gray, que se pliega sobre slate) | Neutros del proyecto |

> No uses una familia de Tailwind esperando su tono original: un `bg-blue-500` sale rosa.

---

## 4. Gráficos

Son los únicos colores distintos de la marca, y solo se usan dentro de gráficos, para distinguir series de datos.

| Token | Claro | Oscuro |
| --- | --- | --- |
| `--chart-1` | `hsl(346 80% 55%)` · `#e8305b` | `hsl(346 80% 55%)` · `#e8305b` |
| `--chart-2` | `hsl(200 98% 49%)` · `#02a6f7` | `hsl(200 95% 55%)` · `#1fb1f9` |
| `--chart-3` | `hsl(160 84% 44%)` · `#12ce90` | `hsl(160 70% 45%)` · `#22c38e` |
| `--chart-4` | `hsl(38 92% 50%)` · `#f59f0a` | `hsl(38 90% 55%)` · `#f4a825` |
| `--chart-5` | `hsl(262 83% 58%)` · `#7c3bed` | `hsl(262 75% 62%)` · `#8b55e7` |

---

## 5. Dashboard

Las tarjetas del dashboard son de tinta opaca en los dos temas. La guía de tarjetas está en [docs/dashboard-card-system.md](dashboard-card-system.md).

| Token | Valor | Uso |
| --- | --- | --- |
| `--dashboard-ink` | `#0f172a` | Fondo de las tarjetas. |
| `--dashboard-on-ink` | `#f8fafc` | Texto sobre la tinta. |
| `--dashboard-inset-bg` | `#ffffff17` (blanco al 9%) | Superficie interior dentro de una tarjeta. |
| `--dashboard-card-border` | `#ffffff25` (blanco al 14,5%) | Borde de las tarjetas, sin sombra. |
| `--dashboard-panel-bg` | `= --background` (claro) / `hsl(224 71% 4%)` · `#030711` (oscuro) | Fondo del panel. |
| Texto secundario sobre la tinta | Blanco al 80% (`#ffffffcb`) | Subtítulos y metadatos. |

---

## 6. Páginas públicas (landing, info, legal, documentación)

Usan la misma tinta que el dashboard, más tres colores editoriales: crema, rosa claro y granate.

| Token | Valor | Uso |
| --- | --- | --- |
| `--marketing-ink` | `#0f172a` | Secciones oscuras: herramientas, cierre y pie. |
| `--marketing-on-ink` | `#f8fafc` | Texto sobre la tinta. |
| `--marketing-ink-muted` | `#ffffffcb` | Texto secundario sobre la tinta. |
| `--marketing-ink-tint` | `#ffffff17` | Relleno suave sobre la tinta. |
| `--marketing-ink-inset` | `#0f172a` mezclado al 91% con blanco | Zona interior de las tarjetas de tinta. |
| `--marketing-ink-accent` | `--primary` mezclado al 55% con blanco | Rosa claro sobre la tinta: números y enlaces. |
| `--marketing-cream` | `#f7f4ee` | Píldoras crema y tono del héroe. |
| `--marketing-rose` | `#ec4899` mezclado al 30% con blanco | Fondo del bloque rosa de perfiles. |
| `--marketing-on-rose` | `#4c0519` | Texto granate sobre el rosa. |
| `--marketing-editorial-bg` | Claro: crema al 70% con `--background` · Oscuro: tinta al 60% con `--background` | Parte alta del héroe y barra superior. |
| `--marketing-grid-line` | `--foreground` al 9% | Líneas de la retícula y separadores. |
| `--marketing-card-border` | `#ffffff25` | Borde de las tarjetas de tinta. |
| `--product-nav-surface` | Claro: `#0f172a` · Oscuro: `#f7f4ee` | Botón oscuro de la barra («Crear una cuenta»), que se invierte en oscuro. |
| `--marketing-page-base` | Claro: `#fdf7fa` · Oscuro: `#020611` | Base de las páginas informativas. |

Dentro de la landing, [landing-sections.css](../app/styles/landing-sections.css) les da alias cortos: `--lp-ink`, `--lp-cream`, `--lp-pink`, `--lp-maroon`, `--lp-line` y `--lp-hero-tone`. Añade también estos tonos sobre la tinta:

| Token | Valor | Uso |
| --- | --- | --- |
| `--lp-ink-muted` | Blanco (`#f8fafc`) al 62% | Texto secundario. |
| `--lp-ink-dim` | Blanco al 40% | Elementos inactivos de la lista. Contraste mínimo de 3:1. |
| `--lp-ink-line` | Blanco al 12% | Líneas sobre la tinta. |

---

## 7. Acceso (login, registro, onboarding)

| Token | Claro | Oscuro | Uso |
| --- | --- | --- | --- |
| `--auth-surface` / `--auth-fg` / `--auth-border` | `= --surface` / `--surface-fg` / `--surface-border` | Lo mismo | Tarjeta del formulario. |
| `--auth-primary` → `--auth-primary-strong` | `#ec4899` → `#e11d48` | Lo mismo | Degradado del botón principal y enlaces. |
| `--auth-ring` | `rgba(236,72,153,.45)` | `rgba(244,114,182,.55)` | Foco de los campos. |
| `--auth-muted` | `rgba(15,23,42,.04)` | `rgba(248,250,252,.05)` | Rellenos suaves. |
| `--auth-input` | `rgba(255,255,255,.75)` | `rgba(2,6,23,.45)` | Fondo de los campos. |

---

## 8. Capas y velos

| Token | Valor | Uso |
| --- | --- | --- |
| `--dialog-scrim` | `rgb(2 6 23 / .55)` | Velo detrás de modales y paneles, sin desenfoque. |
| `--dialog-surface` / `--dialog-surface-sunken` / `--dialog-separator` | `= --surface` / `--surface-2` / `--surface-border` | Interior de los diálogos. |
| `--surface-glow` | Claro: `rgba(236,72,153,.14)` · Oscuro: `rgba(244,114,182,.14)` | Halo rosa suave. |
| `--surface-shadow` | Claro: `0 30px 80px -20px rgba(15,23,42,.28)` · Oscuro: `0 30px 90px -20px rgba(0,0,0,.65)` | Sombra de superficies elevadas. |

---

## Reglas rápidas

1. **Un acento:** el rosa (`--primary` o el degradado `--marketing-brand`). No añadas otro color de marca.
2. **Tres estados:** éxito, aviso y error, siempre con `--state-*`.
3. **Colores de gráfico** (`--chart-*`): solo dentro de gráficos.
4. **Tarjetas oscuras** (`#0f172a`): llevan texto `#f8fafc`, y el secundario en blanco al 62–80%.
5. **Texto sobre fondo del tema:** usa `--foreground` y `--muted-foreground`, nunca un color fijo. Así se lee bien en claro y en oscuro.
6. **Valores nuevos:** si hace falta uno, añádelo como token en `tokens.css` (y en `lib/design-tokens.ts` si se usa desde TS) antes de usarlo.
