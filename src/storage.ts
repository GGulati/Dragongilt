import type { Game } from "./game";
import { consume } from "./economy";
import { owned } from "./freight";
import {
  capacity,
  goats,
  goods,
  grain,
  load,
  money,
  rations,
  record,
  weight,
} from "./world";

export const warehouses = [
  { kg: 2000, cost: 3000 },
  { kg: 10000, cost: 15000 },
  { kg: 50000, cost: 60000 },
];
export type Warehouse = {
  level: number;
  cargo: number[];
  basis: number[];
  fees: number[];
  decay: number[];
};
export function upgrade(g: Game, level: number) {
  const old = g.region.stores[g.port];
  const offer = warehouses[level];
  if (g.flight || !offer || level <= (old?.level ?? -1)) return false;
  const cost = offer.cost - (old ? warehouses[old.level].cost : 0);
  if (g.cash < cost) return false;
  g.cash -= cost;
  const empty = () => goods.map(() => 0);
  g.region.stores[g.port] = old
    ? { ...old, level }
    : { level, cargo: empty(), basis: empty(), fees: empty(), decay: empty() };
  record(g, g.port + " warehouse · " + offer.kg + " kg for " + money(cost));
  return true;
}
// Fees accrue in kg-days. Collect whole silver only at pickup.
export function fees(store: Warehouse, i: number, n: number) {
  return n ? Math.ceil((store.fees[i] * n) / store.cargo[i] / 1000) : 0;
}
export function storageLimit(g: Game, i: number, pickup: boolean) {
  const s = g.region.stores[g.port];
  if (g.flight || !s || !goods[i] || i === goats) return 0;
  if (!pickup)
    return Math.min(
      owned(g, i),
      Math.floor((warehouses[s.level].kg - load(s)) / weight[i]),
    );
  let n = Math.min(s.cargo[i], Math.floor((capacity - load(g)) / weight[i]));
  while (n > 0 && fees(s, i, n) > g.cash) n--;
  return n;
}
export function transfer(g: Game, i: number, n: number, pickup: boolean) {
  const s = g.region.stores[g.port];
  if (!s || !Number.isInteger(n) || n < 1 || n > storageLimit(g, i, pickup))
    return false;
  const fee = fees(s, i, pickup ? n : 0);
  if (pickup) {
    const fraction = n / s.cargo[i];
    const basis = Math.round(s.basis[i] * fraction);
    s.basis[i] -= basis;
    s.fees[i] -= Math.round(s.fees[i] * fraction);
    s.decay[i] -= Math.round(s.decay[i] * fraction);
    s.cargo[i] -= n;
    g.books.basis[i] += basis + fee;
    g.cargo[i] += n;
    g.cash -= fee;
  } else {
    s.basis[i] += consume(g, i, n);
    s.cargo[i] += n;
  }
  record(
    g,
    (pickup ? "Collected " : "Stored ") +
      n +
      " × " +
      goods[i] +
      " in " +
      g.port +
      (fee ? " · " + money(fee) + " fees" : ""),
  );
  return true;
}

export function ageStores(g: Game) {
  for (const [port, s] of Object.entries(g.region.stores)) {
    s.cargo.forEach((n, i) => {
      if (!n) return;
      s.fees[i] += n * weight[i];
      if (i !== grain && i !== rations) return;
      // Expected loss of one lot per 300 grain lot-days or 90 ration lot-days.
      const life = i === grain ? 300 : 90;
      s.decay[i] += n;
      const lost = Math.floor(s.decay[i] / life);
      if (!lost) return;
      s.decay[i] %= life;
      s.cargo[i] -= lost;
      record(
        g,
        port + " warehouse lost " + lost + " × " + goods[i] + " to spoilage.",
      );
      // Surviving lots must cover the whole investment.
      if (!s.cargo[i]) {
        g.books.realized -= s.basis[i];
        s.fees[i] = s.basis[i] = s.decay[i] = 0;
      }
    });
  }
}
