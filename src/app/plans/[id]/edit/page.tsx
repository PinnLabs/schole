import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireOwner } from "@/lib/require-owner";
import { getPlan, parsePlanForm, updatePlan } from "@/lib/plans";
import { PlanForm } from "../../plan-form";

async function save(id: string, form: FormData) {
  "use server";
  await requireOwner();
  if (!(await updatePlan(id, parsePlanForm(form)))) notFound();
  redirect(`/plans/${id}`);
}
export default async function EditPlan({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOwner();
  const { id } = await params;
  const plan = await getPlan(id);
  if (!plan) notFound();
  return (
    <main>
      <nav>
        <Link href={`/plans/${id}`}>Back to plan</Link>
      </nav>
      <h1>Edit {plan.title}</h1>
      <PlanForm action={save.bind(null, id)} plan={plan} />
    </main>
  );
}
