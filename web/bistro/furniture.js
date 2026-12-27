// The rooms of the pigs: furniture, wallpapers, floors, themes and all numbers of the rooms.
(function (root) {
  'use strict';
  const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
  // Sizes: w = width in art pixels, dp = depth on the floor (the floor is 100 deep), h = height for balls to bounce off.
  // top = things can stand on it at that height. seat = height at which a pig sits. use = what a pig does with it.
  // light = height of the bulb (how it shines is D.LIGHTS in data.js). n = animation frames. Kinds: floor, small, toy, rug, wall.
  const F = D.FURNITURE = {}, add = (cat, kind, list) => { for (const [id, name, price, level, cosy, more] of list) F[id] = Object.assign({ name, cat, kind, price, level, cosy }, more); };
  const NEST = { w: 54, dp: 13, h: 14, use: 'sleep', seat: 9 }, SOFA = { w: 62, dp: 12, h: 30, use: 'sit', seat: 15 }, CHAIR = { w: 40, dp: 12, h: 30, use: 'sit', seat: 15 };
  add('bed', 'floor', [
    ['bed_nest', 'Brick nest', 60, 1, 4, NEST], ['bed_nest_moss', 'Moss nest', 60, 1, 4, NEST], ['bed_nest_dusk', 'Dusk nest', 60, 2, 4, NEST],
    ['bed_wood', 'Patchwork bed', 260, 4, 8, { w: 60, dp: 14, h: 24, use: 'sleep', seat: 18 }],
    ['hammock', 'Hammock', 600, 6, 9, { w: 62, dp: 12, h: 30, use: 'sleep', seat: 21 }],
    ['bed_canopy', 'Canopy bed', 2400, 9, 15, { w: 64, dp: 14, h: 50, use: 'sleep', seat: 17 }],
    ['sig_kuki', 'Meadow bed', 0, 1, 7, { w: 58, dp: 15, h: 14, use: 'sleep', seat: 11, own: 'kuki' }],
    ['sig_glen', 'Knitted basket', 0, 1, 7, { w: 58, dp: 14, h: 24, use: 'sleep', seat: 21, own: 'glen' }]]);
  add('seat', 'floor', [
    ['chair', 'Brick armchair', 140, 2, 5, CHAIR], ['chair_moss', 'Moss armchair', 140, 2, 5, CHAIR], ['chair_dusk', 'Dusk armchair', 140, 3, 5, CHAIR], ['chair_plum', 'Plum armchair', 160, 4, 5, CHAIR],
    ['sofa', 'Brick sofa', 240, 3, 7, SOFA], ['sofa_moss', 'Moss sofa', 240, 3, 7, SOFA], ['sofa_dusk', 'Dusk sofa', 240, 4, 7, SOFA], ['sofa_plum', 'Plum sofa', 280, 5, 7, SOFA],
    ['pouf', 'Hay pouf', 50, 1, 2, { w: 26, dp: 8, h: 14, use: 'sit', seat: 15 }]]);
  add('table', 'floor', [
    ['table_side', 'Side table', 45, 1, 2, { w: 20, dp: 7, h: 20, top: 20 }], ['table_low', 'Low table', 90, 2, 3, { w: 42, dp: 10, h: 20, top: 18 }],
    ['toy_chest', 'Toy chest', 110, 2, 3, { w: 36, dp: 9, h: 24, top: 24, use: 'look' }], ['dresser', 'Dresser', 190, 3, 5, { w: 42, dp: 10, h: 34, top: 33, use: 'look' }],
    ['shelf_tall', 'Tall bookshelf', 450, 4, 8, { w: 42, dp: 9, h: 60, use: 'read' }]]);
  add('care', 'floor', [
    ['bowl', 'Veggie bowl', 20, 1, 2, { w: 22, dp: 6, h: 8, use: 'eat' }], ['hay_rack', 'Hay rack', 120, 1, 5, { w: 40, dp: 8, h: 34, use: 'eat' }],
    ['bath', 'Bubble bath', 800, 5, 9, { w: 54, dp: 12, h: 30, use: 'bath', seat: 15 }], ['mirror', 'Standing mirror', 170, 3, 4, { w: 22, dp: 7, h: 40, use: 'mirror' }],
    ['sig_ned', 'Snack stall', 0, 1, 8, { w: 58, dp: 13, h: 44, use: 'eat', own: 'ned' }]]);
  add('play', 'floor', [
    ['house', 'Wooden house', 300, 3, 8, { w: 56, dp: 15, h: 50, use: 'hide' }], ['tunnel', 'Tunnel', 160, 2, 5, { w: 64, dp: 12, h: 28, use: 'hide' }],
    ['bridge', 'Little bridge', 130, 2, 4, { w: 58, dp: 10, h: 28, use: 'sit', seat: 25 }],
    ['sig_james', 'Star tent', 0, 1, 8, { w: 54, dp: 15, h: 50, use: 'hide', own: 'james' }], ['sig_racuch', 'Hop pad', 0, 1, 8, { w: 58, dp: 14, h: 20, use: 'hop', seat: 18, own: 'racuch' }]]);
  add('play', 'toy', [['ball', 'Ball', 25, 1, 2, { w: 14, r: 7 }], ['ball_yarn', 'Yarn ball', 35, 2, 2, { w: 14, r: 7 }], ['ball_hay', 'Hay ball', 45, 3, 3, { w: 16, r: 8 }]]);
  add('light', 'floor', [
    ['lamp_floor_on', 'Floor lamp', 90, 1, 3, { w: 14, dp: 5, h: 28, light: 24 }], ['lamp_mushroom_on', 'Mushroom lamp', 130, 3, 4, { w: 16, dp: 5, h: 18, light: 14 }],
    ['lamp_star_on', 'Star lamp', 180, 4, 4, { w: 14, dp: 5, h: 28, light: 26 }], ['lamp_arc_on', 'Arc lamp', 240, 5, 5, { w: 28, dp: 6, h: 44, light: 32 }],
    ['fireplace_on', 'Fireplace', 1800, 7, 12, { w: 46, dp: 9, h: 44, n: 4, light: 14, use: 'warm' }], ['brazier_on', 'Brazier', 150, 4, 3, { w: 14, dp: 5, h: 14, n: 4, light: 11 }], ['torch_on', 'Torch', 110, 4, 3, { w: 8, dp: 4, h: 28, n: 4, light: 24 }]]);
  add('light', 'small', [['candle_on', 'Candle', 20, 1, 1, { w: 10, n: 4, light: 10 }], ['lamp_oil_on', 'Oil lamp', 55, 2, 2, { w: 10, n: 4, light: 9 }], ['lamp_salt_on', 'Salt lamp', 80, 3, 2, { w: 12, n: 4, light: 8 }], ['lamp_lava_on', 'Lava lamp', 120, 5, 3, { w: 12, n: 4, light: 16 }]]);
  add('plant', 'floor', [['plant_big', 'Monstera', 110, 2, 4, { w: 30, dp: 7, h: 40 }], ['plant_lemon', 'Lemon tree', 170, 4, 5, { w: 28, dp: 7, h: 40 }]]);
  add('plant', 'small', [['plant_fern', 'Fern', 20, 1, 1, { w: 12 }], ['plant_cactus', 'Cactus', 25, 1, 1, { w: 12 }], ['plant_flowers', 'Tulips', 30, 2, 2, { w: 12 }]]);
  add('small', 'small', [['plush', 'Carrot plush', 40, 1, 2, { w: 16 }], ['books', 'Books', 30, 1, 1, { w: 16 }]]);
  add('music', 'small', [['player_turntable_on', 'Turntable', 60, 1, 3, { w: 26, n: 4, use: 'music' }], ['player_portable_on', 'Portable player', 120, 2, 3, { w: 26, n: 4, use: 'music' }], ['player_gramophone_on', 'Gramophone', 450, 6, 6, { w: 30, n: 4, use: 'music' }],
    ['player_cassette_on', 'Cassette deck', 900, 6, 6, { w: 28, n: 4, use: 'music' }], ['player_boombox_on', 'Boombox', 1800, 7, 7, { w: 30, n: 4, use: 'music', light: 8 }]]);
  add('music', 'floor', [['player_jukebox_on', 'Jukebox', 4000, 8, 12, { w: 28, dp: 8, h: 30, n: 4, use: 'music', light: 18 }]]);
  add('rug', 'rug', [
    ['rug_oval', 'Brick oval', 80, 1, 3, { w: 84, dp: 17 }], ['rug_oval_moss', 'Moss oval', 80, 2, 3, { w: 84, dp: 17 }], ['rug_oval_dusk', 'Dusk oval', 80, 2, 3, { w: 84, dp: 17 }],
    ['rug_flower', 'Flower', 100, 3, 4, { w: 68, dp: 17 }], ['rug_long', 'Stripes', 120, 3, 4, { w: 88, dp: 16 }], ['rug_love', 'Hearts', 180, 5, 5, { w: 94, dp: 18 }]]);
  add('wall', 'wall', [
    ['window', 'Window', 90, 1, 4, { w: 32, hh: 32 }], ['window_round', 'Round window', 150, 3, 5, { w: 34, hh: 38 }], ['shelf_wall', 'Treasure shelf', 110, 2, 4, { w: 46, hh: 26 }],
    ['frame_big', 'Crystal picture', 60, 1, 4, { w: 38, hh: 32 }], ['picture_carrot', 'Carrot print', 25, 1, 1, { w: 16, hh: 16 }], ['picture_pig', 'Portrait', 35, 1, 2, { w: 16, hh: 16 }], ['picture_sunset', 'Sunset', 45, 2, 2, { w: 16, hh: 16 }],
    ['wall_clock', 'Clock', 40, 1, 2, { w: 14, hh: 16 }], ['hanging_planter', 'Hanging plant', 50, 2, 2, { w: 14, hh: 16 }], ['fairy_lights_on', 'Fairy lights', 110, 2, 4, { w: 48, hh: 16, n: 4, light: 8 }], ['lantern_paper_on', 'Paper lantern', 80, 3, 3, { w: 14, hh: 16, light: 8 }],
    ['garland', 'Bunting', 60, 1, 3, { w: 58, hh: 17 }], ['garland_leaf', 'Leaf garland', 90, 3, 3, { w: 58, hh: 17 }], ['water', 'Water bottle', 40, 1, 2, { w: 12, hh: 32, use: 'drink', low: 1 }]]);
  D.FURN_CATS = { bed: 'Beds', seat: 'Seats', table: 'Tables', care: 'Food and bath', play: 'Play', light: 'Lights', music: 'Music', plant: 'Plants', small: 'Little things', wall: 'Wall', rug: 'Rugs', wallpaper: 'Wallpaper', floor: 'Floor', size: 'Room size' };
  // [name, price, cosy]
  D.SKINS = {
    wallpaper: { wall_pig_kuki: ['Meadow', 70, 2], wall_pig_ned: ['Peach', 70, 2], wall_pig_james: ['Night stars', 120, 3], wall_pig_glen: ['Plum dots', 90, 2], wall_pig_racuch: ['Clouds', 90, 2], wallpaper_cream: ['Oat cream', 30, 1], wall_bedroom_1: ['Rose buds', 80, 2], wall_bedroom_3: ['Moss leaves', 80, 2], wall_bedroom_4: ['Brick', 60, 1], wall_playroom_3: ['Pink hearts', 140, 3], wallpaper_mint: ['Mint stripes', 110, 2], wallpaper_peach: ['Hay gold', 110, 2], wallpaper_lilac: ['Plum diamonds', 220, 4], wallpaper_night: ['Starry night', 320, 5] },
    floor: { floor_wood_light: ['Birch planks', 40, 1], floor_wood: ['Oak planks', 60, 2], floor_tiles_checker: ['Bakery checker', 90, 2], floor_pig_james: ['Blue slate', 110, 2], floor_pig_glen: ['Honey planks', 60, 2], floor_playroom_1: ['Fresh straw', 80, 2], floor_playroom_2: ['Woven straw', 120, 3], floor_playroom_4: ['Moss carpet', 160, 3], floor_carpet_red: ['Brick carpet', 160, 3], floor_fleece: ['Soft fleece', 240, 4], floor_grass: ['Grass', 200, 3], floor_stone: ['Old stone', 90, 2] }
  };
  // First look of each room. On the wall d is the height above the floor line.
  D.THEMES = {
    kuki: { wallpaper: 'wall_pig_kuki', floor: 'floor_wood_light', items: [['rug_oval_moss', 126, 70], ['sig_kuki', 172, 34], ['bowl', 82, 40], ['ball', 60, 78], ['window', 100, 50], ['picture_carrot', 142, 58]] },
    ned: { wallpaper: 'wall_pig_ned', floor: 'floor_tiles_checker', items: [['sig_ned', 172, 26], ['bed_nest', 78, 48], ['table_side', 210, 60], ['plant_fern', 210, 59], ['window', 104, 48], ['garland', 172, 70]] },
    james: { wallpaper: 'wall_pig_james', floor: 'floor_pig_james', items: [['rug_oval_dusk', 128, 72], ['sig_james', 178, 34], ['table_side', 86, 26], ['books', 86, 25], ['window_round', 104, 46], ['wall_clock', 146, 62], ['lamp_star_on', 218, 40]] },
    glen: { wallpaper: 'wall_pig_glen', floor: 'floor_pig_glen', items: [['rug_oval', 124, 72], ['sig_glen', 174, 36], ['lamp_floor_on', 216, 24], ['ball_yarn', 70, 76], ['window', 100, 48], ['shelf_wall', 158, 54]] },
    racuch: { wallpaper: 'wall_pig_racuch', floor: 'floor_playroom_1', items: [['sig_racuch', 150, 62], ['bed_nest_dusk', 190, 24], ['plant_big', 78, 18], ['ball', 60, 80], ['window', 112, 50], ['picture_sunset', 152, 58]] }
  };
  // Throwing a pig. max = fastest throw, wall = speed kept after a wall, bounce = after the floor, hop = slowest landing that bounces,
  // hard = landing speed that makes the pig dizzy, slide = how fast it stops on the floor. The screen values are for pigs walking across the game (CSS pixels).
  D.TOSS = { maxX: 520, maxD: 70, maxZ: 400, wall: .3, bounce: .28, hop: 190, hard: 330, slide: 6, screen: { gravity: 1670, max: 2600, hard: 1330, bounce: .25, hop: 700, stay: [5, 10] } };
  D.ROOM = { width: [240, 330, 420], grow: [600, 6000], max: 45, cosy: [12, 34, 52, 75, 100], work: 0.06, wishEvery: 75, friendGift: ['plush', 'pouf', 'lamp_star_on', 'plant_lemon', 'sofa_plum'] };
  if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
