import { summariesForWork } from "@/lib/summaries";
import { db } from "@/db";
import { ProgressFields } from "../progress-fields";
import { summary, progressHistory, recordProgress } from "@/lib/progress";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireOwner } from "@/lib/require-owner";
import { deleteWork, getWork } from "@/lib/library";

async function save(id: string, form: FormData) {
  "use server";
  await requireOwner();
  await db.transaction((tx) => recordProgress(tx, id, form));
  redirect("/library/" + id);
}
async function remove(id: string) {
  "use server";
  await requireOwner();
  await deleteWork(id);
  redirect("/library");
}

export default async function WorkDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOwner();
  const { id } = await params;
  const work = await getWork(id);
  if (!work) notFound();
  const entries = await progressHistory(id);
  const summaryRows = await summariesForWork(id);
  return (
    <main>
      <nav>
        <Link href="/library">Library</Link>
      </nav>
      <h1>{work.title}</h1>
      {work.description && <p>{work.description}</p>}
      <dl>
        <dt>Authors</dt>
        <dd>
          {work.authors.map((author) => author.name).join(", ") || "None"}
        </dd>
        <dt>Type</dt>
        <dd>{work.type}</dd>
        <dt>Category</dt>
        <dd>{work.category.replaceAll("_", " ")}</dd>
        <dt>Source</dt>
        <dd>{work.source.replaceAll("_", " ")}</dd>
        <dt>Status</dt>
        <dd>{work.status.replaceAll("_", " ")}</dd>
        <dt>Owned</dt>
        <dd>{work.owned ? "Yes" : "No"}</dd>
        {work.totalPages && (
          <>
            <dt>Total pages</dt>
            <dd>{work.totalPages}</dd>
          </>
        )}
      </dl>
      <h2>Progress</h2>
      <p>{summary(work, entries[0])}</p>
      <form action={save.bind(null, id)}>
        <ProgressFields work={work} entry={entries[0]} />
        <button>Save progress</button>
      </form>
      <details>
        <summary>Progress history</summary>
        <ol>
          {entries.map((e) => (
            <li key={e.id}>
              {e.recordedAt.toISOString()} ·{" "}
              {e.percent === null
                ? "Page " + e.page + ", chapters completed: " + e.chapters
                : e.percent + "%"}
              {e.sessionId ? " · Study session" : ""}
            </li>
          ))}
        </ol>
      </details>
      <h2>Summaries</h2>
      <p>
        <Link href={`/library/${id}/summaries/new`}>New summary</Link>
      </p>
      <ul>
        {summaryRows.map((s) => (
          <li key={s.id}>
            <Link href={`/library/${id}/summaries/${s.id}`}>{s.title}</Link>
          </li>
        ))}
      </ul>
      <p>
        <Link href={`/library/${id}/edit`}>Edit</Link>
      </p>
      <form action={remove.bind(null, id)}>
        <button type="submit">Delete work</button>
      </form>
    </main>
  );
}
