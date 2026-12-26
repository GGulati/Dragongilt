# Dragongilt stylebook

A young merchant, a dragon and a crew make their fortunes along the Indian Ocean coast around 1805. The world should feel like a traveller’s watercolour journal. A port should be beautiful enough to linger in and clear enough to trade in at a glance.

**Preserve the art direction during UX changes.** Reuse the paintings when moving controls. If a new composition is needed, start from a matching reference below and check it beside the existing scene.

## Light, colour and place

| Bombay at dawn | Goa at noon | Colombo by moonlight |
| --- | --- | --- |
| ![Bombay harbour in peach morning light](public/city/bombay.webp) | ![Goa’s white façades and green riverbanks](public/city/goa.webp) | ![Colombo’s lamps reflected in the harbour](public/city/colombo.webp) |
| Pink mist, ivory stone, a palace above the fort and a busy quay | Clear blues, flowering vines, church towers, tiled roofs and the Mandovi | Lavender shadows, tiered roofs, a coastal fort and amber lamps |

Use fine, broken ink lines, translucent washes and highlights left the colour of the paper. Let distant buildings dissolve into the air. Save saturated indigo, vermilion, turquoise and gold for focal points. Avoid glossy 3D surfaces, heavy black outlines and photographic contrast.

For a new port, choose one local building tradition, one signature trade and a distinctive quality of light. Carry those through the skyline, people, stalls and flight approach. Check the [wide](public/city/bombay.webp) and [tall](public/city/bombay-tall.webp) compositions separately. A narrow screen needs its own arrangement of landmarks.

## Asha and the people of the ports

| Asha | The keeper | The merchant |
| --- | --- | --- |
| ![Asha in profile, overlooking Bombay](public/bombay.webp) | ![The keeper in Goa’s tavern](public/tavern-goa.webp) | ![A cinnamon merchant in Colombo](public/city/colombo-market.webp) |

- **Asha** is a formidable adult dragon. Keep her long muzzle, narrow amber eyes, swept gold horns, cobalt and violet scales, jewelled collar and crimson brocade. Her warmth comes through in what she says. Keep the angular silhouette even at small sizes.
- **People** have individual faces, natural gestures and visible work. A scale, spice bundle or ledger can explain a role before the first line of dialogue. Use fabrics and architecture specific to the place.
- **Framing** leaves room for conversation. Keep eyes and hands clear of the panel on the right in landscape and above the panel in portrait. Check the focal points in [rooms.ts](src/city/rooms.ts) whenever a portrait changes.

## The city in motion

Paint the setting and animate what moves. **Leave birds out of every painted sky.** Draw the gulls and courier dragons in [life.ts](src/city/life.ts). Check each background with the animation layer hidden to catch stray silhouettes.

Keep [Asha, the chart and the parapet](public/city/roost.webp) on their own transparent layer. Match her blink to her eye. Keep the chart beside her easy to tap. Ships in the harbour are scenery.

In flight Asha faces **right**. Her rider and wings follow her body as she lifts off, levels out and descends. Clouds and coast drift left. Preserve the readability of the route and supplies through [clear weather](public/coast.webp) and [storms](public/monsoon.webp). Respect reduced motion and pause.

## Screens and controls

| Surface | What the player should see and do |
| --- | --- |
| Harbour | Tap the landmark or its floating label. Keep Inventory, Journal and Settings together along the bottom. Check the [label and touch positions](src/city/index.ts) on both paintings. |
| Market | Keep goods in stable positions with cheaper goods on the left and pricier goods on the right. Scroll the list. Choose quantities inline. Reserve the bottom bar for receipts and Undo. |
| Tavern | Show local Reputation. Keep the tab labelled **Jobs**. Mark accepted work **In Progress** and label the payment **Reward**. |
| Journal | Keep **Quests**, **Prices**, **Log** in that order. Date price observations and record quest history in the Log. |
| Inventory | Make weight, capacity and supplies easy to compare. Use the same painted goods as the Market and flight screens. |

### Materials and type

Use warm paper for records, dark ink for reading, and restrained gold for ornament and emphasis. Put a dark surface behind floating labels so the lettering survives bright clouds and crowded roofs.

| Role | Reference |
| --- | --- |
| City names and flight destinations | Cinzel |
| Headings, conversation and narrative | EB Garamond |
| Compact controls, prices, dates and quantities | Assistant |
| Journal title and signatures | Pinyon Script, used sparingly |
| Shared colours in [paint.ts](src/paint.ts) | Ink `#111925` · cream `#fff3d9` · gold `#edca83` · silver `#dbe7f0` |

Pair icons with plain labels for actions. Show the silver rupee coin after amounts. Keep [staples](public/goods-extra.webp) and [luxuries](public/goods.webp) bright, textured and recognisable within a small circular crop. Check that the silhouette and colour distinguish each good without reading its name.

## Trade Atlas

Imagine the hand-coloured eighteenth-century chart a nobleman might give his son for a first voyage. Use quiet hand lettering, pale blue washes, a small ink compass and a few painted ships. Leave open water around the ports. **Keep the map borderless.** Set the title directly on the page, without a crown, dragons or gilded frame. Put the travel details on warm paper with a single teal action.

Paint the title, rivers, city names and landmarks into the illustration. Draw changing information separately. Use a red route, a crimson dragon seal for story quests and a teal journal seal for regular jobs. Distinguish them by shape as well as colour.

Use the same [chart projection](src/chart.ts) for the Atlas and Tavern previews. Keep harbour pins, printed names and touch targets aligned on [tall](public/atlas-tall.webp), [square](public/atlas-square.webp) and [wide](public/atlas-wide.webp) screens, including after the route panel opens.

## Voice and information

Give the player a clear decision and its consequences. Write controls in short, direct language. Let the characters supply the period flavour.

- Asha offers practical advice and passes on gossip from courier dragons. Name the source, place and age of a report. *“A courier dragon from Goa told me indigo fetched a fine price when she was there four days ago.”*
- Tavern traders speak from local experience. Keep rumours in conversations. The Journal records what the player has actually seen.
- Use **Reputation** for a city’s opinion of the player. The crew eat **grain** and Asha eats **goats**. Show quantities and shortfalls where the player can act on them.

## Before shipping a visual change

1. Compare the scene with the references above at phone and desktop sizes. Check the sky, faces, lighting and landmarks with overlays hidden.
2. Restore the overlays. Try small touch targets, long labels, overlapping quest markers and the smallest supported layout. Check the map on a tablet too.
3. Watch a departure and arrival with motion enabled, then check reduced motion. Verify that new art still loads offline.
4. Follow the [release instructions](AGENTS.md). Update these references when the art direction intentionally changes.
