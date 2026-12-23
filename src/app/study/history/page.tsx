import Link from "next/link";
import { requireOwner } from "@/lib/require-owner";
import { studyHistory } from "@/lib/study";
function duration(s: number) {
  return Math.floor(s / 60) + " min " + (s % 60) + " s";
}
export default async function History() {
  await requireOwner();
  const rows = await studyHistory();
  const totals = new Map<string, number>();
  for (const row of rows)
    totals.set(row.day, (totals.get(row.day) ?? 0) + row.seconds);
  return (
    <main>
      <h1>Study history</h1>
      <Link href="/study">Study</Link>
      <h2>Daily totals</h2>
      <ul>
        {Array.from(totals, ([day, s]) => (
          <li key={day}>
            {day}: {duration(s)}
          </li>
        ))}
      </ul>
      <h2>Sessions</h2>
      {rows.length ? (
        <table>
          <thead>
            <tr>
              {["Date", "Work", "Plan", "Duration", "Status"].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.day}</td>
                <td>{r.title}</td>
                <td>{r.plan ?? "—"}</td>
                <td>{duration(r.seconds)}</td>
                <td>{r.state}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No recorded sessions.</p>
      )}
    </main>
  );
}
