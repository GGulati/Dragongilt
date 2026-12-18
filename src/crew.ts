import { owned } from "./freight";
import { deliveries, type Order } from "./quests";
import type { Game } from "./game";
import { consume, costOf } from "./economy";
import {
  capacity,
  goats,
  goods,
  load,
  money,
  rations,
  record,
  weight,
} from "./world";
import { duration, forecast } from "./weather";

export const roundCost = 18;
export const moraleStep = 25;
export const tiredLimit = 350;
export const taverns = {
  Bombay: "The Gilded Kite",
  Goa: "The Pepper Pot",
  Colombo: "The Cinnamon Moon",
};

function voyageIncome(g: Game, amount: number) {
  const voyage = g.books.voyages[0];
  if (voyage) voyage.profit += amount;
}
export function buyRound(g: Game) {
  if (g.flight || g.morale >= 100 || g.cash < roundCost) return false;
  g.cash -= roundCost;
  voyageIncome(g, -roundCost);
  g.morale = Math.min(100, g.morale + moraleStep);
  record(g, "A round for the crew cost " + money(roundCost));
  return true;
}

// The first missed meal can only occur on a storm's extra flight day.
// Asha recovers at the destination roost. Never discard the last meal
// of a provision that is still available for this leg.
export function shortage(g: Game) {
  const tired = !g.cargo[goats];
  const hungry = !g.cargo[rations];
  const limit = tired ? tiredLimit : capacity;
  const excess = Math.max(0, load(g) - limit);
  return { tired, hungry, limit, excess };
}
// When the order is for a different port, allow time for the onward flight.
export function missesDelivery(g: Game, arrival: number, q: Order) {
  if (q.due === undefined || !g.flight) return false;
  const onward = forecast(g.flight.to, q.step.to, arrival).days;
  return arrival + onward > q.due;
}

// A lot can only cover one order. Reassign spare lots after every change.
export function deliveriesAfterDrop(g: Game, drop: number[]) {
  const required = goods.map(() => 0);
  for (const q of deliveries(g)) {
    if (q.step.good !== null && !missesDelivery(g, g.day + 1, q))
      required[q.step.good] += q.step.quantity;
  }
  return required.flatMap((quantity, good) => {
    if (!quantity) return [];
    const remaining = g.cargo[good] - drop[good];
    return [
      { good, quantity, remaining, short: Math.max(0, quantity - remaining) },
    ];
  });
}
export function disposable(g: Game, i: number) {
  return Math.max(0, g.cargo[i] - Number(i === goats || i === rations));
}
export function abandonCost(g: Game, drop: number[]) {
  return drop.reduce((sum, n, i) => sum + costOf(g, i, n), 0);
}
export function pressOn(g: Game, drop: number[]) {
  const f = g.flight;
  if (!f || f.pressed || f.flown + 1 !== duration(f)) return false;
  const { hungry, tired, excess } = shortage(g);
  if (!hungry && !tired) return false;
  if (
    drop.length !== goods.length ||
    !goods.every(
      (_, i) =>
        Number.isInteger(drop[i]) &&
        drop[i] >= 0 &&
        drop[i] <= disposable(g, i),
    )
  )
    return false;
  const shed = drop.reduce((kg, n, i) => kg + n * weight[i], 0);
  if (shed < excess || (!excess && shed)) return false;
  // Only commit once the whole selection has been validated.
  f.pressed = true;
  if (hungry) g.morale = Math.max(0, g.morale - moraleStep);
  if (shed) {
    const abandoned = drop.reduce((sum, n, i) => {
      const personal = Math.min(n, owned(g, i));
      const loss = consume(g, i, personal);
      let remaining = n - personal;
      for (const q of g.quests.active) {
        if (!remaining) break;
        const freight = q.dispatch;
        if (freight?.good !== i) continue;
        const count = Math.min(remaining, freight.held);
        freight.held -= count;
        g.cargo[i] -= count;
        remaining -= count;
      }
      return sum + loss;
    }, 0);
    f.loss = (f.loss ?? 0) + abandoned;
    record(g, "Abandoned " + shed + " kg worth " + money(abandoned));
  }
  record(
    g,
    "Flew on without feeding " +
      (hungry && tired ? "the crew or Asha." : hungry ? "the crew." : "Asha."),
  );
  return true;
}
