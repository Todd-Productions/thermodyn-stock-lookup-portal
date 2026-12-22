"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { tokens, tokenUsageLog } from "@/db/schema";

export interface ValidateCodeResult {
  ok: boolean;
  reason?: string;
  name?: string;
}

async function logUsage(tokenId: string, success: boolean) {
  const h = await headers();
  const forwardedFor = h.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
  const country = h.get("x-vercel-ip-country");
  const region = h.get("x-vercel-ip-country-region");
  const city = h.get("x-vercel-ip-city");

  await db.insert(tokenUsageLog).values({
    tokenId,
    success,
    ip,
    country,
    region,
    city: city ? decodeURIComponent(city) : null,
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
    await logUsage(token.id, false);
    return { ok: false, reason: "This code has been revoked." };
  }
  if (token.expiresAt.getTime() < Date.now()) {
    await logUsage(token.id, false);
    return { ok: false, reason: "This code has expired." };
  }

  await logUsage(token.id, true);
  return { ok: true, name: token.name };
}
