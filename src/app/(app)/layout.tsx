import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/session";
import { logoutAction } from "./actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Pemeriksaan login di server untuk semua halaman di dalam (app).
  const user = await requireUser();

  return (
    <AppShell user={{ name: user.name, username: user.username }} logoutAction={logoutAction}>
      {children}
    </AppShell>
  );
}
