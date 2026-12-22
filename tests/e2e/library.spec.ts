import { expect, test } from "@playwright/test";

for (const path of [
  "/library",
  "/library/new",
  "/library/example",
  "/library/example/edit",
  "/library/authors",
]) {
  test(`${path} requires the owner session`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  });
}
