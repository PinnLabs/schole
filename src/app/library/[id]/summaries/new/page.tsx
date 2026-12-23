import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/require-owner";
import { createSummary, parseSummary } from "@/lib/summaries";
import { SummaryForm } from "../../../summary-form";
async function save(id: string, form: FormData) {
  "use server";
  await requireOwner();
  const sid = await createSummary(id, parseSummary(form));
  redirect(`/library/${id}/summaries/${sid}`);
}
export default async function New({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOwner();
  const { id } = await params;
  return (
    <main>
      <h1>New summary</h1>
      <SummaryForm action={save.bind(null, id)} />
    </main>
  );
}
