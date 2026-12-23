import type { workProgress, works } from "@/db/schema";
export function ProgressFields({
  work,
  entry,
}: {
  work: Pick<typeof works.$inferSelect, "type" | "totalPages">;
  entry?: typeof workProgress.$inferSelect;
}) {
  return work.type === "book" ? (
    <>
      <label>
        Current page{" "}
        <input
          name="page"
          type="number"
          min="0"
          max={work.totalPages ?? 2147483647}
          defaultValue={entry?.page ?? 0}
          required
        />
      </label>
      <label>
        Completed chapters{" "}
        <input
          name="chapters"
          type="number"
          min="0"
          max="2147483647"
          defaultValue={entry?.chapters ?? 0}
          required
        />
      </label>
    </>
  ) : (
    <label>
      Completion percentage{" "}
      <input
        name="percent"
        type="number"
        min="0"
        max="100"
        defaultValue={entry?.percent ?? 0}
        required
      />
    </label>
  );
}
