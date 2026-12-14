import type { Game } from "./game";
import { settleDelivery } from "./economy";
import { goods, money, ports, record, type Port } from "./world";
import { forecast } from "./weather";

export type Delivery = {
  kind: "delivery";
  to: Port;
  good: number | null;
  quantity: number;
  reward: number;
  description?: string;
  outcome?: string;
};
type Objective =
  | Delivery
  | { kind: "arrival"; to: Port; next: Objective; description: string }
  | {
      kind: "choice";
      to: Port;
      prompt: string;
      options: { label: string; next: Objective }[];
    };

// A definition is plain data. Snapshot its remaining branches on acceptance
// so a later change to the board can't renegotiate a captain's terms.
export type Definition = {
  key: string;
  title: string;
  from: Port;
  intro?: string;
  requires?: string;
  repeatable?: boolean;
  due?: number;
  step: Objective;
};
export type Quest = Definition & {
  id: number;
  entries: { day: number; text: string }[];
};
export type PastQuest = Quest & {
  result: "Completed" | "Expired";
  ended: number;
};
export type QuestBook = { active: Quest[]; history: PastQuest[] };
export type LegacyJob = Omit<Delivery, "kind"> & { title: string; due: number };
const board: Record<Port, Omit<LegacyJob, "due">[]> = {
  Bombay: [
    {
      title: "A letter for the pilot",
      to: "Goa",
      reward: 36,
      good: null,
      quantity: 0,
    },
    {
      title: "The dyers’ order",
      to: "Colombo",
      reward: 400,
      good: 0,
      quantity: 5,
    },
  ],
  Goa: [
    {
      title: "A chart for the harbourmaster",
      to: "Colombo",
      reward: 84,
      good: null,
      quantity: 0,
    },
    {
      title: "Pepper for the kitchens",
      to: "Bombay",
      reward: 234,
      good: 1,
      quantity: 4,
    },
  ],
  Colombo: [
    {
      title: "The jeweller’s seal",
      to: "Bombay",
      reward: 92,
      good: null,
      quantity: 0,
    },
    {
      title: "The spice merchant",
      to: "Goa",
      reward: 296,
      good: 2,
      quantity: 4,
    },
  ],
};

const stories: Definition[] = [
  {
    key: "name-in-ink",
    title: "A Name in Ink",
    from: "Bombay",
    intro:
      "A reef chart lies open on the bar. The pilot signed it. The captain signed it. Vara, the dragon who mapped the reef, appears only on the cargo list.",
    step: {
      kind: "arrival",
      to: "Goa",
      description:
        "The chart is safe in your Journal. Find Vara at The Pepper Pot in Goa.",
      next: {
        kind: "choice",
        to: "Goa",
        prompt:
          "Vara dips a claw in ink. “One copy for the registry, or a hundred for the pilots? Where would you put my name?”",
        options: [
          {
            label: "File the original",
            next: {
              kind: "delivery",
              to: "Bombay",
              good: null,
              quantity: 0,
              reward: 90,
              description:
                "Carry Vara’s signed chart back to the registry. Her clerk waits at The Gilded Kite.",
              outcome:
                "The clerk strikes out ‘cargo’. Vara signs as chartmaker.",
            },
          },
          {
            label: "Print a hundred",
            next: {
              kind: "delivery",
              to: "Colombo",
              good: 0,
              quantity: 2,
              reward: 240,
              description:
                "The printers need indigo. Two lots will put Vara’s name on a hundred charts.",
              outcome:
                "A hundred charts dry on the quay. Each bears Vara’s print.",
            },
          },
        ],
      },
    },
  },
  {
    key: "night-school",
    requires: "name-in-ink",
    title: "The Night School",
    from: "Colombo",
    intro:
      "Vara has a classroom above the quay in Goa. Her pupils work until dusk. The spice merchants offer to pay for lessons if you bring cinnamon to the school.",
    step: {
      kind: "delivery",
      to: "Goa",
      good: 2,
      quantity: 2,
      reward: 156,
      description:
        "Meet the spice merchant at The Pepper Pot in Goa. Bring two lots of cinnamon for Vara’s pupils.",
      outcome: "Vara sets out the cinnamon sticks to teach the tides.",
    },
  },
];

function contract(from: Port, job: LegacyJob): Definition {
  const { title, due, ...terms } = job;
  return {
    key: from + "/" + title,
    from,
    title,
    due,
    repeatable: true,
    step: { kind: "delivery", ...terms },
  };
}
export function openQuests(
  legacy?: LegacyJob | null,
  port: Port = "Bombay",
): QuestBook {
  if (!legacy) return { active: [], history: [] };
  // Old saves did not record when the job was taken. Never invent a date.
  const from =
    ports.find((port) => board[port].some((j) => j.title === legacy.title)) ??
    port;
  return {
    active: [{ ...contract(from, legacy), id: 1, entries: [] }],
    history: [],
  };
}

export function offers(g: Game) {
  return board[g.port].map((job) => {
    const { days, risk } = forecast(g.port, job.to, g.day);
    return contract(g.port, { ...job, due: g.day + days + Number(risk > 0) });
  });
}
function eligible(g: Game, def: Definition) {
  const completed = (key: string) =>
    g.quests.history.some((q) => q.key === key && q.result === "Completed");
  return (
    (!def.requires || completed(def.requires)) &&
    (def.repeatable || !completed(def.key)) &&
    !g.quests.active.some((q) => q.key === def.key)
  );
}
export function nextStory(g: Game) {
  return stories.find((s) => eligible(g, s));
}
export function activeStory(g: Game) {
  return g.quests.active.find((q) => q.intro);
}
export function accept(g: Game, key: string) {
  const def = [...offers(g), ...stories].find((d) => d.key === key);
  if (!def || g.flight || def.from !== g.port || !eligible(g, def))
    return false;
  const { active, history } = g.quests;
  active.push({
    ...structuredClone(def),
    id: active.length + history.length + 1,
    entries: [{ day: g.day, text: "Accepted in " + g.port }],
  });
  record(g, "Accepted · " + def.title);
  return true;
}
function close(g: Game, q: Quest, result: PastQuest["result"]) {
  const book = g.quests;
  book.active.splice(book.active.indexOf(q), 1);
  book.history.unshift({ ...q, result, ended: g.day });
}

// Day changes happen before arrival, even on a stop to forage. The entire
// due date is playable. Only the simulation emits these two events.
export function onQuestEvent(g: Game, event: "day" | "arrival") {
  for (const q of [...g.quests.active]) {
    if (event === "day" && q.due !== undefined && g.day > q.due) {
      close(g, q, "Expired");
      record(g, "Expired · " + q.title);
    } else if (
      event === "arrival" &&
      q.step.kind === "arrival" &&
      q.step.to === g.port
    ) {
      q.entries.push({ day: g.day, text: "Arrived in " + g.port });
      q.step = q.step.next;
      record(g, q.title + " · Visit the tavern in " + g.port);
    }
  }
}
export function choose(g: Game, id: number, choice: number) {
  const q = g.quests.active.find((q) => q.id === id);
  if (!q || g.flight || q.step.kind !== "choice" || q.step.to !== g.port)
    return false;
  const option = q.step.options[choice];
  if (!option) return false;
  q.entries.push({ day: g.day, text: option.label });
  q.step = option.next;
  record(g, q.title + " · " + option.label);
  return true;
}

export type Order = Quest & { step: Delivery };
export function deliveries(g: Game) {
  return g.quests.active.filter((q): q is Order => q.step.kind === "delivery");
}
export function missing(g: Game, d: Delivery) {
  return d.good === null ? 0 : Math.max(0, d.quantity - g.cargo[d.good]);
}
// Each order can be paid with any matching lots, but the Journal must
// distinguish being able to fill one order from having enough for all.
export function sharedShortfall(g: Game, good: number) {
  const total = deliveries(g).reduce(
    (sum, { step }) => (step.good === good ? sum + step.quantity : sum),
    0,
  );
  return Math.max(0, total - g.cargo[good]);
}
export function deliver(g: Game, id: number) {
  const q = deliveries(g).find((q) => q.id === id);
  if (
    !q ||
    g.flight ||
    q.step.to !== g.port ||
    missing(g, q.step) ||
    (q.due !== undefined && g.day > q.due)
  )
    return false;
  // The instance leaves the active set in the same synchronous transaction
  // as the cargo and silver. A replay with that id cannot pay a second time.
  close(g, q, "Completed");
  settleDelivery(g, q.step);
  record(g, "Delivered to " + g.port + " · " + money(q.step.reward));
  return true;
}
export function objective(step: Objective) {
  switch (step.kind) {
    case "arrival":
      return "Fly to " + step.to;
    case "choice":
      return "Choose at the " + step.to + " tavern";
    case "delivery":
      return (
        (step.good === null
          ? "Letter"
          : step.quantity + " × " + goods[step.good]) +
        " → " +
        step.to
      );
  }
}
