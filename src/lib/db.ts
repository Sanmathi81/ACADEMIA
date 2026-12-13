import { PrismaClient } from "@prisma/client";

import { createDatabaseAdapter } from "@/lib/database-adapter";

/**
 * Prisma Client is created through a driver adapter because the project uses
 * Prisma's Rust-free client (`engineType = "client"` in schema.prisma). That
 * keeps the app runnable on every platform — including Windows-on-ARM — with
 * no native query engine to compile.
 *
 * Switching to PostgreSQL in production means swapping this adapter for
 * `@prisma/adapter-pg`; every query in the app stays exactly the same.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: await createDatabaseAdapter(),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
