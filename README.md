# Dragongilt

A single-player trading game for mobile and desktop browsers. Start with 1,400 silver rupees and a dragon named Asha. A silver coin stamped with an R follows each price. The Market shows the weight aboard and the 650 kg capacity. Buy indigo in Bombay, open the atlas and fly to Goa. Sell your cargo and bring back pepper. A longer voyage to Colombo opens the cinnamon trade.

## Play

Tap a control or use **M** for Market, **C** for Cargo, **J** for Journal, **T** for Tavern, **D** for Asha, **A** for Atlas and **Escape** to return. Cargo shows illustrated cards for the lots aboard and is read-only. In Market, tap a price to buy or sell one lot. Hold a price to increase the quantity, then release to trade the displayed total. Slide off the button to cancel. The total accounts for each lot moving the price as you trade. Undo reverses the last order while the Market stays open, including changes to stock and profit.

Each port has its own stock. Scarce goods get more expensive and surpluses drive prices down. Local producers and buyers adjust supplies every game day. Cargo shows the average cost of each stack. Open the **Ledger** from Market or Cargo to see the last prices you saw at each port and a rumour about current demand. Check **Voyages** to compare the last six passages. Each row counts sales and delivery payments at the arrival port until the next departure. Net per day deducts the cost of goods sold, delivered or abandoned, crew rounds and food consumed, then divides by elapsed travel days, including foraging. Starting supplies and goods from older saves use local purchase prices as their opening cost.

Market and Cargo show how many days of food the crew and Asha have separately. Select a destination in the Atlas to compare both supplies with that flight. The Market’s **Stock up** button buys just the missing provisions. Opening the Atlas again clears the route, as does arriving at a new port.

Pack one lot of rations for the crew and one goat for Asha per flight day. Both take up space and can be traded. New captains start with two days of each. Older saves receive up to two days of food if space permits. At the atlas, select a port to check the hold. You can buy missing supplies at local market prices or sell cargo to free space. If you cannot afford supplies, a day of work at the roost earns 12 silver rupees. Departure has no fee.

The Atlas shows seasonal winds, estimated flight time and storm risk. A diversion adds one flight day. After buying the essentials, choose **Reserve** to pack for a possible delay. Flight consumes one day of each food at a time. Short supplies turn amber. If food runs out, the clock stops and you can compare arrival dates.

- **Land & forage** takes one day ashore. Keep your cargo and morale, but markets change and a delivery may expire.
- **Press on** without rations and the crew loses 25 morale. Without a goat, Asha can carry only 350 kg until arrival. Both penalties can apply together. If the load fits, the flight resumes immediately. Otherwise tap illustrated lots to mark them for abandonment. Tap again to restore them. Wax seals mark delivery goods. You can drop them too. The hold shows any shortfall before you confirm. Replace missing goods before the deadline to collect payment. Check the weight and purchase cost of the marked lots, then confirm with **Drop & fly**. **Back** or **Escape** clears the marks and returns to the two courses.

## Tavern and Journal

Visit the **Tavern** in Bombay, Goa or Colombo. A round costs 18 silver rupees and restores up to 25 morale. **Jobs** offers a letter and a goods order. Take both if you like. Each job keeps the date and payment you accepted, including jobs carried over from older saves.

Open **Hand in** at the destination tavern and tap **Deliver** by the end of the due date. Letters take no space. Goods come from your hold at hand-in. Sell or drop them along the way and you can buy replacements. When two orders call for indigo, handing in one reduces the stock available to the other. Expired orders leave the goods aboard.

For an untimed story, open **Story** in Bombay and begin **A Name in Ink**. Meet Vara at The Pepper Pot in Goa and choose where her signed chart should go. Return to **Story** at the destination tavern to finish. Either ending unlocks **The Night School** in Colombo.

Open the **Journal** to see active quests in deadline order. Tap an entry for its next stop, cargo needs and decisions. **History** keeps completed and expired quests. **Log** shows recent trading and flight events.

Use the pause or play icon to stop and resume. Choose **1×**, **2×** or **4×** to set the travel speed and resume immediately. Flights start at 1×. Reloading a flight or flying with reduced motion starts paused.

Sound starts on the first interaction for new players. Toggle sound or reduce motion in Settings.

The game saves automatically in this browser using IndexedDB. Clearing site data erases that progress. Production caches the game for offline play after the service worker finishes installing. Preview builds keep separate local saves and require a connection.

## Roadmap

[Phase 2](ROADMAP.md) covers flight, weather, the dynamic economy, shortages, tavern jobs and branching stories. The [Phase 2 backlog](ROADMAP.md#phase-2-backlog) covers an independent simulation for hatching, raising and evolving a dragon. Encounters remain deferred.

## Develop

Use Node 24 and run these commands from the repository root.

```sh
npm ci
npm run dev
```

The site uses TypeScript, Babylon.js and Babylon GUI. The interface draws into a single engine texture on demand. The illustrated harbors use a fixed camera with a shallow dragon mesh and animated shader effects. In flight, Asha and the rider use a painted relief with separate articulated wing meshes. The flight scene loads when the Atlas opens and shares the harbor’s Babylon.js scene. The simulation in `src/game.ts`, `src/weather.ts`, `src/world.ts`, `src/economy.ts` and `src/crew.ts` has no rendering dependencies. Forecasts are deterministic by route and day. The saved flight includes the storm outcome, elapsed days and food cost.

Quest definitions in `src/quests.ts` share arrival, choice and delivery objectives. Each accepted instance stores its own terms, remaining branches and dated decisions under `quests`. Flight and work advance the clock, and arrival events advance the relevant objectives. The economy settles delivery payments and cargo cost together. Dragon development remains independent of quest progress.

## Verify

```sh
npm test
bash tests/stage.sh
npm run build
npx playwright install --with-deps chromium
npm run smoke
```

For an existing Chromium installation, skip the browser download and set `CHROMIUM_PATH` to its executable. The smoke test uses the production output at both Pages path depths. It checks touch trading, Undo, flight speed and pause controls, an offline reload during a diversion, foraging, cargo abandonment, tavern deliveries and save isolation. Use `npm run preview` to inspect the built game.

## GitHub Pages

Select **Settings → Pages → Build and deployment → GitHub Actions** once. Enable Actions and allow the Build workflow to write to the dedicated `pages-content` branch. The workflows use the repository token. No external deploy key is needed.

| Event | Result |
| --- | --- |
| Push to main | Updates [the main game](https://ggulati.github.io/Dragongilt/) |
| Open, reopen or update a same-repository PR | Updates `https://ggulati.github.io/Dragongilt/pr/NUMBER/` |
| Close or merge the PR | Removes that preview |
| Fork PR | Runs checks only. Pages paths share a browser origin, so only publish trusted code. |

**Build** tests the game, then stages the static output in a separate job. The job updates only the relevant path and retries conflicting branch updates without force pushing. **Publish Pages** runs from the default branch and publishes the latest combined snapshot through the official Pages actions. The preview URL appears in the staging job summary. Wait for Publish Pages to succeed before visiting it.

After enabling Pages, run Publish Pages manually if a snapshot already exists, or run Build on main to create it. If the github-pages environment limits deployments to specific branches, allow main. See [credits](public/credits.txt) for asset sources and licenses.
