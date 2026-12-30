# My Country Bharat(INDIA) & Its Cultures

A single-page 3D journey: the Big Bang, the solar system, Earth, then a satellite relief map of India whose states and districts lift under the mouse. Each state opens on its own textile with 3D monuments, animals and dolls, its districts, and an information panel.

## Run it

You need Node.js 20.19 or newer.

```bash
npm install
npm run dev      # open the address it prints
npm run build    # writes the finished site to dist/
npm run preview  # serves dist/ to check it
```

`dist/` uses relative paths, so it can go on any static host or in a subfolder.

Add `?start=india` or `?start=solar` to the address to skip the intro while you work.

## Built with

React, Vite, three.js through React Three Fiber and drei, Framer Motion for the interface, GSAP for camera flights, Zustand for state, and postprocessing for glow.

## Where things are

| Path                                             | What it holds                                                                                                              |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `src/scene/journey.js`                           | The story: timings, captions and camera flights between stages                                                             |
| `src/scene/BigBang.jsx`, `Solar.jsx`, `Wake.jsx` | Particles, Sun, planets, Earth; the Sun's flight with the planets' spiral paths                                            |
| `src/scene/IndiaStage.jsx`, `StateStage.jsx`     | The country map and the open state                                                                                         |
| `src/scene/mapMaterial.js`                       | Terrain, snow, seasons, night lights and lifting, all on the GPU                                                           |
| `src/scene/models/`                              | The 3D objects, written in code. `kit.js` is the modelling kit                                                             |
| `src/data/states/`                               | Text and object placement for all 36 states and union territories                                                          |
| `src/data/life/`                                 | Dances, martial arts, kingdoms, crops, instruments, rivers and people for every state; also the eras of the Kingdoms map   |
| `src/lib/photos.js`                              | Finds the photos of a state, district or place, and filters them by their words. `LOOK` corrects names for the Google link |
| `src/data/articles.js`                           | The Wikipedia article and Wikimedia category of every place to visit, matched by hand. Change a source here                |
| `src/lib/people.js`, `people.worker.js`          | Looks at each photo and leaves out those with people. `level()` holds the limits                                           |
| `public/models/`                                 | The model for that check, YOLOX-Nano, with its licence                                                                     |
| `src/data/homes.js`                              | Old homes of every state: house types, building steps, materials, and the old names and first people (`HOMES`, `ORIGINS`)  |
| `src/data/themes.js`                             | What the labels on the India map can show                                                                                  |
| `src/data/references.js`, `references2.js`       | What the References window shows                                                                                           |
| `src/ui/Native.jsx`                              | Measures each native script so that it never touches the text around it                                                    |
| `src/scene/zoom.js`                              | Wheel, trackpad and pinch zoom                                                                                             |
| `src/scene/warm.js`                              | Builds shaders and uploads textures during the intro                                                                       |
| `src/ui/`                                        | Panels, buttons and labels                                                                                                 |
| `public/geo/`                                    | Baked boundaries, census figures and district products                                                                     |
| `tools/`                                         | The Python scripts that made `public/geo` and `public/tex`                                                                 |
| `dev/models.html`                                | A gallery of every 3D object: `npm run dev`, then open `/dev/models.html`                                                  |

## Change the content

Open the state's file in `src/data/states/`. Each entry has short keys, for example `food`, `places`, `dress`, `hist`. To add a 3D object, add a line to `m`:

```js
["tiger", 76.45, 26.0, "Ranthambore tiger", "wild"];
// model, longitude, latitude, label, panel section it opens
```

Model names are the function names in `src/scene/models/`. If you add text in an Indian script, use full font files in `public/fonts`: the ones included hold only the letters the app uses now.

Dances, martial arts and crops live in `src/data/life/`. Their 3D objects use three models: `dancer`, `fighter` and `basket`. The comment at the top of `south.js` explains the keys.

Photos: the **Photos** buttons open a panel at the side with pictures from Wikimedia Commons, and from there Google Images opens in a window beside this one. Google does not let other sites show its results inside their pages. Where outside pictures are blocked, the buttons open Google Images in a new tab.

The pictures come from each place's own Wikipedia article and Wikimedia category, not from a search by name. Every picture is then looked at in the visitor's browser, and those with people in them are left out. That check loads about 18 MB (7 MB if your host compresses files) the first time someone opens photos, and nothing before that. No picture is sent anywhere.

The content looks back on purpose: nothing built, founded or born after about 1900 is shown, and each history starts with the earliest trace of people. Census figures are the exception, because the district maps need them.

## How it stays fast

- All map shaders are built during the intro against the same lights and target they will use, so the dive to India does not stall. If you add a material to the map scenes, register it with `prewarm()`.
- Every quality level draws through the same pipeline, so a slow device can step down without rebuilding shaders. Add `?q=high`, `?q=mid` or `?q=low` to the address to fix one.
- The ground is levelled under each 3D object in the vertex shader, and each object rides on the highest district it touches.
- The pointer meets simple invisible cylinders instead of the detailed models.

- All 745 districts are one mesh and one draw call. Lifting is a small texture that the GPU reads, not 745 moving objects.
- Each 3D object is merged into one mesh with colours stored per vertex.
- All state files download in the background, two at a time, once the India map is up (`fetchAll` in `src/lib/geo.js`; skipped when the browser asks to save data). They are unpacked only when a state is hovered or opened.
- Opening a state never empties the stage: India stays until the state's own map reports `ready`, the 3D objects are built one by one after the map, and slow lines show "Opening ...". A failed download is tried twice more before a message appears.
- The clouds on the globe are a real satellite picture (`tools/clouds.py`: EUMETSAT composite, NASA towards the poles; `tex/earth_clouds.webp`, with a sharper `tex/india_clouds.webp`). The shader in `Solar.jsx` lights them from the Sun, drops their shadow on the ground and adds small billows from `grain.js` when the camera is near. `uClear` opens the sky over India on approach. The texture must stay on repeat wrapping, because the clouds drift.
- `goEarth` in `src/scene/journey.js` moves Earth along its orbit so that its sunlit side faces the camera from wherever the visitor is, then flies straight at it with India upright in the middle (`facing`).
- Shadows are redrawn only when something moves.
- The cloth under each state is one tile from `src/lib/pattern.js`, repeated. New motifs must fit the 256-unit tile exactly, or be listed in `wrap`, or a seam shows across the background.
- No flicker near Earth: a shader must never hand `pow()` a negative number. The result is not a number, and the glow would spread that one pixel over the whole screen. `guard()` in `Experience.jsx` stops such a pixel, and `Steady` redraws at once when the resolution changes.
- If the frame rate falls below 30, the app lowers resolution first, then turns off glow and smoothing, and redraws shadows only when things have settled.

## Data notes

- District figures come from the 2011 census, the last one completed. Districts created later show the figures of the district they were carved from, and say so.
- External boundaries follow the depiction of the Government of India. The map shows 745 districts; states have created more since the source maps were drawn.
- Lakshadweep's islands are enlarged. The parts of Puducherry and of Dadra and Nagar Haveli and Daman and Diu are moved together, because they lie far apart.
- Mountain heights are exaggerated. Planet sizes and distances are compressed.
- The state write-ups are short summaries from general reference knowledge and have not been checked line by line. Please confirm anything important.
- District pages load a summary from Wikipedia when the site is online.

The References window in the app lists every source with its licence.

## Licence

The code and text are under the [MIT licence](LICENSE), © 2026 neel-turbo. Maps, textures, fonts and the photo-check model belong to their makers and keep their own terms, listed in [THIRD-PARTY.md](THIRD-PARTY.md).
