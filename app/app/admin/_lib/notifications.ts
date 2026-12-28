import { ObjectId } from "mongodb";
import { getCollections } from "@/db";
import { COLLECTIONS, Token } from "@/db/schema";

export interface NotificationRow {
  id: string;
  type: string;
  message: string;
  newIp: string | null;
  previousIp: string | null;
  location: string | null;
  previousLocation: string | null;
  previousAt: Date | null;
  createdAt: Date;
  readAt: Date | null;
  tokenId: string | null;
  tokenName: string | null;
  tokenCode: string | null;
  tokenRevokedAt: Date | null;
}

interface NotificationWithToken {
  _id: ObjectId;
  type: string;
  message: string;
  newIp: string | null;
  previousIp: string | null;
  location: string | null;
  previousLocation: string | null;
  previousAt: Date | null;
  createdAt: Date;
  readAt: Date | null;
  tokenId: ObjectId | null;
  token: Pick<Token, "name" | "code" | "revokedAt"> | null;
}

export type NotificationView = "needsReview" | "dismissed";

export const NOTIFICATIONS_PAGE_SIZE = 15;

function toRow(n: NotificationWithToken): NotificationRow {
  return {
    id: n._id.toHexString(),
    type: n.type,
    message: n.message,
    newIp: n.newIp,
    previousIp: n.previousIp,
    location: n.location,
    previousLocation: n.previousLocation ?? null,
    previousAt: n.previousAt ?? null,
    createdAt: n.createdAt,
    readAt: n.readAt,
    tokenId: n.tokenId ? n.tokenId.toHexString() : null,
    tokenName: n.token?.name ?? null,
    tokenCode: n.token?.code ?? null,
    tokenRevokedAt: n.token?.revokedAt ?? null,
  };
}

// Newest first either way: "needsReview" sorts by when the notification was triggered,
// "dismissed" sorts by when it was actually dismissed (not when it was originally triggered).
export async function fetchNotificationsPage(
  view: NotificationView,
  cursor: Date | null
): Promise<{ rows: NotificationRow[]; hasMore: boolean }> {
  const { notifications } = await getCollections();

  const sortField = view === "needsReview" ? "createdAt" : "readAt";
  const match: Record<string, unknown> = view === "needsReview" ? { readAt: null } : { readAt: { $ne: null } };
  if (cursor) {
    match[sortField] = { ...(match[sortField] as object | undefined), $lt: cursor };
  }

  const docs = await notifications
    .aggregate<NotificationWithToken>([
      { $match: match },
      { $sort: { [sortField]: -1 } },
      { $limit: NOTIFICATIONS_PAGE_SIZE + 1 },
      { $lookup: { from: COLLECTIONS.tokens, localField: "tokenId", foreignField: "_id", as: "token" } },
      { $unwind: { path: "$token", preserveNullAndEmptyArrays: true } },
    ])
    .toArray();

  const hasMore = docs.length > NOTIFICATIONS_PAGE_SIZE;
  return { rows: docs.slice(0, NOTIFICATIONS_PAGE_SIZE).map(toRow), hasMore };
}
