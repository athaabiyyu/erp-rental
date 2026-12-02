import { PagePlaceholder } from "@/components/page-placeholder";
import { requireUser } from "@/lib/session";

export default async function FinancePage() {
  await requireUser();
  return <PagePlaceholder href="/finance" />;
}
