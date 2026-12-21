import type { Quest } from "./questSave";
import { date } from "./world";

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
    good === "Indigo" && port === "Goa"
      ? "The sailmakers want more blue dye."
      : "I’ve been following the trade in " + good.toLowerCase() + ".",
    good === "Indigo" && port === "Goa"
      ? "Keep some indigo aside for them."
      : "The bids may change before we land.",
    "By " + day + " in " + port + ",",
    ending,
  ];
}
