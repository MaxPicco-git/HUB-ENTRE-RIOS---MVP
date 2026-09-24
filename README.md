# HUB ENTRE RÍOS — Plataforma MVP

**Entramado Inteligente de Innovación, Empresas y Desarrollo Productivo.**
*No conectamos personas. Hacemos que los proyectos sucedan.*

Primer producto digital del HUB: sitio público que explica y segmenta, formulario de proyectos con diagnóstico inicial, panel del emprendedor y administración para operar los proyectos desde el día uno.

---

## Empezar en 3 comandos

Requisitos: Node.js 20.9 o superior.

```bash
npm install
npm run db:seed
npm run dev
```

Abrí http://localhost:3000. Sin `DATABASE_URL`, la base es un Postgres embebido (PGlite) en `./.data/pglite`: no hay que instalar nada.

### Accesos de demostración

| Rol | Email | Contraseña |
|---|---|---|
| Administración | `admin@hub-entrerios.test` | `HubEntreRios-2026` |
| Emprendedora | `lucia.benitez@demo.hub-entrerios.test` | `Emprendedor-2026` |

> Son datos ficticios. En producción definí `ADMIN_EMAIL` y `ADMIN_PASSWORD` y ejecutá `npm run db:seed -- --no-demo`.

---

## Qué incluye

| Área | Rutas | Qué hace |
|---|---|---|
| Sitio público | `/` | Narrativa completa: hero con zambullida en el portal, caminos por perfil, problema, sistema (Detectamos → Diagnosticamos → Conectamos → Potenciamos), proyecto como unidad central, ecosistema, visión y CTA |
| Segmentación | `/comenzar` | ¿Quién sos? → ¿Qué buscás/aportás? → urgencia → camino personalizado. Alta a la red para empresa, profesional, inversor e institución |
| Proyecto | `/presentar-proyecto` | 6 etapas + revisión editable + creación de acceso. Guardado automático, validación, lead parcial al terminar la etapa 1 |
| Diagnóstico | automático al enviar | 10 criterios configurables, total /100, clasificación, FODA, prioridades y próximos pasos |
| Panel | `/panel`, `/panel/proyectos/[id]` | Estado, diagnóstico, conexiones y oportunidades compatibles (beta) |
| Administración | `/admin` | Tabla con búsqueda, filtros en URL, orden, KPIs, exportación CSV |
| | `/admin/proyectos/[id]` | Estado con historial, notas, etiquetas, asignación de profesionales, edición, regenerar diagnóstico, ficha PDF |
| | `/admin/red` | Leads (con score y origen), profesionales (verificación) y organizaciones |
| | `/admin/directorio` | Buscador unificado con filtros compartidos (base del matching) |
| | `/admin/metodologia` | Criterios, pesos, máximos y bandas editables sin desplegar |

---

## Scripts

| Comando | Uso |
|---|---|
| `npm run dev` | Desarrollo |
| `npm run build` / `npm start` | Producción |
| `npm run db:seed` | Taxonomía, metodología, admin y datos demo (demo solo si la base está vacía) |
| `npm run db:migrate` | Aplica migraciones (también se aplican solas al iniciar) |
| `npm run db:generate` | Genera una migración tras cambiar `src/server/db/schema.ts` |
| `npm run db:reset` | Borra la base local (solo PGlite) |
| `npm test` | Tests de scoring, clasificación, heurística y lead score |
| `npm run typecheck` / `npm run lint` | Calidad |
| `npm run fonts -- <carpeta>` | Regenera las WOFF2 de Coolvetica desde las TTF |

> **Importante con PGlite:** es de un solo proceso. Detené `npm run dev` antes de correr scripts de base de datos. El proyecto lo impide con un candado y un mensaje claro.

---

## Stack

Next.js 16 (App Router) · React 19 · TypeScript estricto · Tailwind CSS 4 · Drizzle ORM · PostgreSQL (PGlite en local) · Zod · Anthropic SDK (opcional). Motion: GSAP (ScrollTrigger + SplitText), Lenis y un shader WebGL2 propio.

La justificación de cada decisión está en [`docs/01-analisis.md`](docs/01-analisis.md). La guía para operar y extender la plataforma, en [`docs/02-guia-tecnica.md`](docs/02-guia-tecnica.md).

---

## Estructura

```
src/
  app/
    (marketing)/        Home y privacidad (estáticas)
    (flow)/             comenzar, presentar-proyecto, ingresar
    panel/              panel del emprendedor
    admin/              administración
    actions/            server actions (intake, auth, admin)
    api/                eventos, estado de diagnóstico, exportación CSV
  components/
    marketing/          secciones de la Home + CSS de autor
    motion/             loop de scroll, reveals, shader de campo, preferencia de movimiento
    forms/              campos accesibles, segmentación, formulario de proyecto
    platform/           shell, reporte de diagnóstico, UI compartida
    admin/              controles de gestión
  domain/               catálogos, validaciones (Zod), lead score — compartido cliente/servidor
  server/
    db/                 esquema Drizzle y cliente (Postgres o PGlite)
    auth/               contraseñas (scrypt) y sesiones
    diagnostics/        proveedores (heurístico, Anthropic), scoring configurable
    services/ queries/  escritura y lectura
drizzle/                migraciones SQL versionadas
scripts/                seed, migrate, reset, fuentes
docs/                   análisis y guía técnica
```

---

## Variables de entorno

Copiá `.env.example` a `.env.local`.

| Variable | Default | Descripción |
|---|---|---|
| `DATABASE_URL` | — | Postgres de producción. Vacío = PGlite local |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | URL canónica (SEO, Open Graph) |
| `AI_PROVIDER` | `heuristic` | `heuristic` o `anthropic` |
| `ANTHROPIC_API_KEY` | — | Requerida con `AI_PROVIDER=anthropic` |
| `AI_MODEL` | `claude-opus-5` | Modelo para el diagnóstico |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | — | Administrador inicial (seed) |
| `NEXT_PUBLIC_GTM_ID` | — | Google Tag Manager; se carga solo con consentimiento |

---

## Despliegue

**Cloudflare Workers + Supabase o Neon.** Guía completa, límites y pasos en [`docs/03-despliegue-cloudflare.md`](docs/03-despliegue-cloudflare.md).

1. Base Postgres en Supabase o Neon.
2. Tablas y admin desde tu PC: `DATABASE_URL=… ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run db:seed -- --no-demo`.
3. Hyperdrive + `npm run cf:deploy` (o Cloudflare Workers Builds desde GitHub).
4. Revisar la política de privacidad (`/privacidad`) con asesoría legal y completar los datos del responsable.
5. Confirmar la licencia de uso web de las fuentes Coolvetica (Typodermic Fonts).

---

## Accesibilidad y movimiento

Navegación por teclado, foco visible, HTML semántico, formularios con etiquetas, errores anunciados y foco al primer error, contraste AA. La experiencia animada está activa por defecto; quien lo necesite elige **Animaciones: Reducido** desde el pie del sitio (se guarda en el navegador).
