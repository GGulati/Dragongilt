import {
  contract,
  contracts,
  type Definition,
  type LegacyJob,
  type Milestone,
  type Reward,
  type Delivery,
} from "./questData";
import { ports, type Port } from "./world";

type Entry = {
  day: number;
  text: string;
  milestone?: string;
  rewards?: Reward[];
};
export type Quest = Definition & {
  id: number;
  current: string;
  due?: number;
  entries: Entry[];
};
type Result = { result: "Completed" | "Expired"; ended: number };
export type PastQuest = Quest & Result;
export type QuestBook = {
  active: Quest[];
  history: PastQuest[];
  flags: Record<string, string>;
  reputation: number;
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

export function openQuests(
  saved?: QuestBook | OldBook,
  legacy?: LegacyJob | null,
  port: Port = "Bombay",
): QuestBook {
  if (saved && "flags" in saved) return saved;
  const book: QuestBook = { active: [], history: [], flags: {}, reputation: 0 };
  if (saved) {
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
    const from =
      ports.find((p) =>
        contracts(p, 0).some((j) => j.title === legacy.title),
      ) ?? port;
    const def = contract(from, legacy);
    book.active.push({
      ...def,
      id: 1,
      current: def.milestones[0].id,
      due: legacy.due,
      entries: [],
    });
  }
  return book;
}
