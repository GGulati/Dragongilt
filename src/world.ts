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
  "Grain",
  "Cotton",
  "Cloth",
  "Iron",
] as const;
export type Good = (typeof goods)[number];
export const rations = goods.indexOf("Rations"),
  goats = goods.indexOf("Goats"),
  grain = goods.indexOf("Grain"),
  cotton = goods.indexOf("Cotton"),
  cloth = goods.indexOf("Cloth"),
  iron = goods.indexOf("Iron");
// Set by the local market, regardless of where the player bought the cargo.
// Indigo and pepper anchor the coastal run. Colombo imports both and
// exports cinnamon and chrysalisk at a much larger spread.
export const markets = {
  Bombay: [100, 120, 185, 210, 4, 8, 43, 53, 96, 70],
  Goa: [162, 75, 180, 204, 6, 6, 26, 86, 153, 111],
  Colombo: [285, 211, 61, 67, 3, 13, 35, 119, 239, 162],
};
export const sky = { Bombay: "Dawn", Goa: "Morning", Colombo: "Moonrise" };
// Cargo masses are whole kilograms. Prices, wages and balances are silver rupees.
export const capacity = 650;
export const weight = [50, 25, 25, 10, 10, 60, 50, 35, 20, 50];

export const roostWage = 12;
const rupees = new Intl.NumberFormat("en-IN");
export function money(amount: number, full = false) {
  const value = rupees.format(amount);
  return full
    ? value + (amount === 1 ? " silver rupee" : " silver rupees")
    : "Rs " + value;
}

export function load(g: { cargo: number[] }) {
  return g.cargo.reduce((a, n, i) => a + n * weight[i], 0);
}

export function hash(n: number) {
  let x = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return (x ^ (x >>> 16)) >>> 0;
}

export type LogEntry = string | { questId: number };
export function record(g: { log: LogEntry[] }, line: LogEntry) {
  g.log = [line, ...g.log].slice(0, 5);
}

export function date(
  g: { day: number },
  includeYear = true,
  month: "long" | "short" = "long",
) {
  return new Date(Date.UTC(1805, 5, g.day + 1)).toLocaleDateString("en-GB", {
    day: "numeric",
    month,
    year: includeYear ? "numeric" : undefined,
    timeZone: "UTC",
  });
}
