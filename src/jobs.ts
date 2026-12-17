import { contract, type Definition } from "./questData";
import { hash, markets, ports, weight, type Port } from "./world";
import { forecast } from "./weather";
import type { Game } from "./game";

const dispatches = [
  "The pilot’s warning",
  "A factor’s confession",
  "The missing fleet",
  "The mint’s new orders",
  "A captain’s wager",
  "The auction list",
];
const freight = [
  ["The dyers’ order", "Blue sails for the fleet", "The printer’s ink"],
  ["The pepper auction", "The admiral’s table", "Spice for the convoy"],
  ["The apothecary’s cure", "A wedding feast", "The baker’s oath"],
  ["The lampmaker’s lens", "A dragon’s dowry", "Porcelain for court"],
];

// Underwriters quote against normal trade values, never a manipulable local bid.
export function fee(
  from: Port,
  to: Port,
  day: number,
  good: number | null,
  quantity: number,
) {
  const trip = forecast(from, to, day);
  const courier = 12 + 24 * trip.days + Math.round(trip.risk * 0.6);
  if (good === null) return courier;
  const spread = Math.max(0, markets[to][good] - markets[from][good]);
  return (
    courier +
    20 +
    Math.ceil(
      quantity *
        (weight[good] * (0.32 + 0.07 * trip.days) +
          spread * 0.6 +
          markets[from][good] * 0.06),
    )
  );
}

// Two independently rotating postings. A route has one mailbag at a time
// so zero-weight letters cannot be stacked indefinitely for a single flight.
export function offers(g: Game): Definition[] {
  const { port: from, day, quests } = g;
  const destinations = ports.filter((p) => p !== from);
  const mail = destinations.filter(
    (to) =>
      !quests.active.some(
        (q) =>
          !q.intro &&
          q.dispatch?.good === null &&
          q.dispatch.from === from &&
          q.dispatch.to === to,
      ),
  );
  return [0, 1].map((slot) => {
    const post = from + "/" + slot;
    const serial = quests.posts[post] ?? 0;
    const seed = hash(day * 97 + ports.indexOf(from) * 31 + serial * 13);
    const letter = slot === 0 && mail.length > 0;
    const to = letter
      ? mail[seed % mail.length]
      : destinations[(seed + slot) % destinations.length];
    const good = letter
      ? null
      : (ports.indexOf(from) + ((seed >>> 5) % 4) + (1 - slot)) % 4;
    const quantity =
      good === null
        ? 0
        : (good === 3 ? 2 : 5) - ((seed >>> 10) % (good === 3 ? 2 : 4));
    const titles = good === null ? dispatches : freight[good];
    const title = titles[(seed >>> 15) % titles.length];
    const trip = forecast(from, to, day);
    const reward = fee(from, to, day, good, quantity);
    const due = day + trip.days + Number(trip.risk > 0);
    return {
      ...contract(from, { title, to, good, quantity, reward, due }),
      post,
      key: post + "/" + day + "/" + serial + "/" + to + "/" + good,
    };
  });
}
