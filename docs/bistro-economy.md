# Economy of the bistro

All numbers are in `web/bistro/data.js` and `furniture.js`. After a change run `node tools/qa/econ-sim.js` and `node tools/qa/econ-gate.js` (CI runs the gate).

## Idea

- The first 15 minutes are quick: Kuki after a minute or two, Ned after about 8, level 5 after about 13.
- There is always something to save for. In order: beds, tables and stations; rooms and decor; recipe stars; feasts.
- Something to get better at: rush hours grow harder, and cooking and serving by hand pay a quick player more.
- Playing pays more than waiting. Nothing is ever taken away and nobody has to come back at a set hour.

## Where coins go

| Sink | Numbers | Total |
|---|---|---|
| Beds, tables, stations | `PLOT_COST`, `TABLE_COST`, `UPGRADE_COST` | about 122 000 |
| Pigs and their skills | `STAFF[].cost` | about 214 000 |
| Rooms, furniture, decor, records | `furniture.js`, `DECOR`, `RECORDS` | about 80 000 |
| Recipe stars: cook a dish often, then pay; +8% to its price each | `RECIPE` | about 1 million |
| Feasts for the town: +1 charm for good, each costs 2 500 more than the last, the first 9 000 | `FEAST` | no end |

## Skill

- Cooking by hand (`PREP`): a perfect batch gives 3 portions instead of 2, a good one is ready 25% sooner, a miss costs nothing. Every recipe star makes the gold wider.
- Quick service (`QUICK`): serving by hand while more than 60% of the patience is left adds a tip. Helpers do not get it.
- Tips (`TIP`): charm (1% per 2.5 points), friendship (2% a heart), James (8 to 25%), the favourite dish (25%) and quick service (15%). Charm also brings more guests.
- Tapping a busy station (`STIR`) takes off at most 30% of a batch.
- Levels after 14 (`FAME`), when there are no new recipes: +1 charm each.
- Rush hour (`RUSH`), from level 4: the player starts it. There are 20 grades; each brings more guests, faster and with less patience, and they order anything on the menu. 1, 2 or 3 stars for 60%, 80% or all guests served; 2 stars open the next grade. Losing costs nothing. The next one can start after 8 minutes, or 1 minute after a failed one.

## Limits

- Party orders pay twice the menu; the next one comes 5 minutes after a delivery, or 1 minute after sending one away (`ORDER`).
- Closed game: at most 6 hours, none for a break under 2 minutes, and the same hours are never paid twice when the clock is moved (`OFFLINE`).
- Game open but not touched for 10 minutes: guests come 25 times less often (`QUIET`). The Windows app can stay open all day.

## Simulated players

| Player | Level 10 | Level 20 | All rooms and decor | Only feasts left | Coins a day | Rush grade: 3 stars / highest |
|---|---|---|---|---|---|---|
| newcomer, 10 min a day, slow and often misses | day 9 | day 45 | after day 60 | after day 60 | 7 400 (day 30) | 5 / 16 |
| casual, 10 min a day | day 8 | day 39 | day 98 | after day 150 | 8 200 (day 30) | 9, all by day 150 / 20 |
| regular, 3 x 10 min | day 3 | day 12 | day 27 | day 78 | 38 000 (day 30) | 17 / 20 |
| heavy, 4 x 30 min | day 1 | day 3 | day 7 | day 19 | 179 000 (day 14) | 20 / 20 |
| desk, 3 x 10 min and 7 h open | day 3 | after day 8 | after day 8 | after day 8 | 33 000 (day 7) | 13 / 20 |

The players differ in speed, in how often they hit the gold and in how well they prepare for a rush hour. These are guesses, not measured people. The longest wait without buying anything is about 25 minutes of play for a newcomer or a casual player and about 50 for a regular one, late in the game. A heavy player reaches the last goal in about 37 hours of play.
