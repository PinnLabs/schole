import { recordProgress } from "./progress";
import { and, eq, inArray, sql, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { studySessions as s, works, studyPlans } from "@/db/schema";

const selection = z.object({ workId: z.uuid(), planId: z.uuid().nullable() });
export async function startStudy(input: z.infer<typeof selection>) {
  const rows = await db
    .insert(s)
    .values({
      ...selection.parse(input),
      id: crypto.randomUUID(),
      state: "running",
      runningSince: sql`now()`,
    })
    .onConflictDoNothing()
    .returning();
  return rows[0];
}
export async function changeStudy(
  id: string,
  action: "pause" | "resume" | "finish",
  progress?: FormData,
) {
  z.uuid().parse(id);
  const resume = action === "resume",
    finish = action === "finish";
  return db.transaction(async (tx) => {
    const [changed] = await tx
      .update(s)
      .set({
        state: resume ? "running" : finish ? "finished" : "paused",
        runningSince: resume ? sql`now()` : null,
        seconds: sql`${s.seconds} + greatest(0,floor(extract(epoch from (now()-${s.runningSince}))))::integer`,
      })
      .where(
        and(
          eq(s.id, id),
          inArray(
            s.state,
            finish ? ["running", "paused"] : resume ? ["paused"] : ["running"],
          ),
        ),
      )
      .returning({ workId: s.workId });
    if (changed && finish && progress)
      await recordProgress(tx, changed.workId, progress, id);
  });
}
export async function manualStudy(
  input: z.infer<typeof selection> & {
    day: string;
    minutes: number;
    completed: boolean;
  },
) {
  const { minutes, completed, ...data } = selection
    .extend({
      day: z.iso.date(),
      minutes: z.number().int().min(1).max(1440),
      completed: z.boolean(),
    })
    .parse(input);
  await db.insert(s).values({
    ...data,
    id: crypto.randomUUID(),
    seconds: minutes * 60,
    state: completed ? "finished" : "incomplete",
  });
}
export function activeStudy() {
  return db
    .select()
    .from(s)
    .where(inArray(s.state, ["running", "paused"]))
    .limit(1);
}
export function studyHistory() {
  return db
    .select({
      id: s.id,
      day: s.day,
      title: works.title,
      plan: studyPlans.title,
      state: s.state,
      seconds: s.seconds,
    })
    .from(s)
    .innerJoin(works, eq(works.id, s.workId))
    .leftJoin(studyPlans, eq(studyPlans.id, s.planId))
    .where(inArray(s.state, ["finished", "incomplete"]))
    .orderBy(desc(s.day), desc(s.createdAt));
}
