import { test, expect } from "vitest";
import { eq } from "drizzle-orm";
test("book corrections and manual percentages retain snapshots and session linkage", async () => {
  if (!process.env.TEST_DATABASE_URL) throw Error("Test database required");
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  const { db } = await import("@/db");
  const { works, studySessions } = await import("@/db/schema");
  const { summary, recordProgress, progressHistory } =
    await import("@/lib/progress");
  const { changeStudy } = await import("@/lib/study");
  const id = crypto.randomUUID(),
    sid = crypto.randomUUID();
  await db.insert(works).values({
    id,
    title: "Progress fixture",
    type: "book",
    category: "history",
    source: "complementary",
    totalPages: 100,
  });
  const form = new FormData();
  form.set("chapters", "5");
  form.set("page", "100");
  try {
    await db.transaction((tx) => recordProgress(tx, id, form));
    expect(
      (await db.select().from(works).where(eq(works.id, id)))[0].status,
    ).toBe("completed");
    await db
      .insert(studySessions)
      .values({ id: sid, workId: id, state: "incomplete" });
    form.set("page", "80");
    await db.transaction((tx) => recordProgress(tx, id, form));
    const entries = await progressHistory(id);
    expect(entries.map((e) => e.page)).toEqual([80, 100]);
    expect(summary({ type: "book", totalPages: 100 }, entries[0])).toContain(
      "80%",
    );
    expect(
      (await db.select().from(works).where(eq(works.id, id)))[0].status,
    ).toBe("studying");
    await db
      .update(works)
      .set({ type: "film", totalPages: null })
      .where(eq(works.id, id));
    form.set("percent", "101");
    await expect(
      db.transaction((tx) => recordProgress(tx, id, form)),
    ).rejects.toThrow();
    form.set("percent", "42");
    await db.transaction((tx) => recordProgress(tx, id, form, sid));
    expect((await progressHistory(id))[0]).toMatchObject({
      percent: 42,
      sessionId: sid,
    });
    await changeStudy(sid, "finish", form);
    expect(await progressHistory(id)).toHaveLength(3);
  } finally {
    await db.delete(studySessions).where(eq(studySessions.id, sid));
    await db.delete(works).where(eq(works.id, id));
  }
});
