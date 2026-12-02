import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/**
 * Wajib dipanggil di setiap halaman, Server Action, dan Route Handler yang
 * memerlukan login. Pemeriksaan ini terjadi di server, bukan hanya di UI.
 */
export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  return session.user;
}
