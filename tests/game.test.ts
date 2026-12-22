import { test, expect } from "vitest";
import {
  begin,
  money,
  holdLabel,
  trade,
  load,
  depart,
  flyDay,
  forage,
  type Game,
  type Port,
  workAtRoost,
  route,
  provision,
  restore,
  date,
  limit,
  grain,
  goats,
} from "../src/game";

function travel(g: Game, port: Port) {
  if (!depart(g, port)) return false;
  while (g.flight) if (!flyDay(g) && !forage(g)) return false;
  return true;
}

test("a round trip consumes the original supplies without a passage fee", () => {
  const g = begin();
  expect(load(g)).toBe(140);
  trade(g, 0, false, 5);
  expect(load(g)).toBe(390);
  expect(travel(g, "Goa")).toBe(true);
  trade(g, 0, true, 5);
  trade(g, 1, false, 4);
  expect(travel(g, "Bombay")).toBe(true);
  trade(g, 1, true, 4);
  expect(g.cash).toBe(1400 + (729 - 515) + (428 - 301));
  expect(load(g)).toBe(0);
  expect(date(g)).toBe("3 June 1805");
});
test("bulk orders are all or nothing and bounded by weight, funds and stock", () => {
  const g = begin();
  expect(limit(g, 0, false)).toBe(10);
  expect(limit(g, 3, false)).toBe(6);
  for (const n of [0, NaN, -1, 1.5, 11, Infinity])
    expect(trade(g, 0, false, n)).toBe(false);
  expect(trade(g, 3, false, 7)).toBe(false);
  expect(g).toEqual(begin());
  expect(trade(g, 0, false, 10)).toBe(true);
  expect(limit(g, 0, true)).toBe(10);
  expect(trade(g, 0, true, 11)).toBe(false);
  expect(trade(g, 1, false)).toBe(false);
  expect(g.log).toHaveLength(1);
  expect(g.cash).toBe(331);
  expect(trade(g, 0, true, 10)).toBe(true);
  expect(g.cash).toBe(1321);
});
test.each([grain, goats])(
  "a shortage of either food blocks travel, even with spare cash (%i)",
  (i) => {
    const g = begin();
    trade(g, i, true, 2);
    const before = structuredClone(g);
    expect(travel(g, "Goa")).toBe(false);
    expect(g).toEqual(before);
    expect(provision(g, "Goa")).toBe(true);
    expect(g.cash).toBe(before.cash - (i === grain ? 4 : 8));
    expect(provision(g, "Goa")).toBe(false);
    expect(travel(g, "Goa")).toBe(true);
    expect(g.cargo[i]).toBe(0);
    expect(g.cargo[i === grain ? goats : grain]).toBe(1);
  },
);
test("full holds and low balances reject resupply atomically, with a way to recover", () => {
  const g = begin();
  trade(g, 0, false, 10);
  expect(route(g, "Colombo")).toMatchObject({
    days: 4,
    crew: 2,
    dragon: 2,
    cost: 24,
    space: 130,
  });
  expect(provision(g, "Colombo")).toBe(false);
  expect(g.cash).toBe(331);
  trade(g, 0, true, 3);
  g.cash = 0;
  expect(provision(g, "Colombo")).toBe(false);
  for (let j = 0; j < 6 && g.cash < route(g, "Colombo").cost; j++)
    expect(workAtRoost(g, "Colombo")).toBe(true);
  expect(workAtRoost(g, "Colombo")).toBe(false);
  const remaining = g.cash - route(g, "Colombo").cost;
  expect(provision(g, "Colombo")).toBe(true);
  expect(g.cash).toBe(remaining);
  expect(travel(g, "Colombo")).toBe(true);
  expect(g.cargo.slice(grain, goats + 1)).toEqual([0, 0]);
});
test("one grain supply feeds the crew and can be sold for profit", () => {
  const g = begin();
  expect(travel(g, "Goa")).toBe(true);
  const cash = g.cash;
  expect(trade(g, grain, false, 8)).toBe(true);
  expect(g.cargo[grain]).toBe(9);
  expect(travel(g, "Bombay")).toBe(true);
  expect(g.cargo[grain]).toBe(8);
  expect(trade(g, grain, true, 8)).toBe(true);
  expect(g.cash).toBeGreaterThan(cash);
  expect(load(g)).toBe(0);
});
test("an embargo blocks bulk sales to captains but permits a crew top-up", () => {
  const g = begin();
  g.region.cities.Bombay.law = "Grain reserved";
  g.books.stock.Bombay[grain] = 6;
  expect(trade(g, grain, false)).toBe(false);
  expect(provision(g, "Colombo")).toBe(true);
  expect(g.cargo[grain]).toBe(4);
  expect(g.books.stock.Bombay[grain]).toBe(4);
  expect(provision(g, "Colombo")).toBe(false);
  expect(depart(g, "Colombo")).toBe(true);
});
test("legacy saves retain existing cargo and get only the provisions that fit", () => {
  for (const [n, days] of [
    [13, 0],
    [11, 1],
    [10, 2],
  ]) {
    const { books, flight, ...save } = begin();
    const old = { ...save, cargo: [n, 0, 0, 0], cash: 56, muted: true };
    const g = restore(old);
    expect(g).toMatchObject({
      ...old,
      flight: null,
      cargo: [n, 0, 0, 0, days, days, 0, 0, 0],
    });
    expect(g.books.basis).toEqual([
      100 * n,
      0,
      0,
      0,
      4 * days,
      8 * days,
      0,
      0,
      0,
    ]);
    expect(g.books.visits).toEqual(books.visits);
    expect(restore(g)).toEqual(g);
    expect(load(g)).toBeLessThanOrEqual(650);
  }
  const g = begin();
  travel(g, "Goa");
  expect(restore(g)).toEqual(g);
});

test("hold usage and journal amounts use kilograms and silver rupees", () => {
  const g = begin();
  expect(money(g.cash, true)).toBe("1,400 silver rupees");
  expect(money(1, true)).toBe("1 silver rupee");
  expect(holdLabel(g)).toBe("140 / 650 kg");
  trade(g, 0, false, 10);
  expect(holdLabel(g)).toBe("640 / 650 kg");
  expect(g.log[0]).toBe("Bought 10 × Indigo for Rs 1,069");
  trade(g, 0, true, 10);
  expect(g.log[0]).toBe("Sold 10 × Indigo for Rs 990");
  provision(g, "Colombo");
  expect(g.log[0]).toBe("Supplies for Colombo cost Rs 24");
  travel(g, "Colombo");
  g.cash = 0;
  workAtRoost(g, "Goa");
  expect(g.log[0]).toBe("Worked at the roost for Rs 12");
});

test("existing journal entries keep their amounts when restored", () => {
  const saved = {
    ...begin(),
    log: ["Sold 6 × Chrysalisk · £1170", "Bombay to Goa · 1 day"],
  };
  const g = restore(saved);
  expect(g).toEqual({
    ...saved,
    log: ["Sold 6 × Chrysalisk · Rs 1,170", "Bombay to Goa · 1 day"],
  });
  expect(restore(g)).toEqual(g);
});
