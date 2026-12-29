"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import styles from "./landing.module.css";
import { ThemeControl } from "../../components/ui/theme-control";

export const sections = [
  ["Product", "#product"],
  ["How it Works", "#how-it-works"],
  ["Features", "#features"],
  ["About", "#about"],
];

export function Brand() {
  return (
    <span className={styles.brand}>
      <svg
        className={styles.logo}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
      >
        <path d="M5 22 17 5h8l-6 9h-4L8 25H5z" fill="currentColor" />
        <path d="m31 14-12 17h-8l6-9h4l7-11h3z" fill="currentColor" />
        <path d="m12 19 5-7h7l-5 7z" fill="currentColor" opacity=".55" />
      </svg>
      <span>SYNORA</span>
    </span>
  );
}

export default function Navigation() {
  const [open, setOpen] = useState(false);
  return (
    <header className={styles.header}>
      <div className={styles.navInner}>
        <Link
          href="/"
          className={styles.brandLink}
          aria-label="Synora home"
          onClick={() => setOpen(false)}
        >
          <Brand />
        </Link>
        <nav className={styles.desktopNav} aria-label="Main navigation">
          {sections.map(([label, href]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
        <div className={styles.navActions}>
          <ThemeControl />
          <Link className={styles.workspaceLink} href="/workspace">
            Workspace <ArrowUpRight size={14} />
          </Link>
          <Link className={styles.signIn} href="/account?mode=login">
            Sign In
          </Link>
          <Link className={styles.navCta} href="/account?mode=register">
            Get Started <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className={styles.mobileControls}>
          <ThemeControl />
          <button
            type="button"
            className={styles.menuButton}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="landing-mobile-nav"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="landing-mobile-nav"
          className={styles.mobileNav}
          aria-label="Mobile navigation"
        >
          {sections.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
          <Link href="/workspace" onClick={() => setOpen(false)}>
            Workspace
          </Link>
          <Link href="/account?mode=login" onClick={() => setOpen(false)}>
            Sign In
          </Link>
          <Link
            className={styles.navCta}
            href="/account?mode=register"
            onClick={() => setOpen(false)}
          >
            Get Started <ArrowUpRight size={15} />
          </Link>
        </nav>
      )}
    </header>
  );
}
