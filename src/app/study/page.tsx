import { createSummary, parseSummary } from "@/lib/summaries";
import { eq } from "drizzle-orm";
import { studySessions } from "@/db/schema";
import { ProgressFields } from "../library/progress-fields";
import { progressHistory } from "@/lib/progress";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/require-owner";
import { startStudy, changeStudy, manualStudy, activeStudy } from "@/lib/study";
import { db } from "@/db";
import { works, studyPlans } from "@/db/schema";
import { Clock } from "./clock";

async function register(manual: boolean, form: FormData) {
  "use server";
  await requireOwner();
  const selection = {
    workId: String(form.get("work")),
    planId: String(form.get("plan") || "") || null,
  };
  if (manual)
    await manualStudy({
      ...selection,
      minutes: Number(form.get("minutes")),
      day: String(form.get("day")),
      completed: form.has("completed"),
    });
  else await startStudy(selection);
  redirect(manual ? "/study/history" : "/study");
}
async function change(
  id: string,
  action: "pause" | "resume" | "finish",
  form: FormData,
) {
  "use server";
  await requireOwner();
  await changeStudy(id, action, form.has("recordProgress") ? form : undefined);
  if (action === "finish" && form.has("createSummary")) {
    const [session] = await db
      .select()
      .from(studySessions)
      .where(eq(studySessions.id, id));
    if (session?.state === "finished")
      await createSummary(session.workId, parseSummary(form), id);
  }
  redirect("/study");
}
export default async function Study() {
  await requireOwner();
  const [[active], books, plans] = await Promise.all([
    activeStudy(),
    db
      .select({
        id: works.id,
        title: works.title,
        type: works.type,
        totalPages: works.totalPages,
      })
      .from(works)
      .orderBy(works.title),
    db
      .select({ id: studyPlans.id, title: studyPlans.title })
      .from(studyPlans)
      .orderBy(studyPlans.title),
  ]);
  const activeWork = books.find((w) => w.id === active?.workId);
  const latest = active ? (await progressHistory(active.workId))[0] : undefined;
  const fields = (
    <>
      <label>
        Work{" "}
        <select name="work" required>
          {books.map((w) => (
            <option key={w.id} value={w.id}>
              {w.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Study plan{" "}
        <select name="plan">
          <option value="">None</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
      </label>
    </>
  );
  return (
    <main>
      <h1>Study</h1>
      <Link href="/study/history">History and daily totals</Link>
      <h2>60-minute timer</h2>
      {active ? (
        <section>
          <h3>{books.find((w) => w.id === active.workId)?.title}</h3>
          <p>{active.state}</p>
          <Clock
            seconds={active.seconds}
            since={active.runningSince?.getTime() ?? null}
          />
          {(
            [active.state === "running" ? "pause" : "resume", "finish"] as const
          ).map((a) => (
            <form key={a} action={change.bind(null, active.id, a)}>
              {a === "finish" && activeWork && (
                <fieldset>
                  <legend>Optional work progress</legend>
                  <label>
                    <input type="checkbox" name="recordProgress" />
                    Record progress on finish
                  </label>
                  <ProgressFields work={activeWork} entry={latest} />
                </fieldset>
              )}
              {a === "finish" && (
                <fieldset>
                  <legend>Optional summary</legend>
                  <label>
                    <input type="checkbox" name="createSummary" />
                    Create summary
                  </label>
                  <label>
                    Level{" "}
                    <select name="level">
                      <option value="work">Whole work</option>
                      <option value="chapter">Chapter</option>
                      <option value="section">Section</option>
                    </select>
                  </label>
                  <label>
                    Title <input name="title" />
                  </label>
                  <label>
                    Chapter or section identifier <input name="chapter" />
                  </label>
                  <label>
                    Markdown content <textarea name="content" />
                  </label>
                </fieldset>
              )}
              <button>{a}</button>
            </form>
          ))}
        </section>
      ) : (
        <form action={register.bind(null, false)}>
          {fields}
          <button disabled={!books.length}>Start</button>
        </form>
      )}
      <h2>Register a session manually</h2>
      <form action={register.bind(null, true)}>
        {fields}
        <label>
          Date <input type="date" name="day" required />
        </label>
        <label>
          Minutes studied{" "}
          <input type="number" name="minutes" min="1" max="1440" required />
        </label>
        <label>
          <input type="checkbox" name="completed" defaultChecked />
          Completed
        </label>
        <button disabled={!books.length}>Save session</button>
      </form>
    </main>
  );
}
