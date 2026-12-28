"use server";

import { ObjectId } from "mongodb";
import { revalidatePath } from "next/cache";
import { getCollections } from "@/db";
import { getSession } from "@/lib/session";
import { fetchNotificationsPage, NotificationView } from "./_lib/notifications";

async function requireAdmin() {
  const session = await getSession();
  if (!session.adminId) {
    throw new Error("Not authorized");
  }
}

export async function loadMoreNotifications(view: NotificationView, cursor: Date) {
  await requireAdmin();
  return fetchNotificationsPage(view, cursor);
}

export async function markNotificationRead(notificationId: string) {
  await requireAdmin();
  const { notifications } = await getCollections();
  await notifications.updateOne({ _id: new ObjectId(notificationId) }, { $set: { readAt: new Date() } });
  revalidatePath("/admin");
}

export async function markAllNotificationsRead() {
  await requireAdmin();
  const { notifications } = await getCollections();
  await notifications.updateMany({ readAt: null }, { $set: { readAt: new Date() } });
  revalidatePath("/admin");
}

export async function revokeTokenFromNotification(notificationId: string, tokenId: string) {
  await requireAdmin();
  const { tokens, notifications } = await getCollections();
  await tokens.updateOne({ _id: new ObjectId(tokenId) }, { $set: { revokedAt: new Date() } });
  await notifications.updateOne({ _id: new ObjectId(notificationId) }, { $set: { readAt: new Date() } });
  revalidatePath("/admin");
}
