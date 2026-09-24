# HUB ENTRE RÍOS — Análisis previo al MVP

> Secuencia de trabajo: **estrategia → experiencia → diseño → arquitectura → código.**
> Fuentes: plan de negocios (julio 2026), brief del MVP y la plantilla entregada.

---

## 1. Auditoría de la plantilla

### Qué es realmente
La carpeta entregada no es un HTML editable: es la **descarga de un sitio compilado**.

| Aspecto | Hallazgo |
|---|---|
| Framework | Vite + React 19 + TanStack Router (SSR con hidratación) |
| Render | Todo el landing se dibuja en **WebGL**: shaders GLSL a medida (grilla de puntos, anillos concéntricos, ícono de vidrio, "blade" con chispas, reveal de puntos) |
| Texto | Parte del texto se dibuja con **atlas MSDF de otra tipografía** (`*.png` + `*.json`). Cambiar la fuente implicaría regenerar atlases |
| Scroll | **Scroll virtual**: `body` fijo, `touch-action:none`, una columna trasladada con `transform`. Al final hay una captura del propio sitio y la cámara vuelve a entrar → **bucle infinito** |
| Tamaño | ~2,9 MB de JS/CSS/atlases minificados (925 KB solo la landing) |
| Tracking | Scripts de analítica de terceros y un beacon de CDN embebidos |
| Estado del archivo | La descarga **rompió la sintaxis** (`? .` en lugar de `?.`, campos privados partidos). No corre sin reparación |

### Fortalezas (lo que vale la pena heredar como lenguaje)
1. **Estructura de plano técnico**: columnas con líneas finas, línea media, cruces de registro "+" en las esquinas, índices tipográficos pequeños. Da precisión y autoridad.
2. **Grilla de puntos viva** que reacciona al cursor sin distraer.
3. **Portal / zambullida**: el hero enmarca un objeto; al scrollear, la cámara "entra" en él y aparece la siguiente sección. Es narrativa pura: *entrar al sistema*.
4. **Blade**: un punto incandescente que recorre una línea estructural y suelta chispas solo mientras hay movimiento. Movimiento con causa.
5. **Sección partida** (mitad neutra / mitad color) con grilla de cuatro celdas numeradas.
6. **Llama digital pixelada** al pie de la sección de color.
7. **Marcador selector** entre CTAs (un guion que salta de un botón a otro).
8. Entrada de escena coordinada (todas las capas aparecen juntas).

### Problemas
- **Accesibilidad**: `user-scalable=no`, focus rings desactivados a propósito, texto dentro de canvas (no legible por lectores de pantalla ni seleccionable), scroll secuestrado.
- **Mobile**: el scroll virtual escala artboards de escritorio; en 375 px el contenido queda diminuto.
- **SEO**: contenido en canvas, sin HTML semántico.
- **Performance**: tres/cuatro contextos de canvas simultáneos, ~30 canvases en el DOM.
- **Mantenibilidad**: sin fuentes, solo bundles minificados. No hay forma sana de editarlo.
- **Branding ajeno** en nombres, metadatos, atlases, íconos y tracking.

### Decisión
| Conservar (como lenguaje) | Eliminar | Reconstruir desde cero |
|---|---|---|
| Plano técnico, cruces, índices | Bucle infinito | Grilla de puntos en un shader propio, liviano (1 contexto) |
| Portal + zambullida | Scroll virtual | Zambullida con `position: sticky` + `clip-path` (scroll nativo, funciona en touch) |
| Blade con chispas | Texto en canvas / atlases | Todo el texto en HTML semántico con Coolvetica |
| Sección partida | Tracking de terceros | Analítica propia, con consentimiento |
| Llama pixelada | Íconos y nombres ajenos | Motivo gráfico propio: **el entramado** (nodos + trazos) |
| Selector entre CTAs | `user-scalable=no`, focus off | Motion system sin dependencias, con `prefers-reduced-motion` |

La plantilla se usa como **referencia estructural y de motion**, no como código. El resultado no comparte una línea con ella.

---

## 2. Dirección creativa

### Concepto: **"Entramado"**
El nombre completo del HUB es *Entramado Inteligente*. Un entramado es una trama de hilos que, cruzados, sostienen algo. Visualmente:

- **Nodos** = recursos (profesionales, fondos, empresas, conocimiento).
- **Trazos** = conexiones que el HUB coordina.
- **El proyecto** = el nodo central que tensa la trama.

El plano técnico de la plantilla se reinterpreta como **plano de obra**: coherente con la figura del *Arquitecto de Negocios* del plan ("el arquitecto que coordina la construcción de un edificio, aplicado a empresas").

### Mood
Institucional + técnico + editorial. Una sala de control nocturna, no una startup de 2020. Silencio visual con puntos de energía eléctrica.

### Territorio sin folclore
- Coordenadas reales como índices (Paraná 31°44′S · 60°31′O).
- Nombres de localidades y cadenas productivas reales en los datos (arroz, avícola, citrus, madera, turismo termal, economía del conocimiento).
- Los dos ríos que dan nombre a la provincia aparecen como **dos líneas estructurales** que enmarcan la columna (Paraná a la izquierda, Uruguay a la derecha). Sin mapas ilustrados ni íconos de mate.

### Tipografía
| Uso | Fuente | Regla |
|---|---|---|
| Display (≥ 32 px) | **Coolvetica ExtraLight** | Tracking negativo, interlineado 0.92–1.0 |
| Titulares medios, UI, cuerpo | **Coolvetica Book** | Cuerpo ≥ 16 px en mobile, 17–18 px en desktop |
| Índices / etiquetas | Coolvetica Book en mayúsculas, 11–12 px, tracking +0.08em | Solo decorativos; nunca información crítica |

La ExtraLight **nunca** se usa por debajo de 28 px (legibilidad). Fuentes convertidas a WOFF2, `font-display: swap`, precargadas.
Las flechas (→) no existen en la fuente: se dibujan con SVG.

### Color
Base grafito heredada del plano, energía ácida nueva.

| Token | Valor | Uso |
|---|---|---|
| `--ink-950` | `#141414` | Fondo profundo |
| `--ink-900` | `#1b1b1b` | Fondo principal |
| `--ink-850` | `#222222` | Superficies |
| `--line` | `rgba(255,255,255,.09)` | Líneas estructurales |
| `--text` | `#ededea` | Texto principal (15.8:1) |
| `--text-dim` | `#a3a39e` | Texto secundario (7.3:1) |
| `--acid` | `#c5ff3b` | Verde ácido: acción principal, estados "vivo" |
| `--volt` | `#8a3dff` | Púrpura eléctrico: superficies de énfasis, sistema |
| `--volt-text` | `#b98cff` | Púrpura legible sobre oscuro (6.4:1) |

Regla: **verde = acción / avance, púrpura = sistema / inteligencia.** Nunca más de dos acentos por pantalla. Texto sobre verde siempre oscuro.

### Imagery
Sin fotografía de stock. Todo el material visual es **generativo y explicativo**: diagramas vivos, puntajes, trazos. Cuando haya casos reales, fotografía documental de la comunidad (futuro).

### Motion direction
- **Motion con causa**: todo movimiento explica algo (entrar al sistema, conectar, diagnosticar).
- Scrub con scroll para narrativa; transiciones cortas (180–420 ms) para UI.
- Curvas: `cubic-bezier(.2,.7,0,1)` (salida rápida, asentamiento suave).
- Nada se anima en bucle si no está en pantalla. `prefers-reduced-motion` desactiva scrub, chispas y shader (queda un fotograma estático).

### Personalidad de marca
Precisa, cercana, ambiciosa, sin grandilocuencia. Habla de vos (voseo rioplatense, como el plan). Frases cortas. Verbos de acción.

---

## 3. Estrategia de conversión

### Visitantes y lo que traen
| Segmento | Origen típico | Qué quiere | Objeción principal | CTA |
|---|---|---|---|---|
| Emprendedor / proyecto (núcleo) | Meta, Instagram, TikTok, referidos | Ayuda concreta para avanzar | "¿Es otro curso / otra red más?" "¿Cuánto cuesta?" | **Presentar mi proyecto** |
| Profesional | LinkedIn, referidos | Clientes / proyectos | "¿Me van a pedir que trabaje gratis?" | Formar parte de la red |
| Empresa | LinkedIn, eventos, rondas | Proveedores, talento, tecnología, alianzas | "¿Hay volumen real?" | Formar parte de la red |
| Inversor | Partnerships, eventos | Proyectos preparados | "¿Qué calidad tienen los proyectos?" | Formar parte de la red |
| Institución | Campañas institucionales | Canal hacia el territorio, datos | "¿Compite con nosotros?" | Formar parte de la red |

### Respuesta a objeciones (en el sitio)
- *"Otra red más"* → sección **El problema** + "No somos un directorio, ni una red social, ni una incubadora".
- *"¿Sirve para mí?"* → caminos por perfil en el segundo scroll.
- *"¿Qué me dan a cambio?"* → **diagnóstico inicial inmediato** al presentar el proyecto (valor antes de pedir compromiso).
- *"¿Es serio?"* → validación externa del plan (programa de startups con la Embajada de Israel en Argentina), lenguaje institucional, disclaimer honesto sobre la IA.
- *"¿Cuánto cuesta?"* → "Presentar tu proyecto y recibir el diagnóstico inicial no tiene costo." (el plan prioriza membresías y academia; no se prometen precios).

### Segmentación y precalificación
`/comenzar` es un embudo de 3 toques antes de pedir datos:
1. **¿Quién sos?** (5 tarjetas)
2. **¿Qué buscás / qué aportás?** (chips específicos por perfil)
3. **¿Cuándo necesitás avanzar?** (urgencia)

Recién después: datos. El proyecto va al formulario de 6 etapas; los demás perfiles, a un alta corta.

Todo link de campaña puede saltar pasos: `/comenzar?perfil=profesional&utm_source=linkedin`.

### Lead score (v1, configurable en código)
`perfil (0–25) + urgencia (0–25) + etapa del proyecto (0–20) + completitud (0–20) + intención (0–10)`.
Se guarda en `leads.score` junto con los insumos, para recalcular cuando cambie la fórmula.

### Eventos
| Evento | Cuándo | Props clave |
|---|---|---|
| `page_view` | Cambio de ruta | path, referrer, utm |
| `cta_click` | Clic en CTA | cta_id, location |
| `user_type_selected` | Paso 1 de `/comenzar` | user_type |
| `form_started` | Primer campo tocado | form, user_type |
| `form_step_completed` | Avance de etapa | form, step, step_name |
| `form_abandoned` | `pagehide` con formulario iniciado y no enviado | form, last_step |
| `project_submitted` | Proyecto guardado | project_id, stage, needs_count |
| `diagnostic_generated` | Diagnóstico listo | score, classification, provider |
| `registration_completed` | Cuenta creada / lead de red | role |

Se envían a: `dataLayer` (GTM → Meta Pixel, GA4, LinkedIn Insight, TikTok) **solo con consentimiento** + endpoint propio `/api/events` (first-party, sin PII) para el embudo interno.
UTM y referrer se capturan en la primera visita y viajan con el lead (atribución y remarketing futuros).

---

## 4. Arquitectura UX

### Sitemap
```
PÚBLICO (marketing)
/                         Home
/comenzar                 Identificación → intención → urgencia → (alta de red | formulario)
/presentar-proyecto       Formulario multietapa + resumen + confirmación
/ingresar                 Acceso
/privacidad               Política de datos (Ley 25.326)

PLATAFORMA (autenticado)
/panel                    Panel del emprendedor
/panel/proyectos/[id]     Diagnóstico y estado del proyecto

ADMINISTRACIÓN (rol admin)
/admin                    Proyectos: tabla, búsqueda, filtros, orden, KPIs mínimos
/admin/proyectos/[id]     Ficha: datos editables, diagnóstico, estado, notas, etiquetas, asignaciones
/admin/proyectos/[id]/ficha  Ficha imprimible / PDF
/admin/red                Leads y perfiles (profesionales, empresas, inversores, instituciones)
/admin/directorio         Buscador unificado (base del futuro matching)
/admin/metodologia        Criterios, pesos y bandas de clasificación
```

### Flujo principal
```
Visitante → Home (entiende en 5 s) → "Presentar mi proyecto"
  → /comenzar (perfil ya elegido si vino del CTA) → intención → urgencia
  → /presentar-proyecto  1 Datos · 2 Etapa · 3 Propuesta · 4 Negocio · 5 Necesidades · 6 Objetivo
  → Revisión (resumen editable) + crear acceso
  → "Proyecto recibido" → diagnóstico en vivo → /panel/proyectos/[id]
```

### Flujo red (empresa / profesional / inversor / institución)
```
Home → "Formar parte de la red" → /comenzar → perfil → qué aporta/busca → urgencia
  → datos mínimos + consentimiento → "Te sumamos a la red fundadora" + qué sigue
```

### Flujo admin
```
/ingresar → /admin (tabla ordenada por "nuevos" y puntaje)
  → filtrar (estado, etapa, sector, clasificación, necesidad, localidad) / buscar
  → abrir ficha → leer diagnóstico → nota interna → etiqueta → asignar profesional
  → cambiar estado (queda historial) → descargar ficha
```

### Formulario — principios
- Una pregunta densa por pantalla en mobile; dos columnas solo en campos cortos en desktop.
- Guardado automático local en cada cambio ("Guardado" visible); retomar al volver.
- El email se pide en la etapa 1 y **al completarla se registra un lead parcial** (permite recuperar abandonos, con aviso explícito).
- Validación en cliente (inmediata) y **siempre** en servidor (mismo esquema Zod).
- Etapa del proyecto y necesidades con selección visual; una necesidad se marca como principal.
- Objetivo a 6 meses: textarea amplio con disparadores de ejemplo y contador.
- Honeypot + tiempo mínimo + rate limit contra spam.

### Panel del emprendedor (MVP)
Una sola acción principal por pantalla: **ver tu diagnóstico**. Módulos futuros (plan de acción, profesionales sugeridos, oportunidades compatibles) visibles como "Próximamente", sin botones muertos.

### Dashboard admin
Tabla densa, filtros persistentes en la URL (compartibles), acciones rápidas en la ficha. Productividad > espectáculo.

---

## 5. Arquitectura técnica

| Capa | Decisión | Por qué |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript estricto** | SSR/SSG para SEO del sitio público y server actions para la plataforma en un solo proyecto. Mercado laboral amplio |
| Estilos | **Tailwind CSS v4** + CSS propio para motion | Tokens como variables CSS; utilidades para la plataforma, CSS dedicado para las piezas de autor |
| Motion | **Sin librerías**: WebGL2 propio (1 shader), `sticky` + variables CSS, IntersectionObserver | GSAP/Framer suman 40–70 KB; lo que necesitamos es scrub + reveals. Menos JS = mejor LCP/INP en mobile |
| Datos | **PostgreSQL** vía **Drizzle ORM** | SQL tipado, migraciones versionadas, compatible con Supabase/Neon/RDS |
| DB local | **PGlite** (Postgres en WASM) si no hay `DATABASE_URL` | El proyecto corre con `npm install && npm run dev` sin instalar nada. Mismo dialecto que producción |
| Validación | **Zod** compartido cliente/servidor | Una sola fuente de verdad para formularios y API |
| Auth | Sesiones en base de datos, cookie `httpOnly`/`Secure`/`SameSite=Lax`, token aleatorio con hash SHA-256 en DB, contraseñas con **scrypt** | Sin dependencias nativas, revocable, auditable. Migrable a Supabase Auth/Auth.js |
| Autorización | Roles en `users.role` + guardas de servidor (`requireRole`) en cada action/route | El middleware solo redirige; la autorización real vive en el servidor |
| IA | Interfaz `DiagnosticProvider` → `heuristic` (por defecto, offline) y `anthropic` (si hay API key). OpenAI/Gemini se agregan implementando la misma interfaz | Entrada estructurada, salida validada con Zod, proveedor/modelo/versión de prompt guardados |
| Trabajo asíncrono | `after()` de Next: la respuesta vuelve inmediato, el diagnóstico se genera después; el cliente consulta el estado | Sin colas en el MVP; migrable a una cola (Inngest/QStash) sin cambiar la interfaz |
| Storage | No se necesita en el MVP | Futuro: Supabase Storage/S3 para pitch decks y documentación (Etapa 10) |
| Analítica | `track()` → `dataLayer` (con consentimiento) + `/api/events` | Conversiones reales sin atar el producto a un proveedor |
| SEO | Metadata API, OG image generada, JSON-LD, `sitemap.ts`, `robots.ts` | |
| Deploy | Vercel + Postgres gestionado (Supabase/Neon) | `DATABASE_URL` activa el driver `postgres` automáticamente |

---

## 6. Esquema de base de datos

```
users ─┬─< sessions
       ├─< projects ─┬─< project_needs >── service_areas ──< professional_areas >── professional_profiles
       │             ├─< evaluations ─< evaluation_scores >── evaluation_criteria
       │             ├─< ai_diagnostics
       │             ├─< project_notes
       │             ├─< project_tags >── tags
       │             ├─< project_status_history
       │             └─< professional_assignments >── professional_profiles
       ├── professional_profiles
       └── organizations (company | investor | institution)
leads ──> users (al convertir) / projects / professional_profiles / organizations
opportunities >── organizations
scoring_bands
analytics_events
```

### Tablas y justificación
| Tabla | Rol | Relación clave |
|---|---|---|
| `users` | Identidad + rol | 1:N proyectos, 1:1 perfil profesional/organización |
| `sessions` | Sesiones revocables | N:1 users |
| `leads` | Todo contacto que entra por `/comenzar`, antes o sin cuenta. Perfil, intención, urgencia, UTM, score | Se enlaza a lo que genera (proyecto/perfil) |
| `projects` | **Unidad central**. Todo lo demás cuelga de acá | N:1 owner (user). El PMO futuro agrega tablas hijas, no cambia esta |
| `service_areas` | **Taxonomía compartida** entre necesidades y capacidades | Es la llave del matching futuro: necesidad(área) ↔ profesional(área) ↔ oportunidad(área) |
| `project_needs` | Necesidades estructuradas, con prioridad | N:M projects ↔ service_areas |
| `evaluation_criteria` | Criterios configurables (peso, máximo, activo, orden) | |
| `scoring_bands` | Rangos de clasificación configurables | |
| `evaluations` | Una corrida de evaluación (IA o humana), total, clasificación, `is_current` | N:1 project |
| `evaluation_scores` | Puntaje por criterio + fundamento | N:1 evaluation, N:1 criterion. Guarda nombre/peso usados (snapshot) |
| `ai_diagnostics` | Proveedor, modelo, versión de prompt, input, output, estado, error, latencia | 1:1 evaluation. Reproducible y auditable |
| `project_status_history` | Historial de estados (quién, cuándo, nota) | Métricas de tiempo por etapa |
| `project_notes` | Observaciones internas | |
| `tags`, `project_tags` | Etiquetado libre del equipo | |
| `professional_profiles`, `professional_areas` | Red de profesionales | Base del marketplace (Etapa 2) y red certificada (Etapa 5): ya tiene `verified` |
| `professional_assignments` | Derivaciones proyecto → profesional con estado | Semilla del acompañamiento (Etapa 6) |
| `organizations` | Empresas, inversores e instituciones en una tabla con `type` y `capabilities[]` | Comparten forma; separarlas triplicaría código sin ganar nada hoy |
| `opportunities` | Créditos, subsidios, convocatorias… con `stages[]`, `sectors[]`, `area_slugs[]` | Mismas dimensiones que el proyecto → matching por intersección |
| `analytics_events` | Eventos first-party sin PII | |

### Decisiones explícitas de NO crear (todavía)
- `entrepreneurs`: el emprendedor es un `user` con rol; sus datos de negocio viven en `projects`.
- `companies` / `investors` / `institutions` separadas: unificadas en `organizations`.
- `interactions` / `referrals`: la atribución viaja en `leads.utm` + `leads.referral_code`. Se crean cuando exista networking real (Etapa 9).
- `project_members`, `milestones`, `budgets`: PMO (Etapa 3).

---

## 7. Sistema de evaluación

- **10 criterios** en `evaluation_criteria`: problema, propuesta de valor, mercado, modelo de negocio, ventas, finanzas, equipo, innovación, tecnología/IA, potencial de crecimiento. Cada uno `max_score = 10`, `weight = 1`.
- **Total normalizado a 100**: `total = Σ(score/max · weight) / Σ(weight) · 100`. Con pesos iguales equivale a la suma simple; si se cambian pesos o se agregan criterios, la escala sigue siendo 0–100.
- **Clasificación** por `scoring_bands`: 0–39 Inicial · 40–59 En desarrollo · 60–79 Potencial de crecimiento · 80–100 Alto potencial.
- **Diagnóstico**: fortalezas, debilidades, oportunidades, riesgos, prioridades, próximos pasos + resumen. Siempre con el aviso: *Diagnóstico preliminar generado mediante IA. No constituye una evaluación profesional definitiva.*
- **Proveedores**:
  - `heuristic`: reglas determinísticas sobre los datos estructurados (etapa, facturación, clientes, equipo, canales, especificidad de las respuestas, necesidades). Funciona sin internet; útil también como piso de control de calidad.
  - `anthropic`: el modelo recibe los criterios activos **leídos de la base** + el proyecto en JSON y devuelve JSON validado con Zod. Si falla, cae al heurístico y lo deja registrado.
- **Configurable**: `/admin/metodologia` edita nombre, descripción, peso, activo y bandas sin desplegar. Cada evaluación guarda el snapshot del criterio con el que se calculó.

---

## 8. MVP vs futuro

### MUST HAVE (este MVP)
- Home con narrativa completa, mobile y desktop.
- `/comenzar`: segmentación en 3 toques + alta de red para los 4 perfiles no-proyecto.
- Formulario de proyecto en 6 etapas con guardado, validación, resumen editable y confirmación.
- Diagnóstico con arquitectura de proveedores (heurístico funcionando + Anthropic listo).
- Criterios y bandas configurables.
- Cuentas, sesiones, roles, autorización en servidor.
- Panel del emprendedor con su diagnóstico y estado.
- Admin: tabla con búsqueda/filtros/orden, ficha editable, estados con historial, notas, etiquetas, asignación de profesionales, ficha imprimible, exportación CSV.
- Red (leads + perfiles) y directorio unificado para admin.
- Analítica first-party + `dataLayer` con consentimiento.
- SEO, accesibilidad, seguridad base, datos demo realistas.

### SHOULD HAVE (después del lanzamiento)
- Emails transaccionales (confirmación, derivación) — Resend/Postmark.
- Recuperación de contraseña y verificación de email.
- ABM de oportunidades desde el admin (la tabla ya existe y tiene datos demo).
- Directorio visible para miembros con perfiles aprobados.
- Re-evaluación con comparación de versiones (evolución del puntaje).
- Rate limit distribuido (Upstash) y cola de trabajos.

### FUTURE (no construir ahora)
Academia y comunidad (Etapa 1 fuera de la plataforma: el plan sugiere WhatsApp/Discord), marketplace, PMO, Arquitectos de Negocios, red certificada, gestión integral por niveles, asistentes de IA especializados, índice de madurez, networking inteligente, centro de financiamiento, observatorio económico.

> Recordatorio del plan: la IA empresarial depende de datos reales del PMO, y la red de especialistas depende de una comunidad activa. El MVP existe para **empezar a acumular esos datos estructurados desde el día uno**.
