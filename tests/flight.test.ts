import { test, expect } from "vitest";
import {
  begin,
  provision,
  depart,
  flyDay,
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
    expect(g.cargo.slice(-2)).toEqual([4 - i, 4 - i]);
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
  expect(g.cargo.slice(-2)).toEqual([1, 1]);
  expect(flyDay(g)).toBe(true);
  expect(g.flight).toBe(null);
  expect(g.port).toBe("Colombo");
  expect(g.log[0]).toContain("6 days");
  expect(g.log[1]).toContain("forage");
  expect(g.cargo.slice(-2)).toEqual([0, 0]);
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
