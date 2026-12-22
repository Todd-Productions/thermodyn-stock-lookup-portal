"use client";

import { useState } from "react";
import { validateCode, ValidateCodeResult } from "./actions";

export default function AccessPage() {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<ValidateCodeResult | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    const res = await validateCode(code);
    setResult(res);
    setChecking(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="font-serif text-2xl font-semibold">Enter your access code</h1>
      <p className="mt-1.5 text-sm text-muted">
        Test page — validates directly against the tokens table (exists, not revoked, not expired).
      </p>
      <form onSubmit={handleSubmit} className="mt-6 grid gap-3">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="e.g. ACME-TEST-01"
          autoFocus
          className="min-h-11 rounded-lg border border-line bg-background px-3 text-base text-foreground"
        />
        <button
          type="submit"
          disabled={checking || !code.trim()}
          className="min-h-11 rounded-lg bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-45"
        >
          {checking ? "Checking…" : "Unlock"}
        </button>
      </form>
      {result && (
        <p className={`mt-4 text-sm ${result.ok ? "text-success" : "text-danger"}`}>
          {result.ok ? `Valid — welcome, ${result.name}.` : result.reason}
        </p>
      )}
    </main>
  );
}
