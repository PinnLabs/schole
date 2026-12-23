import { and, eq, exists, ilike, inArray, sql, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  authors,
  workAuthors,
  workProgress,
  works,
  workType,
  workCategory,
  workSource,
  workStatus,
} from "@/db/schema";

const workInput = z
  .object({
    title: z.string().trim().min(1).max(500),
    description: z
      .string()
      .trim()
      .max(5000)
      .nullable()
      .transform((value) => value || null),
    type: z.enum(workType.enumValues),
    category: z.enum(workCategory.enumValues),
    source: z.enum(workSource.enumValues),
    status: z.enum(workStatus.enumValues),
    owned: z.boolean(),
    totalPages: z.number().int().positive().nullable(),
    authorNames: z.array(z.string().trim().min(1).max(200)).max(30),
  })
  .refine((value) => value.type === "book" || value.totalPages === null, {
    message: "Only books can have a page count",
    path: ["totalPages"],
  });

export type WorkInput = z.infer<typeof workInput>;
export function parseWorkForm(form: FormData): WorkInput {
  const pages = String(form.get("totalPages") ?? "").trim();
  const names = String(form.get("authors") ?? "")
    .split(/[,\n]/)
    .map((name) => name.trim())
    .filter(Boolean);
  return workInput.parse({
    title: form.get("title"),
    description: form.get("description") ?? "",
    type: form.get("type"),
    category: form.get("category"),
    source: form.get("source"),
    status: form.get("status"),
    owned: form.get("owned") === "on",
    totalPages: pages ? Number(pages) : null,
    authorNames: [...new Set(names)],
  });
}

async function attachAuthors(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  workId: string,
  names: string[],
) {
  for (const name of names) {
    await tx
      .insert(authors)
      .values({ id: crypto.randomUUID(), name })
      .onConflictDoNothing();
    const author = (
      await tx
        .select({ id: authors.id })
        .from(authors)
        .where(sql`lower(${authors.name}) = lower(${name})`)
        .limit(1)
    )[0];
    if (!author) throw new Error("Author could not be saved");
    await tx
      .insert(workAuthors)
      .values({ workId, authorId: author.id })
      .onConflictDoNothing();
  }
}

export async function createWork(input: WorkInput) {
  const data = workInput.parse(input);
  const id = crypto.randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(works).values({
      id,
      title: data.title,
      description: data.description,
      type: data.type,
      category: data.category,
      source: data.source,
      status: data.status,
      owned: data.owned,
      totalPages: data.totalPages,
    });
    await attachAuthors(tx, id, data.authorNames);
  });
  return id;
}

export async function updateWork(id: string, input: WorkInput) {
  const data = workInput.parse(input);
  return db.transaction(async (tx) => {
    const updated = await tx
      .update(works)
      .set({
        title: data.title,
        description: data.description,
        type: data.type,
        category: data.category,
        source: data.source,
        status: data.status,
        owned: data.owned,
        totalPages: data.totalPages,
        updatedAt: new Date(),
      })
      .where(eq(works.id, id))
      .returning({ id: works.id });
    if (!updated.length) return false;
    await tx.delete(workAuthors).where(eq(workAuthors.workId, id));
    await attachAuthors(tx, id, data.authorNames);
    return true;
  });
}

export async function deleteWork(id: string) {
  return (
    (await db.delete(works).where(eq(works.id, id)).returning({ id: works.id }))
      .length > 0
  );
}

export async function getWork(id: string) {
  const work = (
    await db.select().from(works).where(eq(works.id, id)).limit(1)
  )[0];
  if (!work) return null;
  const people = await db
    .select({ id: authors.id, name: authors.name })
    .from(authors)
    .innerJoin(workAuthors, eq(workAuthors.authorId, authors.id))
    .where(eq(workAuthors.workId, id))
    .orderBy(authors.name);
  return { ...work, authors: people };
}

export type WorkFilters = {
  q?: string;
  category?: string;
  type?: string;
  source?: string;
  status?: string;
  owned?: string;
};
export async function listWorks(filters: WorkFilters = {}) {
  const conditions = [];
  if (filters.q?.trim()) {
    const pattern = `%${filters.q.trim().replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
    conditions.push(
      sql`(${ilike(works.title, pattern)} OR ${exists(
        db
          .select({ id: workAuthors.workId })
          .from(workAuthors)
          .innerJoin(authors, eq(authors.id, workAuthors.authorId))
          .where(
            and(eq(workAuthors.workId, works.id), ilike(authors.name, pattern)),
          ),
      )})`,
    );
  }
  if (
    workCategory.enumValues.includes(
      filters.category as (typeof workCategory.enumValues)[number],
    )
  )
    conditions.push(
      eq(
        works.category,
        filters.category as (typeof workCategory.enumValues)[number],
      ),
    );
  if (
    workType.enumValues.includes(
      filters.type as (typeof workType.enumValues)[number],
    )
  )
    conditions.push(
      eq(works.type, filters.type as (typeof workType.enumValues)[number]),
    );
  if (
    workSource.enumValues.includes(
      filters.source as (typeof workSource.enumValues)[number],
    )
  )
    conditions.push(
      eq(
        works.source,
        filters.source as (typeof workSource.enumValues)[number],
      ),
    );
  if (
    workStatus.enumValues.includes(
      filters.status as (typeof workStatus.enumValues)[number],
    )
  )
    conditions.push(
      eq(
        works.status,
        filters.status as (typeof workStatus.enumValues)[number],
      ),
    );
  if (filters.owned === "yes" || filters.owned === "no")
    conditions.push(eq(works.owned, filters.owned === "yes"));
  const found = await db
    .select()
    .from(works)
    .where(and(...conditions))
    .orderBy(desc(works.createdAt));
  if (!found.length) return [];
  const people = await db
    .select({ workId: workAuthors.workId, name: authors.name })
    .from(workAuthors)
    .innerJoin(authors, eq(authors.id, workAuthors.authorId))
    .where(
      inArray(
        workAuthors.workId,
        found.map((work) => work.id),
      ),
    );
  const latest = await db
    .selectDistinctOn([workProgress.workId])
    .from(workProgress)
    .where(
      inArray(
        workProgress.workId,
        found.map((w) => w.id),
      ),
    )
    .orderBy(workProgress.workId, desc(workProgress.id));
  const byWork = new Map(latest.map((p) => [p.workId, p]));
  return found.map((work) => ({
    progress: byWork.get(work.id),
    ...work,
    authors: people
      .filter((person) => person.workId === work.id)
      .map((person) => person.name),
  }));
}

export async function listAuthors() {
  return db.select().from(authors).orderBy(authors.name);
}
export async function createAuthor(name: string) {
  const clean = z.string().trim().min(1).max(200).parse(name);
  await db
    .insert(authors)
    .values({ id: crypto.randomUUID(), name: clean })
    .onConflictDoNothing();
}
export async function renameAuthor(id: string, name: string) {
  const clean = z.string().trim().min(1).max(200).parse(name);
  return (
    (
      await db
        .update(authors)
        .set({ name: clean, updatedAt: new Date() })
        .where(eq(authors.id, id))
        .returning()
    ).length > 0
  );
}
export async function deleteAuthor(id: string) {
  return (
    (await db.delete(authors).where(eq(authors.id, id)).returning()).length > 0
  );
}
