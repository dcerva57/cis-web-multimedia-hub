// Level plan in the style of Eloquent JavaScript Ch. 16:
// each character is one 32x32 grid cell.
//   #  ground / wall        o  coin
//   @  player start         x  ghost (patrols left/right)
//   ^  spikes (deadly)      .  empty
export const TILE = 32;

export const LEVEL_PLAN = `
########################################
#......................................#
#......................................#
#..............o.o.o...................#
#.............######.........o.o.......#
#.....o.o..............x.....#####.....#
#....#####..........#######............#
#..................................o...#
#..........o.o.............o......###..#
#.........#####...........###..........#
#..@................x..................#
#.......o..........######..............#
#######....#####.............o.o.o..x..#
#######^^^^#####^^^^^^^^^#############.#
########################################
`;

// Actor table: which character becomes which kind of actor.
export const actorChars = { "@": "player", "o": "coin", "x": "ghost" };

// Parse the plan into a background grid + list of actors.
export function parseLevel(plan = LEVEL_PLAN) {
  const rows = plan.trim().split("\n").map((l) => [...l]);
  const height = rows.length;
  const width = rows[0].length;
  const actors = [];
  const grid = rows.map((row, y) =>
    row.map((ch, x) => {
      const type = actorChars[ch];
      if (type) {
        actors.push({ type, x: x * TILE, y: y * TILE });
        return "empty";
      }
      if (ch === "#") return "wall";
      if (ch === "^") return "spikes";
      return "empty";
    })
  );
  return { width, height, grid, actors };
}

// Does an axis-aligned box overlap any grid cell of `type`?
// (Same algorithm as Level.prototype.touches in Eloquent JS.)
export function touches(level, x, y, w, h, type) {
  const xStart = Math.floor(x / TILE);
  const xEnd = Math.ceil((x + w) / TILE);
  const yStart = Math.floor(y / TILE);
  const yEnd = Math.ceil((y + h) / TILE);
  for (let gy = yStart; gy < yEnd; gy++) {
    for (let gx = xStart; gx < xEnd; gx++) {
      const outside = gx < 0 || gx >= level.width || gy < 0 || gy >= level.height;
      const here = outside ? "wall" : level.grid[gy][gx];
      if (here === type) return true;
    }
  }
  return false;
}

export function overlap(a, b) {
  return a.x + a.w > b.x && a.x < b.x + b.w && a.y + a.h > b.y && a.y < b.y + b.h;
}
