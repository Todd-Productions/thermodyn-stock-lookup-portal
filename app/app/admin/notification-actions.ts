"use server";

import { eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { notifications, tokens } from "@/db/schema";
import { getSession } from "@/lib/session";

async function requireAdmin() {
  const session = await getSession();
  if (!session.adminId) {
    throw new Error("Not authorized");
  }
}

export async function markNotificationRead(notificationId: string) {
  await requireAdmin();
  await db.update(notifications).set({ readAt: new Date() }).where(eq(notifications.id, notificationId));
  revalidatePath("/admin");
}

export async function markAllNotificationsRead() {
  await requireAdmin();
  await db.update(notifications).set({ readAt: new Date() }).where(isNull(notifications.readAt));
  revalidatePath("/admin");
}

export async function revokeTokenFromNotification(notificationId: string, tokenId: string) {
  await requireAdmin();
  await db.update(tokens).set({ revokedAt: new Date() }).where(eq(tokens.id, tokenId));
  await db.update(notifications).set({ readAt: new Date() }).where(eq(notifications.id, notificationId));
  revalidatePath("/admin");
}
