import {
  contract,
  oldOrigins,
  type Definition,
  type LegacyJob,
  type Milestone,
  type Reward,
  type Delivery,
} from "./questData";
import { type Port } from "./world";

export type Dispatch = {
  from: Port;
  to: Port;
  good: number | null;
  held: number;
  deposit: number;
};
type Entry = {
  day: number;
  text: string;
  milestone?: string;
  rewards?: Reward[];
  standing?: string;
  refund?: number;
};
export type Quest = Definition & {
  id: number;
  current: string;
  dispatch?: Dispatch;
  pickup?: Port;
  legacy?: boolean;
  // Earlier saves stored three formatted price lines.
  intelligence?:
    | string[]
    | {
        good: string;
        port: Port;
        day: number;
        outlook: "strong" | "modest" | "weak" | "unknown";
      };
  due?: number;
  entries: Entry[];
};
type Result = { result: "Completed" | "Expired" | "Failed"; ended: number };
export type PastQuest = Quest & Result;
export type QuestBook = {
  active: Quest[];
  history: PastQuest[];
  flags: Record<string, string>;
  reputation: Record<Port, number>;
  posts: Record<string, number>;
};

// Phase 2.5 stored the remaining objective tree, sometimes mid-branch.
// Translate that snapshot verbatim. Never look up new prices or replay a step.
type OldStep =
  | (Delivery & { reward: number })
  | { kind: "arrival"; to: Port; description: string; next: OldStep }
  | {
      kind: "choice";
      to: Port;
      prompt: string;
      options: { label: string; next: OldStep }[];
    };
type OldQuest = Omit<Quest, "milestones" | "current"> & { step: OldStep };
export type OldBook = { active: OldQuest[]; history: (OldQuest & Result)[] };

function migrate({ step, ...q }: OldQuest): Quest {
  const milestones: Milestone[] = [];
  function add(old: OldStep, id: string) {
    let m: Milestone;
    const index = milestones.length;
    switch (old.kind) {
      case "delivery": {
        const { reward, ...delivery } = old;
        m = {
          id,
          objective: delivery,
          rewards: [{ kind: "silver", amount: reward }],
        };
        break;
      }
      case "arrival": {
        const { next, ...arrival } = old;
        m = { id, objective: arrival, next: add(next, id + ".next") };
        break;
      }
      case "choice":
        m = {
          id,
          objective: {
            ...old,
            options: old.options.map(({ label, next }, i) => ({
              label,
              next: add(next, id + "." + i),
            })),
          },
        };
        break;
    }
    if (q.due !== undefined) m.deadline = { day: q.due };
    milestones.splice(index, 0, m);
    return id;
  }
  const current = add(step, "legacy");
  return { ...q, current, milestones };
}

type PreviousBook = Omit<QuestBook, "reputation" | "posts"> & {
  reputation: number;
};
type TrustBook = PreviousBook & {
  trust: Record<Port, number>;
  posts: Record<string, number>;
};
export function openQuests(
  saved?: QuestBook | TrustBook | PreviousBook | OldBook,
  legacy?: LegacyJob | null,
  port: Port = "Bombay",
): QuestBook {
  const book: QuestBook = {
    active: [],
    history: [],
    flags: {},
    reputation: { Bombay: 0, Goa: 0, Colombo: 0 },
    posts: {},
  };
  if (saved && "flags" in saved) {
    // The Lantern Run in Colombo was the sole source of global reputation.
    if ("trust" in saved) {
      const { trust, reputation, ...progress } = saved;
      return {
        ...progress,
        reputation: { ...trust, Colombo: trust.Colombo + reputation },
      };
    }
    if ("posts" in saved) return saved;
    const { reputation, ...progress } = saved;
    Object.assign(book, progress);
    book.reputation.Colombo = reputation;
  } else if (saved) {
    book.active = saved.active.map(migrate);
    book.history = saved.history.map((old) => {
      const q = migrate(old);
      if (old.result === "Completed") {
        q.entries = [
          ...q.entries,
          {
            day: old.ended,
            text: "Delivered in " + old.step.to,
            milestone: q.current,
            rewards: q.milestones[0].rewards,
          },
        ];
      }
      return { ...q, result: old.result, ended: old.ended };
    });
  } else if (legacy) {
    const from = oldOrigins[legacy.title] ?? port;
    const def = contract(from, legacy);
    book.active.push({
      ...def,
      id: 1,
      current: def.milestones[0].id,
      due: legacy.due,
      entries: [],
    });
  }
  // Preserve the cargo obligations of accepted orders. Never issue a second
  // shipment just because an old save was opened in the new build.
  for (const q of book.active) {
    q.legacy = true;
    const d = q.milestones.find((m) => m.id === q.current)?.objective;
    if (d?.kind === "delivery" && d.good === null)
      q.dispatch = {
        from: q.key === "name-in-ink" ? "Goa" : q.from,
        to: d.to,
        good: null,
        held: 0,
        deposit: 0,
      };
  }
  return book;
}
