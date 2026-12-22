import { createHash, timingSafeEqual } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { account, owner, setupClaim, user } from "@/db/schema";

export function validSetupToken(input: string | null) {
  const expected = process.env.SETUP_TOKEN;
  if (!input || !expected || process.env.SETUP_ENABLED !== "true") return false;
  return timingSafeEqual(
    createHash("sha256").update(input).digest(),
    createHash("sha256").update(expected).digest(),
  );
}

export async function ownerExists() {
  return Boolean(
    (await db.select({ slot: owner.slot }).from(owner).limit(1))[0],
  );
}

export async function authorizeGoogle(googleId: string, setup: boolean) {
  if (!googleId) return false;
  const current = (await db.select().from(owner).limit(1))[0];
  if (current) return !setup && current.googleId === googleId;
  if (!setup || process.env.SETUP_ENABLED !== "true") return false;
  const claimed = await db
    .insert(setupClaim)
    .values({ slot: 1, googleId })
    .onConflictDoNothing()
    .returning();
  if (claimed.length) return true;
  const existing = (await db.select().from(setupClaim).limit(1))[0];
  return existing?.googleId === googleId;
}

export async function isOwner(userId: string) {
  const rows = await db
    .select({ id: user.id })
    .from(user)
    .innerJoin(account, eq(account.userId, user.id))
    .innerJoin(owner, eq(owner.googleId, account.accountId))
    .where(sql`${user.id} = ${userId} and ${account.providerId} = 'google'`)
    .limit(1);
  return rows.length > 0;
}
