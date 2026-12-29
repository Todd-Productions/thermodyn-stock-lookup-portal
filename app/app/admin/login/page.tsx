"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AuthSplitLayout } from "../../_components/auth-split-layout";
import { login } from "./actions";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    const res = await login(email, password);
    setSubmitting(false);
    if (res.ok) {
      router.push("/");
    } else {
      setError(res.reason ?? "Something went wrong.");
    }
  }

  return (
    <AuthSplitLayout>
      <Image
        src="/Thermodyn_logo_Blue_main.png"
        alt="Thermodyn Corporation"
        width={269}
        height={68}
        className="mx-auto h-auto w-56"
      />
      <form onSubmit={handleSubmit} className="mt-6 grid gap-3">
        <label className="block text-sm text-muted">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            autoFocus
            className="mt-1 min-h-11 w-full rounded-lg border border-line bg-background px-3 text-base text-foreground"
          />
        </label>
        <label className="block text-sm text-muted">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="mt-1 min-h-11 w-full rounded-lg border border-line bg-background px-3 text-base text-foreground"
          />
        </label>
        <button
          type="submit"
          disabled={submitting || !email.trim() || !password}
          className="min-h-11 cursor-pointer rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-45"
        >
          {submitting ? "Signing in…" : "Sign in"}
        </button>
        {error && <p className="text-center text-sm text-danger">{error}</p>}
      </form>
      <Link href="/" className="mt-6 block text-center text-sm text-primary hover:underline">
        Back to access code login
      </Link>
    </AuthSplitLayout>
  );
}
