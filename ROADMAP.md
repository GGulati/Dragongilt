# Dragongilt roadmap

## Phase 2

The numbers below follow the original plan. The order here is the implementation order.

### First · 2.2 Flight and weather

Give the captain a reason to weigh weather risk against cargo space before leaving port.

- **Plan the flight.** Keep the Atlas unselected on entry. After the player chooses a port, show the forecast, estimated flight time and how many days the crew and Asha can eat. Make the weight and cost of extra provisions visible.
- **Fly the route.** Animate Asha’s progress over the route and advance one game day at a time. Monsoon seasons, wind direction and storms can change the journey length. Consume one lot of rations and one goat per day flown.
- **Recover from delays.** Give the player a way to land and forage if supplies run short. Explain the time cost and record the outcome in the Journal.
- **Resume safely.** Save flight progress and weather locally. Reloading mid-flight should preserve the forecast and never charge twice for the same day. Support reduced motion and offline play.

**First playable milestone.** Fly Bombay to Colombo with a forecast, watch the supplies change each day, and arrive with a Journal entry showing the actual duration. Test a delayed flight and a reload during the journey. Keep prices fixed for this milestone.

### Second · 2.1 Dynamic economy

Use elapsed game days from the flight simulation to replenish local inventories and update markets.

- Let local stock, shortages, surpluses and player trades affect prices. Show the full order price while holding a trade button.
- Track average purchase cost and realized profit. Keep Cargo read-only.
- Show last-known prices and their dates for ports the player has visited. Use market rumours to hint at new opportunities.

**Playable milestone.** Compare returns on two routes after accounting for food and flight time. Verify that a large trade moves the local market, Undo restores it, and supply recovers as days pass.

## Later phases

- **2.3 Encounters** moves out of Phase 2. Defer the encounter system and narrative events, including pirates, wild dragons, rescues and inspections.
- **2.4 Dragon and crew management** and **2.5 Progression and world expansion** remain on the backlog. Their timing is open.
