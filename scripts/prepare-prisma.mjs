import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

/**
 * Configures Prisma for the active environment and generates the client when needed:
 * - Uses PostgreSQL (`prisma/schema.postgresql.prisma`) when DATABASE_URL is postgres:// or postgresql://
 * - Uses SQLite (`prisma/schema.prisma`) for local `file:` URLs or when DATABASE_URL is unset
 * - Runs `prisma generate` automatically on fresh installs/CI or whenever the datasource provider changes.
 */
const root = process.cwd();
const targetSchema = path.join(root, "prisma", "schema.prisma");
const pgSchema = path.join(root, "prisma", "schema.postgresql.prisma");
const dbUrl = (process.env.DATABASE_URL || "").trim().toLowerCase();

let schemaChanged = false;

if (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://")) {
  if (fs.existsSync(pgSchema)) {
    const nextContent =
      fs
        .readFileSync(pgSchema, "utf-8")
        .replace(/^\/\/.*\r?\n/gm, "")
        .trimStart();
    const prevContent = fs.existsSync(targetSchema)
      ? fs.readFileSync(targetSchema, "utf-8")
      : "";
    if (prevContent !== nextContent) {
      fs.writeFileSync(targetSchema, nextContent, "utf-8");
      schemaChanged = true;
    }
    console.log("[prepare-prisma] Configured Prisma schema for PostgreSQL.");
  }
} else {
  console.log("[prepare-prisma] Using SQLite Prisma schema.");
}

let clientExists = false;
try {
  const prismaClientPkg = require.resolve("@prisma/client");
  const prismaRequire = createRequire(prismaClientPkg);
  prismaRequire.resolve(".prisma/client/default");
  clientExists = true;
} catch {
  clientExists = false;
}

if (schemaChanged || !clientExists) {
  console.log("[prepare-prisma] Generating Prisma Client...");
  execSync("npx prisma generate", { stdio: "inherit" });
} else {
  console.log("[prepare-prisma] Prisma Client already up to date.");
}
