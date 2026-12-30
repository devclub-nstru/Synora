import assert from "node:assert/strict";
import { mock, test } from "node:test";
import jwt from "jsonwebtoken";
import request from "supertest";

function createInitialState() {
  return {
    people: [
      { id: "u1", name: "Aarav Mehta", skills: [], roles: [], links: [], portfolio: [] },
      { id: "p-alice", name: "Alice", skills: [], roles: [], links: [], portfolio: [] },
      { id: "p-bob", name: "Bob", skills: [], roles: [], links: [], portfolio: [] },
    ],
    projects: [
      {
        id: "proj-1",
        ownerId: "p-bob",
        title: "Bob Project",
        description: "Desc",
        category: "Web App",
        type: "Hackathon",
        skills: ["React"],
        status: "open",
        positions: [{ id: "pos-1", role: "Developer", capacity: 2 }],
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    applications: [
      {
        id: "app-1",
        projectId: "proj-1",
        userId: "u1",
        positionId: "pos-1",
        message: "Hi",
        status: "pending",
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    memberships: [
      { id: "mem-owner", projectId: "proj-1", userId: "p-bob", role: "Project owner" },
      { id: "mem-u1", projectId: "proj-1", userId: "u1", positionId: "pos-1", role: "Developer" },
    ],
    conversations: [
      { id: "conv-bob-u1", userIds: ["p-bob", "u1"], createdAt: "2026-01-01T00:00:00.000Z" },
    ],
    messages: [],
    notifications: [
      { id: "n-alice", userId: "p-alice", text: "Alice note", read: false, createdAt: "2026-01-01T00:00:00.000Z" },
      { id: "n-bob", userId: "p-bob", text: "Bob note", read: false, createdAt: "2026-01-01T00:00:00.000Z" },
    ],
  };
}

test("workspace mutation endpoints require auth and ignore spoofed userId/ownerId", async () => {
  const prevSecret = process.env.JWT_ACCESS_SECRET;
  process.env.JWT_ACCESS_SECRET = "test-workspace-auth-secret";

  let state = createInitialState();
  const accountToPerson = new Map([
    ["acct-alice", "p-alice"],
    ["acct-bob", "p-bob"],
  ]);

  const storeMock = mock.module(
    new URL("../src/platform/store.js", import.meta.url).href,
    {
      exports: {
        read: async () => structuredClone(state),
        change: async (fn) => {
          const draft = structuredClone(state);
          const result = await fn(draft);
          state = draft;
          return result;
        },
        initialize: async () => {},
        assertSharedWorkspaceDatabase: async () => {},
        lockWorkspace: async () => {},
        updateWorkspacePersonName: async () => null,
      },
    },
  );
  const mappingMock = mock.module(
    new URL("../src/services/workspace-person.service.js", import.meta.url).href,
    {
      exports: {
        ensureWorkspacePerson: async (accountId) => {
          const personId = accountToPerson.get(accountId);
          const found = state.people.find((p) => p.id === personId);
          if (!found) throw new Error("Account not found.");
          return found;
        },
      },
    },
  );

  try {
    const { createApp } = await import("../src/platform/app.js");
    const app = createApp();
    const tokenFor = (userId) =>
      `accessToken=${jwt.sign({ userId, email: `${userId}@test.local`, type: "access" }, process.env.JWT_ACCESS_SECRET)}`;
    const aliceCookie = tokenFor("acct-alice");
    const bobCookie = tokenFor("acct-bob");

    // 1. All workspace endpoints reject unauthenticated requests with 401.
    const unauthChecks = [
      request(app).get("/api/workspace"),
      request(app).post("/api/people").send({ name: "Spoof" }),
      request(app).put("/api/people/p-bob").send({ name: "Spoof" }),
      request(app).post("/api/projects").send({}),
      request(app).put("/api/projects/proj-1").send({ status: "completed" }),
      request(app).post("/api/applications").send({}),
      request(app).patch("/api/applications/app-1").send({ status: "accepted" }),
      request(app).delete("/api/memberships/mem-u1"),
      request(app).post("/api/conversations").send({}),
      request(app).post("/api/messages").send({}),
      request(app).patch("/api/notifications/read"),
    ];
    for (const req of unauthChecks) {
      const res = await req;
      assert.equal(res.status, 401, `${req.method} ${req.url} should require auth`);
    }

    // 2. Arbitrary profile creation is forbidden.
    const createPersonRes = await request(app)
      .post("/api/people")
      .set("Cookie", aliceCookie)
      .send({ name: "Fake Profile" });
    assert.equal(createPersonRes.status, 403);

    // 3. Alice cannot edit Bob's profile.
    const editBobRes = await request(app)
      .put("/api/people/p-bob")
      .set("Cookie", aliceCookie)
      .send({ name: "Hacked Bob" });
    assert.equal(editBobRes.status, 403);
    assert.equal(state.people.find((p) => p.id === "p-bob").name, "Bob");

    // Alice can edit her own profile.
    const editAliceRes = await request(app)
      .put("/api/people/p-alice")
      .set("Cookie", aliceCookie)
      .send({ name: "Alice Updated" });
    assert.equal(editAliceRes.status, 200);
    assert.equal(state.people.find((p) => p.id === "p-alice").name, "Alice Updated");

    // 4. POST /api/projects ignores spoofed ownerId ("u1") and uses Alice.
    const createProjRes = await request(app)
      .post("/api/projects")
      .set("Cookie", aliceCookie)
      .send({
        ownerId: "u1",
        title: "Alice Project",
        description: "Built by Alice",
        category: "Web App",
        type: "Hackathon",
        skills: ["Node.js"],
        positions: [{ role: "Backend", capacity: 1 }],
      });
    assert.equal(createProjRes.status, 200);
    assert.equal(createProjRes.body.ownerId, "p-alice");
    assert.ok(
      state.memberships.some(
        (m) => m.projectId === createProjRes.body.id && m.userId === "p-alice",
      ),
    );

    // 5. PUT /api/projects/:id ignores spoofed userId ("p-bob") when called by Alice.
    const updateProjRes = await request(app)
      .put("/api/projects/proj-1")
      .set("Cookie", aliceCookie)
      .send({ userId: "p-bob", status: "completed" });
    assert.equal(updateProjRes.status, 403);
    assert.equal(state.projects.find((p) => p.id === "proj-1").status, "open");

    // 6. POST /api/applications ignores spoofed userId ("u1") and uses Alice.
    const applyRes = await request(app)
      .post("/api/applications")
      .set("Cookie", aliceCookie)
      .send({
        projectId: "proj-1",
        userId: "u1",
        positionId: "pos-1",
        message: "I would like to join",
      });
    assert.equal(applyRes.status, 200);
    assert.equal(applyRes.body.userId, "p-alice");

    // 7. PATCH /api/applications/:id ignores spoofed userId ("p-bob") when called by Alice.
    const patchAppSpoof = await request(app)
      .patch(`/api/applications/${applyRes.body.id}`)
      .set("Cookie", aliceCookie)
      .send({ userId: "p-bob", status: "accepted" });
    assert.equal(patchAppSpoof.status, 403);

    // 8. DELETE /api/memberships/:id ignores spoofed userId ("p-bob") when called by Alice.
    const delMemSpoof = await request(app)
      .delete("/api/memberships/mem-u1")
      .set("Cookie", aliceCookie)
      .send({ userId: "p-bob" });
    assert.equal(delMemSpoof.status, 403);
    assert.ok(state.memberships.some((m) => m.id === "mem-u1"));

    // Owner (Bob) can remove a member with no body at all.
    const delMemOk = await request(app)
      .delete("/api/memberships/mem-u1")
      .set("Cookie", bobCookie);
    assert.equal(delMemOk.status, 200);
    assert.ok(!state.memberships.some((m) => m.id === "mem-u1"));

    // 9. POST /api/conversations ignores spoofed userId ("u1") and creates [p-alice, p-bob].
    const convRes = await request(app)
      .post("/api/conversations")
      .set("Cookie", aliceCookie)
      .send({ userId: "u1", otherId: "p-bob" });
    assert.equal(convRes.status, 200);
    assert.deepEqual(convRes.body.userIds, ["p-alice", "p-bob"]);

    // 10. POST /api/messages rejects Alice sending into Bob+u1 chat even if spoofing userId "u1".
    const msgSpoof = await request(app)
      .post("/api/messages")
      .set("Cookie", aliceCookie)
      .send({ conversationId: "conv-bob-u1", userId: "u1", body: "Spoofed" });
    assert.equal(msgSpoof.status, 403);

    // Alice can message in her own conversation and sender is forced to p-alice.
    const msgOk = await request(app)
      .post("/api/messages")
      .set("Cookie", aliceCookie)
      .send({ conversationId: convRes.body.id, userId: "u1", body: "Hello Bob" });
    assert.equal(msgOk.status, 200);
    assert.equal(msgOk.body.userId, "p-alice");

    // 11. PATCH /api/notifications/read only marks Alice's notifications, ignoring spoofed userId "p-bob".
    const readRes = await request(app)
      .patch("/api/notifications/read")
      .set("Cookie", aliceCookie)
      .send({ userId: "p-bob" });
    assert.equal(readRes.status, 200);
    assert.equal(state.notifications.find((n) => n.id === "n-alice").read, true);
    assert.equal(state.notifications.find((n) => n.id === "n-bob").read, false);
  } finally {
    storeMock.restore();
    mappingMock.restore();
    if (prevSecret === undefined) delete process.env.JWT_ACCESS_SECRET;
    else process.env.JWT_ACCESS_SECRET = prevSecret;
  }
});
