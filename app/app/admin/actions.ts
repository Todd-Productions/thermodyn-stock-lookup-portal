"use server";

import { redirect } from "next/navigation";
import { getCollections } from "@/db";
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

  const { notifications } = await getCollections();
  const unreadCount = await notifications.countDocuments({ readAt: null });

  return { isAdmin: true, email: session.email, unreadCount };
}
