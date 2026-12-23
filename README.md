# Thimble Acres

**[Play it in your browser](https://tanya.1crt.top/?lang=en)** · [Magyarul: Tenyérnyi Tanya](https://tanya.1crt.top/?lang=hu)

A whole farm that fits on your table. Thimble Acres is a small 3D farm management game built with Three.js: plow fields, sow and harvest, keep animals, sell on a moving market, and get everything in before the storm. No install, no account, no build step.

![The farm as a wooden-plinth diorama](docs/diorama.jpg)

| Market | Autumn | Winter |
| --- | --- | --- |
| ![Market panel](docs/market.jpg) | ![Autumn at dusk](docs/autumn.jpg) | ![Winter in the snow](docs/winter.jpg) |

## What's in it

- Seven crops with their own seasons, water needs and prices, from wheat to lavender
- Chickens, Racka sheep, cows and bees, plus tractors and combines you can ride along with
- Weather with a four-day forecast, soil moisture, irrigation, frost and storm damage
- A market that reacts to what you sell, customer orders, loans and ten goals
- Four cameras: free, machine-follow, cinematic and walk
- Mouse, keyboard and touch controls
- English and Hungarian, switchable on the title screen or in the settings
- Automatic graphics quality that adapts when the computer is busy

The game saves itself in your browser. A save code in the settings moves a farm to another device.

## Run it locally

You need Node.js for the tests and Python 3 for the local server. The game itself loads Three.js and its fonts from public CDNs, so it needs an internet connection.

```bash
npm start      # http://localhost:5180
npm test       # language parity and a headless simulation of several farms
```

## Code layout

| File | What it does |
| --- | --- |
| `js/sim.js`, `js/data.js`, `js/fleet.js`, `js/map.js` | The simulation. Knows nothing about rendering and runs in Node |
| `js/world.js`, `js/models.js`, `js/kit.js`, `js/life.js`, `js/fx.js` | Terrain, buildings, crops, animals and effects, all generated in code |
| `js/camera.js`, `js/post.js`, `js/thumbs.js`, `js/audio.js` | Cameras, depth of field, icons, synthesized sound and music |
| `js/ui.js`, `js/main.js` | Interface and game loop |
| `js/i18n.js`, `js/lang/` | Language selection and texts |

Identifiers and comments in the code are in Hungarian.

To add a language, copy `js/lang/en.js`, translate it, and register it in `js/i18n.js` and on the title screen in `index.html`.

## Magyarul

A Tenyérnyi Tanya egy böngészőben futó 3D farmjáték: szánts, vess, arass, tarts állatokat, és adj el mindent jó áron. Telepítés és regisztráció nélkül játszható itt: <https://tanya.1crt.top/?lang=hu>. A nyelv a címlapon és a beállításokban váltható.

## License

[MIT](LICENSE). Three.js (MIT) and the Paytone One and Nunito Sans fonts (SIL OFL) are loaded from their CDNs and are not part of this repository.
