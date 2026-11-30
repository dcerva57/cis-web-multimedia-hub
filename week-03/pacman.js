// Pac-Man, ported from the Scratch project to a plain HTML5 <canvas>.
// No engine here: every shape is drawn by hand with arcs and paths, and the
// game loop is requestAnimationFrame. Scratch equivalents are noted in comments.
import { telemetry } from "../telemetry.js";

const T = 20; // tile size in px
const MAZE = [
  "###############",
  "#......#......#",
  "#o##.#.#.#.##o#",
  "#.............#",
  "#.##.#####.##.#",
  "#....#...#....#",
  "####.#.#.#.####",
  "#......G......#",
  "####.#####.####",
  "#......#......#",
  "#.##.......##.#",
  "#o.#.#####.#.o#",
  "##.....P.....##",
  "#..##.###.##..#",
  "###############",
];

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0], none: [0, 0] };

export function startPacman(canvasId = "pacman", coordsId = "pacCoords") {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext("2d");
  const coordsEl = document.getElementById(coordsId);

  let grid, pac, ghost, score, lives, frame = 0;

  // Scratch: "when green flag clicked" -> reset everything
  function reset(full = true) {
    if (full) {
      grid = MAZE.map((r) => [...r]);
      score = 0;
      lives = 3;
    }
    pac = spawn("P", 90);
    ghost = spawn("G", 70);
    pac.dir = "left";
    ghost.dir = "up";
  }

  function spawn(ch, speed) {
    for (let y = 0; y < MAZE.length; y++) {
      const x = MAZE[y].indexOf(ch);
      if (x >= 0) {
        if (grid[y][x] === ch) grid[y][x] = " ";
        return { x: x * T + T / 2, y: y * T + T / 2, dir: "none", next: "none", speed };
      }
    }
  }

  const isWall = (cx, cy) => (grid[cy] && grid[cy][cx]) === "#" || cy < 0 || cy >= grid.length;
  const tileOf = (a) => [Math.floor(a.x / T), Math.floor(a.y / T)];
  const canGo = (a, d) => {
    const [cx, cy] = tileOf(a);
    return !isWall(cx + DIRS[d][0], cy + DIRS[d][1]);
  };

  // Scratch: "when [w/a/s/d] key pressed -> point in direction"
  const keyMap = { w: "up", s: "down", a: "left", d: "right" };
  window.addEventListener("keydown", (e) => {
    const d = keyMap[e.key.toLowerCase()];
    if (d) pac.next = d;
  });

  // Movement uses whole-pixel steps so actors land exactly on tile centres
  // (T is even, so centres are whole numbers). Scratch: "repeat (speed): move 1 steps".
  const opposite = { up: "down", down: "up", left: "right", right: "left", none: "none" };
  const atCenter = (a) => a.x % T === T / 2 && a.y % T === T / 2;

  function stepOnePixel(a, think) {
    if (atCenter(a)) {
      if (think) think();
      if (a.next !== "none" && canGo(a, a.next)) a.dir = a.next;
      if (!canGo(a, a.dir)) a.dir = "none"; // Scratch: "if touching wall, move back"
    } else if (a.next === opposite[a.dir] && a.dir !== "none") {
      a.dir = a.next;                       // reversing is allowed mid-corridor
    }
    a.x += DIRS[a.dir][0];
    a.y += DIRS[a.dir][1];
  }

  function move(a, dt, think) {
    a.acc = (a.acc || 0) + a.speed * dt;
    while (a.acc >= 1) {
      a.acc -= 1;
      stepOnePixel(a, think);
    }
  }

  // Ghost AI: at each junction pick the open direction (not reversing) closest to Pac-Man.
  function steerGhost() {
    const [cx, cy] = tileOf(ghost);
    let best = ghost.dir, bestDist = Infinity;
    for (const d of ["up", "left", "down", "right"]) {
      if (d === opposite[ghost.dir] || isWall(cx + DIRS[d][0], cy + DIRS[d][1])) continue;
      const nx = (cx + DIRS[d][0]) * T + T / 2, ny = (cy + DIRS[d][1]) * T + T / 2;
      const dist = (nx - pac.x) ** 2 + (ny - pac.y) ** 2;
      if (dist < bestDist) { bestDist = dist; best = d; }
    }
    if (bestDist === Infinity) best = opposite[ghost.dir]; // dead end
    ghost.next = best;
  }

  function update(dt) {
    move(pac, dt);
    move(ghost, dt, steerGhost);

    // Scratch: "if touching pellet -> change score by 1, hide pellet"
    const [cx, cy] = tileOf(pac);
    const cell = grid[cy][cx];
    if (cell === "." || cell === "o") {
      score += cell === "o" ? 50 : 10;
      grid[cy][cx] = " ";
    }

    // Scratch: "if touching Ghost -> change lives by -1"
    if (Math.hypot(pac.x - ghost.x, pac.y - ghost.y) < T * 0.7) {
      lives--;
      if (lives <= 0) reset(true);
      else reset(false);
    }
    if (!grid.some((r) => r.includes(".") || r.includes("o"))) reset(true);
  }

  // ---------- drawing: custom geometries ----------
  function drawMaze() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < grid[y].length; x++) {
        const c = grid[y][x];
        if (c === "#") {
          ctx.strokeStyle = "#2121de";
          ctx.lineWidth = 2;
          ctx.strokeRect(x * T + 3, y * T + 3, T - 6, T - 6);
        } else if (c === "." || c === "o") {
          ctx.fillStyle = "#ffb897";
          ctx.beginPath();
          ctx.arc(x * T + T / 2, y * T + T / 2, c === "o" ? 5 : 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawPac() {
    const angles = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2, none: 0 };
    const mouth = pac.dir === "none" ? 0.2 : 0.05 + 0.3 * Math.abs(Math.sin(frame * 0.25));
    const a = angles[pac.dir];
    ctx.fillStyle = "#ffd600";
    ctx.beginPath();
    ctx.moveTo(pac.x, pac.y);
    ctx.arc(pac.x, pac.y, T / 2 - 1, a + mouth * Math.PI, a - mouth * Math.PI + Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  }

  function drawGhost() {
    const { x, y } = ghost, r = T / 2 - 1;
    ctx.fillStyle = "#ff0000";
    ctx.beginPath();
    ctx.arc(x, y - 2, r, Math.PI, 0);          // dome
    ctx.lineTo(x + r, y + r);
    for (let i = 0; i < 4; i++) {               // wavy skirt
      const wx = x + r - (i + 0.5) * (r / 2);
      ctx.lineTo(wx, y + r - (i % 2 ? 0 : 4));
    }
    ctx.lineTo(x - r, y + r);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff";                     // eyes
    for (const ex of [-4, 4]) {
      ctx.beginPath(); ctx.arc(x + ex, y - 3, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#2121de";
    const [dx, dy] = DIRS[ghost.dir];
    for (const ex of [-4, 4]) {
      ctx.beginPath(); ctx.arc(x + ex + dx * 1.5, y - 3 + dy * 1.5, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawHud() {
    ctx.fillStyle = "#fff";
    ctx.font = "12px monospace";
    ctx.fillText(`SCORE ${score}`, 4, canvas.height - 4);
    ctx.fillText(`LIVES ${"●".repeat(lives)}`, canvas.width - 80, canvas.height - 4);
  }

  // ---------- loop ----------
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(now - last, 50) / 1000;
    last = now;
    frame++;
    update(dt);
    drawMaze();
    drawPac();
    drawGhost();
    drawHud();

    const [pcx, pcy] = tileOf(pac);
    coordsEl.textContent =
      `Pac-Man px (${Math.round(pac.x)}, ${Math.round(pac.y)})  tile [${pcx}, ${pcy}]  dir ${pac.dir}`;
    telemetry.canvas = [
      { name: "pac-man", x: pac.x, y: pac.y, state: pac.dir },
      { name: "blinky", x: ghost.x, y: ghost.y, state: ghost.dir },
      { name: "score", x: score, y: lives, state: "x=score y=lives" },
    ];
    requestAnimationFrame(loop);
  }

  reset(true);
  requestAnimationFrame(loop);
}
