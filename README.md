# Thimble Acres

**[Play it in your browser](https://tanya.1crt.top/?lang=en)** · [Magyarul: Tenyérnyi Tanya](https://tanya.1crt.top/?lang=hu)

A whole farm that fits on your table. Thimble Acres is a small 3D farm management game built with Three.js: plow fields, sow and harvest, keep animals, build roads, craft goods, get to know the neighbors, and get everything in before the storm. No account, no build step, and it can be installed as an app (PWA) that also runs offline.

![The farm as a wooden-plinth diorama](docs/diorama.jpg)

| Market | Harvest | Winter |
| --- | --- | --- |
| ![Market panel](docs/market.jpg) | ![Harvest at sunset](docs/harvest.jpg) | ![Winter in the snow](docs/winter.jpg) |

## What's in it

**Farming**

- Crops with their own seasons, water needs and prices, crop rotation, soil quality and manure
- Weather with a four-day forecast, irrigation, frost, hail and storm damage
- Running costs that matter: upkeep, fuel, machines that wear out and break down
- Roads you build yourself. Off the road, vehicles crawl
- Buildings that take days to finish, workshops for flour, bread, cheese and more
- A market that reacts to what you sell, customer orders, loans and insurance
- Three difficulty levels

**A living place**

- A story in chapters with letters from Grandpa, and vineyards, forests, fish ponds and ten kinds of orchard to place anywhere on your land
- Walk around on foot: pet the dog, collect eggs, water the field, fish, or drive the tractor and the combine yourself
- Four neighbors with requests and friendship perks, a village fair every autumn, and a fox to look out for
- Sparrows, butterflies, fireflies and different music for every season

**Replay and sharing**

- Five landscapes with generated maps. The same map code always gives the same farm
- A daily challenge with the same map, weather and prices for everyone, and a result you can share
- An invitation link that lets friends walk around your farm. The whole farm is in the link, nothing is uploaded
- Photo mode with lens, blur, time of day and mood

**Comfort**

- Four cameras: free, machine-follow, cinematic and walk
- Mouse, keyboard and touch controls, with guided first steps
- English and Hungarian, switchable on the title screen or in the settings
- Automatic graphics quality that adapts when the computer is busy

The game saves itself in your browser. A save code in the settings moves a farm to another device.

## Run it locally

You need Node.js for the tests and Python 3 for the local server. Three.js and the fonts are bundled in `vendor/`, so the game makes no outside requests.

```bash
npm start      # http://localhost:5180
npm test       # language parity, game rules, maps, shared links, music and simulated farms
```

Multiplayer (shared farms) needs the small Node server in `server/`: `npm run kozos` starts it together with the game on http://localhost:8130. The server and every browser run the same simulation from the same ordered commands (`js/commands.js`, `js/sync.js`), and farms are saved as files.

After changing any game file, run `npm run pwa`: it refreshes the file list and version in `sw.js`, so installed copies pick up the update. `npm run deploy` does this by itself.

## Code layout

| File | What it does |
| --- | --- |
| `js/sim.js`, `js/data.js`, `js/fleet.js`, `js/map.js` | The simulation and the map generator. Knows nothing about rendering and runs in Node |
| `js/share.js` | Invitation links, daily challenge, and strict checking of saves that come from outside |
| `js/world.js`, `js/estate.js`, `js/works.js`, `js/flora.js`, `js/goods.js`, `js/models.js`, `js/kit.js`, `js/life.js`, `js/folk.js`, `js/wild.js`, `js/fx.js` | Terrain, buildings, crops, people, animals and effects, all generated in code |
| `js/camera.js`, `js/post.js`, `js/photo.js`, `js/thumbs.js` | Cameras, ambient occlusion, depth of field, photo mode, icons |
| `js/looks.js`, `js/figure.js`, `js/wardrobe.js` | Custom player characters on shared farms: choices, 3D model, editor |
| `js/crew.js`, `js/feast.js` | Farmhand figures and holiday decorations |
| `server/`, `js/net.js`, `js/lobby.js`, `js/notify.js` | Shared farms, daily saves, ranking, farm market and phone notifications |
| `tools/merleg.mjs` | Measures how many days each building needs to pay for itself |
| `js/audio.js`, `js/music.js` | Synthesized sound and seasonal music |
| `js/ui.js`, `js/guide.js`, `js/minimap.js`, `js/main.js` | Interface, first steps and game loop |
| `sw.js`, `js/pwa.js`, `manifest.webmanifest`, `tools/pwa.mjs` | Installable app, download helper, offline cache and updates |
| `js/i18n.js`, `js/lang/` | Language selection and texts |

Identifiers and comments in the code are in Hungarian.

To add a language, copy `js/lang/en.js`, translate it, and register it in `js/i18n.js` and on the title screen in `index.html`.

## Magyarul

A Tenyérnyi Tanya egy böngészőben futó 3D farmjáték: szánts, vess, arass, építs utat, tarts állatokat, segíts a szomszédoknak, és adj el mindent jó áron. Minden új játék más térképen indulhat, van napi kihívás, és linkkel meghívhatod a barátaidat a tanyádra. Telepítés és regisztráció nélkül játszható itt: <https://tanya.1crt.top/?lang=hu>. A nyelv a címlapon és a beállításokban váltható.

## License

[MIT](LICENSE). Three.js (MIT) and the Paytone One and Nunito Sans fonts (SIL OFL) are bundled in `vendor/` with their own licenses.
