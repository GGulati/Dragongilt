import { grain, markets, type Port } from "./world";

export const typical = [20, 24, 18, 9, 32, 16, 36, 22, 18, 20];
const impact = [
  0.015, 0.0075, 0.0075, 0.025, 0.0125, 0.0125, 0.024, 0.013, 0.015, 0.016,
];
export type Law =
  | "Open trade"
  | "Grain reserved"
  | "10% purchase duty"
  | "Free port"
  | "Grain price ceiling";

// A court tender reserves the local supply for the guild. A captain can
// deliver cargo bought earlier, held in storage or brought from elsewhere.
export type Rules = { law: Law; order: { good: number } | null };
export function reserved(city: Rules, i: number) {
  return (
    (city.law === "Grain reserved" && i === grain) || city.order?.good === i
  );
}
export function available(city: Rules, i: number, stock: number) {
  return reserved(city, i) ? 0 : stock;
}

// A bid walks backwards down the ask curve, with duty only on purchases.
export function price(
  port: Port,
  i: number,
  stock: number,
  sell: boolean,
  law: Law = "Open trade",
) {
  const short = typical[i] - stock - Number(sell);
  const pressure = Math.max(
    i === grain ? -0.6 : -0.36,
    Math.min(
      law === "Grain price ceiling" && i === grain ? 0 : 1.2,
      short * impact[i] + Math.max(0, short - typical[i] * 0.7) * 0.06,
    ),
  );
  const ask = Math.max(2, Math.round(markets[port][i] * (1 + pressure)));
  if (sell) return Math.floor(ask * (law === "Free port" ? 0.98 : 0.93));
  return law === "10% purchase duty" ? Math.ceil(ask * 1.1) : ask;
}
