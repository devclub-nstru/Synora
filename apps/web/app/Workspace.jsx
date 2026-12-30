"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  Compass,
  FolderKanban,
  Layers3,
  MessageCircle,
  Plus,
  Send,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import {
  AccountAvatar,
  AccountProfile,
  AccountProfileForm,
  Avatar,
  BrandMark,
  Modal,
  PersonCard,
  ProfileForm,
  ProjectCard,
  ProjectForm,
  slots,
} from "./Components";
import { SynoraButton } from "../components/ui/synora-button";
import { ThemeControl } from "../components/ui/theme-control";
import { SpotlightSearch } from "../components/ui/spotlight-search";

const empty = {
  people: [],
  projects: [],
  applications: [],
  memberships: [],
  conversations: [],
  messages: [],
  notifications: [],
};
const navigation = [
  ["discover", "Discover", Compass],
  ["workspace", "My workspace", FolderKanban],
  ["applications", "Applications", Layers3],
  ["messages", "Messages", MessageCircle],
];
const labels = Object.fromEntries(navigation.map(([id, label]) => [id, label]));
const date = (s) =>
  new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric" });
async function request(path, method = "GET", body) {
  const r = await fetch("/api/" + path, {
    method,
    credentials: "include",
    ...(body !== undefined
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const data = await r.json();
  if (!r.ok)
    throw new Error(data.error || data.message || "Something went wrong");
  return data;
}
export default function Page() {
  const [state, setState] = useState(empty),
    [ready, setReady] = useState(false);
  const workspaceGeneration = useRef(0);
  const [account, setAccount] = useState(undefined);
  const [socketStatus, setSocketStatus] = useState("connecting");
  const socketRef = useRef(null);
  const [section, setSection] = useState("discover"),
    [tab, setTab] = useState("projects"),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All categories");
  const [filterOpen, setFilterOpen] = useState(false),
    [sort, setSort] = useState("Newest"),
    [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [toast, setToast] = useState("");
  const [conversationId, setConversationId] = useState(""),
    [message, setMessage] = useState(""),
    [applyRole, setApplyRole] = useState(""),
    [applyText, setApplyText] = useState("");
  const [appTab, setAppTab] = useState("Incoming");
  const [searchFilter, setSearchFilter] = useState(null);
  const searchItems = useMemo(
    () => [
      ...state.projects.map((p) => ({
        id: "project-" + p.id,
        title: p.title,
        category: "projects",
        subtitle: p.category,
      })),
      ...state.people.map((p) => ({
        id: "person-" + p.id,
        title: p.name,
        category: "people",
        subtitle: p.role,
      })),
    ],
    [state.projects, state.people],
  );
  const router = useRouter();
  const refresh = useCallback(async () => {
    const generation = workspaceGeneration.current;
    const data = await request("workspace");
    if (generation === workspaceGeneration.current) {
      setState(data);
      setReady(true);
    }
    return data;
  }, []);
  useEffect(() => {
    let active = true;
    let socket;
    let syncTimer;

    async function initializeWorkspace() {
      try {
        const response = await fetch("/api/auth/me", {
          credentials: "include",
          cache: "no-store",
        });

        if (response.status === 401 || response.status === 403) {
          router.replace("/account");
          return;
        }

        if (!response.ok) {
          throw new Error("Could not verify your account.");
        }

        const session = await response.json();

        if (!active) return;

        setAccount(session.user ?? null);

        await refresh();

        if (!active) return;

        socket = io(
          process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000",
          process.env.NEXT_PUBLIC_SOCKET_WEBSOCKET_ONLY === "true"
            ? { transports: ["websocket"] }
            : {},
        );
        socketRef.current = socket;
        socket.on("connect", () => {
          setSocketStatus("connected");
          refresh().catch(() => {});
        });
        socket.on("disconnect", () => setSocketStatus("disconnected"));
        socket.on("connect_error", () => setSocketStatus("disconnected"));

        // Vercel may place clients and mutations on different function instances.
        if (process.env.NEXT_PUBLIC_SOCKET_WEBSOCKET_ONLY === "true") {
          syncTimer = setInterval(() => refresh().catch(() => {}), 15000);
        }
        socket.on("workspace:changed", () => {
          refresh().catch(() => {});
        });
      } catch (error) {
        console.error("Workspace initialization failed:", error);

        if (active) {
          setSocketStatus("disconnected");
          setAccount((previous) => (previous === undefined ? null : previous));
          setError("Could not connect to or verify the Synora API.");
        }
      }
    }

    initializeWorkspace();

    return () => {
      active = false;
      clearInterval(syncTimer);
      socket?.disconnect();
      socketRef.current = null;
    };
  }, [refresh, router]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const workspacePerson = state.currentPerson;
  const uid = state.currentPersonId;
  const person = (id) => state.people.find((p) => p.id === id);
  const project = (id) => state.projects.find((p) => p.id === id);
  const incoming = state.applications.filter(
    (a) => project(a.projectId)?.ownerId === uid,
  );
  const outgoing = state.applications.filter((a) => a.userId === uid);
  const unread = state.notifications.filter((n) => n.userId === uid && !n.read);
  const myConversations = state.conversations.filter((c) =>
    c.projectId
      ? state.memberships.some(
          (m) => m.projectId === c.projectId && m.userId === uid,
        )
      : c.userIds.includes(uid),
  );
  const currentConversation = myConversations.find(
    (c) => c.id === conversationId,
  );
  const conversationName = (c) =>
    c.projectId
      ? c.title
      : person(c.userIds.find((id) => id !== uid))?.name || "Conversation";
  const messagesByConversation = useMemo(() => {
    const groups = new Map();
    const seen = new Set();
    for (const message of state.messages) {
      if (!message.id || seen.has(message.id)) continue;
      seen.add(message.id);
      const messages = groups.get(message.conversationId) || [];
      messages.push(message);
      groups.set(message.conversationId, messages);
    }
    for (const messages of groups.values()) {
      messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    }
    return groups;
  }, [state.messages]);
  const conversationMessages = messagesByConversation.get(conversationId) || [];
  const latestMessage = (id) => messagesByConversation.get(id)?.at(-1);
  function retryChatConnection() {
    if (!socketRef.current) {
      window.location.reload();
      return;
    }
    setSocketStatus("connecting");
    socketRef.current?.connect();
    refresh().catch((err) =>
      setError(err.message || "Could not refresh messages."),
    );
  }
  function close() {
    setModal(null);
    setError("");
  }
  function navigate(s) {
    setSection(s);
    setQuery("");
    setFilter("All categories");
    setFilterOpen(false);
    close();
    setError("");
  }
  async function act(path, method, body, success) {
    setBusy(true);
    setError("");
    try {
      const result = await request(path, method, body);
      await refresh();
      if (success) await success(result);
      return result;
    } catch (e) {
      setError(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  }
  const handleLogout = async () => {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Logout failed.");
      }

      workspaceGeneration.current += 1;
      socketRef.current?.disconnect();
      setState(empty);
      setAccount(null);
      setReady(false);
      setConversationId("");
      setMessage("");
      close();

      router.replace("/account");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
      setError(error.message || "Could not log out.");
    }
  };
  async function saveAccountProfile(updates) {
    const response = await fetch("/api/users/me", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok) {
      const details = Array.isArray(data.errors)
        ? data.errors
            .map((issue) => issue.message)
            .filter(Boolean)
            .join(" ")
        : "";
      throw new Error(
        details || data.message || data.error || "Could not save your profile.",
      );
    }
    if (!data.user) throw new Error("The updated profile was not returned.");
    setAccount(data.user);
    done("Profile updated");
  }
  function done(text) {
    close();
    setToast(text);
  }
  function openProject(p) {
    setError("");
    setModal({ type: "project", id: p.id });
  }
  function openPerson(p) {
    setError("");
    setModal({ type: "person", id: p.id });
  }
  async function startChat(otherId, projectId) {
    await act("conversations", "POST", { otherId, projectId }, (c) => {
      setConversationId(c.id);
      navigate("messages");
    });
  }
  function openApply(p) {
    const available = p.positions.filter(
      (r) =>
        state.memberships.filter((m) => m.positionId === r.id).length <
        r.capacity,
    );
    setApplyRole(available[0]?.id || "");
    setApplyText("");
    setError("");
    setModal({ type: "apply", id: p.id });
  }
  const categories = [
    "All categories",
    ...new Set(state.projects.map((p) => p.category)),
  ];
  const q = query.trim().toLowerCase();
  const projects = state.projects
    .filter(
      (p) =>
        p.status === "open" &&
        (!q ||
          [
            p.title,
            p.description,
            p.category,
            p.type,
            ...p.skills,
            ...p.positions.map((r) => r.role),
          ]
            .join(" ")
            .toLowerCase()
            .includes(q)) &&
        (filter === "All categories" || p.category === filter),
    )
    .sort((a, b) =>
      sort === "Newest"
        ? b.createdAt.localeCompare(a.createdAt)
        : a.title.localeCompare(b.title),
    );
  const people = state.people.filter(
    (p) =>
      p.id !== uid &&
      (!q ||
        [p.name, p.role, p.location, ...p.skills, ...p.roles]
          .join(" ")
          .toLowerCase()
          .includes(q)) &&
      (filter === "All roles" ||
        filter === "All categories" ||
        p.roles.includes(filter)),
  );
  const roles = ["All roles", ...new Set(state.people.flatMap((p) => p.roles))];
  const selectedProject = state.projects.find((p) => p.id === modal?.id);
  const selectedPerson = state.people.find((p) => p.id === modal?.id);
  const workspaceProjects = state.projects.filter(
    (p) =>
      p.ownerId === uid ||
      state.memberships.some((m) => m.projectId === p.id && m.userId === uid),
  );
  const pending = outgoing.some(
    (a) => a.projectId === selectedProject?.id && a.status === "pending",
  );
  const joined = state.memberships.some(
    (m) => m.projectId === selectedProject?.id && m.userId === uid,
  );
  const formError = error && (
    <div className="error" role="alert">
      {error}
    </div>
  );
  return (
    <div className="app-shell min-h-screen">
      <aside className="sidebar">
        <button className="brand" onClick={() => navigate("discover")}>
          <span className="brand-mark">
            <BrandMark />
          </span>
          <span>SYNORA</span>
        </button>
        <div className="nav-label">Workspace</div>
        <nav className="nav">
          {navigation.map(([id, label, Icon]) => (
            <button
              key={id}
              className={section === id ? "active" : ""}
              onClick={() => navigate(id)}
            >
              <Icon size={20} strokeWidth={1.8} />
              <span>{label}</span>
              {id === "applications" &&
                incoming.filter((a) => a.status === "pending").length > 0 && (
                  <b className="nav-count">
                    {incoming.filter((a) => a.status === "pending").length}
                  </b>
                )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <SynoraButton
            variant="sidebar"
            onClick={() => {
              setError("");
              setModal({ type: "create" });
            }}
          >
            <Plus size={19} />
            Create project
          </SynoraButton>
          <button
            className="profile-switch"
            onClick={() => {
              setError("");
              setModal({ type: "accountProfile" });
            }}
          >
            <AccountAvatar account={account} size={42} />
            <span>
              <strong>
                {account?.name ||
                  (account === undefined
                    ? "Loading account…"
                    : "Account profile")}
              </strong>
              <small>{account?.email || "Personal profile"}</small>
            </span>
            <ChevronDown size={16} />
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="top-actions">
            <SpotlightSearch
              className="workspace-search"
              placeholder="Search projects or people"
              value={query}
              items={searchItems}
              activeFilter={searchFilter}
              onChange={(value) => {
                setQuery(value);
                setSection("discover");
                setTab(searchFilter === "people" ? "people" : "projects");
                setFilter("All categories");
              }}
              onFilterChange={(next) => {
                setSearchFilter(next);
                setSection("discover");
                setTab(next === "people" ? "people" : "projects");
                setFilter("All categories");
              }}
              onSubmit={(value, category) => {
                const match = searchItems.find(
                  (item) =>
                    item.title === value &&
                    (!category || item.category === category),
                );
                if (match?.category === "projects")
                  openProject(
                    state.projects.find((p) => "project-" + p.id === match.id),
                  );
                else if (match?.category === "people")
                  openPerson(
                    state.people.find((p) => "person-" + p.id === match.id),
                  );
                else {
                  setQuery(value);
                  setSection("discover");
                  setTab(category === "people" ? "people" : "projects");
                }
              }}
            />
            <ThemeControl />
            <Link className="account-nav-link" href="/account">
              Account
            </Link>
            <button
              type="button"
              className="account-nav-link"
              onClick={handleLogout}
            >
              Logout
            </button>
            <button
              className="bell-button"
              aria-label="Notifications"
              onClick={() => {
                setModal({ type: "notifications" });
                setError("");
              }}
            >
              <Bell size={20} />
              {unread.length > 0 && <i />}
            </button>
          </div>
        </header>
        <div className="mobile-nav">
          {navigation.map(([id, label, Icon]) => (
            <button
              key={id}
              className={section === id ? "active" : ""}
              onClick={() => navigate(id)}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </div>
        <div className="content">
          {error && !modal && formError}
          {section === "discover" && (
            <>
              <div className="intro">
                <h1>Discover</h1>
                <p>Explore projects and find people to build with.</p>
              </div>
              <div className="tabs" role="tablist">
                <button
                  role="tab"
                  aria-selected={tab === "projects"}
                  className={tab === "projects" ? "selected" : ""}
                  onClick={() => {
                    setTab("projects");
                    setFilter("All categories");
                  }}
                >
                  Projects
                </button>
                <button
                  role="tab"
                  aria-selected={tab === "people"}
                  className={tab === "people" ? "selected" : ""}
                  onClick={() => {
                    setTab("people");
                    setFilter("All roles");
                  }}
                >
                  Teammates
                </button>
              </div>
              <div className="section-heading">
                <div>
                  <h2>{tab === "projects" ? "Open projects" : "Teammates"}</h2>
                  <p>
                    {tab === "projects"
                      ? "Find an open position that fits your skills."
                      : "Find people with the skills your team needs."}
                  </p>
                </div>
                <div className="filter-wrap">
                  <SynoraButton
                    variant="secondary"
                    className="filter-button"
                    onClick={() => setFilterOpen(!filterOpen)}
                  >
                    <SlidersHorizontal size={17} /> Filters{" "}
                    <ChevronDown size={15} />
                  </SynoraButton>
                  {filterOpen && (
                    <div className="dropdown">
                      <label>
                        {tab === "projects" ? "Category" : "Role"}
                        <select
                          value={
                            filter === "All categories" && tab === "people"
                              ? "All roles"
                              : filter
                          }
                          onChange={(e) => {
                            setFilter(e.target.value);
                            setFilterOpen(false);
                          }}
                        >
                          {(tab === "projects" ? categories : roles).map(
                            (c) => (
                              <option key={c}>{c}</option>
                            ),
                          )}
                        </select>
                      </label>
                      {tab === "projects" && (
                        <label>
                          Sort by
                          <select
                            value={sort}
                            onChange={(e) => setSort(e.target.value)}
                          >
                            <option>Newest</option>
                            <option>Title</option>
                          </select>
                        </label>
                      )}
                      <button
                        className="text-button"
                        onClick={() => {
                          setFilter(
                            tab === "projects" ? "All categories" : "All roles",
                          );
                          setSort("Newest");
                          setFilterOpen(false);
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {!ready ? (
                <div className="empty">Loading workspace…</div>
              ) : tab === "projects" ? (
                projects.length ? (
                  <div className="card-grid">
                    {projects.map((p) => (
                      <ProjectCard
                        key={p.id}
                        project={p}
                        state={state}
                        onOpen={openProject}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="empty">No projects match your search.</div>
                )
              ) : people.length ? (
                <div className="card-grid">
                  {people.map((p) => (
                    <PersonCard
                      key={p.id}
                      person={p}
                      onOpen={openPerson}
                      onMessage={(p) => startChat(p.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty">No teammates match your search.</div>
              )}
            </>
          )}
          {section === "workspace" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>My workspace</h1>
                  <p>Manage your projects, positions and teams.</p>
                </div>
                <button
                  className="primary"
                  onClick={() => setModal({ type: "create" })}
                >
                  <Plus size={18} />
                  Create project
                </button>
              </div>
              <button
                className="text-button"
                onClick={() => {
                  setError("");
                  setModal({ type: "profile" });
                }}
                disabled={!workspacePerson}
              >
                Edit workspace profile
              </button>
              <div className="section-heading">
                <div>
                  <h2>Your projects</h2>
                  <p>Projects you own or have joined.</p>
                </div>
              </div>
              {workspaceProjects.length ? (
                <div className="card-grid">
                  {workspaceProjects.map((p) => (
                    <ProjectCard
                      key={p.id}
                      project={p}
                      state={state}
                      onOpen={openProject}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty">
                  You haven’t joined or created a project yet.
                </div>
              )}
            </>
          )}
          {section === "applications" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>Applications</h1>
                  <p>Review join requests and track your applications.</p>
                </div>
              </div>
              <div className="tabs">
                {["Incoming", "Sent"].map((t) => (
                  <button
                    key={t}
                    className={appTab === t ? "selected" : ""}
                    onClick={() => setAppTab(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="list-stack">
                {(appTab === "Incoming" ? incoming : outgoing).map((a) => {
                  const p = project(a.projectId),
                    applicant = person(a.userId),
                    role = p?.positions.find(
                      (r) => r.id === a.positionId,
                    )?.role;
                  return (
                    <article className="list-card" key={a.id}>
                      <div className="list-title">
                        <Avatar person={applicant} />
                        <div>
                          <strong>
                            {appTab === "Incoming" ? applicant?.name : p?.title}
                          </strong>
                          <p>
                            {p?.title} · {role || "Position updated"} ·{" "}
                            {date(a.createdAt)}
                          </p>
                        </div>
                        <span className="status">{a.status}</span>
                      </div>
                      {a.message && <p>{a.message}</p>}
                      {appTab === "Incoming" && a.status === "pending" && (
                        <div className="form-actions">
                          <button
                            className="secondary"
                            disabled={busy}
                            onClick={() =>
                              act(
                                "applications/" + a.id,
                                "PATCH",
                                { status: "rejected" },
                                () => setToast("Application rejected"),
                              )
                            }
                          >
                            Reject
                          </button>
                          <button
                            className="primary"
                            disabled={busy}
                            onClick={() =>
                              act(
                                "applications/" + a.id,
                                "PATCH",
                                { status: "accepted" },
                                () => setToast("Member added to team"),
                              )
                            }
                          >
                            Accept
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
                {!(appTab === "Incoming" ? incoming : outgoing).length && (
                  <div className="empty">
                    No {appTab.toLowerCase()} applications yet.
                  </div>
                )}
              </div>
            </>
          )}
          {section === "messages" && (
            <>
              <div className="page-heading">
                <div>
                  <h1>Messages</h1>
                  <p>Talk to collaborators and your project teams.</p>
                </div>
              </div>
              {socketStatus !== "connected" && (
                <div className="chat-connection" role="status">
                  {socketStatus === "connecting"
                    ? "Connecting to live updates…"
                    : "Live updates are disconnected."}
                  {socketStatus === "disconnected" && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={retryChatConnection}
                    >
                      Retry connection
                    </button>
                  )}
                </div>
              )}
              <div className="chat-layout">
                <div className="chat-list">
                  <h3>Conversations</h3>
                  {myConversations.map((c) => (
                    <button
                      key={c.id}
                      className={c.id === conversationId ? "chosen" : ""}
                      onClick={() => setConversationId(c.id)}
                    >
                      {c.projectId ? (
                        <Users size={20} />
                      ) : (
                        <Avatar
                          person={person(c.userIds.find((id) => id !== uid))}
                          size={32}
                        />
                      )}
                      <span className="chat-summary">
                        <strong>{conversationName(c)}</strong>
                        <small>
                          {latestMessage(c.id)?.body || "No messages yet"}
                        </small>
                      </span>
                    </button>
                  ))}
                  {!ready && <p role="status">Loading conversations…</p>}
                  {ready && !myConversations.length && (
                    <p>Start a conversation from a teammate profile.</p>
                  )}
                </div>
                <div className="chat-panel">
                  {currentConversation ? (
                    <>
                      <h3>{conversationName(currentConversation)}</h3>
                      <div className="chat-messages">
                        {!conversationMessages.length && (
                          <p>No messages yet. Start the conversation below.</p>
                        )}
                        {conversationMessages.map((m) => (
                          <div
                            key={m.id}
                            className={
                              m.userId === uid ? "bubble mine" : "bubble"
                            }
                          >
                            <small>{person(m.userId)?.name}</small>
                            {m.body}
                          </div>
                        ))}
                      </div>
                      <form
                        className="chat-compose"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (message.trim())
                            act(
                              "messages",
                              "POST",
                              { conversationId, body: message },
                              () => setMessage(""),
                            );
                        }}
                      >
                        <input
                          placeholder="Write a message…"
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                        />
                        <button
                          className="primary"
                          disabled={busy || !message.trim()}
                          aria-label="Send"
                        >
                          <Send size={18} />
                        </button>
                      </form>
                    </>
                  ) : (
                    <div className="empty">
                      Select a conversation to read messages.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </main>
      {toast && (
        <div className="toast">
          <Check size={17} />
          {toast}
        </div>
      )}
      {modal && (
        <Modal
          title={
            {
              project: selectedProject?.title || "Project",
              person: selectedPerson?.name || "Profile",
              apply: "Apply to project",
              create: "Create a project",
              edit: "Edit project",
              profile: "Edit profile",
              newProfile: "Create a profile",
              switch: "Workspace collaboration profiles",
              accountProfile: "My account profile",
              accountEdit: "Edit account profile",
              notifications: "Notifications",
            }[modal.type]
          }
          onClose={close}
          wide={["project", "create", "edit"].includes(modal.type)}
        >
          {formError}
          {modal.type === "project" && selectedProject && (
            <>
              <div className="detail-meta">
                <span className="status">{selectedProject.status}</span>
                <span>{selectedProject.type}</span>
                <span>{selectedProject.category}</span>
              </div>
              <p className="detail-description">
                {selectedProject.description}
              </p>
              <div className="owner detail-owner">
                <Avatar person={person(selectedProject.ownerId)} size={34} />
                <span>Created by {person(selectedProject.ownerId)?.name}</span>
              </div>
              <h3>Required skills</h3>
              <div className="tags">
                {selectedProject.skills.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
              <h3>Positions</h3>
              <div className="detail-list">
                {selectedProject.positions.map((r) => (
                  <div key={r.id}>
                    <strong>{r.role}</strong>
                    <span>
                      {Math.max(
                        0,
                        r.capacity -
                          state.memberships.filter((m) => m.positionId === r.id)
                            .length,
                      )}{" "}
                      of {r.capacity} open
                    </span>
                  </div>
                ))}
              </div>
              <h3>Team members</h3>
              <div className="detail-list">
                {state.memberships
                  .filter((m) => m.projectId === selectedProject.id)
                  .map((m) => (
                    <div key={m.id}>
                      <span className="owner">
                        <Avatar person={person(m.userId)} size={28} />
                        {person(m.userId)?.name}
                      </span>
                      <span>{m.role}</span>
                      {selectedProject.ownerId === uid && m.userId !== uid && (
                        <button
                          className="text-button"
                          onClick={() =>
                            act(
                              "memberships/" + m.id,
                              "DELETE",
                              undefined,
                              () => setToast("Member removed"),
                            )
                          }
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
              </div>
              <div className="form-actions wrap">
                {joined && (
                  <button
                    className="secondary"
                    onClick={() => startChat(null, selectedProject.id)}
                  >
                    <MessageCircle size={16} />
                    Team chat
                  </button>
                )}
                {selectedProject.ownerId === uid ? (
                  <>
                    <button
                      className="secondary"
                      onClick={() =>
                        setModal({ type: "edit", id: selectedProject.id })
                      }
                    >
                      Edit requirements
                    </button>
                    <select
                      aria-label="Project status"
                      value={selectedProject.status}
                      onChange={(e) =>
                        act(
                          "projects/" + selectedProject.id,
                          "PUT",
                          { status: e.target.value },
                          () => setToast("Status updated"),
                        )
                      }
                    >
                      <option value="open">Open</option>
                      <option value="filled">Filled</option>
                      <option value="completed">Completed</option>
                    </select>
                  </>
                ) : !joined &&
                  !pending &&
                  selectedProject.status === "open" &&
                  slots(selectedProject, state) > 0 ? (
                  <button
                    className="primary"
                    onClick={() => openApply(selectedProject)}
                  >
                    Apply to join <ArrowRight size={16} />
                  </button>
                ) : (
                  <span className="status">
                    {joined
                      ? "Team member"
                      : pending
                        ? "Application pending"
                        : "Closed"}
                  </span>
                )}
              </div>
            </>
          )}
          {modal.type === "apply" && selectedProject && (
            <form
              className="form"
              onSubmit={(e) => {
                e.preventDefault();
                act(
                  "applications",
                  "POST",
                  {
                    projectId: selectedProject.id,
                    positionId: applyRole,
                    message: applyText,
                  },
                  () => done("Application sent"),
                );
              }}
            >
              <p>
                Join {selectedProject.title}. Choose a position and introduce
                yourself.
              </p>
              <label>
                Position
                <select
                  required
                  value={applyRole}
                  onChange={(e) => setApplyRole(e.target.value)}
                >
                  {selectedProject.positions
                    .filter(
                      (r) =>
                        state.memberships.filter((m) => m.positionId === r.id)
                          .length < r.capacity,
                    )
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.role}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Introduction
                <textarea
                  rows={4}
                  value={applyText}
                  onChange={(e) => setApplyText(e.target.value)}
                  placeholder="Tell the owner why you’re interested…"
                />
              </label>
              <div className="form-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => openProject(selectedProject)}
                >
                  Back
                </button>
                <button className="primary" disabled={busy || !applyRole}>
                  Send application
                </button>
              </div>
            </form>
          )}
          {(modal.type === "create" || modal.type === "edit") && (
            <ProjectForm
              initial={modal.type === "edit" ? selectedProject : null}
              busy={busy}
              onCancel={close}
              onSubmit={(details) =>
                modal.type === "create"
                  ? act("projects", "POST", details, () => {
                      done("Project published");
                      navigate("workspace");
                    })
                  : act(
                      "projects/" + selectedProject.id,
                      "PUT",
                      { details },
                      () => done("Project updated"),
                    )
              }
            />
          )}
          {modal.type === "person" && selectedPerson && (
            <>
              <div className="profile-detail">
                <Avatar person={selectedPerson} size={68} />
                <div>
                  <strong>{selectedPerson.role}</strong>
                  <p>{selectedPerson.location}</p>
                </div>
              </div>
              <p>{selectedPerson.bio}</p>
              <h3>Skills</h3>
              <div className="tags">
                {selectedPerson.skills.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
              <h3>Preferred roles</h3>
              <div className="tags">
                {selectedPerson.roles.map((s) => (
                  <span key={s}>{s}</span>
                ))}
              </div>
              {[
                ...(selectedPerson.portfolio || []).map((l) => ({
                  label: l.title,
                  url: l.url,
                })),
                ...(selectedPerson.links || []),
              ].map((l, i) => (
                <p key={i}>
                  <a href={l.url} target="_blank" rel="noreferrer">
                    {l.label} ↗
                  </a>
                </p>
              ))}
              <div className="form-actions">
                <button
                  className="primary"
                  onClick={() => startChat(selectedPerson.id)}
                >
                  <MessageCircle size={16} />
                  Message
                </button>
              </div>
            </>
          )}
          {modal.type === "accountProfile" && (
            <AccountProfile
              account={account}
              onEdit={() => setModal({ type: "accountEdit" })}
            />
          )}
          {modal.type === "accountEdit" && account && (
            <AccountProfileForm
              account={account}
              onSave={saveAccountProfile}
              onCancel={() => setModal({ type: "accountProfile" })}
            />
          )}
          {modal.type === "profile" && workspacePerson && (
            <ProfileForm
              initial={workspacePerson}
              busy={busy}
              onCancel={close}
              onSubmit={(data) =>
                act("people/" + uid, "PUT", data, () => done("Profile saved"))
              }
            />
          )}
          {modal.type === "notifications" && (
            <>
              <div className="detail-list">
                {state.notifications
                  .filter((n) => n.userId === uid)
                  .map((n) => (
                    <div key={n.id}>
                      <span>{n.text}</span>
                      <small>{date(n.createdAt)}</small>
                    </div>
                  ))}
              </div>
              {!state.notifications.some((n) => n.userId === uid) && (
                <div className="empty">You’re all caught up.</div>
              )}
              {unread.length > 0 && (
                <div className="form-actions">
                  <button
                    className="secondary"
                    onClick={() =>
                      act("notifications/read", "PATCH", undefined, () =>
                        setToast("Notifications marked read"),
                      )
                    }
                  >
                    Mark all read
                  </button>
                </div>
              )}
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
