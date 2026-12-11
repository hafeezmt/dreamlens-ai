import { expect, test } from "@playwright/test";

test("captures a photo with the fake camera and reports missing AI configuration", async ({
  page,
}) => {
  await page.goto("/");

  await page.getByRole("button", { name: /start camera/i }).click();

  const capture = page.getByRole("button", { name: /capture photo/i });
  await expect(capture).toBeVisible({ timeout: 15_000 });
  await capture.click();

  await expect(
    page.getByRole("heading", { name: /photo ready/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /analyse image/i }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: /captured photo/i })).toBeVisible();

  await page.getByRole("button", { name: /analyse image/i }).click();

  // No provider credentials are configured in CI: the UI must surface a real
  // error and must not invent a description.
  await expect(
    page.getByRole("heading", { name: /the image could not be analysed/i }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(
    page.getByText(/image analysis is unavailable because no ai provider/i).last(),
  ).toBeVisible();
});

test("offers retake after capture", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /start camera/i }).click();
  await page
    .getByRole("button", { name: /capture photo/i })
    .click({ timeout: 15_000 });

  await page.getByRole("button", { name: /retake photo/i }).click();
  await expect(
    page.getByRole("button", { name: /start camera/i }),
  ).toBeVisible();
});
