import { expect, test } from "vitest";
import { eq, sql } from "drizzle-orm";
test("one persistent timer accumulates only running time and records manual history", async () => {
  if (!process.env.TEST_DATABASE_URL) throw Error("Test database required");
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  const { db } = await import("@/db");
  const { works, studySessions: s } = await import("@/db/schema");
  const study = await import("@/lib/study");
  const workId = crypto.randomUUID(),
    selection = { workId, planId: null };
  await db.insert(works).values({
    id: workId,
    title: "Timer fixture",
    category: "music",
    type: "music",
    source: "complementary",
  });
  try {
    const starts = await Promise.all([
      study.startStudy(selection),
      study.startStudy(selection),
    ]);
    expect(starts.filter(Boolean)).toHaveLength(1);
    const [active] = await study.activeStudy();
    expect(active.workId).toBe(workId);
    await db
      .update(s)
      .set({ runningSince: sql`now()-interval '2 minutes'` })
      .where(eq(s.id, active.id));
    await study.changeStudy(active.id, "pause");
    const [paused] = await study.activeStudy();
    expect(paused.seconds).toBeGreaterThanOrEqual(120);
    expect(paused.runningSince).toBeNull();
    expect(await study.startStudy(selection)).toBeUndefined();
    await study.changeStudy(active.id, "resume");
    const progress = new FormData();
    progress.set("percent", "120");
    await expect(
      study.changeStudy(active.id, "finish", progress),
    ).rejects.toThrow();
    expect(await study.activeStudy()).toHaveLength(1);
    progress.set("percent", "64");
    await study.changeStudy(active.id, "finish", progress);
    const { progressHistory } = await import("@/lib/progress");
    expect((await progressHistory(workId))[0]).toMatchObject({
      percent: 64,
      sessionId: active.id,
    });
    expect(await study.activeStudy()).toHaveLength(0);
    await study.manualStudy({
      ...selection,
      day: "2026-12-23",
      minutes: 15,
      completed: false,
    });
    const rows = (await study.studyHistory()).filter(
      (r) => r.title === "Timer fixture",
    );
    expect(rows).toHaveLength(2);
    expect(rows).toContainEqual(
      expect.objectContaining({ seconds: 900, state: "incomplete" }),
    );
  } finally {
    await db.delete(s).where(eq(s.workId, workId));
    await db.delete(works).where(eq(works.id, workId));
  }
});
