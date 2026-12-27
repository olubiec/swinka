// The record collection and the players. Records with a file play their MP3 through music.js;
// any record without a file falls back to the procedural composer in music.js.
(function (root) {
  'use strict';
  const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
  D.RECORD_PRICE = { common: 40, rare: 150, unique: 500 };
  D.SERIES = {
    s1: { name: 'Hay & lofi', bpm: [70, 82], dance: 'sway' },
    s2: { name: 'Garden', bpm: [92, 108], dance: 'bob' },
    s3: { name: 'Night', bpm: [56, 66], dance: 'slow' },
    s4: { name: 'Retro disco', bpm: [110, 122], dance: 'disco' }
  };
  D.RECORDS = {
    s1_poranek: { name: 'Morning in the hay', file: 'assets/music/s1_poranek.mp3', bpm: 75, free: true },
    s1_marchewka: { name: 'Carrot beat', file: 'assets/music/s1_marchewka.mp3', bpm: 72 },
    s1_deszcz: { name: 'Rain on the roof', file: 'assets/music/s1_deszcz.mp3', bpm: 78 },
    s1_kubek: { name: 'Steaming mug', file: 'assets/music/s1_kubek.mp3', bpm: 76 },
    s1_cichy: { name: 'Quiet corner', file: 'assets/music/s1_cichy.mp3', bpm: 72 },
    s1_nocna: { name: 'Night path', file: 'assets/music/s1_nocna.mp3', bpm: 79, rarity: 'rare' },
    s2_rosa: { name: 'Dew', file: 'assets/music/s2_rosa.mp3', bpm: 95 },
    s2_pietruszka: { name: 'Parsley funk', file: 'assets/music/s2_pietruszka.mp3', bpm: 105 },
    s2_wiatr: { name: 'Wind in the grass', file: 'assets/music/s2_wiatr.mp3', bpm: 104 },
    s2_dynia: { name: 'Pumpkin', file: 'assets/music/s2_dynia.mp3', bpm: 94 },
    s2_jablka: { name: 'Winter apples', file: 'assets/music/s2_jablka.mp3', bpm: 107 },
    s2_pszczoly: { name: 'Bees', file: 'assets/music/s2_pszczoly.mp3', bpm: 99, rarity: 'rare' },
    s3_ksiezyc: { name: 'Moon', file: 'assets/music/s3_ksiezyc.mp3', bpm: 59 },
    s3_sowa: { name: 'Owl', file: 'assets/music/s3_sowa.mp3', bpm: 63 },
    s3_kolysanka: { name: 'Lullaby', file: 'assets/music/s3_kolysanka.mp3', bpm: 59 },
    s3_tupot: { name: 'Quiet footsteps', file: 'assets/music/s3_tupot.mp3', bpm: 61 },
    s3_sen: { name: 'Dream of hay', file: 'assets/music/s3_sen.mp3', bpm: 56 },
    s3_swietliki: { name: 'Fireflies', file: 'assets/music/s3_swietliki.mp3', bpm: 60, rarity: 'rare' },
    s4_radio: { name: 'Radio FM', file: 'assets/music/s4_radio.mp3', bpm: 115 },
    s4_arcade: { name: 'Arcade', file: 'assets/music/s4_arcade.mp3', bpm: 112 },
    s4_synth: { name: 'Synth wave', file: 'assets/music/s4_synth.mp3', bpm: 121, rarity: 'rare' },
    s4_kaseta: { name: 'Mixtape', file: 'assets/music/s4_kaseta.mp3', bpm: 117, rarity: 'rare' },
    s4_disco: { name: 'Disco rodent', file: 'assets/music/s4_disco.mp3', bpm: 114, rarity: 'unique' },
    s4_taniec: { name: 'Dance in the cage', file: 'assets/music/s4_taniec.mp3', bpm: 119, rarity: 'unique' }
  };
  for (const id in D.RECORDS) { const r = D.RECORDS[id]; r.series = id.slice(0, 2); r.rarity = r.rarity || 'common'; r.price = r.free ? 0 : D.RECORD_PRICE[r.rarity]; }
  // Every player sounds different: low and high = the band it lets through (Hz), crackle = needle noise, gain = loudness.
  D.PLAYERS = {
    player_turntable: { name: 'Turntable', low: 40, high: 9000, crackle: .5, gain: 1 },
    player_portable: { name: 'Portable player', low: 260, high: 4600, crackle: .35, gain: 1.15 },
    player_gramophone: { name: 'Gramophone', low: 420, high: 3200, crackle: 1, gain: 1.3 },
    player_cassette: { name: 'Cassette deck', low: 90, high: 6500, crackle: 0, wobble: 6, gain: 1.05 },
    player_boombox: { name: 'Boombox', low: 55, high: 12000, crackle: 0, bass: 5, gain: 1 },
    player_jukebox: { name: 'Jukebox', low: 35, high: 15000, crackle: .15, bass: 3, gain: 1 }
  };
})(typeof window !== 'undefined' ? window : globalThis);
