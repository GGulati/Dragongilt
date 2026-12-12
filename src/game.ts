import { forecast, duration, delayed, type Flight } from "./weather";
export const ports = ["Bombay", "Goa", "Colombo"] as const;
export type Port = (typeof ports)[number];
// Cargo slots are persisted by position. Append new goods after existing ones.
export const goods = [
  "Indigo",
  "Pepper",
  "Cinnamon",
  "Chrysalisk",
  "Rations",
  "Goats",
] as const;
export type Good = (typeof goods)[number];
export const rations = goods.indexOf("Rations"),
  goats = goods.indexOf("Goats");
export const markets = {
  Bombay: [42, 59, 86, 210, 4, 8],
  Goa: [66, 30, 72, 194, 6, 6],
  Colombo: [75, 49, 38, 145, 3, 13],
};
export const sky = { Bombay: "Dawn", Goa: "Morning", Colombo: "Moonrise" };
// Cargo masses are whole kilograms. Prices, wages and balances are silver rupees.
export const capacity = 650;
export const weight = [50, 25, 25, 10, 10, 60];

export const roostWage = 12;
const rupees = new Intl.NumberFormat("en-IN");
export function money(amount: number, full = false) {
  const value = rupees.format(amount);
  return full
    ? value + (amount === 1 ? " silver rupee" : " silver rupees")
    : "Rs " + value;
}
export function holdLabel(g: Game) {
  return load(g) + " / " + capacity + " kg";
}

export function begin() {
  return {
    port: "Bombay" as Port,
    day: 0,
    flight: null as Flight | null,
    cash: 1400,
    cargo: goods.map<number>((_, i) => (i === rations || i === goats ? 2 : 0)),
    log: [] as string[],
    muted: false,
    still: false,
  };
}
export type Game = ReturnType<typeof begin>;
export function load(g: Game) {
  return g.cargo.reduce((a, n, i) => a + n * weight[i], 0);
}
export function restore(saved?: Game): Game {
  if (!saved) return begin();
  saved = { ...begin(), ...saved };
  // Old journals store completed trades as display strings.
  const log = saved.log.map((line) =>
    line.replace(/£([\d,]+)/g, (_, amount: string) =>
      money(Number(amount.replaceAll(",", ""))),
    ),
  );
  if (saved.cargo.length === rations) {
    const days = Math.min(
      2,
      Math.floor((capacity - load(saved)) / (weight[rations] + weight[goats])),
    );
    return { ...saved, log, cargo: [...saved.cargo, days, days] };
  }
  return { ...saved, log };
}
export function date(g: Game) {
  return new Date(Date.UTC(1805, 5, g.day + 1)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
export function quote(g: Game, i: number, sell = false) {
  const price = markets[g.port][i];
  return sell ? Math.floor(price * 0.93) : price;
}
export function limit(g: Game, i: number, sell: boolean) {
  if (g.flight || !Number.isInteger(i) || !goods[i]) return 0;
  return sell
    ? g.cargo[i]
    : Math.min(
        Math.floor(g.cash / quote(g, i)),
        Math.floor((capacity - load(g)) / weight[i]),
      );
}
export function trade(g: Game, i: number, sell: boolean, count = 1) {
  if (!Number.isInteger(count) || count < 1 || count > limit(g, i, sell))
    return false;
  const total = quote(g, i, sell) * count;
  g.cargo[i] += sell ? -count : count;
  g.cash += sell ? total : -total;
  record(
    g,
    `${sell ? "Sold" : "Bought"} ${count} × ${goods[i]} · ${money(total)}`,
  );
  return true;
}
function record(g: Game, line: string) {
  g.log = [line, ...g.log].slice(0, 5);
}
export function route(g: Game, to: Port, reserve = false) {
  const weather = forecast(g.port, to, g.day);
  const days = weather.days + Number(reserve && weather.risk > 0);
  const crew = Math.max(0, days - g.cargo[rations]);
  const dragon = Math.max(0, days - g.cargo[goats]);
  const cost = crew * quote(g, rations) + dragon * quote(g, goats);
  const kg = crew * weight[rations] + dragon * weight[goats];
  const space = Math.max(0, load(g) + kg - capacity);
  return { ...weather, days, crew, dragon, cost, kg, space };
}
export function provision(g: Game, to: Port, reserve = false) {
  const { crew, dragon, cost, space } = route(g, to, reserve);
  if (g.flight || !cost || space || cost > g.cash) return false;
  g.cash -= cost;
  g.cargo[rations] += crew;
  g.cargo[goats] += dragon;
  record(g, `Stocked up for ${to} · ${money(cost)}`);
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
    ...forecast(g.port, to, g.day),
  };
  return true;
}
export function grounded(g: Game) {
  return !!g.flight && (!g.cargo[rations] || !g.cargo[goats]);
}
function advanceDay(g: Game) {
  g.day++;
}
export function forage(g: Game) {
  const f = g.flight;
  if (!f || !grounded(g)) return false;
  // Each missing lot has already been consumed, so there is always room to refill it.
  for (const i of [rations, goats]) if (!g.cargo[i]) g.cargo[i] = 1;
  f.stops++;
  advanceDay(g);
  record(g, "Landed to forage · 1 day ashore");
  return true;
}
export function flyDay(g: Game) {
  const f = g.flight;
  if (!f || grounded(g)) return false;
  g.cargo[rations]--;
  g.cargo[goats]--;
  f.flown++;
  advanceDay(g);
  if (f.flown === f.stormAt) record(g, "Storm diversion · 1 extra flight day");
  if (f.flown === duration(f)) {
    const elapsed = g.day - f.started;
    record(
      g,
      `${f.from} to ${f.to} · ${elapsed} day${elapsed === 1 ? "" : "s"}${delayed(f) ? " · storm" : ""}`,
    );
    g.port = f.to;
    g.flight = null;
  }
  return true;
}
export function workAtRoost(g: Game, to: Port) {
  if (g.flight || g.cash >= route(g, to).cost) return false;
  advanceDay(g);
  g.cash += roostWage;
  record(g, "Worked at the roost · " + money(roostWage));
  return true;
}
