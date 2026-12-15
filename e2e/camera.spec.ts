import { expect, test } from "@playwright/test";

test("captures and describes with one press, then reports missing AI configuration", async ({
  page,
}) => {
  // Keep the UI test independent of any real credentials on the machine.
  await page.route("**/api/ai/status", (route) =>
    route.fulfill({ json: { cloudConfigured: false } }),
  );
  await page.route("**/api/analyze", (route) =>
    route.fulfill({
      status: 503,
      json: {
        error: {
          code: "ai_not_configured",
          message: "Cloud AI is not configured for this deployment.",
        },
      },
    }),
  );

  await page.goto("/");

  await page.getByRole("button", { name: /start camera/i }).click();

  const describe = page.getByRole("button", {
    name: /describe what i see/i,
  });
  await expect(describe).toBeVisible({ timeout: 15_000 });

  // There is one primary action, not a separate capture-then-analyse step.
  await expect(
    page.getByRole("button", { name: /^capture photo$/i }),
  ).toHaveCount(0);

  await describe.click();

  await expect(page.getByRole("img", { name: /captured photo/i })).toBeVisible();

  // No provider credentials are configured in CI: the UI must surface a real
  // error and must not invent a description.
  await expect(
    page.getByRole("heading", { name: /the image could not be analysed/i }),
  ).toBeVisible({ timeout: 20_000 });
  await expect(
    page
      .getByText(/image analysis is unavailable because no ai provider/i)
      .last(),
  ).toBeVisible();
  await expect(
    page.getByText(/photo not described/i).first(),
  ).toBeVisible();
});

test("offers retake after a capture", async ({ page }) => {
  // Deterministic result: this test covers the retake flow, not provider luck.
  await page.route("**/api/ai/status", (route) =>
    route.fulfill({ json: { cloudConfigured: true } }),
  );
  await page.route("**/api/analyze", (route) =>
    route.fulfill({
      json: {
        description: "A test scene with a chair.",
        provider: "cloud",
        language: "en",
        model: "test-model",
      },
    }),
  );

  await page.goto("/");
  await page.getByRole("button", { name: /start camera/i }).click();
  await page
    .getByRole("button", { name: /describe what i see/i })
    .click({ timeout: 15_000 });

  await expect(page.getByText("A test scene with a chair.")).toBeVisible({
    timeout: 20_000,
  });

  await page.getByRole("button", { name: /retake photo/i }).click();
  // Retaking restarts the camera automatically; no second manual start.
  const describeAgain = page.getByRole("button", {
    name: /describe what i see/i,
  });
  await expect(describeAgain).toBeVisible({ timeout: 15_000 });

  // A second capture must work, not just the first one.
  await describeAgain.click();
  await expect(page.getByRole("img", { name: /captured photo/i })).toBeVisible();
});

test("continuous scanning is opt-in and disclosed", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /start camera/i }).click();
  await expect(
    page.getByRole("button", { name: /describe what i see/i }),
  ).toBeVisible({ timeout: 15_000 });

  await page.getByText("Continuous scanning", { exact: true }).click();

  await expect(
    page.getByText(/every scan is uploaded to it/i),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /start continuous scanning/i }),
  ).toHaveCount(0);
  await expect(
    page.getByText(/stops automatically after 10 scans/i),
  ).toHaveCount(0);

  await page
    .getByRole("checkbox", { name: /enable continuous scanning/i })
    .check();

  await expect(
    page.getByRole("button", { name: /start continuous scanning/i }),
  ).toBeVisible();
  await expect(
    page.getByText(/stops automatically after 10 scans/i),
  ).toBeVisible();
});
