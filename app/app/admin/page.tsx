import { countDistinct, desc, eq, isNull, max } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { notifications, tokens, tokenUsageLog } from "@/db/schema";
import { getSession } from "@/lib/session";
import { SiteHeader } from "../_components/site-header";
import { signOutAdmin } from "./actions";
import { AdminDashboard } from "./_components/admin-dashboard";

export default async function AdminPage(props: PageProps<"/admin">) {
  const session = await getSession();

  if (!session.adminId) {
    redirect("/admin/login");
  }

  const { tab } = await props.searchParams;
  const initialTab = tab === "notifications" ? "notifications" : "codes";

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

  const tokenRows = allTokens.map((t) => {
    const usage = usageByToken.get(t.id);
    return {
      id: t.id,
      name: t.name,
      code: t.code,
      expiresAt: t.expiresAt,
      revokedAt: t.revokedAt,
      distinctIps: usage?.distinctIps ?? 0,
      lastUsedAt: usage?.lastUsedAt ? new Date(usage.lastUsedAt) : null,
    };
  });

  const needsReview = await db
    .select({
      id: notifications.id,
      type: notifications.type,
      message: notifications.message,
      newIp: notifications.newIp,
      previousIp: notifications.previousIp,
      location: notifications.location,
      createdAt: notifications.createdAt,
      tokenId: notifications.tokenId,
      tokenName: tokens.name,
      tokenCode: tokens.code,
      tokenRevokedAt: tokens.revokedAt,
    })
    .from(notifications)
    .leftJoin(tokens, eq(notifications.tokenId, tokens.id))
    .where(isNull(notifications.readAt))
    .orderBy(desc(notifications.createdAt));

  // Server Component: runs once per request, not subject to client re-render purity concerns.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <div className="min-h-screen bg-soft">
      <SiteHeader
        tagline="Admin dashboard"
        adminEmail={session.email}
        unreadCount={needsReview.length}
        notificationsHref="/admin?tab=notifications"
        onSignOut={signOutAdmin}
        switchPageHref="/"
        switchPageLabel="Stock"
      />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
        <AdminDashboard initialTab={initialTab} tokenRows={tokenRows} now={now} needsReview={needsReview} />
      </main>
    </div>
  );
}
