"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { checkAdminSession, signOutAdmin } from "@/app/admin/actions";
import { validateCode } from "@/app/access/actions";
import { AccessContextProvider } from "../_lib/access-context";
import { AuthSplitLayout } from "./auth-split-layout";

const STORAGE_KEY = "sc-access-code";

type Status = "checking" | "locked" | "unlocked";

export function AccessGate({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("checking");
  const [isAdminSession, setIsAdminSession] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const adminStatus = await checkAdminSession();
      if (adminStatus.isAdmin) {
        setIsAdminSession(true);
        setAdminEmail(adminStatus.email ?? null);
        setUnreadCount(adminStatus.unreadCount ?? 0);
        setStatus("unlocked");
        return;
      }

      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        setStatus("locked");
        return;
      }
      const res = await validateCode(saved);
      if (res.ok) {
        setStatus("unlocked");
      } else {
        localStorage.removeItem(STORAGE_KEY);
        setStatus("locked");
      }
    })();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const res = await validateCode(code);
    setSubmitting(false);
    if (res.ok) {
      localStorage.setItem(STORAGE_KEY, code.trim());
      setStatus("unlocked");
    } else {
      setError(res.reason ?? "That code isn't valid.");
    }
  }

  async function handleSignOut() {
    if (isAdminSession) {
      await signOutAdmin();
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    setCode("");
    setStatus("locked");
  }

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-primary" />
      </div>
    );
  }

  if (status === "locked") {
    return (
      <AuthSplitLayout>
        <h1 className="text-center font-serif text-2xl font-semibold">Welcome to Thermodyn Corporation</h1>
        <p className="mt-1.5 text-center text-sm text-muted">
          Enter the code you were given to see current stock.
        </p>
        <form onSubmit={handleSubmit} className="mt-6 grid gap-3">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Access code"
            autoFocus
            className="min-h-11 rounded-lg border border-line bg-background px-3 text-base text-foreground"
          />
          <button
            type="submit"
            disabled={submitting || !code.trim()}
            className="min-h-11 cursor-pointer rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-45"
          >
            {submitting ? "Checking…" : "Unlock"}
          </button>
          {error && <p className="text-center text-sm text-danger">{error}</p>}
        </form>
        <Link href="/admin/login" className="mt-6 block text-center text-sm text-primary hover:underline">
          Admin login
        </Link>
      </AuthSplitLayout>
    );
  }

  return (
    <AccessContextProvider
      value={{
        adminEmail: isAdminSession ? adminEmail : null,
        unreadCount: isAdminSession ? unreadCount : 0,
        signOut: handleSignOut,
      }}
    >
      {children}
    </AccessContextProvider>
  );
}
