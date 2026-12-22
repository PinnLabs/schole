// @vitest-environment node
import { beforeAll, beforeEach, afterAll, expect, test } from "vitest";
import { eq } from "drizzle-orm";

let db: typeof import("@/db").db;
let owner: typeof import("@/db/schema").owner;
let user: typeof import("@/db/schema").user;
let account: typeof import("@/db/schema").account;
let setupClaim: typeof import("@/db/schema").setupClaim;
let policy: typeof import("@/lib/owner-policy");

beforeAll(async () => {
  if (!process.env.TEST_DATABASE_URL)
    throw new Error("TEST_DATABASE_URL is required");
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  process.env.SETUP_TOKEN = "test-setup-secret";
  ({ db } = await import("@/db"));
  ({ owner, user, account, setupClaim } = await import("@/db/schema"));
  policy = await import("@/lib/owner-policy");
});
beforeEach(async () => {
  await db.delete(account);
  await db.delete(user);
  await db.delete(owner);
  await db.delete(setupClaim);
  process.env.SETUP_ENABLED = "true";
});
afterAll(async () => {
  await db.delete(account);
  await db.delete(user);
  await db.delete(owner);
  await db.delete(setupClaim);
});

async function createAccount(googleId: string, userId = "owner-user") {
  await db.transaction(async (tx) => {
    await tx
      .insert(user)
      .values({ id: userId, name: "Owner", email: `${userId}@example.test` });
    await tx.insert(account).values({
      id: `${userId}-account`,
      userId,
      providerId: "google",
      accountId: googleId,
    });
  });
}

test("setup token and successful owner claim", async () => {
  expect(policy.validSetupToken("wrong")).toBe(false);
  expect(policy.validSetupToken("test-setup-secret")).toBe(true);
  expect(await policy.authorizeGoogle("google-owner", true)).toBe(true);
  expect(await policy.ownerExists()).toBe(false);
  await createAccount("google-owner");
  expect(await policy.ownerExists()).toBe(true);
});
test("disabled setup and login before enrollment", async () => {
  process.env.SETUP_ENABLED = "false";
  expect(policy.validSetupToken("test-setup-secret")).toBe(false);
  expect(await policy.authorizeGoogle("google-owner", true)).toBe(false);
  expect(await policy.authorizeGoogle("google-owner", false)).toBe(false);
});
test("repeated setup and unauthorized Google identity", async () => {
  await policy.authorizeGoogle("google-owner", true);
  await createAccount("google-owner");
  expect(await policy.authorizeGoogle("google-owner", true)).toBe(false);
  expect(await policy.authorizeGoogle("other-google", true)).toBe(false);
  expect(await policy.authorizeGoogle("other-google", false)).toBe(false);
  expect(await policy.authorizeGoogle("google-owner", false)).toBe(true);
  expect((await db.select().from(owner).where(eq(owner.slot, 1))).length).toBe(
    1,
  );
});
test("concurrent setup admits one owner", async () => {
  const outcomes = await Promise.all([
    policy.authorizeGoogle("first", true),
    policy.authorizeGoogle("second", true),
  ]);
  expect(outcomes.filter(Boolean)).toHaveLength(1);
  expect(await db.select().from(setupClaim)).toHaveLength(1);
  expect(await db.select().from(owner)).toHaveLength(0);
});

test("protected access requires a linked Google owner account", async () => {
  await policy.authorizeGoogle("google-owner", true);
  await createAccount("google-owner");
  expect(await policy.isOwner("owner-user")).toBe(true);
  expect(await policy.isOwner("other-user")).toBe(false);
  await expect(createAccount("other-google", "other-user")).rejects.toThrow();
  expect(
    await db.select().from(user).where(eq(user.id, "other-user")),
  ).toHaveLength(0);
});
