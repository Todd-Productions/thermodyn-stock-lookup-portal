"use client";

import { useState } from "react";
import { Drawer } from "./drawer";
import { ConfirmDialog } from "./confirm-dialog";
import { TokenUsagePanel } from "./token-usage-panel";
import { reinstateToken, revokeToken } from "../token-actions";
import { AccessCodeRow } from "./access-codes-table";

interface TokenDrawerProps {
  token: AccessCodeRow | null;
  now: number;
  onClose: () => void;
}

function statusOf(row: AccessCodeRow, now: number) {
  if (row.revokedAt) return "Revoked" as const;
  if (row.expiresAt && row.expiresAt.getTime() < now) return "Expired" as const;
  return "Active" as const;
}

export function TokenDrawer({ token: t, now, onClose }: TokenDrawerProps) {
  const [confirming, setConfirming] = useState<"revoke" | "reinstate" | null>(null);

  // Keep showing the last token's content while the drawer slides shut.
  const [displayed, setDisplayed] = useState<AccessCodeRow | null>(t);
  if (t !== null && t !== displayed) {
    setDisplayed(t);
  }

  const [loadedForId, setLoadedForId] = useState<string | null>(null);
  if (t && t.id !== loadedForId) {
    setLoadedForId(t.id);
    setConfirming(null);
  }

  async function handleConfirm() {
    if (!displayed) return;
    if (confirming === "revoke") {
      await revokeToken(displayed.id);
    } else if (confirming === "reinstate") {
      await reinstateToken(displayed.id);
    }
    setConfirming(null);
    onClose();
  }

  const status = displayed ? statusOf(displayed, now) : null;
  const statusClass =
    status === "Active"
      ? "bg-success text-primary-foreground"
      : status === "Revoked"
        ? "bg-danger text-primary-foreground"
        : "bg-amber-500 text-white";

  const subtitle = displayed && (
    <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
      <span className="font-mono">{displayed.code}</span>
      {" · "}
      Expires {displayed.expiresAt ? displayed.expiresAt.toLocaleDateString() : "never"}
      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClass}`}>{status}</span>
    </p>
  );

  return (
    <>
      <Drawer
        open={t !== null}
        onClose={onClose}
        title={displayed?.name ?? ""}
        subtitle={subtitle}
        footer={
          displayed && (
            <div className="flex justify-end gap-3">
              {displayed.revokedAt ? (
                <button
                  type="button"
                  onClick={() => setConfirming("reinstate")}
                  className="cursor-pointer rounded-lg border border-line bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-soft"
                >
                  Reinstate
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirming("revoke")}
                  className="cursor-pointer rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                >
                  Revoke code
                </button>
              )}
            </div>
          )
        }
      >
        {displayed && <TokenUsagePanel tokenId={displayed.id} />}
      </Drawer>

      <ConfirmDialog
        open={confirming !== null}
        title={confirming === "revoke" ? "Revoke this access code?" : "Reinstate this access code?"}
        description={
          displayed
            ? confirming === "revoke"
              ? `${displayed.name} (${displayed.code}) will immediately lose access to stock levels.`
              : `${displayed.name} (${displayed.code}) will be able to access stock levels again.`
            : undefined
        }
        confirmLabel={confirming === "revoke" ? "Revoke" : "Reinstate"}
        danger={confirming === "revoke"}
        onCancel={() => setConfirming(null)}
        onConfirm={handleConfirm}
      />
    </>
  );
}
