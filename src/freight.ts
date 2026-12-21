import type { Game } from "./game";
import type { Delivery } from "./questData";
import type { Dispatch } from "./questSave";
import {
  capacity,
  goats,
  load,
  markets,
  rations,
  weight,
  type Port,
} from "./world";
import { forecast } from "./weather";

export function depositRate(reputation: number) {
  return reputation < 0 ? 100 : reputation < 6 ? 25 : 0;
}
export function terms(
  g: Game,
  d: Delivery,
  from: Port = g.port,
  credit = 0,
): Dispatch {
  const good = d.good;
  return {
    from,
    to: d.to,
    good,
    held: d.quantity,
    deposit:
      good === null
        ? 0
        : Math.ceil(
            (markets[from][good] *
              d.quantity *
              depositRate(g.quests.reputation[from] + credit)) /
              100,
          ),
  };
}

// Leave enough space for ordinary provisions. A hold full of locked
// consignments would strand the player at the departure roost.
export function requiredSpace(g: Game, d: Delivery) {
  if (d.good === null) return 0;
  const days = forecast(g.port, d.to, g.day).days;
  const food = [rations, goats].reduce(
    (kg, i) => kg + Math.max(0, days - g.cargo[i]) * weight[i],
    0,
  );
  return Math.max(0, load(g) + weight[d.good] * d.quantity + food - capacity);
}
export function entrusted(g: Game, i: number) {
  return g.quests.active.reduce(
    (sum, q) => sum + (q.dispatch?.good === i ? q.dispatch.held : 0),
    0,
  );
}
export function owned(g: Game, i: number) {
  return g.cargo[i] - entrusted(g, i);
}
export function loadDispatch(g: Game, s: Dispatch) {
  if (s.good !== null) g.cargo[s.good] += s.held;
  g.cash -= s.deposit;
}
export function release(g: Game, s: Dispatch) {
  if (s.good !== null) g.cargo[s.good] -= s.held;
  s.held = 0;
}
