"use server";

import { ObjectId } from "mongodb";
import { headers } from "next/headers";
import { getCollections } from "@/db";
import { sendAlertEmail } from "@/lib/email";

export interface ValidateCodeResult {
  ok: boolean;
  reason?: string;
  name?: string;
}

async function flagNewLocation(
  tokenId: ObjectId,
  tokenName: string,
  ip: string,
  city: string | null,
  region: string | null,
  country: string | null
) {
  const { tokenUsageLog, notifications } = await getCollections();

  const mostRecentPrior = await tokenUsageLog
    .find({ tokenId, success: true })
    .sort({ createdAt: -1 })
    .limit(1)
    .toArray();

  const knownIps = await tokenUsageLog.distinct("ip", { tokenId, success: true });
  const seenIps = new Set(knownIps.filter((v): v is string => Boolean(v)));
  if (seenIps.size === 0 || seenIps.has(ip)) {
    return;
  }

  const previousIp = mostRecentPrior[0]?.ip ?? null;
  const previousLocation = mostRecentPrior[0]
    ? [mostRecentPrior[0].city, mostRecentPrior[0].region, mostRecentPrior[0].country].filter(Boolean).join(", ") || null
    : null;
  const previousAt = mostRecentPrior[0]?.createdAt ?? null;
  const location = [city, region, country].filter(Boolean).join(", ") || null;
  const message = `"${tokenName}" was used from a new location${location ? ` (${location})` : ""} — ${ip}.`;

  await notifications.insertOne({
    _id: new ObjectId(),
    type: "multi_ip",
    message,
    tokenId,
    newIp: ip,
    previousIp,
    location,
    previousLocation,
    previousAt,
    readAt: null,
    createdAt: new Date(),
  });

  await sendAlertEmail("Access code used from a new location", message);
}

async function logUsage(tokenId: ObjectId, tokenName: string, success: boolean) {
  const h = await headers();
  const forwardedFor = h.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
  const country = h.get("x-vercel-ip-country");
  const region = h.get("x-vercel-ip-country-region");
  const cityRaw = h.get("x-vercel-ip-city");
  const city = cityRaw ? decodeURIComponent(cityRaw) : null;
  const latRaw = h.get("x-vercel-ip-latitude");
  const lngRaw = h.get("x-vercel-ip-longitude");
  const lat = latRaw ? Number(latRaw) : null;
  const lng = lngRaw ? Number(lngRaw) : null;

  if (success && ip) {
    await flagNewLocation(tokenId, tokenName, ip, city, region, country);
  }

  const { tokenUsageLog } = await getCollections();
  await tokenUsageLog.insertOne({
    _id: new ObjectId(),
    tokenId,
    success,
    ip,
    country,
    region,
    city,
    lat: lat != null && Number.isFinite(lat) ? lat : null,
    lng: lng != null && Number.isFinite(lng) ? lng : null,
    userAgent: h.get("user-agent"),
    createdAt: new Date(),
  });
}

export async function validateCode(rawCode: string): Promise<ValidateCodeResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, reason: "Enter a code." };
  }

  const { tokens } = await getCollections();
  const token = await tokens.findOne({ code });

  if (!token) {
    return { ok: false, reason: "That code isn't recognized." };
  }
  if (token.revokedAt) {
    await logUsage(token._id, token.name, false);
    return { ok: false, reason: "This code has been revoked." };
  }
  if (token.expiresAt && token.expiresAt.getTime() < Date.now()) {
    await logUsage(token._id, token.name, false);
    return { ok: false, reason: "This code has expired." };
  }

  await logUsage(token._id, token.name, true);
  return { ok: true, name: token.name };
}
