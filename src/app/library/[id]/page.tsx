import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireOwner } from "@/lib/require-owner";
import { deleteWork, getWork } from "@/lib/library";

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
      <p>
        <Link href={`/library/${id}/edit`}>Edit</Link>
      </p>
      <form action={remove.bind(null, id)}>
        <button type="submit">Delete work</button>
      </form>
    </main>
  );
}
