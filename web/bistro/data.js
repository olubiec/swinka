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
  // need = vegetables for one batch of two portions; price is per portion
  D.DISHES = {
    garden_salad: { name: 'Garden salad', at: 'board', need: { romaine_lettuce: 1, carrot: 1 }, time: 6, price: 9, level: 1 },
    carrot_soup: { name: 'Carrot soup', at: 'pot', need: { carrot: 3 }, time: 10, price: 13, level: 2 },
    cucumber_rolls: { name: 'Cucumber rolls', at: 'board', need: { cucumber: 2, carrot: 1 }, time: 9, price: 15, level: 2 },
    carrot_muffin: { name: 'Carrot muffin', at: 'oven', need: { carrot: 4 }, time: 16, price: 19, level: 3 },
    parsley_bread: { name: 'Parsley bread', at: 'oven', need: { parsley: 3 }, time: 19, price: 23, level: 3 },
    tomato_soup: { name: 'Tomato soup', at: 'pot', need: { cherry_tomato: 3, parsley: 1 }, time: 18, price: 28, level: 4 },
    herb_noodles: { name: 'Herb noodles', at: 'pot', need: { parsley: 2, carrot: 2 }, time: 20, price: 31, level: 5 },
    veggie_wrap: { name: 'Kale wrap', at: 'board', need: { kale: 2, cucumber: 2 }, time: 16, price: 35, level: 5 },
    stuffed_pepper: { name: 'Stuffed pepper', at: 'oven', need: { bell_pepper: 2, parsley: 1 }, time: 26, price: 42, level: 6 },
    pepper_chili: { name: 'Pepper chili', at: 'pot', need: { bell_pepper: 2, cherry_tomato: 2 }, time: 28, price: 48, level: 7 },
    zucchini_tart: { name: 'Zucchini tart', at: 'oven', need: { zucchini: 3 }, time: 32, price: 56, level: 8 },
    green_stew: { name: 'Green stew', at: 'pot', need: { zucchini: 2, kale: 2 }, time: 30, price: 60, level: 8 },
    rainbow_bowl: { name: 'Rainbow bowl', at: 'board', need: { carrot: 1, cucumber: 1, bell_pepper: 1, romaine_lettuce: 1 }, time: 24, price: 66, level: 9 },
    blueberry_pie: { name: 'Blueberry pie', at: 'oven', need: { blueberry: 4 }, time: 38, price: 78, level: 10 },
    berry_parfait: { name: 'Berry parfait', at: 'board', need: { blueberry: 3 }, time: 26, price: 74, level: 11 },
    garden_pizza: { name: 'Garden pizza', at: 'oven', need: { cherry_tomato: 3, bell_pepper: 1, parsley: 1 }, time: 40, price: 92, level: 12 },
    party_cake: { name: 'Party cake', at: 'oven', need: { carrot: 4, blueberry: 4 }, time: 55, price: 130, level: 14 }
  };
  D.STOCK_CAP = 12;         // portions of one dish
  D.VEG_CAP = 99;
  D.PLOT_COST = [0, 0, 0, 40, 90, 180, 340, 600, 1000, 1600, 2400, 3500];
  D.TABLE_COST = [0, 0, 80, 260, 700, 1600];
  D.TABLE_LEVEL = [1, 1, 3, 5, 7, 9];
  D.UPGRADE_COST = [120, 380, 950, 2200];          // station level 1->2, 2->3 ...
  D.STATION_SLOTS = [1, 2, 2, 3, 3];
  D.STATION_SPEED = [1, 1, 1.35, 1.35, 1.8];
  D.SPAWN = 7;              // seconds between guests
  D.PATIENCE = 80;
  D.WALK = 2.6; D.EAT = 5; D.LEAVE = 2.4;
  D.XP_BASE = 14; D.XP_POW = 1.75;
  // The order is the order in which the pigs join: each one waits for the one before.
  D.STAFF = {
    kuki: { name: 'Kuki', job: 'Gardener', text: 'Harvests ripe beds and plants again', about: 'Lives here from the first day.', level: 2, cost: [90, 700, 2200], every: [6, 3.8, 2.2] },
    ned: { name: 'Ned', job: 'Cook', text: 'Cooks what guests are asking for', about: 'Kuki\u2019s best friend. Never far away.', level: 4, cost: [260, 1200, 3400], every: [6, 4, 2.4] },
    james: { name: 'James', job: 'Cashier', text: 'Bigger tips, and earns while you are away', about: 'Counts everything twice.', level: 5, cost: [420, 1500, 4000], tip: [0.15, 0.3, 0.5] },
    glen: { name: 'Glen', job: 'Waiter', text: 'Carries dishes to the tables', about: 'Quick feet, quiet voice.', level: 6, cost: [600, 1900, 4800], every: [5, 3.2, 1.8] },
    racuch: { name: 'Racuch', job: 'Host', text: 'More guests, and they wait longer', about: 'Knows every guest by name.', level: 7, cost: [800, 2400, 6000], host: [0.2, 0.4, 0.7] }
  };
  D.OFFLINE_MAX_H = 6;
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
    wallpaper: { name: 'Wallpaper', items: { wallpaper_cream: ['Oat cream', 0, 0], wallpaper_mint: ['Mint stripes', 120, 2], wallpaper_peach: ['Hay gold', 180, 2], wallpaper_sky: ['Little clouds', 260, 3], wallpaper_lilac: ['Plum diamonds', 420, 4], wallpaper_night: ['Starry night', 800, 6] } },
    floor: { name: 'Floor', items: { floor_wood: ['Oak planks', 0, 0], floor_wood_light: ['Birch planks', 140, 2], floor_tiles_checker: ['Bakery checker', 220, 3], floor_stone: ['Old stone', 300, 3], floor_playroom_2: ['Woven straw', 420, 4], floor_pig_james: ['Blue slate', 700, 5] } },
    table: { name: 'Tables', items: { table_wood: ['Plain oak', 0, 0], table_cream: ['Cream cloth', 240, 3], table_mint: ['Mint cloth', 480, 5] } },
    cushion: { name: 'Cushions', items: { cushion_red: ['Brick', 0, 0], cushion_green: ['Moss', 100, 2], cushion_blue: ['Dusk', 160, 2] } },
    lights: { name: 'Lights', items: { none: ['No lights', 0, 0], fairy_lights_on: ['Fairy lights', 200, 4], bunting: ['Bunting', 150, 3], pendant: ['Green pendants', 380, 5] } },
    hearth: { name: 'Main spot', items: { bookshelf: ['Bookshelf', 0, 0], sofa_cosy: ['Cosy sofa', 350, 4], player_jukebox_on: ['Jukebox', 650, 6], fireplace_on: ['Fireplace', 1200, 9] } },
    corner: { name: 'Corner', items: { plant_fern: ['Fern', 0, 0], plant_flowers: ['Tulips', 60, 1], lamp_floor_on: ['Floor lamp', 160, 3], lamp_mushroom_on: ['Mushroom lamp', 260, 4], lamp_star_on: ['Star lamp', 420, 5] } },
    wall: { name: 'Wall picture', items: { picture_carrot: ['Carrot', 0, 0], wall_clock: ['Clock', 70, 1], picture_pig: ['Portrait', 110, 2], picture_sunset: ['Sunset', 170, 3], hanging_planter: ['Planter', 150, 2] } },
    rug: { name: 'Rug', items: { none: ['No rug', 0, 0], rug_stripes: ['Stripes', 0, 1], rug_heart: ['Heart', 190, 3], rug_round_pink: ['Round pink', 230, 3], rug_fringed: ['Fringed', 400, 4] } }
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
    { text: 'Have 3 pigs in the team', stat: 'hired', n: 3, coins: 250, sheet: 'staff' },
    { text: 'Collect 5 decorations', stat: 'decorBought', n: 5, coins: 300, sheet: 'decor' },
    { text: 'Finish 3 crystal pictures', stat: 'pictures', n: 3, coins: 300, sheet: 'coloring' },
    { text: 'Serve 150 guests', stat: 'served', n: 150, coins: 500, place: 'bistro' },
    { text: 'Deliver 5 party orders', stat: 'orders', n: 5, coins: 600, sheet: 'orders' },
    { text: 'Make a room perfect: 5 stars', stat: 'cosy', n: 5, coins: 900, place: 'room', room: 1 },
    { text: 'Serve 400 guests', stat: 'served', n: 400, coins: 1500, place: 'bistro' }
  ];
  D.MINI_FULL_PER_DAY = 6;
  D.PICTURE_COINS = 60;
  D.PICTURE_SIZE = { small: 0.5, pigs: 1, big: 2.5 };
  D.DAY_SECONDS = 420;      // one day in the game
  if (typeof module !== 'undefined') module.exports = D;
  root.DATA = D;
})(typeof window !== 'undefined' ? window : globalThis);
