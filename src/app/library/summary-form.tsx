import type { summaries } from "@/db/schema";
export function SummaryForm({
  action,
  value,
}: {
  action: (form: FormData) => Promise<void>;
  value?: typeof summaries.$inferSelect;
}) {
  return (
    <form action={action}>
      <p>
        <label>
          Level{" "}
          <select name="level" defaultValue={value?.level ?? "work"}>
            <option value="work">Whole work</option>
            <option value="chapter">Chapter</option>
            <option value="section">Section</option>
          </select>
        </label>
      </p>
      <p>
        <label>
          Title{" "}
          <input
            name="title"
            required
            maxLength={500}
            defaultValue={value?.title}
          />
        </label>
      </p>
      <p>
        <label>
          Chapter or section identifier{" "}
          <input
            name="chapter"
            maxLength={200}
            defaultValue={value?.chapter ?? ""}
          />
        </label>
      </p>
      <p>
        <label>
          Markdown content{" "}
          <textarea
            name="content"
            required
            maxLength={100000}
            rows={16}
            defaultValue={value?.content}
          />
        </label>
      </p>
      <button>Save summary</button>
    </form>
  );
}
