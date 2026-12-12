import { test, expect } from "vitest";
import {
  begin,
  trade,
  load,
  travel,
  workAtRoost,
  route,
  provision,
  restore,
  date,
  limit,
  rations,
  livestock,
} from "../src/game";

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
  expect(g.cash).toBe(1400 + 5 * (61 - 42) + 4 * (54 - 30));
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
  expect(g.cash).toBe(980);
  expect(trade(g, 0, true, 10)).toBe(true);
  expect(g.cash).toBe(1370);
});
test.each([rations, livestock])(
  "a shortage of either food blocks travel, even with spare cash (%i)",
  (i) => {
    const g = begin();
    trade(g, i, true, 2);
    const before = structuredClone(g);
    expect(travel(g, "Goa")).toBe(false);
    expect(g).toEqual(before);
    expect(provision(g, "Goa")).toBe(true);
    expect(g.cash).toBe(before.cash - (i === rations ? 4 : 8));
    expect(provision(g, "Goa")).toBe(false);
    expect(travel(g, "Goa")).toBe(true);
    expect(g.cargo[i]).toBe(0);
    expect(g.cargo[i === rations ? livestock : rations]).toBe(1);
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
  expect(g.cash).toBe(980);
  trade(g, 0, true, 3);
  g.cash = 0;
  expect(provision(g, "Colombo")).toBe(false);
  expect(workAtRoost(g, "Colombo")).toBe(true);
  expect(workAtRoost(g, "Colombo")).toBe(true);
  expect(workAtRoost(g, "Colombo")).toBe(false);
  expect(provision(g, "Colombo")).toBe(true);
  expect(g.cash).toBe(0);
  expect(travel(g, "Colombo")).toBe(true);
  expect(g.cargo.slice(-2)).toEqual([0, 0]);
});
test("food can be exported for profit in either direction", () => {
  const g = begin();
  trade(g, rations, false, 12);
  travel(g, "Goa");
  trade(g, rations, true, 12);
  expect(g.cash).toBe(1412);
  trade(g, livestock, false, 6);
  travel(g, "Bombay");
  trade(g, livestock, true, 6);
  expect(g.cash).toBe(1418);
  expect(load(g)).toBe(0);
});
test("legacy saves retain existing cargo and get only the provisions that fit", () => {
  for (const [n, days] of [
    [13, 0],
    [11, 1],
    [10, 2],
  ]) {
    const old = { ...begin(), cargo: [n, 0, 0, 0], cash: 56, muted: true };
    const g = restore(old);
    expect(g).toEqual({ ...old, cargo: [n, 0, 0, 0, days, days] });
    expect(load(g)).toBeLessThanOrEqual(650);
  }
  const g = begin();
  travel(g, "Goa");
  expect(restore(g)).toEqual(g);
});
