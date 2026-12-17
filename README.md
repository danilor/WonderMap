# WonderMap

**Paint your fantasy world.** WonderMap is a web-based map painter for D&D campaigns and any other
fantasy setting. Pick a brush, paint a world seen from above — seas, lands, mountains, forests,
deserts, volcanoes, castles, towns, ports, rivers, roads and names — and export it as a picture for
your table. The look follows classic fantasy cartography, in the spirit of
[Inkarnate](https://inkarnate.com/) and [Wonderdraft](https://www.wonderdraft.net/).

![Aldoria, the sample world, exported from WonderMap](docs/images/aldoria.jpg)

*Aldoria, the sample world that ships with the app, exported from WonderMap itself
(**Sample world** button on the title screen). Four more example maps, the worlds of *Avatar: The Last
Airbender*, *Game of Thrones*, *The Lord of the Rings* and *Harry Potter*, wait under **Example maps**
([below](#example-maps)).*

> **Status: version 0.1.** The **world map** editor is finished and tested. Town, city, castle and
> dungeon maps are the next milestones — see [PLAN.md](PLAN.md).

**Contents:** [Screenshots](#screenshots) · [Example maps](#example-maps) · [Features](#features) ·
[Quick start](#quick-start) · [Using the editor](#using-the-editor) · [Project layout](#project-layout) ·
[Adding art](#adding-art-for-example-sea-serpents) · [Adding an example map](#adding-an-example-map) ·
[Tests](#tests-and-quality-checks) · [Good to know](#good-to-know) · [Documentation](#documentation)

---

## Screenshots

| | |
|---|---|
| ![The stamp palette](docs/images/editor-overview.jpg) | ![Zoomed in while painting land](docs/images/editor-detail.jpg) |
| *Stamps: pick a category, click to place or drag to scatter. The round **+** buttons on the edges of the map add more canvas.* | *Zoomed in with the Land & Sea palette. Every tree, castle and mountain is drawn by code.* |

![The map library](docs/images/home.jpg)

*The title screen: your maps with thumbnails, plus **New world**, **Random world**, **Open a project file**,
**Sample world** and the **Art gallery**. The **Example maps** below open a copy of Aldoria or one of the four story
worlds (see the next section).*

## Example maps

The title screen has an **Example maps** gallery. Press a card and the map opens as **a copy of your
own** in the library: look around, paint over it, borrow its stamps or take it apart, and the original
is never changed. Aldoria is the sample world painted by hand. The other four are **written as code**
(see [Adding an example map](#adding-an-example-map)) and are simplified tributes to four famous worlds:

![The Four Nations, the world of Avatar: The Last Airbender](docs/images/four-nations.jpg)

*The Four Nations (Avatar: The Last Airbender): the Fire Nation islands in the west, the Earth Kingdom
with Ba Sing Se, Omashu, the Si Wong Desert and the Foggy Swamp, the Water Tribes at both poles and an
Air Temple in each direction. Wonder theme, 4200 × 2800 px.*

![Westeros and Essos, the world of Game of Thrones](docs/images/westeros.jpg)

*Westeros & Essos (Game of Thrones): from Beyond the Wall to Dorne, the Iron Islands, the Narrow Sea
and Dragonstone, then the Free Cities, the Dothraki Sea, Slaver's Bay and the ruins of Valyria.
Parchment theme, 5200 × 3400 px.*

![Middle-earth, the world of The Lord of the Rings](docs/images/middle-earth.jpg)

*Middle-earth (The Lord of the Rings): the Shire and Rivendell, the Misty Mountains, Mirkwood, Rohan,
Gondor and Mordor with Mount Doom, then Rhûn, Khand and Harad. Parchment theme, 5200 × 3400 px.*

![Hogwarts, the world of Harry Potter](docs/images/hogwarts.jpg)

*Hogwarts (Harry Potter): the castle on its headland above the Black Lake, the Forbidden Forest with
Aragog's Lair, Hagrid's hut, the Whomping Willow and the Quidditch pitch, then snowy Hogsmeade with the
Shrieking Shack and the Hogwarts Express on its way in. Parchment theme, 4800 × 3200 px.*

> **Fan tributes.** WonderMap has nothing to do with the owners or creators of these stories. The
> four maps are drawn from memory and simplified, they are not official or exact, and the names
> belong to their owners. They exist to show what WonderMap can paint.

## Features

| Area | What you can do |
|------|-----------------|
| **Land and sea** | Paint land onto open sea with a round brush (8–400 px). 12 terrains: Grassland, Brown earth, Red lands, Gray rock, Beach sand, Desert, Swamp, Snow, Glacial ice, Tundra, Jungle floor and Volcanic ash. Modes *Paint*, *Recolor* (change the terrain, keep the coast) and *Sea* (turn land back into water), plus whole-map fills. Coasts get an ink outline, shallow water, ripples and a sandy beach automatically. |
| **Stamps** | **263** symbols in 12 categories: mountains, hills and rocky crags; forests and trees; vegetation and farmland; desert; volcanoes and caverns; settlements (hamlets to castles, ports, shipyards and fishing villages); the sea (ships, shipwrecks, a wrecked shipyard, sea serpents, a kraken, a whale, turtles, dolphins, sharks and crabs); ice; swamp; landmarks (towers, bridges, temples, camps, graveyards, ruined columns, signposts, battlefields and a dragon's lair); creatures (dragons, griffins, phoenixes, giants, trolls, treants, wolves, bears, mammoths, unicorns, a hydra and a giant spider); and map decor (compass roses, scale bar, clouds, flying dragons). Each stamp can be resized, rotated, flipped and re-rolled to another look. |
| **Scatter brushes** | **67** brushes paint a whole forest, mountain range, dune field, vineyard, reed bed, pack of wolves or pod of dolphins in one stroke, with an adjustable radius and random size, flip and look. |
| **Paths** | Rivers, roads, trails, borders and sea routes: drag to draw, then select the line to reshape it. |
| **Names** | 12 lettering styles (continent, region, city, town, village, sea, mountain, wild, landmark, ancient, dungeon, title) in 7 fantasy fonts, with curved text, size, rotation and letter spacing. A name can also **run along a river or road**, bending with every curve; slide it along the line or to either side of it. |
| **More canvas** | Grow the map on any side at any time (top bar button or the **+** handles on the map edges). The new area is open sea and nothing you painted moves. |
| **Select and edit** | Click, drag a box, move, scale, rotate, duplicate, reorder and delete. A selection of several things gets a **box with handles**: a corner scales everything together, the round handle turns it. Undo and redo (100 steps) cover everything, even adding canvas. |
| **Layers** | The picture is made of seven layers: land, ground decals, rivers and roads, objects, landmarks, flying things and names. The **Layers** panel (`L`) hides, locks or fades each one. A locked layer stays in view but cannot be picked, painted on or added to; hidden layers are also left out of exports. |
| **Looks** | Two themes (*Wonder* — rich colour; *Parchment* — aged paper), three borders (none, simple, ornate), an optional grid of squares or hexagons (flat or pointed top) with a scale such as *1 cell = 6 miles*, and switches for beaches, shallows and coast roughness. |
| **Ruler** | Click the corners of a route and read its length in the unit of the map scale, in grid cells and in pixels. Nothing is added to the map. |
| **Export** | The **whole map** as PNG, JPEG or WebP at ×0.5 to ×4 (up to 64 megapixels), with or without the grid. |
| **Save and share** | Autosave to the Node backend, a library with thumbnails, project files (`.wondermap.json`) you can download and open again, and five [example maps](#example-maps) to open as a copy (the sample world Aldoria and four fan tributes: Avatar, Game of Thrones, The Lord of the Rings and Harry Potter). |
| **The Legend** | The lore of the Wonder ([STORY.md](STORY.md)) is also a page of the app: press **The Legend** on the title screen, or open `#/story`, to read it with its pictures and a list of its six parts that jumps to each one. The page is the file itself, so editing STORY.md changes it. |

All artwork is **generated by code** (Canvas 2D). There are no image files to download, license or
keep in sync. Every illustration lives in the dedicated [`illustrations/`](illustrations) folder,
apart from the editor code, so adding a new creature is a one-file job (see
[below](#adding-art-for-example-sea-serpents)). **[ASSETS.md](ASSETS.md)** shows a picture of every
terrain, symbol, brush, path, label style, font, theme and frame, and is kept up to date by
`npm run assets`.

**Stack:** Vite + React 19 + TypeScript, Bootstrap 5, Zustand and Canvas 2D in the browser;
Node.js + Express 5 with file storage on the server.

## Quick start

Requirements: **Node.js 20.19 or newer** (developed on Node 24) and npm.

```bash
npm install     # installs every workspace (illustrations, client, server)
npm run dev     # API on http://localhost:4000 + Vite on http://localhost:5173
```

Open <http://localhost:5173>. Press **Sample world** (or one of the **Example maps** below it) to look
around, or **New world** to start painting.

One Node process that serves the app **and** the API (how you would run it for real):

```bash
npm run build   # type-checks and builds client/dist and server/dist
npm start       # http://localhost:4000
```

### Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | API (4000) and Vite (5173) with hot reload |
| `npm run build` | Type-check and build the client and the server |
| `npm start` | Run the built server; it also serves `client/dist` |
| `npm test` | Unit and API tests of every workspace (Vitest) |
| `npm run test:e2e` | Build, then drive the real app in a browser (Playwright) |
| `npm run typecheck` | `tsc` over the illustrations, client, server and e2e projects |
| `npm run lint` | oxlint |
| `npm run check:art` | Reports symbols whose drawing is cut off at the edge of its box (needs `npm run dev -w client` running) |
| `npm run assets` | Redraws every illustration into [ASSETS.md](ASSETS.md) and `docs/assets/` (about 20 s; run it after any art change) |
| `npm run samples` | Rebuilds the generated [example maps](#adding-an-example-map) (`client/public/samples/`) and their thumbnails (about 30 s; run it after changing a map or the art it uses). `npm run samples -- preview <name>` draws a picture of one map |
| `npm run shot -- <url> <out.png>` | Headless screenshot helper for visual checks |

### Configuration

| Variable | Default | Used by |
|----------|---------|---------|
| `PORT` | `4000` | server |
| `DATA_DIR` | `server/data` | server — maps are stored in `<DATA_DIR>/maps/` |
| `CLIENT_DIST` | `client/dist` | server — the built client it serves (with a single-page-app fallback) |
| `BODY_LIMIT` | `40mb` | server — largest request body |
| `WONDERMAP_API` | `http://localhost:4000` | Vite dev server — where `/api` is proxied |

### Docker

The `Dockerfile` builds an image (Node 24 on Alpine) that runs the same single process as `npm start`: the app and the
API on port 4000.

```bash
docker build -t wondermap .
docker run -d --name wondermap -p 127.0.0.1:4000:4000 -v wondermap-data:/data wondermap
```

Open <http://localhost:4000>.

* **Maps are stored in `/data`** (the image sets `DATA_DIR=/data`). Keep a volume there, as above, or they are lost with
  the container. To use a folder of your own, mount it with `-v /path/to/maps:/data`; the server runs as the `node`
  user (uid 1000), so that folder must be writable by it.
* **No login:** the example publishes the port on `127.0.0.1` only. Publish it on other addresses only behind something
  that adds authentication.
* The server variables above can be set with `-e` (for example `-e BODY_LIMIT=80mb`). If you change `PORT`, publish that
  port instead of 4000.
* `docker build --build-arg NODE_VERSION=22 -t wondermap .` uses another Node version (20.19 or newer).

## Using the editor

1. **New world** on the title screen: choose a name, a size and a look. Or open the **Sample world** or one
   of the [example maps](#example-maps).
2. **Land** (`B`): choose a terrain and paint over the blue sea. `[` and `]` change the brush size.
   *Recolor* repaints land without touching coasts; *Sea* turns land back into water.
3. **Stamp** (`S`): pick a category, then **click** to place one symbol or **drag** with a scatter
   brush to spray a forest or a mountain range. The *Random size / flip / look* chips keep it natural.
4. **Paths** (`P`): drag to draw a river, road, trail, border or sea route.
5. **Text** (`T`): click on the map, type a name and press `Enter`. The *Curve* slider bends it along
   an arc, which is how seas and mountain ranges are usually named. Switch on *Follow a river or road*
   and click close to a line to make the name run along it.
6. **Select** (`V`): click or drag a box to pick things, then move, resize, rotate, duplicate or delete
   them. The panel next to the map shows the properties of the selection.
7. **Layers** (`L`) hides, locks or fades the land, the decals, the rivers and roads, the objects, the
   landmarks, the flying things or the names. The **Ruler** (`R`) measures a route in the scale of the map.
8. Need more room? **Add canvas** (top bar, or the **+** handles on the edges of the map).
9. **Export** saves the whole map as an image. **Style** changes the theme, border, grid and coastline options.

Your work is saved automatically (the top bar shows *Saving…* / *Saved*).

### Shortcuts

| Key | Action | Key | Action |
|-----|--------|-----|--------|
| `V` | Select | `H` | Pan |
| `B` | Land & sea brush | `S` | Stamps and scatter brushes |
| `P` | Paths | `T` | Text |
| `E` | Eraser | `[` / `]` | Smaller / larger brush |
| `R` | Ruler | `L` | Layers panel |
| `Ctrl+Z` | Undo | `Ctrl+Y` or `Ctrl+Shift+Z` | Redo |
| `Ctrl+S` | Save now | `F` or `Home` | Show the whole map |
| `+` / `-` | Zoom | Mouse wheel | Zoom at the pointer |
| `Space`+drag, middle or right mouse | Pan with any tool | Two-finger pinch | Zoom (touch screens) |

With the **Select** tool: `Shift`+click adds to the selection, `Alt`+drag moves a copy, double-click
renames a name or adds/removes a point on a path, arrows nudge by 1 px (`Shift`: 10 px; a name on a
river slides along it), `Ctrl+D` duplicates, `Ctrl+A` selects everything that is not hidden or locked,
`PgUp` / `PgDn` bring to front / send to back, `Delete` removes, `Esc` clears the selection. With
several things selected, drag a corner of their box to scale them all about the opposite corner, or the
round handle above it to turn them about the middle (`Shift` snaps to 15°).

With the **Ruler** (`R`): click the corners of a route, then double-click or press `Enter` to finish;
`Backspace` takes back the last corner and `Esc` clears the line.

## Project layout

```text
WonderMap/
├── README.md  PLAN.md  TECH.md   Project docs (start here)
├── ASSETS.md                     A picture of every asset (generated: npm run assets)
├── STORY.md                      The lore of the Wonder (a legend, not documentation); the app shows it at #/story
├── Dockerfile  .dockerignore     Container image of the production build (see Docker above)
├── illustrations/                 ALL generated art: terrain, symbols, brushes, paths, labels, themes, frames, fonts
├── client/                       Vite + React app: editor UI, rendering engine, tools, document model
│   └── public/samples/           The example maps (.wondermap.json) and their pictures
├── server/                       Node.js + Express API (file storage) and static hosting of the build
├── e2e/                          Playwright end-to-end tests
├── tools/                        Dev helpers (asset catalog and example map generators, screenshot, art bounds check)
├── docs/assets/                  The pictures shown in ASSETS.md (generated)
├── docs/images/                  Screenshots used by this README (aldoria, home and editor-detail are in STORY.md too)
├── docs/story/                   The pictures shown in STORY.md (drawn by the app's own engine)
├── map_examples/                 Reference images for the target look (not used by the app)
└── prompts/                      The original project brief
```

[TECH.md](TECH.md) describes the architecture file by file.

## Adding art (for example, Sea Serpents)

All art is code in `illustrations/`, and the editor discovers it by folder, so new art needs **no**
changes anywhere else:

1. Create `illustrations/symbols/<category>/my-creature.ts` that default-exports `defineSymbol({ … })`.
2. Open `http://localhost:5173/#/gallery`: the new symbol is already there, and it appears in the
   editor's palette with a generated thumbnail.
3. Run `npm run assets` to add it to [ASSETS.md](ASSETS.md), and commit that file and `docs/assets/`
   with the new art. `npm test` fails until you do, so it cannot be forgotten.

The existing [sea serpents](illustrations/symbols/sea/sea-serpent.ts) are a ready-made starting
point. The complete guide (rules, helper functions, brushes, terrains, themes) is
[illustrations/README.md](illustrations/README.md).

## Adding an example map

The four story worlds are **not painted by hand**. Each one is a short TypeScript description (land,
biomes, scatters of symbols, towns, names, rivers and roads) in
[`client/src/devtools/samples/maps/`](client/src/devtools/samples/maps), which the
[`MapBuilder`](client/src/devtools/samples/MapBuilder.ts) turns into an ordinary `.wondermap.json`.
It uses seeded noise and no clock, so the same code always makes the same file.

1. Write `client/src/devtools/samples/maps/<name>.ts` with a function that creates a `MapBuilder`,
   describes the world and returns `builder.build()`. [`avatar.ts`](client/src/devtools/samples/maps/avatar.ts)
   is a good starting point.
2. Add it to [`devtools/samples/index.ts`](client/src/devtools/samples/index.ts) and add its card (name and one
   sentence) to [`pages/home/examples.ts`](client/src/pages/home/examples.ts), with the same `slug` in both.
3. Look at it while you work: `npm run samples -- preview <slug>` draws a picture into the temp folder and
   reports mistakes such as a town in the sea. `--crop x,y,w,h --scale 1` zooms in on one part and
   `--names` compares the width of every name with what the builder guessed.
4. `npm run samples` writes `client/public/samples/<slug>.wondermap.json` and its thumbnail
   `<slug>.jpg`. Commit both. `npm test` fails while a saved map differs from what its code makes, so
   it cannot be forgotten. Add the map to `GENERATED_EXAMPLES` in
   [`e2e/tests/library.spec.ts`](e2e/tests/library.spec.ts) too, so the browser tests open it.

The builder, the `preview` options and the tests are described in
[TECH.md §14.7](TECH.md#147-the-example-maps-npm-run-samples).

## Tests and quality checks

```bash
npm test             # Vitest: art catalog, editor logic, the example maps, the API, and that ASSETS.md is up to date
npm run typecheck    # tsc, strict, for every project
npm run lint         # oxlint (includes the React hooks rules)
npm run test:e2e     # real browser, production build, throw-away data folder
```

The end-to-end tests use the installed **Microsoft Edge** by default. Set `E2E_CHANNEL=chrome` for
Chrome, or `E2E_CHANNEL=chromium` after `npx playwright install chromium`. Details are in
[TECH.md](TECH.md#13-testing).

## Good to know

* **Storage.** Maps are JSON files in `server/data/maps/` (ignored by git; `/data/maps/` in the Docker
  image). Back that folder up, or use **Download project file** in the editor's **⋯** menu.
* **No login.** The server is built for one person on a trusted machine. If you ever expose it to a
  network, put it behind a reverse proxy that adds authentication.
* **Export runs in your browser.** Large maps at ×3 or ×4 can take a while and need memory; the
  dialog only offers sizes up to 64 megapixels.
* **Fonts** come from [`@fontsource`](https://fontsource.org/) packages (SIL Open Font License) and
  are bundled, so the app works offline.
* **Browsers.** Developed and tested with Chromium-based browsers (Microsoft Edge). Other modern
  browsers should work but are not covered by the automated tests.
* **`map_examples/`** holds the reference pictures that define the target style. The app does not
  read them.

## Documentation

| File | Contents |
|------|----------|
| [README.md](README.md) | This file: what WonderMap is and how to run and use it |
| [PLAN.md](PLAN.md) | What has been done, what is left, decisions, and the verification log |
| [TECH.md](TECH.md) | Architecture, data formats, rendering pipeline, API, testing and extension recipes |
| [ASSETS.md](ASSETS.md) | A picture of every terrain, symbol, brush, path, label style, font, theme and frame (generated, kept current by `npm run assets`) |
| [illustrations/README.md](illustrations/README.md) | How to create and change art |
| [prompts/initial.md](prompts/initial.md) | The original brief |
| [STORY.md](STORY.md) | The lore of the Wonder: old worlds, ancient magic, heroes and villains, told through the places and tools of the app. The app shows it as **The Legend** page (`#/story`) |

## License

Private project — all rights reserved by the repository owner. All artwork is generated by the code in
this repository.

The *Avatar: The Last Airbender*, *Game of Thrones*, *The Lord of the Rings* and *Harry Potter* example maps are
unofficial fan tributes. The worlds, places and names in them belong to their respective owners, and
WonderMap is not affiliated with or endorsed by them.
