import { studyPlanStatus } from "@/db/schema";
import type { getPlan } from "@/lib/plans";

type Plan = NonNullable<Awaited<ReturnType<typeof getPlan>>>;
export function PlanForm({
  action,
  plan,
}: {
  action: (form: FormData) => Promise<void>;
  plan?: Plan;
}) {
  return (
    <form action={action}>
      <p>
        <label>
          Title{" "}
          <input
            name="title"
            required
            maxLength={500}
            defaultValue={plan?.title}
          />
        </label>
      </p>
      <p>
        <label>
          Description{" "}
          <textarea
            name="description"
            maxLength={5000}
            defaultValue={plan?.description ?? ""}
          />
        </label>
      </p>
      <p>
        <label>
          Start date{" "}
          <input
            name="startDate"
            type="date"
            required
            defaultValue={plan?.startDate}
          />
        </label>
      </p>
      <p>
        <label>
          End date{" "}
          <input
            name="endDate"
            type="date"
            required
            defaultValue={plan?.endDate}
          />
        </label>
      </p>
      <p>
        <label>
          Daily study minutes{" "}
          <input
            name="dailyMinutes"
            type="number"
            min="1"
            max="1440"
            step="1"
            required
            defaultValue={plan?.dailyMinutes ?? 60}
          />
        </label>
      </p>
      <p>
        <label>
          Status{" "}
          <select name="status" defaultValue={plan?.status ?? "draft"}>
            {studyPlanStatus.enumValues.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </p>
      <button type="submit">Save plan</button>
    </form>
  );
}
