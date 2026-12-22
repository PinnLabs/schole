import { workCategory, workSource, workStatus, workType } from "@/db/schema";
import type { getWork } from "@/lib/library";

type Work = NonNullable<Awaited<ReturnType<typeof getWork>>>;
const label = (value: string) => value.replaceAll("_", " ");

export function WorkForm({
  action,
  work,
}: {
  action: (form: FormData) => Promise<void>;
  work?: Work;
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
            defaultValue={work?.title}
          />
        </label>
      </p>
      <p>
        <label>
          Description{" "}
          <textarea
            name="description"
            maxLength={5000}
            defaultValue={work?.description ?? ""}
          />
        </label>
      </p>
      <p>
        <label>
          Authors (comma separated){" "}
          <input
            name="authors"
            defaultValue={work?.authors.map((author) => author.name).join(", ")}
          />
        </label>
      </p>
      <p>
        <label>
          Type{" "}
          <select name="type" defaultValue={work?.type ?? "book"}>
            {workType.enumValues.map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        </label>
      </p>
      <p>
        <label>
          Category{" "}
          <select name="category" defaultValue={work?.category ?? "philosophy"}>
            {workCategory.enumValues.map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        </label>
      </p>
      <p>
        <label>
          Source{" "}
          <select name="source" defaultValue={work?.source ?? "complementary"}>
            {workSource.enumValues.map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        </label>
      </p>
      <p>
        <label>
          Status{" "}
          <select name="status" defaultValue={work?.status ?? "not_started"}>
            {workStatus.enumValues.map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        </label>
      </p>
      <p>
        <label>
          Owned{" "}
          <input
            type="checkbox"
            name="owned"
            defaultChecked={work?.owned ?? false}
          />
        </label>
      </p>
      <p>
        <label>
          Total pages (books only){" "}
          <input
            type="number"
            name="totalPages"
            min="1"
            step="1"
            defaultValue={work?.totalPages ?? ""}
          />
        </label>
      </p>
      <button type="submit">Save work</button>
    </form>
  );
}
