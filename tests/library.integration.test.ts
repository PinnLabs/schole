import { afterAll, beforeAll, expect, test } from "vitest";
import { eq, like } from "drizzle-orm";
import type { WorkInput } from "@/lib/library";

let db: typeof import("@/db").db;
let schema: typeof import("@/db/schema");
let library: typeof import("@/lib/library");
const ids: string[] = [];
const input: WorkInput = {
  title: "Test Library Work",
  description: "A study work",
  type: "book",
  category: "philosophy",
  source: "study_guide",
  status: "not_started",
  owned: true,
  totalPages: 240,
  authorNames: ["Test Ada Writer", "Test Ben Writer"],
};

beforeAll(async () => {
  if (!process.env.TEST_DATABASE_URL)
    throw new Error("TEST_DATABASE_URL is required");
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  ({ db } = await import("@/db"));
  schema = await import("@/db/schema");
  library = await import("@/lib/library");
});
afterAll(async () => {
  for (const id of ids) await library.deleteWork(id);
  await db.delete(schema.authors).where(like(schema.authors.name, "Test %"));
});

test("create, retrieve, edit, and delete a work with multiple authors", async () => {
  const id = await library.createWork(input);
  ids.push(id);
  const work = await library.getWork(id);
  expect(work?.title).toBe(input.title);
  expect(work?.authors.map((author) => author.name)).toEqual(input.authorNames);
  expect(work?.totalPages).toBe(240);
  expect(
    await library.updateWork(id, {
      ...input,
      title: "Test Updated Work",
      status: "studying",
      authorNames: ["Test Ada Writer"],
    }),
  ).toBe(true);
  expect((await library.getWork(id))?.authors).toHaveLength(1);
  expect((await library.getWork(id))?.status).toBe("studying");
  expect(await library.deleteWork(id)).toBe(true);
  expect(await library.getWork(id)).toBeNull();
});

test("search title and author, and combine category, type, source, ownership, status filters", async () => {
  const id = await library.createWork(input);
  ids.push(id);
  expect(
    (await library.listWorks({ q: "Test Library Work" })).some(
      (work) => work.id === id,
    ),
  ).toBe(true);
  expect(
    (await library.listWorks({ q: "Ada Writer" })).some(
      (work) => work.id === id,
    ),
  ).toBe(true);
  expect(
    (
      await library.listWorks({
        category: "philosophy",
        type: "book",
        source: "study_guide",
        owned: "yes",
        status: "not_started",
      })
    ).some((work) => work.id === id),
  ).toBe(true);
  expect(
    (await library.listWorks({ category: "history" })).some(
      (work) => work.id === id,
    ),
  ).toBe(false);
  expect(
    (await library.listWorks({ owned: "no" })).some((work) => work.id === id),
  ).toBe(false);
});

test("manage authors and reuse names without duplicate records", async () => {
  await library.createAuthor("Test Cora Writer");
  await library.createAuthor("test cora writer");
  const matches = (await library.listAuthors()).filter(
    (author) => author.name.toLowerCase() === "test cora writer",
  );
  expect(matches).toHaveLength(1);
  expect(await library.renameAuthor(matches[0].id, "Test Cora Editor")).toBe(
    true,
  );
  expect(await library.deleteAuthor(matches[0].id)).toBe(true);
});

test("reject invalid input and database constraint violations", async () => {
  expect(() => library.parseWorkForm(new FormData())).toThrow();
  const form = new FormData();
  for (const [key, value] of Object.entries({
    title: "Test Form Work",
    description: "",
    type: "book",
    category: "philosophy",
    source: "study_guide",
    status: "not_started",
    authors: "Test Ada Writer",
  }))
    form.set(key, value);
  const formId = await library.createWork(library.parseWorkForm(form));
  ids.push(formId);
  expect((await library.getWork(formId))?.description).toBeNull();
  await expect(
    library.createWork({ ...input, type: "film", totalPages: 10 }),
  ).rejects.toThrow();
  await expect(
    db.insert(schema.works).values({
      id: crypto.randomUUID(),
      title: " ",
      type: "book",
      category: "art",
      source: "complementary",
      status: "not_started",
      owned: false,
    }),
  ).rejects.toThrow();
  expect(
    await db.select().from(schema.works).where(eq(schema.works.title, " ")),
  ).toHaveLength(0);
});
