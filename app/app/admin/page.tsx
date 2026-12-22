import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { signOutAdmin } from "./actions";

export default async function AdminPage() {
  const session = await getSession();

  if (!session.adminId) {
    redirect("/admin/login");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="font-serif text-2xl font-semibold">Admin</h1>
      <p className="mt-1.5 text-sm text-muted">Logged in as {session.email}.</p>
      <form action={signOutAdmin} className="mt-6">
        <button
          type="submit"
          className="min-h-11 rounded-lg border border-line bg-background px-4 font-medium text-foreground"
        >
          Sign out
        </button>
      </form>
    </main>
  );
}
