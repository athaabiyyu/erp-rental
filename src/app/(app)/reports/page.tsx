import { PagePlaceholder } from "@/components/page-placeholder";
import { requireUser } from "@/lib/session";

export default async function ReportsPage() {
  await requireUser();
  return <PagePlaceholder href="/reports" />;
}
