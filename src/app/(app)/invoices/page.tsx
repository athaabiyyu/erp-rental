import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";

export default async function InvoicesPage() {
  await requireUser();
  redirect("/invoices/quotations");
}