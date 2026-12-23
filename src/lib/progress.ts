import { db } from "@/db";
import { works, workProgress as p } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Snapshot = Pick<typeof p.$inferSelect, "page" | "chapters" | "percent">;
type Work = Pick<typeof works.$inferSelect, "type" | "totalPages">;
export function summary(work: Work, entry?: Snapshot) {
  if (!entry) return "No progress recorded";
  if (work.type !== "book")
    return entry.percent === null
      ? "No percentage recorded"
      : entry.percent + "%";
  if (entry.page === null) return "No page recorded";
  const pct = work.totalPages
    ? Math.min(100, Math.floor((entry.page * 100) / work.totalPages))
    : null;
  return (
    "Page " +
    entry.page +
    " · " +
    entry.chapters +
    " chapters completed" +
    (pct === null ? "" : " · " + pct + "%")
  );
}
export function progressHistory(id: string) {
  return db.select().from(p).where(eq(p.workId, id)).orderBy(desc(p.id));
}
export async function recordProgress(
  tx: Tx,
  id: string,
  form: FormData,
  sessionId: string | null = null,
) {
  const [work] = await tx
    .select()
    .from(works)
    .where(eq(works.id, id))
    .for("update");
  if (!work) throw Error("Work unavailable");
  function number(key: string, max: number) {
    const raw = form.get(key);
    if (typeof raw !== "string" || !/^\d+$/.test(raw) || Number(raw) > max)
      throw Error("Invalid " + key);
    return Number(raw);
  }
  const book = work.type === "book";
  const page = book ? number("page", work.totalPages ?? 2147483647) : null;
  const chapters = book ? number("chapters", 2147483647) : null;
  const percent = book ? null : number("percent", 100);
  const complete = book
    ? work.totalPages !== null && page === work.totalPages
    : percent === 100;
  const status = complete
    ? "completed"
    : page || chapters || percent
      ? "studying"
      : "not_started";
  await tx.insert(p).values({ workId: id, sessionId, page, chapters, percent });
  await tx
    .update(works)
    .set({ status, updatedAt: new Date() })
    .where(eq(works.id, id));
}
