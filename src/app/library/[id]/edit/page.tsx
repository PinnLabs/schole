import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireOwner } from "@/lib/require-owner";
import { getWork, parseWorkForm, updateWork } from "@/lib/library";
import { WorkForm } from "../../work-form";

async function save(id: string, form: FormData) {
  "use server";
  await requireOwner();
  if (!(await updateWork(id, parseWorkForm(form)))) notFound();
  redirect(`/library/${id}`);
}

export default async function EditWork({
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
        <Link href={`/library/${id}`}>Back to work</Link>
      </nav>
      <h1>Edit {work.title}</h1>
      <WorkForm action={save.bind(null, id)} work={work} />
    </main>
  );
}
