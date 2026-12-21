import { test, expect } from "@playwright/test";

test("the city has no HUD and the flight chart beside Asha leads to Goa", async ({
  page,
}) => {
  test.slow();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/Dragongilt/city.html");
  const canvas = page.locator("canvas");
  const view = (name: string) =>
    expect(canvas).toHaveAttribute("data-view", name, { timeout: 15000 });
  const back = async () => {
    await page.keyboard.press("Escape");
    await view("Harbor");
  };
  const visit = async (x: number, y: number, name: string) => {
    await page.touchscreen.tap(x, y);
    await view(name);
    await back();
  };
  await view("Harbor");
  await expect(page.locator("button, nav, header, footer, a")).toHaveCount(0);
  await visit(500, 180, "Court");
  await visit(655, 410, "Market");
  await visit(810, 472, "Journal");
  await visit(676, 194, "Settings");
  await visit(463, 506, "Dragon");
  await page.mouse.move(620, 533);
  await page.mouse.down();
  await page.mouse.move(789, 491, { steps: 3 });
  await page.mouse.up();
  await view("Harbor"); // orbit across the chart without departing
  await page.keyboard.press("0");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await visit(95, 365, "Tavern");
  await visit(310, 558, "Warehouse");
  await visit(300, 638, "Cargo");
  await page.touchscreen.tap(272, 321); // gold dome
  await view("Bank");
  await page.touchscreen.tap(110, 598);
  await expect(canvas).toHaveAttribute("data-balance", "1900");
  await page.reload();
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "1900");
  await page.touchscreen.tap(129, 736); // A ship is scenery. Navigation belongs to the roost.
  await page.waitForTimeout(500);
  await view("Harbor");
  await visit(127, 585, "Dragon");
  await page.touchscreen.tap(208, 611);
  await view("Atlas");
  await expect(canvas).toHaveCSS("opacity", "1");
  await page.touchscreen.tap(136, 325);
  await page.touchscreen.tap(192, 812);
  await view("Flight");
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Goa");
  await expect(canvas).toHaveCSS("opacity", "1");
  await visit(164, 234, "Court");
  await page.goto("/Dragongilt/");
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  expect(errors).toEqual([]);
});
