"use client";

import { useState } from "react";
import { Drawer } from "./drawer";
import { ConfirmDialog } from "./confirm-dialog";
import { TokenUsagePanel } from "./token-usage-panel";
import { markNotificationRead, revokeTokenFromNotification } from "../notification-actions";
import { NotificationRow } from "../_lib/notifications";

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
  const [confirmingRevoke, setConfirmingRevoke] = useState(false);
  const [dismissing, setDismissing] = useState(false);

  // Keep showing the last notification's content while the drawer slides shut, instead of the
  // content disappearing the instant the parent clears the selection.
  const [displayed, setDisplayed] = useState<NotificationRow | null>(n);
  if (n !== null && n !== displayed) {
    setDisplayed(n);
  }

  // Reset local state during render (not in an effect) whenever a different notification opens,
  // so a leftover confirm dialog doesn't carry over between drawers. Only fires when opening a
  // (new) notification, not when closing, so the content above keeps showing during the close
  // animation.
  const [loadedForId, setLoadedForId] = useState<string | null>(null);
  if (n && n.id !== loadedForId) {
    setLoadedForId(n.id);
    setConfirmingRevoke(false);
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

  const subtitle = displayed && (
    <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
      {displayed.tokenName && (
        <>
          <span className="font-medium text-foreground">{displayed.tokenName}</span>
          {" · "}
          <span className="font-mono">{displayed.tokenCode}</span>
          {" · "}
        </>
      )}
      {formatDateTime(displayed.createdAt)}
      {displayed.tokenRevokedAt && (
        <span className="inline-flex rounded-full bg-danger px-2.5 py-1 text-xs font-medium text-primary-foreground">
          Revoked
        </span>
      )}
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
                <TokenUsagePanel tokenId={displayed.tokenId} highlightIp={displayed.newIp} />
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
