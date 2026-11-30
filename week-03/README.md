# Week 3: Pac-Man Scratch, melonJS and Platformer

This app has two parts that run side by side on one page:

1. **A melonJS platformer** with two states: a title screen (`MENU`) and the game (`PLAY`). You collect every pellet and avoid ghosts and spikes.
2. **A Pac-Man port of `Pacmann_fix.sb3`** drawn on a plain HTML5 `<canvas>`. It uses the same maze, sprites, rules and coordinates as the Scratch project, and shows them live.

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
| Pac-Man | click the Pac-Man canvas, then use the arrow keys (W A S D also work). R or ▶ restarts |

## Project structure (melonJS boilerplate layout)

```
week-3/
├── index.html               # page with both canvases + actor table
├── package.json             # npm scripts: dev / build / preview
├── scratch/                 # original Pacmann_fix.sb3 + scripts.txt dump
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

## Scratch → JavaScript mapping (from `scratch/Pacmann_fix.sb3`)

The original project is in `scratch/Pacmann_fix.sb3`. A text dump of every block is in `scratch/scripts.txt`. The port in `src/js/pacman/pacman.js` keeps Scratch coordinates (x −240..240, y −180..180), so the numbers on the page match the Scratch editor exactly. It ticks at 30 Hz, the same rate as Scratch.

| Sprite | Scratch blocks | JavaScript |
|---|---|---|
| Stage | when flag clicked → GAME_STATE = READY, wait 1, PLAYING | `greenFlag()`, `stageTick()` |
| Stage | wait until score = total_pellets → YOU WIN, broadcast EndGame | `stageTick()` → `broadcastEndGame()` |
| Pellet | custom block: 9×12 loop, clone if not touching blue | loop in `greenFlag()` pushes into `pellets[]` |
| Pellet (clone) | wait until touching Pacman → score +1, delete clone | `pelletsTick()` |
| Pacman | forever: if right arrow → point 90, change x by 4, if touching blue change x by −4 … | `pacmanTick()` → `tryMove()` |
| Blinky | at grid point, pick random 1–3 = 1 → choose direction | `blinkyTick()` |
| Blinky | Sensor costume touching blue → choose direction, else move 4 | `sensorTouchesBlue()` + `chooseDirection()` |
| Blinky | touching Pacman → GAME OVER, broadcast EndGame | circle-vs-box test in `blinkyTick()` |
| All | when I receive EndGame → hide; stage switches backdrop, stop all | `broadcastEndGame()` |

The canvas tests for "touching color #0000ff" with geometry, using the wall tiles from the Maze backdrop. The Pac-Man and Ghost costumes are drawn from their original SVG path data with `Path2D`.

## Submitting

```bash
git add week-3
git commit -m "Week 3: melonJS platformer + Pac-Man canvas port"
git push
```

**Screencast (MP4).** Record the terminal running `npm install` and `npm run dev`, then the browser playing both games. You can use the OBS Studio, QuickTime, or Windows Game Bar (Win+Alt+R) screen recorder.
