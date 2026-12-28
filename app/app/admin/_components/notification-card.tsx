import { NotificationRow } from "../_lib/notifications";

export type { NotificationRow };

export function NotificationCard({
  notification: n,
  dismissed = false,
  onOpen,
}: {
  notification: NotificationRow;
  dismissed?: boolean;
  onOpen: () => void;
}) {
  const title = n.type === "multi_ip" ? "Code used from a new location" : n.message;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex w-full cursor-pointer flex-wrap items-start justify-between gap-3 rounded-xl border bg-background p-5 text-left shadow-sm hover:bg-soft ${
        dismissed ? "border-line" : "border-warning/50"
      }`}
    >
      <div>
        <h3 className="flex items-center gap-2 font-semibold text-foreground">
          <WarningIcon className={`h-4 w-4 shrink-0 ${dismissed ? "text-muted" : "text-warning"}`} />
          {title}
        </h3>
        {n.tokenName && (
          <p className="mt-1 text-sm text-muted">
            {n.tokenName} · <span className="font-mono">{n.tokenCode}</span>
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <p className="whitespace-nowrap text-sm text-muted">{n.createdAt.toLocaleString()}</p>
        <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted" />
      </div>
    </button>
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

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}>
      <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
