import type { Game } from "./game";
import { settleMilestone } from "./economy";
import { goods, money, record } from "./world";
import {
  contracts,
  stories,
  type Definition,
  type Delivery,
  type Objective,
  type Reward,
  type Milestone,
} from "./questData";
import type { Quest, PastQuest } from "./questSave";
export type { Quest, PastQuest } from "./questSave";
export type { Definition, Delivery } from "./questData";

export function milestone(def: Definition, id?: string): Milestone {
  const key = id ?? ("current" in def ? def.current : def.milestones[0].id);
  const step = def.milestones.find((m) => m.id === key);
  if (!step) throw new Error("Unknown milestone in " + def.key);
  return step;
}

export function dueOn(m: Milestone, day: number) {
  const d = m.deadline;
  return d && ("day" in d ? d.day : day + d.days);
}
export function rewardText(rewards: Reward[] = []) {
  const labels: string[] = [];
  let silver = 0;
  for (const reward of rewards) {
    if (reward.kind === "silver") silver += reward.amount;
    else if (reward.kind === "goods")
      labels.push(reward.quantity + " × " + goods[reward.good]);
    else labels.push("+" + reward.amount + " reputation");
  }
  if (silver) labels.push(money(silver));
  return labels.join("  ·  ");
}

export function offers(g: Game) {
  return contracts(g.port, g.day);
}
function eligible(g: Game, def: Definition) {
  const { active, history, reputation, flags } = g.quests;
  if (active.some((q) => q.key === def.key)) return false;
  // Authored stories are one-shot, including any payments kept on expiry.
  if (!def.repeatable && history.some((q) => q.key === def.key)) return false;
  return (
    def.prerequisites?.every((condition) => {
      switch (condition.kind) {
        case "completed":
          return history.some(
            (q) => q.key === condition.key && q.result === "Completed",
          );
        case "flag":
          return flags[condition.flag] === condition.value;
        case "reputation":
          return reputation >= condition.minimum;
      }
    }) ?? true
  );
}
// Successors declare their predecessors. Unlocking one never accepts it.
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
  const first = milestone(def);
  active.push({
    ...structuredClone(def),
    id: active.length + history.length + 1,
    current: first.id,
    due: dueOn(first, g.day),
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

// Validate the transition before exchanging anything. The receipt, flags,
// payout and cursor change are persisted together by the caller's one save.
function complete(g: Game, q: Quest, choice?: number) {
  const m = milestone(q);
  const d = m.objective;
  if (g.flight || d.to !== g.port || (q.due !== undefined && g.day > q.due))
    return false;
  const branch =
    d.kind === "choice" && choice !== undefined ? d.options[choice] : undefined;
  if (d.kind === "choice" && !branch) return false;
  const target = branch?.next ?? m.next;
  const next = target === undefined ? undefined : milestone(q, target);
  if (
    next &&
    (next.id === m.id || q.entries.some((e) => e.milestone === next.id))
  )
    return false;
  if (!settleMilestone(g, m)) return false;
  for (const effect of [
    ...(m.consequences ?? []),
    ...(branch?.consequences ?? []),
  ])
    g.quests.flags[effect.flag] = effect.value;
  const text =
    branch?.label ??
    (d.kind === "arrival" ? "Arrived in " : "Delivered to ") + g.port;
  q.entries.push({ day: g.day, text, milestone: m.id, rewards: m.rewards });
  if (next) {
    q.current = next.id;
    q.due = dueOn(next, g.day);
  } else close(g, q, "Completed");
  const reward = rewardText(m.rewards);
  record(g, q.title + " · " + (reward || text));
  return true;
}

export function onQuestEvent(g: Game, event: "day" | "arrival") {
  for (const q of [...g.quests.active]) {
    if (event === "day" && q.due !== undefined && g.day > q.due) {
      close(g, q, "Expired");
      record(g, "Expired · " + q.title);
    } else if (
      event === "arrival" &&
      milestone(q).objective.kind === "arrival"
    ) {
      complete(g, q);
    }
  }
}

// Buttons supply the milestone they rendered so a stale tap cannot turn
// in a different objective, even for consecutive jobs in the same port.
export function choose(g: Game, id: number, choice: number, expected?: string) {
  const q = g.quests.active.find((q) => q.id === id);
  return (
    !!q &&
    (expected === undefined || q.current === expected) &&
    milestone(q).objective.kind === "choice" &&
    complete(g, q, choice)
  );
}
export function deliver(g: Game, id: number, expected?: string) {
  const q = g.quests.active.find((q) => q.id === id);
  return (
    !!q &&
    (expected === undefined || q.current === expected) &&
    milestone(q).objective.kind === "delivery" &&
    complete(g, q)
  );
}

// A read-only projection for the cargo and deadline previews.
export type Order = Quest & { step: Delivery };
export function deliveries(g: Game): Order[] {
  return g.quests.active.flatMap((q) => {
    const step = milestone(q).objective;
    return step.kind === "delivery" ? [{ ...q, step }] : [];
  });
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
