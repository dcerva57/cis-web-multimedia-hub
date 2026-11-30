// Pac-Man — a 1:1 port of "Pacmann_fix.sb3" from Scratch to a plain HTML5 <canvas>.
//
// Everything is kept in SCRATCH COORDINATES (x: -240..240, y: -180..180, y up)
// so the numbers match the Scratch editor exactly. We only convert to canvas
// pixels when drawing. The game ticks at 30 Hz, Scratch's frame rate, so
// "move 4 steps" per tick feels the same speed as in Scratch.
//
// Each Scratch sprite/script is marked with a  // SCRATCH:  comment.
import { telemetry } from "../telemetry.js";

const STAGE_W = 480, STAGE_H = 360, TILE = 40;
const TICK = 1000 / 30;

// The "Maze" backdrop: 12 x 9 tiles of 40px. '#' = blue (#0000FF) wall.
const MAZE = [
  "############",
  "#....##....#",
  "#.##....##.#",
  "#.#..##..#.#",
  "#..........#",
  "#.#..##..#.#",
  "#.##....##.#",
  "#....##....#",
  "############",
];

// Costume shapes copied straight from the sprite SVGs (custom geometry via Path2D).
const PACMAN_PATH = new Path2D("M11,11 L20.53,5.5 A11,11 0 1,0 20.53,16.5 Z"); // centre 11,11
const GHOST_PATH = new Path2D("M0,30 L0,14 A15,14 0 0,1 30,14 L30,30 L25,25 L20,30 L15,25 L10,30 L5,25 Z"); // centre 15,15

// ---------- coordinate helpers ----------
const toCanvas = (x, y) => [x + STAGE_W / 2, STAGE_H / 2 - y];
const rad = (deg) => (deg * Math.PI) / 180;
// Scratch direction: 0 = up, 90 = right, 180 = down, -90 = left
const stepVec = (dir, n) => [Math.round(Math.sin(rad(dir)) * n), Math.round(Math.cos(rad(dir)) * n)];

function wallRect(c, r) {
  // A wall tile in Scratch coords: left, right, bottom, top
  const left = -240 + c * TILE, top = 180 - r * TILE;
  return { left, right: left + TILE, top, bottom: top - TILE };
}

// SCRATCH: <touching color #0000ff?> for a circle-shaped costume
function circleTouchesBlue(x, y, radius) {
  for (let r = 0; r < MAZE.length; r++) {
    for (let c = 0; c < MAZE[r].length; c++) {
      if (MAZE[r][c] !== "#") continue;
      const w = wallRect(c, r);
      const nx = Math.max(w.left, Math.min(x, w.right));
      const ny = Math.max(w.bottom, Math.min(y, w.top));
      if ((x - nx) ** 2 + (y - ny) ** 2 < radius * radius) return true;
    }
  }
  return false;
}

// SCRATCH: <touching color #0000ff?> for the square Ghost costume
function boxTouchesBlue(x, y, half) {
  for (let r = 0; r < MAZE.length; r++) {
    for (let c = 0; c < MAZE[r].length; c++) {
      if (MAZE[r][c] !== "#") continue;
      const w = wallRect(c, r);
      if (x + half > w.left && x - half < w.right && y + half > w.bottom && y - half < w.top) return true;
    }
  }
  return false;
}

const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); // SCRATCH: pick random a to b

export function startPacman(canvasId = "pacman", coordsId = "pacCoords") {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext("2d");
  const coordsEl = document.getElementById(coordsId);

  // Stage variables (SCRATCH: "for all sprites")
  const stage = { GAME_STATE: "READY", score: 0, total_pellets: 0, backdrop: "Maze", running: false };
  let pacman, blinky, pellets, readyTimer, endTimer;

  // ---------- input (SCRATCH: <key (arrow) pressed?>) ----------
  // Arrow keys work while the Pac-Man canvas has focus (click it first);
  // stopPropagation keeps them from also moving the melonJS player.
  // W A S D work any time.
  const held = new Set();
  const keyName = (e) => ({
    ArrowRight: "right", ArrowLeft: "left", ArrowUp: "up", ArrowDown: "down",
    d: "right", a: "left", w: "up", s: "down", D: "right", A: "left", W: "up", S: "down",
  })[e.key];
  canvas.addEventListener("keydown", (e) => {
    const k = keyName(e);
    if (k) { held.add(k); e.preventDefault(); e.stopPropagation(); }
  });
  canvas.addEventListener("keyup", (e) => {
    const k = keyName(e);
    if (k) { held.delete(k); e.stopPropagation(); }
  });
  window.addEventListener("keydown", (e) => { if ("wasdWASD".includes(e.key) && e.key.length === 1) held.add(keyName(e)); });
  window.addEventListener("keyup", (e) => { const k = keyName(e); if (k) held.delete(k); });
  canvas.addEventListener("blur", () => held.clear());

  // ---------- SCRATCH: when green flag clicked ----------
  function greenFlag() {
    // Stage
    stage.backdrop = "Maze";
    stage.GAME_STATE = "READY";
    stage.score = 0;
    readyTimer = 1000; // wait 1 seconds -> PLAYING
    endTimer = null;

    // Pellet: "make pellets" custom block — 9 rows x 12 cols, clone where not blue
    pellets = [];
    stage.total_pellets = 0;
    let pellet_y = 160;
    for (let row = 0; row < 9; row++) {
      let pellet_x = -220;
      for (let col = 0; col < 12; col++) {
        if (!circleTouchesBlue(pellet_x, pellet_y, 3)) {
          pellets.push({ x: pellet_x, y: pellet_y }); // create clone of myself
          stage.total_pellets += 1;
        }
        pellet_x += 40;
      }
      pellet_y -= 40;
    }

    // Pacman
    pacman = { x: -180, y: -120, direction: 90, visible: true };

    // Blinky
    blinky = {
      x: 20, y: 0, direction: 90, visible: true,
      ghost_direction: 90, directions: [0, 90, 180, -90],
    };
    stage.running = true;
  }

  // ---------- SCRATCH: Pacman "forever" body ----------
  function pacmanTick() {
    if (stage.GAME_STATE !== "PLAYING") return;
    const tryMove = (dir, dx, dy) => {
      pacman.direction = dir;                       // point in direction
      pacman.x += dx; pacman.y += dy;               // change x/y by 4
      if (circleTouchesBlue(pacman.x, pacman.y, 11)) { // if touching blue
        pacman.x -= dx; pacman.y -= dy;             // change x/y by -4
      }
    };
    // if-else chain: right beats left beats up beats down (same as the Scratch blocks)
    if (held.has("right")) tryMove(90, 4, 0);
    else if (held.has("left")) tryMove(-90, -4, 0);
    else if (held.has("up")) tryMove(0, 0, 4);
    else if (held.has("down")) tryMove(180, 0, -4);
  }

  // ---------- SCRATCH: Blinky custom block "choose direction" ----------
  // Sensor costume = a dot 20px in front of the ghost (radius 2.5).
  const sensorTouchesBlue = (dir) => {
    const [dx, dy] = stepVec(dir, 20);
    return circleTouchesBlue(blinky.x + dx, blinky.y + dy, 2.5);
  };
  function chooseDirection() {
    const reverse_dir = (blinky.ghost_direction + 180) % 360;
    let found = 0, tries = 0;
    while (!(found === 1 || tries > 20)) {
      const candidate = blinky.directions[randInt(1, 4) - 1];
      tries += 1;
      if ((candidate + 360) % 360 !== reverse_dir) {
        if (!sensorTouchesBlue(candidate)) {
          found = 1;
          blinky.ghost_direction = candidate;
        }
      }
    }
    if (found === 0) blinky.ghost_direction = reverse_dir;
    blinky.direction = blinky.ghost_direction;
  }

  // ---------- SCRATCH: Blinky "forever" body ----------
  function blinkyTick() {
    if (stage.GAME_STATE !== "PLAYING") return;
    // at an intersection grid point, 1-in-3 chance to pick a new direction
    const onGrid = (blinky.x + 220) % 40 === 0 && (blinky.y - 160) % 40 === 0;
    if (onGrid && randInt(1, 3) === 1) chooseDirection();

    blinky.direction = blinky.ghost_direction;
    if (sensorTouchesBlue(blinky.direction)) {
      chooseDirection();
    } else {
      const [dx, dy] = stepVec(blinky.direction, 4);  // move 4 steps
      blinky.x += dx; blinky.y += dy;
      if (boxTouchesBlue(blinky.x, blinky.y, 15)) { blinky.x -= dx; blinky.y -= dy; } // move -4 steps
    }

    // if touching Pacman -> GAME OVER
    const nx = Math.max(blinky.x - 15, Math.min(pacman.x, blinky.x + 15));
    const ny = Math.max(blinky.y - 15, Math.min(pacman.y, blinky.y + 15));
    if ((pacman.x - nx) ** 2 + (pacman.y - ny) ** 2 < 11 * 11) {
      stage.GAME_STATE = "GAME OVER";
      broadcastEndGame();
    }
  }

  // ---------- SCRATCH: Pellet clone — wait until touching Pacman ----------
  function pelletsTick() {
    pellets = pellets.filter((p) => {
      const touching = (p.x - pacman.x) ** 2 + (p.y - pacman.y) ** 2 < (11 + 3) ** 2;
      if (touching) stage.score += 1; // change score by 1, delete this clone
      return !touching;
    });
  }

  // ---------- SCRATCH: Stage — wait until score = total_pellets ----------
  function stageTick(ms) {
    if (stage.GAME_STATE === "READY") {
      readyTimer -= ms;
      if (readyTimer <= 0) stage.GAME_STATE = "PLAYING";
    }
    if (stage.total_pellets > 0 && stage.score === stage.total_pellets && stage.GAME_STATE === "PLAYING") {
      stage.GAME_STATE = "YOU WIN";
      broadcastEndGame();
    }
    if (endTimer !== null) {
      endTimer -= ms;
      if (endTimer <= 0) stage.running = false; // wait 0.5, stop all
    }
  }

  // ---------- SCRATCH: when I receive EndGame ----------
  function broadcastEndGame() {
    stage.backdrop = stage.GAME_STATE === "GAME OVER" ? "GameOver" : "YouWin";
    pacman.visible = false;
    blinky.visible = false;
    pellets = [];
    endTimer = 500;
  }

  // ---------- drawing ----------
  function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    if (stage.backdrop !== "Maze") {
      ctx.font = "bold 56px Helvetica, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = stage.backdrop === "GameOver" ? "#FF3030" : "#FFFF00";
      ctx.fillText(stage.backdrop === "GameOver" ? "GAME OVER" : "YOU WIN!", 240, 195);
      ctx.font = "14px monospace";
      ctx.fillStyle = "#9cf";
      ctx.fillText("Press R or click ▶ to play again", 240, 235);
      ctx.textAlign = "start";
      return;
    }

    ctx.fillStyle = "#0000FF";
    MAZE.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === "#") ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
    }));

    ctx.fillStyle = "#FFB8AE";
    for (const p of pellets) {
      const [px, py] = toCanvas(p.x, p.y);
      ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
    }

    if (pacman.visible) {
      const [px, py] = toCanvas(pacman.x, pacman.y);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rad(pacman.direction - 90)); // rotation style: all around
      ctx.translate(-11, -11);
      ctx.fillStyle = "#FFFF00"; ctx.fill(PACMAN_PATH);
      ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(12, 5.5, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    if (blinky.visible) {
      const [gx, gy] = toCanvas(blinky.x, blinky.y);
      ctx.save();
      ctx.translate(gx - 15, gy - 15); // rotation style: don't rotate
      ctx.fillStyle = "#FF0000"; ctx.fill(GHOST_PATH);
      ctx.fillStyle = "#FFF";
      for (const ex of [9, 21]) { ctx.beginPath(); ctx.arc(ex, 12, 4, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = "#000";
      for (const ex of [11, 23]) { ctx.beginPath(); ctx.arc(ex, 13, 2, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }

    // Variable monitors, like Scratch's top-left readouts
    ctx.font = "12px monospace";
    ctx.fillStyle = "#fff";
    ctx.fillText(`score ${stage.score}/${stage.total_pellets}   GAME_STATE ${stage.GAME_STATE}`, 46, 26);
    if (document.activeElement !== canvas) {
      ctx.fillStyle = "#9cf";
      ctx.fillText("click here for arrow keys (or use W A S D)", 46, 352);
    }
  }

  function report() {
    const [cx, cy] = toCanvas(pacman.x, pacman.y);
    const tile = [Math.floor(cx / TILE), Math.floor(cy / TILE)];
    coordsEl.textContent =
      `Pac-Man Scratch (${pacman.x}, ${pacman.y})  canvas px (${cx}, ${cy})  tile [${tile}]  dir ${pacman.direction}`;
    telemetry.canvas = [
      { name: "Pacman", x: pacman.x, y: pacman.y, state: `dir ${pacman.direction}` },
      { name: "Blinky", x: blinky.x, y: blinky.y, state: `dir ${blinky.ghost_direction}` },
      { name: "score / total", x: stage.score, y: stage.total_pellets, state: stage.GAME_STATE },
    ];
  }

  // ---------- main loop: fixed 30 Hz ticks, draw every animation frame ----------
  let last = performance.now(), acc = 0;
  function loop(now) {
    acc += Math.min(now - last, 250);
    last = now;
    while (acc >= TICK) {
      acc -= TICK;
      if (stage.running) {
        stageTick(TICK);
        pacmanTick();
        blinkyTick();
        pelletsTick();
      }
    }
    draw();
    report();
    requestAnimationFrame(loop);
  }

  // Green flag / stop controls
  window.addEventListener("keydown", (e) => { if (e.key === "r" || e.key === "R") greenFlag(); });
  document.getElementById("greenFlag")?.addEventListener("click", () => { greenFlag(); canvas.focus(); });
  document.getElementById("stopSign")?.addEventListener("click", () => { stage.running = false; });

  greenFlag();
  requestAnimationFrame(loop);

  // expose for debugging in the browser console
  return { stage, get pacman() { return pacman; }, get blinky() { return blinky; } };
}
