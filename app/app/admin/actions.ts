"use server";

import { count, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getSession } from "@/lib/session";

export async function signOutAdmin() {
  const session = await getSession();
  session.destroy();
  redirect("/admin/login");
}

export interface AdminSessionStatus {
  isAdmin: boolean;
  email?: string;
  unreadCount?: number;
}

export async function checkAdminSession(): Promise<AdminSessionStatus> {
  const session = await getSession();
  if (!session.adminId) {
    return { isAdmin: false };
  }

  const [row] = await db.select({ unreadCount: count() }).from(notifications).where(isNull(notifications.readAt));

  return { isAdmin: true, email: session.email, unreadCount: row?.unreadCount ?? 0 };
}
