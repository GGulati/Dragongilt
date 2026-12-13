# Dragongilt roadmap

## Phase 2 · Implemented

Flight and weather shipped first in development, then the economy began using elapsed days. The numbers follow the original plan.

### First · 2.2 Flight and weather

Give the captain a reason to weigh weather risk against cargo space before leaving port.

- **Plan the flight.** Keep the Atlas unselected on entry. After the player chooses a port, show the forecast, estimated flight time and how many days the crew and Asha can eat. Make the weight and cost of extra provisions visible.
- **Fly the route.** Animate Asha’s progress over the route and advance one game day at a time. Monsoon seasons, wind direction and storms can change the journey length. Consume one lot of rations and one goat per day flown.
- **Recover from delays.** Give the player a way to land and forage if supplies run short. Explain the time cost and record the outcome in the Journal.
- **Resume safely.** Save flight progress and weather locally. Reloading mid-flight should preserve the forecast and never charge twice for the same day. Support reduced motion and offline play.

**Flight check.** From a new game, depart Bombay for Colombo with four days of food. The storm on the second day extends the flight to five days. Foraging adds a day ashore. Pack the extra day of food before departure to arrive in five days with no hunger penalties.

### Second · 2.1 Dynamic economy

Use elapsed game days from the flight simulation to replenish local inventories and update markets.

- Let local stock, shortages, surpluses and player trades affect prices. Show the full order price while holding a trade button.
- Track average purchase cost and realized profit. Keep Cargo read-only.
- Show last-known prices and their dates for ports the player has visited. Use market rumours to hint at new opportunities.

**Trading check.** From a new game, take five indigo lots to Goa, sell them and bring four pepper lots back to Bombay. Sell the pepper and open the Ledger’s Voyages tab. With 12 silver rupees of food consumed each way, the two one-day legs net 56 and 60 silver rupees respectively.

### Third · 2.4 Dragon fatigue, crew morale and taverns

Give the captain a reason to risk a hungry flight. A delivery due tomorrow might pay enough to justify losing some cargo and buying the crew a round.

- **Forage or press on.** When a delay leaves either food short, stop the clock and show both arrival dates. Foraging costs one day ashore. Pressing on without rations costs 25 morale. Flying without a goat tires the dragon and temporarily lowers carrying capacity. Both consequences apply if both supplies run out.
- **Choose what to abandon.** Show the reduced limit, kilograms to shed and value of the selected lots. Flag any delivery affected. If overloaded, require the captain to choose enough cargo to get under the limit and confirm the loss before continuing. Allow a return to foraging before confirmation. Keep the regular Cargo view read-only.
- **Buy a round.** Give Bombay, Goa and Colombo their own taverns. A round costs 18 silver rupees and restores up to 25 morale.
- **Find work.** Offer messages and goods deliveries at each tavern. Show destination, deadline, reward and required cargo space. A message takes no hold space. A goods delivery requires the promised lots at hand-in. Track accepted jobs in the Journal and pay once at the destination.

**Delivery check.** Accept the dyers’ order. Leave Bombay for Colombo with four days of supplies, seven lots of indigo and two of chrysalisk. That fills the 650 kg hold. After four flight days, 370 kg remains. With a tired limit of 350 kg, the captain could lose one 50 kg indigo lot or both 10 kg chrysalisk lots to meet a deadline. Compare that with arriving a day later with the entire shipment. Verify that buying a round restores morale and reloading never repeats a loss or a reward.

## Phase 2 backlog

### 2.6 Raising a dragon from the egg

Start with an egg or a newly hatched dragon. Let the player name their companion, feed them as they grow and see how their care shapes the journeys they can make together.

- **Hatching and naming.** Give the hatching a scene of its own. Carry the chosen name into dialogue, the Journal, the Market and the Atlas.
- **Origins to explore.** Character creation could unfold through a few choices about the captain’s past. Those choices could set starting stats and determine which egg hatches. For example, a ship’s courier might be delivering several eggs when one cracks open at sea. A different history could bring the captain to a different egg.
- **Feeding.** Let the player choose what to feed the hatchling from the hold. Show how much food they need now and how their appetite changes as they grow. Keep dragon food tradeable and crew rations accounted for separately.
- **Growth and evolution.** Explore how a sustained diet, such as vegetarian or meat-heavy fare, and occasional special foods could shape size, carrying capacity, abilities and other stats. Give each path a trade-off. A larger dragon might haul more cargo but need more of that space for food. A smaller one might fly farther on the same supplies.

**First playable check.** Hatch and name a dragon, feed them through their first growth milestone, then compare two dragons raised from the same kind of egg on different diets. Show how their food needs and available cargo space change the plan for the same route.

**Open question.** How does the captain earn a living before the hatchling can carry them? A shipboard opening could let the player trade and feed the hatchling while working toward their first flight.

## Later phases

- **2.3 Encounters** moves out of Phase 2. Defer the encounter system and narrative events, including pirates, wild dragons, rescues and inspections.
- **2.5 Progression and world expansion** remains on the backlog. Its timing is open.
