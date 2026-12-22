import type { Game } from "./game";
import { owned } from "./freight";
import { consume, remember } from "./economy";
import { receive, lawFor } from "./region";
import { goods, grain, money, record } from "./world";

export function audience(g: Game) {
  const city = g.region.cities[g.port],
    rep = g.quests.reputation[g.port],
    o = city.order;
  const admitted = !g.flight && rep >= 6;
  const eligible = o
    ? Math.max(
        0,
        owned(g, o.good) - (o.good === grain ? g.books.reliefDraw : 0),
      )
    : 0;
  const n = o && admitted ? Math.min(eligible, o.remaining) : 0;
  const price = o ? Math.floor(o.unit * (rep >= 15 ? 1.25 : 1)) : 0;
  const relief = o?.good === grain && n >= 3;
  return {
    admitted,
    eligible,
    rep,
    n,
    price,
    relief,
    open:
      admitted &&
      rep >= 30 &&
      city.law !== "Free port" &&
      city.law !== "Grain reserved",
  };
}
export function supplyCourt(g: Game) {
  const { n, price } = audience(g),
    city = g.region.cities[g.port],
    o = city.order;
  if (!n || !o) return false;
  const profit = n * price - consume(g, o.good, n);
  receive(g, g.port, o.good, n);
  remember(g);
  g.cash += n * price;
  g.books.realized += profit;
  if (g.books.voyages.length) g.books.voyages[0].profit += profit;
  record(
    g,
    o.title + " · " + n + " × " + goods[o.good] + " for " + money(n * price),
  );
  return true;
}
export function relief(g: Game) {
  if (!audience(g).relief) return false;
  const city = g.region.cities[g.port],
    release = Math.min(12, city.reserve);
  g.books.realized -= consume(g, grain, 3);
  city.order = null;
  city.reserve -= release;
  g.books.stock[g.port][grain] += 3 + release;
  g.quests.reputation[g.port] += 3;
  city.law = lawFor(g, g.port);
  remember(g);
  record(
    g,
    "Gave 3 grain in " +
      g.port +
      ". Granary released " +
      release +
      ". +3 Reputation.",
  );
  return true;
}
export function freePort(g: Game) {
  if (!audience(g).open) return false;
  const city = g.region.cities[g.port];
  city.freeUntil = g.day + 7;
  city.law = lawFor(g, g.port);
  remember(g);
  record(g, "Won seven days of free trade in " + g.port + ".");
  return true;
}
