import { test, expect } from "@playwright/test";

test("painted city, trading rooms and the flight chart beside Asha", async ({
  page,
}) => {
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]"),
    city = page.locator("#vista");
  const view = async (name: string) => {
    await expect(canvas).toHaveAttribute("data-view", name, { timeout: 15000 });
    if (name === "Harbor") await expect(city).toBeVisible();
    else await expect(city).toBeHidden();
  };
  const settle = async () => {
    await page.locator(".camera").evaluate(async (el) => {
      await Promise.all(
        el.getAnimations({ subtree: true }).map((a) => a.finished),
      );
    });
  };
  const back = async () => {
    await page.keyboard.press("Escape");
    await view("Harbor");
  };
  const enter = async (name: string) => {
    await page.locator('button[data-to="' + name + '"]').tap();
    await view(name);
  };
  const visit = async (name: string) => {
    await enter(name);
    await back();
  };
  await view("Harbor");
  await expect(page.getByRole("heading")).toHaveText("Bombay");
  await expect(city).toContainText("Reputation 0");
  await expect(city.locator(".spot")).toHaveCount(7);
  await expect(
    city.getByRole("button", { name: "Asha", exact: true }),
  ).toBeVisible();
  await enter("Court");
  await page.goBack();
  await view("Harbor");
  await visit("Market");
  await visit("Journal");
  const footer = city.locator("footer");
  const labels = ["Inventory", "Journal", "Settings"];
  await expect(footer.getByRole("button")).toHaveText(labels);
  await footer.getByRole("button", { name: "Settings" }).tap();
  await view("Settings");
  await back();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(city.locator(".land")).toHaveAttribute(
    "src",
    "./city/bombay-tall.webp",
  );
  await visit("Tavern");
  await visit("Warehouse");
  await expect(footer.getByRole("button")).toHaveText(labels);
  await footer.getByRole("button", { name: "Inventory" }).tap();
  await view("Cargo");
  await back();
  await settle();
  await page.touchscreen.tap(206, 347); // columns of the bank
  await view("Bank");
  await page.touchscreen.tap(110, 725);
  await expect(canvas).toHaveAttribute("data-balance", "1900");
  await back();
  await expect(city.locator("footer")).toContainText("1,900");
  await page.reload();
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "1900");
  await settle();
  await page.touchscreen.tap(365, 254); // Ships are scenery.
  await view("Harbor");
  const portrait = page.waitForResponse("**/Dragongilt/bombay.webp");
  await page.touchscreen.tap(238, 646); // Asha
  await view("Dragon");
  expect((await portrait).ok()).toBe(true);
  await back();
  await settle();
  await page.touchscreen.tap(83, 768); // the chart
  await view("Atlas");
  await page.touchscreen.tap(136, 325);
  await page.touchscreen.tap(192, 812);
  await view("Flight");
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Goa");
  await expect(page.getByRole("heading")).toHaveText("Goa");
  await expect(page.getByRole("button", { name: /Manor/ })).toBeVisible();
  for (const room of ["Court", "Bank", "Market", "Warehouse"]) {
    const painting = page.waitForResponse(
      "**/city/goa-" + room.toLowerCase() + ".webp",
    );
    await enter(room);
    expect((await painting).ok()).toBe(true);
    await back();
  }
  // An old playtest bookmark opens the same city and same save offline.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.context().setOffline(true);
  await page.goto("/Dragongilt/city.html");
  await expect(page).toHaveURL(/\/Dragongilt\/$/);
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "1900");
  await expect(city.locator("h1")).toHaveText("Goa");
  expect(errors).toEqual([]);
});
