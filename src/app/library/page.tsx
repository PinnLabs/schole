import { summary } from "@/lib/progress";
import Link from "next/link";
import { requireOwner } from "@/lib/require-owner";
import { listWorks } from "@/lib/library";
import { workCategory, workSource, workStatus, workType } from "@/db/schema";

export const dynamic = "force-dynamic";
type Params = {
  q?: string;
  category?: string;
  type?: string;
  source?: string;
  status?: string;
  owned?: string;
};

export default async function Library({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  await requireOwner();
  const filters = await searchParams;
  const works = await listWorks(filters);
  return (
    <main>
      <h1>Library</h1>
      <nav>
        <Link href="/dashboard">Dashboard</Link> ·{" "}
        <Link href="/library/new">Add work</Link> ·{" "}
        <Link href="/library/authors">Authors</Link>
      </nav>
      <form method="get" action="/library">
        <label>
          Search title or author <input name="q" defaultValue={filters.q} />
        </label>
        <label>
          Category{" "}
          <select name="category" defaultValue={filters.category ?? ""}>
            <option value="">All</option>
            {workCategory.enumValues.map((value) => (
              <option key={value} value={value}>
                {value.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Type{" "}
          <select name="type" defaultValue={filters.type ?? ""}>
            <option value="">All</option>
            {workType.enumValues.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label>
          Source{" "}
          <select name="source" defaultValue={filters.source ?? ""}>
            <option value="">All</option>
            {workSource.enumValues.map((value) => (
              <option key={value} value={value}>
                {value.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status{" "}
          <select name="status" defaultValue={filters.status ?? ""}>
            <option value="">All</option>
            {workStatus.enumValues.map((value) => (
              <option key={value} value={value}>
                {value.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Owned{" "}
          <select name="owned" defaultValue={filters.owned ?? ""}>
            <option value="">All</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </label>
        <button type="submit">Filter</button>
      </form>
      <table>
        <thead>
          <tr>
            <th scope="col">Title</th>
            <th scope="col">Authors</th>
            <th scope="col">Type</th>
            <th scope="col">Category</th>
            <th scope="col">Progress</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {works.map((work) => (
            <tr key={work.id}>
              <td>
                <Link href={`/library/${work.id}`}>{work.title}</Link>
              </td>
              <td>{work.authors.join(", ")}</td>
              <td>{work.type}</td>
              <td>{work.category.replaceAll("_", " ")}</td>
              <td>{summary(work, work.progress)}</td>
              <td>{work.status.replaceAll("_", " ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!works.length && <p>No works found.</p>}
    </main>
  );
}
