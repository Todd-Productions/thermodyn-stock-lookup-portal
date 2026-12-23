import { markNotificationRead, revokeTokenFromNotification } from "../notification-actions";

export interface NotificationRow {
  id: string;
  type: string;
  message: string;
  newIp: string | null;
  previousIp: string | null;
  location: string | null;
  createdAt: Date;
  tokenId: string | null;
  tokenName: string | null;
  tokenCode: string | null;
  tokenRevokedAt: Date | null;
}

export function NotificationCard({ notification: n }: { notification: NotificationRow }) {
  const title = n.type === "multi_ip" ? "Code used from a new location" : n.message;

  return (
    <div className="rounded-xl border border-warning/50 bg-background p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="flex items-center gap-2 font-semibold text-foreground">
          <WarningIcon className="h-4 w-4 shrink-0 text-warning" />
          {title}
        </h3>
        <p className="whitespace-nowrap text-sm text-muted">{n.createdAt.toLocaleString()}</p>
      </div>
      {n.tokenName && (
        <p className="mt-1 text-sm text-muted">
          {n.tokenName} · <span className="font-mono">{n.tokenCode}</span>
        </p>
      )}

      {n.type === "multi_ip" && (
        <div className="mt-4 grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 rounded-lg bg-soft p-4 text-sm">
          <span className="text-muted">New IP address</span>
          <span className="font-mono text-foreground">{n.newIp ?? "—"}</span>
          <span className="text-muted">Location</span>
          <span className="text-foreground">{n.location ?? "Unknown"}</span>
          <span className="text-muted">Previous IP</span>
          <span className="font-mono text-foreground">{n.previousIp ?? "—"}</span>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        {n.tokenId && !n.tokenRevokedAt && (
          <form action={revokeTokenFromNotification.bind(null, n.id, n.tokenId)}>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Revoke code
            </button>
          </form>
        )}
        <form action={markNotificationRead.bind(null, n.id)}>
          <button
            type="submit"
            className="cursor-pointer rounded-lg border border-line bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-soft"
          >
            Dismiss
          </button>
        </form>
      </div>
    </div>
  );
}

function WarningIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
      <path
        d="M10.3 3.9 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 9v4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 17h.01" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
