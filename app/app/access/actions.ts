"use server";

import { and, desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { notifications, tokens, tokenUsageLog } from "@/db/schema";
import { sendAlertEmail } from "@/lib/email";

export interface ValidateCodeResult {
  ok: boolean;
  reason?: string;
  name?: string;
}

async function flagNewLocation(
  tokenId: string,
  tokenName: string,
  ip: string,
  city: string | null,
  region: string | null,
  country: string | null
) {
  const priorLogs = await db
    .select({ ip: tokenUsageLog.ip })
    .from(tokenUsageLog)
    .where(and(eq(tokenUsageLog.tokenId, tokenId), eq(tokenUsageLog.success, true)))
    .orderBy(desc(tokenUsageLog.createdAt))
    .limit(1);

  const knownIps = await db
    .selectDistinct({ ip: tokenUsageLog.ip })
    .from(tokenUsageLog)
    .where(and(eq(tokenUsageLog.tokenId, tokenId), eq(tokenUsageLog.success, true)));

  const seenIps = new Set(knownIps.map((r) => r.ip).filter((v): v is string => Boolean(v)));
  if (seenIps.size === 0 || seenIps.has(ip)) {
    return;
  }

  const previousIp = priorLogs[0]?.ip ?? null;
  const location = [city, region, country].filter(Boolean).join(", ") || null;
  const message = `"${tokenName}" was used from a new location${location ? ` (${location})` : ""} — ${ip}.`;

  await db.insert(notifications).values({
    type: "multi_ip",
    message,
    tokenId,
    newIp: ip,
    previousIp,
    location,
  });

  await sendAlertEmail("Access code used from a new location", message);
}

async function logUsage(tokenId: string, tokenName: string, success: boolean) {
  const h = await headers();
  const forwardedFor = h.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
  const country = h.get("x-vercel-ip-country");
  const region = h.get("x-vercel-ip-country-region");
  const cityRaw = h.get("x-vercel-ip-city");
  const city = cityRaw ? decodeURIComponent(cityRaw) : null;

  if (success && ip) {
    await flagNewLocation(tokenId, tokenName, ip, city, region, country);
  }

  await db.insert(tokenUsageLog).values({
    tokenId,
    success,
    ip,
    country,
    region,
    city,
    userAgent: h.get("user-agent"),
  });
}

export async function validateCode(rawCode: string): Promise<ValidateCodeResult> {
  const code = rawCode.trim();
  if (!code) {
    return { ok: false, reason: "Enter a code." };
  }

  const [token] = await db.select().from(tokens).where(eq(tokens.code, code)).limit(1);

  if (!token) {
    return { ok: false, reason: "That code isn't recognized." };
  }
  if (token.revokedAt) {
    await logUsage(token.id, token.name, false);
    return { ok: false, reason: "This code has been revoked." };
  }
  if (token.expiresAt && token.expiresAt.getTime() < Date.now()) {
    await logUsage(token.id, token.name, false);
    return { ok: false, reason: "This code has expired." };
  }

  await logUsage(token.id, token.name, true);
  return { ok: true, name: token.name };
}
