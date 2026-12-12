# Dragongilt

A single-player trading game for mobile and desktop browsers. Start with £1,400 and a dragon named Asha. Buy indigo in Bombay, open the atlas and fly to Goa. Sell your cargo and bring back pepper. A longer voyage to Colombo opens the cinnamon trade.

## Play

Tap a control or use **M** for Market, **C** for Cargo, **J** for Journal, **D** for Asha, **A** for Atlas and **Escape** to return. Choose **Buy** or **Sell** to open a trade. Drag or tap the slider, use the step buttons, or pick One, Half or Max. Max accounts for available cash, free space and lots held. Check the total and confirm once. The arrow keys adjust the quantity, Home and End select the limits, Enter confirms and Escape cancels.

Pack one lot of rations for the crew and one lot of livestock for Asha per flight day. Both take up space and can be traded. New captains start with two days of each. Older saves receive up to two days of food if space permits. At the atlas, select a port to check the hold. You can buy missing supplies at local market prices or sell cargo to free space. If you cannot afford supplies, a day of work at the roost earns £12. Departing uses food without charging cash.

Sound starts on the first interaction for new players. Toggle sound or reduce motion in Settings.

The game saves automatically in this browser using IndexedDB. Clearing site data erases that progress. Production caches the game for offline play after the service worker finishes installing. Preview builds keep separate local saves and require a connection.

## Develop

Use Node 24 and run these commands from the repository root.

```sh
npm ci
npm run dev
```

The site uses TypeScript, Babylon.js and Babylon GUI. The interface draws into a single engine texture on demand. The illustrated harbors use a fixed camera with a shallow dragon mesh and animated shader effects. The simulation in `src/game.ts` has no rendering dependencies. This first chapter uses fixed prices and travel times. Flight currently skips to arrival.

## Verify

```sh
npm test
bash tests/stage.sh
npm run build
npx playwright install --with-deps chromium
npm run smoke
```

For an existing Chromium installation, skip the browser download and set `CHROMIUM_PATH` to its executable. The smoke test uses the production output at both Pages path depths. It checks touch trading, navigation, an offline reload, and save isolation. Use `npm run preview` to inspect the built game.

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
