import { contract, type Definition } from "./questData";
import { goods, hash, markets, ports, weight, type Port } from "./world";
import { forecast } from "./weather";
import type { Game } from "./game";
import type { Quest } from "./questSave";

// Keep posting order stable. The destination, quantity and terms are
// generated separately and printed below the sender’s request.
const dispatches = [
  [
    "A warning to the fleet",
    "A wreck lies across the harbour mouth. Get this warning to the commodore before he brings the squadron in on the evening tide.",
    { office: "Naval office", signer: "Raghav Naik" },
  ],
  [
    "A factor’s confession",
    "I kept two ledgers. My partners deserve to know which one tells the truth. Take this to their counting house.",
    { office: "Merchant house", signer: "D. Shah" },
  ],
  [
    "The missing fleet",
    "A lookout spotted three of our lost ships. Their families have waited two seasons for word. Fly with this tide.",
    { office: "Harbourmaster’s office", signer: "Manuel Pereira" },
  ],
  [
    "The mint’s new orders",
    "The mint has changed the weight of a rupee. Carry the new orders to the silver merchants before they open.",
    { office: "The mint", signer: "S. Das" },
  ],
  [
    "A captain’s wager",
    "The captain swears his cutter can outrun a dragon. Put this letter in the harbourmaster’s hands before he docks.",
    { office: "Sailors’ mess", signer: "Thomas Bell" },
  ],
  [
    "The auction list",
    "A late bidder has changed the order of sale. The auctioneer needs this list before the first lot goes under the hammer.",
    { office: "Auction house", signer: "I. D’Souza" },
  ],
] as const;
const shippers = [
  { office: "Dyers’ guild", signer: "Devi Rao" },
  { office: "Spice merchants", signer: "K. Menon" },
  { office: "Cinnamon traders", signer: "M. Perera" },
  { office: "Crystal workers", signer: "A. Sen" },
];

const freight = [
  [
    [
      "The dyers’ order",
      "Our last vat runs dry tonight. Carry our indigo to the dyers before the fleet sails, or every bolt will go to market uncoloured.",
    ],
    [
      "Blue sails for the fleet",
      "A blue topsail marks a friendly ship. We have the canvas and the sailmakers. All we lack is your shipment of indigo.",
    ],
    [
      "The printer’s ink",
      "The presses stand idle halfway through a run of sea charts. Bring this indigo so the printers can finish the soundings.",
    ],
  ],
  [
    [
      "The pepper auction",
      "The brokers are holding a place for us at the spice auction. Bring these sacks before they close the bidding.",
    ],
    [
      "The admiral’s table",
      "The admiral has invited half the port to supper. His steward just found weevils in the pepper. Bring him our best.",
    ],
    [
      "Spice for the convoy",
      "The convoy leaves at first light after the last ships come in. The quartermaster still needs this pepper for the crossing.",
    ],
  ],
  [
    [
      "The apothecary’s cure",
      "The apothecary has a queue at her door and an empty spice drawer. Bring her these bundles of cinnamon.",
    ],
    [
      "A wedding feast",
      "Two families have agreed on a wedding date at last. The cooks need this cinnamon in time for the feast.",
    ],
    [
      "The baker’s oath",
      "I promised the bakers fresh cinnamon for the festival loaves. The road is washed out. Will you keep my word?",
    ],
  ],
  [
    [
      "The lampmaker’s lens",
      "The old harbour lens has cracked from edge to edge. Fly this chrysalisk to the lampmaker before the next fog.",
    ],
    [
      "A dragon’s dowry",
      "The bride has asked for a bowl carved from her own hatching crystal. Take this chrysalisk to the carvers.",
    ],
    [
      "Porcelain for court",
      "The court has ordered a new dinner service. Our potters need this chrysalisk to give the glaze its fire.",
    ],
  ],
] as const;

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
  // Freight covers part of the trade forgone. A captain risking their
  // own silver should have more upside on a strong export route.
  const spread = Math.max(0, markets[to][good] - markets[from][good]);
  return (
    courier +
    20 +
    Math.ceil(
      quantity *
        (weight[good] * (0.32 + 0.07 * trip.days) +
          spread * 0.25 +
          markets[from][good] * 0.06),
    )
  );
}

export const questLimit = 2;

export function openFrom(g: Game, port: Port) {
  return g.quests.active.filter((q) => q.from === port);
}

// A signed posting stays in its original slot until the contract closes.
// Older saves can have more than two jobs or multiple jobs from one slot.
export function postings(g: Game): (Definition | Quest)[] {
  const { port: from, day, quests } = g;
  const local = openFrom(g, from);
  const open = local.filter((q) => !q.intro);
  if (local.length >= questLimit)
    return open.sort((a, b) => (a.post ?? "").localeCompare(b.post ?? ""));
  const destinations = ports.filter((p) => p !== from);
  const signed = open[0];
  const occupied =
    signed?.post ?? from + (signed?.dispatch?.good === null ? "/0" : "/1");
  return [0, 1].map((slot) => {
    const post = from + "/" + slot;
    if (signed && post === occupied) return signed;
    const serial = quests.posts[post] ?? 0;
    const seed = hash(day * 97 + ports.indexOf(from) * 31 + serial * 13);
    if (slot === 1) {
      for (const to of destinations) {
        const order = g.region.cities[to].order;
        if (!order) continue;
        const trip = forecast(from, to, day);
        const due = day + trip.days + Number(trip.risk > 0);
        if (due > order.until) continue;
        const good = order.good,
          quantity = Math.min(order.remaining, 3);
        return {
          ...contract(from, {
            title: order.title,
            description:
              "We’ve set aside " +
              goods[good].toLowerCase() +
              " for the court in " +
              to +
              ". Bring it to our guild before the order closes.",
            to,
            good,
            quantity,
            reward: fee(from, to, day, good, quantity) + 100,
            due,
            guild: order.until,
          }),
          sender: {
            office: order.guild,
            signer: shippers[ports.indexOf(from)].signer,
          },
          post,
          key: [post, day, serial, to, good, quantity].join("/"),
        };
      }
    }
    const to = destinations[(seed + slot) % destinations.length];
    const good =
      slot === 0 ? null : (ports.indexOf(from) + ((seed >>> 5) % 4)) % 4;
    const quantity =
      good === null
        ? 0
        : (good === 3 ? 2 : 5) - ((seed >>> 10) % (good === 3 ? 2 : 4));
    const titles = good === null ? dispatches : freight[good];
    const [title, description, sender] = titles[(seed >>> 15) % titles.length];
    const trip = forecast(from, to, day);
    const reward = fee(from, to, day, good, quantity);
    const due = day + trip.days + Number(trip.risk > 0);
    return {
      ...contract(from, {
        title,
        description,
        to,
        good,
        quantity,
        reward,
        due,
      }),
      sender: good === null ? sender : shippers[good],
      post,
      key: post + "/" + day + "/" + serial + "/" + to + "/" + good,
    };
  });
}

export function offers(g: Game): Definition[] {
  return postings(g).filter((job) => !("id" in job));
}
