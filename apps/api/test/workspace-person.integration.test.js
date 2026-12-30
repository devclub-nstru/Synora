import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

test(
  "workspace mapping is stable under concurrent creation",
  { skip: process.env.SYNORA_MAPPING_TEST_DISPOSABLE !== "1" },
  async () => {
    const url = new URL(process.env.DATABASE_URL);
    assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
    assert.match(url.pathname, /^\/synora_mapping_test_[a-z0-9_]+$/);
    assert.equal(process.env.SYNORA_DATABASE_URL, process.env.DATABASE_URL);

    const { pool } = await import("@synora/db");
    try {
      const existing = await pool.query(
        "select table_name from information_schema.tables where table_schema = 'public'",
      );
      assert.equal(existing.rowCount, 0, "Test database must be empty");
      await pool.query(`
        create table users (
          id uuid primary key, name varchar(150) not null, bio text,
          image_url text, skills jsonb not null default '[]'::jsonb,
          workspace_person_id text unique, updated_at timestamptz default now()
        );
        create table synora_people (id text primary key, data jsonb not null);
        create table synora_projects (id text primary key, data jsonb not null);
      `);
      const a = randomUUID();
      const b = randomUUID();
      await pool.query(
        "insert into users (id, name, bio, skills) values ($1, $2, $3, $4), ($5, $6, $7, $8)",
        [
          a,
          "Account A",
          "Bio A",
          JSON.stringify(["React"]),
          b,
          "Account B",
          "Bio B",
          JSON.stringify(["Python"]),
        ],
      );
      await pool.query("insert into synora_people values ($1, $2)", [
        "u1",
        JSON.stringify({ id: "u1", name: "Legacy" }),
      ]);
      await pool.query("insert into synora_projects values ($1, $2)", [
        "p1",
        JSON.stringify({ id: "p1", ownerId: "u1" }),
      ]);

      const { ensureWorkspacePerson } =
        await import("../src/services/workspace-person.service.js");
      const results = await Promise.all(
        Array.from({ length: 12 }, (_, i) =>
          ensureWorkspacePerson(i % 2 ? a : b),
        ),
      );
      const personB = results[0];
      const personA = results[1];
      assert.notEqual(personA.id, personB.id);
      assert.notEqual(personA.id, "u1");
      assert.deepEqual(personA.skills, ["React"]);
      assert.deepEqual(personB.skills, ["Python"]);
      for (let i = 0; i < results.length; i++) {
        assert.equal(results[i].id, i % 2 ? personA.id : personB.id);
      }
      assert.equal((await ensureWorkspacePerson(a)).id, personA.id);
      assert.equal(
        (await pool.query("select count(*)::int as n from synora_people"))
          .rows[0].n,
        3,
      );
      assert.deepEqual(
        (await pool.query("select data from synora_people where id = 'u1'"))
          .rows[0].data,
        { id: "u1", name: "Legacy" },
      );
      assert.deepEqual(
        (await pool.query("select data from synora_projects where id = 'p1'"))
          .rows[0].data,
        { id: "p1", ownerId: "u1" },
      );
      await assert.rejects(
        ensureWorkspacePerson(randomUUID()),
        /Account not found/,
      );
      await assert.rejects(
        pool.query("update users set workspace_person_id = $1 where id = $2", [
          personA.id,
          b,
        ]),
        (error) => error.code === "23505",
      );
    } finally {
      await pool.end();
    }
  },
);
