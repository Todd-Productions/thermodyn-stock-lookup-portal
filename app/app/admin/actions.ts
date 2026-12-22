"use server";

import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

export async function signOutAdmin() {
  const session = await getSession();
  session.destroy();
  redirect("/admin/login");
}

export interface AdminSessionStatus {
  isAdmin: boolean;
  email?: string;
}

export async function checkAdminSession(): Promise<AdminSessionStatus> {
  const session = await getSession();
  if (!session.adminId) {
    return { isAdmin: false };
  }
  return { isAdmin: true, email: session.email };
}
