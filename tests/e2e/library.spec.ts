import { expect, test } from "@playwright/test";

for (const path of [
  "/library",
  "/library/new",
  "/library/example",
  "/library/example/edit",
  "/library/authors",
  "/plans",
  "/plans/new",
  "/study",
  "/study/history",
  "/plans/example",
  "/plans/example/edit",
]) {
  test(`${path} requires the owner session`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  });
}
