import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { getCollections } from "@/db";
import { getSession } from "@/lib/session";
import { SiteHeader } from "../_components/site-header";
import { signOutAdmin } from "./actions";
import { AdminDashboard } from "./_components/admin-dashboard";
import { fetchNotificationsPage } from "./_lib/notifications";

interface UsageStat {
  _id: ObjectId;
  distinctIps: (string | null)[];
  lastUsedAt: Date;
}

export default async function AdminPage(props: PageProps<"/admin">) {
  const session = await getSession();

  if (!session.adminId) {
    redirect("/admin/login");
  }

  const { tab } = await props.searchParams;
  const initialTab = tab === "notifications" ? "notifications" : "codes";

  const { tokens, tokenUsageLog, notifications } = await getCollections();

  const unreadCount = await notifications.countDocuments({ readAt: null });
  const dismissedCount = await notifications.countDocuments({ readAt: { $ne: null } });

  const allTokens = await tokens.find({}).sort({ createdAt: -1 }).toArray();
  const usageStats = await tokenUsageLog
    .aggregate<UsageStat>([
      { $match: { success: true } },
      { $group: { _id: "$tokenId", distinctIps: { $addToSet: "$ip" }, lastUsedAt: { $max: "$createdAt" } } },
    ])
    .toArray();
  const usageByToken = new Map(usageStats.map((u) => [u._id.toHexString(), u]));

  const tokenRows = allTokens.map((t) => {
    const usage = usageByToken.get(t._id.toHexString());
    return {
      id: t._id.toHexString(),
      name: t.name,
      code: t.code,
      expiresAt: t.expiresAt,
      revokedAt: t.revokedAt,
      distinctIps: usage ? usage.distinctIps.filter(Boolean).length : 0,
      lastUsedAt: usage?.lastUsedAt ?? null,
    };
  });

  const [needsReview, dismissed] = await Promise.all([
    fetchNotificationsPage("needsReview", null),
    fetchNotificationsPage("dismissed", null),
  ]);

  // Server Component: runs once per request, not subject to client re-render purity concerns.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <div className="min-h-screen bg-soft">
      <SiteHeader
        tagline="Admin dashboard"
        adminEmail={session.email}
        unreadCount={unreadCount}
        notificationsHref="/admin?tab=notifications"
        onSignOut={signOutAdmin}
        switchPageHref="/"
        switchPageLabel="Stock"
      />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9">
        <AdminDashboard
          initialTab={initialTab}
          tokenRows={tokenRows}
          now={now}
          unreadCount={unreadCount}
          needsReview={needsReview.rows}
          needsReviewHasMore={needsReview.hasMore}
          dismissed={dismissed.rows}
          dismissedHasMore={dismissed.hasMore}
          dismissedCount={dismissedCount}
        />
      </main>
    </div>
  );
}
