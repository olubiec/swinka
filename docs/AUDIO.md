# Audio guide

Everything needed to make the sounds and the music of the bistro: what, how long, how loud, which prompt, which file name, where it plugs in.
Nothing here is generated yet. Files that exist today are marked **have**.

Order of work: 1. priority A effects, 2. pig voices, 3. one record per series as a test, 4. priority B effects and ambience, 5. the other records, 6. priority C.

## 1. The sound of the game

- A small wooden bistro run by guinea pigs. Warm, close, soft, hand-made: wood, clay, cloth, hay, vegetables, little bells.
- Effects are **real recordings in character, not 8-bit beeps**. The picture is pixel art, the sound is cosy.
- Everything is small. A guinea pig weighs one kilogram: no heavy booms, no cartoon boings, no slide whistles.
- Nothing scares or hurts. A thrown pig is having fun, a hard landing is a soft "oof", never pain.
- No human voices, no words, no sung vocals, no recognisable melody of an existing song.
- Player-facing sounds share one key: **C major pentatonic (C D E G A)**, so that chimes never clash with each other. Coins and stars always end on a higher note, "not possible" goes down.

## 2. Technical rules

| | Effects | Loops (ambience, simmering, purring) | Music |
| --- | --- | --- | --- |
| Master | WAV 44.1 kHz, 16 bit, mono | WAV 44.1 kHz, 16 bit, mono | WAV or FLAC 44.1 kHz, stereo |
| In the game | MP3 mono 64 kbps | MP3 mono 64 kbps | MP3 joint stereo 96 kbps |
| Length | as in the tables, ±20 % | 8–12 s | 2:00–2:30 |
| Loudness | peak −3 dBTP | −30 LUFS, peak below −12 dBTP | −18 LUFS integrated, peak −2 dBTP |
| Start | sound starts within 10 ms | no fade | first beat at 0.00 s (± 30 ms) |
| End | fade 10–30 ms, no tail of room | end joins the start with no click | rings out, max 2 s, no long fade |
| Size | below 12 KB | below 100 KB | below 2 MB |

- Dry sound: no baked-in reverb, no background noise, one event per file.
- High-pass effects at 90 Hz (phone speakers cannot play less, it only eats headroom). Check that the sound still works above 300 Hz.
- Watch 2–5 kHz in pig voices: it is what makes them tiring. Cut 2–4 dB if a wheek hurts at full phone volume.
- Variants: sounds heard more than about ten times a minute need 3 variants (`_1`, `_2`, `_3`), same loudness within 1 dB. Never the same variant twice in a row, plus a random speed of 0.95–1.05.
- Names: lower case, `group_what_N`, for example `coin_1.mp3`. Do not rename the files that exist.
- Masters of effects go to `assets/sounds/`. Masters of music are too big for the repository: keep them outside it.

Clean up a take (then measure again):

```
ffmpeg -i in.wav -af "silenceremove=start_periods=1:start_threshold=-45dB,highpass=f=90,areverse,afade=d=0.02,areverse" -ac 1 -ar 44100 assets/sounds/NAME.wav
ffmpeg -i assets/sounds/NAME.wav -af volumedetect -f null -      # gives max_volume; add -af volume=XdB so that the peak is -3 dB
ffmpeg -i assets/sounds/NAME.wav -b:a 64k web/bistro/assets/NAME.mp3
ffmpeg -i song.wav -af "loudnorm=I=-18:TP=-2:LRA=9" -ar 44100 -b:a 96k web/bistro/assets/music/ID.mp3
```

An MP3 adds a short silence at both ends. For loops that must be seamless, let the code cross-fade the last 0.3 s with the start.

## 3. Mixing

The volume in the tables is the starting value for `S.play(name, volume)` with files at −3 dBTP. Order of importance, loudest first:

1. rewards (level, new pig, finished picture), 2. answers to a touch, 3. pig voices, 4. things that happen by themselves, 5. music, 6. ambience.

- Music drops by 4 dB for 1.5 s under a level-up or a new pig, and by nothing else.
- At most 8 effects at once; the same effect at most once in 60 ms.
- Things that happen by themselves (guest arrives, order, pot is ready) must stay pleasant after an hour. When in doubt, quieter.
- Ambience belongs to the "Sound" switch, not to "Music".

## 4. Effects

Priority: **A** heard all the time or clearly missing, **B** makes places alive, **C** nice to have. "Now" is what plays today.
Add to every prompt: `, close microphone, dry, no reverb, no music, no voice, single sound`.

### Touch and menus

| File | When | Now | Length | Vol. | Prio | Prompt |
| --- | --- | --- | --- | --- | --- | --- |
| `pop` | small default tap, **have** | pop | 0.25 s | .2 | – | – |
| `ui_tab_1..2` | bottom bar, changing place | pop | 0.12 s | .2 | A | soft wooden button tap, small hollow wood block touched with a fingertip |
| `ui_open` | a sheet opens | – | 0.25 s | .2 | B | thick paper menu card unfolded quickly, soft |
| `ui_close` | a sheet closes | – | 0.2 s | .15 | B | thick paper card put down on a wooden table, soft |
| `ui_no` | not enough coins, no free space | – | 0.3 s | .25 | A | two soft low knocks on a wooden box, second one lower, gentle refusal |
| `ui_switch_on` / `ui_switch_off` | settings, lamps | notes 587 / 392 | 0.12 s | .25 | B | small old brass light switch clicked on / clicked off, soft |

### Coins, goals, growing up

| File | When | Now | Length | Vol. | Prio | Prompt |
| --- | --- | --- | --- | --- | --- | --- |
| `coin_1..3` | a guest pays, something is sold | notes 880, 1175 | 0.35 s | .35 | A | two small brass coins dropped into a clay bowl, bright and warm |
| `buy` | table, furniture, upgrade bought | notes | 0.5 s | .4 | A | small shop counter bell rung once, then a coin on wood |
| `goal` | goal or wish done | notes | 0.8 s | .4 | A | three rising notes on a small wooden kalimba, C E G, cheerful, short |
| `level_up` | new level | notes | 1.6 s | .5 | A | short joyful fanfare on kalimba, glockenspiel and hand claps, C major, rising, cosy, ends on a high C |
| `pig_joins` | a new pig moves in | notes | 2.2 s | .5 | A | warm welcome jingle, ukulele strum, glockenspiel melody and small bells, C major, happy surprise |
| `trophy` | trophy | notes | 1.2 s | .45 | B | small brass bell and glockenspiel, proud little four note motif, C major |
| `present_open` | daily present | notes | 1.0 s | .45 | B | ribbon pulled, paper box opened, tiny sparkle of chimes |
| `diary_page` | a page of the diary | – | 0.4 s | .25 | C | one page of an old paper notebook turned slowly |

### Garden

| File | When | Now | Length | Vol. | Prio | Prompt |
| --- | --- | --- | --- | --- | --- | --- |
| `plant_1..3` | seed planted | pop | 0.35 s | .3 | A | small hand trowel pressed once into soft soil, seed covered with earth |
| `harvest_1..3` | vegetable pulled out | crunch_2 | 0.45 s | .4 | A | carrot pulled out of soft soil, leafy rustle and a small pop |
| `ripe` | first ripe bed after a while | – | 0.4 s | .15 | C | tiny leaf rustle with one soft kalimba note |
| `gate` | the garden is entered | – | 0.5 s | .15 | C | small wooden garden gate opened, short soft creak |

### Kitchen

| File | When | Now | Length | Vol. | Prio | Prompt |
| --- | --- | --- | --- | --- | --- | --- |
| `chop_1..3` | dish on the board started, stirred | crunch_1 | 0.4 s | .35 | A | knife cutting a crisp carrot on a wooden board, two quick chops |
| `pot_1..2` | dish in the pot started, stirred | crunch_1 | 0.5 s | .35 | A | wooden spoon stirring thick vegetable soup in a small pot, one turn |
| `oven_1..2` | dish in the oven started | crunch_1 | 0.6 s | .35 | A | small iron door of a brick oven closed, soft clank, short whoosh of fire |
| `ready` | dish finished | – | 0.6 s | .3 | A | small kitchen counter bell, one clear friendly ding |
| `simmer_loop` | a pot is cooking | – | 10 s loop | .08 | B | gentle simmering soup, small slow bubbles, seamless loop |
| `oven_loop` | the oven is baking | – | 10 s loop | .08 | B | quiet crackling wood fire inside a brick oven, seamless loop |

### Bistro

| File | When | Now | Length | Vol. | Prio | Prompt |
| --- | --- | --- | --- | --- | --- | --- |
| `door_bell` | a guest comes in | wheek | 0.9 s | .25 | A | small brass bell above a wooden shop door, door opens softly |
| `order_1..2` | a guest orders | chirp | 0.25 s | .15 | B | pencil writing one short line on a paper pad |
| `serve_1..2` | a plate is put down | notes, crunch_1 | 0.35 s | .4 | A | small ceramic plate put down on a wooden table, soft |
| `crunch_1..2`, new `crunch_3` | eating, **have 1–2** | crunch | 0.3 s | .25 | B | guinea pig biting a crisp carrot, one bite |
| `guest_happy` | favourite dish served | notes | 0.5 s | .3 | B | two quick bright happy guinea pig chirps, rising |
| `guest_leaves` | a guest gives up waiting | – | 0.4 s | .2 | C | one short soft guinea pig grumble, a bit disappointed, not sad |

### Rooms

| File | When | Now | Length | Vol. | Prio | Prompt |
| --- | --- | --- | --- | --- | --- | --- |
| `furn_up` | furniture lifted | pop | 0.25 s | .25 | A | small wooden chair lifted from a wooden floor, light scrape |
| `furn_wood_1..2` | wooden furniture falls into place | pop | 0.35 s | .3 | A | small wooden stool dropped a hand's width onto a wooden floor, solid, no rattle |
| `furn_soft` | bed, cushion, plush, rug | pop | 0.35 s | .3 | A | thick cushion dropped onto a wooden floor, soft puff |
| `furn_clay` | vase, bowl, pot | pop | 0.3 s | .25 | B | small clay pot put down on wood, soft clink |
| `wall_hang` | picture or shelf on the wall | pop | 0.35 s | .3 | B | one light tap of a small hammer on a nail in wood |
| `ball_1..3` | ball bounces or is kicked | pop | 0.2 s | speed, max .3 | A | small rubber ball bouncing once on a wooden floor |
| `drink` | water bottle | crunch_1 | 0.7 s | .2 | A | guinea pig drinking from a bottle with a metal ball tip, three quick clicks |
| `splash` | bath | – | 0.7 s | .3 | A | small splash in a wooden tub, few drops |
| `hay_1..2` | into a bed, a house, hay | – | 0.5 s | .2 | B | small animal moving in dry hay, short rustle |
| `book` | reading | – | 0.4 s | .15 | C | one page of a small book turned |
| `purr` | sleeping, petting, **have** | purr | 1.4 s | .2 | – | – |
| `door_room` | a friend visits | chirp | 0.5 s | .2 | C | small wooden door opened, two soft knocks before it |

### Throwing

| File | When | Now | Length | Vol. | Prio | Prompt |
| --- | --- | --- | --- | --- | --- | --- |
| `pig_up` | the pig is picked up | chirp | 0.35 s | .3 | A | curious short guinea pig chirp, rising at the end |
| `throw_1..2` | let go with speed | wheek | 0.4 s | speed, .15–.35 | A | light soft whoosh of a small plush toy thrown through the air |
| `pig_wee_1..3` | together with a fast throw | wheek | 0.6 s | .3 | A | excited joyful guinea pig wheek, long and rising, having fun |
| `bump_1..2` | hits a wall or the edge of the screen | pop | 0.2 s | speed, max .3 | A | small cushion bumping against a wooden wall |
| `land_soft_1..3` | landing below `hard` in `D.TOSS` | pop | 0.25 s | speed, .08–.25 | A | small furry animal jumping down on a wooden floor, light paws |
| `land_hard_1..2` | landing above `hard` | pop | 0.4 s | .35 | A | small bean bag dropped on a wooden floor, one dull soft thump |
| `land_table` | landing on a table or a counter | pop | 0.35 s | .3 | B | small bean bag dropped on a wooden table, plates jingle very softly |
| `pig_oof` | 0.15 s after a hard landing | – | 0.35 s | .25 | B | short low surprised guinea pig grunt, funny, not hurt |

`angry_squeal` and `fear_squeal` in `assets/sounds/` stay unused here: throwing must not sound like fear.

### Pig voices

One recording style, five characters. Each pig needs `ID_hello` (petting), `ID_happy` (favourite snack, wish), `ID_hm` (idle on the screen, at most every 40 s, volume .12): 15 files, 0.3–0.7 s, priority B.
Until they exist, play `wheek_1..3` with the speed below.

| Pig | Character | Speed | Prompt for `hello` (change "greeting" to "very happy popcorning chirps" or "quiet thinking mumble") |
| --- | --- | --- | --- |
| `kuki` | gardener, here from the first day, warm, eager | 1.00 | friendly guinea pig wheek, middle pitch, warm, eager greeting |
| `ned` | cook, calm, Kuki's best friend | 0.90 | slow soft guinea pig wheek, a little low, relaxed greeting |
| `james` | cashier, exact, polite | 0.95 | short clean guinea pig wheek in two even parts, polite greeting |
| `glen` | waiter, quick feet, quiet voice | 1.15 | very small quiet high guinea pig squeak, shy greeting |
| `racuch` | host, big, loud, knows everybody | 0.82 | deep husky guinea pig wheek with a wobble, goofy greeting |

### Colouring and small games

| File | When | Now | Length | Vol. | Prio | Prompt |
| --- | --- | --- | --- | --- | --- | --- |
| crystal placed | one crystal | five notes made in code | – | – | – | keep the code: it climbs the scale while you colour |
| `gem_1..3` | under the note, every crystal | – | 0.08 s | .12 | B | one tiny glass bead pressed into soft wax, small click |
| `gem_colour` | one colour finished | notes | 0.7 s | .35 | B | handful of tiny glass beads poured, ends with one glockenspiel note G |
| `gem_picture` | picture finished | notes | 2.0 s | .5 | A | sparkling glass chimes rising, then a warm kalimba chord in C major |
| `game_start` | start of a game | notes | 0.7 s | .35 | B | three wooden blocks counted in, last one higher |
| `game_catch_1..3` | vegetable caught | crunch | 0.2 s | .35 | A | vegetable falling into a wicker basket, short soft thud |
| `game_miss` | onion caught, vegetable missed | pop | 0.3 s | .3 | B | soft wet squash of a tomato on wood, small and funny |
| `card_flip` | card turned | pop | 0.15 s | .3 | B | thick paper card flipped on a wooden table |
| `card_pair` | pair found | notes | 0.5 s | .35 | B | two bright kalimba notes, E then A |
| `game_end` | result | – | 1.4 s | .45 | B | cheerful short ending on ukulele and glockenspiel, C major |

### Ambience (loops, priority B, one at a time, fade 1.5 s when the place changes)

| File | Where | Vol. | Prompt |
| --- | --- | --- | --- |
| `amb_garden_day` | garden, morning and day | .12 | quiet vegetable garden in spring, few distant small birds, light wind in leaves, no insects close, seamless loop |
| `amb_garden_night` | garden, evening and night | .10 | calm summer night in a garden, soft crickets far away, seamless loop |
| `amb_bistro` | bistro with guests | .08 | tiny cosy restaurant, soft clinks of plates and wood, no voices, no words, seamless loop |
| `amb_rain_out` | garden in rain | .16 | gentle steady rain on leaves and soil, no thunder, seamless loop |
| `amb_rain_in` | other places in rain | .10 | gentle rain on a window heard from inside a warm wooden room, muffled, seamless loop |
| `amb_fire` | campfire or brazier lit | .10 | small campfire crackling softly, seamless loop |

The kitchen uses `simmer_loop` and `oven_loop`, a pig's room is silent except for rain.

## 5. Music

24 records. A record **without** a file is composed by `music.js` while it plays, so records can be replaced one by one and every step can be released.

Rules for every tune:

- Instrumental. No vocals, no choir, no spoken samples, no hummed melody.
- **Clean studio sound.** No vinyl crackle, tape hiss, low-pass "lofi" filter or radio effect. The player in the game adds that (section 6) and doing it twice makes mud.
- Exactly the tempo in the table, constant from start to end, 4/4, no swing in tempo. The pigs dance to `bpm`: a wrong tempo is visible. Check with a metronome at the beginning **and** the end; the drift must stay below half a beat.
- Starts on the first beat. No pick-up, no slow intro, no fade in.
- Form: intro 4 bars, A 8, B 8, A2 12 with one new instrument, ending 4 (36 bars). Slow tunes may use 32 bars, quick ones 64–72, so that the length stays 2:00–2:30.
- A melody that can be hummed, in the middle register (300 Hz–2 kHz). Bass audible above 100 Hz.
- Ends clearly, then at most 2 s of ringing: the next record starts by itself.
- Background music: no drops, no risers, no solo louder than the rest.

Start of every prompt: the series line. Then the line of the record. End of every prompt:
`Instrumental only, no vocals. Constant tempo, starts on the first beat, clean modern recording without vinyl noise or tape hiss, short natural ending. Cosy small room game music.`

| Series | Start of the prompt |
| --- | --- |
| s1 Hay & lofi (dance: sway) | Mellow lofi hip hop instrumental, soft electric piano, round bass, brushed drums with a lazy backbeat |
| s2 Garden (bob) | Light acoustic folk instrumental, ukulele, nylon guitar, glockenspiel, hand percussion, sunny |
| s3 Night (slow) | Very quiet night instrumental, soft felt piano, warm pads, almost no percussion, tender |
| s4 Retro disco (disco) | Friendly retro disco instrumental, four on the floor kick, round funky bass, warm analog synths |

| File = record id | Name | BPM | Key | The record's line |
| --- | --- | --- | --- | --- |
| `s1_poranek` | Morning in the hay | 96 | – | **have**, `assets/music.mp3`, stays |
| `s1_marchewka` | Carrot beat | 72 | F major | playful, muted guitar plucks, crunchy snare, short marimba answers |
| `s1_deszcz` | Rain on the roof | 78 | D minor | wistful but warm, piano notes falling like drops, soft shaker |
| `s1_kubek` | Steaming mug | 76 | B♭ major | jazzy seventh chords, mellow vibraphone melody, brushed snare |
| `s1_cichy` | Quiet corner | 72 | G major | sparse, acoustic guitar and electric piano, long pauses, very soft kick |
| `s1_nocna` | Night path (rare) | 79 | A minor | deep bass, distant flute melody, soft rim clicks, a walk under street lamps |
| `s2_rosa` | Dew | 95 | C major | fresh and airy, glockenspiel melody, light harp arpeggios |
| `s2_pietruszka` | Parsley funk | 105 | G major | funky ukulele chops, bouncy double bass, finger snaps, cheeky clarinet |
| `s2_wiatr` | Wind in the grass | 104 | D major | flowing guitar arpeggios, wooden flute melody, light shaker |
| `s2_dynia` | Pumpkin | 94 | F major | round and jolly, tuba or low clarinet bass, accordion chords, wood blocks |
| `s2_jablka` | Winter apples | 107 | A major | cold air outside, warm inside, sleigh bells very soft, violin pizzicato, guitar |
| `s2_pszczoly` | Bees (rare) | 99 | E minor to G major | busy little melody on mandolin and clarinet, tremolo strings as a hum |
| `s3_ksiezyc` | Moon | 59 | E♭ major | slow felt piano melody, warm string pad, wide and calm |
| `s3_sowa` | Owl | 63 | G minor | curious two note motif on a low wooden flute, plucked double bass, a bit mysterious, friendly |
| `s3_kolysanka` | Lullaby | 59 | C major | music box melody with soft piano, simple as a nursery song, original melody |
| `s3_tupot` | Quiet footsteps | 61 | F major | light pizzicato steps, celesta, tiptoeing, tiny pauses |
| `s3_sen` | Dream of hay | 56 | A♭ major | floating pads, slow kalimba notes, no percussion at all |
| `s3_swietliki` | Fireflies (rare) | 60 | D major | sparkling celesta and harp over a deep soft pad, magical |
| `s4_radio` | Radio FM | 115 | C major | catchy bright synth lead, clean rhythm guitar, claps |
| `s4_arcade` | Arcade | 112 | E minor | square wave chiptune lead over real disco drums and bass |
| `s4_synth` | Synth wave (rare) | 121 | A minor | driving arpeggio bass, wide analog pads, night drive, gentle |
| `s4_kaseta` | Mixtape (rare) | 117 | F major | soft pop disco, chorus guitar, electric piano, warm bells |
| `s4_disco` | Disco rodent (unique) | 114 | B♭ major | proud and funny, string stabs, brass answers, cowbell, slap bass |
| `s4_taniec` | Dance in the cage (unique) | 119 | D minor | the wildest one, clavinet funk riff, congas, talking synth lead without words |

Test first: `s1_marchewka`, `s2_rosa`, `s3_kolysanka`, `s4_radio`. Listen to them in the game on every player, then make the rest.

## 6. The players

Do not make separate versions of a tune. The game filters one clean file (`D.PLAYERS` in `web/bistro/records.js`):

| Player | Band | Extra | So check that |
| --- | --- | --- | --- |
| Turntable | 40–9000 Hz | crackle .5 | nothing important is above 9 kHz |
| Portable player | 260–4600 Hz | crackle .35 | the bass line is heard by its overtones |
| Gramophone | 420–3200 Hz | crackle 1 | **the melody alone carries the tune** (hardest test) |
| Cassette deck | 90–6500 Hz | wobble | long pads do not sound out of tune |
| Boombox | 55–12000 Hz | bass +5 dB | the kick does not distort |
| Jukebox | 35–15000 Hz | bass +3 dB, crackle .15 | full sound is pleasant |

Player effects, priority B, 0.4–0.8 s, volume .25: `rec_needle` (needle put down on a vinyl record, soft crackle start), `rec_stop` (needle lifted from a record), `rec_tape` (cassette pushed into a deck, click of the play key), `rec_coin` (coin falls into a jukebox, mechanical click).

## 7. Generating

- Works with ElevenLabs (sound effects and music) or any other tool, and just as well with CC0 recordings from Freesound. Look for CC0 first for simple things: bells, plates, rain, fire.
- Effects: give the exact length from the table, but not less than the tool allows (then cut); high prompt influence; make 4 takes and keep the best 1–3. Loops: use the tool's loop option.
- Music: switch on "instrumental", give the length, the BPM and the key in the prompt, make 2 takes. If the tempo is not exact, correct it by time-stretching (at most 3 %), otherwise make it again.
- Pig voices are the hardest. Generators like to make mice or birds. Start from the real recordings in `assets/sounds/` and only change pitch and length if the generated ones are not better.
- Generating costs credits. Check the balance and the price before a batch; do the four test records and the A effects first.
- **Licence, decide before generating:** this repository takes only CC0 and CC-BY audio with an entry in `assets/LICENSES/`. Generated files are neither. Read the current terms of the tool and plan (commercial use, redistribution in an open repository), get the owner's decision, write it into `AGENTS.md`, then add a section to `assets/LICENSES/sounds.md` or `music.md` with: file, tool, plan, date, prompt.

## 8. Plugging in

Effects:

1. Put the MP3 into `web/bistro/assets/` and its name (without `.mp3`) into `FILES` in `web/bistro/sound.js`.
2. Replace the call at the event: `SND.play('coin_1', .35)`. Find the present one with `grep -n "SND\.\|snd\." web/bistro/*.js`.
3. Before the first variants: let `S.play` pick a variant and a speed (about five lines, like `S.wheek`). Before the first loop: add a function that starts, fades and stops one loop, and stops it when the page is hidden.

Music:

1. Put the file at `web/bistro/assets/music/ID.mp3`, add `file: 'assets/music/ID.mp3', bpm: N` to the record in `records.js`. Never change a record's id: it is in the players' saves.
2. **Before the second file:** `play()` in `music.js` makes one `Audio` element and never changes its address. Set `el.src` when `tune.file` is different, and cover it in `tools/qa/audio-edge-test.js`.
3. 23 files are about 35 MB. They load only when a record plays, but `sw.js` then keeps each of them: check the space on a phone, or leave `assets/music/` out of the cache.

## 9. Ready when

- [ ] Length, peak or loudness and size fit section 2 (`ffprobe`, `volumedetect`, `loudnorm=print_format=json`).
- [ ] It was heard on a **phone speaker** and on headphones, in the game, with music on and off.
- [ ] Ten repeats in a row do not annoy.
- [ ] Loops: no click after five rounds. Music: pigs still dance on the beat at the end.
- [ ] Every tune is recognisable on the gramophone.
- [ ] The licence entry is there.
- [ ] `node tools/qa/audio-edge-test.js`, `web-smoke.js` and `data-check.js` pass.
