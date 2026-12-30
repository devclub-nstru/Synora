"use client";
/* eslint-disable @next/next/no-img-element -- Account images may be hosted on external domains. */
import { useId, useState } from "react";
import { ArrowUpRight, MapPin, X } from "lucide-react";

export function BrandMark() {
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M5 22 17 5h8l-6 9h-4L8 25H5z" fill="currentColor" />
      <path d="m31 14-12 17h-8l6-9h4l7-11h3z" fill="currentColor" />
      <path d="m12 19 5-7h7l-5 7z" fill="currentColor" opacity=".55" />
    </svg>
  );
}
export function Avatar({ person, size = 40 }) {
  const initials = (person?.name || "Synora")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.34)),
      }}
      aria-label={person?.name || "Profile"}
    >
      {initials}
    </span>
  );
}
export function AccountAvatar({ account, size = 40 }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const imageUrl = account?.imageUrl;
  const initials =
    (account?.name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?";
  return (
    <span
      className="avatar account-avatar"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.34)),
      }}
    >
      {imageUrl && failedUrl !== imageUrl ? (
        <img src={imageUrl} alt="" onError={() => setFailedUrl(imageUrl)} />
      ) : (
        initials
      )}
    </span>
  );
}

export function AccountProfile({ account, onEdit }) {
  if (account === undefined)
    return <p role="status">Loading account profile…</p>;
  if (!account) return <p role="status">Account profile is unavailable.</p>;
  return (
    <div className="account-profile">
      <div className="profile-detail">
        <AccountAvatar account={account} size={68} />
        <div>
          <strong>{account.name || "Name not provided"}</strong>
          <p>{account.email || "Email not provided"}</p>
        </div>
      </div>
      <div className="detail-list">
        <div>
          <strong>Email verification</strong>
          <span>
            {account.isVerified === true
              ? "Verified"
              : account.isVerified === false
                ? "Not verified"
                : "Unavailable"}
          </span>
        </div>
      </div>
      <div>
        <h3>Bio</h3>
        <p>{account.bio || "No bio provided."}</p>
      </div>
      <div>
        <h3>Skills</h3>
        {account.skills?.length ? (
          <div className="tags">
            {account.skills.map((skill) => (
              <span key={skill}>{skill}</span>
            ))}
          </div>
        ) : (
          <p>No skills added yet.</p>
        )}
      </div>
      <div className="form-actions">
        <button type="button" className="secondary" onClick={onEdit}>
          Edit profile
        </button>
      </div>
    </div>
  );
}

export function AccountProfileForm({ account, onSave, onCancel }) {
  const [name, setName] = useState(account.name || "");
  const [bio, setBio] = useState(account.bio || "");
  const [imageUrl, setImageUrl] = useState(account.imageUrl || "");
  const [skills, setSkills] = useState(account.skills || []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const cleanName = name.trim();
    const cleanImage = imageUrl.trim();
    if (cleanName.length < 2 || cleanName.length > 150) {
      setError("Name must be between 2 and 150 characters.");
      return;
    }
    if (bio.length > 1000) {
      setError("Bio must be at most 1000 characters.");
      return;
    }
    if (account.imageUrl && !cleanImage) {
      setError(
        "The current API cannot remove a profile image. Keep its URL or enter a replacement.",
      );
      return;
    }
    if (cleanImage) {
      try {
        new URL(cleanImage);
      } catch {
        setError("Enter a valid image URL.");
        return;
      }
    }
    const updates = {};
    if (cleanName !== account.name) updates.name = cleanName;
    if (bio !== (account.bio || "")) updates.bio = bio;
    if (JSON.stringify(skills) !== JSON.stringify(account.skills || [])) {
      updates.skills = skills;
    }
    if (cleanImage && cleanImage !== (account.imageUrl || ""))
      updates.imageUrl = cleanImage;
    if (!Object.keys(updates).length) {
      onCancel();
      return;
    }
    setBusy(true);
    try {
      await onSave(updates);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save your profile.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit} aria-busy={busy}>
      <label>
        Name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={150}
          required
        />
      </label>
      <label>
        Bio
        <textarea
          rows={4}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={1000}
        />
      </label>
      <label>
        Profile image URL
        <input
          type="url"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="https://..."
        />
      </label>
      <MultiField
        label="Skills"
        value={skills}
        onChange={setSkills}
        options={skillCatalog}
        searchable
      />
      <p className="account-note">
        Your email and verification status are shown on your profile and cannot
        be edited here.
      </p>
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      <div className="form-actions">
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </button>
        <button className="primary" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
export function Modal({ title, subtitle, onClose, children, wide = false }) {
  return (
    <div className="overlay" onMouseDown={onClose}>
      <section
        className={`modal ${wide ? "wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}
export function slots(project, state) {
  return project.positions.reduce(
    (n, p) =>
      n +
      Math.max(
        0,
        p.capacity -
          state.memberships.filter((m) => m.positionId === p.id).length,
      ),
    0,
  );
}
export function ProjectCard({ project, state, onOpen }) {
  const owner = state.people.find((p) => p.id === project.ownerId);
  const count = slots(project, state);
  return (
    <article className="project-card">
      <div className="card-body">
        <div className="card-kicker">
          {project.type}
          <span>·</span>
          {project.category}
        </div>
        <button className="card-title" onClick={() => onOpen(project)}>
          {project.title}
          <ArrowUpRight size={17} />
        </button>
        <p className="card-description">{project.description}</p>
        <div className="tags">
          {project.skills.slice(0, 3).map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <div className="card-footer">
          <div className="owner">
            <Avatar person={owner} size={27} />
            <span>{owner?.name}</span>
          </div>
          <span className="open-count">
            <i />
            {project.status === "open" ? `${count} open` : project.status}
          </span>
        </div>
      </div>
    </article>
  );
}
export function PersonCard({ person, onOpen, onMessage }) {
  return (
    <article className="person-card">
      <Avatar person={person} size={58} />
      <button className="person-name" onClick={() => onOpen(person)}>
        {person.name}
      </button>
      <div className="person-role">{person.role}</div>
      <p>{person.bio}</p>
      <div className="person-location">
        <MapPin size={15} />
        {person.location || "Location not set"}
      </div>
      <div className="tags">
        {person.skills.map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
      <button className="secondary full" onClick={() => onMessage(person)}>
        Message
      </button>
    </article>
  );
}
export function ProjectForm({ initial, onSubmit, onCancel, busy }) {
  const [title, setTitle] = useState(initial?.title || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [category, setCategory] = useState(initial?.category || "Web App");
  const [type, setType] = useState(initial?.type || "Hackathon");
  const [skills, setSkills] = useState(initial?.skills || []);
  const [positions, setPositions] = useState(
    initial?.positions.map((p) => ({
      id: p.id,
      role: p.role,
      capacity: p.capacity,
    })) || [{ role: "Frontend Developer", capacity: 1 }],
  );
  const update = (i, key, value) =>
    setPositions((ps) =>
      ps.map((p, j) => (i === j ? { ...p, [key]: value } : p)),
    );
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ title, description, category, type, skills, positions });
      }}
    >
      <label>
        Project name
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Campus Connect"
        />
      </label>
      <label>
        Description
        <textarea
          required
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What are you building?"
        />
      </label>
      <div className="form-row">
        <label>
          Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {[
              "Web App",
              "Mobile App",
              "Design",
              "Data & AI",
              "Education",
              "Other",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Project type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {[
              "Hackathon",
              "Startup",
              "Side Project",
              "College Project",
              "Competition",
              "Research",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      <MultiField
        label="Skills"
        value={skills}
        onChange={setSkills}
        options={skillCatalog}
        searchable
      />
      <Catalog />
      <div className="field-heading">Open positions</div>
      {positions.map((p, i) => (
        <div className="position-row" key={i}>
          <input
            required
            list="synora-roles"
            aria-label="Role"
            placeholder="Role"
            value={p.role}
            onChange={(e) => update(i, "role", e.target.value)}
          />
          <input
            type="number"
            min="1"
            max="50"
            required
            aria-label="Seats"
            value={p.capacity}
            onChange={(e) => update(i, "capacity", Number(e.target.value))}
          />
          {positions.length > 1 && (
            <button
              type="button"
              className="icon-button"
              onClick={() => setPositions((ps) => ps.filter((_, j) => i !== j))}
            >
              <X size={16} />
            </button>
          )}
        </div>
      ))}
      <button
        type="button"
        className="text-button"
        onClick={() => setPositions((ps) => [...ps, { role: "", capacity: 1 }])}
      >
        + Add position
      </button>
      <div className="form-actions">
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
        <button className="primary" disabled={busy}>
          {initial ? "Save changes" : "Publish project"}
        </button>
      </div>
    </form>
  );
}
export const split = (s) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const skillCatalog = [
  "React",
  "JavaScript",
  "TypeScript",
  "Tailwind CSS",
  "Node.js",
  "Next.js",
  "Express",
  "PostgreSQL",
  "Python",
  "Machine Learning",
  "Data Science",
  "Figma",
  "UX Research",
  "Prototyping",
  "Design Systems",
  "UI/UX Design",
  "Illustration",
  "Flutter",
  "Java",
  "Content Writing",
  "Marketing",
];
const roleCatalog = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "UI/UX Designer",
  "Product Designer",
  "ML Engineer",
  "Data Scientist",
  "Mobile Developer",
  "Content Writer",
  "Marketer",
];
function Catalog() {
  return (
    <>
      <datalist id="synora-skills">
        {skillCatalog.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      <datalist id="synora-roles">
        {roleCatalog.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </>
  );
}
function MultiField({ label, value, onChange, options, searchable = false }) {
  const [custom, setCustom] = useState("");
  const suggestionsId = useId();
  function add(raw) {
    const entries = split(raw);
    const next = [...value];
    for (const entry of entries) {
      const canonical =
        options.find((x) => x.toLowerCase() === entry.toLowerCase()) || entry;
      if (!next.some((x) => x.toLowerCase() === canonical.toLowerCase()))
        next.push(canonical);
    }
    onChange(next);
    setCustom("");
  }
  return (
    <div className="multi-field">
      <div className="field-heading">{label}</div>
      <div className="tags">
        {value.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(value.filter((x) => x !== v))}
          >
            {v} <X size={12} />
          </button>
        ))}
      </div>
      {!searchable && (
        <select
          aria-label={`Add ${label.toLowerCase()}`}
          value=""
          onChange={(e) => add(e.target.value)}
        >
          <option value="">Select from catalog…</option>
          {options
            .filter((x) => !value.includes(x))
            .map((x) => (
              <option key={x}>{x}</option>
            ))}
        </select>
      )}
      <div className="position-row">
        <input
          aria-label={
            searchable
              ? `Search or add ${label.toLowerCase()}`
              : `Custom ${label.toLowerCase()}`
          }
          placeholder={
            searchable ? "Search or add a skill" : "Add custom, comma separated"
          }
          list={searchable ? suggestionsId : undefined}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(custom);
            }
          }}
        />
        {searchable && (
          <datalist id={suggestionsId}>
            {options
              .filter(
                (option) =>
                  !value.some(
                    (item) => item.toLowerCase() === option.toLowerCase(),
                  ),
              )
              .map((option) => (
                <option key={option} value={option} />
              ))}
          </datalist>
        )}
        <button
          type="button"
          className="secondary"
          disabled={!custom.trim()}
          onClick={() => add(custom)}
        >
          Add
        </button>
      </div>
    </div>
  );
}
export function ProfileForm({ initial, onSubmit, onCancel, busy }) {
  const [name, setName] = useState(initial?.name || ""),
    [role, setRole] = useState(initial?.role || ""),
    [location, setLocation] = useState(initial?.location || "");
  const [bio, setBio] = useState(initial?.bio || ""),
    [skills, setSkills] = useState(initial?.skills || []);
  const [roles, setRoles] = useState(initial?.roles || []),
    [links, setLinks] = useState(
      initial?.links?.map((l) => `${l.label} | ${l.url}`).join("\n") || "",
    );
  const [portfolio, setPortfolio] = useState(
    initial?.portfolio?.map((l) => `${l.title} | ${l.url}`).join("\n") || "",
  );
  const parse = (s) =>
    s
      .split("\n")
      .filter(Boolean)
      .map((l) => l.split("|").map((v) => v.trim()));
  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({
          name,
          role,
          location,
          bio,
          skills,
          roles: roles.length ? roles : role.trim() ? [role] : [],
          links: parse(links).map(([label, url]) => ({ label, url })),
          portfolio: parse(portfolio).map(([title, url]) => ({ title, url })),
        });
      }}
    >
      <label>
        Full name
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="form-row">
        <label>
          Primary role
          <input
            list="synora-roles"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
        </label>
        <label>
          Location
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </label>
      </div>
      <label>
        About you
        <textarea
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
        />
      </label>
      <MultiField
        label="Skills"
        value={skills}
        onChange={setSkills}
        options={skillCatalog}
        searchable
      />
      <Catalog />
      <MultiField
        label="Preferred roles"
        value={roles}
        onChange={setRoles}
        options={roleCatalog}
      />
      <label>
        Social links <small>One per line: Label | https://...</small>
        <textarea
          rows={2}
          value={links}
          onChange={(e) => setLinks(e.target.value)}
        />
      </label>
      <label>
        Portfolio <small>One per line: Project title | https://...</small>
        <textarea
          rows={2}
          value={portfolio}
          onChange={(e) => setPortfolio(e.target.value)}
        />
      </label>
      <div className="form-actions">
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
        <button className="primary" disabled={busy}>
          Save profile
        </button>
      </div>
    </form>
  );
}
