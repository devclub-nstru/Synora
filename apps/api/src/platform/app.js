import express from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { read, change } from "./store.js";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { requireAuth } from "../middleware/auth.middleware.js";
import { ensureWorkspacePerson } from "../services/workspace-person.service.js";

import authRoutes from "../routes/auth.routes.js";
import userRoutes from "../routes/user.routes.js";

export function createApp(notifyChange = () => {}) {
  const app = express();
  app.use(helmet());

  app.use(
    cors({
      origin:
        process.env.FRONTEND_URL ||
        process.env.WEB_URL ||
        "http://localhost:3000",
      credentials: true,
    }),
  );

  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.get("/", (req, res) =>
    res.redirect(process.env.WEB_URL || "http://localhost:3000"),
  );
  const id = () => randomUUID();
  const now = () => new Date().toISOString();
  const fail = (message, status = 400) => {
    throw Object.assign(new Error(message), { status });
  };
  const person = (s, key) =>
    s.people.find((p) => p.id === key) || fail("Profile not found", 404);
  const project = (s, key) =>
    s.projects.find((p) => p.id === key) || fail("Project not found", 404);
  const owner = (s, p, userId) => {
    person(s, userId);
    if (p.ownerId !== userId)
      fail("Only the project owner can make this change", 403);
  };
  const notify = (s, userId, text) =>
    s.notifications.unshift({
      id: id(),
      userId,
      text,
      createdAt: now(),
      read: false,
    });
  const str = z.string().trim().min(1);
  const profileSchema = z.object({
    name: str,
    role: z.string().trim().default(""),
    location: z.string().default(""),
    bio: z.string().default(""),
    skills: z.array(str).default([]),
    roles: z.array(str).default([]),
    links: z.array(z.object({ label: str, url: z.string().url() })).default([]),
    portfolio: z
      .array(z.object({ title: str, url: z.string().url() }))
      .default([]),
  });
  const projectSchema = z.object({
    title: str,
    description: str,
    category: str,
    type: str,
    skills: z.array(str),
    positions: z
      .array(
        z.object({
          id: z.string().optional(),
          role: str,
          capacity: z.number().int().min(1).max(50),
        }),
      )
      .min(1),
  });
  const route = (fn) => (req, res, next) =>
    Promise.resolve()
      .then(() => fn(req, res))
      .catch(next);
  const currentPersonId = async (req) =>
    (await ensureWorkspacePerson(req.user.userId)).id;
  async function mutate(res, fn) {
    const result = await change(fn);
    notifyChange();
    res.json(result);
  }
  app.get(
    "/api/workspace",
    requireAuth,
    route(async (req, res) => {
      const currentPerson = await ensureWorkspacePerson(req.user.userId);

      const workspace = await read();

      res.json({
        ...workspace,
        currentPerson,
        currentPersonId: currentPerson.id,
      });
    }),
  );
  app.post(
    "/api/people",
    requireAuth,
    route(async () => {
      fail("Workspace profiles are managed through your account.", 403);
    }),
  );
  app.put(
    "/api/people/:id",
    requireAuth,
    route(async (req, res) => {
      const userId = await currentPersonId(req);
      if (req.params.id !== userId)
        fail("You can only edit your own profile", 403);
      return mutate(res, (s) => {
        const p = person(s, userId);
        Object.assign(p, profileSchema.parse(req.body));
        return p;
      });
    }),
  );
  app.post(
    "/api/projects",
    requireAuth,
    route(async (req, res) => {
      const ownerId = await currentPersonId(req);
      return mutate(res, (s) => {
        person(s, ownerId);
        const data = projectSchema.parse(req.body);
        const p = {
          ...data,
          id: id(),
          ownerId,
          status: "open",
          art: s.projects.length % 6,
          createdAt: now(),
          positions: data.positions.map((r) => ({ ...r, id: id() })),
        };
        s.projects.unshift(p);
        s.memberships.push({
          id: id(),
          projectId: p.id,
          userId: p.ownerId,
          role: "Project owner",
        });
        return p;
      });
    }),
  );
  app.put(
    "/api/projects/:id",
    requireAuth,
    route(async (req, res) => {
      const userId = await currentPersonId(req);
      return mutate(res, (s) => {
        const p = project(s, req.params.id);
        owner(s, p, userId);
        const body = req.body || {};
        if (body.status) {
          if (!["open", "filled", "completed"].includes(body.status))
            fail("Invalid status");
          p.status = body.status;
        }
        if (body.details) {
          const data = projectSchema.parse(body.details);
          const positions = data.positions.map((r) => {
            const old = p.positions.find((x) => x.id === r.id);
            const filled = old
              ? s.memberships.filter((m) => m.positionId === old.id).length
              : 0;
            if (filled && (old.role !== r.role || r.capacity < filled))
              fail("Keep the role and enough seats for existing members");
            return { ...r, id: old?.id || id() };
          });
          if (
            p.positions.some(
              (r) =>
                !positions.some((x) => x.id === r.id) &&
                s.memberships.some((m) => m.positionId === r.id),
            )
          )
            fail("Remove team members before deleting their position");
          Object.assign(p, data, { positions });
          for (const a of s.applications.filter(
            (a) =>
              a.projectId === p.id &&
              a.status === "pending" &&
              !positions.some((r) => r.id === a.positionId),
          )) {
            a.status = "rejected";
            notify(s, a.userId, "The position you applied for was removed.");
          }
          if (
            p.status === "filled" &&
            positions.some(
              (r) =>
                s.memberships.filter((m) => m.positionId === r.id).length <
                r.capacity,
            )
          )
            p.status = "open";
        }
        return p;
      });
    }),
  );
  app.post(
    "/api/applications",
    requireAuth,
    route(async (req, res) => {
      const userId = await currentPersonId(req);
      return mutate(res, (s) => {
        const { projectId, positionId, message } = req.body || {};
        const p = project(s, projectId);
        person(s, userId);
        if (p.status !== "open") fail("Project is not accepting applications");
        const pos =
          p.positions.find((r) => r.id === positionId) ||
          fail("Position not found");
        if (
          p.ownerId === userId ||
          s.memberships.some((m) => m.projectId === p.id && m.userId === userId)
        )
          fail("Already a team member");
        if (
          s.applications.some(
            (a) =>
              a.projectId === p.id &&
              a.userId === userId &&
              a.status === "pending",
          )
        )
          fail("Application already pending");
        if (
          s.memberships.filter((m) => m.positionId === pos.id).length >=
          pos.capacity
        )
          fail("Position is full");
        const a = {
          id: id(),
          projectId,
          userId,
          positionId,
          message: String(message || ""),
          status: "pending",
          createdAt: now(),
        };
        s.applications.unshift(a);
        notify(s, p.ownerId, `New application for ${p.title}`);
        return a;
      });
    }),
  );
  app.patch(
    "/api/applications/:id",
    requireAuth,
    route(async (req, res) => {
      const userId = await currentPersonId(req);
      return mutate(res, (s) => {
        const a =
          s.applications.find((a) => a.id === req.params.id) ||
          fail("Application not found", 404);
        const p = project(s, a.projectId);
        owner(s, p, userId);
        if (a.status !== "pending") fail("Application already reviewed");
        const status = req.body?.status;
        if (!["accepted", "rejected"].includes(status)) fail("Invalid status");
        if (status === "accepted") {
          if (p.status !== "open") fail("Project is not open");
          const pos =
            p.positions.find((r) => r.id === a.positionId) ||
            fail("Position no longer exists");
          if (
            s.memberships.some(
              (m) => m.projectId === p.id && m.userId === a.userId,
            )
          )
            fail("Already a member");
          if (
            s.memberships.filter((m) => m.positionId === pos.id).length >=
            pos.capacity
          )
            fail("Position is full");
          s.memberships.push({
            id: id(),
            projectId: p.id,
            userId: a.userId,
            positionId: pos.id,
            role: pos.role,
          });
          if (
            p.positions.every(
              (r) =>
                s.memberships.filter((m) => m.positionId === r.id).length >=
                r.capacity,
            )
          )
            p.status = "filled";
        }
        a.status = status;
        notify(s, a.userId, `Your application to ${p.title} was ${a.status}.`);
        return a;
      });
    }),
  );
  app.delete(
    "/api/memberships/:id",
    requireAuth,
    route(async (req, res) => {
      const userId = await currentPersonId(req);
      return mutate(res, (s) => {
        const m =
          s.memberships.find((m) => m.id === req.params.id) ||
          fail("Member not found", 404);
        const p = project(s, m.projectId);
        owner(s, p, userId);
        if (m.userId === p.ownerId) fail("Cannot remove the project owner");
        s.memberships = s.memberships.filter((x) => x.id !== m.id);
        if (p.status === "filled") p.status = "open";
        notify(s, m.userId, `Your membership in ${p.title} ended.`);
        return { ok: true };
      });
    }),
  );
  app.post(
    "/api/conversations",
    requireAuth,
    route(async (req, res) => {
      const userId = await currentPersonId(req);
      return mutate(res, (s) => {
        const { otherId, projectId } = req.body || {};
        person(s, userId);
        if (projectId) {
          const p = project(s, projectId);
          if (
            !s.memberships.some(
              (m) => m.projectId === p.id && m.userId === userId,
            )
          )
            fail("Join the team first", 403);
          let c = s.conversations.find((c) => c.projectId === p.id);
          if (!c) {
            c = { id: id(), projectId: p.id, title: p.title, createdAt: now() };
            s.conversations.push(c);
          }
          return c;
        }
        person(s, otherId);
        if (userId === otherId) fail("Choose another person");
        let c = s.conversations.find(
          (c) =>
            !c.projectId &&
            c.userIds.includes(userId) &&
            c.userIds.includes(otherId),
        );
        if (!c) {
          c = { id: id(), userIds: [userId, otherId], createdAt: now() };
          s.conversations.push(c);
        }
        return c;
      });
    }),
  );
  app.post(
    "/api/messages",
    requireAuth,
    route(async (req, res) => {
      const userId = await currentPersonId(req);
      return mutate(res, (s) => {
        const { conversationId } = req.body || {};
        const body = str.max(4000).parse(req.body?.body);
        const c =
          s.conversations.find((c) => c.id === conversationId) ||
          fail("Conversation not found", 404);
        const members = c.projectId
          ? s.memberships
              .filter((m) => m.projectId === c.projectId)
              .map((m) => m.userId)
          : c.userIds;
        if (!members.includes(userId)) fail("Not a conversation member", 403);
        const m = { id: id(), conversationId, userId, body, createdAt: now() };
        s.messages.push(m);
        members
          .filter((u) => u !== userId)
          .forEach((u) => notify(s, u, "You have a new message."));
        return m;
      });
    }),
  );
  app.patch(
    "/api/notifications/read",
    requireAuth,
    route(async (req, res) => {
      const userId = await currentPersonId(req);
      return mutate(res, (s) => {
        person(s, userId);
        s.notifications
          .filter((n) => n.userId === userId)
          .forEach((n) => (n.read = true));
        return { ok: true };
      });
    }),
  );
  app.use((err, req, res, next) =>
    res.status(err.status || 400).json({
      error:
        err instanceof z.ZodError
          ? "Please check the form fields."
          : err.message,
    }),
  );
  return app;
}
