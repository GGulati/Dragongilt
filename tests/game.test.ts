import { test, expect } from "vitest";
import { begin, trade, load, travel, forage, date } from "../src/game";
test("a trading expedition pays for food and returns a profit", () => {
  const g = begin();
  trade(g, 0, false);
  expect(load(g)).toBe(50);
  expect(travel(g, "Goa")).toBe(true);
  trade(g, 0, true);
  trade(g, 1, false);
  travel(g, "Bombay");
  trade(g, 1, true);
  expect(g.cash).toBe(1400 - 42 - 12 + 61 - 30 - 12 + 54);
  expect(load(g)).toBe(0);
  expect(date(g)).toBe("3 June 1805");
});
test("capacity, empty hold and cash limits", () => {
  const g = begin();
  expect(trade(g, 1, true)).toBe(false);
  for (let i = 0; i < 13; i++) trade(g, 0, false);
  expect(trade(g, 0, false)).toBe(false);
  expect(load(g)).toBe(650);
  g.cash = 0;
  expect(trade(g, 3, false)).toBe(false);
  expect(travel(g, "Colombo")).toBe(false);
  expect(forage(g)).toBe(true);
  expect(travel(g, "Goa")).toBe(true);
});
