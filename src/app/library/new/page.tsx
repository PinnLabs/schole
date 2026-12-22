import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/require-owner";
import { createWork, parseWorkForm } from "@/lib/library";
import { WorkForm } from "../work-form";

async function save(form: FormData) {
  "use server";
  await requireOwner();
  const id = await createWork(parseWorkForm(form));
  redirect(`/library/${id}`);
}

export default async function NewWork() {
  await requireOwner();
  return (
    <main>
      <nav>
        <Link href="/library">Library</Link>
      </nav>
      <h1>Add work</h1>
      <WorkForm action={save} />
    </main>
  );
}
