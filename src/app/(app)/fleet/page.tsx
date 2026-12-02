import { PagePlaceholder } from "@/components/page-placeholder";
import { requireUser } from "@/lib/session";

export default async function FleetPage() {
  await requireUser();
  return <PagePlaceholder href="/fleet" />;
}
