"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AccountForms from "./AccountForms";
import { BrandMark } from "../Components";
import { ThemeControl } from "../../components/ui/theme-control";

export default function AccountPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [initialMode, setInitialMode] = useState("login");

  useEffect(() => {
    let active = true;
    const requestedMode = new URLSearchParams(window.location.search).get(
      "mode",
    );
    setInitialMode(requestedMode === "register" ? "register" : "login");

    async function checkSession() {
      try {
        const response = await fetch("/api/auth/me", {
          credentials: "include",
          cache: "no-store",
        });

        if (response.ok) {
          router.replace("/workspace");
          return;
        }

        if (response.status !== 401) {
          throw new Error("Could not verify your session.");
        }
      } catch (error) {
        console.error("Session check failed:", error);
      } finally {
        if (active) setChecking(false);
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(mode, values) {
    const endpoints = {
      login: "/api/auth/login",
      register: "/api/auth/register",
      resend: "/api/auth/resend-verification",
    };

    const response = await fetch(endpoints[mode], {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(values),
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || data.error || "Something went wrong.");
    }

    if (mode === "login") {
      router.replace("/workspace");
      router.refresh();
      return "Login successful.";
    }

    return data.message || "Request completed successfully.";
  }

  if (checking) {
    return (
      <main className="account-page">
        <div className="account-container">
          <p>Checking your session...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="account-page">
      <div className="account-container">
        <div className="account-brand-row">
          <Link className="account-brand" href="/" aria-label="Synora home">
            <BrandMark /> SYNORA
          </Link>
          <div className="account-brand-actions">
            <ThemeControl />
            <Link className="account-back" href="/">
              ← Home
            </Link>
          </div>
        </div>

        <AccountForms
          key={initialMode}
          initialMode={initialMode}
          onSubmit={handleSubmit}
        />

        <p className="account-note">Manage your Synora account.</p>
      </div>
    </main>
  );
}
