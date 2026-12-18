import type { Quest } from "./questSave";
import { date } from "./world";

const news: Record<string, string[]> = {
  Indigo: [
    "The sailmakers want more blue dye.",
    "They’ve bought up half the indigo already.",
  ],
  Pepper: ["Every spice broker on the quay", "is quietly buying pepper."],
  Cinnamon: [
    "The palace has ordered cinnamon",
    "for a wedding feast fit for a king.",
  ],
  Chrysalisk: [
    "The kilns burn till dawn. The potters",
    "are asking after every lot of chrysalisk.",
  ],
};

export function letterText(hint: NonNullable<Quest["intelligence"]>) {
  // Old letters carry literal quotes. Extract only the subject, port and date.
  const legacy = Array.isArray(hint);
  const [good, day] = legacy
    ? hint[0].split(/\s*·\s*/)
    : [hint.good, date({ day: hint.day }, false)];
  const port = legacy ? hint[1]?.split(" expected bid")[0] : hint.port;
  const outlook = legacy ? "unknown" : hint.outlook;
  const ending = {
    strong: "it should fetch a handsome price.",
    modest: "it might turn a small profit.",
    weak: "I doubt we’ll make a profit on it.",
    unknown: "keep an eye on the bidding.",
  }[outlook];
  return [
    ...(news[good] ?? ["There’s talk of " + good + " on the quay."]),
    "By " + day + " in " + port + ",",
    ending,
  ];
}
