// Magyar szövegek. Az angol pár: en.js; a két fájl szerkezetének egyeznie kell (test/i18n.test.mjs ellenőrzi).
const num = n => (Math.round(n * 10) / 10).toLocaleString('hu-HU');
const ft = n => `${Math.round(n).toLocaleString('hu-HU')}\u00a0Ft`;
const UNIT = { lucerna: 'bála', tojas: 'db', tej: 'l', gyapju: 'kg', mez: 'kg' }, unit = k => UNIT[k] || 'q';
const low = s => s.toLowerCase();

const goods = {
  buza: { name: 'Búza', note: 'Áttelel, kevés vízzel beéri.' },
  kukorica: { name: 'Kukorica', note: 'Takarmánynak is ez a legjobb.' },
  napraforgo: { name: 'Napraforgó', note: 'Méhes mellett többet terem.' },
  krumpli: { name: 'Krumpli', note: 'Gyorsan beérik.' },
  tok: { name: 'Sütőtök', note: 'Ősszel a legdrágább.' },
  paprika: { name: 'Paprika', note: 'Sokat fizet, de öntözni kell.' },
  levendula: { name: 'Levendula', note: 'Évelő: aratás után újranő.' },
  lucerna: { name: 'Lucerna', note: 'Feljavítja a talajt, és takarmánynak is jó.' },
  tojas: { name: 'Tojás' }, tej: { name: 'Tej' }, gyapju: { name: 'Gyapjú' }, mez: { name: 'Méz' },
};
const amount = (q, k) => `${num(q)} ${unit(k)}`, qty = (q, k) => `${amount(q, k)} ${low(goods[k].name)}`;

export default {
  code: 'hu', label: 'Magyar', num, ft, amount, qty, goods,
  per: (p, k) => `${ft(p)} / ${unit(k)}`,
  seasons: ['Tavasz', 'Nyár', 'Ősz', 'Tél'],
  weather: { napos: 'Napos', felhos: 'Felhős', eso: 'Eső', vihar: 'Vihar', hoseg: 'Hőség', ho: 'Havazás' },
  buildings: {
    tyuk: { name: 'Tyúkudvar', info: 'Naponta 14 tojás, napi 1 q takarmányért.' },
    juh: { name: 'Juhhodály', info: 'Rackajuhok. Naponta 2,4 kg gyapjú.' },
    tehen: { name: 'Tehénistálló', info: 'Naponta 17 l tej, napi 3 q takarmányért.' },
    mehes: { name: 'Méhes', info: 'Méz tavasszal és nyáron. A közeli virágzó táblák 20%-kal többet teremnek.' },
    silo: { name: 'Magtár', info: '250 q-val több hely a terménynek.' },
    szelkut: { name: 'Szélkerekes kút', info: 'Felére csökkenti az öntözés napi költségét. Egy elég belőle.' },
    fa: { name: 'Fa', info: 'Árnyékot ad, és szép.' },
    golya: { name: 'Gólyafészek', info: 'Tavasztól őszig gólya lakja.' },
    bala: { name: 'Szalmabálák', info: 'Három kerek bála egymáson.' },
    viragos: { name: 'Virágágyás', info: 'Mályva és tulipán az udvarra.' },
  },
  fixed: {
    haz: { name: 'Tanyaház', info: 'Itt laksz. A kéményen télen látszik igazán, hogy befűtöttek.' },
    gepszin: { name: 'Gépszín', info: 'A gépek innen indulnak, és ide térnek vissza.' },
    gemes: { name: 'Gémeskút', info: 'Régi kút, de a kutya ma is innen iszik.' },
    malom: { name: 'Szélmalom', info: 'A domb tetején áll. Séta közben a gyaloghídon juthatsz fel hozzá.' },
  },
  machines: {
    traktor: { name: 'Traktor', info: 'Szánt és vet. Több géppel több tábla készül el egyszerre.' },
    kombajn: { name: 'Kombájn', info: 'Betakarítja az érett terményt.' },
  },
  customers: ['Dűlő Pékség', 'Kanyar Csárda', 'Három Nyárfa Malom', 'Zsömle és Társa', 'Domboldali Iskolakonyha', 'Csicsergő Piac', 'Kövér Kacsa Vendéglő', 'Pipacs Kézműves Bolt'],
  goals: {
    vetes: { text: 'Vess be egy üres táblát', hint: 'Kattints a felszántott földre, és válassz növényt.' },
    aratas: { text: 'Arasd le az első termést', hint: 'Az érett táblák fölött sarló jelenik meg.' },
    eladas: { text: 'Adj el 30 000 Ft értékű árut', hint: 'A Piac gombnál látod, minek mennyi az ára.' },
    ujtabla: { text: 'Szántass fel egy új táblát', hint: 'Szántó eszköz: húzz téglalapot a fűre.' },
    rendel: { text: 'Teljesíts egy megrendelést', hint: 'A megrendelők a piacinál jobb árat adnak.' },
    seta: { text: 'Simogass meg egy állatot', hint: 'Kattints a pulira, vagy Séta kamerával menj be a tyúkudvarba.' },
    ontozes: { text: 'Szerelj öntözőt egy táblára', hint: 'A tábla ablakában találod.' },
    allat: { text: 'Tarts legalább kétféle állatot', hint: 'Építs juhhodályt vagy tehénistállót.' },
    fajta: { text: 'Takaríts be ötféle terményt', hint: 'Mindegyiknek más évszak és vízigény kell.' },
    vagyon: { text: 'Gyűjts 500 000 Ft-ot adósság nélkül', hint: 'A Bank gombnál törlesztheted a hitelt.' },
  },
  // a kulcsok a mentésben is szereplő tételnevek
  ledger: { 'Öntözés': 'Öntözés', 'Fenntartás': 'Fenntartás', 'Gépek': 'Gépek', 'Kamat': 'Kamat', 'Takarmány': 'Takarmány', 'Eladás': 'Eladás', 'Megrendelés': 'Megrendelés', 'Beruházás': 'Beruházás', 'Vetés': 'Vetés', 'Visszabontás': 'Visszabontás', 'Jutalom': 'Jutalom', 'Üzemanyag': 'Üzemanyag', 'Javítás': 'Javítás', 'Trágyázás': 'Trágyázás', 'Biztosítás': 'Biztosítás' },

  // a szimuláció üzenetei
  msg: {
    ripe: (name, w, d) => `Beért: ${low(name)} (${w}×${d} csempe)`,
    season: ['Itt a tavasz: kezdődhet a vetés.', 'Itt a nyár: figyelj a talaj nedvességére.', 'Itt az ősz: takaríts be a fagyok előtt.', 'Itt a tél: a fagyérzékeny növények elpusztulnak.'],
    died: name => `Elpusztult egy tábla: ${low(name)}`,
    red: 'Mínuszban a kassza. Adj el árut, vagy vegyél fel hitelt.',
    noMoney: 'Erre most nincs elég pénz.',
    orderGone: who => `Lejárt a megrendelés: ${who}`,
    orderNew: (who, q, k) => `Új megrendelés: ${who}, ${qty(q, k)}`,
    fieldMin: n => `Legalább ${n}×${n} csempe kell.`,
    blocked: 'Valami útban van.',
    busy: 'Előbb végezzen a gép.',
    cantSow: name => `${name} most nem vethető.`,
    full: 'Tele a magtár, a kombájn vár. Adj el terményt.',
    harvested: (q, k) => `Betakarítva: ${qty(q, k)}`,
    noFit: 'Ide nem fér el.', roadThere: 'Itt már van út.',
    built: name => `Elkészült: ${low(name)}`, broke: name => `Lerobbant: ${low(name)}. A Gépek gombnál megjavíttathatod.`, repaired: name => `Megjavítva: ${low(name)}`, serviced: name => `Szervizelve: ${low(name)}`, payout: x => `Kárt térített a biztosító: ${x}`,
  },

  // a kezelőfelület
  ui: {
    title: 'Tenyérnyi Tanya',
    tagline: 'Egy egész gazdaság, amely elfér az asztalon. Vess, arass, és takaríts be mindent a vihar előtt.',
    canvas: 'A tanya makettje', continue: 'Folytatás', loading: 'Makett készül…', newGame: 'Új játék', letsGo: 'Kezdjük!',
    failed: 'Nem indul el', needGl: 'A játékhoz WebGL 2 kell. Próbáld meg friss Chrome, Edge, Firefox vagy Safari böngészőben, bekapcsolt hardveres gyorsítással.',
    cameraGroup: 'Kamera', soundToggle: 'Hang be vagy ki', settings: 'Beállítások', close: 'Bezárás', speedGroup: 'Játék sebessége', run: 'Futás', filmBack: 'Érintsd meg a képet a visszatéréshez',
    language: 'Nyelv / Language',

    tools: { szant: 'Szántás', epit: 'Építés', gep: 'Gépek', piac: 'Piac', rendel: 'Rendelés', bank: 'Bank', bont: 'Bontás' },
    modes: { szabad: 'Szabad', gep: 'Gépkövető', film: 'Filmes', seta: 'Séta' },
    cameraOf: mode => `${mode} kamera`,
    speeds: { all: 'Szünet', x1: 'Normál', x2: 'Gyors', x4: 'Leggyorsabb' },
    date: (year, season, day) => `${year}. év, ${low(season)} ${day}. nap`,

    stubble: 'Learatva, újra vethető.', empty: 'Üres tábla.', pickCrop: 'Válassz növényt: a traktor felszántja és beveti.',
    moisture: 'Nedvesség', growth: 'Növekedés', health: 'Egészség',
    sowIn: seasons => `Vethető: ${low(seasons.join(', '))}`,
    cropLine: (days, q, k) => `${days} nap, kb. ${amount(q, k)}`,
    stages: { vetes: 'A traktor szánt és vet', no: 'Növekszik', erett: 'Beért, aratható', tele: 'Tele a magtár, a kombájn vár', aratas: 'Aratás folyik' },
    soFar: (q, k) => `Eddig ${amount(q, k)}`,
    expected: (q, k, bees) => `Várható termés: ${amount(q, k)}${bees ? ', méhekkel' : ''}`,
    startHarvest: 'Aratás indítása', earlyHarvest: (q, k) => `Aratás félérve, kb. ${amount(q, k)}`,
    soil: 'Talajerő', dung: cost => `Trágyázás, ${cost}`, dungOwn: 'Trágyázás saját trágyával', dungHint: own => `Istállótrágya: ${num(own)} egység. A tábla erejét 22%-kal növeli.`, lowSoil: 'Kimerült a talaj: pihentesd, trágyázd, vagy vess lucernát.',
    same: p => `Ugyanaz a család, mint legutóbb: −${p}%`, change: 'Jó vetésváltás', tooLate: 'Tél előtt már nem érik be', frost: 'Fagyérzékeny: télen elpusztul, ha addig nem ér be.', autoHarvest: 'Aratás magától, ha beért',
    irrigation: cost => `Öntözés, napi ${cost}`, installIrrig: cost => `Öntöző felszerelése, ${cost}`, removeField: 'Tábla megszüntetése',
    fieldTitle: (w, d) => `Tábla, ${w}×${d}`,

    openMachines: 'Gépek megnyitása', animals: 'Állatok', mood: 'Kedvük', moodGreat: 'Remek, 15%-kal többet adnak', moodGood: 'Jó. Simogasd meg őket séta közben!',
    upkeep: 'Napi fenntartás', demolish: back => `Visszabontás, +${back}`,
    build: 'Építés', decor: 'Dísz', buildDays: n => `${n} nap alatt készül el`, buildLeft: n => `Épül, még ${num(n)} nap.`, progress: 'Készültség', cancelBuild: back => `Építkezés leállítása, +${back}`, cancelBuildText: back => `Az építkezés leáll, ${back} összeget kapsz vissza.`,
    road: 'Út', perTile: cost => `${cost} / csempe`, roadInfo: 'Úton a gépek négyszer gyorsabbak, és harmadannyi üzemanyag is elég nekik.', roadHelp: cost => `Húzz vonalat a fűre. Csempénként ${cost}.`,
    condition: 'Állapot', readyIn: n => `Kész: ${num(n)} nap múlva`, repair: (days, cost) => `Javítás: ${days} nap, ${cost}`, repairFast: (days, cost) => `Sürgős: ${days} nap, ${cost}`, service: cost => `Szerviz, ${cost}`, wearHint: 'A kopott gép gyakrabban robban le. A füvön járás koptatja a leggyorsabban: építs utat a táblákhoz!',
    fixedCost: 'Napi állandó költség', fixedCostHint: 'Tanya, föld, gépek, állatok, kamat. Az üzemanyag, a takarmány és a javítás ezen felül van.',
    machines: 'Gépek', machineStates: { all: 'Parkol', haza: 'Hazatart', uton: 'Úton a táblához', munka: 'Dolgozik', var: 'Vár: tele a magtár', rossz: 'Lerobbant', javit: 'Javítják', szerviz: 'Szervizben' },
    tapMachine: 'Koppints egy gépre, és a kamera vele tart.', noRoom: 'Nincs több hely', owned: (n, max) => `${n} / ${max} darab`,

    market: 'Piac', granary: 'Magtár', spark: (n, up) => `Az elmúlt ${n} nap ára, most ${up ? 'emelkedik' : 'csökken'}`,
    dearer: p => `${p}%-kal drágább`, cheaper: p => `${p}%-kal olcsóbb`, average: 'átlagos ár', glut: p => `, telített piac: −${p}%`,
    sellHalf: total => `Fele: ${total}`, sellAll: total => `Mind: ${total}`,
    nothing: 'Most nincs eladó árud. Az első búzatábla hamarosan beérik.', otherPrices: 'Többi ár',
    storage: (used, cap) => `${num(used)} / ${cap} q. Amit sokat adsz el, annak napokig alacsony marad az ára.`,

    orders: 'Megrendelések', daysLeft: (who, n) => `${who}, még ${n} nap`, inStock: (q, k) => `Raktáron: ${amount(q, k)}`,
    deliver: 'Leszállítás', missing: (q, k) => `Hiányzik ${amount(q, k)}`, noOrders: 'Most nincs nyitott megrendelés. Pár naponta érkezik új.',
    reputation: 'Hírneved', repHint: 'Minden teljesített rendelés javítja a híredet, és a következők többet fizetnek.',

    bank: 'Bank', loan: 'Hitel', interest: 'Napi kamat', borrow: x => `Felvétel, ${x}`, repay: x => `Törlesztés, ${x}`,
    insurance: cost => `Vihar- és aszálykár-biztosítás, napi ${cost}`, insuranceHint: 'A tönkrement termés értékének négyötödét megtéríti.',
    difficulty: 'Nehézség', diff: { konnyu: ['Könnyű', 'Több kezdőpénz, olcsóbb fenntartás, enyhe viharok.'], kozepes: ['Közepes', 'Ésszel gazdálkodva szépen gyarapszik a tanya.'], nehez: ['Nehéz', 'Kevés pénz, drága üzem, erős viharok. Tartalék nélkül csőd.'] }, begin: 'Kezdjük!',
    thisSeason: x => `Ez az évszak: ${x}`, noMoves: 'Még nem volt mozgás.',

    music: 'Zene', dof: 'Makett-hatás (mélységélesség)', cuts: 'Filmes közbevágások tétlenségkor',
    daytime: 'Napszak', daytimes: { auto: 'Magától változik', nap: 'Mindig nappal', alkony: 'Mindig alkonyat', ej: 'Mindig éjszaka' },
    graphics: 'Grafika', levels: { auto: 'Automatikus', magas: 'Magas', kozepes: 'Közepes', alacsony: 'Alacsony' },
    grassNote: 'A fű és a növények sűrűsége a következő megnyitáskor változik.',
    controls: 'Irányítás', controlsMouse: 'Egér: húzás mozgat, jobb gomb forgat, görgő közelít. Érintés: egy ujj mozgat, két ujj közelít és forgat.',
    controlsKeys: 'Billentyűk: W A S D mozgás, Q E forgatás, szóköz szünet, 1–4 kamera, H elrejti a felületet, Esc mégse.',
    saving: 'Mentés', savingText: 'A játék naponta magától ment ebbe a böngészőbe. Másik gépre a mentéskóddal viheted át.',
    code: 'Mentéskód', codeHint: 'Ide illeszd be, vagy másold ki', codeCopy: 'Kód másolása', codeLoad: 'Kód betöltése', restart: 'Új játék kezdése',
    codeCopied: 'A mentéskód a vágólapon van.', codeSelected: 'A kód ki van jelölve, másold ki.', loaded: 'Betöltve.', badCode: 'Ez a mentéskód nem olvasható.',

    sowStart: name => `Indul a traktor: ${low(name)}`,
    removeFieldQ: 'Megszünteted a táblát?', removeFieldText: 'A rajta lévő növény is elvész, és a befektetett pénz nem jár vissza.', removeFieldYes: 'Megszüntetés',
    demolishQ: name => `${name}: visszabontás?`, demolishText: back => `Az ár felét, ${back} összeget kapod vissza.`, demolishYes: 'Visszabontás',
    newGameText: 'A mostani tanyád mentése elvész.', cancel: 'Mégse',
    marks: { tele: 'Tele a magtár', sarlo: 'Aratható', csepp: 'Szomjazik', mag: 'Vethető', epul: 'Épül', csavar: 'Lerobbant' },

    goalDone: (text, reward) => `Cél teljesítve: ${text}. Jutalom: ${reward}`,
    brokeQ: 'Üres a kassza', brokeText: 'A bank egyszer átütemezi a tartozásodat: nullázza a mínuszt, és ad 60 000 Ft-ot, de mindez a hiteledet növeli.', accept: 'Elfogadom',
    overQ: 'Csődbe ment a tanya', overText: (year, season, n) => `${year}. év, ${low(season)}. ${n} betakarítás után a gazdaság megszűnt. Legközelebb kevesebb hitellel?`,

    fieldHelp: cost => `Húzz téglalapot a fűre. Csempénként ${cost}.`, removeHelp: cost => `Koppints fára, útra, táblára vagy épületre. Favágás: ${cost}.`,
    placeTouch: name => `${name}: húzd a helyére, aztán tedd le.`, placeMouse: name => `${name}: kattints a helyére.`,
    place: 'Lerakás', done: 'Kész', noFit: 'Ide nem fér el', dragRect: 'Tartsd nyomva, és húzz egy téglalapot.', fixedThing: 'Ez a tanya része, nem bontható.',
    followHint: name => `${name}. A gomb újabb megnyomása a következő gépre vált.`,
    walkHint: 'W A S D: séta, Shift: futás, húzás: körülnézés, F G R: műveletek',
    pet: { tyuk: 'Tyúk simogatása', juh: 'Juh simogatása', tehen: 'Tehén simogatása', puli: 'Kutya simogatása' },
    ride: name => `Felülök: ${low(name)}`, manageField: 'Tábla kezelése', books: 'Bemegyek a pénzügyekhez',
  },
};
