"use server";

import { randomBytes } from "crypto";
import { MongoServerError, ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { getCollections } from "@/db";
import { getSession } from "@/lib/session";
import { fetchTokenUsagePage } from "./_lib/token-usage";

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

export interface CreateTokenResult {
  ok: boolean;
  reason?: string;
}

export async function createToken(formData: FormData): Promise<CreateTokenResult> {
  const session = await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const daysRaw = String(formData.get("days") ?? "7");
  const customCode = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase();

  if (!name) {
    return { ok: false, reason: "Enter a company or contact name." };
  }

  let expiresAt: Date | null;
  if (daysRaw === "never") {
    expiresAt = null;
  } else {
    const days = Number(daysRaw);
    if (!Number.isFinite(days) || days <= 0) {
      return { ok: false, reason: "Choose a valid expiration." };
    }
    expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  const { tokens } = await getCollections();
  try {
    await tokens.insertOne({
      _id: new ObjectId(),
      name,
      code: customCode || generateCode(),
      expiresAt,
      revokedAt: null,
      createdBy: new ObjectId(session.adminId),
      createdAt: new Date(),
    });
  } catch (err) {
    if (!(err instanceof MongoServerError) || err.code !== 11000) {
      throw err;
    }
    return {
      ok: false,
      reason: customCode ? `Code "${customCode}" is already in use.` : "That code is already in use.",
    };
  }

  revalidatePath("/admin");
  return { ok: true };
}

export async function revokeToken(tokenId: string) {
  await requireAdmin();
  const { tokens } = await getCollections();
  await tokens.updateOne({ _id: new ObjectId(tokenId) }, { $set: { revokedAt: new Date() } });
  revalidatePath("/admin");
}

export async function reinstateToken(tokenId: string) {
  await requireAdmin();
  const { tokens } = await getCollections();
  await tokens.updateOne({ _id: new ObjectId(tokenId) }, { $set: { revokedAt: null } });
  revalidatePath("/admin");
}

export async function getTokenUsage(tokenId: string, cursor: Date | null) {
  await requireAdmin();
  return fetchTokenUsagePage(tokenId, cursor);
}
