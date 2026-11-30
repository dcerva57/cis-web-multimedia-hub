// Actor logic (pure state, no drawing) — mirrors the Eloquent JS Ch. 16 design:
// each actor has a position, a size, and an update(dt, state, keys) method.
// melonJS sprites are only the *view*; the PlayScreen copies x/y onto them.
import { touches, overlap } from "../level.js";

const GRAVITY = 1500;   // px / s^2
const RUN_SPEED = 200;  // px / s
const JUMP_SPEED = 620; // px / s

export class Player {
  constructor(x, y) {
    this.type = "player";
    this.x = x + 4; this.y = y + 4;
    this.w = 24; this.h = 28;
    this.vy = 0;
    this.facing = 1;
    this.onGround = false;
  }

  update(dt, state, keys) {
    const level = state.level;

    // Horizontal movement: move, but cancel if we'd end up inside a wall.
    let vx = 0;
    if (keys.left) vx -= RUN_SPEED;
    if (keys.right) vx += RUN_SPEED;
    if (vx !== 0) this.facing = Math.sign(vx);
    const newX = this.x + vx * dt;
    if (!touches(level, newX, this.y, this.w, this.h, "wall")) this.x = newX;

    // Vertical movement: gravity, then jump only when standing on something.
    this.vy += GRAVITY * dt;
    const newY = this.y + this.vy * dt;
    if (!touches(level, this.x, newY, this.w, this.h, "wall")) {
      this.y = newY;
      this.onGround = false;
    } else {
      const landing = this.vy > 0;
      this.vy = 0;
      this.onGround = landing;
      if (landing && keys.jump) {
        this.vy = -JUMP_SPEED;
        this.onGround = false;
        state.events.push("jump");
      }
    }

    if (touches(level, this.x, this.y, this.w, this.h, "spikes")) state.status = "lost";
  }

  get label() { return this.onGround ? "ground" : this.vy < 0 ? "jumping" : "falling"; }
}

export class Coin {
  constructor(x, y) {
    this.type = "coin";
    this.baseY = y + 8;
    this.x = x + 8; this.y = this.baseY;
    this.w = 16; this.h = 16;
    this.wobble = Math.random() * Math.PI * 2;
    this.collected = false;
  }
  update(dt) {
    this.wobble += dt * 6;
    this.y = this.baseY + Math.sin(this.wobble) * 3;
  }
  get label() { return this.collected ? "collected" : "idle"; }
}

export class Ghost {
  constructor(x, y) {
    this.type = "ghost";
    this.x = x + 2; this.y = y + 4;
    this.w = 28; this.h = 28;
    this.speed = 90;
    this.dir = 1;
  }
  update(dt, state) {
    const level = state.level;
    const newX = this.x + this.dir * this.speed * dt;
    // Turn around at walls, or at a ledge (no ground under the leading edge).
    const aheadX = this.dir > 0 ? newX + this.w : newX - 1;
    const hitsWall = touches(level, newX, this.y, this.w, this.h, "wall");
    const groundAhead = touches(level, aheadX, this.y + this.h + 1, 1, 1, "wall");
    if (hitsWall || !groundAhead) this.dir = -this.dir;
    else this.x = newX;
  }
  get label() { return this.dir > 0 ? "patrol →" : "patrol ←"; }
}

export const actorTypes = { player: Player, coin: Coin, ghost: Ghost };

// The whole game state for one frame.
export class State {
  constructor(level, actors, status = "playing") {
    this.level = level;
    this.actors = actors;
    this.status = status;
    this.score = 0;
    this.events = [];
  }
  static start(level) {
    const actors = level.actors.map((a) => new actorTypes[a.type](a.x, a.y));
    return new State(level, actors);
  }
  get player() { return this.actors.find((a) => a.type === "player"); }

  update(dt, keys) {
    this.events = [];
    for (const actor of this.actors) {
      if (actor.collected) continue;
      actor.update(dt, this, keys);
    }
    if (this.status !== "playing") return;

    const player = this.player;
    for (const actor of this.actors) {
      if (actor === player || actor.collected || !overlap(actor, player)) continue;
      if (actor.type === "coin") {
        actor.collected = true;
        this.score += 10;
        this.events.push("coin");
      } else if (actor.type === "ghost") {
        this.status = "lost";
      }
    }
    if (this.actors.every((a) => a.type !== "coin" || a.collected)) this.status = "won";
  }
}
