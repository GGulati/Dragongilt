import type { Game } from "./game";
import {
  cloth,
  cotton,
  goats,
  goods,
  grain,
  hash,
  iron,
  markets,
  ports,
  rations,
  weight,
  type Port,
} from "./world";
import { forecast, maxFlightDays } from "./weather";
import { price, typical, available, type Law } from "./pricing";
import type { Warehouse } from "./storage";

export const courts = {
  Bombay: {
    seat: "Palace",
    ruler: "Rani Meera",
    motto: "My weavers must have work.",
    harvest: [11, 3],
    exports: [0, cotton, cloth, iron],
  },
  Goa: {
    seat: "Manor",
    ruler: "Lord Duarte",
    motto: "The fleet sails on time.",
    harvest: [10, 2],
    exports: [1, grain, goats],
  },
  Colombo: {
    seat: "Manor",
    ruler: "Lady Anula",
    motto: "Let our feasts be remembered.",
    harvest: [9, 3],
    exports: [2, 3, grain],
  },
};
const requests = {
  Bombay: [
    [cloth, "A royal wedding", "Weavers’ guild"],
    [2, "Perfume for the palace", "Spice merchants"],
    [3, "Crystal chandeliers", "Crystal workers"],
  ],
  Goa: [
    [0, "Blue sails for the fleet", "Dyers’ guild"],
    [iron, "Rivets for the fleet", "Shipwrights"],
    [cotton, "Canvas for the navy", "Weavers’ guild"],
    [cloth, "Harnesses for the roost", "Dragon breeders"],
  ],
  Colombo: [
    [1, "A feast for the envoys", "Spice merchants"],
    [cloth, "Silks for the procession", "Cloth merchants"],
    [iron, "A new banquet hall", "Master builders"],
  ],
} as const;

export function commission(port: Port, cycle: number): Order {
  const [good, title, guild] = requests[port][cycle % requests[port].length];
  const rare = cycle % 4 === 3;
  return {
    good,
    title,
    guild,
    remaining: rare ? 2 : 6,
    unit: markets[port][good] * (rare ? 6 : 2),
    until: cycle * 16 + 14,
  };
}
export type Order = {
  good: number;
  title: string;
  guild: string;
  remaining: number;
  unit: number;
  until: number;
};
type City = {
  order: Order | null;
  reserve: number;
  law: Law;
  relief: boolean;
  freeUntil: number;
  arrival: string;
};
export type Shipment = {
  from: Port;
  to: Port;
  good: number;
  n: number;
  mode: "caravan" | "ship";
  due: number;
  arrival: number;
};
type News = { good: number; until: number; law: Law };
export function sendCouriers(g: Game) {
  const reports = {} as Record<Port, News>;
  for (const port of ports) {
    const { order, law } = g.region.cities[port];
    reports[port] = { good: order?.good ?? -1, until: order?.until ?? 0, law };
  }
  g.region.reports.unshift(reports);
  g.region.reports.length = Math.min(maxFlightDays, g.region.reports.length);
}
export function openRegion() {
  const city = (): City => ({
    order: null,
    reserve: 150,
    law: "Open trade",
    relief: false,
    freeUntil: 0,
    arrival: "",
  });
  return {
    reports: [] as Record<Port, News>[],
    cities: { Bombay: city(), Goa: city(), Colombo: city() },
    ships: [] as Shipment[],
    stores: {} as Partial<Record<Port, Warehouse>>,
  };
}

// A crop belongs to its local harvest year. The rain in the preceding
// growing season and the resulting yield share the same deterministic roll.
export function fields(port: Port, day: number) {
  const d = new Date(Date.UTC(1805, 5, day + 1)),
    month = d.getUTCMonth() + 1;
  const calendar = courts[port].harvest;
  const next =
    calendar.filter((m) => m >= month).sort((a, b) => a - b)[0] ??
    Math.min(...calendar);
  const year = d.getUTCFullYear() + Number(next < month);
  const rain = hash(year * 97 + ports.indexOf(port) * 17 + next) % 6;
  const harvest = month === next;
  const drought = rain === 0;
  const flood =
    day >= 6 &&
    month >= 6 &&
    month <= 10 &&
    hash(Math.floor(day / 6) * 31 + ports.indexOf(port) + 31) % 9 === 0;
  const sickness =
    hash(Math.floor(day / 10) * 37 + ports.indexOf(port) + 59) % 19 === 0;
  const lean = (next - month + 12) % 12 === 1;
  // Seed, dues and subsistence come out first. A tenth less grain
  // halves the amount available for sale.
  const surplus = (drought ? 90 : 100) - 80;
  return { harvest, lean, flood, sickness, drought, next, surplus };
}
export function fieldNews(port: Port, day: number) {
  const f = fields(port, day);
  if (f.flood) return "Floods have cut the cart road.";
  if (f.sickness) return "Herd sickness has slowed the goat trade.";
  if (f.harvest)
    return f.drought
      ? "Drought halved the grain surplus."
      : "Harvest carts are bringing grain to town.";
  if (f.drought) return "Poor rains threaten the next harvest.";
  return f.lean
    ? "Grain stores are running low before harvest."
    : "The farms are sending their usual surplus.";
}

function provisionTown(g: Game, port: Port, f: ReturnType<typeof fields>) {
  const { day } = g,
    s = g.books.stock[port],
    city = g.region.cities[port];
  // Granaries sell through the year. At harvest some of the surplus
  // goes straight to market, and the rest replenishes village stores.
  if (f.harvest) {
    const crop = Math.floor(
      f.surplus * (port === "Goa" ? 1.25 : port === "Bombay" ? 0.8 : 1),
    );
    const fresh = Math.floor(crop / 4);
    city.reserve = Math.min(460, city.reserve + crop - fresh);
    s[grain] += fresh;
  }
  const release = Math.min(
    Math.max(0, city.reserve - 12),
    f.flood || f.lean ? 0 : s[grain] > 52 ? 1 : 2,
  );
  city.reserve -= release;
  s[grain] += release;
  // Small daily arrivals from outlying villages keep staple food available.
  s[grain] += Number(!f.flood && (port === "Goa" || day % 3 === 0));
  const milling = s[grain] > 1 && s[rations] < 36;
  s[grain] = Math.max(
    0,
    s[grain] -
      Number(milling) -
      (s[grain] > 55 ? 4 : port === "Bombay" && day % 3 === 0 ? 2 : 1),
  );
  s[rations] = Math.max(
    0,
    s[rations] +
      (milling ? 2 : 1) -
      (s[rations] > 34
        ? 3
        : s[rations] < 20
          ? 0
          : s[rations] < 30
            ? 1
            : port === "Goa"
              ? 3
              : 2),
  );
  s[goats] = Math.max(
    0,
    s[goats] +
      (f.sickness ? 0 : s[goats] < 14 ? 4 : 2) -
      (s[goats] > 18 ? 3 : s[goats] < 18 ? 1 : 2),
  );

  // The hinterland supplies the local specialties. Import houses
  // release smaller consignments when a good becomes scarce.
  for (const i of [0, 1, 2, 3, cotton, iron]) {
    const home = courts[port].exports.includes(i);
    const buyers =
      i === 0 || i === cotton ? 0 : i === iron && port === "Goa" ? 2 : 1;
    const surplus = s[i] - typical[i];
    const deliveries = home
      ? f.flood
        ? 0
        : buyers +
          1 +
          Number(surplus < 0 || ((i === 0 || i === cotton) && surplus < 2))
      : surplus < (port === "Goa" && i === 0 ? -1 : -3)
        ? buyers + 2
        : buyers;
    const demand =
      buyers +
      Number(i === 3 && port === "Goa" && s[i] > 7) +
      Math.max(0, Math.ceil((surplus - 3) / 4));
    s[i] = Math.max(0, s[i] + deliveries - demand);
  }
  // Coastal pepper auctions take place three times a week.
  if (port === "Bombay" && day % 7 < 3 && s[1] < 27) s[1]++;
  const working = s[grain] >= 8 && s[cotton] > 0 && s[0] > 0;
  const vats = port === "Bombay" ? 2 : 1;
  const dye =
    working &&
    s[cloth] < 24 &&
    (port !== "Colombo" || (day % 5 < 4 && day % 5 !== 0));
  if (dye) {
    s[0]--;
    s[cotton]--;
    s[cloth] += vats;
  }
  s[cloth] = Math.max(
    0,
    s[cloth] +
      Number(s[cloth] < 12) -
      Number(s[cloth] > 0 && (s[cloth] >= 12 || dye)),
  );
}

function fillOrder(city: City, i: number, n: number) {
  const order = city.order;
  if (!order || order.good !== i) return 0;
  const used = Math.min(n, order.remaining);
  order.remaining -= used;
  if (!order.remaining) city.order = null;
  return used;
}

// Deliver a physical consignment once. Guild buyers consume their share
// directly. Relief grain goes to the public market, including subsidized lots.
export function receive(
  g: Game,
  port: Port,
  i: number,
  n: number,
  deadline?: number,
) {
  const city = g.region.cities[port];
  const current = city.order;
  const used =
    current &&
    current.until >= g.day &&
    (!deadline || current.until === deadline)
      ? fillOrder(city, i, n)
      : 0;
  g.books.stock[port][i] += i === grain ? n : n - used;
  if (i === grain) city.law = lawFor(g, port);
  return used;
}

export function lawFor(g: Game, p: Port): Law {
  const city = g.region.cities[p];
  if (g.books.stock[p][grain] < 10) return "Grain reserved";
  if (city.freeUntil > g.day) return "Free port";
  const cycle = Math.floor(g.day / 16);
  if (!cycle) return "Open trade";
  const policies: Law[] = [
    "Free port",
    "10% purchase duty",
    "Grain price ceiling",
    "Open trade",
  ];
  return policies[(cycle + ports.indexOf(p)) % policies.length];
}
function govern(g: Game, p: Port, f: ReturnType<typeof fields>) {
  const c = g.region.cities[p],
    s = g.books.stock[p],
    day = g.day;
  if (c.order && day > c.order.until) c.order = null;
  if (day % 16 === 6 && c.order?.good !== grain) {
    c.order = commission(p, Math.floor(day / 16));
    const i = c.order.good;
    // The public auction takes a first tranche, leaving a fixed private tender.
    s[i] = Math.max(0, s[i] - Math.min(8, Math.floor(s[i] / 2)));
  }
  c.law = lawFor(g, p);
  // Relief pays well enough to divert a captain carrying luxuries.
  // Only a naturally lean month can start a subsidized relief drive.
  if (
    c.law === "Grain reserved" &&
    f.lean &&
    !c.relief &&
    c.order?.good !== grain
  ) {
    c.order = {
      good: grain,
      title: "Emergency bread",
      guild: "Millers’ guild",
      remaining: 4,
      unit: 220,
      until: day + 8,
    };
    c.relief = true;
  }
  if (f.harvest) c.relief = false;
}

function dispatch(g: Game, from: Port) {
  const { cities, ships } = g.region,
    s = g.books.stock[from],
    law = cities[from].law;
  let best = 0,
    chosen: Shipment | undefined;
  for (const to of ports) {
    if (to === from) continue;
    const route = forecast(from, to, g.day);
    const land = from !== "Colombo" && to !== "Colombo" && g.day % 2 === 0;
    const due = g.day + route.days + (land ? 2 : 3);
    const delay = land
      ? fields(from, g.day).flood || fields(to, g.day).flood
        ? 4
        : 0
      : route.stormAt
        ? 2
        : 0;
    for (const good of courts[from].exports) {
      const inbound = ships.reduce(
        (sum, v) => sum + (v.to === to && v.good === good ? v.n : 0),
        0,
      );
      const o = cities[to].order;
      const premium = o?.good === good && o.until >= due ? o : null;
      const stock =
        g.books.stock[to][good] + inbound - (premium?.remaining ?? 0);
      const extra =
        available(cities[from], good, s[good]) - Math.ceil(typical[good] * 0.8);
      const n = Math.min(
        extra,
        typical[good] + 1 - stock,
        Math.floor((land ? 300 : 500) / weight[good]),
      );
      if (n < 1) continue;
      // Pay the premium only on unclaimed lots and price the rest on arrival.
      const tender = Math.max(0, (premium?.remaining ?? 0) - inbound);
      let gain = 0;
      for (let j = 0; j < n; j++) {
        const bid =
          premium && j < tender
            ? premium.unit
            : price(to, good, stock + j, true, cities[to].law);
        gain +=
          bid - price(from, good, s[good] - j, false, law) - route.days * 2;
      }
      const score = gain * (stock < typical[good] / 2 ? 5 : 1);
      if (score > best) {
        best = score;
        chosen = {
          from,
          to,
          good,
          n,
          due,
          arrival: due + delay,
          mode: land ? "caravan" : "ship",
        };
      }
    }
  }
  if (chosen) {
    s[chosen.good] -= chosen.n;
    ships.push(chosen);
  }
}

export function replenish(g: Game) {
  const r = g.region;
  for (const p of ports) r.cities[p].arrival = "";
  r.ships = r.ships.filter((v) => {
    if (v.arrival > g.day) return true;
    const city = r.cities[v.to];
    const taken = receive(g, v.to, v.good, v.n);
    city.arrival = taken
      ? "The " +
        v.mode +
        " supplied " +
        taken +
        " × " +
        goods[v.good] +
        " to the guild."
      : "The " +
        v.mode +
        " from " +
        v.from +
        " brought " +
        v.n +
        " lots of " +
        goods[v.good].toLowerCase() +
        ".";
    return false;
  });
  for (const p of ports) {
    const conditions = fields(p, g.day);
    provisionTown(g, p, conditions);
    govern(g, p, conditions);
  }
  for (const [i, p] of ports.entries())
    if (g.day >= 6 && (g.day + i) % 3 === 0) dispatch(g, p);
}
