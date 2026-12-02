import { PagePlaceholder } from "@/components/page-placeholder";
import { requireUser } from "@/lib/session";

export default async function InvoicesPage() {
  await requireUser();
  return <PagePlaceholder href="/invoices" />;
}
