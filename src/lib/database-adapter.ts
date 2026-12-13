import path from "node:path";

export async function createDatabaseAdapter() {
  const provider = process.env.DATABASE_PROVIDER?.trim() || "sqlite";
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL is not set. Copy .env.example and configure the database.");
  }

  if (provider === "postgresql") {
    if (!url.startsWith("postgresql://") && !url.startsWith("postgres://")) {
      throw new Error("DATABASE_URL must be a PostgreSQL connection URL when DATABASE_PROVIDER=postgresql.");
    }
    const { PrismaPg } = await import("@prisma/adapter-pg");
    return new PrismaPg(url);
  }

  if (provider !== "sqlite") {
    throw new Error(`Unsupported DATABASE_PROVIDER "${provider}". Use sqlite or postgresql.`);
  }
  if (!url.startsWith("file:")) {
    throw new Error("DATABASE_URL must use file: when DATABASE_PROVIDER=sqlite.");
  }

  const filePath = url.slice("file:".length);
  const sqliteUrl = path.isAbsolute(filePath)
    ? url
    : `file:${path.join(process.cwd(), "prisma", filePath)}`;
  const { PrismaBetterSqlite3 } = await import("@prisma/adapter-better-sqlite3");
  return new PrismaBetterSqlite3({ url: sqliteUrl });
}
