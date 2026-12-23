import Link from "next/link";
import { requireOwner } from "@/lib/require-owner";
import { listPlans, planningView } from "@/lib/plans";

export const dynamic = "force-dynamic";
type Search = { view?: string; year?: string; month?: string };
export default async function Plans({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  await requireOwner();
  const params = await searchParams;
  const plans = await listPlans();
  const now = new Date();
  const requestedYear = Number(params.year ?? now.getUTCFullYear());
  const requestedMonth = Number(params.month ?? now.getUTCMonth() + 1);
  const year =
    Number.isInteger(requestedYear) &&
    requestedYear >= 1000 &&
    requestedYear <= 9999
      ? requestedYear
      : now.getUTCFullYear();
  const month =
    Number.isInteger(requestedMonth) &&
    requestedMonth >= 1 &&
    requestedMonth <= 12
      ? requestedMonth
      : now.getUTCMonth() + 1;
  const view = params.view === "annual" ? "annual" : "monthly";
  const period = await planningView(
    year,
    view === "monthly" ? month : undefined,
  );
  return (
    <main>
      <h1>Study plans</h1>
      <nav>
        <Link href="/dashboard">Dashboard</Link> ·{" "}
        <Link href="/plans/new">New plan</Link>
      </nav>
      <h2>All plans</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Title</th>
            <th scope="col">Dates</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {plans.map((plan) => (
            <tr key={plan.id}>
              <td>
                <Link href={`/plans/${plan.id}`}>{plan.title}</Link>
              </td>
              <td>
                {plan.startDate} to {plan.endDate}
              </td>
              <td>{plan.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!plans.length && <p>No plans yet.</p>}
      <h2>{view === "annual" ? "Annual" : "Monthly"} view</h2>
      <form method="get" action="/plans">
        <label>
          View{" "}
          <select name="view" defaultValue={view}>
            <option value="monthly">Monthly</option>
            <option value="annual">Annual</option>
          </select>
        </label>
        <label>
          Year{" "}
          <input
            name="year"
            type="number"
            min="1000"
            max="9999"
            required
            defaultValue={year}
          />
        </label>
        <label>
          Month{" "}
          <input
            name="month"
            type="number"
            min="1"
            max="12"
            defaultValue={month}
          />
        </label>
        <button type="submit">Show</button>
      </form>
      <p>
        {period.start} to {period.end}
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Plan</th>
            <th scope="col">Available study days</th>
            <th scope="col">Planned hours</th>
          </tr>
        </thead>
        <tbody>
          {period.plans.map((plan) => (
            <tr key={plan.id}>
              <td>
                <Link href={`/plans/${plan.id}`}>{plan.title}</Link>
              </td>
              <td>{plan.availableDays}</td>
              <td>{plan.plannedHours}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Scheduled works</h3>
      <table>
        <thead>
          <tr>
            <th scope="col">Plan</th>
            <th scope="col">Work</th>
            <th scope="col">Planned dates</th>
          </tr>
        </thead>
        <tbody>
          {period.items.map((item) => (
            <tr key={item.itemId}>
              <td>
                <Link href={`/plans/${item.planId}`}>{item.planTitle}</Link>
              </td>
              <td>{item.workTitle}</td>
              <td>
                {item.plannedStartDate ?? "Plan start"} to{" "}
                {item.plannedEndDate ?? "Plan end"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!period.items.length && <p>No works scheduled for this period.</p>}
    </main>
  );
}
