import { test, expect } from "vitest";
import { fee } from "../src/jobs";
import {
  begin,
  depart,
  flyDay,
  forage,
  goats,
  goods,
  limit,
  orderTotal,
  provision,
  quote,
  rations,
  restore,
  route,
  trade,
  workAtRoost,
} from "../src/game";
import { average, margin, courierRumour, tavernRumour } from "../src/economy";
import { courierAge, forecast, maxFlightDays } from "../src/weather";

test("tavern sources track local supply and demand independently of courier gossip", () => {
  const g = begin();
  const courier = courierRumour(g);
  expect(tavernRumour(g)).toEqual({ good: "Goats", incoming: true });
  g.books.stock.Colombo[1] = 0;
  expect(tavernRumour(g)).toEqual({ good: "Goats", incoming: true });
  g.books.stock.Bombay[1] = 40;
  expect(tavernRumour(g)).toEqual({ good: "Pepper", incoming: false });
  expect(courierRumour(g)).toEqual(courier);
  g.books.stock.Bombay[goats] = 0;
  expect(workAtRoost(g, "Colombo")).toBe(true);
  expect(g.books.stock.Bombay[1]).toBeLessThan(40);
  expect(g.books.stock.Bombay[goats]).toBeGreaterThan(0);
});

test("Asha hears only other ports and local trades cannot change the news", () => {
  const g = begin();
  const tip = courierRumour(g);
  expect(tip).toEqual({ port: "Colombo", good: "indigo", age: 4 });
  expect(trade(g, 0, false, 10)).toBe(true);
  g.books.stock.Bombay[3] = 0;
  g.books.stock.Colombo[0] = 100;
  expect(courierRumour(g)).toEqual(tip);
  expect(g.books.visits.Colombo).toBeUndefined();
});

test("a storm delays Colombo gossip and a newer courier can overtake an older one", () => {
  let g = begin();
  // Keep the captain ashore while a one-day shortage travels up the coast.
  g.books.stock.Colombo[1] = 0;
  g.books.stock.Colombo[0] = 100;
  expect(forecast("Colombo", "Bombay", 0)).toMatchObject({
    days: 3,
    stormAt: 1,
  });
  const wait = () => {
    g.books.stock.Bombay[goats] = 0;
    expect(workAtRoost(g, "Colombo")).toBe(true);
  };
  wait();
  g.books.stock.Colombo[1] = 24;
  g.books.stock.Colombo[0] = 20;
  g = restore(structuredClone(g));
  wait();
  wait();
  expect(courierRumour(g)?.good).toBe("indigo");
  wait();
  expect(courierRumour(g)).toEqual({ port: "Colombo", good: "pepper", age: 4 });
  wait();
  expect(courierAge("Colombo", "Bombay", 5)).toBe(3);
  expect(courierRumour(g)?.good).toBe("indigo");
  wait();
  wait();
  expect(g.courierStock).toHaveLength(maxFlightDays);
  expect(g.books.visits.Colombo).toBeUndefined();
});

test("older saves wait for a courier instead of reporting a live price", () => {
  const { courierStock, ...saved } = begin();
  const g = restore({ ...saved, day: 10 });
  expect(courierRumour(g)).toBeUndefined();
  expect(depart(g, "Goa")).toBe(true);
  expect(flyDay(g)).toBe(true);
  expect(courierRumour(g)).toMatchObject({ port: "Bombay", age: 1 });
});

test("bulk buys, partial sales and their previews follow the single-lot prices and costs", () => {
  const bulk = begin(),
    singles = begin();
  expect(orderTotal(bulk, 0, false, 10)).toBe(1069);
  trade(bulk, 0, false, 10);
  for (let n = 0; n < 10; n++) trade(singles, 0, false);
  expect(bulk.books).toEqual(singles.books);
  expect(average(bulk, 0)).toBe(106.9);
  expect(quote(bulk, 0)).toBeGreaterThan(quote(begin(), 0));
  const profit = margin(bulk, 0, 3);
  const proceeds = orderTotal(bulk, 0, true, 3);
  const before = bulk.cash;
  trade(bulk, 0, true, 3);
  for (let n = 0; n < 3; n++) trade(singles, 0, true);
  expect(bulk.cash).toBe(before + proceeds);
  expect(bulk.books.realized).toBe(profit);
  expect(bulk.books).toEqual(singles.books);
  expect(bulk.cash).toBe(singles.cash);
  expect(bulk.cargo).toEqual(singles.cargo);
});

test("reversing any purchase restores stock and costs the spread", () => {
  for (const [i] of goods.entries()) {
    const g = begin();
    const n = limit(g, i, false);
    const before = structuredClone(g.books.stock);
    expect(trade(g, i, false, n)).toBe(true);
    expect(trade(g, i, true, n)).toBe(true);
    expect(g.cash).toBeLessThan(1400);
    expect(g.books.stock).toEqual(before);
    expect(g.cargo).toEqual(begin().cargo);
  }
});

test("a rising price limits affordable quantities, and a sold-out port recovers", () => {
  const g = begin();
  g.cash = quote(g, 3) * 2;
  expect(limit(g, 3, false)).toBe(1);
  expect(trade(g, 3, false, 2)).toBe(false);
  g.cash = 3000;
  const lots = g.books.stock.Bombay[3];
  expect(limit(g, 3, false)).toBe(lots);
  trade(g, 3, false, lots);
  expect(g.books.visits.Bombay!.buy[3]).toBe(0);
  expect(limit(g, 3, false)).toBe(0);
  const last = structuredClone(g.books.visits.Bombay);
  depart(g, "Goa");
  flyDay(g);
  expect(g.books.stock.Bombay[3]).toBeGreaterThan(0);
  expect(g.books.visits.Bombay).toEqual(last);
  expect(g.books.visits.Goa!.day).toBe(1);
  expect(g.books.visits.Colombo).toBeUndefined();
  expect(courierRumour(g)).toEqual({
    port: "Colombo",
    good: "pepper",
    age: 4,
  });
  depart(g, "Bombay");
  flyDay(g);
  expect(g.books.visits.Bombay!.day).toBe(2);
  expect(g.books.visits.Bombay!.buy[3]).toBe(quote(g, 3));
});

test("resupply can wait for local stock and buys the exact quote atomically", () => {
  const g = begin();
  g.books.stock.Bombay[goats] = 1;
  const before = structuredClone(g);
  expect(route(g, "Colombo").unavailable).toBe(true);
  expect(provision(g, "Colombo")).toBe(false);
  expect(g).toEqual(before);
  expect(workAtRoost(g, "Colombo")).toBe(true);
  const { cost, crew, dragon } = route(g, "Colombo", true);
  const singles = structuredClone(g);
  expect(trade(singles, rations, false, crew)).toBe(true);
  expect(trade(singles, goats, false, dragon)).toBe(true);
  const cash = g.cash;
  expect(provision(g, "Colombo", true)).toBe(true);
  expect(g.cash).toBe(cash - cost);
  expect(g.books).toEqual(singles.books);
});

test("each arrival tracks its sales against cargo and food costs across reloads", () => {
  let g = begin();
  trade(g, 0, false, 5);
  depart(g, "Goa");
  flyDay(g);
  trade(g, 0, true, 5);
  trade(g, 1, false, 4);
  g = restore(structuredClone(g));
  depart(g, "Bombay");
  flyDay(g);
  trade(g, 1, true, 4);
  expect(g.books.realized).toBe(341);
  expect(g.books.voyages).toEqual([
    { from: "Goa", to: "Bombay", days: 1, food: 12, profit: 127 },
    { from: "Bombay", to: "Goa", days: 1, food: 12, profit: 214 },
  ]);
  expect(g.books.basis).toEqual(goods.map(() => 0));
});

test.each([true, false])(
  "the voyage includes time ashore and charges only food consumed (reserve %s)",
  (reserve) => {
    const g = begin();
    provision(g, "Colombo", reserve);
    depart(g, "Colombo");
    while (g.flight) if (!flyDay(g)) expect(forage(g)).toBe(true);
    expect(g.books.voyages[0]).toMatchObject({
      days: reserve ? 5 : 6,
      food: reserve ? 60 : 48,
    });
  },
);

test("saves predating market history retain their cargo at local replacement cost", () => {
  const { books, flight, ...save } = begin();
  const g = restore({
    ...save,
    port: "Goa",
    day: 10,
    cargo: [1, 2, 0, 0, 2, 1],
  });
  expect(g.books.basis).toEqual([162, 150, 0, 0, 12, 6, 0, 0, 0, 0]);
  expect(g.books.visits.Goa!.day).toBe(10);
  expect(g.books.realized).toBe(0);
  expect(restore(g)).toEqual(g);
});

test.each([
  ["Bombay", "Goa", "Indigo", 5],
  ["Bombay", "Goa", "Indigo", 10],
  ["Goa", "Bombay", "Pepper", 12],
  ["Bombay", "Colombo", "Indigo", 5],
  ["Goa", "Colombo", "Pepper", 12],
  ["Colombo", "Bombay", "Cinnamon", 10],
  ["Colombo", "Goa", "Cinnamon", 12],
  ["Colombo", "Bombay", "Chrysalisk", 8],
  ["Colombo", "Goa", "Chrysalisk", 5],
] as const)(
  "opening export from %s to %s earns the route markup on %s × %i",
  (from, to, good, lots) => {
    const g = begin();
    g.port = from;
    provision(g, to, true);
    const i = goods.indexOf(good);
    const start = g.cash;
    expect(trade(g, i, false, lots)).toBe(true);
    const cost = start - g.cash;
    expect(depart(g, to)).toBe(true);
    while (g.flight) expect(flyDay(g)).toBe(true);
    expect(trade(g, i, true, lots)).toBe(true);
    const profit = g.cash - start;
    const international = from === "Colombo" || to === "Colombo";
    expect(profit / cost).toBeGreaterThanOrEqual(international ? 1 : 0.25);
    if (!international) expect(profit / cost).toBeLessThanOrEqual(0.5);
    expect(profit - g.books.voyages[0].food).toBeGreaterThan(
      international ? 500 : 150,
    );
  },
);

test("a storm still leaves a larger reward for trading your own indigo than taking freight", () => {
  const g = begin();
  const freight = fee("Bombay", "Colombo", 0, 0, 5);
  expect(provision(g, "Colombo", true)).toBe(true);
  expect(trade(g, 0, false, 5)).toBe(true);
  expect(g.books.basis[0]).toBe(515);
  expect(depart(g, "Colombo")).toBe(true);
  while (g.flight) expect(flyDay(g)).toBe(true);
  expect(g.day).toBe(5);
  expect(orderTotal(g, 0, true, 5)).toBe(1323);
  expect(margin(g, 0, 5) - g.books.voyages[0].food).toBe(748);
  expect(margin(g, 0, 5)).toBeGreaterThan(freight);
  // A flooded market can still spoil a lucrative opportunity.
  g.books.stock.Colombo[0] = 100;
  expect(margin(g, 0, 5)).toBeLessThan(515);
});

test("loading older quotes updates only the local visit and preserves acquisition costs", () => {
  const g = begin();
  g.cargo[0] = 5;
  g.books.basis[0] = 220;
  g.books.visits.Bombay!.buy[0] = 42;
  g.books.visits.Goa = {
    day: 0,
    buy: [66, 30, 72, 194, 6, 6],
    sell: [59, 26, 65, 175, 5, 5],
  };
  const loaded = restore(structuredClone(g));
  expect(loaded.books.visits.Bombay!.buy[0]).toBe(100);
  expect(loaded.books.visits.Goa).toEqual(g.books.visits.Goa);
  expect(loaded.books.basis[0]).toBe(220);
});
