import path from "path";
import fs from "fs";
import postgres from "postgres";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import * as schema from "./schema";

export type AppDatabase = ReturnType<typeof drizzlePostgres<typeof schema>>;

interface DbSingleton {
  db: AppDatabase;
  driver: "postgres" | "pglite";
  pglite?: PGlite;
  sqlClient?: ReturnType<typeof postgres>;
}

const globalForDb = globalThis as unknown as {
  __mehrayaDb?: DbSingleton;
};

function createDbInstance(): DbSingleton {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl && databaseUrl.startsWith("postgres")) {
    const sqlClient = postgres(databaseUrl, {
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
    });
    const db = drizzlePostgres(sqlClient, { schema });
    return { db, driver: "postgres", sqlClient };
  }

  // Embedded real PostgreSQL via PGlite for local development & automated tests
  const pgliteDir =
    process.env.PGLITE_DATA_DIR?.trim() ||
    path.join(process.cwd(), ".data", "pglite");

  if (pgliteDir !== "memory://") {
    fs.mkdirSync(pgliteDir, { recursive: true });
  }

  const pglite =
    pgliteDir === "memory://" ? new PGlite() : new PGlite(pgliteDir);
  const db = drizzlePglite(pglite, { schema }) as unknown as AppDatabase;
  return { db, driver: "pglite", pglite };
}

export function getDbSingleton(): DbSingleton {
  if (!globalForDb.__mehrayaDb) {
    globalForDb.__mehrayaDb = createDbInstance();
  }
  return globalForDb.__mehrayaDb;
}

export const db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, prop) {
    const instance = getDbSingleton().db;
    const value = (instance as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === "function" ? value.bind(instance) : value;
  },
});

export function getDbDriver(): "postgres" | "pglite" {
  return getDbSingleton().driver;
}

export async function resetDbForTests(): Promise<void> {
  if (globalForDb.__mehrayaDb?.pglite) {
    await globalForDb.__mehrayaDb.pglite.close();
  }
  if (globalForDb.__mehrayaDb?.sqlClient) {
    await globalForDb.__mehrayaDb.sqlClient.end();
  }
  globalForDb.__mehrayaDb = undefined;
}
