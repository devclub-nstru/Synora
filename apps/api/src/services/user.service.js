import { eq } from "drizzle-orm";
import { db } from "@synora/db";
import { users } from "@synora/db/schema";
import {
  assertSharedWorkspaceDatabase,
  lockWorkspace,
  updateWorkspacePersonName,
} from "../platform/store.js";

export const getCurrentUser = async (userId) => {
  const result = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      imageUrl: users.imageUrl,
      bio: users.bio,
      skills: users.skills,
      achievements: users.achievements,
      socialLinks: users.socialLinks,
      isVerified: users.isVerified,
      accountStatus: users.accountStatus,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return result[0] || null;
};

export const updateCurrentUser = async (userId, updates) => {
  const syncName = updates.name !== undefined;
  if (syncName) await assertSharedWorkspaceDatabase();

  return db.transaction(async (tx) => {
    // Match the workspace mutation lock order before updating the account.
    if (syncName) await lockWorkspace(tx);

    const [user] = await tx
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        imageUrl: users.imageUrl,
        bio: users.bio,
        skills: users.skills,
        achievements: users.achievements,
        socialLinks: users.socialLinks,
        isVerified: users.isVerified,
        accountStatus: users.accountStatus,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
        workspacePersonId: users.workspacePersonId,
      });

    if (!user) return null;
    const { workspacePersonId, ...account } = user;
    if (syncName && workspacePersonId) {
      const person = await updateWorkspacePersonName(
        tx,
        workspacePersonId,
        account.name,
      );
      if (!person) throw new Error("Linked workspace person was not found.");
    }
    return account;
  });
};
