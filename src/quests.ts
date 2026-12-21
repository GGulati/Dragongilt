import { offers, openFrom, postings, questLimit } from "./jobs";
export { offers } from "./jobs";
import { loadDispatch, owned, release, requiredSpace, terms } from "./freight";
import { forecast } from "./weather";
import type { Game } from "./game";
import { marketLetter, rewardSpace, settleMilestone } from "./economy";
import { date, goods, money, record, type Port } from "./world";
import {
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
  return labels.join(", ");
}

export function deliveryDeadline(g: Game, m: Milestone) {
  const due = dueOn(m, g.day);
  const d = m.objective;
  if (due !== undefined || d.kind !== "delivery") return due;
  const trip = forecast(g.port, d.to, g.day);
  return g.day + trip.days + Number(trip.risk > 0) + 1;
}
export function blocked(g: Game, m: Milestone) {
  const d = m.objective;
  if (d.kind !== "delivery" || d.good === null) return "";
  const space = requiredSpace(g, d);
  if (space) return "Free " + space + " kg incl. food";
  const short = terms(g, d).deposit - g.cash;
  return short > 0 ? "Short " + money(short) : "";
}
function issue(g: Game, q: Quest, m: Milestone) {
  q.current = m.id;
  q.due = q.legacy ? dueOn(m, g.day) : deliveryDeadline(g, m);
  q.dispatch = undefined;
  const d = m.objective;
  if (d.kind !== "delivery") return;
  if (blocked(g, m)) {
    // The preceding milestone is already paid. Never undo it because
    // another consignment cannot yet be loaded.
    q.pickup = g.port;
    return;
  }
  q.pickup = undefined;
  q.dispatch = terms(g, d);
  loadDispatch(g, q.dispatch);
}
export function pickup(g: Game, id: number) {
  const q = g.quests.active.find((q) => q.id === id);
  if (
    !q ||
    g.flight ||
    q.pickup !== g.port ||
    (q.due !== undefined && g.day > q.due)
  )
    return false;
  const m = milestone(q);
  if (m.objective.kind !== "delivery" || blocked(g, m)) return false;
  q.dispatch = terms(g, m.objective);
  loadDispatch(g, q.dispatch);
  q.pickup = undefined;
  record(g, "Loaded freight for " + q.title);
  return true;
}
function eligible(g: Game, def: Definition) {
  const { active, history, reputation, flags } = g.quests;
  if (openFrom(g, def.from).length >= questLimit) return false;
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
          return reputation[def.from] >= condition.minimum;
      }
    }) ?? true
  );
}
// Successors declare their predecessors. Unlocking one never accepts it.
export function nextStory(g: Game) {
  return stories.find((s) => eligible(g, s));
}
export function questStop(q: Quest) {
  return q.pickup ?? milestone(q).objective.to;
}

export function questMarkers(g: Game, port: Port) {
  const here = g.quests.active.filter((q) => questStop(q) === port);
  return {
    story:
      here.some((q) => q.intro) ||
      stories.some((s) => s.from === port && eligible(g, s)),
    job: here.some((q) => !q.intro),
  };
}

// Local obligations come first. Hand-ins that can be paid now lead each
// board, then other steps by deadline, then new stories in author order.
export function localWork(g: Game): (Quest | Definition)[] {
  const active = g.quests.active.filter((q) => questStop(q) === g.port);
  const ready = (q: Quest) => {
    const stage = milestone(q);
    return (
      !q.pickup &&
      stage.objective.kind === "delivery" &&
      !missing(g, q) &&
      !rewardSpace(g, stage)
    );
  };
  active.sort(
    (a, b) =>
      Number(ready(b)) - Number(ready(a)) ||
      (a.due ?? Infinity) - (b.due ?? Infinity) ||
      a.id - b.id,
  );
  return [
    ...active,
    ...stories.filter((s) => s.from === g.port && eligible(g, s)),
  ];
}
export function tavernJobs(g: Game): (Quest | Definition)[] {
  const outgoing = openFrom(g, g.port).filter(
    (q) => q.intro && questStop(q) !== g.port,
  );
  return [
    ...localWork(g),
    ...outgoing,
    ...postings(g).filter((job) => !("id" in job) || questStop(job) !== g.port),
  ];
}

export function accept(g: Game, key: string) {
  const def = [...offers(g), ...stories].find((d) => d.key === key);
  if (!def || g.flight || def.from !== g.port || !eligible(g, def))
    return false;
  const { active, history } = g.quests;
  const first = milestone(def);
  if (blocked(g, first)) return false;
  const q: Quest = {
    ...structuredClone(def),
    id: active.length + history.length + 1,
    current: first.id,
    entries: [{ day: g.day, text: "Accepted in " + g.port }],
  };
  issue(g, q, first);
  active.push(q);
  if (q.post) g.quests.posts[q.post] = (g.quests.posts[q.post] ?? 0) + 1;
  record(g, "Accepted " + def.title);
  return true;
}
function close(g: Game, q: Quest, result: PastQuest["result"]) {
  const book = g.quests;
  book.active.splice(book.active.indexOf(q), 1);
  book.history.unshift({ ...q, result, ended: g.day });
  record(g, { questId: q.id });
}

// A quest stays in its original place among recent events, then remains
// available in the Log even after those events have rolled off.
export function journalLog(g: Game) {
  const older = new Map(g.quests.history.map((q) => [q.id, q]));
  const entries: (string | PastQuest)[] = [];
  for (const event of g.log) {
    if (typeof event === "string") entries.push(event);
    else {
      const quest = older.get(event.questId);
      if (quest) entries.push(quest);
      older.delete(event.questId);
    }
  }
  return entries.concat([...older.values()]);
}

export function standing(m: Milestone, failed = false) {
  const fee =
    m.rewards?.reduce(
      (sum, r) => sum + (r.kind === "silver" ? r.amount : 0),
      0,
    ) ?? 0;
  const destination = Math.max(1, Math.ceil(fee / 50)) * (failed ? -1 : 1);
  return { origin: destination * 2, destination };
}
function adjustReputation(g: Game, q: Quest, failed = false) {
  const m = milestone(q);
  const from = q.dispatch?.from ?? q.pickup ?? q.from;
  const to = m.objective.to;
  const { origin, destination } = standing(m, failed);
  g.quests.reputation[from] += origin;
  g.quests.reputation[to] += destination;
  const sign = failed ? "" : "+";
  return from + " " + sign + origin + ", " + to + " " + sign + destination;
}
function fail(g: Game, q: Quest, opened: boolean) {
  const deposit = q.dispatch?.deposit ?? 0;
  if (q.dispatch) release(g, q.dispatch);
  if (g.flight) g.flight.loss = (g.flight.loss ?? 0) + deposit;
  else if (g.books.voyages.length) g.books.voyages[0].profit -= deposit;
  q.entries.push({
    day: g.day,
    text: opened ? "Seal broken" : "Expired",
    standing: adjustReputation(g, q, true),
    refund: -deposit,
  });
  close(g, q, opened ? "Failed" : "Expired");
}
export function openLetter(g: Game, id: number, expected: string) {
  const q = g.quests.active.find((q) => q.id === id);
  if (
    !q ||
    g.flight ||
    q.current !== expected ||
    q.dispatch?.good !== null ||
    (q.due !== undefined && g.day > q.due)
  )
    return false;
  const to = q.dispatch.to === g.port ? q.dispatch.from : q.dispatch.to;
  const days = forecast(g.port, to, g.day).days;
  const hint = marketLetter(g, to, days);
  q.intelligence = {
    good: hint.good,
    port: to,
    day: hint.day,
    outlook: !hint.ask
      ? "unknown"
      : hint.bid >= hint.ask * 1.2
        ? "strong"
        : hint.bid > hint.ask
          ? "modest"
          : "weak",
  };
  fail(g, q, true);
  return true;
}

// Validate the transition before exchanging anything. The receipt, flags,
// payout and cursor change are persisted together by the caller's one save.
function complete(g: Game, q: Quest, choice?: number) {
  const m = milestone(q);
  const d = m.objective;
  if (
    q.pickup ||
    g.flight ||
    d.to !== g.port ||
    (q.due !== undefined && g.day > q.due)
  )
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
  if (branch && next && blocked(g, next)) return false;
  if (!settleMilestone(g, m, q.dispatch)) return false;
  for (const effect of [
    ...(m.consequences ?? []),
    ...(branch?.consequences ?? []),
  ])
    g.quests.flags[effect.flag] = effect.value;
  const text =
    branch?.label ??
    (d.kind === "arrival" ? "Arrived in " : "Delivered to ") + g.port;
  q.entries.push({
    day: g.day,
    text,
    milestone: m.id,
    rewards: m.rewards,
    standing: d.kind === "delivery" ? adjustReputation(g, q) : undefined,
    refund: q.dispatch?.deposit,
  });
  if (next) {
    issue(g, q, next);
    const reward = rewardText(m.rewards);
    record(g, reward ? q.title + " paid " + reward : text + " for " + q.title);
  } else close(g, q, "Completed");
  return true;
}

export function onQuestEvent(g: Game, event: "day" | "arrival") {
  for (const q of [...g.quests.active]) {
    if (event === "day" && q.due !== undefined && g.day > q.due) {
      fail(g, q, false);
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
    return !q.pickup && step.kind === "delivery" ? [{ ...q, step }] : [];
  });
}
export function missing(g: Game, q: Quest) {
  const d = milestone(q).objective;
  if (d.kind !== "delivery" || d.good === null) return 0;
  return Math.max(0, d.quantity - (q.dispatch?.held ?? 0) - owned(g, d.good));
}
// Personal replacements can cover either damaged order, but only once.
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
