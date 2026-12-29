// All tunable numbers and names of Cuy's Veggie Bistro.
(function (root) {
  'use strict';
  const D = {};
  D.CROPS = {
    carrot: { name: 'Carrot', time: 8, level: 1 },
    romaine_lettuce: { name: 'Lettuce', time: 11, level: 1 },
    cucumber: { name: 'Cucumber', time: 15, level: 2 },
    parsley: { name: 'Parsley', time: 18, level: 3 },
    cherry_tomato: { name: 'Tomato', time: 22, level: 4 },
    kale: { name: 'Kale', time: 26, level: 5 },
    bell_pepper: { name: 'Pepper', time: 32, level: 6 },
    zucchini: { name: 'Zucchini', time: 38, level: 8 },
    blueberry: { name: 'Blueberry', time: 48, level: 10 }
  };
  D.CROP_YIELD = 3;
  D.STATIONS = {
    board: { name: 'Prep board', verb: 'Chop' },
    pot: { name: 'Soup stove', verb: 'Simmer', level: 2 },
    oven: { name: 'Brick oven', verb: 'Bake', level: 3 }
  };
  D.PORTIONS = 2;
  // Tapping a busy station takes `step` seconds off a batch, but never more than `max` of its cooking time.
  D.STIR = { step: .6, max: .3 };
  // Cooking by hand: three steps, each a small game worth 0, 1 or 2 points. A batch that was not prepared is a plain batch, never a worse one.
  // The higher the dish's level, the harder every game; each recipe star makes it a bit easier.
  D.PREP = {
    steps: { board: [['Wash', 'heat'], ['Chop', 'beat'], ['Plate', 'order']], pot: [['Chop', 'beat'], ['Season', 'order'], ['Simmer', 'heat']], oven: [['Knead', 'beat'], ['Shape', 'order'], ['Bake', 'stop']] },
    fine: 3, best: 5, faster: .75, extra: 1, // points needed for a good and for a perfect batch, and what they give
    // stop: stop the marker on the green (1) or the gold (2). Widths are parts of the bar, speed is bars per second.
    good: .28, perfect: .09, star: .012, speed: .85, step: .1, level: .03,
    // beat: the marker crosses the bar once, tap on every note. window is half a note; more notes and more speed with level.
    beat: { notes: 4, every: 5, speed: .42, level: .014, window: .05, star: .005, gap: .13 },
    // heat: hold to turn the flame up, let go to cool; keep the marker in a drifting zone. The score is the share of time inside.
    heat: { zone: .3, level: .005, star: .012, min: .2, wave: .9, waveLevel: .03, swing: .25, lift: 2.4, len: 5, grace: .8, gold: .6, ok: .35 },
    // order: remember which vegetables go in, then tap them back.
    order: { n: 3, every: 5, show: 1, each: .35, star: .15 },
    // a failed step (0 points) goes wrong in its own way: [name, look]. Where there are two, the first is too little, the second too much.
    flaws: { Wash: [['Gritty', 'raw'], ['Bruised', 'mess']], Chop: [['Chunky', 'mess'], ['Mushy', 'mess']], Plate: [['Messy plate', 'mess']], Season: [['Odd taste', 'mess']], Simmer: [['Lukewarm', 'raw'], ['Scorched', 'burnt']], Knead: [['Lumpy', 'mess'], ['Tough', 'mess']], Shape: [['Lopsided', 'mess']], Bake: [['Underbaked', 'raw'], ['Burnt', 'burnt']] },
    praise: { board: 'Crisp and colourful', pot: 'Rich and steaming', oven: 'A golden crust' },
    botchAt: 2, botch: 1 // this many failed steps spoil the batch: it gives this many portions fewer
  };
  // need = vegetables for one batch of two portions; price is per portion
  D.DISHES = {
    garden_salad: { name: 'Garden salad', at: 'board', need: { romaine_lettuce: 1, carrot: 1 }, time: 6, price: 7, level: 1 },
    carrot_soup: { name: 'Carrot soup', at: 'pot', need: { carrot: 3 }, time: 10, price: 9, level: 2 },
    cucumber_rolls: { name: 'Cucumber rolls', at: 'board', need: { cucumber: 2, carrot: 1 }, time: 9, price: 10, level: 2 },
    carrot_muffin: { name: 'Carrot muffin', at: 'oven', need: { carrot: 4 }, time: 16, price: 12, level: 3 },
    parsley_bread: { name: 'Parsley bread', at: 'oven', need: { parsley: 3 }, time: 19, price: 14, level: 3 },
    tomato_soup: { name: 'Tomato soup', at: 'pot', need: { cherry_tomato: 3, parsley: 1 }, time: 18, price: 16, level: 4 },
    herb_noodles: { name: 'Herb noodles', at: 'pot', need: { parsley: 2, carrot: 2 }, time: 20, price: 18, level: 5 },
    veggie_wrap: { name: 'Kale wrap', at: 'board', need: { kale: 2, cucumber: 2 }, time: 16, price: 19, level: 5 },
    stuffed_pepper: { name: 'Stuffed pepper', at: 'oven', need: { bell_pepper: 2, parsley: 1 }, time: 26, price: 22, level: 6 },
    pepper_chili: { name: 'Pepper chili', at: 'pot', need: { bell_pepper: 2, cherry_tomato: 2 }, time: 28, price: 24, level: 7 },
    zucchini_tart: { name: 'Zucchini tart', at: 'oven', need: { zucchini: 3 }, time: 32, price: 27, level: 8 },
    green_stew: { name: 'Green stew', at: 'pot', need: { zucchini: 2, kale: 2 }, time: 30, price: 28, level: 8 },
    rainbow_bowl: { name: 'Rainbow bowl', at: 'board', need: { carrot: 1, cucumber: 1, bell_pepper: 1, romaine_lettuce: 1 }, time: 24, price: 31, level: 9 },
    blueberry_pie: { name: 'Blueberry pie', at: 'oven', need: { blueberry: 4 }, time: 38, price: 35, level: 10 },
    berry_parfait: { name: 'Berry parfait', at: 'board', need: { blueberry: 3 }, time: 26, price: 33, level: 11 },
    garden_pizza: { name: 'Garden pizza', at: 'oven', need: { cherry_tomato: 3, bell_pepper: 1, parsley: 1 }, time: 40, price: 39, level: 12 },
    party_cake: { name: 'Party cake', at: 'oven', need: { carrot: 4, blueberry: 4 }, time: 55, price: 50, level: 14 }
  };
  D.STOCK_CAP = 12;         // portions of one dish
  D.VEG_CAP = 99;
  D.PLOT_COST = [0, 0, 0, 40, 90, 250, 700, 1800, 3500, 6500, 11000, 18000];
  D.TABLE_COST = [0, 0, 80, 600, 3000, 10000];
  D.TABLE_LEVEL = [1, 1, 3, 5, 7, 9];
  D.UPGRADE_COST = [120, 1500, 6500, 22000];         // station level 1->2, 2->3 ...
  D.STATION_SLOTS = [1, 2, 2, 3, 3];
  D.STATION_SPEED = [1, 1, 1.35, 1.35, 1.8];
  D.SPAWN = 7;              // seconds between guests
  D.PATIENCE = 80;
  D.WALK = 2.6; D.EAT = 5; D.LEAVE = 2.4;
  D.XP_BASE = 14; D.XP_POW = 2;
  // The order is the order in which the pigs join: each one waits for the one before.
  D.STAFF = {
    kuki: { name: 'Kuki', job: 'Gardener', text: 'Harvests ripe beds and plants again', steps: ['Harvests ripe beds and plants again (every 6 s)', 'Learns stock control: balances crops & caps at 99 (every 3.8 s)', 'Master gardener: prioritizes guest & party orders (every 2.2 s)'], about: 'Lives here from the first day.', level: 2, cost: [90, 2500, 14000], every: [6, 3.8, 2.2] },
    ned: { name: 'Ned', job: 'Cook', text: 'Cooks what guests are asking for', steps: ['Cooks what guests are asking for (every 6 s)', 'Cooks faster and keeps the counter stocked (every 4 s)', 'Master chef: lightning-fast kitchen (every 2.4 s)'], about: 'Kuki\u2019s best friend. Never far away.', level: 4, cost: [260, 5000, 24000], every: [6, 4, 2.4] },
    james: { name: 'James', job: 'Cashier', text: 'Bigger tips, and earns while you are away', steps: ['+8% tips, and earns while you are away', '+15% tips and better offline earnings', 'Master cashier: +25% tips and top offline pay'], about: 'Counts everything twice.', level: 5, cost: [2000, 10000, 32000], tip: [0.08, 0.15, 0.25] },
    glen: { name: 'Glen', job: 'Waiter', text: 'Carries dishes to the tables', steps: ['Carries dishes to waiting tables (every 5 s)', 'Quicker feet between tables (every 3.2 s)', 'Master waiter: serves almost at once (every 1.8 s)'], about: 'Quick feet, quiet voice.', level: 6, cost: [3000, 12000, 40000], every: [5, 3.2, 1.8] },
    racuch: { name: 'Racuch', job: 'Host', text: 'More guests, and they wait longer', steps: ['+20% more guests, and they wait longer', '+40% more guests and patience', 'Master host: +70% more guests and patience'], about: 'Knows every guest by name.', level: 7, cost: [4000, 15000, 48000], host: [0.2, 0.4, 0.7] }
  };
  // The duty board: any hired pig can take any duty. `home` is the pig born for it: its timing and bonuses are in D.STAFF.
  // `active` duties are done in turns, the other two are bonuses that work all the time. `place` is where the pig stands.
  D.DUTIES = {
    garden: { name: 'Garden', icon: 'i_place_garden', home: 'kuki', active: true, place: 'garden', what: 'Harvests and replants' },
    kitchen: { name: 'Kitchen', icon: 'i_place_kitchen', home: 'ned', active: true, place: 'kitchen', what: 'Cooks and clears the stoves' },
    serve: { name: 'Tables', icon: 'i_place_bistro', home: 'glen', active: true, place: 'bistro', what: 'Carries dishes to guests' },
    till: { name: 'Till', icon: 'i_clover', home: 'james', place: 'bistro', what: 'Bigger tips' },
    door: { name: 'Door', icon: 'i_heart', home: 'racuch', place: 'bistro', what: 'More guests who wait longer' }
  };
  // away: a pig out of its own trade takes turns this many times longer. awayBonus: part of the till or door bonus it brings.
  // second: a further pig at the till or the door adds this part of its own bonus.
  // Training: every pig level above 1 gives one point. speed = +speed faster turns per pip; strength = one more
  // job per turn per pip; skill (till and door) = +skill of the bonus per pip.
  D.ROTA = { away: 1.25, awayBonus: .6, second: .5, speed: .15, speedMax: 3, strengthMax: 2, strengthCost: 2, skill: .05, skillMax: 3 };
  // Who comes when: real days since the first start of the game. The clock also runs while the game is closed, a pig waits
  // at the door until somebody opens, and nobody jumps the queue. Kuki and Ned are here from the start (Ned cooks from level 4).
  D.ARRIVALS = { kuki: 0, ned: 0, james: 90, glen: 105, racuch: 130 };
  // While the game is closed: one hour brings (base + perPig * pigs) average dishes, James adds to it. At most maxH hours.
  D.OFFLINE = { maxH: 6, minSec: 120, base: 2, perPig: 1.2, alone: .5, james: .25 };
  // Nobody touched the game for `after` seconds: guests come this many times less often (the Windows app can stay open all day).
  D.QUIET = { after: 600, slower: 25 };
  // You brought the dish while more than `part` of the patience was left: bigger tip. Helpers do not get it.
  D.QUICK = { part: .6, tip: .15 };
  // Tips on top of the menu price: one per cent for every `charm` points of charm, `heart` per friendship heart, `fav` for the
  // favourite dish. Every `crowd` points of charm bring as many guests again as come to an empty room.
  D.TIP = { charm: 250, heart: .02, fav: .25, crowd: 160 };
  // Every level after `from` adds charm: the town talks about the bistro.
  D.FAME = { from: 14, charm: 1 };
  // Rush hour: the player starts it. Grade g brings guests[0] + guests[1] * g guests, one every `every` seconds, with less patience
  // each grade: [first grade, change per grade, limit]. They order anything on the menu, not only what is ready.
  // pace: every grade walks and eats this much faster.
  // need = part of the guests served for 1, 2, 3 stars; pay = bonus in average menu prices per guest. `pass` stars open the next grade.
  D.RUSH = { level: 4, grades: 20, guests: [5, 3], every: [3.6, -.18, .8], patience: [38, -1.6, 9], pace: .08, need: [.6, .8, 1], pay: [.2, .4, .8], pass: 2, rest: 480, again: 60 };
  // Party orders: pays `pay` times the menu price; seconds until the next one after a delivery, and after sending one away.
  D.ORDER = { level: 3, pay: 2, next: 300, swap: 60 };
  // Recipe stars: batches cooked before a star can be earned, its price in menu prices of the dish, and what a star adds to the dish.
  D.RECIPE = { cooked: [5, 15, 40, 90, 180], cost: [15, 50, 150, 500, 1800], more: .08 };
  // A feast for the whole town adds charm for good. The next one costs `grow` of the first price more, so coins never run out of use.
  D.FEAST = { level: 12, cost: 9000, grow: .25, charm: 1 };
  D.GUESTS = {
    olive: { name: 'Olive', fav: 'garden_salad', note: 'Comes for lunch, stays for the window seat.' },
    domino: { name: 'Domino', fav: 'carrot_soup', note: 'Counts the floor tiles while waiting.' },
    butter: { name: 'Butter', fav: 'carrot_muffin', note: 'Smells the oven from three streets away.' },
    pip: { name: 'Pip', fav: 'cucumber_rolls', note: 'The smallest guest with the loudest wheek.', small: true },
    maple: { name: 'Maple', fav: 'tomato_soup', note: 'Has the best hair in town and knows it.', level: 3 },
    biscuit: { name: 'Biscuit', fav: 'parsley_bread', note: 'Always asks for the crunchy end.', level: 4 },
    poppy: { name: 'Poppy', fav: 'zucchini_tart', note: 'Paints. Leaves little sketches on napkins.', level: 6 },
    bean: { name: 'Bean', fav: 'party_cake', note: 'Claims that every day is a birthday.', small: true, level: 8 }
  };
  D.FRIEND_STEPS = [3, 8, 16, 28, 45];             // visits served for heart 1..5
  D.FRIEND_GIFT = [40, 90, 200, 420, 900];
  D.DECOR = {
    wallpaper: { name: 'Wallpaper', items: { wallpaper_cream: ['Oat cream', 0, 0], wallpaper_mint: ['Mint stripes', 120, 2], wallpaper_peach: ['Hay gold', 180, 2], wallpaper_sky: ['Little clouds', 260, 3], wallpaper_lilac: ['Plum diamonds', 700, 4], wallpaper_night: ['Starry night', 2400, 6] } },
    floor: { name: 'Floor', items: { floor_wood: ['Oak planks', 0, 0], floor_wood_light: ['Birch planks', 140, 2], floor_tiles_checker: ['Bakery checker', 220, 3], floor_stone: ['Old stone', 300, 3], floor_playroom_2: ['Woven straw', 700, 4], floor_pig_james: ['Blue slate', 1800, 5] } },
    table: { name: 'Tables', items: { table_wood: ['Plain oak', 0, 0], table_cream: ['Cream cloth', 240, 3], table_mint: ['Mint cloth', 900, 5] } },
    cushion: { name: 'Cushions', items: { cushion_red: ['Brick', 0, 0], cushion_green: ['Moss', 100, 2], cushion_blue: ['Dusk', 160, 2] } },
    candle: { name: 'Table lights', items: { candle_on: ['Candles', 0, 0], lamp_salt_on: ['Salt lamps', 180, 2], lamp_oil_on: ['Oil lamps', 260, 3], lamp_lava_on: ['Lava lamps', 750, 4] } },
    lights: { name: 'Lights', items: { none: ['No lights', 0, 0], fairy_lights_on: ['Fairy lights', 200, 4], bunting: ['Bunting', 150, 3], pendant: ['Green pendants', 600, 5] } },
    hearth: { name: 'Main spot', items: { bookshelf: ['Bookshelf', 0, 0], sofa_cosy: ['Cosy sofa', 500, 4], player_jukebox_on: ['Jukebox', 1600, 6], fireplace_on: ['Fireplace', 5000, 9] } },
    corner: { name: 'Corner', items: { plant_fern: ['Fern', 0, 0], plant_flowers: ['Tulips', 60, 1], lamp_floor_on: ['Floor lamp', 160, 3], lamp_mushroom_on: ['Mushroom lamp', 260, 4], lamp_star_on: ['Star lamp', 700, 5], lamp_arc_on: ['Arc lamp', 1200, 6] } },
    wall: { name: 'Wall picture', items: { picture_carrot: ['Carrot', 0, 0], wall_clock: ['Clock', 70, 1], picture_pig: ['Portrait', 110, 2], picture_sunset: ['Sunset', 170, 3], hanging_planter: ['Planter', 150, 2] } },
    rug: { name: 'Rug', items: { none: ['No rug', 0, 0], rug_stripes: ['Stripes', 0, 1], rug_heart: ['Heart', 190, 3], rug_round_pink: ['Round pink', 230, 3], rug_fringed: ['Fringed', 650, 4] } },
    path: { name: 'Garden lamps', items: { lantern_garden_on: ['Lanterns', 0, 0], torch_on: ['Torches', 220, 3], lamp_post_on: ['Street lamps', 600, 4] } },
    yard: { name: 'Garden corner', items: { flowerbed_tulip: ['Tulip bed', 0, 0], bird_bath: ['Bird bath', 130, 2], brazier_on: ['Brazier', 260, 3], campfire_base: ['Campfire', 1500, 6] } }
  };
  D.LAMP_SPOTS = ['hearth', 'corner', 'lights', 'lights_0', 'lights_1', 'lights_2', 'candle', 'candle_0', 'candle_1', 'candle_2', 'candle_3', 'candle_4', 'candle_5', 'path', 'path_0', 'path_1', 'path_2', 'path_3', 'yard', 'main_bistro', 'main_kitchen', 'main_room'];
  D.LIGHT_MODES = { auto: 'Day cycle', morning: 'Morning', day: 'Day', evening: 'Evening', night: 'Night' };
  D.LIGHT_TONES = {
    warm: ['Warm gold', '255,206,140', '#ffd28c'],
    candle: ['Amber glow', '255,168,86', '#ffa856'],
    cool: ['Soft daylight', '218,236,255', '#daecff'],
    rose: ['Cosy rose', '255,176,188', '#ffb0bc'],
    lilac: ['Dreamy lilac', '210,180,255', '#d2b4ff'],
    mint: ['Forest mint', '176,238,196', '#b0eec4']
  };
  // How each lamp shines: c colour, r reach in pixels, k strength, f flicker (or pulse: a slow swell this fast),
  // to = colour it drifts to, cone = shade (light goes up and down) or fire (light goes into the room), warm = warms the whole place.
  D.LIGHTS = {
    lamp_floor: { c: '255,184,97', r: 80, k: 1, f: .015, cone: 'shade' }, lamp_mushroom: { c: '255,140,56', r: 64, k: 1.05, f: .02 }, lamp_star: { c: '255,214,120', r: 66, k: .95, f: .02 },
    lamp_arc: { c: '255,179,90', r: 96, k: 1, f: .015, cone: 'shade' }, lamp_salt: { c: '255,148,115', r: 48, k: .8, f: .1, pulse: 1.3 }, lamp_lava: { c: '142,59,110', to: '232,98,44', r: 50, k: .95, f: .06, pulse: .9 },
    lamp_oil: { c: '255,190,96', r: 52, k: .9, f: .06 }, lantern_paper: { c: '255,219,153', r: 72, k: .8, f: .01 }, candle: { c: '255,204,107', r: 40, k: .9, f: .12 },
    fireplace: { c: '255,122,51', r: 112, k: 1.15, f: .12, cone: 'fire', warm: .8 }, fairy_lights: { c: '255,200,120', r: 28, k: .3, f: .15 }, pendant: { c: '255,214,150', r: 66, k: .85, f: .01, cone: 'shade' },
    torch: { c: '255,150,64', r: 66, k: 1, f: .14 }, brazier: { c: '255,128,54', r: 74, k: 1.05, f: .14 }, campfire: { c: '255,132,56', r: 104, k: 1.2, f: .14 }, lantern_garden: { c: '255,196,104', r: 54, k: .95, f: .05 },
    lamp_post: { c: '255,224,160', r: 78, k: 1, f: .01 }, barn: { c: '255,190,110', r: 36, k: .7, f: .02 }, moon: { c: '150,170,220', r: 150, k: .32, f: 0 },
    player_jukebox: { c: '255,128,77', to: '232,120,170', r: 58, k: .9, f: .08, pulse: 4 }, player_boombox: { c: '230,230,128', r: 30, k: .6, f: .2 },
    oven: { c: '255,140,60', r: 70, k: 1.05, f: .1, cone: 'fire' }, stove: { c: '255,140,60', r: 38, k: .8, f: .1 }, ceiling: { c: '255,206,140', r: 118, k: .62, f: 0 }, room: { c: '214,190,220', r: 130, k: .3, f: 0 }
  };
  D.GOALS = [
    { text: 'Plant 2 beds in the garden', stat: 'planted', n: 2, coins: 10, place: 'garden' },
    { text: 'Harvest ripe vegetables', stat: 'harvested', n: 2, coins: 10, place: 'garden' },
    { text: 'Prepare a Garden salad', stat: 'cooked', n: 1, coins: 15, place: 'kitchen' },
    { text: 'Serve 2 guests', stat: 'served', n: 2, coins: 20, place: 'bistro' },
    { text: 'Pet Kuki in the room', stat: 'petted', n: 1, coins: 20, place: 'room', room: 1 },
    { text: 'Simmer a Carrot soup', stat: 'dish_carrot_soup', n: 1, coins: 25, place: 'kitchen' },
    { text: 'Buy something for the room', stat: 'furnBought', n: 1, coins: 40, place: 'room', room: 1 },
    { text: 'Buy a new garden bed', stat: 'plotsBought', n: 1, coins: 30, place: 'garden' },
    { text: 'Bake something in the oven', stat: 'at_oven', n: 1, coins: 40, place: 'kitchen' },
    { text: 'Teach Kuki to garden', stat: 'hired', n: 1, coins: 60, sheet: 'staff' },
    { text: 'Serve 20 guests', stat: 'served', n: 20, coins: 80, place: 'bistro' },
    { text: 'Make 3 wishes come true', stat: 'wishes', n: 3, coins: 80, place: 'room', room: 1 },
    { text: 'Buy a decoration', stat: 'decorBought', n: 1, coins: 60, sheet: 'decor' },
    { text: 'Finish a crystal picture', stat: 'pictures', n: 1, coins: 100, sheet: 'coloring' },
    { text: 'Add a third table', stat: 'tablesBought', n: 1, coins: 120, place: 'bistro' },
    { text: 'Upgrade a kitchen station', stat: 'upgrades', n: 1, coins: 120, place: 'kitchen' },
    { text: 'Deliver a party order', stat: 'orders', n: 1, coins: 150, sheet: 'orders' },
    { text: 'Make a room cosy: 3 stars', stat: 'cosy', n: 3, coins: 200, place: 'room', room: 1 },
    { text: 'Serve 60 guests', stat: 'served', n: 60, coins: 200, place: 'bistro' },
    { text: 'Have 2 pigs in the team', stat: 'hired', n: 2, coins: 250, sheet: 'staff' },
    { text: 'Collect 5 decorations', stat: 'decorBought', n: 5, coins: 300, sheet: 'decor' },
    { text: 'Finish 3 crystal pictures', stat: 'pictures', n: 3, coins: 300, sheet: 'coloring' },
    { text: 'Serve 150 guests', stat: 'served', n: 150, coins: 500, place: 'bistro' },
    { text: 'Deliver 5 party orders', stat: 'orders', n: 5, coins: 600, sheet: 'orders' },
    { text: 'Make a room perfect: 5 stars', stat: 'cosy', n: 5, coins: 900, place: 'room', room: 1 },
    { text: 'Serve 400 guests', stat: 'served', n: 400, coins: 1500, place: 'bistro' },
    { text: 'Give a recipe its first star', stat: 'recipes', n: 1, coins: 200, sheet: 'recipes' },
    { text: 'Earn 10 recipe stars', stat: 'recipes', n: 10, coins: 1000, sheet: 'recipes' },
    { text: 'Deliver 25 party orders', stat: 'orders', n: 25, coins: 2000, sheet: 'orders' },
    { text: 'Serve 1000 guests', stat: 'served', n: 1000, coins: 2500, place: 'bistro' },
    { text: 'Finish 8 crystal pictures', stat: 'pictures', n: 8, coins: 2500, sheet: 'coloring' },
    { text: 'Earn 30 recipe stars', stat: 'recipes', n: 30, coins: 5000, sheet: 'recipes' },
    { text: 'Make 60 wishes come true', stat: 'wishes', n: 60, coins: 4000, place: 'room', room: 1 },
    { text: 'Serve 4000 guests', stat: 'served', n: 4000, coins: 8000, place: 'bistro' },
    { text: 'Earn 60 recipe stars', stat: 'recipes', n: 60, coins: 15000, sheet: 'recipes' },
    { text: 'Master every recipe', stat: 'recipes', n: 85, coins: 50000, sheet: 'recipes' }
  ];
  D.MINI_FULL_PER_DAY = 6;
  D.PICTURE_COINS = 60;
  D.PICTURE_SIZE = { small: 0.5, pigs: 1, big: 2.5 };
  D.DAY_SECONDS = 420;      // one day in the game
  // Shown once after an update. `v` is the app version. No spoilers: name nothing a player has not met yet.
  D.NEWS = { v: '3.1.0', items: [
    ['i_place_garden', 'Jobs for your pigs', 'Choose who does what and train them. Find it in Shop, Pigs.'],
    ['dish_carrot_soup', 'Cooking by hand', 'New little games at the stations. Every dish can turn out in more ways than one, so watch your step.'],
    ['i_clover', 'Fairer coins', 'Coins come more slowly now, so every purchase counts.'],
    ['i_upgrade_arrow', 'Updates', 'The update check now works by itself when the game starts.']
  ] };
  if (typeof module !== 'undefined') module.exports = D;
  root.DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
