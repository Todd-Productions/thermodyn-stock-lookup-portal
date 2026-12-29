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

// How far (in miles) a new IP has to be from every location we've already seen for a token
// before we treat it as a genuinely new location and notify. Keeps things like the same person
// switching between home wifi and mobile data in the same city from triggering a false alarm.
const TRIGGER_RADIUS_IN_MILES = 25;
const EARTH_RADIUS_IN_MILES = 3958.8;

function distanceInMiles(lat1: number, lng1: number, lat2: number, lng2: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_IN_MILES * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function flagNewLocation(
  tokenId: ObjectId,
  tokenName: string,
  ip: string,
  lat: number | null,
  lng: number | null,
  city: string | null,
  region: string | null,
  country: string | null
) {
  const { tokenUsageLog, notifications } = await getCollections();

  const priorSuccess = await tokenUsageLog.find({ tokenId, success: true }).sort({ createdAt: -1 }).toArray();
  if (priorSuccess.length === 0) {
    return;
  }

  const seenIps = new Set(priorSuccess.map((u) => u.ip).filter((v): v is string => Boolean(v)));
  if (seenIps.has(ip)) {
    return;
  }

  if (lat != null && lng != null) {
    const nearKnownLocation = priorSuccess.some(
      (u) => u.lat != null && u.lng != null && distanceInMiles(lat, lng, u.lat, u.lng) <= TRIGGER_RADIUS_IN_MILES
    );
    if (nearKnownLocation) {
      return;
    }
  }

  const mostRecentPrior = priorSuccess[0];
  const previousIp = mostRecentPrior?.ip ?? null;
  const previousLocation = mostRecentPrior
    ? [mostRecentPrior.city, mostRecentPrior.region, mostRecentPrior.country].filter(Boolean).join(", ") || null
    : null;
  const previousAt = mostRecentPrior?.createdAt ?? null;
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
    await flagNewLocation(
      tokenId,
      tokenName,
      ip,
      lat != null && Number.isFinite(lat) ? lat : null,
      lng != null && Number.isFinite(lng) ? lng : null,
      city,
      region,
      country
    );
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
