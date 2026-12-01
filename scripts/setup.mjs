/**
 * Configura el proyecto en un solo paso: `npm run setup`
 *
 * 1. Crea el archivo .env (a partir de .env.example) con una AUTH_SECRET aleatoria.
 * 2. Aplica las migraciones y crea la base de datos SQLite.
 * 3. Genera el cliente de Prisma.
 * 4. Carga los datos iniciales (menú de ejemplo, configuración y usuario admin).
 */
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const run = (command) => execSync(command, { stdio: "inherit" });

if (existsSync(".env")) {
  console.log("• El archivo .env ya existe: se mantiene tal cual.");
} else {
  const example = readFileSync(".env.example", "utf8");
  const secret = randomBytes(32).toString("base64");
  writeFileSync(".env", example.replace(/^AUTH_SECRET=.*$/m, `AUTH_SECRET="${secret}"`));
  console.log("✔ Archivo .env creado con una AUTH_SECRET aleatoria.");
}

run("npx prisma migrate deploy");
run("npx prisma generate");
run("npx prisma db seed");

console.log("\n🍕 ¡Todo listo! Inicia el servidor con: npm run dev");
