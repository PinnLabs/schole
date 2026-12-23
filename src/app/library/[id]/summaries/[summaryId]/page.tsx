import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireOwner } from "@/lib/require-owner";
import { deleteSummary, getSummary } from "@/lib/summaries";
async function remove(id: string, summaryId: string) {
  "use server";
  await requireOwner();
  const s = await getSummary(summaryId);
  if (!s || s.workId !== id) notFound();
  await deleteSummary(summaryId);
  redirect(`/library/${id}`);
}
export default async function Summary({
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
      <Link href={`/library/${id}`}>Work</Link>
      <h1>{s.title}</h1>
      <p>
        {s.level}
        {s.chapter ? " · " + s.chapter : ""}
      </p>
      <pre>{s.content}</pre>
      <Link href={`/library/${id}/summaries/${summaryId}/edit`}>Edit</Link>
      <form action={remove.bind(null, id, summaryId)}>
        <button>Delete summary</button>
      </form>
    </main>
  );
}
