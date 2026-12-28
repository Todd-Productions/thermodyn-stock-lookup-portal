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

export function NotificationDrawer({ notification: n, dismissed, onClose }: NotificationDrawerProps) {
  const [usage, setUsage] = useState<TokenUsageRow[]>([]);
  const [usageHasMore, setUsageHasMore] = useState(false);
  const [usageLoading, setUsageLoading] = useState(false);
  const [confirmingRevoke, setConfirmingRevoke] = useState(false);
  const [dismissing, setDismissing] = useState(false);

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

  const title = displayed ? (displayed.type === "multi_ip" ? "Code used from a new location" : displayed.message) : "";

  const mapPoints = usage
    .filter((u): u is typeof u & { lat: number; lng: number } => u.lat != null && u.lng != null)
    .map((u) => ({
      id: u.id,
      lat: u.lat,
      lng: u.lng,
      label: `${u.createdAt.toLocaleString()} — ${[u.city, u.region, u.country].filter(Boolean).join(", ") || "Unknown location"}`,
    }));

  return (
    <>
      <Drawer open={n !== null} onClose={onClose} title={title}>
        {displayed && (
          <div>
            {displayed.tokenName && (
              <p className="text-sm text-muted">
                {displayed.tokenName} · <span className="font-mono">{displayed.tokenCode}</span>
              </p>
            )}
            <p className="mt-1 text-sm text-muted">{displayed.createdAt.toLocaleString()}</p>

            {displayed.type === "multi_ip" && (
              <div className="mt-4 grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 rounded-lg bg-soft p-4 text-sm">
                <span className="text-muted">New IP address</span>
                <span className="font-mono text-foreground">{displayed.newIp ?? "—"}</span>
                <span className="text-muted">Location</span>
                <span className="text-foreground">{displayed.location ?? "Unknown"}</span>
                <span className="text-muted">Previous IP</span>
                <span className="font-mono text-foreground">{displayed.previousIp ?? "—"}</span>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-3">
              {displayed.tokenId && !displayed.tokenRevokedAt && (
                <button
                  type="button"
                  onClick={() => setConfirmingRevoke(true)}
                  className="cursor-pointer rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                >
                  Revoke code
                </button>
              )}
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
            </div>

            {displayed.tokenId && (
              <div className="mt-6 border-t border-line pt-4">
                <h3 className="text-sm font-semibold text-foreground">Usage history</h3>

                {mapPoints.length > 0 && (
                  <div className="mt-3">
                    <UsageMap points={mapPoints} />
                  </div>
                )}

                {usageLoading && usage.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">Loading…</p>
                ) : usage.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">No recorded usage yet.</p>
                ) : (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr>
                          <th className="border-b border-line py-2 pr-4 text-left text-xs font-medium text-muted">
                            When
                          </th>
                          <th className="border-b border-line py-2 pr-4 text-left text-xs font-medium text-muted">
                            Result
                          </th>
                          <th className="border-b border-line py-2 pr-4 text-left text-xs font-medium text-muted">
                            IP
                          </th>
                          <th className="border-b border-line py-2 text-left text-xs font-medium text-muted">
                            Location
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {usage.map((u) => (
                          <tr key={u.id}>
                            <td className="border-b border-line py-2 pr-4 text-muted">
                              {u.createdAt.toLocaleString()}
                            </td>
                            <td className="border-b border-line py-2 pr-4">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                  u.success ? "bg-success/15 text-success" : "bg-danger/15 text-danger"
                                }`}
                              >
                                {u.success ? "Success" : "Blocked"}
                              </span>
                            </td>
                            <td className="border-b border-line py-2 pr-4 font-mono text-foreground">
                              {u.ip ?? "—"}
                            </td>
                            <td className="border-b border-line py-2 text-foreground">
                              {[u.city, u.region, u.country].filter(Boolean).join(", ") || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {usageHasMore && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={loadMoreUsage}
                      disabled={usageLoading}
                      className="cursor-pointer rounded-lg border border-line bg-background px-3.5 py-1.5 text-sm font-medium text-foreground hover:bg-soft disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {usageLoading ? "Loading…" : "Load more"}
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
