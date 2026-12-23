// English texts. The structure must match hu.js (checked by test/i18n.test.mjs).
const num = n => (Math.round(n * 10) / 10).toLocaleString('en-US');
const ft = n => `${Math.round(n).toLocaleString('en-US')}\u00a0Ft`;
const low = s => s.toLowerCase(), s = (n, one, more = one + 's') => (n === 1 ? one : more);

// of: the name as it reads after "sacks of"
const goods = {
  buza: { name: 'Wheat', note: 'Survives winter and needs little water.' },
  kukorica: { name: 'Corn', note: 'Also the best animal feed.' },
  napraforgo: { name: 'Sunflowers', of: 'sunflower seeds', note: 'Yields more next to an apiary.' },
  krumpli: { name: 'Potatoes', note: 'Ripens quickly.' },
  tok: { name: 'Pumpkins', note: 'Sells best in autumn.' },
  paprika: { name: 'Paprika', note: 'Pays well but needs irrigation.' },
  levendula: { name: 'Lavender', note: 'Perennial: grows back after harvest.' },
  tojas: { name: 'Eggs' }, tej: { name: 'Milk' }, gyapju: { name: 'Wool' }, mez: { name: 'Honey' },
};
const amount = (q, k) => k === 'tojas' ? num(q) : k === 'tej' ? `${num(q)} L` : k === 'gyapju' || k === 'mez' ? `${num(q)} kg` : `${num(q)} ${s(q, 'sack')}`;
const qty = (q, k) => k === 'tojas' ? `${num(q)} ${s(q, 'egg')}` : `${amount(q, k)} of ${goods[k].of || low(goods[k].name)}`;

export default {
  code: 'en', label: 'English', num, ft, amount, qty, goods,
  per: (p, k) => `${ft(p)}${k === 'tojas' ? ' each' : k === 'tej' ? '/L' : k === 'gyapju' || k === 'mez' ? '/kg' : '/sack'}`,
  seasons: ['Spring', 'Summer', 'Autumn', 'Winter'],
  weather: { napos: 'Sunny', felhos: 'Cloudy', eso: 'Rain', vihar: 'Storm', hoseg: 'Heat wave', ho: 'Snow' },
  buildings: {
    tyuk: { name: 'Chicken yard', info: '14 eggs a day for 1 sack of feed.' },
    juh: { name: 'Sheepfold', info: 'Curly-horned Racka sheep. 2.4 kg of wool a day.' },
    tehen: { name: 'Cowshed', info: '17 liters of milk a day for 3 sacks of feed.' },
    mehes: { name: 'Apiary', info: 'Honey in spring and summer. Flowering fields nearby yield 20% more.' },
    silo: { name: 'Granary', info: 'Room for 250 more sacks.' },
    szelkut: { name: 'Wind pump', info: 'Halves the daily cost of irrigation. One is enough.' },
    fa: { name: 'Tree', info: 'Gives shade and looks lovely.' },
    golya: { name: 'Stork nest', info: 'Home to a stork from spring to autumn.' },
    bala: { name: 'Straw bales', info: 'Three round bales in a stack.' },
    viragos: { name: 'Flower bed', info: 'Hollyhocks and tulips for the yard.' },
  },
  fixed: {
    haz: { name: 'Farmhouse', info: 'This is your home. In winter, the chimney shows that the stove is lit.' },
    gepszin: { name: 'Machine shed', info: 'The machines set out from here and come back here.' },
    gemes: { name: 'Sweep well', info: 'An old well, but the dog still drinks from it.' },
    malom: { name: 'Windmill', info: 'It stands on top of the hill. On a walk, cross the footbridge to reach it.' },
  },
  machines: {
    traktor: { name: 'Tractor', info: 'Plows and sows. More tractors can work on more fields at once.' },
    kombajn: { name: 'Combine', info: 'Harvests ripe crops.' },
  },
  customers: ['Furlong Bakery', 'Crooked Lane Inn', 'Three Poplars Mill', 'Crumb & Co.', 'Hillside School Kitchen', 'Chirpy Market', 'Plump Duck Tavern', 'Poppy Craft Shop'],
  goals: {
    vetes: { text: 'Sow an empty field', hint: 'Click the plowed soil and pick a crop.' },
    aratas: { text: 'Bring in your first harvest', hint: 'A sickle appears above ripe fields.' },
    eladas: { text: 'Sell goods worth 30,000 Ft', hint: 'The Market button shows what everything is worth.' },
    ujtabla: { text: 'Plow a new field', hint: 'Plow tool: drag a rectangle on the grass.' },
    rendel: { text: 'Complete an order', hint: 'Customers pay more than the market does.' },
    seta: { text: 'Pet an animal', hint: 'Click the dog, or use the Walk camera to visit the chickens.' },
    ontozes: { text: 'Install irrigation on a field', hint: 'You will find it in the field window.' },
    allat: { text: 'Keep at least two kinds of animals', hint: 'Build a sheepfold or a cowshed.' },
    fajta: { text: 'Harvest five different crops', hint: 'Each one needs its own season and amount of water.' },
    vagyon: { text: 'Save up 500,000 Ft with no debt', hint: 'You can pay back your loan under the Bank button.' },
  },
  ledger: { 'Öntözés': 'Irrigation', 'Fenntartás': 'Upkeep', 'Gépek': 'Machines', 'Kamat': 'Interest', 'Takarmány': 'Feed', 'Eladás': 'Sales', 'Megrendelés': 'Orders', 'Beruházás': 'Investments', 'Vetés': 'Sowing', 'Visszabontás': 'Demolition', 'Jutalom': 'Rewards', 'Üzemanyag': 'Fuel', 'Javítás': 'Repairs' },

  msg: {
    ripe: (name, w, d) => `Ripe: ${low(name)} (${w}×${d} tiles)`,
    season: ['Spring is here: time to sow.', 'Summer is here: keep an eye on soil moisture.', 'Autumn is here: bring in the harvest before the frost.', 'Winter is here: frost will kill the tender crops.'],
    died: name => `A field has died: ${low(name)}`,
    red: 'You are in the red. Sell something or take out a loan.',
    noMoney: 'You can\'t afford that right now.',
    orderGone: who => `Order expired: ${who}`,
    orderNew: (who, q, k) => `New order: ${who}, ${qty(q, k)}`,
    fieldMin: n => `It must be at least ${n}×${n} tiles.`,
    blocked: 'Something is in the way.',
    busy: 'Let the machine finish first.',
    cantSow: name => `${name} can't be sown right now.`,
    full: 'The granary is full and the combine is waiting. Sell some crops.',
    harvested: (q, k) => `Harvested: ${qty(q, k)}`,
    noFit: 'It doesn\'t fit here.', roadThere: 'There is already a road here.',
    built: name => `Finished: ${low(name)}`, broke: name => `Your ${low(name)} has broken down. Get it repaired under Machines.`, repaired: name => `Repaired: ${low(name)}`, serviced: name => `Serviced: ${low(name)}`,
  },

  ui: {
    title: 'Thimble Acres',
    tagline: 'A whole farm that fits on your table. Sow, reap, and get everything in before the storm.',
    canvas: 'A miniature model of the farm', continue: 'Continue', loading: 'Building the model…', newGame: 'New game', letsGo: 'Let\'s go!',
    failed: 'Can\'t start', needGl: 'The game needs WebGL 2. Try an up-to-date Chrome, Edge, Firefox or Safari with hardware acceleration turned on.',
    cameraGroup: 'Camera', soundToggle: 'Sound on or off', settings: 'Settings', close: 'Close', speedGroup: 'Game speed', run: 'Run', filmBack: 'Tap the picture to go back',
    language: 'Language / Nyelv',

    tools: { szant: 'Plow', epit: 'Build', gep: 'Machines', piac: 'Market', rendel: 'Orders', bank: 'Bank', bont: 'Remove' },
    modes: { szabad: 'Free', gep: 'Follow', film: 'Cinematic', seta: 'Walk' },
    cameraOf: mode => `${mode} camera`,
    speeds: { all: 'Pause', x1: 'Normal', x2: 'Fast', x4: 'Fastest' },
    date: (year, season, day) => `Year ${year}, ${low(season)} day ${day}`,

    stubble: 'Harvested, ready to sow again.', empty: 'Empty field.', pickCrop: 'Pick a crop: the tractor will plow the field and sow it.',
    moisture: 'Moisture', growth: 'Growth', health: 'Health',
    sowIn: seasons => `Sow in ${low(seasons.join(', '))}`,
    cropLine: (days, q, k) => `${days} days, about ${amount(q, k)}`,
    stages: { vetes: 'The tractor is plowing and sowing', no: 'Growing', erett: 'Ripe, ready to harvest', tele: 'The granary is full, the combine is waiting', aratas: 'Harvesting' },
    soFar: (q, k) => `${amount(q, k)} so far`,
    expected: (q, k, bees) => `Expected yield: ${amount(q, k)}${bees ? ', thanks to the bees' : ''}`,
    startHarvest: 'Start harvesting', frost: 'Frost-tender: it dies in winter unless it ripens first.', autoHarvest: 'Harvest automatically when ripe',
    irrigation: cost => `Irrigation, ${cost} a day`, installIrrig: cost => `Install irrigation, ${cost}`, removeField: 'Remove this field',
    fieldTitle: (w, d) => `Field, ${w}×${d}`,

    openMachines: 'Open machines', animals: 'Animals', mood: 'Mood', moodGreat: 'Great, they give 15% more', moodGood: 'Good. Pet them on a walk!',
    upkeep: 'Daily upkeep', demolish: back => `Demolish, +${back}`,
    build: 'Build', decor: 'Decoration', buildDays: n => `Takes ${n} ${s(n, 'day')} to build`, buildLeft: n => `Under construction, ${num(n)} ${s(n, 'day')} left.`, progress: 'Progress', cancelBuild: back => `Stop building, +${back}`, cancelBuildText: back => `Construction stops and you get ${back} back.`,
    road: 'Road', perTile: cost => `${cost} per tile`, roadInfo: 'Machines are four times faster on roads and need a third of the fuel.', roadHelp: cost => `Drag a line on the grass. ${cost} per tile.`,
    condition: 'Condition', readyIn: n => `Ready in ${num(n)} ${s(n, 'day')}`, repair: (days, cost) => `Repair: ${days} ${s(days, 'day')}, ${cost}`, repairFast: (days, cost) => `Rush: ${days} ${s(days, 'day')}, ${cost}`, service: cost => `Service, ${cost}`, wearHint: 'Worn machines break down more often. Driving on grass wears them out fastest, so build roads to your fields!',
    fixedCost: 'Fixed costs per day', fixedCostHint: 'Farm, land, machines, animals and interest. Fuel, feed and repairs come on top.',
    machines: 'Machines', machineStates: { all: 'Parked', haza: 'Heading home', uton: 'On its way to a field', munka: 'Working', var: 'Waiting: granary full', rossz: 'Broken down', javit: 'Being repaired', szerviz: 'Being serviced' },
    tapMachine: 'Tap a machine and the camera will follow it.', noRoom: 'No more room', owned: (n, max) => `${n} of ${max} owned`,

    market: 'Market', granary: 'Granary', spark: (n, up) => `Price over the last ${n} days, now ${up ? 'rising' : 'falling'}`,
    dearer: p => `${p}% above average`, cheaper: p => `${p}% below average`, average: 'average price',
    sellHalf: total => `Half: ${total}`, sellAll: total => `All: ${total}`,
    nothing: 'You have nothing to sell yet. The first wheat field will be ripe soon.', otherPrices: 'Other prices',
    storage: (used, cap) => `${num(used)} of ${num(cap)} sacks. Selling a lot at once pushes the price down.`,

    orders: 'Orders', daysLeft: (who, n) => `${who}, ${n} ${s(n, 'day')} left`, inStock: (q, k) => `In stock: ${amount(q, k)}`,
    deliver: 'Deliver', missing: (q, k) => `${amount(q, k)} short`, noOrders: 'No open orders right now. A new one comes in every few days.',
    reputation: 'Your reputation', repHint: 'Every completed order improves your reputation, and later orders pay more.',

    bank: 'Bank', loan: 'Loan', interest: 'Daily interest', borrow: x => `Borrow ${x}`, repay: x => `Repay ${x}`,
    thisSeason: x => `This season: ${x}`, noMoves: 'No transactions yet.',

    music: 'Music', dof: 'Miniature effect (depth of field)', cuts: 'Cinematic shots when idle',
    daytime: 'Time of day', daytimes: { auto: 'Changes by itself', nap: 'Always day', alkony: 'Always dusk', ej: 'Always night' },
    graphics: 'Graphics', levels: { auto: 'Automatic', magas: 'High', kozepes: 'Medium', alacsony: 'Low' },
    grassNote: 'Grass and crop density changes the next time you open the game.',
    controls: 'Controls', controlsMouse: 'Mouse: drag to move, right button to rotate, wheel to zoom. Touch: one finger to move, two fingers to zoom and rotate.',
    controlsKeys: 'Keys: W A S D to move, Q E to rotate, space to pause, 1–4 for cameras, H to hide the interface, Esc to cancel.',
    saving: 'Saving', savingText: 'The game saves itself in this browser every game day. Use the save code to move it to another device.',
    code: 'Save code', codeHint: 'Paste a code here, or copy yours', codeCopy: 'Copy code', codeLoad: 'Load code', restart: 'Start a new game',
    codeCopied: 'The save code is on your clipboard.', codeSelected: 'The code is selected, copy it now.', loaded: 'Loaded.', badCode: 'This save code can\'t be read.',

    sowStart: name => `The tractor is on its way: ${low(name)}`,
    removeFieldQ: 'Remove this field?', removeFieldText: 'The crop on it is lost too, and you don\'t get your money back.', removeFieldYes: 'Remove',
    demolishQ: name => `Demolish: ${low(name)}?`, demolishText: back => `You get half the price back: ${back}.`, demolishYes: 'Demolish',
    newGameQ: 'Start a new game?', newGameText: 'The save of your current farm will be lost.', cancel: 'Cancel',
    marks: { tele: 'Granary full', sarlo: 'Ready to harvest', csepp: 'Thirsty', mag: 'Ready to sow', epul: 'Under construction', csavar: 'Broken down' },

    goalDone: (text, reward) => `Goal reached: ${low(text[0]) + text.slice(1)}. Reward: ${reward}`,
    brokeQ: 'You are out of money', brokeText: 'The bank will reschedule your debt once: it clears your negative balance and gives you 60,000 Ft, but all of it is added to your loan.', accept: 'Accept',
    overQ: 'The farm went bankrupt', overText: (year, season, n) => `Year ${year}, ${low(season)}. The farm closed after ${n} ${s(n, 'harvest')}. A smaller loan next time?`,

    fieldHelp: cost => `Drag a rectangle on the grass. ${cost} per tile.`, removeHelp: cost => `Tap a tree, a road, a field or a building. Felling a tree: ${cost}.`,
    placeTouch: name => `${name}: drag it into place, then put it down.`, placeMouse: name => `${name}: click where you want it.`,
    place: 'Put down', done: 'Done', noFit: 'It doesn\'t fit here', dragRect: 'Hold and drag a rectangle.', fixedThing: 'This is part of the farm and can\'t be removed.',
    followHint: name => `${name}. Press the button again for the next machine.`,
    walkHint: 'W A S D: walk, Shift: run, drag: look around, F G R: actions',
    pet: { tyuk: 'Pet the chicken', juh: 'Pet the sheep', tehen: 'Pet the cow', puli: 'Pet the dog' },
    ride: name => `Ride the ${low(name)}`, manageField: 'Manage this field', books: 'Go in and do the books',
  },
};
