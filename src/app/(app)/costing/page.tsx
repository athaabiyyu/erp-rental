import { PagePlaceholder } from "@/components/page-placeholder";
import { requireUser } from "@/lib/session";

export default async function CostingPage() {
  await requireUser();
  return <PagePlaceholder href="/costing" />;
}
