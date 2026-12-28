"use client";

import { useEffect, useState } from "react";
import { Drawer } from "./drawer";
import { ConfirmDialog } from "./confirm-dialog";
import { UsageMap } from "./usage-map";
import { markNotificationRead, revokeTokenFromNotification } from "../notification-actions";
import { getTokenUsage } from "../token-actions";
import { NotificationRow } from "../_lib/notifications";
import { TokenUsageRow } from "../_lib/token-usage";

interface NotificationDrawerProps {
  notification: NotificationRow | null;
  dismissed: boolean;
  onClose: () => void;
}

function formatDateTime(d: Date) {
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function formatTime(d: Date) {
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function formatElapsed(ms: number) {
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return "moments apart";
  if (minutes === 1) return "1 minute apart";
  if (minutes < 60) return `${minutes} minutes apart`;
  const hours = Math.round(minutes / 60);
  if (hours === 1) return "1 hour apart";
  if (hours < 24) return `${hours} hours apart`;
  const days = Math.round(hours / 24);
  return days === 1 ? "1 day apart" : `${days} days apart`;
}

export function NotificationDrawer({ notification: n, dismissed, onClose }: NotificationDrawerProps) {
  const [usage, setUsage] = useState<TokenUsageRow[]>([]);
  const [usageHasMore, setUsageHasMore] = useState(false);
  const [usageLoading, setUsageLoading] = useState(false);
  const [confirmingRevoke, setConfirmingRevoke] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const [expandedIps, setExpandedIps] = useState<Set<string>>(new Set());

  // Keep showing the last notification's content while the drawer slides shut, instead of the
  // content disappearing the instant the parent clears the selection.
  const [displayed, setDisplayed] = useState<NotificationRow | null>(n);
  if (n !== null && n !== displayed) {
    setDisplayed(n);
  }

  // Reset local state during render (not in an effect) whenever a different notification opens,
  // so stale usage rows or a leftover confirm dialog don't carry over between drawers. Only
  // fires when opening a (new) notification, not when closing, so the content above keeps
  // its usage rows visible for the duration of the close animation.
  const [loadedForId, setLoadedForId] = useState<string | null>(null);
  if (n && n.id !== loadedForId) {
    setLoadedForId(n.id);
    setConfirmingRevoke(false);
    setUsage([]);
    setUsageHasMore(false);
    setUsageLoading(n.tokenId != null);
    setExpandedIps(new Set());
  }

  // Fetch usage history whenever the drawer is showing a token it hasn't loaded usage for yet.
  // The loading flag itself is set above (during render, when the id changes) so this effect's
  // body only ever calls setState from within the fetch's own callback.
  useEffect(() => {
    if (!n?.tokenId) return;
    let ignore = false;
    getTokenUsage(n.tokenId, null).then(({ rows, hasMore }) => {
      if (ignore) return;
      setUsage(rows);
      setUsageHasMore(hasMore);
      setUsageLoading(false);
    });
    return () => {
      ignore = true;
    };
  }, [n?.id, n?.tokenId]);

  async function loadMoreUsage() {
    if (!displayed?.tokenId) return;
    const last = usage[usage.length - 1];
    if (!last) return;
    setUsageLoading(true);
    try {
      const { rows, hasMore } = await getTokenUsage(displayed.tokenId, last.createdAt);
      setUsage((prev) => [...prev, ...rows]);
      setUsageHasMore(hasMore);
    } finally {
      setUsageLoading(false);
    }
  }

  async function handleDismiss() {
    if (!displayed) return;
    setDismissing(true);
    try {
      await markNotificationRead(displayed.id);
      onClose();
    } finally {
      setDismissing(false);
    }
  }

  async function handleConfirmRevoke() {
    if (!displayed?.tokenId) return;
    await revokeTokenFromNotification(displayed.id, displayed.tokenId);
    setConfirmingRevoke(false);
    onClose();
  }

  function toggleExpanded(ip: string) {
    setExpandedIps((prev) => {
      const next = new Set(prev);
      if (next.has(ip)) next.delete(ip);
      else next.add(ip);
      return next;
    });
  }

  const title = displayed ? (displayed.type === "multi_ip" ? "Code used from a new location" : displayed.message) : "";

  const subtitle = displayed && (
    <p className="text-sm text-muted">
      {displayed.tokenName && (
        <>
          <span className="font-medium text-foreground">{displayed.tokenName}</span>
          {" · "}
          <span className="font-mono">{displayed.tokenCode}</span>
          {" · "}
        </>
      )}
      {formatDateTime(displayed.createdAt)}
    </p>
  );

  const sameCity =
    displayed?.previousLocation != null && displayed.location != null && displayed.previousLocation === displayed.location;
  const elapsed =
    displayed?.previousAt != null ? formatElapsed(displayed.createdAt.getTime() - displayed.previousAt.getTime()) : null;
  const summary =
    displayed?.type === "multi_ip" && (displayed.previousLocation != null || elapsed != null)
      ? [displayed.previousLocation != null ? (sameCity ? "Same city" : "Different city") : null, "different IP", elapsed]
          .filter(Boolean)
          .join(", ")
      : null;

  const mapPoints = usage
    .filter((u): u is typeof u & { lat: number; lng: number } => u.lat != null && u.lng != null)
    .map((u) => ({
      id: u.id,
      lat: u.lat,
      lng: u.lng,
      label: `${u.createdAt.toLocaleString()} — ${[u.city, u.region, u.country].filter(Boolean).join(", ") || "Unknown location"}`,
      highlighted: displayed?.newIp != null && u.ip === displayed.newIp,
    }));

  const ipGroups: { ip: string; count: number; allSuccess: boolean; latest: Date; earliest: Date; entries: TokenUsageRow[] }[] =
    [];
  const groupIndex = new Map<string, number>();
  for (const u of usage) {
    const key = u.ip ?? "—";
    const idx = groupIndex.get(key);
    if (idx === undefined) {
      groupIndex.set(key, ipGroups.length);
      ipGroups.push({ ip: key, count: 1, allSuccess: u.success, latest: u.createdAt, earliest: u.createdAt, entries: [u] });
    } else {
      const g = ipGroups[idx];
      g.count += 1;
      g.allSuccess = g.allSuccess && u.success;
      g.earliest = u.createdAt;
      g.entries.push(u);
    }
  }

  const allSuccess = usage.every((u) => u.success);
  const blockedCount = usage.filter((u) => !u.success).length;

  return (
    <>
      <Drawer
        open={n !== null}
        onClose={onClose}
        title={title}
        subtitle={subtitle}
        footer={
          displayed && (
            <div className="flex justify-end gap-3">
              {!dismissed && (
                <button
                  type="button"
                  onClick={handleDismiss}
                  disabled={dismissing}
                  className="cursor-pointer rounded-lg border border-line bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-soft disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {dismissing ? "Dismissing…" : "Dismiss"}
                </button>
              )}
              {displayed.tokenId && !displayed.tokenRevokedAt && (
                <button
                  type="button"
                  onClick={() => setConfirmingRevoke(true)}
                  className="cursor-pointer rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                >
                  Revoke code
                </button>
              )}
            </div>
          )
        }
      >
        {displayed && (
          <div>
            {displayed.type === "multi_ip" && (
              <>
                <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line text-sm">
                  <div className="bg-soft p-3">
                    <p className="text-xs text-muted">
                      Previous{displayed.previousAt ? ` · ${formatTime(displayed.previousAt)}` : ""}
                    </p>
                    <p className="mt-1 font-mono font-medium text-foreground">{displayed.previousIp ?? "—"}</p>
                    {displayed.previousLocation && <p className="text-muted">{displayed.previousLocation}</p>}
                  </div>
                  <div className="bg-primary/10 p-3">
                    <p className="text-xs font-medium text-primary">New · {formatTime(displayed.createdAt)}</p>
                    <p className="mt-1 font-mono font-semibold text-foreground">{displayed.newIp ?? "—"}</p>
                    {displayed.location && <p className="text-muted">{displayed.location}</p>}
                  </div>
                </div>

                {summary && <p className="mt-3 rounded-lg bg-soft px-3 py-2 text-sm text-muted">{summary}</p>}
              </>
            )}

            {displayed.tokenId && (
              <div className={displayed.type === "multi_ip" ? "mt-5" : ""}>
                {mapPoints.length > 0 && (
                  <div className="mb-4">
                    <UsageMap points={mapPoints} />
                  </div>
                )}

                <div className="flex items-baseline justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Usage by IP address</h3>
                  {usage.length > 0 && (
                    <p className="text-xs text-muted">
                      Last {usage.length} {usage.length === 1 ? "use" : "uses"}
                      {" · "}
                      {allSuccess ? "all successful" : `${blockedCount} blocked`}
                    </p>
                  )}
                </div>

                {usageLoading && usage.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">Loading…</p>
                ) : usage.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">No recorded usage yet.</p>
                ) : (
                  <div className="mt-2 divide-y divide-line rounded-lg border border-line">
                    {ipGroups.map((g) => {
                      const isNew = displayed.newIp != null && g.ip === displayed.newIp;

                      if (g.count === 1) {
                        const e = g.entries[0];
                        return (
                          <div
                            key={g.ip}
                            className={`flex items-center justify-between gap-3 px-4 py-3 ${isNew ? "bg-primary/10" : ""}`}
                          >
                            <div>
                              <p className="font-mono text-sm text-foreground">{g.ip}</p>
                              <p className="text-xs text-muted">{formatTime(g.latest)}</p>
                            </div>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                e.success ? "bg-success/15 text-success" : "bg-danger/15 text-danger"
                              }`}
                            >
                              {e.success ? "Success" : "Blocked"}
                            </span>
                          </div>
                        );
                      }

                      const expanded = expandedIps.has(g.ip);
                      return (
                        <div key={g.ip}>
                          <button
                            type="button"
                            onClick={() => toggleExpanded(g.ip)}
                            className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left hover:bg-soft ${
                              isNew ? "bg-primary/10" : ""
                            }`}
                          >
                            <div>
                              <p className="flex items-center gap-2">
                                <span className="font-mono text-sm text-foreground">{g.ip}</span>
                              </p>
                              <p className="text-xs text-muted">{`${formatTime(g.earliest)} – ${formatTime(g.latest)}`}</p>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-foreground">
                              <span>{g.count} uses</span>
                              <span className="text-muted">{expanded ? "−" : "+"}</span>
                            </div>
                          </button>
                          <div
                            className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                              expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                            }`}
                          >
                            <div className="overflow-hidden">
                              <div className="space-y-1.5 bg-soft px-4 py-3 text-xs">
                                {g.entries.map((e) => (
                                  <div key={e.id} className="flex items-center justify-between gap-3">
                                    <span className="text-muted">{e.createdAt.toLocaleString()}</span>
                                    <span
                                      className={`rounded-full px-2 py-0.5 font-medium ${
                                        e.success ? "bg-success/15 text-success" : "bg-danger/15 text-danger"
                                      }`}
                                    >
                                      {e.success ? "Success" : "Blocked"}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {usageHasMore && (
                  <div className="mt-3 text-center">
                    <button
                      type="button"
                      onClick={loadMoreUsage}
                      disabled={usageLoading}
                      className="cursor-pointer text-sm font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {usageLoading ? "Loading…" : "Load older activity"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={confirmingRevoke}
        title="Revoke this access code?"
        description={
          displayed ? `${displayed.tokenName} (${displayed.tokenCode}) will immediately lose access to stock levels.` : undefined
        }
        confirmLabel="Revoke"
        danger
        onCancel={() => setConfirmingRevoke(false)}
        onConfirm={handleConfirmRevoke}
      />
    </>
  );
}
