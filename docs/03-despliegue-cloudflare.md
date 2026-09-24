# Despliegue en Cloudflare + Supabase o Neon

Escala objetivo del lanzamiento: **1.000–2.000 personas**.

## Arquitectura

```
Visitante ─▶ Cloudflare (CDN + Workers, adaptador OpenNext)
               ├─ Páginas públicas (Home, privacidad, sitemap, OG): estáticas desde assets, sin CPU
               └─ Formularios, panel, admin, API: Worker (Next.js)
                        └─ Hyperdrive (pool de conexiones, en Cloudflare)
                                 └─ Postgres en Supabase o Neon
```

## Qué plan de Cloudflare hace falta

| Límite | Workers Free | Workers Paid (~USD 5/mes) |
|---|---|---|
| CPU por request | **10 ms** | 30 s (configurable hasta 5 min) |
| Requests por día | 100.000 | sin límite diario |
| Tamaño del Worker | 64 MiB (este proyecto: 11,9 MiB) | 64 MiB |
| Hyperdrive | 100.000 consultas/día | incluido en el plan |

**Recomendación: Workers Paid.** 100.000 requests por día alcanzan de sobra para 2.000 personas, pero **10 ms de CPU no**:
- verificar o crear una contraseña (scrypt) consume unos 150 ms de CPU;
- renderizar el panel o el admin consume decenas de ms.

En el plan Free, el login, el alta de proyectos y el panel fallarían de forma intermitente. La parte pública sí funcionaría, porque es estática.

Valores verificados en la documentación de Cloudflare en septiembre de 2026. Revisalos antes de contratar.

## Base de datos: Supabase o Neon (plan gratis alcanza)

Para 1.000–2.000 personas el volumen es chico: miles de filas y pocos MB. Cualquiera de los dos planes gratis sobra.

| | Supabase Free | Neon Free |
|---|---|---|
| A tener en cuenta | Pausa el proyecto tras ~1 semana sin actividad | "Duerme" sin uso y despierta en la primera consulta (~1 s) |
| URL para Hyperdrive | Conexión **directa** (puerto 5432) | Conexión **directa** (sin `-pooler`) |
| URL para migraciones y seed desde tu PC | La misma directa | La misma directa |

Hyperdrive ya hace el pooling. No uses la URL de pooler de Supabase o Neon para Hyperdrive.

## Pasos

1. **Crear la base** en Supabase o Neon y copiar la cadena de conexión directa.

2. **Crear las tablas y el administrador**, una sola vez y desde tu PC:
   ```bash
   set DATABASE_URL=postgres://...
   set ADMIN_EMAIL=tu@email.com
   set ADMIN_PASSWORD=una-clave-larga-y-segura
   npm run db:seed -- --no-demo
   ```
   Esto aplica las migraciones y crea la taxonomía, la metodología y el admin. En PowerShell se usa `$env:DATABASE_URL="..."` en lugar de `set`.

3. **Crear Hyperdrive** apuntando a esa base:
   ```bash
   npx wrangler login
   npx wrangler hyperdrive create hub-db --connection-string="postgres://..."
   ```
   Copiar el `id` que devuelve y descomentar el bloque `hyperdrive` en `wrangler.jsonc`.

4. **Ajustar `wrangler.jsonc`**: `NEXT_PUBLIC_SITE_URL` con el dominio real. Si vas a usar Claude, cargá la clave como secreto, nunca en el archivo:
   ```bash
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
   y cambiá `AI_PROVIDER` a `anthropic`.

5. **Publicar.** Opción recomendada: conectar el repositorio de GitHub en **Cloudflare → Workers → Builds**, con el comando de build `npm run cf:build` y el de despliegue `npx opennextjs-cloudflare deploy`. Cada push publica solo.
   Opción manual:
   ```bash
   npm run cf:deploy
   ```
   El build de OpenNext crea enlaces simbólicos. En Windows eso requiere el **Modo de programador** activado o usar WSL. Los builds de Cloudflare corren en Linux y no tienen este problema.

6. **Protección extra (gratis):** en el panel de Cloudflare, agregar una regla de *Rate Limiting* para `POST` a `/presentar-proyecto`, `/comenzar` e `/ingresar`. El límite por IP que trae el código funciona por instancia; la regla de Cloudflare lo refuerza a nivel global.

## Qué se adaptó en el código para Workers

| Tema | Solución |
|---|---|
| Conexión a Postgres | En Workers se crea una conexión por request (`src/server/db/worker.ts`), vía Hyperdrive |
| Base local PGlite | Se reemplaza por un sustituto en el build de Cloudflare (`NEXT_TARGET=cloudflare`) |
| Migraciones | No corren en el Worker (no hay sistema de archivos): se aplican desde la PC con `db:seed` o `db:migrate` |
| `proxy.ts` (middleware Node) | Eliminado: es experimental en Cloudflare. La autorización ya se verificaba en cada página y acción; los headers `noindex`/`no-store` de las áreas privadas pasaron a `next.config.ts` |
| Hash de contraseñas | scrypt con 32 MiB (N=2¹⁵, r=8, p=3, equivalente OWASP) para respetar el límite de 128 MB de memoria del Worker |
| IP para rate limit | Usa `cf-connecting-ip` |
| Imagen Open Graph | PNG estático (`npm run og` la regenera) |

## Verificado localmente en el runtime de Workers (`wrangler dev`)

- Home, privacidad, comenzar, presentar-proyecto, ingresar, sitemap e imagen OG: respuesta 200.
- Con sesión de admin: listado de proyectos, ficha de proyecto y exportación CSV: 200.
- Server actions en Workers: regenerar diagnóstico (transacción completa) y agregar observación: OK.
- Inserción de eventos analíticos: OK.
- Tamaño del Worker: 11,9 MiB (2,7 MiB comprimido).

No verificado todavía, porque requiere tu cuenta y tu base:
- el despliegue real;
- Hyperdrive contra Supabase o Neon;
- el login con contraseña en producción.

## Comandos

| Comando | Uso |
|---|---|
| `npm run dev` | Desarrollo local (Node + PGlite) |
| `npm run cf:build` | Build para Cloudflare |
| `npm run cf:preview` | Build + vista local en el runtime de Workers |
| `npm run cf:deploy` | Build + publicación |
