export const ports = ["Bombay", "Goa", "Colombo"] as const;
export type Port = (typeof ports)[number];
export const goods = ["Indigo", "Pepper", "Cinnamon", "Chrysalisk"] as const;
export type Good = (typeof goods)[number];
export const markets = {
  Bombay: [42, 59, 86, 210],
  Goa: [66, 30, 72, 194],
  Colombo: [75, 49, 38, 145],
};
export const sky = { Bombay: "Dawn", Goa: "Morning", Colombo: "Moonrise" };
export const capacity = 650;
export const weight = [50, 25, 25, 10];
export function begin() {
  return {
    port: "Bombay" as Port,
    day: 0,
    cash: 1400,
    cargo: goods.map(() => 0),
    log: [] as string[],
    muted: true,
    still: false,
  };
}
export type Game = ReturnType<typeof begin>;
export function load(g: Game) {
  return g.cargo.reduce((a, n, i) => a + n * weight[i], 0);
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
export function trade(g: Game, i: number, sell: boolean) {
  if (!goods[i]) return false;
  const price = quote(g, i, sell);
  if (sell ? !g.cargo[i] : price > g.cash || load(g) + weight[i] > capacity)
    return false;
  g.cargo[i] += sell ? -1 : 1;
  g.cash += sell ? price : -price;
  record(g, `${sell ? "Sold" : "Bought"} ${goods[i]} in ${g.port} · £${price}`);
  return true;
}
function record(g: Game, line: string) {
  g.log = [line, ...g.log].slice(0, 5);
}
export function route(g: Game, to: Port) {
  const days =
    g.port === to
      ? 0
      : [to, g.port].includes("Colombo")
        ? [to, g.port].includes("Bombay")
          ? 4
          : 3
        : 1;
  return { days, cost: days * 12 };
}
export function travel(g: Game, to: Port) {
  const { days, cost } = route(g, to);
  if (!days || g.cash < cost) return false;
  record(g, `${g.port} to ${to} · £${cost} provisions`);
  g.day += days;
  g.port = to;
  g.cash -= cost;
  return true;
}
export function forage(g: Game) {
  if (g.cash >= 48) return false;
  g.day++;
  g.cash += 12;
  record(g, "Worked at the roost · £12");
  return true;
}
