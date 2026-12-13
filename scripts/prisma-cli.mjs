import { spawnSync } from "node:child_process";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const provider = process.env.DATABASE_PROVIDER?.trim() || "sqlite";

if (args.length === 0) {
  throw new Error("Pass a Prisma CLI command, such as generate or db push.");
}
if (provider !== "sqlite" && provider !== "postgresql") {
  throw new Error(`Unsupported DATABASE_PROVIDER "${provider}". Use sqlite or postgresql.`);
}

const prismaCli = path.join(root, "node_modules", "prisma", "build", "index.js");
let schemaPath;

if (provider === "postgresql") {
  const sourcePath = path.join(root, "prisma", "schema.prisma");
  schemaPath = path.join(root, "prisma", ".schema.postgresql.generated.prisma");
  const source = await readFile(sourcePath, "utf8");
  const providerDirective = /provider\s*=\s*"sqlite"/g;
  const matches = [...source.matchAll(providerDirective)];
  if (matches.length !== 1) {
    throw new Error("Expected exactly one SQLite datasource provider in prisma/schema.prisma.");
  }
  await writeFile(schemaPath, source.replace(providerDirective, 'provider = "postgresql"'));
}

try {
  const schemaArgs = schemaPath
    ? ["--schema", path.relative(root, schemaPath)]
    : [];
  const result = spawnSync(process.execPath, [prismaCli, ...args, ...schemaArgs], {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  if (schemaPath) await rm(schemaPath, { force: true });
}
