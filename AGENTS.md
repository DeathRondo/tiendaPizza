<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Notas del proyecto

- **Idioma:** la interfaz, los mensajes de commit, los PR y los comentarios están en español. Los identificadores del código, en inglés.
- **Flujo de trabajo:** nunca hacer commits directos a `main`. Cada cambio va en una rama `feature/...` y se integra con un Pull Request.
- **Dinero:** todos los montos son enteros en centavos (`1299` = `$12.99`). Usar `src/lib/money.ts` para formatear y convertir.
- **Precios:** el servidor siempre recalcula los precios con `src/lib/pricing.ts`; nunca confiar en montos enviados por el cliente.
- **Prisma 7:** la configuración del CLI está en `prisma.config.ts` (carga `.env` con dotenv). El cliente se genera en `src/generated/prisma` (importar desde `@/generated/prisma/client` en el servidor y desde `@/generated/prisma/enums` en componentes cliente). `prisma migrate dev` no ejecuta `generate` ni el seed: correrlos explícitamente.
- **Cache Components está activado:** las lecturas de base de datos sin caché deben ir dentro de `<Suspense>`; los datos del menú se cachean con `"use cache"` + `cacheTag` y se invalidan con `updateTag` en las Server Actions del panel.
- **Verificación antes de abrir un PR:** `npm run lint`, `npm run typecheck`, `npm test` y `npm run build`.
