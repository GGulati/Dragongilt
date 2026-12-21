import { letterText } from "../src/letter";
import { expect, test } from "vitest";
import {
  begin,
  restore,
  provision,
  trade,
  limit,
  quote,
  depart,
  flyDay,
  ports,
  type Game,
  type Port,
} from "../src/game";
import {
  accept,
  deliver,
  choose,
  offers,
  tavernJobs,
  milestone,
  openLetter,
  onQuestEvent,
  blocked,
  standing,
} from "../src/quests";
import { forecast } from "../src/weather";
import { fee } from "../src/jobs";
import { entrusted } from "../src/freight";

const reload = (g: Game) => restore(structuredClone(g));
function fly(g: Game, to: Port) {
  provision(g, to, true);
  expect(depart(g, to)).toBe(true);
  while (g.flight) expect(flyDay(g)).toBe(true);
}
test("signed jobs hold their city slots across travel, reloads and daily offer changes", () => {
  let g = begin();
  const [letter, freight] = offers(g);
  expect(accept(g, freight.key)).toBe(true);
  expect(offers(g)).toEqual([letter]);
  expect(tavernJobs(g).slice(-2)).toEqual([letter, g.quests.active[0]]);
  expect(accept(g, letter.key)).toBe(true);
  expect(offers(g)).toEqual([]);
  const refreshed = offers({ ...g, quests: { ...g.quests, active: [] } });
  for (const job of refreshed) expect(accept(g, job.key)).toBe(false);
  fly(g, "Goa");
  expect(offers(g)).toHaveLength(2);
  expect(deliver(g, 2)).toBe(true);
  fly(g, "Bombay");
  g = reload(g);
  expect(offers(g)).toHaveLength(1);
  expect(offers(g)[0].post).toBe(letter.post);
  expect(tavernJobs(g).at(-1)).toMatchObject({
    key: freight.key,
    id: 1,
    due: 5,
  });
  const previous = offers(g)[0].key;
  g.day++;
  expect(accept(g, previous)).toBe(false);
  g.day = 6;
  onQuestEvent(g, "day");
  expect(offers(g)).toHaveLength(2);
});

test("dispatches keep their own sender when signed and reloaded", () => {
  const g = begin();
  const [warning] = offers(g);
  expect(warning.sender?.office).toBe("Naval office");
  expect(accept(g, warning.key)).toBe(true);
  expect(reload(g).quests.active[0].sender).toEqual(warning.sender);
  const offices = new Set<string>();
  const fresh = begin();
  for (let day = 0; day < 90; day++) {
    const [letter] = offers({ ...fresh, day });
    expect(letter.sender?.signer).toBeTruthy();
    offices.add(letter.sender!.office);
  }
  expect(offices).toContain("The mint");
  expect(offices).toContain("Harbourmaster’s office");
});

test("a season of postings covers both destinations and pays the freight premium on every route", () => {
  const g = begin();
  for (const from of ports) {
    g.port = from;
    const seen = new Set();
    for (let day = 0; day < 90; day++) {
      g.day = day;
      const jobs = offers(g);
      for (const job of jobs) {
        const m = milestone(job),
          d = m.objective;
        if (d.kind !== "delivery") throw Error("Expected a delivery");
        const trip = forecast(from, d.to, day);
        expect(d.description).toBeTruthy();
        expect(d.to).not.toBe(from);
        expect(m.deadline).toEqual({
          day: day + trip.days + Number(trip.risk > 0),
        });
        expect(blocked(g, m)).toBe("");
        if (d.good !== null) {
          seen.add(d.to + "/" + d.good);
          expect(fee(from, d.to, day, d.good, d.quantity)).toBeGreaterThan(
            fee(from, d.to, day, null, 0),
          );
        }
      }
    }
    expect(seen.size).toBe(8);
  }
  expect(fee("Bombay", "Colombo", 0, null, 0)).toBeGreaterThan(
    fee("Bombay", "Goa", 0, null, 0),
  );
  expect(fee("Bombay", "Colombo", 0, 0, 5)).toBeGreaterThan(
    fee("Bombay", "Colombo", 0, 0, 1),
  );
});

test.each([
  [-1, 500],
  [0, 125],
  [6, 0],
])("reputation %i sets deposit to %i", (reputation, deposit) => {
  let g = begin();
  g.quests.reputation.Bombay = reputation;
  const before = structuredClone(g.books);
  expect(accept(g, offers(g)[1].key)).toBe(true);
  expect(g.cash).toBe(1400 - deposit);
  expect(g.books).toEqual(before);
  expect(g.cargo[0]).toBe(5);
  expect(limit(g, 0, true)).toBe(0);
  expect(trade(g, 0, true)).toBe(false);
  expect(trade(g, 0, false)).toBe(true);
  expect(limit(g, 0, true)).toBe(1);
  g = reload(g);
  fly(g, "Colombo");
  g.books.stock.Colombo[0] = 100;
  const cash = g.cash;
  expect(deliver(g, 1)).toBe(true);
  expect(g.cash).toBe(cash + deposit + 570);
  expect(g.books.voyages[0].profit).toBe(570);
  expect(g.cargo[0]).toBe(1);
  expect(g.books.basis[0]).toBe(100);
  expect(g.books.stock.Colombo[0]).toBe(100);
  expect(g.quests.reputation).toEqual({
    Bombay: reputation + 24,
    Goa: 0,
    Colombo: 12,
  });
  expect(g.quests.history[0].entries.at(-1)?.refund).toBe(deposit);
  g = reload(g);
  expect(deliver(g, 1)).toBe(false);
  expect(g.cash).toBe(cash + deposit + 570);
});

test("capacity, food allowance and deposit gates are atomic and letters stay free", () => {
  const g = begin();
  const [letter, freight] = offers(g);
  g.cash = 124;
  const before = structuredClone(g);
  expect(accept(g, freight.key)).toBe(false);
  expect(g).toEqual(before);
  g.quests.reputation.Bombay = 6;
  g.cash = 0;
  g.cargo[0] = 3;
  // The 250 kg parcel fits but the extra two days of provisions would not.
  expect(blocked(g, milestone(freight))).toMatch(/30 kg/);
  expect(accept(g, freight.key)).toBe(false);
  g.cargo[0] = 10;
  expect(accept(g, freight.key)).toBe(false);
  expect(accept(g, letter.key)).toBe(true);
  g.cargo[0] = 0;
  expect(accept(g, freight.key)).toBe(true);
  expect(g.cash).toBe(0);
});

test("an authored choice checks the shipment before recording any decision", () => {
  const g = begin();
  accept(g, "name-in-ink");
  fly(g, "Goa");
  g.cash = 0;
  const before = structuredClone(g);
  expect(choose(g, 1, 1)).toBe(false);
  expect(g).toEqual(before);
  g.cash = 81;
  expect(choose(g, 1, 1)).toBe(true);
  expect(g.cash).toBe(0);
  expect(entrusted(g, 0)).toBe(2);
  expect(g.quests.active[0].due).toBeGreaterThan(g.day);
});

test("breaking the seal lowers reputation in both cities, retains a dated market tip and can never pay", () => {
  let g = begin();
  for (const job of offers(g)) accept(g, job.key);
  const before = structuredClone(g.books);
  expect(openLetter(g, 2, "deliver")).toBe(false);
  expect(openLetter(g, 1, "wrong")).toBe(false);
  expect(openLetter(g, 1, "deliver")).toBe(true);
  expect(g.books).toEqual(before);
  expect(g.quests.reputation).toEqual({ Bombay: -2, Goa: -1, Colombo: 0 });
  g = reload(g);
  expect(openLetter(g, 1, "deliver")).toBe(false);
  fly(g, "Goa");
  expect(deliver(g, 1)).toBe(false);
  expect(g.quests.history[0]).toMatchObject({
    result: "Failed",
    intelligence: { good: "Indigo", day: 1, port: "Goa", outlook: "strong" },
  });
  expect(quote(g, 0, true)).toBeGreaterThan(100);
  const lines = letterText(g.quests.history[0].intelligence!);
  expect(lines.join(" ")).toContain("2 June in Goa");
  expect(lines.join(" ")).not.toMatch(/Rs|expected bid|ask today|·/);
  expect(g.quests.active[0].dispatch?.deposit).toBe(125);
  expect(standing(milestone(g.quests.active[0])).origin).toBeGreaterThan(2);
});

test("a broken story seal fails its own quest without erasing the paid passage", () => {
  const g = begin();
  accept(g, "name-in-ink");
  fly(g, "Goa");
  choose(g, 1, 0);
  expect(openLetter(g, 1, "registry")).toBe(true);
  expect(g.cash).toBe(1418);
  expect(g.quests.reputation).toEqual({ Bombay: -2, Goa: -4, Colombo: 0 });
  expect(g.quests.history[0].entries[1].rewards).toMatchObject([
    { amount: 18 },
  ]);
  onQuestEvent(g, "day");
  expect(g.quests.history).toHaveLength(1);
});

test("old city scores and the Lantern Run bonus migrate once, preserving freight", () => {
  const g = begin();
  expect(accept(g, offers(g)[1].key)).toBe(true);
  // Already-signed contracts keep their pre-rebalance deposit.
  g.quests.active[0].dispatch!.deposit = 53;
  const trust = { Bombay: -2, Goa: 6, Colombo: 3 };
  const saved = { ...g, quests: { ...g.quests, trust, reputation: 1 } };
  const migrated = restore(saved);
  expect(migrated.quests.reputation).toEqual({
    Bombay: -2,
    Goa: 6,
    Colombo: 4,
  });
  expect(migrated.quests).not.toHaveProperty("trust");
  expect(migrated.quests.active[0].legacy).toBeUndefined();
  expect(migrated.quests.active[0].dispatch?.deposit).toBe(53);
  expect(reload(migrated)).toEqual(migrated);
  expect(trust.Colombo).toBe(3);
});

test("previous milestone saves keep already purchased goods and the old payout", () => {
  const g = begin();
  const old = offers(g)[1];
  const { reputation, posts, ...book } = g.quests;
  book.active.push({ ...old, id: 1, current: "deliver", entries: [], due: 7 });
  trade(g, 0, false, 5);
  const migrated = restore({ ...g, quests: { ...book, reputation: 0 } });
  expect(migrated.cargo[0]).toBe(5);
  expect(limit(migrated, 0, true)).toBe(5);
  expect(migrated.cash).toBe(g.cash);
  expect(migrated.quests.active[0].due).toBe(7);
  expect(migrated.quests.reputation).toEqual({ Bombay: 0, Goa: 0, Colombo: 0 });
  expect(reload(migrated)).toEqual(migrated);
});

test("old letters retain the trade hint without revealing quotes", () => {
  const legacy = [
    "Indigo · 2 June",
    "Goa expected bid · Rs 61",
    "Bombay ask today · Rs 42",
  ];
  const text = letterText(legacy).join(" ");
  expect(text).toContain("indigo");
  expect(text).toContain("2 June in Goa");
  expect(text).not.toMatch(/61|42|Rs|·/);
});
