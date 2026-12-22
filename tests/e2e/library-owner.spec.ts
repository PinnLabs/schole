import { createHmac, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { expect, test } from "@playwright/test";

test("owner can create, find, edit, and delete a library work", async ({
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
  try {
    await pool.query(
      "insert into setup_claim(slot, google_id) values (1, $1)",
      [googleId],
    );
    await pool.query(
      'insert into "user"(id, name, email) values ($1, $2, $3)',
      [id, "Test Library Owner", `${id}@example.test`],
    );
    await pool.query(
      "insert into account(id, account_id, provider_id, user_id) values ($1, $2, 'google', $3)",
      [randomUUID(), googleId, id],
    );
    await pool.query(
      "insert into session(id, token, expires_at, user_id) values ($1, $2, now() + interval '1 day', $3)",
      [randomUUID(), token, id],
    );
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

    await page.goto("/library/new");
    await page.getByLabel("Title").fill("Test Browser Work");
    await page
      .getByLabel("Authors (comma separated)")
      .fill("Test Browser Ada, Test Browser Ben");
    await page.getByLabel("Total pages (books only)").fill("321");
    await page.getByRole("button", { name: "Save work" }).click();
    await expect(
      page.getByRole("heading", { name: "Test Browser Work" }),
    ).toBeVisible();
    await expect(
      page.getByText("Test Browser Ada, Test Browser Ben"),
    ).toBeVisible();
    await page.getByRole("link", { name: "Edit" }).click();
    await page.getByLabel("Title").fill("Test Browser Work Edited");
    await page.getByRole("button", { name: "Save work" }).click();
    await expect(
      page.getByRole("heading", { name: "Test Browser Work Edited" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Library" }).click();
    await page.getByLabel("Search title or author").fill("Browser Ben");
    await page.getByRole("button", { name: "Filter" }).click();
    await expect(
      page.getByRole("link", { name: "Test Browser Work Edited" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Test Browser Work Edited" }).click();
    await page.getByRole("button", { name: "Delete work" }).click();
    await expect(page).toHaveURL(/\/library$/);
    await expect(
      page.getByRole("link", { name: "Test Browser Work Edited" }),
    ).toHaveCount(0);
  } finally {
    await pool.query("delete from works where title like 'Test Browser Work%'");
    await pool.query("delete from authors where name like 'Test Browser %'");
    await pool.query('delete from "user" where id = $1', [id]);
    await pool.query("delete from owner where google_id = $1", [googleId]);
    await pool.query("delete from setup_claim where google_id = $1", [
      googleId,
    ]);
    await pool.end();
  }
});
