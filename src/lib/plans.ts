import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  studyPlans,
  studyPlanItems,
  studyPlanStatus,
  works,
} from "@/db/schema";

const dateField = z.iso.date();
const optionalDate = z.union([dateField, z.null()]);
const planInput = z
  .object({
    title: z.string().trim().min(1).max(500),
    description: z
      .string()
      .trim()
      .max(5000)
      .nullable()
      .transform((value) => value || null),
    startDate: dateField,
    endDate: dateField,
    dailyMinutes: z.number().int().min(1).max(1440),
    status: z.enum(studyPlanStatus.enumValues),
  })
  .refine((value) => value.endDate >= value.startDate, {
    path: ["endDate"],
    message: "End date must follow start date",
  });
const itemFields = z.object({
  plannedStartDate: optionalDate,
  plannedEndDate: optionalDate,
  notes: z
    .string()
    .trim()
    .max(5000)
    .nullable()
    .transform((value) => value || null),
});
const validItemDates = (value: {
  plannedStartDate: string | null;
  plannedEndDate: string | null;
}) =>
  !value.plannedStartDate ||
  !value.plannedEndDate ||
  value.plannedEndDate >= value.plannedStartDate;
const itemInput = itemFields
  .extend({ workId: z.uuid() })
  .refine(validItemDates, {
    path: ["plannedEndDate"],
    message: "End date must follow start date",
  });
const itemUpdate = itemFields.refine(validItemDates, {
  path: ["plannedEndDate"],
  message: "End date must follow start date",
});

export type PlanInput = z.infer<typeof planInput>;
export type ItemInput = z.infer<typeof itemInput>;
const nullableText = (value: FormDataEntryValue | null) =>
  String(value ?? "").trim() || null;
export function parsePlanForm(form: FormData): PlanInput {
  const minutes = String(form.get("dailyMinutes") ?? "").trim();
  return planInput.parse({
    title: form.get("title"),
    description: nullableText(form.get("description")),
    startDate: form.get("startDate"),
    endDate: form.get("endDate"),
    dailyMinutes: minutes ? Number(minutes) : 60,
    status: form.get("status"),
  });
}
export function parseItemForm(form: FormData): ItemInput {
  return itemInput.parse({
    workId: form.get("workId"),
    plannedStartDate: nullableText(form.get("plannedStartDate")),
    plannedEndDate: nullableText(form.get("plannedEndDate")),
    notes: nullableText(form.get("notes")),
  });
}

export function availableStudyDays(startDate: string, endDate: string) {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  return Math.floor((end - start) / 86400000) + 1;
}
export function totalPlannedHours(
  startDate: string,
  endDate: string,
  dailyMinutes: number,
) {
  return (availableStudyDays(startDate, endDate) * dailyMinutes) / 60;
}

function assertItemWithinPlan(
  plan: { startDate: string; endDate: string },
  item: { plannedStartDate: string | null; plannedEndDate: string | null },
) {
  if (
    (item.plannedStartDate &&
      (item.plannedStartDate < plan.startDate ||
        item.plannedStartDate > plan.endDate)) ||
    (item.plannedEndDate &&
      (item.plannedEndDate < plan.startDate ||
        item.plannedEndDate > plan.endDate))
  ) {
    throw new Error("Planned work dates must be within the study plan dates");
  }
}

export async function createPlan(input: PlanInput) {
  const data = planInput.parse(input);
  const id = crypto.randomUUID();
  await db.insert(studyPlans).values({ id, ...data });
  return id;
}
export async function updatePlan(id: string, input: PlanInput) {
  const data = planInput.parse(input);
  return db.transaction(async (tx) => {
    const items = await tx
      .select({
        plannedStartDate: studyPlanItems.plannedStartDate,
        plannedEndDate: studyPlanItems.plannedEndDate,
      })
      .from(studyPlanItems)
      .where(eq(studyPlanItems.planId, id));
    for (const item of items) assertItemWithinPlan(data, item);
    return (
      (
        await tx
          .update(studyPlans)
          .set({ ...data, updatedAt: new Date() })
          .where(eq(studyPlans.id, id))
          .returning({ id: studyPlans.id })
      ).length > 0
    );
  });
}
export async function archivePlan(id: string) {
  return (
    (
      await db
        .update(studyPlans)
        .set({ status: "archived", updatedAt: new Date() })
        .where(eq(studyPlans.id, id))
        .returning({ id: studyPlans.id })
    ).length > 0
  );
}
export async function listPlans() {
  return db.select().from(studyPlans).orderBy(desc(studyPlans.createdAt));
}
export async function getPlan(id: string) {
  const plan = (
    await db.select().from(studyPlans).where(eq(studyPlans.id, id)).limit(1)
  )[0];
  if (!plan) return null;
  const items = await db
    .select({
      id: studyPlanItems.id,
      workId: studyPlanItems.workId,
      title: works.title,
      studyOrder: studyPlanItems.studyOrder,
      plannedStartDate: studyPlanItems.plannedStartDate,
      plannedEndDate: studyPlanItems.plannedEndDate,
      notes: studyPlanItems.notes,
    })
    .from(studyPlanItems)
    .innerJoin(works, eq(works.id, studyPlanItems.workId))
    .where(eq(studyPlanItems.planId, id))
    .orderBy(asc(studyPlanItems.studyOrder), asc(studyPlanItems.createdAt));
  return {
    ...plan,
    items,
    availableDays: availableStudyDays(plan.startDate, plan.endDate),
    plannedHours: totalPlannedHours(
      plan.startDate,
      plan.endDate,
      plan.dailyMinutes,
    ),
  };
}
export async function listAvailableWorks(planId: string) {
  return db
    .select({ id: works.id, title: works.title })
    .from(works)
    .where(
      sql`NOT EXISTS (SELECT 1 FROM study_plan_items i WHERE i.plan_id = ${planId} AND i.work_id = ${works.id})`,
    )
    .orderBy(works.title);
}
export async function addPlanItem(planId: string, input: ItemInput) {
  const data = itemInput.parse(input);
  return db.transaction(async (tx) => {
    const plan = (
      await tx
        .select()
        .from(studyPlans)
        .where(eq(studyPlans.id, planId))
        .limit(1)
    )[0];
    if (!plan) return false;
    assertItemWithinPlan(plan, data);
    const next = (
      await tx
        .select({
          value: sql<number>`coalesce(max(${studyPlanItems.studyOrder}), 0) + 1`,
        })
        .from(studyPlanItems)
        .where(eq(studyPlanItems.planId, planId))
    )[0].value;
    await tx
      .insert(studyPlanItems)
      .values({ id: crypto.randomUUID(), planId, ...data, studyOrder: next });
    await tx
      .update(studyPlans)
      .set({ updatedAt: new Date() })
      .where(eq(studyPlans.id, planId));
    return true;
  });
}
export async function removePlanItem(planId: string, itemId: string) {
  return db.transaction(async (tx) => {
    const removed = await tx
      .delete(studyPlanItems)
      .where(
        and(eq(studyPlanItems.planId, planId), eq(studyPlanItems.id, itemId)),
      )
      .returning({ id: studyPlanItems.id });
    if (!removed.length) return false;
    const remaining = await tx
      .select({ id: studyPlanItems.id })
      .from(studyPlanItems)
      .where(eq(studyPlanItems.planId, planId))
      .orderBy(asc(studyPlanItems.studyOrder), asc(studyPlanItems.createdAt));
    for (let i = 0; i < remaining.length; i++)
      await tx
        .update(studyPlanItems)
        .set({ studyOrder: i + 1 })
        .where(eq(studyPlanItems.id, remaining[i].id));
    await tx
      .update(studyPlans)
      .set({ updatedAt: new Date() })
      .where(eq(studyPlans.id, planId));
    return true;
  });
}
export async function updatePlanItem(
  planId: string,
  itemId: string,
  input: Pick<ItemInput, "plannedStartDate" | "plannedEndDate" | "notes">,
) {
  const data = itemUpdate.parse(input);
  const plan = (
    await db
      .select({ startDate: studyPlans.startDate, endDate: studyPlans.endDate })
      .from(studyPlans)
      .where(eq(studyPlans.id, planId))
      .limit(1)
  )[0];
  if (!plan) return false;
  assertItemWithinPlan(plan, data);
  const updated = await db
    .update(studyPlanItems)
    .set({ ...data, updatedAt: new Date() })
    .where(
      and(eq(studyPlanItems.planId, planId), eq(studyPlanItems.id, itemId)),
    )
    .returning({ id: studyPlanItems.id });
  if (!updated.length) return false;
  await db
    .update(studyPlans)
    .set({ updatedAt: new Date() })
    .where(eq(studyPlans.id, planId));
  return true;
}
export async function movePlanItem(
  planId: string,
  itemId: string,
  direction: "up" | "down",
) {
  return db.transaction(async (tx) => {
    const items = await tx
      .select({ id: studyPlanItems.id })
      .from(studyPlanItems)
      .where(eq(studyPlanItems.planId, planId))
      .orderBy(asc(studyPlanItems.studyOrder), asc(studyPlanItems.createdAt));
    const index = items.findIndex((item) => item.id === itemId);
    const other = index + (direction === "up" ? -1 : 1);
    if (index < 0 || other < 0 || other >= items.length) return false;
    [items[index], items[other]] = [items[other], items[index]];
    for (let i = 0; i < items.length; i++)
      await tx
        .update(studyPlanItems)
        .set({ studyOrder: i + 1, updatedAt: new Date() })
        .where(eq(studyPlanItems.id, items[i].id));
    await tx
      .update(studyPlans)
      .set({ updatedAt: new Date() })
      .where(eq(studyPlans.id, planId));
    return true;
  });
}

export async function planningView(year: number, month?: number) {
  if (
    !Number.isInteger(year) ||
    year < 1000 ||
    year > 9999 ||
    (month !== undefined &&
      (!Number.isInteger(month) || month < 1 || month > 12))
  )
    throw new Error("Invalid planning period");
  const start = `${year.toString().padStart(4, "0")}-${String(month ?? 1).padStart(2, "0")}-01`;
  const end =
    month === undefined
      ? `${year}-12-31`
      : new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  const plans = await db
    .select()
    .from(studyPlans)
    .where(and(lte(studyPlans.startDate, end), gte(studyPlans.endDate, start)))
    .orderBy(studyPlans.startDate);
  const rows = await db
    .select({
      planId: studyPlans.id,
      planTitle: studyPlans.title,
      workTitle: works.title,
      itemId: studyPlanItems.id,
      plannedStartDate: studyPlanItems.plannedStartDate,
      plannedEndDate: studyPlanItems.plannedEndDate,
    })
    .from(studyPlanItems)
    .innerJoin(studyPlans, eq(studyPlanItems.planId, studyPlans.id))
    .innerJoin(works, eq(studyPlanItems.workId, works.id))
    .where(
      and(
        lte(studyPlans.startDate, end),
        gte(studyPlans.endDate, start),
        sql`coalesce(${studyPlanItems.plannedStartDate}, ${studyPlans.startDate}) <= ${end}`,
        sql`coalesce(${studyPlanItems.plannedEndDate}, ${studyPlans.endDate}) >= ${start}`,
      ),
    )
    .orderBy(studyPlans.startDate, studyPlanItems.studyOrder);
  return {
    start,
    end,
    plans: plans.map((plan) => ({
      ...plan,
      availableDays: availableStudyDays(
        plan.startDate > start ? plan.startDate : start,
        plan.endDate < end ? plan.endDate : end,
      ),
      plannedHours: totalPlannedHours(
        plan.startDate > start ? plan.startDate : start,
        plan.endDate < end ? plan.endDate : end,
        plan.dailyMinutes,
      ),
    })),
    items: rows,
  };
}
