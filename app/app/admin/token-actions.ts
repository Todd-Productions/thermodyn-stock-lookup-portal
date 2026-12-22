"use server";

import { randomBytes } from "crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { tokens } from "@/db/schema";
import { getSession } from "@/lib/session";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I, avoids ambiguity

function generateCode(length = 8): string {
  const bytes = randomBytes(length);
  let code = "";
  for (let i = 0; i < length; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

async function requireAdmin() {
  const session = await getSession();
  if (!session.adminId) {
    throw new Error("Not authorized");
  }
  return session;
}

export async function createToken(formData: FormData) {
  const session = await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const days = Number(formData.get("days") ?? 7);

  if (!name || !Number.isFinite(days) || days <= 0) {
    return;
  }

  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  await db.insert(tokens).values({
    name,
    code: generateCode(),
    expiresAt,
    createdBy: session.adminId,
  });

  revalidatePath("/admin");
}

export async function revokeToken(tokenId: string) {
  await requireAdmin();
  await db.update(tokens).set({ revokedAt: new Date() }).where(eq(tokens.id, tokenId));
  revalidatePath("/admin");
}
