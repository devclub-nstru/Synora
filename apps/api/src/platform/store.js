import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { pgTable, text, jsonb } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, sql } from "drizzle-orm";
import pg from "pg";
import { seed } from "./seed.js";

export const collections = [
  "people",
  "projects",
  "applications",
  "memberships",
  "conversations",
  "messages",
  "notifications",
];
const tables = Object.fromEntries(
  collections.map((name) => [
    name,
    pgTable(`synora_${name}`, {
      id: text("id").primaryKey(),
      data: jsonb("data").notNull(),
    }),
  ]),
);
let db, initialization;

async function databaseUrl() {
  const configured =
    process.env.SYNORA_DATABASE_URL || process.env.DATABASE_URL;
  if (configured) return configured;
  try {
    const env = parseEnv(
      await readFile(new URL("../../../../.env", import.meta.url), "utf8"),
    );
    return env.SYNORA_DATABASE_URL || env.DATABASE_URL;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function load(tx) {
  const state = {};
  for (const name of collections)
    state[name] = (await tx.select().from(tables[name])).map((row) => row.data);
  return state;
}

async function persist(tx, state, previous = {}) {
  for (const name of collections) {
    const table = tables[name];
    const oldRows = new Map((previous[name] || []).map((row) => [row.id, row]));
    const currentIds = new Set(state[name].map((row) => row.id));
    for (const key of oldRows.keys()) {
      if (!currentIds.has(key)) await tx.delete(table).where(eq(table.id, key));
    }
    for (const row of state[name]) {
      if (JSON.stringify(oldRows.get(row.id)) === JSON.stringify(row)) continue;
      await tx
        .insert(table)
        .values({ id: row.id, data: row })
        .onConflictDoUpdate({ target: table.id, set: { data: row } });
    }
  }
}

export function initialize() {
  if (!initialization) {
    initialization = (async () => {
      const connectionString = await databaseUrl();
      if (!connectionString)
        throw new Error(
          "Set SYNORA_DATABASE_URL or DATABASE_URL to a PostgreSQL connection URL.",
        );
      const pool = new pg.Pool({
        connectionString,
        connectionTimeoutMillis: 10000,
        max: 3,
        idleTimeoutMillis: 10000,
      });
      db = drizzle(pool);
      await db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(193741, 1)`);
        for (const name of collections) {
          // Collection names come from the fixed list above.
          await tx.execute(
            sql.raw(
              `CREATE TABLE IF NOT EXISTS synora_${name} (id text PRIMARY KEY, data jsonb NOT NULL)`,
            ),
          );
        }
        const state = await load(tx);
        if (!state.people.length) {
          let initial;
          try {
            initial = JSON.parse(
              await readFile(new URL("./data.json", import.meta.url), "utf8"),
            );
          } catch (error) {
            if (error.code !== "ENOENT") throw error;
            initial = seed();
          }
          await persist(tx, initial, state);
        }
      });
    })().catch((error) => {
      initialization = undefined;
      throw error;
    });
  }
  return initialization;
}

export async function read() {
  await initialize();
  return db.transaction((tx) => load(tx), {
    isolationLevel: "repeatable read",
    accessMode: "read only",
  });
}

export async function change(fn) {
  await initialize();
  return db.transaction(async (tx) => {
    // Serialize workspace updates across server instances.
    await lockWorkspace(tx);
    const state = await load(tx);
    const previous = structuredClone(state);
    const result = await fn(state);
    await persist(tx, state, previous);
    return result;
  });
}

// These helpers use the caller's transaction so account and workspace writes
// can commit together.
export async function assertSharedWorkspaceDatabase() {
  const workspaceUrl = await databaseUrl();
  if (!process.env.DATABASE_URL || workspaceUrl !== process.env.DATABASE_URL) {
    throw new Error(
      "Account mapping requires DATABASE_URL and the workspace database URL to match.",
    );
  }
}

export async function lockWorkspace(tx) {
  await tx.execute(sql`select pg_advisory_xact_lock(193741, 1)`);
}

export async function ensurePeopleTable(tx) {
  await tx.execute(
    sql`CREATE TABLE IF NOT EXISTS synora_people (id text PRIMARY KEY, data jsonb NOT NULL)`,
  );
}

export async function getWorkspacePerson(tx, personId) {
  const [row] = await tx
    .select({ data: tables.people.data })
    .from(tables.people)
    .where(eq(tables.people.id, personId))
    .limit(1);
  return row?.data || null;
}

export async function insertWorkspacePerson(tx, person) {
  await tx.insert(tables.people).values({ id: person.id, data: person });
}

export async function updateWorkspacePersonName(tx, personId, name) {
  const [row] = await tx
    .update(tables.people)
    .set({
      data: sql`jsonb_set(${tables.people.data}, '{name}', to_jsonb(${name}::text), true)`,
    })
    .where(eq(tables.people.id, personId))
    .returning({ id: tables.people.id });
  return row || null;
}
