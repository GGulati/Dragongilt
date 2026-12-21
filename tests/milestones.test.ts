import { expect, test } from "vitest";
import {
  begin,
  restore,
  trade,
  provision,
  depart,
  flyDay,
  rations,
  type Game,
  type Port,
} from "../src/game";
import {
  accept,
  choose,
  deliver,
  milestone,
  nextStory,
  onQuestEvent,
  pickup,
  questMarkers,
} from "../src/quests";
import type { OldBook } from "../src/questSave";

const reload = (g: Game) => restore(structuredClone(g));
function fly(g: Game, to: Port) {
  provision(g, to, true);
  expect(depart(g, to)).toBe(true);
  while (g.flight) expect(flyDay(g)).toBe(true);
}

test("a paid arrival survives reloading and records the selected branch exactly once", () => {
  let g = begin();
  expect(accept(g, "name-in-ink")).toBe(true);
  const cash = g.cash;
  fly(g, "Goa");
  g = reload(g);
  onQuestEvent(g, "arrival");
  expect(g.cash).toBe(cash + 18);
  expect(g.books.voyages[0].profit).toBe(18);
  expect(choose(g, 1, 1, "passage")).toBe(false);
  expect(choose(g, 1, 0, "signature")).toBe(true);
  expect(choose(g, 1, 1, "signature")).toBe(false);
  expect(reload(g).quests).toMatchObject({
    flags: { chart: "filed" },
    active: [
      {
        current: "registry",
        entries: [
          { day: 0 },
          { milestone: "passage", day: 1, rewards: [{ amount: 18 }] },
          { milestone: "signature", text: "File the original" },
        ],
      },
    ],
  });
  expect(nextStory(g)).toBeUndefined();
});

function signal(canAfford = true) {
  const g = begin();
  accept(g, "name-in-ink");
  fly(g, "Goa");
  choose(g, 1, 1);
  expect(g.cargo[0]).toBe(2);
  fly(g, "Colombo");
  deliver(g, 1);
  accept(g, "night-school");
  expect(g.cargo[2]).toBe(2);
  fly(g, "Goa");
  expect(accept(g, "lantern-run")).toBe(false);
  expect(deliver(g, 2)).toBe(true);
  expect(g.quests.flags.chart).toBe("printed");
  expect(accept(g, "lantern-run")).toBe(true);
  expect(g.quests.active[0].due).toBe(g.day + 3);
  expect(deliver(g, 3)).toBe(false);
  fly(g, "Bombay");
  if (!canAfford) g.cash = 0;
  const cash = g.cash;
  expect(deliver(g, 3, "signal")).toBe(true);
  expect(g.cash).toBe(cash + 48 - (canAfford ? 53 : 0));
  expect(g.books.voyages[0].profit).toBe(48);
  expect(g.quests.active[0]).toMatchObject({
    current: "lenses",
    due: g.day + 6,
  });
  return reload(g);
}

test("a fresh timer and a mixed reward settle only the current milestone, including voyage costs", () => {
  let g = signal();
  const before = { ...g.quests.reputation };
  expect(g.cargo[3]).toBe(1);
  fly(g, "Colombo");
  const cash = g.cash,
    food = g.cargo[rations],
    basis = g.books.basis[rations],
    cost = g.books.basis[3];
  expect(deliver(g, 3, "signal")).toBe(false);
  expect(deliver(g, 3, "lenses")).toBe(true);
  g = reload(g);
  expect(deliver(g, 3)).toBe(false);
  expect(g.cash).toBe(cash + 284 + 53);
  expect(g.books.voyages[0].profit).toBe(284 - cost);
  expect(g.cargo[3]).toBe(0);
  expect(g.cargo[rations]).toBe(food + 1);
  expect(g.books.basis[rations]).toBe(basis);
  expect(g.quests.reputation).toEqual({
    Bombay: before.Bombay + 12,
    Goa: before.Goa,
    Colombo: before.Colombo + 6 + 1,
  });
  expect(g.quests.flags.reef).toBe("lit");
  expect(g.quests.history[0]).toMatchObject({
    result: "Completed",
    entries: [
      { text: "Accepted in Goa" },
      { milestone: "signal", rewards: [{ amount: 48 }] },
      {
        milestone: "lenses",
        rewards: [
          { amount: 284 },
          { good: rations, quantity: 1 },
          { kind: "reputation", amount: 1 },
        ],
      },
    ],
  });
  expect(nextStory(g)).toBeUndefined();
});

test("the deadline is inclusive and expiry preserves earlier receipts without reopening the story", () => {
  const g = signal();
  const before = { ...g.quests.reputation };
  const cash = g.cash;
  g.day = g.quests.active[0].due!;
  onQuestEvent(g, "day");
  expect(g.quests.active).toHaveLength(1);
  g.day++;
  onQuestEvent(g, "day");
  expect(g.quests.active).toHaveLength(0);
  expect(reload(g).quests.history[0]).toMatchObject({
    result: "Expired",
    current: "lenses",
    entries: [
      { day: expect.any(Number) },
      { milestone: "signal", rewards: [{ amount: 48 }] },
      { text: "Expired", refund: -53 },
    ],
  });
  expect(g.cash).toBe(cash);
  expect(g.quests.reputation).toEqual({
    Bombay: before.Bombay - 12,
    Goa: before.Goa,
    Colombo: before.Colombo - 6,
  });
  expect(g.quests.flags.reef).toBeUndefined();
  fly(g, "Goa");
  expect(accept(g, "lantern-run")).toBe(false);
});

test("a reward that cannot fit leaves the delivery, payment and consequences untouched", () => {
  const g = signal();
  trade(g, 3, false);
  fly(g, "Colombo");
  milestone(g.quests.active[0]).rewards!.push({
    kind: "goods",
    good: 0,
    quantity: 14,
  });
  const before = structuredClone(g);
  expect(deliver(g, 3)).toBe(false);
  expect(g).toEqual(before);
});

test("old remaining branches and paid history migrate without changing the balance or agreed prices", () => {
  const save = begin();
  const quests: OldBook = {
    active: [
      {
        id: 2,
        key: "name-in-ink",
        title: "A Name in Ink",
        intro: "Old chart",
        from: "Bombay",
        entries: [{ day: 0, text: "Accepted in Bombay" }],
        step: {
          kind: "arrival",
          to: "Goa",
          description: "Old passage",
          next: {
            kind: "choice",
            to: "Goa",
            prompt: "Which chart?",
            options: [
              {
                label: "Old terms",
                next: {
                  kind: "delivery",
                  good: null,
                  quantity: 0,
                  to: "Bombay",
                  reward: 123,
                },
              },
            ],
          },
        },
      },
    ],
    history: [
      {
        id: 1,
        key: "Goa/Letter",
        from: "Goa",
        title: "Letter",
        due: 4,
        entries: [],
        result: "Completed",
        ended: 0,
        step: {
          kind: "delivery",
          good: null,
          quantity: 0,
          to: "Bombay",
          reward: 27,
        },
      },
    ],
  };
  let g = restore({ ...save, quests });
  expect(g.cash).toBe(save.cash);
  expect(g.quests.history[0].entries).toMatchObject([
    { day: 0, rewards: [{ amount: 27 }] },
  ]);
  expect(reload(g)).toEqual(g);
  fly(g, "Goa");
  expect(g.cash).toBe(save.cash);
  expect(choose(g, 2, 0)).toBe(true);
  g = reload(g);
  fly(g, "Bombay");
  const cash = g.cash;
  expect(deliver(g, 2)).toBe(true);
  expect(g.cash).toBe(cash + 123);
  expect(nextStory(reload(g))?.key).toBe("night-school");
});

test("the first hand-in always pays, even if the next deposit is out of reach", () => {
  const g = signal(false);
  const q = g.quests.active[0];
  expect(q.pickup).toBe("Bombay");
  expect(questMarkers(g, "Bombay").story).toBe(true);
  expect(questMarkers(g, "Colombo").story).toBe(false);
  expect(g.cargo[3]).toBe(0);
  expect(pickup(g, q.id)).toBe(false);
  expect(deliver(g, q.id)).toBe(false);
  const due = q.due;
  g.cash += 5;
  expect(pickup(g, q.id)).toBe(true);
  expect(questMarkers(g, "Bombay").story).toBe(false);
  expect(questMarkers(g, "Colombo").story).toBe(true);
  expect(pickup(g, q.id)).toBe(false);
  expect(q.due).toBe(due);
  expect(g.cash).toBe(0);
  expect(reload(g).cargo[3]).toBe(1);
});
