# Dragongilt roadmap

## Phase 2 · Implemented

Flight and weather shipped first in development, then the economy began using elapsed days. The numbers follow the original plan.

### First · 2.2 Flight and weather

Give the captain a reason to weigh weather risk against cargo space before leaving port.

- **Plan the flight.** Keep the Atlas unselected on entry. After the player chooses a port, show the forecast, estimated flight time and how many days the crew and Asha can eat. Make the weight and cost of extra provisions visible.
- **Fly the route.** Animate Asha’s progress over the route and advance one game day at a time. Monsoon seasons, wind direction and storms can change the journey length. Consume one lot of grain and one goat per day flown.
- **Recover from delays.** Give the player a way to land and forage if supplies run short. Explain the time cost and record the outcome in the Journal.
- **Resume safely.** Save flight progress and weather locally. Reloading mid-flight should preserve the forecast and never charge twice for the same day. Support reduced motion and offline play.

**Flight check.** From a new game, depart Bombay for Colombo with four days of food. The storm on the second day extends the flight to five days. Foraging adds a day ashore. Pack the extra day of food before departure to arrive in five days with no hunger penalties.

### Second · 2.1 Dynamic economy

Use elapsed game days from the flight simulation to replenish local inventories and update markets.

- Let local stock, shortages, surpluses and player trades affect prices. Show the full order price as the player adjusts the quantity slider. Trade only on Buy or Sell.
- Track average purchase cost and realized profit. Keep Cargo read-only.
- Show last-known prices and their dates under Prices in the Journal. Tavern regulars know local orders and incoming supplies. Asha hears older news from courier dragons arriving from other cities.

**Trading check.** From a new game, take five indigo lots to Goa, sell them and bring four pepper lots back to Bombay. Sell the pepper and open Prices in the Journal. Check that Bombay shows today’s prices, Goa shows prices from the last visit and Colombo is marked unvisited.

### Third · 2.4 Dragon fatigue, crew morale and taverns

Give the captain a reason to risk a hungry flight. A delivery due tomorrow might pay enough to justify losing some cargo and buying the crew a round.

- **Forage or press on.** When a delay leaves either food short, stop the clock and show both arrival dates. Foraging costs one day ashore. Pressing on without grain costs 25 morale. Flying without a goat tires the dragon and temporarily lowers carrying capacity. Both consequences apply if both supplies run out.
- **Choose what to abandon.** Show the reduced limit, kilograms to shed and value of the selected lots. Flag any delivery affected. If overloaded, require the captain to choose enough cargo to get under the limit and confirm the loss before continuing. Allow a return to foraging before confirmation. Keep the regular Cargo view read-only.
- **Buy a round.** Give Bombay, Goa and Colombo their own taverns. A round costs 18 silver rupees and restores up to 25 morale.
- **Find work.** Offer messages and goods deliveries at each tavern. Show destination, deadline, reward and required cargo space. A message takes no hold space. A goods delivery requires the promised lots at hand-in. Track accepted jobs in the Journal and pay once at the destination.

**Delivery check.** Accept the dyers’ order. Leave Bombay for Colombo with four days of supplies, seven lots of indigo and two of chrysalisk. That fills the 650 kg hold. After four flight days, 370 kg remains. With a tired limit of 350 kg, the captain could lose one 50 kg indigo lot or both 10 kg chrysalisk lots to meet a deadline. Compare that with arriving a day later with the entire shipment. Verify that buying a round restores morale and reloading never repeats a loss or a reward.

### Fourth · 2.5 Quest and narrative foundations

Captains can take multiple jobs and follow a story on the same flight. Bombay’s **A Name in Ink** leads to a choice in Goa. Completing either branch unlocks **The Night School** in Colombo.

- **Definitions and progress.** Use the same format for authored stories and generated contracts. Define prerequisites, objectives, branching stages, optional deadlines, rewards and consequences. Give each accepted quest its own saved progress and history.
- **Journal.** Show multiple active quests, the next step for each and any deadlines. Keep completed, expired and failed quests available in the Log alongside recent events.
- **Deliveries.** Preserve existing contracts and their original deadlines and payouts when loading older saves. Personal cargo stays tradeable. Delivery lots can be dropped and replaced before hand-in.
- **Simulation events.** Let the game report arrivals, elapsed days and player choices to the quest system. A quest can react to these events and offer rewards. The system responsible for each reward applies it once.

**First playable check.** Accept a letter and a goods order together. Deliver the letter, replace a dropped lot and complete the order. Reload between steps and verify each reward is paid once. Let one timed quest expire while an untimed story continues.

### 2.5.1 Milestones and incremental rewards

Each regular job uses one milestone. A longer quest can pay on arrival, branch on a decision and pay again at hand-in. The Journal shows the current objective and dated receipts while keeping later stages hidden. Successor quests can require completed stories, particular choices or a reputation threshold.

**The Lantern Run** unlocks in Goa after **The Night School**. The keeper pays for a signal code in Bombay, then starts a new deadline for a lens delivery in Colombo. Expiry ends this story and leaves earlier rewards intact. Accepted jobs and stories from earlier versions keep their terms.

**Playable check.** Reload between hand-ins. Confirm the first payment appears only once, the new deadline starts at hand-in and the final reward includes silver, grain and reputation. In a second playthrough, miss the final deadline and check the earlier receipt in the Log.

### 2.5.2 Generated work, local reputation and sealed mail

Accepted jobs stay on the board. Each city allows two quests in progress, including stories. Longer flights and storm risk raise courier fees. Freight earns a premium for weight, value and trading opportunities forgone. The sender supplies goods, and each dispatch has a fixed fee and deadline. Reputation at the pickup port determines the refundable deposit. Completing a delivery builds reputation at both ends, with twice the gain at the origin.

**Cargo** separates personal stock from entrusted lots. Breaking a letter’s seal reveals a projected market bid and permanently fails that delivery. The Journal records the information, lost reputation and any payments already earned.

**Playable check.** Compare the same run at all three reputation levels. The up-front payment changes while the net fee stays fixed. Accept several orders, drop a lot, replace it and return the correct shipment. Inspect one letter safely, break another and reload offline to verify the consequences.

### 2.7–2.12 Connected markets and bank financing

The question for the captain is **what will they need when we land?** The three ports share a daily economy. The rulers, crop calendars, yields and loan terms are gameplay assumptions. The [ACOUP world-building resources](https://acoup.blog/resources-for-world-builders/) informed the treatment of subsistence, seed, marketable surplus and specialized labor.

- Producers, workshops and households trade grain, cotton, iron and cloth alongside the original six goods. The new slots follow the original ones in saves.
- Harvest timing, drought, floods and livestock sickness affect supply. Ships and caravans carry finite loads and can arrive late. Competing deliveries reduce outstanding orders.
- Public laws, guild commissions and relief drives give each city a reason to seek different goods. One local Reputation score determines court access, privileges, credit and freight deposits.
- Asha relays dated observations. The Tavern reports local shipments and guild demand. Sealed letters use a private projection. Current prices stay in the Market and past visits in the Journal.
- The Bank lends, takes repayments and sells warehouse deeds. The Warehouse keeps local cargo, tracks fees and spoilage and lets the captain wait through a season.

**Playtest the race.** On 7 June, a caravan leaves Bombay with six indigo lots for Goa. In a fresh game with no intervening trades, it fills the fleet order on 10 June. Take the guild job or try to reach the court first with your own cargo. Compare the news from the harbourmaster and a courier after delivery.

**Balance check.** Independent departures over the first 365 days, with storm provisions, give five indigo lots a median gross markup of 46% to Goa and 157% to Colombo. The full load fits on 365 and 283 days respectively. These figures exclude food, interest and storage costs. Recheck long runs as new ports join the network.

## Backlog

### Next · Cities and the Silk Road

Expand from the coast into a connected overland journey. Establish a trading hub, a mountain crossing and a caravan city with viable outbound and return cargoes. Verify period routes, waystations, local production and flight distances before choosing stops. Each city needs a livelihood, an import it depends on, a buyer, a local voice, a court and a reason to return. Build regional stories and conversations on these differences.

**Painted cities.** All three ports use painted city navigation on phones and desktop. Check whether players can find a buyer, store cargo and choose a flight at Asha’s chart table using the painted landmarks, floating names and short local notices. Give Goa and Colombo distinct Manor audiences and their own market, bank and warehouse interiors. Use Bombay as the reference for bespoke portraits and seasonal changes.

### 2.6 Raising a dragon from the egg

Start with an egg or a newly hatched dragon. Let the player name their companion, feed them as they grow and see how their care shapes the journeys they can make together.

- **Hatching and naming.** Give the hatching a scene of its own. Carry the chosen name into dialogue, the Journal, the Market and the Atlas.
- **Origins to explore.** Character creation could unfold through a few choices about the captain’s past. Those choices could set starting stats and determine which egg hatches. For example, a ship’s courier might be delivering several eggs when one cracks open at sea. A different history could bring the captain to a different egg.
- **Captain’s insignia.** During character creation, let the player design a personal insignia. Fly it on the banner carried by their dragon and stamp the same design into the wax seal when they accept a contract.
- **Feeding.** Let the player choose what to feed the hatchling from the hold. Show how much food they need now and how their appetite changes as they grow. Keep dragon food tradeable and crew grain accounted for separately.
- **Growth and evolution.** Explore how a sustained diet, such as vegetarian or meat-heavy fare, and occasional special foods could shape size, carrying capacity, abilities and other stats. Give each path a trade-off. A larger dragon might haul more cargo but need more of that space for food. A smaller one might fly farther on the same supplies.

**First playable check.** Hatch and name a dragon, feed them through their first growth milestone, then compare two dragons raised from the same kind of egg on different diets. Show how their food needs and available cargo space change the plan for the same route.

**Open question.** How does the captain earn a living before the hatchling can carry them? A shipboard opening could let the player trade and feed the hatchling while working toward their first flight.

#### How dragon evolution and quests interact

The dragon simulation owns hatching, naming, age, feeding history, growth, traits and abilities. It advances through care and elapsed game time, even when the captain has no active quests. Flight and trade read carrying capacity and food needs from the dragon. Keep dragon state and quest progress in separate sections of the same local save.

Quests can read the dragon’s current abilities and react to milestones such as `DragonHatched` or `DragonEvolved`. A quest can add rare food to the hold as a reward. The player decides whether to feed it, and the dragon simulation determines the effect. Only that simulation changes the dragon’s development.

For example, an egg might hatch during a courier job. The quest can branch into a decision about reporting the hatchling. The same egg can hatch outside the job. A later quest that requires a hatchling checks the current dragon, so the player never has to repeat a milestone.

**Independence check.** Raise identical eggs with the same care and elapsed days, once with a courier quest and once without. Abandon the quest, save and reload. Both dragons should reach the same milestones and retain the same traits.

### Branching conversations

Use the dialogue choices in *Dragon Age* as a reference for conversations with Asha, tavern keepers and other characters. Let the captain choose a topic, ask follow-up questions and leave the conversation at any time. Characters can respond to earlier choices, local reputation and current quests.

**First playable check.** Ask Asha about a trade route, then ask a tavern keeper about work at the destination. Let the captain review the terms and walk away without accepting a job.

## Later phases

- **2.3 Encounters** moves out of Phase 2. Defer the encounter system and narrative events, including pirates, wild dragons, rescues and inspections.
- **Long-term progression and further regions** follow the first connected trade routes.
