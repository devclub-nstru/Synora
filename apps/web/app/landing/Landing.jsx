import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Fingerprint,
  Layers3,
  MessageCircle,
  Network,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react";
import Navigation, { Brand } from "./Navigation";
import ProductPreview from "./ProductPreview";
import { Noise } from "../../components/ui/noise";
import { SmoothAccordion } from "../../components/ui/smooth-accordion";
import styles from "./landing.module.css";

const steps = [
  [
    Compass,
    "Discover",
    "Explore projects, ideas and people based on your interests.",
  ],
  [
    Network,
    "Connect",
    "Find collaborators with complementary skills and shared goals.",
  ],
  [Workflow, "Build", "Create teams, collaborate and bring ideas to life."],
];

const features = [
  [
    Search,
    "Smart Discovery",
    "Browse projects and people with search and category filters.",
  ],
  [
    Fingerprint,
    "Skill-Based Matching",
    "Compare skills and roles to find people who complement your team.",
  ],
  [
    Layers3,
    "Project Collaboration",
    "Discover open positions or publish a project of your own.",
  ],
  [
    Users,
    "Team Building",
    "Review applications and bring collaborators into your project.",
  ],
  [
    MessageCircle,
    "Communication",
    "Stay in touch through direct and project team conversations.",
  ],
  [
    SlidersHorizontal,
    "Personalized Experience",
    "Shape your profile with the skills, roles and interests you bring.",
  ],
];

const questions = [
  {
    value: "discover",
    title: "How do I find collaborators?",
    content:
      "Explore the people directory, search by skills and compare profiles to find complementary roles.",
  },
  {
    value: "projects",
    title: "How do I join a project?",
    content:
      "Open a project in Discover, choose an available position and send an application to the project owner.",
  },
  {
    value: "teams",
    title: "Can I create my own team?",
    content:
      "Create a project with open positions, review applications and use team conversations to stay in touch.",
  },
];

const pillars = [
  ["01", "Discover people"],
  ["02", "Match skills"],
  ["03", "Find projects"],
  ["04", "Build teams"],
];

function RegisterLink({ children, className }) {
  return (
    <Link
      className={className || styles.primaryButton}
      href="/account?mode=register"
    >
      {children}
      <ArrowRight size={18} />
    </Link>
  );
}

export default function Landing() {
  return (
    <div className={styles.landing}>
      <a className={styles.skipLink} href="#main-content">
        Skip to content
      </a>
      <Navigation />
      <main id="main-content">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroGrid} />
          <Noise
            animated={false}
            patternAlpha={12}
            className={styles.heroNoise}
            aria-hidden="true"
          />
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <div className={styles.eyebrow}>
                <span className={styles.eyebrowDot} /> COLLABORATION PLATFORM
              </div>
              <h1 id="hero-title">
                Find Your People.
                <br />
                <span>Build Something Real.</span>
              </h1>
              <p>
                Great ideas deserve the right team. Discover collaborators,
                connect through shared interests, and turn your next big idea
                into something worth building.
              </p>
              <div className={styles.heroActions}>
                <RegisterLink>Start Building</RegisterLink>
                <a className={styles.secondaryButton} href="#how-it-works">
                  Explore How It Works <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
            <ProductPreview />
          </div>
          <div className={styles.heroBottom}>
            <span>BUILT FOR STUDENTS & BUILDERS</span>
            <span className={styles.bottomLine} />
            <span>SYNORA / PRODUCT</span>
          </div>
        </section>
        <section id="product" className={styles.positioning}>
          <div className={styles.sectionInner}>
            <div className={styles.positionCopy}>
              <div className={styles.sectionLabel}>
                <span /> THE PRODUCT
              </div>
              <h2>
                Not Just Networking.
                <br />
                <em>Real Collaboration.</em>
              </h2>
              <p>
                Move beyond collecting connections. SYNORA gives you a place to
                find people, explore ideas and work together on projects that
                matter.
              </p>
            </div>
            <div className={styles.pillars}>
              {pillars.map(([number, title]) => (
                <div key={number}>
                  <span>{number}</span>
                  <strong>{title}</strong>
                  <ArrowUpRight size={17} />
                </div>
              ))}
            </div>
          </div>
        </section>
        <section id="how-it-works" className={styles.stepsSection}>
          <div className={styles.sectionInner}>
            <div className={styles.sectionLabel}>
              <span /> THE PROCESS
            </div>
            <div className={styles.sectionHeading}>
              <h2>How It Works</h2>
              <p>From first discovery to a team ready to build.</p>
            </div>
            <div className={styles.steps}>
              {steps.map(([Icon, title, description], index) => (
                <article className={styles.step} key={title}>
                  <div className={styles.stepTop}>
                    <span className={styles.stepIcon}>
                      <Icon size={25} strokeWidth={1.5} />
                    </span>
                    <span>0{index + 1}</span>
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="features" className={styles.featuresSection}>
          <div className={styles.sectionInner}>
            <div className={styles.sectionLabel}>
              <span /> THE TOOLKIT
            </div>
            <div className={styles.sectionHeading}>
              <h2>Features for building together</h2>
              <p>
                Practical tools for discovering, forming and working with a
                team.
              </p>
            </div>
            <div className={styles.features}>
              {features.map(([Icon, title, description]) => (
                <article key={title} className={styles.feature}>
                  <span className={styles.featureIcon}>
                    <Icon size={21} strokeWidth={1.65} />
                  </span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className={styles.faqSection} aria-labelledby="faq-title">
          <div className={styles.sectionInner}>
            <div className={styles.sectionLabel}>
              <span /> COMMON QUESTIONS
            </div>
            <div className={styles.sectionHeading}>
              <h2 id="faq-title">Getting started</h2>
            </div>
            <div className={styles.faqAccordion}>
              <SmoothAccordion
                items={questions}
                variant="bordered"
                collapsible
              />
            </div>
          </div>
        </section>
        <section id="about" className={styles.ctaSection}>
          <div className={styles.ctaPanel}>
            <div className={styles.ctaPattern} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className={styles.ctaContent}>
              <div className={styles.sectionLabel}>
                <Sparkles size={15} /> ABOUT SYNORA
              </div>
              <h2>Your Next Big Idea Starts With the Right People.</h2>
              <p>Stop waiting for the perfect team. Start finding it.</p>
              <RegisterLink>Get Started with SYNORA</RegisterLink>
            </div>
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div>
            <Link
              href="/"
              className={styles.brandLink}
              aria-label="Synora home"
            >
              <Brand />
            </Link>
            <p>A collaboration platform for students and builders.</p>
          </div>
          <nav aria-label="Footer product links">
            <strong>Product</strong>
            <a href="#product">Product overview</a>
            <a href="#how-it-works">How it Works</a>
            <a href="#features">Features</a>
            <a href="#about">About</a>
          </nav>
          <nav aria-label="Footer account links">
            <strong>Account</strong>
            <Link href="/account?mode=login">Sign In</Link>
            <Link href="/account?mode=register">Get Started</Link>
            <Link href="/workspace">Workspace</Link>
          </nav>
        </div>
        <div className={styles.copyright}>
          © {new Date().getFullYear()} SYNORA
        </div>
      </footer>
    </div>
  );
}
