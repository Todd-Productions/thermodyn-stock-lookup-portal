import { countDistinct, desc, eq, isNull, max } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { notifications, tokens, tokenUsageLog } from "@/db/schema";
import { getSession } from "@/lib/session";
import { signOutAdmin } from "./actions";
import { CopyableCode } from "./_components/copyable-code";
import { markNotificationRead } from "./notification-actions";
import { createToken, revokeToken } from "./token-actions";

export default async function AdminPage() {
  const session = await getSession();

  if (!session.adminId) {
    redirect("/admin/login");
  }

  const allTokens = await db.select().from(tokens).orderBy(desc(tokens.createdAt));
  const usageStats = await db
    .select({
      tokenId: tokenUsageLog.tokenId,
      distinctIps: countDistinct(tokenUsageLog.ip),
      lastUsedAt: max(tokenUsageLog.createdAt),
    })
    .from(tokenUsageLog)
    .where(eq(tokenUsageLog.success, true))
    .groupBy(tokenUsageLog.tokenId);
  const usageByToken = new Map(usageStats.map((u) => [u.tokenId, u]));

  const unreadNotifications = await db
    .select()
    .from(notifications)
    .where(isNull(notifications.readAt))
    .orderBy(desc(notifications.createdAt));

  // Server Component: runs once per request, not subject to client re-render purity concerns.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <div>
      <div className="flex h-11 items-center justify-end gap-4 border-b border-line px-4 sm:px-6">
        <Link href="/" className="text-sm text-primary hover:underline">
          Home
        </Link>
        <form action={signOutAdmin} className="flex">
          <button type="submit" className="text-sm text-primary hover:underline">
            Sign out
          </button>
        </form>
      </div>
      <header className="border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
          <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">Admin</h1>
          <p className="mt-1.5 text-muted">Logged in as {session.email}.</p>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
        <section>
          <h2 className="font-serif text-lg font-semibold">Notifications</h2>
          {unreadNotifications.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No new notifications.</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {unreadNotifications.map((n) => (
                <li
                  key={n.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3"
                >
                  <div>
                    <p className="text-sm text-foreground">{n.message}</p>
                    <p className="mt-0.5 text-xs text-muted">{n.createdAt.toLocaleString()}</p>
                  </div>
                  <form action={markNotificationRead.bind(null, n.id)}>
                    <button type="submit" className="cursor-pointer text-sm text-primary hover:underline">
                      Dismiss
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-8">
          <h2 className="font-serif text-lg font-semibold">Create access code</h2>
          <form action={createToken} className="mt-4 flex flex-wrap items-end gap-5">
            <label className="flex flex-col gap-2 text-sm text-muted">
              <span>Name</span>
              <input
                name="name"
                required
                placeholder="Company or contact name"
                className="min-h-11 min-w-56 rounded-lg border border-line bg-background px-3 text-base text-foreground"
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
              </select>
            </label>
            <button
              type="submit"
              className="min-h-11 rounded-lg bg-primary px-4 font-semibold text-primary-foreground"
            >
              Create
            </button>
          </form>
        </section>

        <section className="mt-10">
          <h2 className="font-serif text-lg font-semibold">Access codes</h2>
          {allTokens.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No access codes yet.</p>
          ) : (
            <table className="mt-4 w-full border-collapse text-sm">
              <thead>
                <tr>
                  <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">
                    Name
                  </th>
                  <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">
                    Code
                  </th>
                  <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">
                    Status
                  </th>
                  <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">
                    Expires
                  </th>
                  <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">
                    Uses
                  </th>
                  <th className="border-b border-line px-4 py-3 text-left text-xs font-medium text-muted">
                    Last used
                  </th>
                  <th className="border-b border-line" />
                </tr>
              </thead>
              <tbody>
                {allTokens.map((t) => {
                  const expired = t.expiresAt.getTime() < now;
                  const status = t.revokedAt ? "Revoked" : expired ? "Expired" : "Active";
                  const statusClass =
                    status === "Active" ? "text-success" : status === "Revoked" ? "text-danger" : "text-muted";
                  const usage = usageByToken.get(t.id);
                  const multipleIps = (usage?.distinctIps ?? 0) > 1;

                  return (
                    <tr key={t.id}>
                      <td className="border-b border-line px-4 py-3">{t.name}</td>
                      <td className="border-b border-line px-4 py-3">
                        <CopyableCode code={t.code} />
                      </td>
                      <td className={`border-b border-line px-4 py-3 ${statusClass}`}>{status}</td>
                      <td className="border-b border-line px-4 py-3 text-muted">
                        {t.expiresAt.toLocaleDateString()}
                      </td>
                      <td
                        className={`border-b border-line px-4 py-3 ${multipleIps ? "text-warning" : "text-muted"}`}
                      >
                        {usage ? `${usage.distinctIps} IP${usage.distinctIps === 1 ? "" : "s"}` : "—"}
                        {multipleIps && " ⚠"}
                      </td>
                      <td className="border-b border-line px-4 py-3 text-muted">
                        {usage?.lastUsedAt ? new Date(usage.lastUsedAt).toLocaleString() : "—"}
                      </td>
                      <td className="border-b border-line px-4 py-3 text-right">
                        {!t.revokedAt && (
                          <form action={revokeToken.bind(null, t.id)}>
                            <button type="submit" className="cursor-pointer text-sm text-danger hover:underline">
                              Revoke
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </div>
  );
}
