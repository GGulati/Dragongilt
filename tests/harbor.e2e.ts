import { begin, cloth, grain, trade, waitDays } from "../src/game";
import { test, expect, type Page } from "@playwright/test";

async function enterCityRoom(page: Page, view: string) {
  await page.locator('#vista button[data-to="' + view + '"]').tap();
  await expect(page.locator("#vista")).toBeHidden();
}
// The contract ignores an immediate second tap on the Read button.
async function signContract(page: Page) {
  const canvas = page.locator("canvas[data-city]");
  await expect(canvas).toHaveAttribute("data-contract", "contract");
  await page.waitForTimeout(350);
  await page.touchscreen.tap(195, 765);
  await expect(canvas).toHaveAttribute("data-contract", "");
}

declare global {
  interface Window {
    tones: number[];
    painted: Set<string>;
  }
}

async function trackJournal(page: Page) {
  await page.addInitScript(() => {
    window.painted = new Set();
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      window.painted.add(args[0]);
      draw.apply(this, args);
    };
  });
}

test("the Journal shows last-seen prices directly after an offline reload", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await trackJournal(page);
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  await expect(canvas).toHaveAttribute("data-view", "Harbor");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.keyboard.press("c");
  await expect(canvas).toHaveAttribute("data-view", "Cargo");
  await page.keyboard.press("m");
  await expect(canvas).toHaveAttribute("data-view", "Market");
  await page.touchscreen.tap(246, 474);
  await expect(canvas).toHaveAttribute("data-balance", "1300");
  expect(await page.evaluate(() => window.painted.has("Ledger"))).toBe(false);
  await context.setOffline(true);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-view", "Harbor");
  await page.keyboard.press("j");
  await page.waitForFunction(() => window.painted.has("Prices"));
  await page.touchscreen.tap(195, 273);
  await page.waitForFunction(() => window.painted.has("Last seen"));
  const text = await page.evaluate(() => [...window.painted]);
  expect(text).toEqual(
    expect.arrayContaining(["1 Jun", "Unvisited", "Buy", "Sell", "101", "93"]),
  );
  expect(text).not.toContain("Ledger");
  expect(text).not.toContain("Voyages");
  expect(text).toContain("Quests");
  expect(text).not.toContain("Active");
  expect(text).not.toContain("History");
  await page.touchscreen.tap(303, 273);
  await page.waitForFunction(() =>
    window.painted.has("Bought 1 × Indigo for 100"),
  );
});

test("touch trade, atlas, local autosave, offline reload and isolated previews", async ({
  page,
  context,
}) => {
  test.slow();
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
  const canvas = page.locator("canvas[data-city]");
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
  await enterCityRoom(page, "Market");
  await view("Market");
  const touch = await context.newCDPSession(page);
  const press = (x: number, y: number) =>
    touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
  const release = () =>
    touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  const dragQuantity = async (x: number, y = 431) => {
    await press(226, 431);
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y }],
    });
    await release();
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  };
  const tradeToLimit = async (x: number, balance: string) => {
    await dragQuantity(355, 474);
    await expect(canvas).toHaveAttribute("data-balance", balance);
    await tap(x + 191, 474);
  };
  await tap(246, 474);
  await expect(canvas).toHaveAttribute("data-balance", "1300");
  await view("Market");
  await tap(283, 431); // Preview another order without hiding Undo.
  await tap(337, 814);
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await press(246, 474);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: 246, y: 378 }],
  });
  await release();
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await page.keyboard.press("Home");
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  // Releasing over Buy selects five lots without committing the trade.
  await dragQuantity(283, 474);
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await expect(canvas).toHaveAttribute("data-cargo", "0,0,0,0,2,2,0,0,0");
  await tap(355, 814); // The former + control cannot change the order.
  await tap(246, 474);
  await expect(canvas).toHaveAttribute("data-balance", "885");
  await expect(canvas).toHaveAttribute("data-cargo", "5,0,0,0,2,2,0,0,0");
  await tap(337, 814);
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await tones();
  await tradeToLimit(55, "1400");
  await expect(canvas).toHaveAttribute("data-balance", "331");
  expect((await tones()).filter((f) => f === 1175 || f === 880)).toEqual([
    1175, 880,
  ]);
  await tap(363, 202);
  await view("Harbor");
  await enterCityRoom(page, "Atlas");
  await view("Atlas");
  // The departure area must be inert both on first open and after cancelling a route.
  await tap(192, 812);
  await tap(290, 547); // Colombo
  await tap(360, 38);
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "331");
  await enterCityRoom(page, "Market");
  await view("Market");
  await tap(313, 259); // Too little space for the missing provisions.
  await expect(canvas).toHaveAttribute("data-balance", "331");
  for (let i = 0; i < 3; i++) await tap(332, 474);
  await tap(313, 259); // Buy missing supplies for the selected route.
  await expect(canvas).toHaveAttribute("data-balance", "620");
  await tap(337, 814);
  await expect(canvas).toHaveAttribute("data-balance", "644");
  for (let i = 0; i < 3; i++) await tap(246, 474);
  await expect(canvas).toHaveAttribute("data-balance", "307");
  await tap(363, 202);
  await enterCityRoom(page, "Atlas");
  await view("Atlas");
  await tap(192, 812);
  await tap(136, 325); // Goa
  await tap(192, 812);
  await view("Flight");
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Goa");
  const goa = page.waitForResponse("**/tavern-goa.webp");
  await page.keyboard.press("t");
  await view("Tavern");
  expect((await goa).ok()).toBe(true);
  await page.keyboard.press("Escape");
  await view("Harbor");
  await enterCityRoom(page, "Cargo");
  await view("Cargo");
  await tap(141, 366); // An occupied Cargo card cannot sell.
  await tap(55, 366);
  await tap(313, 128);
  await view("Cargo");
  await expect(canvas).toHaveAttribute("data-balance", "307");
  await tap(363, 29);
  await view("Harbor");
  await enterCityRoom(page, "Market");
  await view("Market");
  await tones();
  await tradeToLimit(141, "307");
  expect(
    (await tones()).filter((f) => f === 1175 || f === 880 || f === 1760),
  ).toEqual([880, 1175, 1760]);
  await expect(canvas).toHaveAttribute("data-balance", "1707");
  await tap(337, 814); // Undo the sale, including the change in local prices.
  await expect(canvas).toHaveAttribute("data-balance", "307");
  await tradeToLimit(141, "307");
  await expect(canvas).toHaveAttribute("data-balance", "1707");
  await context.setOffline(true);
  await page.reload();
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Goa");
  await expect(canvas).toHaveAttribute("data-balance", "1707");
  await enterCityRoom(page, "Market");
  await view("Market");
  // All sheets must decode offline even if the UI can draw a fallback.
  await page.evaluate(async () => {
    for (const src of ["./goods.webp", "./goods-extra.webp", "./wash.webp"]) {
      const image = new Image();
      image.src = src;
      await image.decode();
    }
  });
  await context.setOffline(false);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/Dragongilt/pr/42/");
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await enterCityRoom(page, "Settings");
  await view("Settings");
  await tap(683, 260); // Mute the new session.
  await page.keyboard.press("Escape");
  await view("Harbor");
  await tones();
  await enterCityRoom(page, "Dragon");
  await view("Dragon");
  await tap(945, 566); // Return to port directly from Asha’s advice.
  await view("Harbor");
  await enterCityRoom(page, "Atlas");
  await view("Atlas");
  await tap(800, 573);
  await tap(912, 710); // Only buy the two missing lots of each food.
  await expect(canvas).toHaveAttribute("data-balance", "1376");
  await expect(canvas).toHaveAttribute("data-port", "Bombay");
  await view("Atlas");
  await tap(912, 710);
  await view("Flight");
  await expect(canvas).toHaveAttribute("data-flight", "1", { timeout: 8000 });
  await page.reload();
  await view("Flight");
  await expect(canvas).toHaveAttribute("data-flight", "1");
  await expect(canvas).toHaveAttribute("data-cargo", "0,0,0,0,3,3,0,0,0");
  await page.keyboard.press("m");
  await view("Flight");
  await tap(785, 714); // Select 4× to resume the saved flight.
  await expect(canvas).toHaveAttribute("data-flight", "4", { timeout: 6500 });
  await expect(canvas).toHaveAttribute("data-cargo", "0,0,0,0,0,0,0,0,0");
  await tap(439, 456); // Land & forage, then automatically complete the last day.
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-day", "6");
  await expect(canvas).toHaveAttribute("data-port", "Colombo");
  await expect(page.locator("#vista h1")).toHaveText("Colombo");
  await expect(page.locator("#vista .land")).toHaveAttribute(
    "src",
    "./city/colombo.webp",
  );
  await expect(page.getByRole("button", { name: /Manor/ })).toBeVisible();
  // Arriving at a new port must not preselect the return journey.
  await enterCityRoom(page, "Atlas");
  await view("Atlas");
  await tap(912, 710);
  await tap(1336, 40);
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-port", "Colombo");
  await expect(canvas).toHaveAttribute("data-balance", "1376");
  expect(await tones()).toEqual([]);
  expect(errors).toEqual([]);
});

test("a storm resumes offline with reserve supplies and reduced motion", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  const tap = (x: number, y: number) => page.touchscreen.tap(x, y);
  await expect(canvas).toHaveAttribute("data-view", "Harbor", {
    timeout: 12000,
  });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.keyboard.press("a");
  await expect(canvas).toHaveAttribute("data-view", "Atlas");
  await tap(290, 547);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await tap(235, 810);
  await expect(canvas).toHaveAttribute("data-balance", "1376");
  // The Atlas offers only departure once supplied. Pack an extra day in Market.
  await page.keyboard.press("m");
  await expect(canvas).toHaveAttribute("data-view", "Market");
  await tap(55, 474);
  await expect(canvas).toHaveAttribute("data-cargo", "0,0,0,0,5,4,0,0,0");
  await tap(55, 654);
  await expect(canvas).toHaveAttribute("data-balance", "1364");
  await page.keyboard.press("a");
  await expect(canvas).toHaveAttribute("data-view", "Atlas");
  await tap(290, 547);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await tap(270, 810);
  await expect(canvas).toHaveAttribute("data-view", "Flight");
  await expect(canvas).toHaveAttribute("data-cargo", "0,0,0,0,5,5,0,0,0");
  await tap(225, 790); // 2× starts a reduced-motion flight.
  await expect(canvas).toHaveAttribute("data-day", "1");
  await tap(81, 790); // Pause for longer than a full day at 2×.
  await page.waitForTimeout(1800);
  await expect(canvas).toHaveAttribute("data-day", "1");
  await tap(81, 790); // Resume at the same speed.
  await expect(canvas).toHaveAttribute("data-day", "2");
  await context.setOffline(true);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-view", "Flight", {
    timeout: 12000,
  });
  // The flight resumes directly, without visiting the Atlas to preload the meshes.
  await page.evaluate(async () => {
    await Promise.all(
      ["coast", "monsoon", "asha", "wing", "cloud"].map(async (name) => {
        const art = new Image();
        art.src = "./" + name + ".webp";
        await art.decode();
      }),
    );
  });
  await expect(canvas).toHaveAttribute("data-flight", "2");
  await expect(canvas).toHaveAttribute("data-cargo", "0,0,0,0,3,3,0,0,0");
  await tap(297, 790); // 4×, no stop required.
  await expect(canvas).toHaveAttribute("data-view", "Harbor", {
    timeout: 6500,
  });
  await expect(canvas).toHaveAttribute("data-day", "5");
  await expect(canvas).toHaveAttribute("data-port", "Colombo");
  await expect(canvas).toHaveAttribute("data-cargo", "0,0,0,0,0,0,0,0,0");
  await expect(canvas).toHaveAttribute("data-balance", "1364");
  expect(errors).toEqual([]);
});

test("a full hold, a hungry flight and an on-time tavern delivery", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  const view = (name: string) =>
    expect(canvas).toHaveAttribute("data-view", name, { timeout: 12000 });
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
  const bombay = page.waitForResponse("**/tavern-bombay.webp");
  await enterCityRoom(page, "Tavern");
  await view("Tavern");
  expect((await bombay).ok()).toBe(true);
  await tap(320, 798); // Five indigo due in Colombo.
  await expect(canvas).toHaveAttribute("data-contract", "contract");
  await tap(272, 475);
  await expect(canvas).toHaveAttribute("data-contract", "route");
  await tap(195, 805);
  await expect(canvas).toHaveAttribute("data-contract", "contract");
  for (const [topic, y] of [
    ["cargo", 525],
    ["deposit", 575],
    ["fee", 625],
  ] as const) {
    await tap(320, y);
    await expect(canvas).toHaveAttribute("data-contract", topic);
    await page.keyboard.press("Escape");
    await expect(canvas).toHaveAttribute("data-contract", "contract");
  }
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await expect(canvas).toHaveAttribute("data-cargo", "0,0,0,0,2,2,0,0,0");
  await signContract(page);
  await expect(canvas).toHaveAttribute("data-balance", "1275");
  await expect(canvas).toHaveAttribute("data-cargo", "5,0,0,0,2,2,0,0,0");
  await page.keyboard.press("m");
  await view("Market");
  for (let i = 0; i < 2; i++) await tap(246, 474);
  for (let i = 0; i < 2; i++) await tap(245, 654);
  await expect(canvas).toHaveAttribute("data-balance", "649");
  await page.keyboard.press("a");
  await view("Atlas");
  await tap(290, 547);
  await tap(235, 810);
  await tap(290, 810);
  await view("Flight");
  await tap(297, 790);
  await expect(canvas).toHaveAttribute("data-flight", "4", { timeout: 8000 });
  await tap(195, 643); // Press on opens the hold.
  await tap(195, 471); // One 10 kg crystal is too little.
  await tap(195, 687); // Drop is disabled.
  await tap(303, 471); // Both crystals would cover the shortfall.
  await tap(195, 738); // Back discards the draft.
  await expect(canvas).toHaveAttribute("data-cargo", "7,0,0,2,0,0,0,0,0");
  await tap(195, 643);
  await tap(195, 687); // Nothing selected after returning.
  await tap(303, 363); // Select one spare indigo.
  await tap(303, 363); // Restore it.
  await tap(195, 687); // Still cannot fly.
  await tap(87, 255); // Drop a sealed indigo. A spare can fill the order.
  await expect(canvas).toHaveAttribute("data-cargo", "7,0,0,2,0,0,0,0,0");
  await tap(195, 687); // Confirm the 50 kg loss.
  await view("Harbor");
  await expect(canvas).toHaveAttribute("data-day", "5");
  await expect(canvas).toHaveAttribute("data-cargo", "6,0,0,2,0,0,0,0,0");
  await context.setOffline(true);
  const colombo = page.waitForResponse("**/tavern-colombo.webp");
  await page.keyboard.press("t");
  await view("Tavern");
  expect((await colombo).ok()).toBe(true);
  await page.reload();
  await view("Harbor");
  await page.keyboard.press("t");
  await view("Tavern");
  await page.evaluate(async () => {
    await Promise.all(
      ["bombay", "goa", "colombo"].map(async (port) => {
        const art = new Image();
        art.src = "./tavern-" + port + ".webp";
        await art.decode();
      }),
    );
  });
  await tap(300, 520); // Crew tab
  await expect(canvas).toHaveAttribute("data-balance", "625");
  await tap(195, 786); // Buy a round.
  await expect(canvas).toHaveAttribute("data-balance", "607");
  await tap(195, 786); // Full morale prevents another purchase.
  await expect(canvas).toHaveAttribute("data-balance", "607");
  await tap(100, 520); // Jobs tab
  await tap(320, 603); // Deliver directly from Jobs.
  await expect(canvas).toHaveAttribute("data-balance", "1302");
  await expect(canvas).toHaveAttribute("data-cargo", "1,0,0,2,0,0,0,0,0");
});

test("a letter and Vara's branching story fill the board and persist offline", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  const view = (name: string) =>
    expect(canvas).toHaveAttribute("data-view", name, { timeout: 12000 });
  const tap = async (x: number, y: number) => {
    await page.touchscreen.tap(x, y);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  };
  const fly = async (x: number, y: number, port: string) => {
    await page.keyboard.press("a");
    await view("Atlas");
    await tap(x, y);
    await tap(195, 810);
    await view("Flight");
    await tap(297, 790);
    await view("Harbor");
    await expect(canvas).toHaveAttribute("data-port", port);
  };
  await view("Harbor");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await enterCityRoom(page, "Tavern");
  await view("Tavern");
  await tap(320, 700); // Letter below the story.
  await signContract(page);
  await tap(320, 700); // The signed letter now opens Details.
  await expect(canvas).toHaveAttribute("data-contract", "");
  await tap(52, 516); // Back to Jobs.
  await tap(315, 602); // Read the first job.
  await tap(45, 35); // Back to Jobs.
  await tap(315, 602);
  await tap(285, 35); // Departure city previews the same route.
  await expect(canvas).toHaveAttribute("data-contract", "route");
  await tap(50, 35);
  await signContract(page);
  await context.setOffline(true);
  await page.reload();
  await view("Harbor");
  await page.evaluate(async () => {
    const img = new Image();
    for (const art of [
      "vara",
      "lantern",
      "wash",
      "atlas-tall",
      "atlas-square",
      "atlas-wide",
    ]) {
      img.src = "./" + art + ".webp";
      await img.decode();
    }
  });
  await page.keyboard.press("t");
  await view("Tavern");
  await tap(320, 798); // No third contract while both slots are filled.
  await expect(canvas).toHaveAttribute("data-contract", "");
  await fly(136, 325, "Goa");
  await page.keyboard.press("t");
  await view("Tavern");
  await tap(350, 811); // A fourth job is on the next page.
  await tap(45, 810);
  await tap(195, 347); // Ask Rosa about work.
  await tap(195, 700);
  await tap(195, 700); // Review the ready letter.
  await expect(canvas).toHaveAttribute("data-balance", "1418");
  await tap(195, 810); // Deliver from the review, then return to the board.
  await expect(canvas).toHaveAttribute("data-balance", "1454");
  await tap(315, 591); // The choice moved up to the first slot.
  await tap(192, 723); // File the original.
  await page.reload();
  await view("Harbor");
  await fly(109, 231, "Bombay");
  await page.keyboard.press("t");
  await view("Tavern");
  await tap(320, 603); // Deliver the story letter.
  await expect(canvas).toHaveAttribute("data-balance", "1544");
  await trackJournal(page);
  await page.reload();
  await view("Harbor");
  await page.keyboard.press("j");
  await view("Journal");
  await tap(303, 273);
  await page.waitForFunction(() =>
    window.painted.has("Delivered to Bombay on 3 June"),
  );
  await tap(195, 375);
  await page.waitForFunction(() =>
    window.painted.has("Vara signs as chartmaker."),
  );
  await page.evaluate(() => window.painted.clear());
  await tap(195, 617);
  await page.waitForFunction(() =>
    window.painted.has("A warning to the fleet"),
  );
  const quests = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("dragongilt:/Dragongilt/");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const data = db.transaction("saves").objectStore("saves").get("current");
    db.close();
    return new Promise((resolve, reject) => {
      data.onsuccess = () => resolve(data.result.quests);
      data.onerror = () => reject(data.error);
    });
  });
  expect(quests).toMatchObject({
    active: [],
    history: [
      {
        title: "A Name in Ink",
        result: "Completed",
        current: "registry",
        entries: [
          { text: "Accepted in Bombay" },
          { milestone: "passage", rewards: [{ kind: "silver", amount: 18 }] },
          { milestone: "signature" },
          { milestone: "registry", rewards: [{ kind: "silver", amount: 90 }] },
        ],
      },
      { title: "A warning to the fleet", result: "Completed" },
    ],
  });
  await expect(canvas).toHaveAttribute("data-balance", "1544");
});

test("inspect a seal safely, then open it from Cargo and persist the consequences offline", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  const view = (name: string) =>
    expect(canvas).toHaveAttribute("data-view", name, { timeout: 12000 });
  const tap = async (x: number, y: number) => {
    await page.touchscreen.tap(x, y);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
  };
  const saved = () =>
    page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open("dragongilt:/Dragongilt/");
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const query = db.transaction("saves").objectStore("saves").get("current");
      db.close();
      return new Promise((resolve, reject) => {
        query.onsuccess = () => resolve(query.result.quests);
        query.onerror = () => reject(query.error);
      });
    });
  await view("Harbor");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.keyboard.press("t");
  await view("Tavern");
  await tap(320, 700);
  await expect(canvas).toHaveAttribute("data-contract", "contract");
  await page.keyboard.press("Escape");
  await expect(canvas).toHaveAttribute("data-contract", "");
  await view("Tavern");
  await tap(320, 700);
  await signContract(page);
  await page.keyboard.press("c");
  await view("Cargo");
  await tap(160, 236);
  await tap(105, 632);
  await expect.poll(saved).toMatchObject({
    history: [],
    active: [{ dispatch: { to: "Goa", good: null } }],
  });
  await tap(160, 236);
  await tap(284, 632);
  await expect.poll(saved).toMatchObject({
    active: [],
    reputation: { Bombay: -2, Goa: -1, Colombo: 0 },
  });
  await context.setOffline(true);
  await trackJournal(page);
  await page.reload();
  await view("Harbor");
  await page.keyboard.press("j");
  await view("Journal");
  await tap(303, 273);
  await page.waitForFunction(() => window.painted.has("Failed on 1 June"));
  await tap(195, 375);
  await page.waitForFunction(() =>
    window.painted.has("The sailmakers want more blue dye."),
  );
  expect(await saved()).toMatchObject({
    history: [
      {
        result: "Failed",
        intelligence: {
          good: "Indigo",
          port: "Goa",
          day: 1,
          outlook: "strong",
        },
      },
    ],
  });
  await expect(canvas).toHaveAttribute("data-balance", "1400");
});

test("a blocked contract stays readable offline and previewing it leaves the Atlas unselected", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  const view = (name: string) =>
    expect(canvas).toHaveAttribute("data-view", name, { timeout: 12000 });
  const pane = (name: string) =>
    expect(canvas).toHaveAttribute("data-contract", name);
  await view("Harbor");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.reload();
  await view("Harbor");
  await page.keyboard.press("m");
  await view("Market");
  for (let i = 1; i <= 4; i++) {
    await page.touchscreen.tap(246, 474);
    await expect(canvas).toHaveAttribute("data-cargo", i + ",0,0,0,2,2,0,0,0");
  }
  const purse = await canvas.getAttribute("data-balance");
  await page.keyboard.press("t");
  await view("Tavern");
  await page.touchscreen.tap(321, 798);
  await pane("contract");
  const signatureReady = await page.evaluate(() =>
    Array.from(document.fonts).some(
      (face) =>
        face.family.includes("Pinyon Script") && face.status === "loaded",
    ),
  );
  expect(signatureReady).toBe(true);
  await page.touchscreen.tap(275, 475);
  await pane("route");
  await page.setViewportSize({ width: 667, height: 375 });
  await page.touchscreen.tap(56, 26);
  await pane("contract");
  await page.waitForTimeout(350);
  await page.touchscreen.tap(490, 320);
  await page.touchscreen.tap(51, 27);
  await pane("");
  await expect(canvas).toHaveAttribute("data-balance", purse!);
  await expect(canvas).toHaveAttribute("data-cargo", "4,0,0,0,2,2,0,0,0");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.keyboard.press("a");
  await view("Atlas");
  await page.touchscreen.tap(190, 810);
  await view("Atlas");
  await expect(canvas).toHaveAttribute("data-balance", purse!);
  await expect(canvas).toHaveAttribute("data-cargo", "4,0,0,0,2,2,0,0,0");
});

test("signing a contract commits once even if the captain reloads mid-stamp", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  const harbor = () =>
    expect(canvas).toHaveAttribute("data-view", "Harbor", { timeout: 12000 });
  await harbor();
  await page.keyboard.press("t");
  await expect(canvas).toHaveAttribute("data-view", "Tavern");
  await page.touchscreen.tap(320, 798);
  await expect(canvas).toHaveAttribute("data-contract", "contract");
  await page.waitForTimeout(350);
  await page.touchscreen.tap(195, 765);
  await expect(canvas).toHaveAttribute("data-contract", "stamping");
  await page.touchscreen.tap(195, 765);
  await expect(canvas).toHaveAttribute("data-balance", "1275");
  await expect(canvas).toHaveAttribute("data-cargo", "5,0,0,0,2,2,0,0,0");
  await page.reload();
  await harbor();
  await expect(canvas).toHaveAttribute("data-contract", "");
  await expect(canvas).toHaveAttribute("data-balance", "1275");
  await expect(canvas).toHaveAttribute("data-cargo", "5,0,0,0,2,2,0,0,0");
});

test("court access, new trade goods and waiting ashore persist offline", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await trackJournal(page);
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  await expect(canvas).toHaveAttribute("data-view", "Harbor");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const tap = (x: number, y: number) => page.touchscreen.tap(x, y);
  await enterCityRoom(page, "Court");
  await expect(canvas).toHaveAttribute("data-view", "Court");
  await tap(277, 399);
  await page.waitForFunction(() =>
    window.painted.has("You need 6 Reputation in Bombay."),
  );
  await page.keyboard.press("m");
  await expect(canvas).toHaveAttribute("data-view", "Market");
  await page.waitForFunction(() => window.painted.has("Grain (10 kg)"));
  expect(
    await page.evaluate(() =>
      [...window.painted].filter((label) => label.endsWith(" kg)")),
    ),
  ).toEqual([
    "Grain (10 kg)",
    "Indigo (50 kg)",
    "Goats (60 kg)",
    "Chrysalisk (10 kg)",
    "Cotton (35 kg)",
    "Pepper (25 kg)",
  ]);
  // Swipe from the cotton card across the sliders without ordering.
  const touch = await context.newCDPSession(page);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 80, y: 790 }],
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: 80, y: 238 }],
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await page.waitForFunction(() => window.painted.has("Iron (50 kg)"));
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await tap(55, 588);
  await expect(canvas).toHaveAttribute("data-balance", "1330");
  await page.keyboard.press("Escape");
  await expect(canvas).toHaveAttribute("data-view", "Harbor");
  await enterCityRoom(page, "Warehouse");
  await expect(canvas).toHaveAttribute("data-view", "Warehouse");
  await tap(277, 399);
  await page.waitForFunction(() => window.painted.has("7 DAYS"));
  await tap(193, 634);
  await page.waitForFunction(() => window.painted.has("WAIT UNTIL 8 JUNE"));
  await tap(190, 725);
  await expect(canvas).toHaveAttribute("data-day", "7");
  await context.setOffline(true);
  await page.reload();
  await expect(canvas).toHaveAttribute("data-day", "7");
  await expect(canvas).toHaveAttribute("data-cargo", "0,0,0,0,2,2,0,0,1");
  await page.keyboard.press("p");
  await page.waitForFunction(() =>
    [...window.painted].some((t) => t.includes("Weavers’ guild needs")),
  );
});

test("a returning captain delivers stored cloth to the Palace just once", async ({
  page,
}) => {
  const g = begin();
  g.cash = 5000;
  g.quests.reputation.Bombay = 15;
  trade(g, cloth, false, 6);
  trade(g, grain, false, 2);
  waitDays(g, 7);
  await page.setViewportSize({ width: 390, height: 844 });
  await trackJournal(page);
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  await expect(canvas).toHaveAttribute("data-view", "Harbor");
  await page.evaluate(
    (save) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("dragongilt:/Dragongilt/");
        open.onsuccess = () => {
          const tx = open.result.transaction("saves", "readwrite");
          tx.objectStore("saves").put(save, "current");
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    g,
  );
  await page.reload();
  const balance = (amount: number) =>
    expect(canvas).toHaveAttribute("data-balance", String(amount));
  await balance(g.cash);
  const tap = (x: number, y: number) => page.touchscreen.tap(x, y);
  const label = (t: string) =>
    page.waitForFunction((s) => window.painted.has(s), t);
  await page.keyboard.press("w");
  await label("Buy space");
  await tap(190, 727);
  await expect(canvas).toHaveAttribute("data-view", "Bank");
  await tap(190, 614);
  await label("BUY FOR CASH");
  await tap(237, 703);
  await expect(canvas).toHaveAttribute("data-view", "Warehouse");
  await balance(g.cash - 3000);
  await tap(335, 534);
  await label("Cotton   ·   35 kg");
  await tap(335, 534);
  await label("Cloth   ·   20 kg");
  await tap(330, 664);
  await label("STORE 6");
  await tap(195, 734);
  await expect(canvas).toHaveAttribute("data-cargo", "0,0,0,0,4,2,0,0,0");
  await tap(317, 399);
  await label("1 DAY");
  await tap(84, 635);
  await label("WAIT UNTIL 9 JUNE");
  await tap(192, 724);
  await expect(canvas).toHaveAttribute("data-day", "8");
  await tap(155, 399);
  await label("COLLECT 1   ·   RS 1 FEES");
  await tap(330, 664);
  await label("COLLECT 6   ·   RS 1 FEES");
  await tap(195, 734);
  await balance(g.cash - 3001);
  await page.keyboard.press("p");
  await label("Audience");
  await tap(280, 399);
  await label("A royal wedding   ·   by 15 June");
  await tap(190, 629);
  const final = g.cash - 3001 + 6 * 240;
  await balance(final);
  await page.reload();
  await balance(final);
  await page.keyboard.press("p");
  await label("No guild orders today");
});

test("city bank lends and repays in Rs 500 steps and confirms warehouse financing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await trackJournal(page);
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  const tap = (x: number, y: number) => page.touchscreen.tap(x, y);
  const balance = (n: number) =>
    expect(canvas).toHaveAttribute("data-balance", String(n));
  const view = (s: string) => expect(canvas).toHaveAttribute("data-view", s);
  const label = (s: string) =>
    page.waitForFunction((t) => window.painted.has(t), s);
  await view("Harbor");
  await enterCityRoom(page, "Bank");
  await view("Bank");
  await tap(110, 727);
  await balance(1900);
  await label("Next interest charge on 1 July 1805");
  await tap(270, 727);
  await balance(1400);
  await tap(299, 399);
  await label("Private storage in Bombay");
  await tap(180, 611);
  await label("BORROW & BUY");
  await balance(1400);
  await tap(237, 703);
  await view("Warehouse");
  await balance(400);
  await page.reload();
  await view("Harbor");
  await page.keyboard.press("b");
  await label("You owe 2,000");
  await balance(400);
});

test("wheel and keyboard scroll the Market independently of trades and Undo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await trackJournal(page);
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  await expect(canvas).toHaveAttribute("data-view", "Harbor");
  await page.keyboard.press("m");
  await expect(canvas).toHaveAttribute("data-view", "Market");
  await page.mouse.move(120, 500);
  await page.mouse.wheel(0, 600);
  await page.waitForFunction(() => window.painted.has("Iron (50 kg)"));
  await page.mouse.click(245, 768);
  await expect(canvas).toHaveAttribute("data-balance", "1215");
  await page.evaluate(() => window.painted.clear());
  await page.keyboard.press("Home");
  await page.waitForFunction(() => window.painted.has("Indigo (50 kg)"));
  await page.mouse.click(337, 814);
  await expect(canvas).toHaveAttribute("data-balance", "1400");
  await page.keyboard.press("End");
  await page.waitForFunction(() => window.painted.has("Iron (50 kg)"));
  await page.mouse.click(55, 588);
  await expect(canvas).toHaveAttribute("data-balance", "1330");
});

test("Asha advises on a route and the keeper can show terms without signing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await trackJournal(page);
  await page.goto("/Dragongilt/");
  const canvas = page.locator("canvas[data-city]");
  await expect(canvas).toHaveAttribute("data-view", "Harbor");
  const tap = (x: number, y: number) => page.touchscreen.tap(x, y);
  const seen = (label: string) =>
    page.waitForFunction((s) => window.painted.has(s), label);
  await page.keyboard.press("d");
  await seen("How’s the flight to Goa?");
  await tap(190, 614);
  await seen("What should we pack?");
  await tap(190, 614);
  await seen("And the winds?");
  await page.keyboard.press("t");
  await seen("Talk to Yusuf");
  await tap(195, 347);
  await seen("Any work for me?");
  await tap(195, 700);
  await seen("Read the terms");
  await tap(195, 700);
  await expect(canvas).toHaveAttribute("data-contract", "contract");
  await tap(45, 27);
  await expect(canvas).toHaveAttribute("data-contract", "");
  await page.keyboard.press("j");
  await seen("No quests in progress");
  await expect(canvas).toHaveAttribute("data-balance", "1400");
});

for (const [width, height, name, x, y, destination] of [
  [390, 844, "tall", 189, 309, "Goa"],
  [768, 1024, "square", 371, 683, "Colombo"],
  [1366, 768, "wide", 685, 265, "Goa"],
] as const) {
  test(`engraved port names select the right destination on the ${name} Atlas plate`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await trackJournal(page);
    await page.goto("/Dragongilt/");
    const canvas = page.locator("canvas[data-city]");
    await expect(canvas).toHaveAttribute("data-view", "Harbor");
    const plate = page.waitForResponse("**/atlas-" + name + ".webp");
    await page.keyboard.press("a");
    expect((await plate).ok()).toBe(true);
    await page.waitForFunction(() =>
      window.painted.has("Choose a destination"),
    );
    await page.touchscreen.tap(x, y);
    await page.waitForFunction(
      (place) => window.painted.has("Bombay  →  " + place),
      destination,
    );
    await expect(canvas).toHaveAttribute("data-balance", "1400");
    await page.keyboard.press("Escape");
    await expect(canvas).toHaveAttribute("data-view", "Harbor");
  });
}
