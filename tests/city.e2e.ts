import { test, expect } from "@playwright/test";

test("the aerial demo picks buildings, navigates the game and keeps its own save", async ({
  page,
}) => {
  test.slow();
  page.setDefaultTimeout(12000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/Dragongilt/city.html");
  const canvas = page.locator("canvas");
  const view = (name: string) =>
    expect(canvas).toHaveAttribute("data-view", name, { timeout: 15000 });
  await view("Harbor");
  await expect(page.locator("#city nav button")).toHaveCount(5);
  await page.mouse.click(500, 180); // Palace dome, above its label.
  await view("Court");
  await page.keyboard.press("Escape");
  await view("Harbor");
  await page.mouse.click(655, 410); // Aisle between market stalls.
  await view("Market");
  await page.keyboard.press("Escape");
  await view("Harbor");

  await page.setViewportSize({ width: 390, height: 844 });
  const label = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const market = label("Market");
  await expect(market).toBeInViewport();
  await expect
    .poll(() => market.evaluate((b) => b.getBoundingClientRect().x))
    .toBeLessThan(200);
  const left = await market.evaluate((b) => b.style.left);
  await page.mouse.move(180, 524);
  await page.mouse.down();
  await page.mouse.move(260, 506, { steps: 3 });
  await page.mouse.up();
  await view("Harbor");
  await expect.poll(() => market.evaluate((b) => b.style.left)).not.toBe(left);
  await label("Reset view").tap();
  await expect.poll(() => market.evaluate((b) => b.style.left)).toBe(left);
  await label("Show landmarks").tap();
  await expect(market).toBeHidden();
  await label("Show landmarks").tap();
  for (const name of ["Tavern", "Warehouse", "Bank"]) {
    await label(name).tap();
    await view(name);
    if (name === "Bank") {
      await page.touchscreen.tap(110, 598);
      await expect(canvas).toHaveAttribute("data-balance", "1900");
    }
    await page.keyboard.press("Escape");
    await view("Harbor");
  }
  await page.reload();
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "1900");
  await label("Atlas").tap();
  await view("Atlas");
  await expect(canvas).toHaveCSS("opacity", "1");
  await page.touchscreen.tap(136, 325); // Goa
  await page.touchscreen.tap(192, 812);
  await view("Flight");
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Goa");
  await label("Manor").tap();
  await view("Court");
  await page.keyboard.press("Escape");
  await view("Harbor");
  await page.getByRole("link", { name: "Exit demo" }).tap();
  await expect(page).toHaveURL(/\/Dragongilt\/$/);
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  expect(errors).toEqual([]);
});
