import path from "node:path";

import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

/**
 * Prisma Client is created through a driver adapter because the project uses
 * Prisma's Rust-free client (`engineType = "client"` in schema.prisma). That
 * keeps the app runnable on every platform — including Windows-on-ARM — with
 * no native query engine to compile.
 *
 * Switching to PostgreSQL in production means swapping this adapter for
 * `@prisma/adapter-pg`; every query in the app stays exactly the same.
 */
function resolveDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and run `npm run setup`.");
  }
  if (!raw.startsWith("file:")) return raw;

  // The Prisma CLI resolves `file:./dev.db` relative to prisma/schema.prisma,
  // so the runtime adapter must resolve it the same way.
  const filePath = raw.slice("file:".length);
  if (path.isAbsolute(filePath)) return raw;
  return `file:${path.join(process.cwd(), "prisma", filePath)}`;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: resolveDatabaseUrl() }),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
