import { expect, test } from "@playwright/test";

test("given the dev server, when opening the app, then Bingo2 boots", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Bingo2" })).toBeVisible();
});
