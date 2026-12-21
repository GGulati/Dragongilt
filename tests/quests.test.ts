import { expect, test } from "vitest";
import {
  begin,
  restore,
  trade,
  provision,
  depart,
  flyDay,
  forage,
  grounded,
  type Game,
  type Port,
} from "../src/game";
import {
  accept,
  choose,
  deliver,
  deliveries,
  missing,
  nextStory,
  tavernJobs,
  questMarkers,
  journalLog,
  milestone,
  sharedShortfall,
  offers,
} from "../src/quests";
import { deliveriesAfterDrop, pressOn } from "../src/crew";

const reload = (g: Game) => restore(structuredClone(g));
function fly(g: Game, to: Port) {
  provision(g, to, true);
  expect(depart(g, to)).toBe(true);
  while (g.flight) expect(flyDay(g)).toBe(true);
}
function previousSave() {
  // Before the city limit, players could sign all three Bombay contracts.
  const g = begin();
  for (const q of offers(g)) expect(accept(g, q.key)).toBe(true);
  const story = begin();
  expect(accept(story, "name-in-ink")).toBe(true);
  g.quests.active.push({ ...story.quests.active[0], id: 3 });
  return reload(g);
}

test("the Log keeps a single receipt in order as recent events roll off", () => {
  const g = begin();
  expect(accept(g, offers(g)[0].key)).toBe(true);
  fly(g, "Goa");
  expect(deliver(g, 1)).toBe(true);
  expect(trade(g, 1, false)).toBe(true);
  const receipt = g.quests.history[0];
  expect(journalLog(reload(g))).toEqual([
    expect.stringContaining("Bought 1 × Pepper"),
    receipt,
    "Bombay to Goa took 1 day.",
    "Accepted A warning to the fleet",
  ]);
  for (let i = 0; i < 5; i++) expect(trade(g, 1, false)).toBe(true);
  expect(journalLog(reload(g))).toEqual([...g.log, receipt]);
});

test("two regular jobs block a story and its Atlas marker until a slot opens", () => {
  const g = begin();
  const story = nextStory(g)!;
  expect(tavernJobs(g)).toEqual([story, ...offers(g)]);
  for (const q of offers(g)) expect(accept(g, q.key)).toBe(true);
  expect(accept(g, story.key)).toBe(false);
  expect(tavernJobs(g)).toEqual(g.quests.active);
  expect(questMarkers(g, "Bombay").story).toBe(false);
  fly(g, "Goa");
  expect(deliver(g, 1)).toBe(true);
  expect(questMarkers(g, "Bombay").story).toBe(true);
  fly(g, "Bombay");
  expect(accept(g, story.key)).toBe(true);
  expect(offers(g)).toHaveLength(0);
});

test("story and regular jobs share two slots at their origin, even after travel", () => {
  const g = begin();
  const [letter, freight] = offers(g);
  expect(accept(g, "name-in-ink")).toBe(true);
  expect(accept(g, freight.key)).toBe(true);
  expect(accept(g, letter.key)).toBe(false);
  expect(offers(g)).toEqual([]);
  fly(g, "Goa");
  expect(offers(g)).toHaveLength(2);
  expect(accept(g, offers(g)[0].key)).toBe(true);
  fly(g, "Bombay");
  const saved = reload(g);
  expect(offers(saved)).toEqual([]);
  expect(tavernJobs(saved).filter((q) => q.from === "Bombay")).toEqual(
    saved.quests.active.slice(0, 2),
  );
});

test("Jobs keeps outgoing quests visible and puts local obligations first", () => {
  const g = previousSave();
  const [letter, freight, story] = g.quests.active;
  expect(tavernJobs(g)).toEqual([story, letter, freight]);
  fly(g, "Goa");
  expect(tavernJobs(g)).toEqual([letter, story, ...offers(g)]);
  expect(deliver(g, letter.id)).toBe(true);
  expect(tavernJobs(g)).toEqual([story, ...offers(g)]);
  expect(choose(g, story.id, 0)).toBe(true);
  expect(tavernJobs(g)).toEqual(offers(g));
  fly(g, "Bombay");
  expect(tavernJobs(g)).toEqual([story, freight]);
});

test("Atlas marks the current stop for each kind of quest and unlocked stories", () => {
  const g = previousSave();
  expect(questMarkers(g, "Bombay")).toEqual({ story: false, job: false });
  expect(questMarkers(g, "Goa")).toEqual({ story: true, job: true });
  expect(questMarkers(g, "Colombo")).toEqual({ story: false, job: true });
  fly(g, "Goa");
  expect(deliver(g, 1)).toBe(true);
  expect(questMarkers(g, "Goa")).toEqual({ story: true, job: false });
  expect(choose(g, 3, 0)).toBe(true);
  expect(questMarkers(g, "Goa")).toEqual({ story: false, job: false });
  expect(questMarkers(g, "Bombay").story).toBe(true);
  fly(g, "Bombay");
  expect(deliver(g, 3)).toBe(true);
  expect(questMarkers(g, "Bombay").story).toBe(false);
  expect(questMarkers(g, "Colombo")).toEqual({ story: true, job: true });
});

test("an older save with three Bombay quests can replace a dropped lot and finish each order once", () => {
  let g = previousSave();
  expect(g.cargo[0]).toBe(5);
  expect(trade(g, 3, false, 2)).toBe(true);
  expect(choose(g, 3, 0)).toBe(false);
  fly(g, "Goa");
  g = reload(g);
  expect(milestone(g.quests.active[2]).objective.kind).toBe("choice");
  const cash = g.cash;
  expect(deliver(g, 1)).toBe(true);
  g = reload(g);
  expect(deliver(g, 1)).toBe(false);
  expect(g.cash).toBe(cash + 36);
  expect(choose(g, 3, 9)).toBe(false);
  expect(choose(g, 3, 1)).toBe(true);
  g = reload(g);
  expect(choose(g, 3, 0)).toBe(false);
  expect(milestone(g.quests.active[1]).objective).toMatchObject({
    good: 0,
    quantity: 2,
    to: "Colombo",
  });
  expect(provision(g, "Colombo")).toBe(true);
  expect(depart(g, "Colombo")).toBe(true);
  expect(deliver(g, 3)).toBe(false);
  expect(accept(g, offers(g)[0].key)).toBe(false);
  // Force the possible diversion on this three-day crossing.
  g.flight!.stormAt = 1;
  for (let i = 0; i < 3; i++) expect(flyDay(g)).toBe(true);
  expect(grounded(g)).toBe(true);
  const drop = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  expect(deliveriesAfterDrop(g, drop)).toEqual([
    { good: 0, remaining: 6, quantity: 7, short: 1 },
  ]);
  expect(pressOn(g, drop)).toBe(true);
  g = reload(g);
  expect(flyDay(g)).toBe(true);
  expect(g.day).toBe(5);
  expect(sharedShortfall(g, 0)).toBe(1);
  const before = g.cash;
  // The dropped lot belonged to the first consignment. The printers’ two
  // supplied lots are reserved and cannot be used for the older order.
  expect(deliver(g, 2)).toBe(false);
  expect(missing(g, deliveries(g)[0])).toBe(1);
  // The ready story delivery outranks the older, incomplete order.
  expect(tavernJobs(g).slice(0, 2)).toEqual([
    g.quests.active[1],
    g.quests.active[0],
  ]);
  expect(trade(g, 0, false)).toBe(true);
  const replacement = g.cash - before;
  expect(tavernJobs(g).slice(0, 2)).toEqual(g.quests.active);
  expect(deliver(g, 2)).toBe(true);
  g = reload(g);
  expect(deliver(g, 2)).toBe(false);
  expect(g.cash).toBe(before + replacement + 570 + 125);
  expect(g.cargo[0]).toBe(2);
  expect(missing(g, deliveries(g)[0])).toBe(0);
  const paid = g.cash + 240 + 81;
  expect(deliver(g, 3)).toBe(true);
  g = reload(g);
  expect(deliver(g, 3)).toBe(false);
  expect(g.cash).toBe(paid);
  expect(g.cargo[0]).toBe(0);
  expect(g.books.basis[0]).toBe(0);
  expect(g.quests.active).toEqual([]);
  expect(g.quests.history.map((q) => q.id)).toEqual([3, 2, 1]);
  expect(g.quests.history[0].entries.at(-2)?.text).toBe("Print a hundred");
  expect(accept(g, "night-school")).toBe(true);
  expect(g.cargo[2]).toBe(2);
  fly(g, "Goa");
  expect(deliver(g, 4)).toBe(true);
  expect(nextStory(reload(g))?.key).toBe("lantern-run");
});

test("a late letter and a foraging delay leave the untimed story alone", () => {
  let g = previousSave();
  provision(g, "Colombo");
  depart(g, "Colombo");
  for (let i = 0; i < 4; i++) expect(flyDay(g)).toBe(true);
  expect(forage(g)).toBe(true);
  expect(g.quests.history[0]).toMatchObject({
    id: 1,
    ended: 2,
    result: "Expired",
  });
  expect(flyDay(g)).toBe(true);
  g = reload(g);
  expect(g.quests.history[0]).toMatchObject({
    id: 2,
    ended: 6,
    result: "Expired",
  });
  expect(journalLog(g).filter((entry) => typeof entry !== "string")).toEqual(
    g.quests.history,
  );
  expect(g.quests.active).toHaveLength(1);
  expect(milestone(g.quests.active[0]).objective.kind).toBe("arrival");
  expect(accept(g, "night-school")).toBe(false);
  expect(deliver(g, 2)).toBe(false);
  fly(g, "Goa");
  expect(choose(g, 3, 0)).toBe(true);
  fly(g, "Bombay");
  const cash = g.cash;
  expect(deliver(g, 3)).toBe(true);
  expect(g.cash).toBe(cash + 90);
  expect(g.books.voyages[0].profit).toBe(90);
  expect(accept(g, "name-in-ink")).toBe(false);
  expect(accept(g, "night-school")).toBe(false);
  expect(accept(g, offers(g)[0].key)).toBe(true);
  expect(g.quests.active[0].id).toBe(4);
  fly(g, milestone(g.quests.active[0]).objective.to);
  expect(deliver(g, 1)).toBe(false);
  expect(deliver(g, 4)).toBe(true);
});

test("legacy deliveries migrate in flight without renegotiating or duplicating the contract", () => {
  const { quests, ...save } = begin();
  const job = {
    title: "The dyers’ order",
    to: "Colombo" as const,
    reward: 527,
    quantity: 3,
    good: 0,
    due: 17,
  };
  const old = restore({ ...save, job });
  expect(accept(old, old.quests.active[0].key)).toBe(false);
  trade(old, 0, false, 3);
  provision(old, "Colombo", true);
  depart(old, "Colombo");
  flyDay(old);
  const { quests: _, ...midair } = old;
  const g = restore({ ...midair, job });
  expect(g).not.toHaveProperty("job");
  expect(g.quests.active[0]).toMatchObject({
    due: 17,
    milestones: [
      {
        objective: { quantity: 3 },
        rewards: [{ kind: "silver", amount: 527 }],
      },
    ],
  });
  expect(reload(g)).toEqual(g);
  while (g.flight) expect(flyDay(g)).toBe(true);
  const before = g.cash;
  expect(deliver(g, 1)).toBe(true);
  expect(g.cash).toBe(before + 527);
  expect(deliver(reload(g), 1)).toBe(false);
  expect(restore({ ...g, job }).quests.active).toHaveLength(0);
});
