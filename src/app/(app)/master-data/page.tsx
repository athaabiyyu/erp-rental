import { PagePlaceholder } from "@/components/page-placeholder";
import { requireUser } from "@/lib/session";

export default async function MasterDataPage() {
  await requireUser();
  return <PagePlaceholder href="/master-data" />;
}
