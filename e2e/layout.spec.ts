import { expect, test } from "@playwright/test";

const viewports = [
  { name: "small phone", width: 320, height: 720 },
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
];

for (const viewport of viewports) {
  test(`layout fits ${viewport.name} without horizontal overflow`, async ({
    page,
  }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto("/");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /understand what is in front of you/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /start camera/i }),
    ).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    // The language control and offline status must stay reachable.
    await expect(page.getByLabel("Interface language")).toBeVisible();
    await expect(page.getByRole("status").first()).toBeVisible();
  });
}

test("switches the whole interface to Hausa", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Interface language").selectOption("ha");

  await expect(
    page.getByRole("heading", {
      level: 1,
      name: /fahimci abin da ke gabanka/i,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /fara kamara/i }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ha");
});
