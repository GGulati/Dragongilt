import { test, expect } from "vitest";
import {
  begin,
  provision,
  depart,
  flyDay,
  flightPlan,
  forage,
  grounded,
  goats,
  rations,
  route,
  restore,
  trade,
  workAtRoost,
} from "../src/game";
import { forecast, duration } from "../src/weather";
test("a delayed voyage survives reload, pauses for forage and consumes supplies exactly once", () => {
  let g = begin();
  expect(route(g, "Colombo")).toMatchObject({ days: 4, kg: 140, risk: 50 });
  expect(depart(g, "Colombo")).toBe(false);
  expect(provision(g, "Colombo")).toBe(true);
  expect(depart(g, "Colombo")).toBe(true);
  expect(trade(g, 0, false)).toBe(false);
  expect(workAtRoost(g, "Goa")).toBe(false);
  expect(depart(g, "Goa")).toBe(false);
  expect(forage(g)).toBe(false);
  for (let i = 1; i <= 4; i++) {
    expect(flyDay(g)).toBe(true);
    expect(g.day).toBe(i);
    expect(g.cargo.slice(rations, goats + 1)).toEqual([4 - i, 4 - i]);
    const copy = restore(structuredClone(g));
    expect(copy).toEqual(g);
    g = copy;
  }
  expect(duration(g.flight!)).toBe(5);
  expect(grounded(g)).toBe(true);
  expect(flyDay(g)).toBe(false);
  expect(forage(g)).toBe(true);
  expect(forage(g)).toBe(false);
  expect(g.day).toBe(5);
  expect(g.cargo.slice(rations, goats + 1)).toEqual([1, 1]);
  expect(flyDay(g)).toBe(true);
  expect(g.flight).toBe(null);
  expect(g.port).toBe("Colombo");
  expect(g.log[0]).toContain("6 days");
  expect(g.log[1]).toContain("forage");
  expect(g.cargo.slice(rations, goats + 1)).toEqual([0, 0]);
  expect(flyDay(g)).toBe(false);
});
test("a reserve covers the diversion", () => {
  const g = begin();
  expect(route(g, "Colombo", true).kg).toBe(210);
  provision(g, "Colombo", true);
  depart(g, "Colombo");
  for (let j = 0; j < 5; j++) expect(flyDay(g)).toBe(true);
  expect(g.day).toBe(5);
  expect(g.port).toBe("Colombo");
  expect(g.cargo[rations] + g.cargo[goats]).toBe(0);
});
test("wind and season change forecasts", () => {
  const forecasts = Array.from({ length: 365 }, (_, day) =>
    forecast("Bombay", "Colombo", day),
  );
  expect(new Set(forecasts.map((f) => f.days))).toEqual(new Set([3, 4, 5]));
  expect(new Set(forecasts.map((f) => f.season)).size).toBe(3);
});

test.each([
  [false, false],
  [false, true],
  [true, false],
  [true, true],
])(
  "arrival counts a single day ashore if either food runs short (extra rations %s, goat %s)",
  (crew, dragon) => {
    const g = begin();
    provision(g, "Colombo");
    if (crew) trade(g, rations, false);
    if (dragon) trade(g, goats, false);
    depart(g, "Colombo");
    expect(flightPlan(g)).toEqual({
      days: 4,
      remaining: 4,
      ashore: 0,
      arrival: 4,
    });
    flyDay(g);
    flyDay(g);
    const ashore = crew && dragon ? 0 : 1;
    expect(flightPlan(g)).toEqual({
      days: 5,
      remaining: 3,
      ashore,
      arrival: 5 + ashore,
    });
    flyDay(g);
    flyDay(g);
    expect(grounded(g)).toBe(Boolean(ashore));
    if (ashore) {
      const cash = g.cash;
      expect(forage(g)).toBe(true);
      expect(g.cash).toBe(cash);
      expect(g.cargo.slice(rations, goats + 1)).toEqual([1, 1]);
    }
    expect(flightPlan(g)).toEqual({
      days: 5,
      remaining: 1,
      ashore: 0,
      arrival: 5 + ashore,
    });
    flyDay(g);
    expect(g.day).toBe(5 + ashore);
    expect(g.port).toBe("Colombo");
  },
);
