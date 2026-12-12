import { test, expect } from "@playwright/test";
declare global {
  interface Window {
    tones: number[];
  }
}
test("touch trade, atlas, local autosave, offline reload and isolated previews", async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start;
    const tones: number[] = [];
    Object.assign(window, { tones });
    OscillatorNode.prototype.start = function (when) {
      tones.push(this.frequency.value);
      start.call(this, when);
    };
  });
  const tones = () => page.evaluate(() => window.tones.splice(0));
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
  const tap = async (x: number, y: number) => {
    await page.touchscreen.tap(x, y);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  };
  await view("Harbor");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await tap(48, 790);
  await view("Market");
  const touch = await context.newCDPSession(page);
  const drag = async (x: number, endX: number, endY = 291) => {
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y: 291 }],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: endX, y: endY }],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  };
  await tap(192, 291);
  await expect(canvas).toHaveAttribute("data-balance", "1358");
  await view("Market");
  await tap(325, 668);
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await drag(192, 70, 365);
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await tones();
  await drag(192, 125);
  await expect(canvas).toHaveAttribute("data-balance", "1190");
  expect((await tones()).filter((f) => f === 1175 || f === 880)).toEqual([
    1175, 880,
  ]);
  await tap(347, 182);
  await view("Harbor");
  await tap(285, 800);
  await view("Atlas");
  // The departure area must be inert both on first open and after cancelling a route.
  await tap(192, 812);
  await tap(290, 547); // Colombo
  await tap(360, 38);
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "1190");
  await tap(285, 800);
  await view("Atlas");
  await tap(192, 812);
  await tap(136, 325); // Goa
  await tap(192, 812);
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Goa");
  await tap(111, 792);
  await view("Cargo");
  await tap(304, 291);
  await tap(306, 480);
  await tap(251, 644);
  await view("Cargo");
  await expect(canvas).toHaveAttribute("data-balance", "1190");
  await tap(347, 182);
  await view("Harbor");
  await tap(48, 790);
  await view("Market");
  await tones();
  await drag(305, 145);
  expect(
    (await tones()).filter((f) => f === 1175 || f === 880 || f === 1760),
  ).toEqual([880, 1175, 1760]);
  await expect(canvas).toHaveAttribute("data-balance", "1495");
  await context.setOffline(true);
  await page.reload();
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Goa");
  await expect(canvas).toHaveAttribute("data-balance", "1495");
  await context.setOffline(false);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/Dragongilt/pr/42/");
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await tap(1240, 52); // Mute the new session
  await tones();
  await tap(750, 327);
  await view("Dragon");
  await tap(130, 210);
  await view("Harbor");
  await tap(1200, 696);
  await view("Atlas");
  await tap(800, 573);
  await tap(912, 710); // Only buy the two missing lots of each food.
  await expect(canvas).toHaveAttribute("data-balance", "1376");
  await expect(canvas).toHaveAttribute("data-port", "Bombay");
  await view("Atlas");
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
  await expect(canvas).toHaveAttribute("data-balance", "1376");
  expect(await tones()).toEqual([]);
  expect(errors).toEqual([]);
});
