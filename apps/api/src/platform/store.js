import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { pgTable, text, jsonb } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import pg from "pg";
import { seed } from "./seed.js";

export const collections = ["people","projects","applications","memberships","conversations","messages","notifications"];
const legacyFile = new URL("./data.json", import.meta.url);
const tables = Object.fromEntries(collections.map(name=>[name,pgTable(`synora_${name}`,{id:text("id").primaryKey(),data:jsonb("data").notNull()})]));
let state, db, queue = Promise.resolve();
async function databaseUrl() {
  const configured = process.env.SYNORA_DATABASE_URL || process.env.DATABASE_URL;
  if (configured) return configured;
  try {
    const env = parseEnv(await readFile(new URL("../../../../.env", import.meta.url), "utf8"));
    return env.SYNORA_DATABASE_URL || env.DATABASE_URL;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
export async function initialize() {
  const connectionString = await databaseUrl();
  if (!connectionString) throw new Error("Set SYNORA_DATABASE_URL or DATABASE_URL to a PostgreSQL connection URL.");
  const pool = new pg.Pool({connectionString, connectionTimeoutMillis: 10000});
  db = drizzle(pool);
  for (const name of collections) {
    await pool.query(`CREATE TABLE IF NOT EXISTS synora_${name} (id text PRIMARY KEY, data jsonb NOT NULL)`);
  }
  state = {};
  for (const name of collections) state[name] = (await db.select().from(tables[name])).map(r=>r.data);
  if (!state.people.length) {
    try { state = JSON.parse(await readFile(legacyFile,"utf8")); }
    catch (error) { if (error.code !== "ENOENT") throw error; state = seed(); }
    await persist();
  }
}
async function persist(previous = {}) {
  await db.transaction(async tx=>{
      for (const name of collections) {
        const table = tables[name];
        const oldRows = new Map((previous[name] || []).map(row=>[row.id,row]));
        const currentIds = new Set(state[name].map(row=>row.id));
        for (const key of oldRows.keys()) {
          if (!currentIds.has(key)) await tx.delete(table).where(eq(table.id,key));
        }
        for (const row of state[name]) {
          if (JSON.stringify(oldRows.get(row.id)) === JSON.stringify(row)) continue;
          await tx.insert(table).values({id:row.id,data:row})
            .onConflictDoUpdate({target:table.id,set:{data:row}});
        }
      }
  });
}
export function read() { return state; }
export function change(fn) {
  const task = queue.then(async()=>{
    const before = structuredClone(state);
    try { const result = fn(state); await persist(before); return result; }
    catch(e) { state = before; throw e; }
  });
  queue = task.catch(()=>{});
  return task;
}
