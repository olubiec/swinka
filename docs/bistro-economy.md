# Economy of the bistro

All numbers are in `web/bistro/data.js` and `furniture.js`. After a change run `node tools/qa/econ-sim.js` and `node tools/qa/econ-gate.js` (CI runs the gate).

## Idea

- The first 15 minutes are quick: Kuki after a minute, Ned after about 6, level 5 after about 10.
- There is always something to save for. In order: beds, tables and stations; rooms and decor; recipe stars; feasts.
- Something to get better at: rush hours grow harder, and cooking and serving by hand pay a quick player more.
- Playing pays more than waiting. Nothing is ever taken away and nobody has to come back at a set hour.

## Where coins go

| Sink | Numbers | Total |
|---|---|---|
| Beds, tables, stations | `PLOT_COST`, `TABLE_COST`, `UPGRADE_COST` | about 107 000 |
| Pigs and their skills | `STAFF[].cost` | about 179 000 |
| Rooms, furniture, decor, records | `furniture.js`, `DECOR`, `RECORDS` | about 80 000 |
| Recipe stars: cook a dish often, then pay; +8% to its price each | `RECIPE` | about 1.3 million |
| Feasts for the town: +1 charm for good, each costs 6 000 more than the last, the first 12 000 | `FEAST` | no end |

## Skill

- Cooking by hand (`PREP`): a perfect batch gives 3 portions instead of 2, a good one is ready 25% sooner, a miss costs nothing. Every recipe star makes the gold wider.
- Quick service (`QUICK`): serving by hand while more than 60% of the patience is left adds a tip. Helpers do not get it.
- Levels after 14 (`FAME`), when there are no new recipes: +1 charm each.
- Rush hour (`RUSH`), from level 4: the player starts it. There are 20 grades; each brings more guests, faster and with less patience, and they order anything on the menu. 1, 2 or 3 stars for 60%, 80% or all guests served; 2 stars open the next grade. Losing costs nothing. The next one can start after 8 minutes, or 1 minute after a failed one.

## Limits

- Party orders pay 2.5 times the menu; the next one comes 5 minutes after a delivery, or 1 minute after sending one away (`ORDER`).
- Closed game: at most 6 hours, none for a break under 2 minutes, and the same hours are never paid twice when the clock is moved (`OFFLINE`).
- Game open but not touched for 10 minutes: guests come 25 times less often (`QUIET`). The Windows app can stay open all day.

## Simulated players

| Player | Level 10 | Level 20 | All rooms and decor | Only feasts left | Coins a day | Rush grade: 3 stars / highest |
|---|---|---|---|---|---|---|
| newcomer, 10 min a day, slow and often misses | day 7 | day 37 | after day 60 | after day 60 | 12 700 (day 30) | 6 / 16 |
| casual, 10 min a day | day 7 | day 33 | day 55 | day 129 | 15 000 (day 30) | 8, all by day 150 / 20 |
| regular, 3 x 10 min | day 2 | day 10 | day 15 | day 42 | 71 000 (day 30) | 14 / 20 |
| heavy, 4 x 30 min | day 1 | day 3 | day 4 | day 10 | 414 000 (day 21) | 20 / 20 |
| desk, 3 x 10 min and 7 h open | day 2 | after day 8 | after day 8 | after day 8 | 53 000 (day 7) | 14 / 20 |

The players differ in speed, in how often they hit the gold and in how well they prepare for a rush hour. These are guesses, not measured people. The longest wait without buying anything is about 20 minutes of play for a newcomer or a casual player and about an hour for a regular one, late in the game. A heavy player reaches the last goal in about 20 hours of play.
