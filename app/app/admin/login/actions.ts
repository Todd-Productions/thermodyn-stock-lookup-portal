"use server";

import bcrypt from "bcryptjs";
import { getCollections } from "@/db";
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

  const { admins } = await getCollections();
  const admin = await admins.findOne({ email: normalizedEmail });

  if (!admin) {
    return { ok: false, reason: "Incorrect email or password." };
  }

  const matches = await bcrypt.compare(password, admin.passwordHash);
  if (!matches) {
    return { ok: false, reason: "Incorrect email or password." };
  }

  const session = await getSession();
  session.adminId = admin._id.toHexString();
  session.email = admin.email;
  await session.save();

  return { ok: true };
}
