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
  type Port,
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

type Job = {
  title: string;
  to: Port;
  reward: number;
  good: number | null;
  quantity: number;
};
export type Contract = Job & { due: number };
const board: Record<Port, Job[]> = {
  Bombay: [
    {
      title: "A letter for the pilot",
      to: "Goa",
      reward: 36,
      good: null,
      quantity: 0,
    },
    {
      title: "The dyers’ order",
      to: "Colombo",
      reward: 400,
      good: 0,
      quantity: 5,
    },
  ],
  Goa: [
    {
      title: "A chart for the harbourmaster",
      to: "Colombo",
      reward: 84,
      good: null,
      quantity: 0,
    },
    {
      title: "Pepper for the kitchens",
      to: "Bombay",
      reward: 234,
      good: 1,
      quantity: 4,
    },
  ],
  Colombo: [
    {
      title: "The jeweller’s seal",
      to: "Bombay",
      reward: 92,
      good: null,
      quantity: 0,
    },
    {
      title: "The spice merchant",
      to: "Goa",
      reward: 296,
      good: 2,
      quantity: 4,
    },
  ],
};

export function offers(g: Game): Contract[] {
  return board[g.port].map((job) => {
    const { days, risk } = forecast(g.port, job.to, g.day);
    return { ...job, due: g.day + days + Number(risk > 0) };
  });
}
export function accept(g: Game, index: number) {
  const job = offers(g)[index];
  if (!job || g.flight || g.job) return false;
  g.job = job;
  record(g, "Accepted · " + job.title);
  return true;
}
function voyageIncome(g: Game, amount: number) {
  const voyage = g.books.voyages[0];
  if (voyage) voyage.profit += amount;
}
export function deliver(g: Game) {
  const job = g.job;
  if (!job || g.flight || g.port !== job.to || g.day > job.due) return false;
  if (job.good !== null && g.cargo[job.good] < job.quantity) return false;
  const cost = job.good === null ? 0 : consume(g, job.good, job.quantity);
  voyageIncome(g, job.reward - cost);
  g.cash += job.reward;
  g.job = null;
  record(g, "Delivered to " + job.to + " · " + money(job.reward));
  return true;
}
export function buyRound(g: Game) {
  if (g.flight || g.morale >= 100 || g.cash < roundCost) return false;
  g.cash -= roundCost;
  voyageIncome(g, -roundCost);
  g.morale = Math.min(100, g.morale + moraleStep);
  record(g, "A round for the crew · " + money(roundCost));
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
export function missesDelivery(g: Game, arrival: number) {
  if (!g.job || !g.flight) return false;
  const onward = forecast(g.flight.to, g.job.to, arrival).days;
  return arrival + onward > g.job.due;
}

// The tavern accepts any matching lots, including replacements bought on arrival.
export function deliveryAfterDrop(g: Game, drop: number[]) {
  const job = g.job;
  if (!job || job.good === null || missesDelivery(g, g.day + 1)) return null;
  const { good, quantity } = job;
  const remaining = g.cargo[good] - drop[good];
  return {
    good,
    quantity,
    remaining,
    short: Math.max(0, quantity - remaining),
  };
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
    f.loss = drop.reduce((sum, n, i) => sum + consume(g, i, n), 0);
    record(g, "Abandoned " + shed + " kg · " + money(f.loss));
  }
  record(
    g,
    "Pressed on · " +
      (hungry && tired ? "Both unfed" : hungry ? "Crew unfed" : "Asha unfed"),
  );
  return true;
}
