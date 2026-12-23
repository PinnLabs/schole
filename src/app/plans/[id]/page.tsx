import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireOwner } from "@/lib/require-owner";
import {
  addPlanItem,
  archivePlan,
  getPlan,
  listAvailableWorks,
  movePlanItem,
  parseItemForm,
  removePlanItem,
  updatePlanItem,
} from "@/lib/plans";

async function add(id: string, form: FormData) {
  "use server";
  await requireOwner();
  if (!(await addPlanItem(id, parseItemForm(form)))) notFound();
  redirect(`/plans/${id}`);
}
async function remove(id: string, itemId: string) {
  "use server";
  await requireOwner();
  await removePlanItem(id, itemId);
  redirect(`/plans/${id}`);
}
async function updateItem(id: string, itemId: string, form: FormData) {
  "use server";
  await requireOwner();
  const text = (key: string) => String(form.get(key) ?? "").trim() || null;
  if (
    !(await updatePlanItem(id, itemId, {
      plannedStartDate: text("plannedStartDate"),
      plannedEndDate: text("plannedEndDate"),
      notes: text("notes"),
    }))
  )
    notFound();
  redirect(`/plans/${id}`);
}
async function move(id: string, itemId: string, direction: "up" | "down") {
  "use server";
  await requireOwner();
  await movePlanItem(id, itemId, direction);
  redirect(`/plans/${id}`);
}
async function archive(id: string) {
  "use server";
  await requireOwner();
  if (!(await archivePlan(id))) notFound();
  redirect(`/plans/${id}`);
}
export default async function PlanDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireOwner();
  const { id } = await params;
  const plan = await getPlan(id);
  if (!plan) notFound();
  const availableWorks = await listAvailableWorks(id);
  return (
    <main>
      <nav>
        <Link href="/plans">Plans</Link>
      </nav>
      <h1>{plan.title}</h1>
      {plan.description && <p>{plan.description}</p>}
      <dl>
        <dt>Dates</dt>
        <dd>
          {plan.startDate} to {plan.endDate}
        </dd>
        <dt>Daily study minutes</dt>
        <dd>{plan.dailyMinutes}</dd>
        <dt>Available study days</dt>
        <dd>{plan.availableDays}</dd>
        <dt>Total planned study hours</dt>
        <dd>{plan.plannedHours}</dd>
        <dt>Status</dt>
        <dd>{plan.status}</dd>
      </dl>
      <p>
        <Link href={`/plans/${id}/edit`}>Edit plan</Link>
      </p>
      {plan.status !== "archived" && (
        <form action={archive.bind(null, id)}>
          <button type="submit">Archive plan</button>
        </form>
      )}
      <h2>Planned works</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Order</th>
            <th scope="col">Work</th>
            <th scope="col">Dates</th>
            <th scope="col">Notes</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {plan.items.map((item, index) => (
            <tr key={item.id}>
              <td>{item.studyOrder}</td>
              <td>
                <Link href={`/library/${item.workId}`}>{item.title}</Link>
              </td>
              <td>
                {item.plannedStartDate ?? "—"} to {item.plannedEndDate ?? "—"}
              </td>
              <td>{item.notes ?? ""}</td>
              <td>
                <form action={updateItem.bind(null, id, item.id)}>
                  <label>
                    Start{" "}
                    <input
                      name="plannedStartDate"
                      type="date"
                      defaultValue={item.plannedStartDate ?? ""}
                    />
                  </label>
                  <label>
                    End{" "}
                    <input
                      name="plannedEndDate"
                      type="date"
                      defaultValue={item.plannedEndDate ?? ""}
                    />
                  </label>
                  <label>
                    Notes{" "}
                    <input
                      name="notes"
                      defaultValue={item.notes ?? ""}
                      maxLength={5000}
                    />
                  </label>
                  <button type="submit">Save item</button>
                </form>
                {index > 0 && (
                  <form action={move.bind(null, id, item.id, "up")}>
                    <button type="submit">Move up</button>
                  </form>
                )}
                {index < plan.items.length - 1 && (
                  <form action={move.bind(null, id, item.id, "down")}>
                    <button type="submit">Move down</button>
                  </form>
                )}
                <form action={remove.bind(null, id, item.id)}>
                  <button type="submit">Remove from plan</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Add library work</h2>
      {availableWorks.length ? (
        <form action={add.bind(null, id)}>
          <p>
            <label>
              Work{" "}
              <select name="workId" required>
                {availableWorks.map((work) => (
                  <option key={work.id} value={work.id}>
                    {work.title}
                  </option>
                ))}
              </select>
            </label>
          </p>
          <p>
            <label>
              Planned start date <input name="plannedStartDate" type="date" />
            </label>
          </p>
          <p>
            <label>
              Planned end date <input name="plannedEndDate" type="date" />
            </label>
          </p>
          <p>
            <label>
              Study notes <textarea name="notes" maxLength={5000} />
            </label>
          </p>
          <button type="submit">Add work</button>
        </form>
      ) : (
        <p>
          No available library works.{" "}
          <Link href="/library/new">Add a library work</Link>.
        </p>
      )}
    </main>
  );
}
