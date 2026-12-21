import { test, expect } from "vitest";
import {
  begin,
  depart,
  flyDay,
  forage,
  flightPlan,
  grounded,
  holdLabel,
  trade,
  load,
  provision,
  restore,
  goods,
  rations,
  goats,
  ports,
} from "../src/game";
import {
  abandonCost,
  deliveriesAfterDrop,
  missesDelivery,
  disposable,
  buyRound,
  pressOn,
  shortage,
} from "../src/crew";

import {
  accept,
  deliver,
  offers,
  deliveries,
  milestone,
  dueOn,
} from "../src/quests";

function storm(extra?: number, full = false) {
  const g = begin();
  expect(accept(g, offers(g)[1].key)).toBe(true);
  expect(provision(g, "Colombo")).toBe(true);
  if (extra !== undefined) expect(trade(g, extra, false)).toBe(true);
  if (full) {
    expect(trade(g, 0, false, 2)).toBe(true);
    expect(trade(g, 3, false, 2)).toBe(true);
    expect(load(g)).toBe(650);
  }
  expect(depart(g, "Colombo")).toBe(true);
  for (let i = 0; i < 4; i++) expect(flyDay(g)).toBe(true);
  expect(grounded(g)).toBe(true);
  return g;
}
const none = goods.map(() => 0);
test("a hungry leg needs a valid cargo selection and commits it only once across reloads", () => {
  const g = storm(undefined, true);
  expect(shortage(g)).toEqual({
    tired: true,
    hungry: true,
    limit: 350,
    excess: 20,
  });
  const snapshot = structuredClone(g);
  for (const bad of [
    [],
    none,
    [0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    [-1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 3, 0, 0, 0, 0, 0, 0],
    [1, 0, 0, 0, 0, -1, 0, 0, 0, 0],
  ]) {
    expect(pressOn(g, bad)).toBe(false);
    expect(g).toEqual(snapshot);
  }
  const drop = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  expect(abandonCost(g, drop)).toBe(101);
  expect(abandonCost(g, [0, 0, 0, 2, 0, 0, 0, 0, 0, 0])).toBe(425);
  expect(pressOn(g, drop)).toBe(true);
  const resumed = restore(structuredClone(g));
  expect(pressOn(resumed, drop)).toBe(false);
  expect(forage(resumed)).toBe(false);
  expect(flightPlan(resumed).arrival).toBe(5);
  expect(resumed.morale).toBe(75);
  expect(load(resumed)).toBe(320);
  expect(resumed.cash).toBe(snapshot.cash);
  expect(buyRound(resumed)).toBe(false);
  expect(flyDay(resumed)).toBe(true);
  expect(holdLabel(resumed)).toBe("320 / 650 kg");
  expect(resumed.books.voyages[0].profit).toBe(-101);
  expect(buyRound(resumed)).toBe(true);
  expect(buyRound(resumed)).toBe(false);
  expect(resumed.morale).toBe(100);
  expect(deliver(resumed, 1)).toBe(true);
  expect(resumed.cash).toBe(snapshot.cash + 570 + 125 - 18);
  expect(resumed.cargo[0]).toBe(1);
  expect(resumed.books.basis[0]).toBe(100);
  expect(resumed.books.voyages[0].profit).toBe(-101 - 18 + 570);
  expect(deliver(restore(resumed), 1)).toBe(false);
});

test("foraging preserves personal cargo and morale but loses the freight and deposit", () => {
  const g = storm(undefined, true);
  const cargo = g.cargo.slice();
  expect(forage(g)).toBe(true);
  expect(g.quests.active[0]?.due).toBe(g.day);
  expect(pressOn(g, none)).toBe(false);
  expect(flyDay(g)).toBe(true);
  expect(g.quests.active).toHaveLength(0);
  expect(g.quests.history[0].result).toBe("Expired");
  expect(g.morale).toBe(100);
  cargo[0] -= 5;
  expect(g.cargo).toEqual(cargo);
  expect(g.books.voyages[0].profit).toBe(-125);
  expect(deliver(g, 1)).toBe(false);
});
test.each([rations, goats])(
  "only the missing meal incurs a penalty with a reserve of slot %i",
  (extra) => {
    const g = storm(extra);
    expect(shortage(g).limit).toBe(extra === goats ? 650 : 350);
    const drop = none.slice();
    drop[extra] = 1;
    expect(pressOn(g, drop)).toBe(false);
    expect(pressOn(g, none)).toBe(true);
    expect(g.morale).toBe(extra === rations ? 100 : 75);
    expect(flyDay(g)).toBe(true);
    expect(g.cargo).toEqual([5, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(deliver(g, 1)).toBe(true);
  },
);
test("every port offers both kinds of work and a letter needs no hold space", () => {
  const g = begin();
  for (const port of ports) {
    const jobs = offers({ ...g, port });
    expect(
      jobs
        .map((j) => milestone(j).objective)
        .map((d) => d.kind === "delivery" && d.good === null),
    ).toEqual([true, false]);
    expect(
      jobs.every(
        (j) =>
          milestone(j).objective.to !== port &&
          dueOn(milestone(j), g.day)! > g.day,
      ),
    ).toBe(true);
  }
  const first = offers(g)[0].key;
  expect(accept(g, first)).toBe(true);
  expect(load(g)).toBe(140);
  expect(accept(g, first)).toBe(false);
  expect(offers(g)).toHaveLength(1);
  expect(accept(g, offers(g)[0].key)).toBe(true);
  expect(deliver(g, 1)).toBe(false);
  expect(depart(g, "Goa")).toBe(true);
  expect(flyDay(g)).toBe(true);
  expect(deliver(g, 1)).toBe(true);
  expect(g.cash).toBe(1436 - 125);
  expect(deliver(g, 1)).toBe(false);
});
test("old saves start with full morale and a round requires cash", () => {
  const { morale, quests, ...old } = begin();
  const g = restore(old);
  expect(g.morale).toBe(morale);
  expect(g.quests).toEqual(quests);
  expect(buyRound(g)).toBe(false);
  g.morale = 90;
  g.cash = 17;
  expect(buyRound(g)).toBe(false);
  g.cash = 18;
  expect(buyRound(g)).toBe(true);
  expect(g.morale).toBe(100);
  expect(g.cash).toBe(0);
});

test("dropping a delivery lot leaves the order open for replacement goods", () => {
  const g = begin();
  expect(accept(g, offers(g)[1].key)).toBe(true);
  expect(provision(g, "Colombo")).toBe(true);
  expect(g.cargo[0]).toBe(5);
  expect(trade(g, 1, false, 4)).toBe(true);
  expect(trade(g, 3, false, 2)).toBe(true);
  expect(depart(g, "Colombo")).toBe(true);
  for (let i = 0; i < 4; i++) expect(flyDay(g)).toBe(true);
  const drop = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  expect(disposable(g, 0)).toBe(5);
  expect(deliveriesAfterDrop(g, drop)[0]).toEqual({
    good: 0,
    quantity: 5,
    remaining: 4,
    short: 1,
  });
  expect(pressOn(g, drop)).toBe(true);
  expect(flyDay(g)).toBe(true);
  expect(g.cargo[0]).toBe(4);
  expect(deliver(g, 1)).toBe(false);
  expect(trade(g, 0, false)).toBe(true);
  expect(deliver(g, 1)).toBe(true);
  expect(g.cargo[0]).toBe(0);
});
test("spare lots cover a marked delivery lot", () => {
  const g = storm(undefined, true);
  expect(disposable(g, 0)).toBe(7);
  expect(
    deliveriesAfterDrop(g, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0])[0],
  ).toMatchObject({
    remaining: 6,
    short: 0,
  });
});
test("an exact fit can leave both crystals without breaking a seal", () => {
  const g = storm(undefined, true);
  expect(pressOn(g, [0, 0, 0, 2, 0, 0, 0, 0, 0, 0])).toBe(true);
  expect(load(g)).toBe(350);
  expect(g.flight?.loss).toBe(425);
  expect(flyDay(g)).toBe(true);
  expect(deliver(g, 1)).toBe(true);
  expect(g.cargo[0]).toBe(2);
});

test("the order needs time for an onward flight when landing elsewhere", () => {
  const g = storm(undefined, true);
  g.flight!.to = "Goa";
  expect(missesDelivery(g, g.day + 1, deliveries(g)[0])).toBe(true);
  expect(deliveriesAfterDrop(g, none)).toEqual([]);
  g.quests.active[0].due! += 5;
  expect(missesDelivery(g, g.day + 1, deliveries(g)[0])).toBe(false);
  expect(deliveriesAfterDrop(g, none)[0]?.quantity).toBe(5);
});
