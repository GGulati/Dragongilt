import { hash, type Port } from "./world";

const southbound = { Bombay: 0, Goa: 1, Colombo: 4 };
// The longest route can lose a day to headwinds and another to a storm.
export const maxFlightDays =
  Math.max(...Object.values(southbound)) -
  Math.min(...Object.values(southbound)) +
  2;

// The same date and direction always give the same forecast, even after reload.
export function forecast(from: Port, to: Port, day: number) {
  const distance = southbound[to] - southbound[from];
  const month = new Date(Date.UTC(1805, 5, day + 1)).getUTCMonth() + 1;
  const summer = month >= 6 && month <= 9;
  const winter = month >= 10 && month <= 12;
  const season = summer ? "SW monsoon" : winter ? "NE monsoon" : "Dry season";
  const seed = hash(
    day * 31 + southbound[from] * 5 + { Bombay: 1, Goa: 2, Colombo: 3 }[to],
  );
  const weather = seed % 10;
  const prevailing = summer ? -1 : winter ? 1 : 0;
  // A positive component is a tailwind. Crosswinds leave the usual passage time intact.
  const wind =
    Math.abs(distance) === 1 && weather >= 2
      ? 0
      : (weather < 5 ? prevailing : weather < 7 ? -prevailing : 0) *
        Math.sign(distance);
  const base = Math.abs(distance);
  const days = base ? Math.max(1, base - wind) : 0;
  const risk = days <= 1 ? 0 : summer ? 50 : winter ? 30 : 10;
  return {
    season,
    wind: wind > 0 ? "Tailwind" : wind < 0 ? "Headwind" : "Crosswind",
    days,
    risk,
    stormAt: (seed >>> 8) % 100 < risk ? Math.floor(days / 2) : null,
  };
}

// A courier leaves each morning. A later departure can overtake an earlier one.
export function courierAge(from: Port, to: Port, today: number) {
  for (let age = 1; age < maxFlightDays; age++) {
    const f = forecast(from, to, today - age);
    if (f.days + Number(f.stormAt !== null) <= age) return age;
  }
  return maxFlightDays;
}
export type Flight = ReturnType<typeof forecast> & {
  from: Port;
  to: Port;
  started: number;
  flown: number;
  stops: number;
  foodCost: number;
  pressed?: boolean;
  loss?: number;
};
export function delayed(f: Flight) {
  return f.stormAt !== null && f.flown >= f.stormAt;
}
// A diversion slows the remaining crossing. Never move the marker back
// or reveal tomorrow's storm in the distance already travelled.
export function flightProgress(f: Flight, fraction: number) {
  const done = delayed(f) ? f.stormAt! : 0;
  const leg = (f.flown + fraction - done) / (duration(f) - done);
  return (done + leg * (f.days - done)) / f.days;
}

export function duration(f: Flight) {
  return f.days + Number(delayed(f));
}
