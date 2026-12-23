import { afterAll, beforeAll, expect, test } from "vitest";
import { eq } from "drizzle-orm";
import type { PlanInput } from "@/lib/plans";

let db: typeof import("@/db").db;
let schema: typeof import("@/db/schema");
let plans: typeof import("@/lib/plans");
let library: typeof import("@/lib/library");
const planIds: string[] = [];
const workIds: string[] = [];
const input: PlanInput = {
  title: "Test Study Plan",
  description: null,
  startDate: "2027-01-01",
  endDate: "2027-02-28",
  dailyMinutes: 60,
  status: "draft",
};

beforeAll(async () => {
  if (!process.env.TEST_DATABASE_URL)
    throw new Error("TEST_DATABASE_URL is required");
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  ({ db } = await import("@/db"));
  schema = await import("@/db/schema");
  plans = await import("@/lib/plans");
  library = await import("@/lib/library");
});
afterAll(async () => {
  for (const id of planIds)
    await db.delete(schema.studyPlans).where(eq(schema.studyPlans.id, id));
  for (const id of workIds) await library.deleteWork(id);
});
async function work(title: string) {
  const id = await library.createWork({
    title,
    description: null,
    type: "book",
    category: "history",
    source: "complementary",
    status: "not_started",
    owned: false,
    totalPages: null,
    authorNames: [],
  });
  workIds.push(id);
  return id;
}

test("create, retrieve, edit, and archive a plan with inclusive time totals", async () => {
  const id = await plans.createPlan(input);
  planIds.push(id);
  expect((await plans.getPlan(id))?.availableDays).toBe(59);
  expect((await plans.getPlan(id))?.plannedHours).toBe(59);
  expect(
    await plans.updatePlan(id, {
      ...input,
      title: "Test Updated Plan",
      dailyMinutes: 90,
      status: "active",
    }),
  ).toBe(true);
  expect((await plans.getPlan(id))?.plannedHours).toBe(88.5);
  expect(await plans.archivePlan(id)).toBe(true);
  expect((await plans.getPlan(id))?.status).toBe("archived");
});

test("add overlapping works, edit item notes, reorder, and remove without deleting library works", async () => {
  const id = await plans.createPlan(input);
  planIds.push(id);
  const first = await work("Test Plan First Work");
  const second = await work("Test Plan Second Work");
  expect(
    await plans.addPlanItem(id, {
      workId: first,
      plannedStartDate: "2027-01-10",
      plannedEndDate: "2027-01-20",
      notes: null,
    }),
  ).toBe(true);
  expect(
    await plans.addPlanItem(id, {
      workId: second,
      plannedStartDate: "2027-01-15",
      plannedEndDate: "2027-01-25",
      notes: "Read together",
    }),
  ).toBe(true);
  let items = (await plans.getPlan(id))!.items;
  expect(items.map((item) => item.workId)).toEqual([first, second]);
  expect(await plans.movePlanItem(id, items[1].id, "up")).toBe(true);
  items = (await plans.getPlan(id))!.items;
  expect(items.map((item) => item.workId)).toEqual([second, first]);
  expect(
    await plans.updatePlanItem(id, items[0].id, {
      plannedStartDate: "2027-01-14",
      plannedEndDate: "2027-01-26",
      notes: "Revised",
    }),
  ).toBe(true);
  expect((await plans.getPlan(id))!.items[0].notes).toBe("Revised");
  await expect(
    plans.updatePlan(id, { ...input, endDate: "2027-01-20" }),
  ).rejects.toThrow();
  expect(await plans.removePlanItem(id, items[0].id)).toBe(true);
  expect((await plans.getPlan(id))!.items).toHaveLength(1);
  expect(await library.getWork(second)).not.toBeNull();
});

test("monthly and annual views include overlapping planned works", async () => {
  const id = await plans.createPlan(input);
  planIds.push(id);
  const first = await work("Test Plan View First");
  const second = await work("Test Plan View Second");
  await plans.addPlanItem(id, {
    workId: first,
    plannedStartDate: "2027-01-10",
    plannedEndDate: "2027-02-10",
    notes: null,
  });
  await plans.addPlanItem(id, {
    workId: second,
    plannedStartDate: "2027-01-15",
    plannedEndDate: "2027-01-25",
    notes: null,
  });
  const january = await plans.planningView(2027, 1);
  expect(january.items.filter((item) => item.planId === id)).toHaveLength(2);
  expect(january.plans.find((plan) => plan.id === id)?.availableDays).toBe(31);
  const february = await plans.planningView(2027, 2);
  expect(february.items.filter((item) => item.planId === id)).toHaveLength(1);
  expect(
    (await plans.planningView(2027)).items.filter((item) => item.planId === id),
  ).toHaveLength(2);
});

test("form and database reject invalid dates, duration, and duplicate work", async () => {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    title: "Test Form Plan",
    description: "",
    startDate: "2027-03-01",
    endDate: "2027-03-31",
    status: "draft",
  }))
    form.set(key, value);
  const id = await plans.createPlan(plans.parsePlanForm(form));
  planIds.push(id);
  expect((await plans.getPlan(id))?.dailyMinutes).toBe(60);
  await expect(
    plans.createPlan({ ...input, endDate: "2026-12-31" }),
  ).rejects.toThrow();
  await expect(
    db.insert(schema.studyPlans).values({
      id: crypto.randomUUID(),
      title: "Invalid",
      startDate: "2027-02-01",
      endDate: "2027-01-01",
      dailyMinutes: 0,
      status: "draft",
    }),
  ).rejects.toThrow();
  const workId = await work("Test Plan Duplicate Work");
  await expect(
    plans.addPlanItem(id, {
      workId,
      plannedStartDate: "2027-04-01",
      plannedEndDate: null,
      notes: null,
    }),
  ).rejects.toThrow();
  await plans.addPlanItem(id, {
    workId,
    plannedStartDate: null,
    plannedEndDate: null,
    notes: null,
  });
  await expect(
    plans.addPlanItem(id, {
      workId,
      plannedStartDate: null,
      plannedEndDate: null,
      notes: null,
    }),
  ).rejects.toThrow();
});
