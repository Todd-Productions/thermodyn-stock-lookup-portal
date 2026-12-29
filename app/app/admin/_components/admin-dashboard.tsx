"use client";

import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AccessCodeRow, AccessCodesTable } from "./access-codes-table";
import { NotificationCard, NotificationRow } from "./notification-card";
import { NotificationDrawer } from "./notification-drawer";
import { createToken } from "../token-actions";
import { loadMoreNotifications, markAllNotificationsRead } from "../notification-actions";
import { useToast } from "../../_components/toast";

type Tab = "codes" | "notifications";
type NotifView = "needsReview" | "dismissed";

interface AdminDashboardProps {
  initialTab: Tab;
  tokenRows: AccessCodeRow[];
  now: number;
  unreadCount: number;
  needsReview: NotificationRow[];
  needsReviewHasMore: boolean;
  dismissed: NotificationRow[];
  dismissedHasMore: boolean;
  dismissedCount: number;
}

export function AdminDashboard({
  initialTab,
  tokenRows,
  now,
  unreadCount,
  needsReview,
  needsReviewHasMore,
  dismissed,
  dismissedHasMore,
  dismissedCount,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [notifView, setNotifView] = useState<NotifView>("needsReview");
  const router = useRouter();
  const pathname = usePathname();
  const { showToast } = useToast();
  const createFormRef = useRef<HTMLFormElement>(null);
  const [creating, setCreating] = useState(false);

  const [needsReviewItems, setNeedsReviewItems] = useState(needsReview);
  const [needsReviewMore, setNeedsReviewMore] = useState(needsReviewHasMore);
  const [dismissedItems, setDismissedItems] = useState(dismissed);
  const [dismissedMore, setDismissedMore] = useState(dismissedHasMore);
  const [loadingView, setLoadingView] = useState<NotifView | null>(null);
  const [selected, setSelected] = useState<{ notification: NotificationRow; dismissed: boolean } | null>(null);

  // Any server action (dismiss, revoke, mark-all-read) revalidates the page, which sends a
  // fresh first page down as props. Resync local state to it during render (not in an effect)
  // so freshly-loaded extra pages don't linger on stale data.
  const [prevNeedsReview, setPrevNeedsReview] = useState(needsReview);
  if (needsReview !== prevNeedsReview) {
    setPrevNeedsReview(needsReview);
    setNeedsReviewItems(needsReview);
    setNeedsReviewMore(needsReviewHasMore);
  }
  const [prevDismissed, setPrevDismissed] = useState(dismissed);
  if (dismissed !== prevDismissed) {
    setPrevDismissed(dismissed);
    setDismissedItems(dismissed);
    setDismissedMore(dismissedHasMore);
  }

  async function loadMore(view: NotifView) {
    const items = view === "needsReview" ? needsReviewItems : dismissedItems;
    const last = items[items.length - 1];
    if (!last) return;
    const cursor = view === "needsReview" ? last.createdAt : (last.readAt ?? last.createdAt);

    setLoadingView(view);
    try {
      const { rows, hasMore } = await loadMoreNotifications(view, cursor);
      if (view === "needsReview") {
        setNeedsReviewItems((prev) => [...prev, ...rows]);
        setNeedsReviewMore(hasMore);
      } else {
        setDismissedItems((prev) => [...prev, ...rows]);
        setDismissedMore(hasMore);
      }
    } finally {
      setLoadingView(null);
    }
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setCreating(true);
    try {
      const result = await createToken(formData);
      if (result.ok) {
        createFormRef.current?.reset();
      } else {
        showToast(result.reason ?? "Couldn't create the code.", "error");
      }
    } finally {
      setCreating(false);
    }
  }

  function selectTab(next: Tab) {
    setTab(next);
    router.replace(`${pathname}?tab=${next}`, { scroll: false });
  }

  return (
    <div>
      <div className="flex gap-1">
        {(
          [
            { key: "codes", label: "Access Codes" },
            { key: "notifications", label: `Notifications${unreadCount > 0 ? ` (${unreadCount})` : ""}` },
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
          <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">Access Codes</h1>
          <p className="mt-1.5 text-muted">Give customers temporary access to stock levels.</p>

          <section className="mt-6 rounded-xl border border-line bg-background p-6 shadow-sm">
            <form ref={createFormRef} onSubmit={handleCreate} className="flex flex-wrap items-end gap-5">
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
                disabled={creating}
                className="min-h-11 cursor-pointer rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {creating ? "Creating…" : "Create code"}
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
            {notifView === "needsReview" && unreadCount > 0 && (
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

          <div className="mt-6 flex flex-wrap gap-2">
            {(
              [
                { key: "needsReview", label: "Needs review", count: unreadCount },
                { key: "dismissed", label: "Dismissed", count: dismissedCount },
              ] as const
            ).map((item) => {
              const active = notifView === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setNotifView(item.key)}
                  className={`cursor-pointer rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    active ? "bg-foreground text-background" : "bg-soft text-muted hover:text-foreground"
                  }`}
                >
                  {item.label} {item.count}
                </button>
              );
            })}
          </div>

          {notifView === "needsReview" ? (
            needsReviewItems.length === 0 ? (
              <p className="mt-6 rounded-xl border border-line bg-background p-6 text-sm text-muted">
                Nothing needs review right now.
              </p>
            ) : (
              <div className="mt-6 grid gap-4">
                {needsReviewItems.map((n) => (
                  <NotificationCard
                    key={n.id}
                    notification={n}
                    onOpen={() => setSelected({ notification: n, dismissed: false })}
                  />
                ))}
              </div>
            )
          ) : dismissedItems.length === 0 ? (
            <p className="mt-6 rounded-xl border border-line bg-background p-6 text-sm text-muted">
              No dismissed notifications yet.
            </p>
          ) : (
            <div className="mt-6 grid gap-4">
              {dismissedItems.map((n) => (
                <NotificationCard
                  key={n.id}
                  notification={n}
                  dismissed
                  onOpen={() => setSelected({ notification: n, dismissed: true })}
                />
              ))}
            </div>
          )}

          {((notifView === "needsReview" && needsReviewMore) || (notifView === "dismissed" && dismissedMore)) && (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => loadMore(notifView)}
                disabled={loadingView === notifView}
                className="min-h-11 cursor-pointer rounded-lg border border-line bg-background px-5 text-sm font-semibold text-foreground hover:bg-soft disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingView === notifView ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </div>
      )}

      <NotificationDrawer
        notification={selected?.notification ?? null}
        dismissed={selected?.dismissed ?? false}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
