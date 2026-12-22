import { expect, test } from "vitest";
import {
  begin,
  cloth,
  cotton,
  depart,
  flyDay,
  goods,
  grain,
  limit,
  load,
  orderTotal,
  ports,
  provision,
  quote,
  restore,
  trade,
  waitDays,
  type Game,
} from "../src/game";
import { audience, freePort, relief, supplyCourt } from "../src/court";
import { commission, fields, receive } from "../src/region";
import { fees, storageLimit, transfer, upgrade } from "../src/storage";
import { courierRumour, marketLetter, tavernRumour } from "../src/economy";
import { offers } from "../src/jobs";
import { accept, deliver } from "../src/quests";

function advance(g: Game, n: number) {
  for (let i = 0; i < n; i++) waitDays(g, 1);
}
const reload = (g: Game) => restore(JSON.parse(JSON.stringify(g)));

test("a six-good mid-flight save adds empty slots without changing history", () => {
  const g = begin();
  trade(g, 0, false, 2);
  depart(g, "Goa");
  const { region, ...old } = g;
  old.cargo.length = old.books.basis.length = 6;
  for (const p of ports) old.books.stock[p].length = 6;
  old.books.visits.Bombay!.buy.length = 6;
  const game = restore(old);
  expect(game.region).toEqual(region);
  expect(game.books.basis.slice(6)).toEqual([0, 0, 0]);
  expect(game.cargo.slice(6)).toEqual([0, 0, 0]);
  expect(game.books.visits.Bombay!.buy).toHaveLength(6);
  expect(flyDay(game)).toBe(true);
  expect(game.books.visits.Goa!.buy).toHaveLength(goods.length);
  expect(reload(game)).toEqual(game);
});

test("a workshop needs surplus food and both inputs to make cloth", () => {
  const fed = begin(),
    hungry = begin();
  hungry.books.stock.Bombay[grain] = 0;
  waitDays(fed, 1);
  waitDays(hungry, 1);
  const a = fed.books.stock.Bombay,
    b = hungry.books.stock.Bombay;
  expect(a[cloth] - b[cloth]).toBe(2);
  expect(b[cotton] - a[cotton]).toBe(1);
  expect(b[0] - a[0]).toBe(1);
});

test("three years of seasons, scarcity, recovery and weather delays are reproducible", () => {
  const g = begin(),
    weather = new Set<string>(),
    modes = new Set<string>(),
    yields = new Set<number>();
  let lean = 0,
    peak = 0;
  for (let i = 0; i < 1095; i++) {
    waitDays(g, 1);
    for (const p of ports) {
      const f = fields(p, g.day),
        s = g.books.stock[p];
      if (f.harvest) yields.add(f.surplus);
      if (f.flood) weather.add("flood");
      if (f.sickness) weather.add("sickness");
      if (s.some((n) => !Number.isInteger(n) || n < 0 || n > 150))
        throw Error("Unstable market in " + p + " on day " + g.day);
      if (f.lean && s[grain] < 10) lean++;
      if (f.harvest && s[grain] > 50) peak++;
    }
    for (const ship of g.region.ships) {
      modes.add(ship.mode);
      if (ship.arrival > ship.due) weather.add(ship.mode);
    }
  }
  expect(lean).toBeGreaterThan(0);
  expect(peak).toBeGreaterThan(0);
  expect(yields).toEqual(new Set([10, 20]));
  expect(modes).toEqual(new Set(["ship", "caravan"]));
  expect(weather).toEqual(new Set(["ship", "caravan", "sickness", "flood"]));
  expect(reload(g)).toEqual(g);
});

test("a caravan removes six indigo and beats a late captain to the fleet order exactly once", () => {
  const g = begin();
  advance(g, 5);
  const before = g.books.stock.Bombay[0];
  advance(g, 1);
  expect(g.region.ships[0]).toMatchObject({
    from: "Bombay",
    to: "Goa",
    good: 0,
    mode: "caravan",
    n: 6,
    arrival: 9,
  });
  expect(g.books.stock.Bombay[0]).toBe(before - 6);
  expect(g.region.cities.Goa.order?.remaining).toBe(6);
  const resumed = reload(g);
  advance(resumed, 3);
  expect(resumed.region.cities.Goa.order).toBeNull();
  expect(resumed.region.cities.Goa.arrival).toContain("supplied 6");
  const later = reload(resumed);
  advance(later, 1);
  expect(later.region.cities.Goa.arrival).toBe("");
  advance(g, 4);
  expect(later).toEqual(g);
});

test("reports stay frozen after the fleet is supplied and forecasts never dispatch real ships", () => {
  const g = begin();
  advance(g, 9);
  const tip = courierRumour(g);
  expect(tip).toMatchObject({ port: "Goa", good: "indigo", until: 14 });
  expect(g.region.cities.Goa.order).toBeNull();
  const before = structuredClone(g);
  tavernRumour(g);
  marketLetter(g, "Goa", 5);
  expect(g).toEqual(before);
  expect(courierRumour(reload(g))).toEqual(tip);
});

test("a guild job locks terms, delivers once and releases only excess stock", () => {
  const g = begin();
  advance(g, 6);
  const job = offers(g)[1];
  expect(job.title).toBe("Blue sails for the fleet");
  expect(accept(g, job.key)).toBe(true);
  const q = g.quests.active[0];
  expect(depart(g, "Goa")).toBe(true);
  while (g.flight) expect(flyDay(g)).toBe(true);
  receive(g, "Goa", 0, 5);
  const stock = g.books.stock.Goa[0];
  const cash = g.cash,
    refund = q.dispatch!.deposit;
  const reward = q.milestones[0].rewards![0];
  if (reward.kind !== "silver") throw Error();
  expect(deliver(g, q.id)).toBe(true);
  expect(g.region.cities.Goa.order).toBeNull();
  expect(g.books.stock.Goa[0]).toBe(stock + 2);
  expect(g.cash).toBe(cash + refund + reward.amount);
  expect(deliver(reload(g), q.id)).toBe(false);
});

test("one city's standing gates audiences, commission prices and a seven-day decree", () => {
  const g = begin();
  g.quests.reputation.Goa = 30;
  expect(trade(g, cloth, false, 7)).toBe(true);
  g.region.cities.Bombay.order = commission("Bombay", 0);
  expect(trade(g, cloth, false, 1)).toBe(false);
  expect(supplyCourt(g)).toBe(false);
  g.quests.reputation.Bombay = 6;
  const normal = audience(g);
  expect(normal.n).toBe(6);
  g.quests.reputation.Bombay = 15;
  expect(audience(g).price).toBe(normal.price * 1.25);
  expect(supplyCourt(g)).toBe(true);
  expect(g.cargo[cloth]).toBe(1);
  expect(limit(g, cloth, false)).toBeGreaterThan(0);
  expect(supplyCourt(reload(g))).toBe(false);
  expect(freePort(g)).toBe(false);
  g.quests.reputation.Bombay = 30;
  const bid = quote(g, 0, true);
  expect(freePort(g)).toBe(true);
  expect(quote(g, 0, true)).toBeGreaterThan(bid);
  expect(freePort(g)).toBe(false);
  waitDays(g, 7);
  expect(g.region.cities.Bombay.law).toBe("Open trade");
});

test("grain relief competes with a cash tender and cannot repeatedly earn standing", () => {
  const g = begin();
  g.quests.reputation.Bombay = 6;
  trade(g, grain, false, 4);
  while (g.day < 200 && g.region.cities.Bombay.order?.good !== grain)
    waitDays(g, 1);
  const cash = g.cash,
    bid = quote(g, grain, true);
  expect(limit(g, grain, false)).toBe(0);
  const topUp = reload(g);
  expect(trade(topUp, grain, true, 6)).toBe(true);
  expect(provision(topUp, "Colombo")).toBe(true);
  expect(topUp.cargo[grain]).toBeGreaterThanOrEqual(3);
  expect(supplyCourt(reload(topUp))).toBe(false);
  expect(relief(topUp)).toBe(false);
  expect(depart(topUp, "Colombo")).toBe(true);
  const sell = reload(g);
  expect(supplyCourt(sell)).toBe(true);
  expect(sell.cash - cash).toBe(880);
  expect(sell.quests.reputation.Bombay).toBe(6);
  expect(relief(g)).toBe(true);
  expect(g.quests.reputation.Bombay).toBe(9);
  expect(quote(g, grain, true)).toBeLessThan(bid);
  expect(g.cash).toBe(cash);
  expect(relief(reload(g))).toBe(false);
  expect(g.region.cities.Bombay.law).not.toBe("Grain reserved");
});

test("stored lots are local, have a carrying cost and retain basis across a partial pickup", () => {
  const g = begin();
  g.cash = 20000;
  expect(upgrade(g, 0)).toBe(true);
  expect(trade(g, grain, false, 10)).toBe(true);
  const total = g.books.basis[grain];
  expect(transfer(g, grain, 10, false)).toBe(true);
  const basis = total - g.books.basis[grain];
  expect(g.cargo[grain]).toBe(2);
  expect(depart(g, "Goa")).toBe(true);
  expect(waitDays(g, 1)).toBe(false);
  flyDay(g);
  expect(transfer(g, grain, 1, true)).toBe(false);
  expect(depart(g, "Bombay")).toBe(true);
  flyDay(g);
  advance(g, 28);
  const s = g.region.stores.Bombay!;
  expect(s.cargo[grain]).toBe(9);
  expect(s.basis[grain]).toBe(basis);
  expect(fees(s, grain, 9)).toBe(3);
  const cash = g.cash;
  expect(transfer(g, grain, 3, true)).toBe(true);
  const next = reload(g);
  expect(transfer(next, grain, 6, true)).toBe(true);
  expect(next.cash).toBe(cash - 3);
  expect(next.books.basis[grain]).toBe(basis + 3);
  expect(next.region.stores.Bombay!.cargo[grain]).toBe(0);
  expect(transfer(next, grain, 1, true)).toBe(false);
});

test("storage excludes freight, respects capacity and gives upgrade credit", () => {
  const g = begin();
  g.cash = 80000;
  expect(upgrade(g, 0)).toBe(true);
  expect(accept(g, offers(g)[1].key)).toBe(true);
  expect(storageLimit(g, 0, false)).toBe(0);
  expect(transfer(g, 0, 1, false)).toBe(false);
  waitDays(g, 7);
  expect(g.quests.history[0].result).toBe("Expired");
  for (let i = 0; i < 4; i++) {
    expect(trade(g, 0, false, 10)).toBe(true);
    expect(transfer(g, 0, 10, false)).toBe(true);
    waitDays(g, 7);
  }
  const store = g.region.stores.Bombay!;
  expect(load(store)).toBeLessThanOrEqual(2000);
  const cash = g.cash;
  expect(upgrade(g, 2)).toBe(true);
  expect(g.cash).toBe(cash - 57000);
  expect(upgrade(g, 1)).toBe(false);
});

test.each(["Goa", "Colombo"] as const)(
  "annual five-lot indigo markup to %s meets the route target",
  (to) => {
    const base = begin(),
      markups: number[] = [];
    for (let day = 0; day < 365; day++) {
      const g = structuredClone(base);
      provision(g, to, true);
      if (limit(g, 0, false) >= 5) {
        const cost = orderTotal(g, 0, false, 5);
        if (!trade(g, 0, false, 5) || !depart(g, to))
          throw Error("Departure failed");
        while (g.flight) if (!flyDay(g)) throw Error("Unexpected stop");
        markups.push(orderTotal(g, 0, true, 5) / cost - 1);
      }
      waitDays(base, 1);
    }
    expect(markups.length).toBeGreaterThan(250);
    const median = markups.sort((a, b) => a - b)[
      Math.floor(markups.length / 2)
    ];
    expect(median).toBeGreaterThanOrEqual(to === "Goa" ? 0.25 : 1);
    if (to === "Goa") expect(median).toBeLessThanOrEqual(0.5);
  },
);

test("a harvest investment can pay after winter fees and grain spoilage", () => {
  const g = begin();
  g.cash = 10000;
  upgrade(g, 0);
  advance(g, 174);
  // Isolate the harvest investment from the crew’s starting grain.
  trade(g, grain, true, 2);
  const realized = g.books.realized;
  const opening = g.cash;
  expect(trade(g, grain, false, 10)).toBe(true);
  expect(transfer(g, grain, 10, false)).toBe(true);
  advance(g, 93);
  const n = g.region.stores.Bombay!.cargo[grain];
  expect(n).toBeLessThan(10);
  expect(transfer(g, grain, n, true)).toBe(true);
  expect(trade(g, grain, true, n)).toBe(true);
  expect(g.cash).toBeGreaterThan(opening);
  expect(g.books.realized - realized).toBe(g.cash - opening);
});

test("decrees affect quotes, the full order and last-seen prices consistently", () => {
  const g = begin();
  advance(g, 16);
  expect(g.region.cities.Bombay.law).toBe("10% purchase duty");
  const before = g.cash,
    total = orderTotal(g, 0, false, 3);
  expect(g.books.visits.Bombay!.buy[0]).toBe(quote(g, 0));
  expect(trade(g, 0, false, 3)).toBe(true);
  expect(g.cash).toBe(before - total);
  expect(trade(g, 0, true, 3)).toBe(true);
  expect(g.cash).toBeLessThan(before);
  advance(g, 16);
  expect(g.region.cities.Bombay.law).toBe("Grain price ceiling");
  g.books.stock.Bombay[grain] = 12;
  expect(quote(g, grain)).toBe(4);
  expect(quote(g, grain, true)).toBeLessThan(4);
});
