import { test, expect } from "vitest";
import { eq } from "drizzle-orm";
test("summaries create, search, edit, scope, and delete", async () => {
  if (!process.env.TEST_DATABASE_URL) throw Error("Test database required");
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  const { db } = await import("@/db"),
    { works, studySessions } = await import("@/db/schema"),
    s = await import("@/lib/summaries");
  const workId = crypto.randomUUID(),
    sessionId = crypto.randomUUID();
  await db.insert(works).values({
    id: workId,
    title: "Summary fixture",
    type: "book",
    category: "history",
    source: "complementary",
  });
  await db
    .insert(studySessions)
    .values({ id: sessionId, workId, state: "finished" });
  try {
    const id = await s.createSummary(
      workId,
      {
        level: "chapter",
        title: "Origins",
        chapter: "1",
        content: "**Markdown** notes",
      },
      sessionId,
    );
    expect((await s.searchSummaries("Markdown")).some((x) => x.id === id)).toBe(
      true,
    );
    expect((await s.summariesForWork(workId))[0].sessionId).toBe(sessionId);
    await s.updateSummary(id, {
      level: "work",
      title: "Whole work",
      chapter: null,
      content: "# Revised",
    });
    expect((await s.getSummary(id))?.content).toBe("# Revised");
    await expect(
      s.createSummary(workId, {
        level: "chapter",
        title: "Invalid",
        chapter: null,
        content: "Text",
      }),
    ).rejects.toThrow();
    await s.deleteSummary(id);
    expect(await s.getSummary(id)).toBeNull();
  } finally {
    await db.delete(studySessions).where(eq(studySessions.id, sessionId));
    await db.delete(works).where(eq(works.id, workId));
  }
});
