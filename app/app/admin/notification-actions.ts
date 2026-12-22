"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { getSession } from "@/lib/session";

export async function markNotificationRead(notificationId: string) {
  const session = await getSession();
  if (!session.adminId) {
    throw new Error("Not authorized");
  }

  await db.update(notifications).set({ readAt: new Date() }).where(eq(notifications.id, notificationId));
  revalidatePath("/admin");
}
