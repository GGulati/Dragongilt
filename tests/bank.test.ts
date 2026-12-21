import { expect, test } from "vitest";
import { begin, depart, flyDay, restore, waitDays } from "../src/game";
import { bank, borrow, buyWarehouse, propertyOffer, repay } from "../src/bank";

test("each Rs 500 costs Rs 50 per full month without compounding", () => {
  const g = begin();
  expect(borrow(g)).toBe(true);
  expect(g.cash).toBe(1900);
  for (const days of [7, 7, 7, 7, 1]) waitDays(g, days);
  expect(bank(g)).toMatchObject({ due: 500, next: 30 });
  waitDays(g, 1);
  expect(bank(g)).toMatchObject({ due: 550, accrued: 50, next: 60 });
  waitDays(g, 30);
  expect(bank(g)).toMatchObject({ due: 600, accrued: 100, payment: 500 });
  expect(repay(g)).toBe(true);
  expect(bank(g)).toMatchObject({
    principal: 0,
    due: 100,
    payment: 100,
    next: undefined,
  });
  waitDays(g, 30);
  expect(bank(g).due).toBe(100);
  expect(repay(g)).toBe(true);
  expect(repay(g)).toBe(false);
  expect(g.cash).toBe(1300);
});

test("each draw gets a full month and repayments retire the oldest principal first", () => {
  const g = begin();
  borrow(g);
  waitDays(g, 7);
  borrow(g);
  const loaded = restore(structuredClone(g));
  for (const days of [7, 7, 7, 1, 1]) waitDays(loaded, days);
  expect(bank(loaded)).toMatchObject({ due: 1050, next: 37 });
  expect(repay(loaded)).toBe(true);
  expect(bank(loaded)).toMatchObject({ principal: 500, accrued: 50, next: 37 });
  waitDays(loaded, 7);
  expect(bank(loaded)).toMatchObject({ due: 600, next: 67 });
});

test("city debt earns simple interest during travel and time away", () => {
  const g = begin();
  expect(borrow(g, 3000)).toBe(true);
  expect(bank(g).credit).toBe(0);
  expect(depart(g, "Goa")).toBe(true);
  expect(borrow(g)).toBe(false);
  expect(repay(g)).toBe(false);
  flyDay(g);
  expect(bank(g).due).toBe(0);
  expect(repay(g)).toBe(false);
  waitDays(g, 30);
  expect(borrow(g)).toBe(true);
  expect(depart(g, "Bombay")).toBe(true);
  flyDay(g);
  expect(bank(g)).toMatchObject({ due: 3300, accrued: 300, principal: 3000 });
  expect(repay(g)).toBe(true);
  expect(bank(g)).toMatchObject({ due: 2800, credit: 0 });
  expect(repay(g, 2800)).toBe(true);
  expect(g.banks.Goa.principal).toBe(500);
  expect(g.cash).toBe(1600);
});

test("financing needs approval in whole installments, returns surplus cash and credits the old deed", () => {
  const g = begin();
  expect(propertyOffer(g, 0)).toEqual({
    cost: 3000,
    short: 2000,
    allowed: true,
  });
  expect(buyWarehouse(g, 0, 1600)).toBe(false);
  expect(buyWarehouse(g, 1, 14000)).toBe(false);
  expect(g).toEqual(begin());
  expect(buyWarehouse(g, 0, 2000)).toBe(true);
  expect(g.cash).toBe(400);
  expect(g.region.stores.Bombay?.level).toBe(0);
  expect(buyWarehouse(g, 0, 2000)).toBe(false);
  waitDays(g, 30);
  expect(bank(g).due).toBe(2200);
  g.quests.reputation.Bombay = 15;
  expect(buyWarehouse(g, 1, 12000)).toBe(true);
  expect(bank(g).due).toBe(14200);
  expect(g.cash).toBe(400);
  expect(g.region.stores.Bombay?.level).toBe(1);
});

test("old saves retain existing balances and start a fresh month", () => {
  const { banks, ...old } = begin();
  const g = restore(old);
  expect(g.banks).toEqual(banks);
  g.banks.Bombay = { principal: 1600, interest: 2000 };
  expect(bank(g)).toMatchObject({ due: 1602, next: 30 });
  waitDays(g, 30);
  expect(bank(g).due).toBe(1762);
  g.cash = 1762;
  for (let i = 0; i < 3; i++) expect(repay(g)).toBe(true);
  expect(bank(g).payment).toBe(262);
  expect(repay(g)).toBe(true);
  expect(bank(g).due).toBe(0);
});

test("only whole installments are allowed and lost reputation never prevents repayment", () => {
  const g = begin();
  for (const n of [0, -5, 1.5, Infinity, NaN, 1, 499, 501, 3500])
    expect(borrow(g, n)).toBe(false);
  expect(borrow(g)).toBe(true);
  g.quests.reputation.Bombay = -1;
  expect(borrow(g)).toBe(false);
  for (const n of [0, 1, 499, 501, 1000]) expect(repay(g, n)).toBe(false);
  expect(repay(g)).toBe(true);
  expect(g.cash).toBe(1400);
});
