import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

/**
 * Configures Prisma for the active environment:
 * - Uses PostgreSQL (`prisma/schema.postgresql.prisma`) when DATABASE_URL is postgres:// or postgresql://
 * - Uses SQLite (`prisma/schema.prisma`) for local `file:` URLs or when DATABASE_URL is unset
 * - Runs `prisma generate` automatically on fresh installs/CI or whenever the datasource provider changes.
 * - When invoked with `--sync-db` on Vercel with Postgres configured, automatically syncs schema and seeds initial catalog data.
 */
const root = process.cwd();
const targetSchema = path.join(root, "prisma", "schema.prisma");
const pgSchema = path.join(root, "prisma", "schema.postgresql.prisma");
const dbUrl = (
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL_POOLED ||
  ""
)
  .trim()
  .toLowerCase();
const isPostgres = dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");
const shouldSyncDb = process.argv.includes("--sync-db");

let schemaChanged = false;

if (isPostgres) {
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
  execSync("npx --no-install prisma generate", { stdio: "inherit" });
} else {
  console.log("[prepare-prisma] Prisma Client already up to date.");
}

if (
  shouldSyncDb &&
  isPostgres &&
  (process.env.VERCEL === "1" || process.env.AUTO_DB_SYNC === "1")
) {
  const directUrl =
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL;
  const syncEnv = { ...process.env, DATABASE_URL: directUrl };

  console.log("[prepare-prisma] Syncing PostgreSQL schema and initial seed data...");
  execSync("npx --no-install prisma db push --skip-generate", {
    stdio: "inherit",
    env: syncEnv,
  });
  execSync("npx --no-install tsx prisma/seed.ts", {
    stdio: "inherit",
    env: syncEnv,
  });
}
