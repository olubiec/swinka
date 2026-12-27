# Economy of the bistro

All numbers are in `web/bistro/data.js` and `furniture.js`. After a change run `node tools/qa/econ-sim.js` and `node tools/qa/econ-gate.js` (CI runs the gate).

## Idea

- The first 15 minutes are quick: Kuki after a minute, Ned after about 6, level 5 after about 10.
- There is always something to save for. In order: beds, tables and stations; rooms and decor; recipe stars; feasts.
- Playing pays more than waiting. Nothing is ever taken away and nobody has to come back at a set hour.

## Where coins go

| Sink | Numbers | Total |
|---|---|---|
| Beds, tables, stations | `PLOT_COST`, `TABLE_COST`, `UPGRADE_COST` | about 107 000 |
| Pigs and their skills | `STAFF[].cost` | about 179 000 |
| Rooms, furniture, decor, records | `furniture.js`, `DECOR`, `RECORDS` | about 80 000 |
| Recipe stars: cook a dish often, then pay; +8% to its price each | `RECIPE` | about 1.7 million |
| Feasts for the town: +1 charm for good, each costs 20% more | `FEAST` | no end |

Cooking by hand (`PREP`) is on the other side: a perfect batch gives 3 portions instead of 2, a good one is ready 25% sooner, a miss costs nothing. The simulation plays every batch perfect, so its numbers are the upper limit.

## Limits

- Party orders pay 2.5 times the menu; the next one comes 5 minutes after a delivery, or 1 minute after sending one away (`ORDER`).
- Closed game: at most 6 hours, none for a break under 2 minutes, and the same hours are never paid twice when the clock is moved (`OFFLINE`).
- Game open but not touched for 10 minutes: guests come 25 times less often (`QUIET`). The Windows app can stay open all day.

## Simulated players

| Player | Level 10 | Level 20 | All rooms and decor | Only feasts left | Day 30: coins a day |
|---|---|---|---|---|---|
| casual, 10 min a day | day 7 | day 37 | day 70 | after day 150 | 12 000 |
| regular, 3 x 10 min | day 3 | day 12 | day 22 | day 72 | 38 000 |
| heavy, 4 x 30 min | day 1 | day 3 | day 6 | day 17 | about 190 000 (day 21) |
| desk, 3 x 10 min and 7 h open | day 3 | day 12 | day 23 | after day 30 | 32 000 |

The simulated player never makes mistakes, so real people are slower. A heavy player reaches the last goal in about 34 hours of play.
