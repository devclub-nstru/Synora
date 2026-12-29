import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@synora/db";
import { users } from "@synora/db/schema";
import {
  assertSharedWorkspaceDatabase,
  ensurePeopleTable,
  getWorkspacePerson,
  insertWorkspacePerson,
  lockWorkspace,
} from "../platform/store.js";

export async function ensureWorkspacePerson(accountId) {
  await assertSharedWorkspaceDatabase();

  return db.transaction(async (tx) => {
    // Match the lock order used by workspace mutations.
    await lockWorkspace(tx);
    const [account] = await tx
      .select({
        id: users.id,
        name: users.name,
        bio: users.bio,
        imageUrl: users.imageUrl,
        skills: users.skills,
        workspacePersonId: users.workspacePersonId,
      })
      .from(users)
      .where(eq(users.id, accountId))
      .for("update");

    if (!account) throw new Error("Account not found.");

    await ensurePeopleTable(tx);
    if (account.workspacePersonId) {
      const person = await getWorkspacePerson(tx, account.workspacePersonId);
      if (!person) throw new Error("Linked workspace person was not found.");
      return person;
    }

    const person = {
      id: randomUUID(),
      name: account.name,
      bio: account.bio || "",
      imageUrl: account.imageUrl || null,
      skills: account.skills || [],
      role: "",
      roles: [],
      location: "",
      links: [],
      portfolio: [],
    };
    await insertWorkspacePerson(tx, person);
    await tx
      .update(users)
      .set({ workspacePersonId: person.id })
      .where(eq(users.id, account.id));
    return person;
  });
}
