import { z } from "zod";
import { db } from "@/db";
import { summaries, works } from "@/db/schema";
import { eq, ilike, or, desc } from "drizzle-orm";
const input = z
  .object({
    level: z.enum(["chapter", "section", "work"]),
    title: z.string().trim().min(1).max(500),
    chapter: z.string().trim().max(200).nullable(),
    content: z.string().trim().min(1).max(100000),
  })
  .refine((x) => (x.level === "work" ? !x.chapter : !!x.chapter));
export function parseSummary(form: FormData) {
  return input.parse({
    level: form.get("level"),
    title: form.get("title"),
    chapter: String(form.get("chapter") ?? "").trim() || null,
    content: form.get("content"),
  });
}
export type SummaryInput = z.infer<typeof input>;
export async function createSummary(
  workId: string,
  data: SummaryInput,
  sessionId: string | null = null,
) {
  z.uuid().parse(workId);
  const value = input.parse(data);
  const id = crypto.randomUUID();
  await db.insert(summaries).values({ id, workId, sessionId, ...value });
  return id;
}
export async function updateSummary(id: string, data: SummaryInput) {
  return (
    (
      await db
        .update(summaries)
        .set({ ...input.parse(data), updatedAt: new Date() })
        .where(eq(summaries.id, z.uuid().parse(id)))
        .returning()
    ).length > 0
  );
}
export async function deleteSummary(id: string) {
  return (
    (
      await db
        .delete(summaries)
        .where(eq(summaries.id, z.uuid().parse(id)))
        .returning()
    ).length > 0
  );
}
export async function getSummary(id: string) {
  return (
    (
      await db
        .select()
        .from(summaries)
        .where(eq(summaries.id, z.uuid().parse(id)))
        .limit(1)
    )[0] ?? null
  );
}
export function summariesForWork(workId: string) {
  return db
    .select()
    .from(summaries)
    .where(eq(summaries.workId, workId))
    .orderBy(desc(summaries.createdAt));
}
export function searchSummaries(q: string) {
  const pattern =
    "%" + q.trim().replaceAll("%", "\\%").replaceAll("_", "\\_") + "%";
  return db
    .select({
      id: summaries.id,
      title: summaries.title,
      workId: summaries.workId,
      workTitle: works.title,
      level: summaries.level,
    })
    .from(summaries)
    .innerJoin(works, eq(works.id, summaries.workId))
    .where(
      q.trim()
        ? or(ilike(summaries.title, pattern), ilike(summaries.content, pattern))
        : undefined,
    )
    .orderBy(desc(summaries.createdAt));
}
