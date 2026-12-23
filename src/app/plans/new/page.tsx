import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/require-owner";
import { createPlan, parsePlanForm } from "@/lib/plans";
import { PlanForm } from "../plan-form";

async function save(form: FormData) {
  "use server";
  await requireOwner();
  const id = await createPlan(parsePlanForm(form));
  redirect(`/plans/${id}`);
}
export default async function NewPlan() {
  await requireOwner();
  return (
    <main>
      <nav>
        <Link href="/plans">Plans</Link>
      </nav>
      <h1>New study plan</h1>
      <PlanForm action={save} />
    </main>
  );
}
