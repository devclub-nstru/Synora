import assert from "node:assert/strict";
import { test, mock } from "node:test";
import { getTableName } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

test("account name updates are reflected in the linked workspace person", async () => {
  const previousUrl = process.env.DATABASE_URL;
  const previousWorkspaceUrl = process.env.SYNORA_DATABASE_URL;
  process.env.DATABASE_URL = "postgres://test.invalid/synora";
  process.env.SYNORA_DATABASE_URL = process.env.DATABASE_URL;

  const dialect = new PgDialect();
  let state = {
    users: {
      a: { id: "a", name: "First", workspacePersonId: "pa" },
      b: { id: "b", name: "Old", workspacePersonId: "pb" },
    },
    people: {
      pa: { id: "pa", name: "First" },
      pb: { id: "pb", name: "Old", role: "Engineer", skills: ["React"] },
    },
  };

  function transactionFor(draft) {
    return {
      async execute() {},
      select() {
        return {
          from(table) {
            return {
              where(condition) {
                const id = dialect.sqlToQuery(condition).params[0];
                return {
                  async limit() {
                    const isUser = getTableName(table) === "users";
                    const row = (isUser ? draft.users : draft.people)[id];
                    if (!row) return [];
                    return [isUser ? structuredClone(row) : { data: structuredClone(row) }];
                  },
                };
              },
            };
          },
        };
      },
      update(table) {
        let values;
        return {
          set(value) {
            values = value;
            return this;
          },
          where(condition) {
            const id = dialect.sqlToQuery(condition).params[0];
            return {
              async returning() {
                if (getTableName(table) === "users") {
                  const row = draft.users[id];
                  if (!row) return [];
                  Object.assign(row, values);
                  return [structuredClone(row)];
                }
                const row = draft.people[id];
                if (!row) return [];
                const query = dialect.sqlToQuery(values.data);
                assert.match(query.sql, /jsonb_set/);
                row.name = query.params[0];
                return [{ id }];
              },
            };
          },
        };
      },
    };
  }

  const db = {
    ...transactionFor(state),
    async transaction(fn) {
      const draft = structuredClone(state);
      const result = await fn(transactionFor(draft));
      state = draft;
      Object.assign(db, transactionFor(state));
      return result;
    },
  };
  const moduleMock = mock.module(import.meta.resolve("@synora/db"), {
    exports: { db },
  });
  try {
    const { updateCurrentUser, getCurrentUser } = await import("../src/services/user.service.js");
    const { getWorkspacePerson } = await import("../src/platform/store.js");
    const updated = await updateCurrentUser("b", { name: "Second Account Test" });
    const account = await getCurrentUser("b");
    const person = await getWorkspacePerson(transactionFor(state), account.workspacePersonId);

    assert.equal(updated.name, "Second Account Test");
    assert.equal(account.name, updated.name);
    assert.deepEqual(person, {
      id: "pb",
      name: "Second Account Test",
      role: "Engineer",
      skills: ["React"],
    });
    assert.equal((await getCurrentUser("a")).name, "First");
    assert.equal(state.people.pa.name, "First");
  } finally {
    moduleMock.restore();
    if (previousUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousUrl;
    if (previousWorkspaceUrl === undefined) delete process.env.SYNORA_DATABASE_URL;
    else process.env.SYNORA_DATABASE_URL = previousWorkspaceUrl;
  }
});
