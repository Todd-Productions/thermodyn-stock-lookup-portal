import { ObjectId } from "mongodb";
import { getCollections } from "@/db";

export interface TokenUsageRow {
  id: string;
  success: boolean;
  ip: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  userAgent: string | null;
  createdAt: Date;
}

export const TOKEN_USAGE_PAGE_SIZE = 25;

export async function fetchTokenUsagePage(
  tokenId: string,
  cursor: Date | null
): Promise<{ rows: TokenUsageRow[]; hasMore: boolean }> {
  const { tokenUsageLog } = await getCollections();

  const match: Record<string, unknown> = { tokenId: new ObjectId(tokenId) };
  if (cursor) {
    match.createdAt = { $lt: cursor };
  }

  const docs = await tokenUsageLog
    .find(match)
    .sort({ createdAt: -1 })
    .limit(TOKEN_USAGE_PAGE_SIZE + 1)
    .toArray();

  const hasMore = docs.length > TOKEN_USAGE_PAGE_SIZE;
  const rows = docs.slice(0, TOKEN_USAGE_PAGE_SIZE).map((d) => ({
    id: d._id.toHexString(),
    success: d.success,
    ip: d.ip,
    country: d.country,
    region: d.region,
    city: d.city,
    lat: d.lat,
    lng: d.lng,
    userAgent: d.userAgent,
    createdAt: d.createdAt,
  }));

  return { rows, hasMore };
}
