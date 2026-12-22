import { expect, test } from "@playwright/test";
test("root route serves the Scholē identity", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Scholē");
  await expect(
    page.getByRole("main").getByRole("heading", { name: "Scholē", level: 1 }),
  ).toBeVisible();
});
