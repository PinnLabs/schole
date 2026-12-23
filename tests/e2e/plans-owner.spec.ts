import { createHmac, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { expect, test } from "@playwright/test";

test("owner can plan overlapping works, reorder, edit, archive, and remove without deleting works", async ({
  page,
  context,
}) => {
  test.skip(
    !process.env.TEST_DATABASE_URL || !process.env.BETTER_AUTH_SECRET,
    "test database credentials required",
  );
  const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
  const id = randomUUID();
  const token = randomUUID();
  const googleId = `test-google-${id}`;
  const first = randomUUID();
  const second = randomUUID();
  let planId: string | undefined;
  try {
    await pool.query(
      "insert into setup_claim(slot, google_id) values (1, $1)",
      [googleId],
    );
    await pool.query(
      'insert into "user"(id, name, email) values ($1, $2, $3)',
      [id, "Test Plan Owner", `${id}@example.test`],
    );
    await pool.query(
      "insert into account(id, account_id, provider_id, user_id) values ($1, $2, 'google', $3)",
      [randomUUID(), googleId, id],
    );
    await pool.query(
      "insert into session(id, token, expires_at, user_id) values ($1, $2, now() + interval '1 day', $3)",
      [randomUUID(), token, id],
    );
    for (const [workId, title] of [
      [first, "Test Plan Browser First"],
      [second, "Test Plan Browser Second"],
    ]) {
      await pool.query(
        "insert into works(id, title, type, category, source, status, owned) values ($1, $2, 'book', 'history', 'complementary', 'not_started', false)",
        [workId, title],
      );
    }
    const signature = createHmac("sha256", process.env.BETTER_AUTH_SECRET!)
      .update(token)
      .digest("base64");
    await context.addCookies([
      {
        name: "better-auth.session_token",
        value: encodeURIComponent(`${token}.${signature}`),
        url: "http://127.0.0.1:3100",
      },
    ]);

    await page.goto("/plans/new");
    await page.getByLabel("Title").fill("Test Browser Plan");
    await page.getByLabel("Start date").fill("2027-01-01");
    await page.getByLabel("End date").fill("2027-01-31");
    await page.getByRole("button", { name: "Save plan" }).click();
    await expect(
      page.getByRole("heading", { name: "Test Browser Plan" }),
    ).toBeVisible();
    planId = new URL(page.url()).pathname.split("/")[2];
    await expect(page.getByText("31", { exact: true }).first()).toBeVisible();
    await page.getByLabel("Work").selectOption(first);
    await page.getByLabel("Planned start date").fill("2027-01-10");
    await page.getByLabel("Planned end date").fill("2027-01-20");
    await page.getByRole("button", { name: "Add work" }).click();
    await page.getByLabel("Work").selectOption(second);
    await page.getByLabel("Planned start date").fill("2027-01-15");
    await page.getByLabel("Planned end date").fill("2027-01-25");
    await page.getByRole("button", { name: "Add work" }).click();
    await expect(
      page.getByRole("link", { name: "Test Plan Browser First" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Test Plan Browser Second" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Move up" }).click();
    await expect(page.locator("tbody tr").first()).toContainText(
      "Test Plan Browser Second",
    );
    await page.getByRole("link", { name: "Edit plan" }).click();
    await page.getByLabel("Title").fill("Test Browser Plan Edited");
    await page.getByRole("button", { name: "Save plan" }).click();
    await expect(
      page.getByRole("heading", { name: "Test Browser Plan Edited" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Archive plan" }).click();
    await expect(page.getByText("archived", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "Remove from plan" })
      .first()
      .click();
    await expect(
      page.getByRole("link", { name: "Test Plan Browser Second" }),
    ).toHaveCount(0);
    await page.goto(`/library/${second}`);
    await expect(
      page.getByRole("heading", { name: "Test Plan Browser Second" }),
    ).toBeVisible();
  } finally {
    if (planId)
      await pool.query("delete from study_plans where id = $1", [planId]);
    await pool.query("delete from works where id = any($1::text[])", [
      [first, second],
    ]);
    await pool.query('delete from "user" where id = $1', [id]);
    await pool.query("delete from owner where google_id = $1", [googleId]);
    await pool.query("delete from setup_claim where google_id = $1", [
      googleId,
    ]);
    await pool.end();
  }
});
