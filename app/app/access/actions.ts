"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { tokens } from "@/db/schema";

export interface ValidateCodeResult {
  ok: boolean;
  reason?: string;
  name?: string;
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
    return { ok: false, reason: "This code has been revoked." };
  }
  if (token.expiresAt.getTime() < Date.now()) {
    return { ok: false, reason: "This code has expired." };
  }

  return { ok: true, name: token.name };
}
