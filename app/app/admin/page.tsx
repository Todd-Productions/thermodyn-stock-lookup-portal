import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { getCollections } from "@/db";
import { COLLECTIONS, Token } from "@/db/schema";
import { getSession } from "@/lib/session";
import { SiteHeader } from "../_components/site-header";
import { signOutAdmin } from "./actions";
import { AdminDashboard } from "./_components/admin-dashboard";

interface UsageStat {
  _id: ObjectId;
  distinctIps: (string | null)[];
  lastUsedAt: Date;
}

interface NotificationWithToken {
  _id: ObjectId;
  type: string;
  message: string;
  newIp: string | null;
  previousIp: string | null;
  location: string | null;
  createdAt: Date;
  tokenId: ObjectId | null;
  token: Pick<Token, "name" | "code" | "revokedAt"> | null;
}

export default async function AdminPage(props: PageProps<"/admin">) {
  const session = await getSession();

  if (!session.adminId) {
    redirect("/admin/login");
  }

  const { tab } = await props.searchParams;
  const initialTab = tab === "notifications" ? "notifications" : "codes";

  const { tokens, tokenUsageLog, notifications } = await getCollections();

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

  const needsReviewDocs = await notifications
    .aggregate<NotificationWithToken>([
      { $match: { readAt: null } },
      { $sort: { createdAt: -1 } },
      { $lookup: { from: COLLECTIONS.tokens, localField: "tokenId", foreignField: "_id", as: "token" } },
      { $unwind: { path: "$token", preserveNullAndEmptyArrays: true } },
    ])
    .toArray();

  const needsReview = needsReviewDocs.map((n) => ({
    id: n._id.toHexString(),
    type: n.type,
    message: n.message,
    newIp: n.newIp,
    previousIp: n.previousIp,
    location: n.location,
    createdAt: n.createdAt,
    tokenId: n.tokenId ? n.tokenId.toHexString() : null,
    tokenName: n.token?.name ?? null,
    tokenCode: n.token?.code ?? null,
    tokenRevokedAt: n.token?.revokedAt ?? null,
  }));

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
