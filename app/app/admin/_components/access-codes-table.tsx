"use client";

import { useMemo, useState } from "react";
import { CopyableCode } from "./copyable-code";
import { ConfirmDialog } from "./confirm-dialog";
import { TokenDrawer } from "./token-drawer";
import { reinstateToken, revokeToken } from "../token-actions";

export interface AccessCodeRow {
  id: string;
  name: string;
  code: string;
  expiresAt: Date | null;
  revokedAt: Date | null;
  distinctIps: number;
  lastUsedAt: Date | null;
}

type Filter = "all" | "active" | "revoked";

function statusOf(row: AccessCodeRow, now: number) {
  if (row.revokedAt) return "Revoked" as const;
  if (row.expiresAt && row.expiresAt.getTime() < now) return "Expired" as const;
  return "Active" as const;
}

export function AccessCodesTable({ rows, now }: { rows: AccessCodeRow[]; now: number }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [confirmTarget, setConfirmTarget] = useState<{ action: "revoke" | "reinstate"; row: AccessCodeRow } | null>(
    null
  );
  const [selected, setSelected] = useState<AccessCodeRow | null>(null);

  const counts = useMemo(() => {
    let active = 0;
    let revoked = 0;
    for (const row of rows) {
      const status = statusOf(row, now);
      if (status === "Active") active++;
      if (status === "Revoked") revoked++;
    }
    return { all: rows.length, active, revoked };
  }, [rows, now]);

  const visible = useMemo(() => {
    if (filter === "all") return rows;
    return rows.filter((row) => statusOf(row, now) === (filter === "active" ? "Active" : "Revoked"));
  }, [rows, now, filter]);

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "active", label: "Active", count: counts.active },
    { key: "revoked", label: "Revoked", count: counts.revoked },
  ];

  return (
    <section className="mt-6 overflow-hidden rounded-xl border border-line bg-background shadow-sm">
      <div className="flex flex-wrap gap-2 border-b border-line p-4">
        {tabs.map((tab) => {
          const isActive = filter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`cursor-pointer rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                isActive ? "bg-foreground text-background" : "bg-soft text-muted hover:text-foreground"
              }`}
            >
              {tab.label} {tab.count}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="p-6 text-sm text-muted">No access codes in this view.</p>
      ) : (
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">Name</th>
              <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">Code</th>
              <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">Status</th>
              <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">Expires</th>
              <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">
                IP addresses
              </th>
              <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">
                Last used
              </th>
              <th className="border-b border-line" />
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => {
              const status = statusOf(row, now);
              const statusClass =
                status === "Active"
                  ? "bg-success text-primary-foreground"
                  : status === "Revoked"
                    ? "bg-danger text-primary-foreground"
                    : "bg-amber-500 text-white";
              const multipleIps = row.distinctIps > 1;

              return (
                <tr
                  key={row.id}
                  onClick={() => setSelected(row)}
                  className="cursor-pointer hover:bg-soft"
                >
                  <td className="border-b border-line px-4 py-3 font-medium text-foreground">{row.name}</td>
                  <td className="border-b border-line px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <CopyableCode code={row.code} />
                  </td>
                  <td className="border-b border-line px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClass}`}>
                      {status}
                    </span>
                  </td>
                  <td className="border-b border-line px-4 py-3 text-muted">
                    {row.expiresAt ? row.expiresAt.toLocaleDateString() : "Never"}
                  </td>
                  <td
                    className={`border-b border-line px-4 py-3 ${multipleIps ? "text-warning" : "text-muted"}`}
                  >
                    {row.distinctIps > 0 ? (
                      <span className="inline-flex items-center gap-1">
                        {multipleIps && <span aria-hidden>⚠</span>}
                        {row.distinctIps} IP{row.distinctIps === 1 ? "" : "s"}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="border-b border-line px-4 py-3 text-muted">
                    {row.lastUsedAt ? row.lastUsedAt.toLocaleString() : "Never"}
                  </td>
                  <td className="border-b border-line px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    {row.revokedAt ? (
                      <button
                        type="button"
                        onClick={() => setConfirmTarget({ action: "reinstate", row })}
                        className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-foreground hover:border-success hover:bg-success/10 hover:text-success"
                      >
                        Reinstate
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmTarget({ action: "revoke", row })}
                        className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-foreground hover:border-danger hover:bg-danger/10 hover:text-danger"
                      >
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <ConfirmDialog
        open={confirmTarget !== null}
        title={confirmTarget?.action === "revoke" ? "Revoke this access code?" : "Reinstate this access code?"}
        description={
          confirmTarget
            ? confirmTarget.action === "revoke"
              ? `${confirmTarget.row.name} (${confirmTarget.row.code}) will immediately lose access to stock levels.`
              : `${confirmTarget.row.name} (${confirmTarget.row.code}) will be able to access stock levels again.`
            : undefined
        }
        confirmLabel={confirmTarget?.action === "revoke" ? "Revoke" : "Reinstate"}
        danger={confirmTarget?.action === "revoke"}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={async () => {
          if (!confirmTarget) return;
          if (confirmTarget.action === "revoke") {
            await revokeToken(confirmTarget.row.id);
          } else {
            await reinstateToken(confirmTarget.row.id);
          }
          setConfirmTarget(null);
        }}
      />

      <TokenDrawer token={selected} now={now} onClose={() => setSelected(null)} />
    </section>
  );
}
