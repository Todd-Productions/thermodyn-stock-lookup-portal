"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { AccessCodeRow, AccessCodesTable } from "./access-codes-table";
import { NotificationCard, NotificationRow } from "./notification-card";
import { createToken } from "../token-actions";
import { markAllNotificationsRead } from "../notification-actions";

type Tab = "codes" | "notifications";

interface AdminDashboardProps {
  initialTab: Tab;
  tokenRows: AccessCodeRow[];
  now: number;
  needsReview: NotificationRow[];
}

export function AdminDashboard({ initialTab, tokenRows, now, needsReview }: AdminDashboardProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const router = useRouter();
  const pathname = usePathname();

  function selectTab(next: Tab) {
    setTab(next);
    router.replace(`${pathname}?tab=${next}`, { scroll: false });
  }

  return (
    <div>
      <div className="flex gap-1">
        {(
          [
            { key: "codes", label: "Access codes" },
            { key: "notifications", label: `Notifications${needsReview.length > 0 ? ` (${needsReview.length})` : ""}` },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => selectTab(item.key)}
              className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active ? "bg-foreground text-background" : "text-muted hover:bg-soft hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "codes" ? (
        <div className="mt-6">
          <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">Access codes</h1>
          <p className="mt-1.5 text-muted">Give customers temporary access to stock levels.</p>

          <section className="mt-6 rounded-xl border border-line bg-background p-6 shadow-sm">
            <form action={createToken} className="flex flex-wrap items-end gap-5">
              <label className="flex flex-1 flex-col gap-2 text-sm text-muted">
                <span>Company or contact</span>
                <input
                  name="name"
                  required
                  placeholder="e.g. Acme Rubber Co"
                  className="min-h-11 min-w-56 rounded-lg border border-line bg-background px-3 text-base text-foreground"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm text-muted">
                <span>Code (optional)</span>
                <input
                  name="code"
                  placeholder="Auto-generated if blank"
                  className="min-h-11 min-w-48 rounded-lg border border-line bg-background px-3 font-mono text-base uppercase text-foreground placeholder:font-sans placeholder:normal-case"
                />
              </label>
              <label className="flex flex-col gap-2 text-sm text-muted">
                <span>Expires in</span>
                <select
                  name="days"
                  defaultValue="7"
                  className="min-h-11 rounded-lg border border-line bg-background px-3 text-base text-foreground"
                >
                  <option value="1">1 day</option>
                  <option value="7">1 week</option>
                  <option value="30">30 days</option>
                  <option value="90">90 days</option>
                  <option value="365">1 year</option>
                  <option value="never">Never expires</option>
                </select>
              </label>
              <button
                type="submit"
                className="min-h-11 cursor-pointer rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90"
              >
                Create code
              </button>
            </form>
          </section>

          <AccessCodesTable rows={tokenRows} now={now} />
        </div>
      ) : (
        <div className="mt-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">Notifications</h1>
              <p className="mt-1.5 text-muted">Unusual activity on your access codes.</p>
            </div>
            {needsReview.length > 0 && (
              <form action={markAllNotificationsRead}>
                <button
                  type="submit"
                  className="min-h-11 cursor-pointer rounded-lg border border-line bg-background px-4 font-semibold text-foreground hover:bg-soft"
                >
                  Mark all as read
                </button>
              </form>
            )}
          </div>

          {needsReview.length === 0 ? (
            <p className="mt-6 rounded-xl border border-line bg-background p-6 text-sm text-muted">
              Nothing needs review right now.
            </p>
          ) : (
            <div className="mt-6 grid gap-4">
              {needsReview.map((n) => (
                <NotificationCard key={n.id} notification={n} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
