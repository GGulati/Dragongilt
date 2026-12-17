import { forecast } from "./weather";
import { rations, type Port } from "./world";

export type Delivery = {
  kind: "delivery";
  to: Port;
  good: number | null;
  quantity: number;
  description?: string;
  outcome?: string;
};
export type Effect = { flag: string; value: string };
export type Objective =
  | Delivery
  | { kind: "arrival"; to: Port; description: string }
  | {
      kind: "choice";
      to: Port;
      prompt: string;
      options: { label: string; next: string; consequences?: Effect[] }[];
    };

export type Reward =
  | { kind: "silver"; amount: number }
  | { kind: "goods"; good: number; quantity: number }
  | { kind: "reputation"; amount: number };

export type Milestone = {
  id: string;
  objective: Objective;
  rewards?: Reward[];
  consequences?: Effect[];
  deadline?: { day: number } | { days: number };
  next?: string;
};
export type Condition =
  | { kind: "completed"; key: string }
  | { kind: "flag"; flag: string; value: string }
  | { kind: "reputation"; minimum: number };

export type Definition = {
  key: string;
  title: string;
  from: Port;
  intro?: string;
  art?: string;
  prerequisites?: Condition[];
  repeatable?: boolean;
  // The first milestone is the entry point. All other links use stable IDs.
  milestones: Milestone[];
};
export type LegacyJob = Omit<Delivery, "kind"> & {
  title: string;
  due: number;
  reward: number;
};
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

export function contract(from: Port, job: LegacyJob): Definition {
  const { title, due, reward, ...terms } = job;
  return {
    key: from + "/" + title,
    from,
    title,
    repeatable: true,
    milestones: [
      {
        id: "deliver",
        objective: { kind: "delivery", ...terms },
        deadline: { day: due },
        rewards: [{ kind: "silver", amount: reward }],
      },
    ],
  };
}

export function contracts(from: Port, day: number) {
  return board[from].map((job) => {
    const trip = forecast(from, job.to, day);
    return contract(from, {
      ...job,
      due: day + trip.days + Number(trip.risk > 0),
    });
  });
}

export const stories: Definition[] = [
  {
    key: "name-in-ink",
    title: "A Name in Ink",
    from: "Bombay",
    intro:
      "A reef chart lies open on the bar. The pilot signed it. The captain signed it. Vara, the dragon who mapped the reef, appears only on the cargo list.",
    milestones: [
      {
        id: "passage",
        objective: {
          kind: "arrival",
          to: "Goa",
          description:
            "The chart is safe in your Journal. Find Vara at The Pepper Pot in Goa.",
        },
        rewards: [{ kind: "silver", amount: 18 }],
        next: "signature",
      },
      {
        id: "signature",
        objective: {
          kind: "choice",
          to: "Goa",
          prompt:
            "Vara dips a claw in ink. “One copy for the registry, or a hundred for the pilots? Where would you put my name?”",
          options: [
            {
              label: "File the original",
              next: "registry",
              consequences: [{ flag: "chart", value: "filed" }],
            },
            {
              label: "Print a hundred",
              next: "printers",
              consequences: [{ flag: "chart", value: "printed" }],
            },
          ],
        },
      },
      {
        id: "registry",
        objective: {
          kind: "delivery",
          to: "Bombay",
          good: null,
          quantity: 0,
          description:
            "Carry Vara’s signed chart back to the registry. Her clerk waits at The Gilded Kite.",
          outcome: "The clerk strikes out ‘cargo’. Vara signs as chartmaker.",
        },
        rewards: [{ kind: "silver", amount: 90 }],
      },
      {
        id: "printers",
        objective: {
          kind: "delivery",
          to: "Colombo",
          good: 0,
          quantity: 2,
          description:
            "The printers need indigo. Two lots will put Vara’s name on a hundred charts.",
          outcome: "A hundred charts dry on the quay. Each bears Vara’s print.",
        },
        rewards: [{ kind: "silver", amount: 240 }],
      },
    ],
  },
  {
    key: "night-school",
    title: "The Night School",
    from: "Colombo",
    prerequisites: [{ kind: "completed", key: "name-in-ink" }],
    intro:
      "Vara has a classroom above the quay in Goa. Her pupils work until dusk. The spice merchants offer to pay for lessons if you bring cinnamon to the school.",
    milestones: [
      {
        id: "lessons",
        objective: {
          kind: "delivery",
          to: "Goa",
          good: 2,
          quantity: 2,
          description:
            "Meet the spice merchant at The Pepper Pot in Goa. Bring two lots of cinnamon for Vara’s pupils.",
          outcome: "Vara sets out the cinnamon sticks to teach the tides.",
        },
        rewards: [{ kind: "silver", amount: 156 }],
      },
    ],
  },
  {
    key: "lantern-run",
    title: "The Lantern Run",
    from: "Goa",
    art: "lantern",
    prerequisites: [{ kind: "completed", key: "night-school" }],
    intro:
      "The reef lights are out. Carry Vara’s code to Bombay within three days. You have one attempt at these two deliveries.",
    milestones: [
      {
        id: "signal",
        objective: {
          kind: "delivery",
          to: "Bombay",
          good: null,
          quantity: 0,
          description:
            "The keeper of the north light waits at The Gilded Kite. Give him the sealed code before the fog sets in.",
        },
        deadline: { days: 3 },
        rewards: [{ kind: "silver", amount: 48 }],
        next: "lenses",
      },
      {
        id: "lenses",
        objective: {
          kind: "delivery",
          to: "Colombo",
          good: 3,
          quantity: 1,
          description:
            "Bring chrysalisk to The Cinnamon Moon. The last beacon needs a new lens.",
          outcome:
            "Three green flashes answer from the reef. Vara’s pupils guide the last ship home.",
        },
        deadline: { days: 6 },
        rewards: [
          { kind: "silver", amount: 284 },
          { kind: "goods", good: rations, quantity: 1 },
          { kind: "reputation", amount: 1 },
        ],
        consequences: [{ flag: "reef", value: "lit" }],
      },
    ],
  },
];
