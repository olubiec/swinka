// The record collection and the players. A tune is composed in music.js from the series and the record's name,
// so a record has no sound file (only the first one plays assets/music.mp3).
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
    s1_poranek: { name: 'Morning in the hay', file: 'assets/music.mp3', bpm: 96, free: true }, s1_marchewka: { name: 'Carrot beat' }, s1_deszcz: { name: 'Rain on the roof' }, s1_kubek: { name: 'Steaming mug' }, s1_cichy: { name: 'Quiet corner' }, s1_nocna: { name: 'Night path', rarity: 'rare' },
    s2_rosa: { name: 'Dew' }, s2_pietruszka: { name: 'Parsley funk' }, s2_wiatr: { name: 'Wind in the grass' }, s2_dynia: { name: 'Pumpkin' }, s2_jablka: { name: 'Winter apples' }, s2_pszczoly: { name: 'Bees', rarity: 'rare' },
    s3_ksiezyc: { name: 'Moon' }, s3_sowa: { name: 'Owl' }, s3_kolysanka: { name: 'Lullaby' }, s3_tupot: { name: 'Quiet footsteps' }, s3_sen: { name: 'Dream of hay' }, s3_swietliki: { name: 'Fireflies', rarity: 'rare' },
    s4_radio: { name: 'Radio FM' }, s4_arcade: { name: 'Arcade' }, s4_synth: { name: 'Synth wave', rarity: 'rare' }, s4_kaseta: { name: 'Mixtape', rarity: 'rare' }, s4_disco: { name: 'Disco rodent', rarity: 'unique' }, s4_taniec: { name: 'Dance in the cage', rarity: 'unique' }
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
