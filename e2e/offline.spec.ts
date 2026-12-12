import { expect, test } from "@playwright/test";

test("the offline page explains whether on-device AI is actually available", async ({
  page,
}) => {
  await page.goto("/offline");

  await expect(
    page.getByRole("heading", { name: /you are offline/i }),
  ).toBeVisible();
  await expect(
    page.getByText(/no on-device model is installed/i),
  ).toBeVisible({ timeout: 15_000 });
  await expect(
    page.getByRole("link", { name: /try again/i }),
  ).toBeVisible();
});

test("an installed app shell opens with the network disabled", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });

  await context.setOffline(true);
  try {
    await page.reload();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /understand what is in front of you/i,
      }),
    ).toBeVisible({ timeout: 20_000 });
    await expect(
      page
        .getByText(/you are offline, so cloud analysis is unavailable/i)
        .first(),
    ).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
});
