import { available, price, typical, type Rules } from "./pricing";
import { receive, replenish } from "./region";
import { owned, release } from "./freight";
import type { Dispatch } from "./questSave";
import type { Milestone } from "./questData";
import type { Game } from "./game";
import { courierAge } from "./weather";
import {
  goats,
  capacity,
  load,
  grain,
  goods,
  markets,
  ports,
  weight,
  type Good,
  type Port,
} from "./world";

type Visit = { day: number; buy: number[]; sell: number[] };
type Voyage = {
  from: Port;
  to: Port;
  days: number;
  food: number;
  profit: number;
};

function snapshot(
  port: Port,
  day: number,
  stock: number[],
  city: Rules = { law: "Open trade", order: null },
): Visit {
  return {
    day,
    buy: stock.map((n, i) =>
      available(city, i, n) ? price(port, i, n, false, city.law) : 0,
    ),
    sell: stock.map((n, i) => price(port, i, n, true, city.law)),
  };
}

export function openBooks(port: Port, day: number, cargo: number[]) {
  const stock = {
    Bombay: [...typical],
    Goa: [...typical],
    Colombo: [...typical],
  };
  const visits: Partial<Record<Port, Visit>> = {};
  visits[port] = snapshot(port, day, stock[port]);
  return {
    stock,
    visits,
    // Opening stores and cargo imported from old saves use local replacement value.
    basis: cargo.map((n, i) => n * markets[port][i]),
    realized: 0,
    reliefDraw: 0,
    voyages: [] as Voyage[],
  };
}
export function remember(g: Game) {
  g.books.visits[g.port] = snapshot(
    g.port,
    g.day,
    g.books.stock[g.port],
    g.region.cities[g.port],
  );
}

export function quote(g: Game, i: number, sell = false, offset = 0) {
  const count = g.books.stock[g.port][i] + (sell ? offset : -offset);
  return price(g.port, i, count, sell, g.region.cities[g.port].law);
}
export function orderTotal(
  g: Game,
  i: number,
  sell: boolean,
  quantity: number,
) {
  let sum = 0;
  for (let n = 0; n < quantity; n++) sum += quote(g, i, sell, n);
  return sum;
}
export function limit(g: Game, i: number, sell: boolean) {
  if (g.flight || !Number.isInteger(i) || !goods[i]) return 0;
  if (sell) return owned(g, i);
  const used = load(g);
  const max = Math.min(
    available(g.region.cities[g.port], i, g.books.stock[g.port][i]),
    Math.floor((capacity - used) / weight[i]),
  );
  let left = g.cash;
  for (let j = 0; j < max; j++) {
    left -= quote(g, i, false, j);
    if (left < 0) return j;
  }
  return max;
}
export function average(g: Game, i: number) {
  const n = owned(g, i);
  return n ? g.books.basis[i] / n : 0;
}
// Allocate the book value one lot at a time so partial sales and repeated
// taps round identically, including when the average is half a rupee.
export function costOf(g: Game, i: number, n: number) {
  const basis = g.books.basis[i];
  let left = basis;
  const count = owned(g, i);
  for (let j = 0; j < Math.min(n, count); j++)
    left -= Math.round(left / (count - j));
  return basis - left;
}
export function margin(g: Game, i: number, n: number) {
  return orderTotal(g, i, true, n) - costOf(g, i, n);
}

// Store total book value in whole rupees. The final lot absorbs any rounding.
export function consume(g: Game, i: number, n: number) {
  const cost = costOf(g, i, n);
  g.books.basis[i] -= cost;
  g.cargo[i] -= n;
  return cost;
}
// Check the hold after handing over the order. A gifted lot has no
// acquisition cost and leaves the book value of any existing lots intact.
export function rewardSpace(g: Game, m: Milestone) {
  const d = m.objective;
  const freed =
    d.kind === "delivery" && d.good !== null ? weight[d.good] * d.quantity : 0;
  let kg = load(g) - freed;
  for (const r of m.rewards ?? [])
    if (r.kind === "goods") kg += weight[r.good] * r.quantity;
  return Math.max(0, kg - capacity);
}
export function settleMilestone(g: Game, m: Milestone, shipment?: Dispatch) {
  const d = m.objective;
  const delivery = d.kind === "delivery" && d.good !== null ? d : null;
  const need = delivery ? delivery.quantity - (shipment?.held ?? 0) : 0;
  if (delivery && owned(g, delivery.good!) < need) return false;
  if (rewardSpace(g, m)) return false;
  const cost = delivery ? consume(g, delivery.good!, need) : 0;
  if (delivery?.guild) {
    receive(g, g.port, delivery.good!, delivery.quantity, delivery.guild);
    remember(g);
  }
  if (shipment) {
    release(g, shipment);
    g.cash += shipment.deposit;
  }
  let silver = 0;
  for (const r of m.rewards ?? []) {
    if (r.kind === "goods") g.cargo[r.good] += r.quantity;
    else if (r.kind === "silver") silver += r.amount;
    else g.quests.reputation[g.port] += r.amount;
  }
  g.cash += silver;
  const voyage = g.books.voyages[0];
  if (voyage) voyage.profit += silver - cost;
  return true;
}

// Both trade and resupply validate the whole order before settling any lots.
export function settle(g: Game, i: number, sell: boolean, n: number) {
  const total = orderTotal(g, i, sell, n);
  const book = g.books;
  book.stock[g.port][i] += sell ? n : -n;
  // A flight top-up during a relief drive is drawn from the same town
  // that needs grain. Only a net contribution can earn a court reward.
  if (i === grain && g.region.cities[g.port].order?.good === grain)
    book.reliefDraw = Math.max(0, book.reliefDraw + (sell ? -n : n));
  if (sell) {
    const profit = total - consume(g, i, n);
    book.realized += profit;
    if (book.voyages.length) book.voyages[0].profit += profit;
    g.cash += total;
  } else {
    book.basis[i] += total;
    g.cargo[i] += n;
    g.cash -= total;
  }
  return total;
}

// Compare tomorrow’s local flows with today’s stock. The same isolated
// simulation is used to project a sealed letter without advancing the world.
function project(g: Game, days: number) {
  const copy = {
    ...g,
    region: structuredClone(g.region),
    books: { ...g.books, stock: structuredClone(g.books.stock) },
  };
  for (let i = 0; i < days; i++) {
    copy.day++;
    replenish(copy);
  }
  return copy;
}
export function tavernRumour(g: Game) {
  const next = project(g, 1).books.stock[g.port];
  let change = 0,
    tip: { good: Good; incoming: boolean } | undefined;
  next.forEach((n, i) => {
    const gap = n - g.books.stock[g.port][i];
    if (
      Math.abs(gap) > Math.abs(change) ||
      (Math.abs(change) <= 1 && Math.abs(gap) === 1 && i === goats)
    ) {
      change = gap;
      tip = { good: goods[i], incoming: gap > 0 };
    }
  });
  return tip;
}

export function courierRumour(g: Game) {
  let best = 0;
  let report:
    { port: Port; good: string; age: number; until?: number } | undefined;
  for (const port of ports) {
    if (port === g.port) continue;
    const age = courierAge(port, g.port, g.day);
    // Before the opening day, markets were at their usual levels. For older
    // saves without a record of that day, wait for a real report.
    const stock = age > g.day ? typical : g.courierStock[age - 1]?.[port];
    const news = g.region.reports[age - 1]?.[port];
    if (stock && news?.good >= 0 && news.until >= g.day) {
      return {
        port,
        good: goods[news.good].toLowerCase(),
        age,
        until: news.until,
      };
    }
    stock?.forEach((n, i) => {
      // Rank tips against customary prices, independent of today's local trades.
      const gain = price(port, i, n, true, news?.law) - markets[g.port][i];
      // Prefer strong demand where a shortage is already developing.
      const score = gain * (1 + Math.max(0, typical[i] - n) / typical[i]);
      if (score > best) {
        best = score;
        report = { port, good: goods[i].toLowerCase(), age };
      }
    });
  }
  return report;
}

// Project the normal supply cycle as of the day the seal is broken.
// Further trading can still move the actual bid before arrival.
export function marketLetter(g: Game, to: Port, days: number) {
  const simulation = project(g, days);
  const bids = snapshot(
    to,
    simulation.day,
    simulation.books.stock[to],
    simulation.region.cities[to],
  ).sell;
  const stocks = g.books.stock[g.port];
  const options = bids
    .map((bid, i) => ({ i, bid, spread: bid - quote(g, i) }))
    .filter(
      (o) =>
        o.i !== grain &&
        o.i !== goats &&
        available(g.region.cities[g.port], o.i, stocks[o.i]),
    )
    .sort((a, b) => b.spread - a.spread);
  const { i, bid } = options[0] ?? { i: 0, bid: bids[0] };
  return {
    good: goods[i],
    bid,
    ask: available(g.region.cities[g.port], i, stocks[i]) ? quote(g, i) : 0,
    day: simulation.day,
  };
}
