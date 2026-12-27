# Sound Effects Licences

Audio clips used in Cuy are licensed under the Pixabay Content License (free for commercial and non-commercial use, attribution not required but given below) and sourced from Freesound / Pixabay:

| File | Context | Source / Creator |
| --- | --- | --- |
| `kwik_1.wav`, `kwik_2.wav`, `kwik_3.wav` | Wheek, greeting, call | Guinea Pigs (Breviceps) / Pixabay |
| `mruczenie.wav` | Purr petting | Guinea Pigs (Breviceps) / Pixabay |
| `cwierkanie.wav` | Baby chirp, happy | Cute guinea pig (Karola3206) / Pixabay |
| `pisk_strachu.wav` | Fear, fleeing | Angry guinea pig (Karola3206) / Pixabay |
| `pisk_zlosci.wav` | Teeth chattering | Angry guinea pig (Karola3206) / Pixabay |
| `chrupanie_1.wav`, `chrupanie_2.wav` | Eating | Eating a Carrot / Pixabay |
| `pop.wav` | Popcorning | Happy Pop 2 (floraphonic) / Pixabay |

## Bistro SFX, pig voices, and ambience loops (111 files, 2026-12-27)

103 short sound effects (Priority A/B/C and 15 character pig voices `kuki`/`ned`/`james`/`glen`/`racuch` × `hello`/`happy`/`hm`) and 8 seamless 10 s loops (`simmer_loop`, `oven_loop`, `amb_garden_day`, `amb_garden_night`, `amb_bistro`, `amb_rain_out`, `amb_rain_in`, `amb_fire`) in `web/bistro/assets/*.mp3` with 44.1 kHz 16-bit mono WAV masters in `assets/sounds/*.wav`.

- **Sources & tooling**: Original Python DSP synthesis, FluidSynth 2.6.4 + GeneralUser-GS v2.0.3 SoundFont (permissive rendered-audio license), CC0 foley (Kenney Interface/Impact/RPG Audio), and derivative pitch/envelope/EQ edits of the existing real guinea pig recordings in `assets/sounds/` listed above.
- **Mastering**: FFmpeg 9.1 (HPF 90 Hz, peak −3 dBTP for SFX, −30 LUFS / peak < −12 dBTP for loops, MP3 mono 64 kbps).
