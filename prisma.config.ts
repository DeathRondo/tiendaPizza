// Configuración del CLI de Prisma (Prisma 7).
// Prisma 7 ya no carga el archivo .env automáticamente, por eso importamos dotenv.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Valor por defecto para que `prisma generate` funcione aunque aún no exista .env
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  },
});
