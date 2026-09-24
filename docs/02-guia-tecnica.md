# Guía técnica — operar y extender

## 1. Flujo de datos

```
Visitante ─▶ /comenzar (perfil · intención · urgencia)
   ├─ proyecto ─▶ /presentar-proyecto
   │     etapa 1 completa ─▶ leads (status "parcial")          ← recuperación de abandonos
   │     envío ─▶ users + projects + project_needs + leads("convertido") + project_status_history
   │            └─ after() ─▶ runDiagnostic ─▶ ai_diagnostics ─▶ evaluations + evaluation_scores
   │                                           └─ projects.score / classification / status "analizado"
   └─ red ─▶ leads("nuevo") + professional_profiles | organizations (status "pendiente")

Admin ─▶ estado (historial) · notas · etiquetas · asignaciones · edición · regenerar · ficha · CSV
```

Todo lo que el HUB hace cuelga de `projects`. Las necesidades (`project_needs`), las especialidades (`professional_areas`) y las oportunidades (`opportunities.areas`) usan la misma taxonomía `service_areas`: el matching futuro es un cruce, no una migración.

## 2. Diagnóstico con IA

### Contrato
`src/server/diagnostics/types.ts`

```ts
interface DiagnosticProvider {
  id: string;             // se guarda en ai_diagnostics.provider
  promptVersion: string;  // para comparar resultados entre versiones
  run(input: DiagnosticInput, criteria: CriterionConfig[]): Promise<ProviderResult>;
}
```

- `DiagnosticInput` contiene **solo datos de negocio**. Email y teléfono nunca se envían al proveedor.
- Los criterios se leen de la base en cada corrida: cambiar la metodología en `/admin/metodologia` impacta al instante.
- `normalizeScores` + `computeTotal` + `classify` son puros y están testeados: ningún proveedor calcula el total ni la clasificación.

### Proveedores incluidos
| id | Cuándo | Notas |
|---|---|---|
| `heuristic` | Por defecto | Reglas determinísticas. Offline, sin costo. Fallback automático si falla un LLM |
| `anthropic` | `AI_PROVIDER=anthropic` | Claude con salida estructurada validada con Zod, pensamiento adaptativo y `fallbacks: "default"` ante rechazos |

### Agregar otro proveedor (OpenAI, Gemini…)
1. Crear `src/server/diagnostics/<proveedor>.ts` que implemente `DiagnosticProvider` y devuelva `{ scores, output, model }` con la misma forma que `anthropic.ts`.
2. Registrarlo en `getConfiguredProvider()` (`service.ts`).
3. Nada más cambia: persistencia, UI, fallback y auditoría ya funcionan.

### Trabajo asíncrono
Hoy el diagnóstico corre con `after()` de Next (después de responder). Si el proveedor tarda mucho o se necesita reintento, reemplazar la llamada en `submitProjectAction` por un encolado (Inngest, QStash, cola propia) que invoque `runDiagnostic(projectId)`. El estado ya es consultable en `GET /api/projects/[id]/diagnostic`.

## 3. Metodología de evaluación

- `evaluation_criteria`: `key`, `name`, `description`, `guidance`, `weight`, `max_score`, `active`, `sort_order`.
- `scoring_bands`: `key`, `label`, `min_score`, `max_score`.
- Total: `Σ(score/max · peso) / Σ(peso) · 100`.
- Cada `evaluation_scores` guarda nombre, peso y máximo **usados** (snapshot): el historial sigue siendo interpretable aunque cambie la metodología.
- Criterio nuevo sin regla heurística → valor neutro y aviso; un LLM lo evalúa con la descripción y la guía.

## 4. Autenticación y autorización

| Capa | Implementación |
|---|---|
| Contraseñas | scrypt (N=2¹⁷, r=8, p=1), formato autodescriptivo para rotar parámetros |
| Sesiones | Token aleatorio de 256 bits en cookie `httpOnly`/`Secure`/`SameSite=Lax`; en base solo su SHA-256; renovación deslizante; revocables |
| Cookie `hub_presence` | Pista no sensible para que el sitio público muestre "Mi panel" sin leer la sesión en el servidor (mantiene la Home estática). No autoriza nada |
| Proxy | Redirige a `/ingresar` si no hay cookie en `/panel` y `/admin` (optimista) |
| Autorización real | `requireUser(roles)` en páginas y `assertRole(["admin"])` en cada server action y endpoint. Un proyecto ajeno responde 404 |
| Formularios | Validación Zod en servidor, honeypot, tiempo mínimo, rate limit por IP/email, protección CSRF de server actions y chequeo de origen en `/api/events` |
| Headers | `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`; `noindex` y `no-store` en áreas privadas |
| CSV | Neutralización de fórmulas (CSV injection) |

Pendientes recomendados antes de escalar: verificación de email y recuperación de contraseña (requiere proveedor de email), rate limit distribuido (Upstash/Redis), CSP con nonces.

## 5. Analítica y conversiones

`track(name, props)` en `src/lib/analytics.ts`:
- Siempre: evento first-party a `/api/events` (sin datos personales, con identificador anónimo y atribución UTM).
- Con consentimiento: `dataLayer.push` → configurar en GTM las etiquetas de Meta Pixel, GA4, LinkedIn Insight y TikTok.

| Evento | Origen | Props |
|---|---|---|
| `page_view` | cliente | path, referrer |
| `cta_click` | cliente | `cta_id`, `location` |
| `user_type_selected` | cliente | `user_type`, `source` |
| `form_started` | cliente | `form` |
| `form_step_completed` | cliente | `form`, `step`, `step_name` |
| `form_abandoned` | cliente (`pagehide`) | `form`, `last_step` |
| `project_submitted` | **servidor** | `stage`, `needs_count`, `main_need`, `sector` |
| `diagnostic_generated` | **servidor** | `score`, `classification`, `provider` |
| `registration_completed` | **servidor** | `role` |

Los eventos de conversión se registran en el servidor para que no dependan de bloqueadores. Enlaces de campaña: `/comenzar?perfil=profesional&utm_source=linkedin&utm_campaign=red-fundadora`.

## 6. Motion

Stack: **GSAP 3 + ScrollTrigger + SplitText** y **Lenis** (scroll inercial), sincronizados en un único reloj (`gsap.ticker` → `lenis.raf` → `ScrollTrigger.update`).

| Pieza | Archivo | Técnica |
|---|---|---|
| Scroll inercial + anclas suaves | `motion/smooth-scroll.tsx` | Lenis; refresca ScrollTrigger cuando cambia el alto del contenido |
| Progreso de secciones sticky | `motion/scroll.ts` | `useScrollProgress` sobre ScrollTrigger; `tail` reserva 100svh finales para el salto |
| Escenas / saltos de página | `motion/scene.tsx`, `motion/scenes.css` | La escena siguiente sube 100svh (`margin-top`), entra con `clip-path` y borde incandescente; la anterior se sostiene (sticky) y se hunde en 3D |
| Número de página + paginador | `marketing/choreography.tsx` | Número que rueda en cada salto, paginador lateral (desktop) y barra de progreso (mobile) |
| Scrubbing por sección | `marketing/choreography.tsx` | Títulos por líneas (SplitText), tarjetas 3D, pantalla del sistema, trama del problema, celdas del ecosistema, tarjetas de visión con inclinación por velocidad, anillos y lema del pie |
| Zambullida del hero | `marketing/hero.tsx` | `sticky` + `clip-path` + canvas 2D (onda de puntos, chispas por velocidad) |
| Campo de puntos | `motion/field-canvas.tsx` | WebGL2, 1 shader |
| Preferencia | `lib/motion-preference.ts` | **Completo por defecto**; "Reducido" desde el pie apaga Lenis, saltos y scrubbing |

Reglas para agregar animaciones:
- Crear los triggers dentro de `gsap.context` (se revierten al desmontar).
- Usar la escena (`.scene`, no sticky) como `trigger`: los elementos sticky reportan posiciones cambiantes.
- No animar con GSAP propiedades que el elemento ya transiciona por CSS (`transition`), porque compiten.
- **No usar `SplitText` con `autoSplit`** en títulos con `text-wrap: balance`: entra en un ciclo que congela la página. Se divide una sola vez tras `document.fonts.ready`.
- Después de cambiar alturas: `ScrollTrigger.refresh()` (ya se hace automático al cambiar el alto del body).
- En desarrollo, `window.__hubMotion` expone `gsap` y `ScrollTrigger` para depurar desde la consola.

## 7. Cómo crecer sin reconstruir

| Etapa futura | Punto de extensión existente |
|---|---|
| Marketplace | `organizations.capabilities`, `professional_profiles` (+ `status`, `verified`), `service_areas` |
| PMO | Nuevas tablas hijas de `projects` (milestones, tasks, budget) |
| Arquitecto de Negocios | Nuevo rol + `professional_assignments` con área `consultoria` |
| Red certificada | `professional_profiles.verified` |
| Gestión integral / niveles | Columna `support_level` en `projects` |
| IA empresarial | Nuevos `DiagnosticProvider`/asistentes sobre `DiagnosticInput` |
| Índice de madurez | `evaluations` ya versiona corridas → evolución por proyecto |
| Networking inteligente | `searchDirectory()` es el contrato: reemplazar el filtro por ranking |
| Centro de financiamiento | `opportunities` + `matchOpportunities()` |
| Observatorio | `projects` + `project_needs` + `analytics_events` agregados y anonimizados |

## 8. Test final (verificado en este MVP)

| Pregunta | Estado | Evidencia |
|---|---|---|
| BRAND · ¿Se entiende qué es? | ✔ | Hero con lema, bajada y aterrizaje en "¿Quién sos?" |
| VALUE · ¿Qué problema resuelve? | ✔ | Sección El problema con el texto del plan |
| USER · ¿Cada visitante encuentra su camino? | ✔ | 5 caminos en Home y `/comenzar` con deep links |
| CONVERSION · ¿CTA clara? | ✔ | Primario "Presentar mi proyecto", secundario "Formar parte de la red" |
| PRODUCT · ¿Se puede presentar un proyecto real? | ✔ | Envío probado end-to-end: cuenta, sesión, diagnóstico y panel |
| DATA · ¿Datos estructurados? | ✔ | 21 tablas normalizadas, catálogos con slugs, snapshots de evaluación |
| AI · ¿Arquitectura preparada? | ✔ | Interfaz de proveedores, Anthropic listo, fallback heurístico |
| ADMIN · ¿Se puede trabajar con los proyectos? | ✔ | Estado, notas, etiquetas, asignación, regenerar, CSV y ficha probados |
| UX · ¿Sin asistencia? | ✔ | Progreso, guardado, validación por paso y foco en errores |
| MOBILE | ✔ | Composición específica 375 px en hero, caminos, formularios y panel |
| PERFORMANCE | ✔ | Home y privacidad estáticas; sin librerías de animación; fuentes WOFF2 de 28 KB |
| SCALE | ✔ | Ver sección 7 |
| VISUAL / ORIGINALITY | ✔ | Lenguaje propio "Entramado": ningún código ni asset de la plantilla original |
