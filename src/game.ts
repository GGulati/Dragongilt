import { onQuestEvent } from "./quests";
import { openQuests } from "./questSave";
import type { LegacyJob } from "./questData";
import {
  forecast,
  duration,
  delayed,
  maxFlightDays,
  type Flight,
} from "./weather";
import {
  goods,
  rations,
  goats,
  capacity,
  load,
  weight,
  money,
  roostWage,
  record,
  type LogEntry,
  type Port,
} from "./world";
import {
  openBooks,
  settle,
  remember,
  replenish,
  consume,
  orderTotal,
  limit,
} from "./economy";
export * from "./world";
export { quote, limit, orderTotal } from "./economy";
export function holdLabel(g: Game) {
  return load(g) + " / " + capacity + " kg";
}

export function begin() {
  const cargo = goods.map<number>((_, i) =>
    i === rations || i === goats ? 2 : 0,
  );
  return {
    port: "Bombay" as Port,
    day: 0,
    flight: null as Flight | null,
    cash: 1400,
    morale: 100,
    quests: openQuests(),
    cargo,
    books: openBooks("Bombay", 0, cargo),
    courierStock: [] as Record<Port, number[]>[],
    log: [] as LogEntry[],
    muted: false,
    still: false,
  };
}
export type Game = ReturnType<typeof begin>;
type Added = "books" | "flight" | "quests" | "morale" | "courierStock";
type Save = Omit<Game, Added> &
  Partial<Pick<Game, Exclude<Added, "quests">>> & {
    quests?: Parameters<typeof openQuests>[0];
    job?: LegacyJob | null;
  };
export function restore(saved?: Save): Game {
  if (!saved) return begin();
  // Old journals store completed trades as display strings.
  const log = saved.log.map((line) =>
    typeof line === "string"
      ? line.replace(/£([\d,]+)/g, (_, amount: string) =>
          money(Number(amount.replaceAll(",", ""))),
        )
      : line,
  );
  if (saved.cargo.length === rations) {
    const days = Math.min(
      2,
      Math.floor((capacity - load(saved)) / (weight[rations] + weight[goats])),
    );
    saved = { ...saved, cargo: [...saved.cargo, days, days] };
  }
  const { job, ...state } = saved;
  const game: Game = {
    ...begin(),
    ...state,
    quests: openQuests(saved.quests, job, saved.port),
    flight: saved.flight ?? null,
    log,
    books: saved.books ?? openBooks(saved.port, saved.day, saved.cargo),
  };
  // Refresh local quotes after a price change without revising past visits.
  if (!game.flight) remember(game);
  return game;
}
export function trade(g: Game, i: number, sell: boolean, count = 1) {
  if (!Number.isInteger(count) || count < 1 || count > limit(g, i, sell))
    return false;
  const total = settle(g, i, sell, count);
  remember(g);
  record(
    g,
    `${sell ? "Sold" : "Bought"} ${count} × ${goods[i]} for ${money(total)}`,
  );
  return true;
}
export function route(g: Game, to: Port, reserve = false) {
  const weather = forecast(g.port, to, g.day);
  const days = weather.days + Number(reserve && weather.risk > 0);
  const crew = Math.max(0, days - g.cargo[rations]);
  const dragon = Math.max(0, days - g.cargo[goats]);
  const cost =
    orderTotal(g, rations, false, crew) + orderTotal(g, goats, false, dragon);
  const stock = g.books.stock[g.port];
  const unavailable = crew > stock[rations] || dragon > stock[goats];
  const kg = crew * weight[rations] + dragon * weight[goats];
  const space = Math.max(0, load(g) + kg - capacity);
  return { ...weather, days, crew, dragon, cost, kg, space, unavailable };
}
export function provision(g: Game, to: Port, reserve = false) {
  const { crew, dragon, cost, space, unavailable } = route(g, to, reserve);
  if (g.flight || !cost || unavailable || space || cost > g.cash) return false;
  if (crew) settle(g, rations, false, crew);
  if (dragon) settle(g, goats, false, dragon);
  remember(g);
  record(g, `Supplies for ${to} cost ${money(cost)}`);
  return true;
}
export function depart(g: Game, to: Port) {
  const { days, crew, dragon } = route(g, to);
  if (g.flight || !days || crew || dragon) return false;
  g.flight = {
    from: g.port,
    to,
    started: g.day,
    flown: 0,
    stops: 0,
    foodCost: 0,
    ...forecast(g.port, to, g.day),
  };
  return true;
}
// Plan only from weather already encountered. A single stop replaces
// both missing supplies when the storm uses up the last day of food.
export function flightPlan(g: Game) {
  const f = g.flight!;
  const days = duration(f);
  const remaining = days - f.flown;
  const ashore = f.pressed
    ? 0
    : Math.max(0, remaining - Math.min(g.cargo[rations], g.cargo[goats]));
  return { days, remaining, ashore, arrival: g.day + remaining + ashore };
}
export function grounded(g: Game) {
  return (
    !!g.flight && !g.flight.pressed && (!g.cargo[rations] || !g.cargo[goats])
  );
}
function advanceDay(g: Game) {
  // Capture the markets at departure, including the captain's final trades.
  g.courierStock.unshift(structuredClone(g.books.stock));
  if (g.courierStock.length > maxFlightDays) g.courierStock.pop();
  g.day++;
  onQuestEvent(g, "day");
  replenish(g);
  if (!g.flight) remember(g);
}
export function forage(g: Game) {
  const f = g.flight;
  if (!f || !grounded(g)) return false;
  // Each missing lot has already been consumed, so there is always room to refill it.
  for (const i of [rations, goats]) if (!g.cargo[i]) g.cargo[i] = 1;
  f.stops++;
  advanceDay(g);
  record(g, "Landed to forage for one day.");
  return true;
}
export function flyDay(g: Game) {
  const f = g.flight;
  if (!f || grounded(g)) return false;
  for (const i of [rations, goats])
    if (g.cargo[i]) f.foodCost += consume(g, i, 1);
  f.flown++;
  advanceDay(g);
  if (f.flown === f.stormAt) record(g, "The storm added a day in flight.");
  if (f.flown === duration(f)) {
    const elapsed = g.day - f.started;
    record(
      g,
      `${f.from} to ${f.to} took ${elapsed} day${elapsed === 1 ? "" : "s"}${delayed(f) ? " after a storm" : ""}.`,
    );
    g.port = f.to;
    g.flight = null;
    g.books.voyages.unshift({
      from: f.from,
      to: f.to,
      days: elapsed,
      food: f.foodCost,
      profit: f.loss ? -f.loss : 0,
    });
    g.books.voyages.length = Math.min(6, g.books.voyages.length);
    remember(g);
    onQuestEvent(g, "arrival");
  }
  return true;
}
export function workAtRoost(g: Game, to: Port) {
  const { cost, unavailable } = route(g, to);
  if (g.flight || (!unavailable && g.cash >= cost)) return false;
  advanceDay(g);
  g.cash += roostWage;
  record(g, "Worked at the roost for " + money(roostWage));
  return true;
}
