# Week 3: Pac-Man Scratch, melonJS and Platformer

This app has two parts that run side by side on one page:

1. **A melonJS platformer** with two states: a title screen (`MENU`) and the game (`PLAY`). You collect every pellet and avoid ghosts and spikes.
2. **A Pac-Man port from Scratch** drawn on a plain HTML5 `<canvas>`. Every shape is drawn by hand with `arc`, `lineTo` and `strokeRect`. It shows live coordinates.

A shared **actor state table** sits next to them. It lists live x/y values from both renderers.

## Run it locally

You need Node.js 18 or newer.

```bash
cd week-3
npm install        # installs melonjs + vite into node_modules/
npm run dev        # starts the Vite dev server
```

Then open the URL that Vite prints, usually http://localhost:5173.

| Game | Controls |
|---|---|
| Platformer | ← → to move, ↑ or Space to jump, Enter to start or continue |
| Pac-Man | W A S D |

## Project structure (melonJS boilerplate layout)

```
week-3/
├── index.html               # page with both canvases + actor table
├── package.json             # npm scripts: dev / build / preview
├── public/data/
│   ├── img/                 # tile, player, ghost, coin, spikes (.png)
│   └── sfx/                 # jump, coin, die, win (.wav)
└── src/
    ├── index.js             # boot: video.init → audio.init → loader.preload → states
    └── js/
        ├── resources.js     # PRELOADER REGISTRY (all images + audio)
        ├── level.js         # level plan string + parser + touches()  (Eloquent JS Ch.16)
        ├── telemetry.js     # shared actor state table
        ├── actors/actors.js # Player, Coin, Ghost, State classes
        ├── screens/title.js # state 1: menu
        ├── screens/play.js  # state 2: gameplay (sprites synced from State)
        └── pacman/pacman.js # Pac-Man port on a plain 2D canvas
```

## How this meets the technical specifications

- **Workspace config.** The folder uses the melonJS ES6 boilerplate layout: Vite, `src/index.js` as the entry point, and assets in `public/data`.
- **Local hosting.** Run `npm install`, then `npm run dev`.
- **Dual rendering.** The melonJS canvas (`#screen`) and the plain-canvas Pac-Man (`#pacman`) render side by side. Both show coordinates: the melonJS HUD shows the player's position, the Pac-Man canvas shows pixel and tile values under it, and the shared table shows both.
- **Preloader registry.** `resources.js` lists every image and sound. `me.loader.preload()` loads them asynchronously, and the game starts only in the callback.

## Links to Eloquent JavaScript Ch. 16

- `LEVEL_PLAN` is a string grid. `parseLevel()` turns it into a background grid and an actor list using the `actorChars` table.
- The `State` class holds `level`, `actors` and `status`, and `update()` returns the next frame's state.
- `touches()` is the same grid-overlap test as the book's `Level.prototype.touches`.
- The player physics follow the book's approach: move along one axis, cancel the move if it hits a wall, and jump only when blocked from below.

## Scratch → JavaScript mapping (Pac-Man)

| Scratch block | JavaScript |
|---|---|
| when green flag clicked | `reset(true)` |
| forever | `requestAnimationFrame(loop)` |
| when [key] pressed → point in direction | `keydown` listener sets `pac.next` |
| move (n) steps | `move()` → whole-pixel `stepOnePixel()` |
| if touching wall → move back | `if (!canGo(a, a.dir)) a.dir = "none"` |
| if touching pellet → change score | `grid[cy][cx] = " "; score += 10` |
| if touching Ghost → change lives by -1 | distance check → `lives--` |

## Submitting

```bash
git add week-3
git commit -m "Week 3: melonJS platformer + Pac-Man canvas port"
git push
```

**Screencast (MP4).** Record the terminal running `npm install` and `npm run dev`, then the browser playing both games. You can use the OBS Studio, QuickTime, or Windows Game Bar (Win+Alt+R) screen recorder.
