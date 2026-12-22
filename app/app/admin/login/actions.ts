"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { getSession } from "@/lib/session";

export interface LoginResult {
  ok: boolean;
  reason?: string;
}

export async function login(email: string, password: string): Promise<LoginResult> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    return { ok: false, reason: "Enter your email and password." };
  }

  const [admin] = await db.select().from(admins).where(eq(admins.email, normalizedEmail)).limit(1);

  if (!admin) {
    return { ok: false, reason: "Incorrect email or password." };
  }

  const matches = await bcrypt.compare(password, admin.passwordHash);
  if (!matches) {
    return { ok: false, reason: "Incorrect email or password." };
  }

  const session = await getSession();
  session.adminId = admin.id;
  session.email = admin.email;
  await session.save();

  return { ok: true };
}
