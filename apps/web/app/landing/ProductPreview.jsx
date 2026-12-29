import {
  ArrowUpRight,
  Boxes,
  Check,
  ChevronDown,
  Compass,
  FolderKanban,
  Layers3,
  Search,
  Users,
  Workflow,
  PenTool,
  Code2,
} from "lucide-react";
import styles from "./landing.module.css";

function ProjectVisual({ variant }) {
  const id = `preview-art-${variant}`;
  return (
    <svg
      viewBox="0 0 250 105"
      preserveAspectRatio="xMidYMid slice"
      className={styles.projectVisual}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={variant === "violet" ? "#30265d" : "#163c3c"} />
          <stop
            offset="1"
            stopColor={variant === "violet" ? "#17182d" : "#14262c"}
          />
        </linearGradient>
      </defs>
      <rect width="250" height="105" fill={`url(#${id})`} />
      {variant === "violet" ? (
        <g fill="none" stroke="#a78bfa">
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d={`M${-28 + i * 10} 112 Q${38 + i * 8} ${-50 + i * 4} ${133 + i * 7} 52 T280 ${15 + i * 6}`}
              opacity={0.23 + i * 0.035}
            />
          ))}
          <circle cx="151" cy="46" r="21" fill="#a58bff" opacity=".13" />
        </g>
      ) : (
        <g fill="none" stroke="#79c8b6">
          {Array.from({ length: 10 }, (_, i) => (
            <path
              key={i}
              d={`M${35 + i * 14} 112 Q${-10 + i * 12} 24 ${105 + i * 10} 22 T280 ${70 + i * 3}`}
              opacity={0.22 + i * 0.035}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

function PreviewCard({ title, category, tags, variant }) {
  return (
    <div className={styles.previewCard}>
      <ProjectVisual variant={variant} />
      <div className={styles.previewCardBody}>
        <div className={styles.previewCardTitle}>
          {title}
          <ArrowUpRight size={13} />
        </div>
        <span className={styles.previewCategory}>{category}</span>
        <div className={styles.previewTags}>
          {tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ProductPreview() {
  const side = [
    [Compass, "Discover"],
    [FolderKanban, "Workspace"],
    [Layers3, "Applications"],
    [Users, "People"],
  ];
  return (
    <figure
      className={styles.previewFigure}
      aria-label="Illustrative Synora product preview"
    >
      <div className={styles.previewGlow} />
      <div className={styles.previewWindow}>
        <div className={styles.previewChrome}>
          <span className={styles.chromeDots}>
            <i />
            <i />
            <i />
          </span>
          <span>Synora workspace</span>
          <span className={styles.chromeLive}>
            <i /> Preview
          </span>
        </div>
        <div className={styles.previewApp}>
          <div className={styles.previewSide}>
            <div className={styles.previewSideTitle}>
              <Boxes size={17} /> SYNORA
            </div>
            <span className={styles.previewSideLabel}>WORKSPACE</span>
            {side.map(([Icon, label], i) => (
              <div
                key={label}
                className={
                  i === 0 ? styles.previewActive : styles.previewSideItem
                }
              >
                <Icon size={14} />
                {label}
              </div>
            ))}
          </div>
          <div className={styles.previewMain}>
            <div className={styles.previewSearch}>
              <Search size={13} /> Search projects or people <span>Search</span>
            </div>
            <div className={styles.previewHeading}>
              <strong>Discover</strong>
              <span>
                <ChevronDown size={12} /> Filters
              </span>
            </div>
            <p className={styles.previewSub}>Explore open projects</p>
            <div className={styles.previewCards}>
              <PreviewCard
                title="Campus Connect"
                category="Web App"
                tags={["React", "Node.js"]}
                variant="violet"
              />
              <PreviewCard
                title="EcoTrack Dashboard"
                category="Web App"
                tags={["Python", "Data"]}
                variant="mint"
              />
            </div>
            <div className={styles.previewConnection}>
              <span className={styles.connectionIcon}>
                <Workflow size={16} />
              </span>
              <span>
                <strong>Build your team</strong>
                <small>
                  Designer <i /> Developer
                </small>
              </span>
              <span className={styles.roleAvatars} aria-hidden="true">
                <i>
                  <PenTool size={12} />
                </i>
                <i>
                  <Code2 size={12} />
                </i>
              </span>
              <Check className={styles.connectionCheck} size={14} />
            </div>
          </div>
        </div>
      </div>
      <figcaption>
        Product preview <span> / </span> Discover workspace
      </figcaption>
    </figure>
  );
}
