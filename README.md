# 🍕 Tienda de Pizzas

Tienda online de pizzas con menú, personalización de productos (tamaños, masas, extras e
ingredientes), carrito, pedidos con seguimiento y panel de administración.

## Funcionalidades

| Área | Estado |
| --- | --- |
| Base del proyecto, base de datos y datos de ejemplo | ✅ |
| Menú por categorías y detalle de producto (tamaños, masas, extras, quitar ingredientes) | ✅ |
| Carrito persistente | ✅ |
| Checkout (envío o retiro), cupones y seguimiento del pedido | ✅ |
| Panel admin: acceso con roles, dashboard, pedidos, configuración de la tienda y usuarios | ✅ |
| Panel admin: productos, categorías, tamaños, masas, ingredientes y cupones | ✅ |
| Pasarela de pagos | 📅 Planificado |

## Tecnologías

- **[Next.js 16](https://nextjs.org/)** (App Router, Server Components, Server Actions y Cache Components)
- **React 19** + **TypeScript**
- **[Tailwind CSS 4](https://tailwindcss.com/)** para los estilos
- **[Prisma 7](https://www.prisma.io/)** como ORM, con **SQLite** en desarrollo (vía el adaptador libSQL)
- **Zod** para validar datos, **Zustand** para el carrito
- **Vitest** para los tests

## Requisitos

- [Node.js](https://nodejs.org/) 20.9 o superior (recomendado: 22 LTS)
- npm (viene con Node.js)

No necesitas instalar ninguna base de datos: SQLite guarda todo en un archivo dentro del proyecto.

## Instalación

```bash
git clone https://github.com/DeathRondo/tiendaPizza.git
cd tiendaPizza
npm install
npm run setup
npm run dev
```

`npm run setup` crea el archivo `.env` (con una clave secreta aleatoria), crea la base de datos y
carga el menú de ejemplo. Después abre [http://localhost:3000](http://localhost:3000).

### Panel de administración

Entra en [http://localhost:3000/admin](http://localhost:3000/admin) (también hay un enlace discreto
en el pie de la tienda). El seed crea estas cuentas:

| Rol | Email | Contraseña | Acceso |
| --- | --- | --- | --- |
| Administrador | `admin@example.com` | `admin12345` | Todo el panel |
| Staff (demo) | `cocina@example.com` | `cocina12345` | Dashboard, pedidos y abrir/cerrar la tienda |

> ⚠️ Antes de usar la tienda en producción, cambia `SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD` en
> `.env` (la cuenta de staff solo se crea con `SEED_DEMO_ORDERS="true"`), y cambia las contraseñas
> desde **Mi perfil** o **Usuarios**.

**Seguridad del panel**

- Sesión en una cookie `httpOnly` firmada (JWT HS256 con `AUTH_SECRET`), válida 7 días.
- Contraseñas con bcrypt y límite de 5 intentos fallidos de login cada 15 minutos.
- Cada página y cada Server Action vuelve a verificar al usuario en la base de datos: desactivar una
  cuenta, cambiarle el rol o la contraseña cierra sus sesiones al instante.
- En producción la cookie se marca como `secure`, así que la tienda debe servirse por **HTTPS**.

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en `http://localhost:3000` |
| `npm run build` | Compila la app para producción |
| `npm start` | Inicia la app compilada |
| `npm run lint` | Revisa el código con ESLint |
| `npm run typecheck` | Verifica los tipos de TypeScript |
| `npm test` | Ejecuta los tests |
| `npm run setup` | Configuración inicial completa (`.env`, base de datos y datos de ejemplo) |
| `npm run db:migrate` | Crea y aplica una migración tras cambiar `prisma/schema.prisma` |
| `npm run db:deploy` | Aplica las migraciones pendientes (producción) |
| `npm run db:seed` | Carga los datos iniciales (no duplica ni borra datos existentes) |
| `npm run db:studio` | Abre Prisma Studio para ver y editar la base de datos |

## Estructura del proyecto

```
prisma/
├── schema.prisma      # Modelos de la base de datos
├── migrations/        # Historial de migraciones
└── seed.ts            # Datos iniciales (menú, configuración, usuario admin)
scripts/
└── setup.mjs          # Configuración inicial en un paso
src/
├── app/
│   ├── (tienda)/      # Tienda pública: menú, producto, checkout y seguimiento
│   ├── admin/         # Panel: login y (panel)/ dashboard, pedidos, catálogo, configuración, usuarios
│   └── layout.tsx     # Layout raíz (tipografías, metadatos)
├── components/
│   ├── admin/         # Componentes del panel (navegación, gráficos, diálogos…)
│   ├── store/         # Componentes de la tienda (carrito, tarjetas, personalizador…)
│   ├── ui/            # Componentes base (botón, badge, panel lateral…)
│   └── product-art.tsx# Ilustraciones SVG de pizzas generadas por ingredientes
├── generated/prisma/  # Cliente de Prisma (generado, no se versiona)
├── stores/            # Estado del navegador (carrito con Zustand)
├── proxy.ts           # Redirige al login si no hay sesión (verificación rápida)
└── lib/
    ├── auth/          # Sesión, contraseñas, límite de intentos y control de acceso
    ├── admin/         # Validación de formularios del panel
    ├── data/          # Consultas a la base de datos (la tienda usa caché; el panel, datos en vivo)
    ├── cart.ts        # Lógica del carrito
    ├── orders/        # Cotización y validación de pedidos
    ├── db.ts          # Conexión a la base de datos
    ├── money.ts       # Formato de moneda (los montos se guardan en centavos)
    ├── pricing.ts     # Cálculo de precios: tamaños, masas, extras, envío
    ├── coupons.ts     # Validación de cupones
    ├── time.ts        # Fechas por zona horaria (ventas del día)
    └── order-status.ts# Flujo de estados de los pedidos
```

## Modelo de datos

- **Producto** → pertenece a una **Categoría**; tiene precios por **Tamaño** (o un precio único) e
  **Ingredientes** base (que el cliente puede quitar si son removibles).
- **Tamaño** → define un factor para los extras: en una Familiar (×2) un extra de $1.00 cuesta $2.00.
- **Masa** → recargo opcional (ej. borde de queso), también ajustado por el factor del tamaño.
- **Pedido** → guarda una copia de nombres y precios de cada producto, así los cambios en el menú
  no alteran el historial. Incluye el historial de estados para el seguimiento.
- **Cupón** → descuento porcentual o fijo, con pedido mínimo, vigencia y límite de usos.
- **Configuración** → nombre de la tienda, moneda, costo de envío, horarios, métodos de pago, etc.

### Gestionar el menú desde el panel

- **Productos**: precio único o precio por tamaño, ingredientes base (marcando cuáles se pueden
  quitar), si es personalizable (masa, extras, quitar ingredientes), destacado, vegetariano y
  picante. Las fotos se cargan con una URL; sin foto se usa la ilustración automática.
- **Ingredientes**: precio como extra y disponibilidad. Si algo se acaba, desactívalo y deja de
  ofrecerse como extra al instante.
- **Tamaños**: el factor de cada tamaño ajusta el precio de extras y masas especiales.
- **Cupones**: porcentaje o monto fijo, pedido mínimo, vigencia y límite de usos.

Todos los cambios del catálogo se ven en la tienda al momento (se invalida su caché).

Todos los montos se guardan como **enteros en centavos** (`1299` = `$12.99`) para evitar errores
de redondeo.

## Base de datos en producción

SQLite es ideal para desarrollar, pero en plataformas serverless (como Vercel) el archivo no se
conserva entre despliegues. Opciones:

- **Turso** (SQLite en la nube): solo cambia `DATABASE_URL` a la URL `libsql://...` y agrega
  `DATABASE_AUTH_TOKEN`. El código ya usa el adaptador libSQL.
- **PostgreSQL** (Neon, Supabase, etc.): cambia el `provider` en `prisma/schema.prisma`, instala
  `@prisma/adapter-pg` y genera nuevas migraciones.
- **Servidor propio / VPS**: SQLite funciona perfectamente tal cual.

## Flujo de trabajo

Cada funcionalidad se desarrolla en su propia rama (`feature/...`) y se integra a `main` mediante
un Pull Request revisado. El CI ejecuta lint, verificación de tipos, tests y build en cada PR.
