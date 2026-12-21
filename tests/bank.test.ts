import { expect, test } from "vitest";
import { begin, depart, flyDay, restore, waitDays } from "../src/game";
import { bank, borrow, buyWarehouse, propertyOffer, repay } from "../src/bank";

test("city debt earns simple interest during travel and time away", () => {
  const g = begin();
  expect(borrow(g, 3000)).toBe(true);
  expect(bank(g).credit).toBe(0);
  expect(depart(g, "Goa")).toBe(true);
  expect(borrow(g, 1)).toBe(false);
  expect(repay(g, 1)).toBe(false);
  flyDay(g);
  expect(bank(g).due).toBe(0);
  expect(repay(g, 3000)).toBe(false);
  waitDays(g, 30);
  expect(borrow(g, 500)).toBe(true);
  expect(depart(g, "Bombay")).toBe(true);
  flyDay(g);
  const loaded = restore(structuredClone(g));
  expect(bank(loaded)).toMatchObject({
    due: 3096,
    accrued: 96,
    principal: 3000,
  });
  expect(repay(loaded, 596)).toBe(true);
  expect(bank(loaded)).toMatchObject({ due: 2500, credit: 500 });
  expect(repay(loaded, 2500)).toBe(true);
  expect(loaded.banks.Goa.principal).toBe(500);
  expect(loaded.cash).toBe(1804);
});
test("financing needs specific consent, leaves no partial debt and credits the old deed", () => {
  const g = begin();
  expect(propertyOffer(g, 0)).toEqual({
    cost: 3000,
    short: 1600,
    allowed: true,
  });
  expect(buyWarehouse(g, 0, 0)).toBe(false);
  expect(buyWarehouse(g, 1, 13600)).toBe(false);
  expect(g).toEqual(begin());
  expect(buyWarehouse(g, 0, 1600)).toBe(true);
  expect(g.cash).toBe(0);
  expect(g.region.stores.Bombay?.level).toBe(0);
  expect(buyWarehouse(g, 0, 1600)).toBe(false);
  waitDays(g, 1);
  expect(bank(g).due).toBe(1602);
  g.quests.reputation.Bombay = 15;
  expect(buyWarehouse(g, 1, 12000)).toBe(true);
  expect(bank(g).due).toBe(13602);
  expect(g.region.stores.Bombay?.level).toBe(1);
});
test("old saves start clear and reputation limits new borrowing without preventing payment", () => {
  const { banks, ...old } = begin();
  const g = restore(old);
  expect(g.banks).toEqual(banks);
  for (const n of [0, -5, 1.5, Infinity, NaN, 3001])
    expect(borrow(g, n)).toBe(false);
  expect(borrow(g, 500)).toBe(true);
  waitDays(g, 7);
  expect(bank(g).accrued).toBe(4);
  g.quests.reputation.Bombay = -1;
  expect(borrow(g, 1)).toBe(false);
  expect(repay(g, 505)).toBe(false);
  expect(repay(g, 1)).toBe(true);
  expect(repay(g, 503)).toBe(true);
  expect(bank(g).due).toBe(0);
  expect(g.cash).toBe(1396);
});
