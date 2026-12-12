import { test, expect } from "@playwright/test";
test("touch trade, atlas, local autosave, offline reload and isolated previews", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas");
  const view = async (name: string) => {
    await expect(canvas).toHaveAttribute("data-view", name, { timeout: 12000 });
    await expect(canvas).toHaveCSS("opacity", "1");
  };
  const tap = async (x: number, y: number) => page.touchscreen.tap(x, y);
  await view("Harbor");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await tap(48, 790);
  await view("Market");
  await tap(192, 334);
  await expect(canvas).toHaveAttribute("data-balance", "1358");
  await tap(347, 220);
  await view("Harbor");
  await tap(285, 800);
  await view("Atlas");
  // The departure area must be inert both on first open and after cancelling a route.
  await tap(192, 812);
  await tap(290, 560); // Colombo
  await tap(360, 38);
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "1358");
  await tap(285, 800);
  await view("Atlas");
  await tap(192, 812);
  await tap(136, 339); // Goa
  await tap(192, 812);
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Goa");
  await tap(111, 792);
  await view("Cargo");
  await tap(304, 334);
  await expect(canvas).toHaveAttribute("data-balance", "1407");
  await context.setOffline(true);
  await page.reload();
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Goa");
  await expect(canvas).toHaveAttribute("data-balance", "1407");
  await context.setOffline(false);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/Dragongilt/pr/42/");
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await tap(750, 327);
  await view("Dragon");
  await tap(130, 210);
  await view("Harbor");
  await tap(1200, 696);
  await view("Atlas");
  await tap(800, 573);
  await tap(912, 710);
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Colombo");
  // Arriving at a new port must not preselect the return journey.
  await tap(1200, 696);
  await view("Atlas");
  await tap(912, 710);
  await tap(1336, 40);
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Colombo");
  expect(errors).toEqual([]);
});
