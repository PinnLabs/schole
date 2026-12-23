import { notFound, redirect } from "next/navigation";
import { requireOwner } from "@/lib/require-owner";
import { getSummary, updateSummary, parseSummary } from "@/lib/summaries";
import { SummaryForm } from "../../../../summary-form";
async function save(id: string, sid: string, form: FormData) {
  "use server";
  await requireOwner();
  const old = await getSummary(sid);
  if (!old || old.workId !== id) notFound();
  await updateSummary(sid, parseSummary(form));
  redirect(`/library/${id}/summaries/${sid}`);
}
export default async function Edit({
  params,
}: {
  params: Promise<{ id: string; summaryId: string }>;
}) {
  await requireOwner();
  const { id, summaryId } = await params;
  const s = await getSummary(summaryId);
  if (!s || s.workId !== id) notFound();
  return (
    <main>
      <h1>Edit summary</h1>
      <SummaryForm value={s} action={save.bind(null, id, summaryId)} />
    </main>
  );
}
