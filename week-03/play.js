import * as me from "melonjs";
import { parseLevel, TILE } from "../level.js";
import { State } from "../actors/actors.js";
import { telemetry } from "../telemetry.js";

let deaths = 0;

// Drives the game every frame: reads keys, steps the State, then syncs sprites.
class GameController extends me.Renderable {
  constructor(state, views, hud) {
    super(0, 0, 1, 1);
    this.alwaysUpdate = true;
    this.state = state;
    this.views = views; // Map(actor -> me.Sprite)
    this.hud = hud;
    this.endTimer = 0;
  }

  update(dt) {
    const step = Math.min(dt, 50) / 1000; // ms -> s, clamped like Eloquent JS
    const state = this.state;

    if (state.status === "playing") {
      state.update(step, {
        left: me.input.isKeyPressed("left"),
        right: me.input.isKeyPressed("right"),
        jump: me.input.isKeyPressed("jump"),
      });
      for (const e of state.events) me.audio.play(e);
      if (state.status === "lost") { deaths++; me.audio.play("die"); }
      if (state.status === "won") me.audio.play("win");
    } else {
      this.endTimer += dt;
      if (state.status === "lost" && this.endTimer > 1000) me.state.change(me.state.PLAY);
      if (state.status === "won" && me.input.isKeyPressed("enter")) me.state.change(me.state.MENU);
    }

    // Sync the view (sprites) with the model (actors).
    for (const [actor, sprite] of this.views) {
      sprite.pos.x = actor.x;
      sprite.pos.y = actor.y;
      if (actor.type === "coin" && actor.collected) sprite.setOpacity(0);
      if (actor.type === "player") sprite.flipX(actor.facing < 0);
      if (actor.type === "ghost") sprite.flipX(actor.dir < 0);
    }

    // HUD + shared coordinate table.
    const p = state.player;
    let msg = `Score ${state.score}   Deaths ${deaths}   Player (${Math.round(p.x)}, ${Math.round(p.y)})`;
    if (state.status === "lost") msg = "Ouch! Restarting...";
    if (state.status === "won") msg = `YOU WIN! Score ${state.score} — press ENTER`;
    this.hud.setText(msg);

    telemetry.melon = state.actors
      .filter((a) => a.type !== "coin") // keep the table short: player + ghosts
      .map((a, i) => ({ name: a.type === "ghost" ? `ghost ${i}` : a.type, x: a.x, y: a.y, state: a.label }));
    const left = state.actors.filter((a) => a.type === "coin" && !a.collected).length;
    telemetry.melon.push({ name: "coins left", x: left, y: 0, state: state.status });
    return true;
  }

  draw() {}
}

// State 2 of the dual-state app: gameplay.
export default class PlayScreen extends me.Stage {
  onResetEvent() {
    const level = parseLevel();
    const state = State.start(level);
    const anchor = new me.Vector2d(0, 0);

    me.game.world.addChild(new me.ColorLayer("bg", "#0b0b2a"), 0);

    // Background tiles (walls and spikes).
    level.grid.forEach((row, y) =>
      row.forEach((cell, x) => {
        if (cell === "empty") return;
        const image = cell === "wall" ? "tile" : "spikes";
        me.game.world.addChild(new me.Sprite(x * TILE, y * TILE, { image, anchorPoint: anchor }), 1);
      })
    );

    // One sprite per actor.
    const views = new Map();
    for (const actor of state.actors) {
      const sprite = new me.Sprite(actor.x, actor.y, { image: actor.type, anchorPoint: anchor });
      views.set(actor, sprite);
      me.game.world.addChild(sprite, actor.type === "player" ? 5 : 4);
    }

    // HUD text pinned to the screen.
    const hud = new me.Text(10, 10, { font: "Arial", size: 16, fillStyle: "#ffffff", text: "" });
    hud.floating = true;
    me.game.world.addChild(hud, 20);

    me.game.world.addChild(new GameController(state, views, hud), 2);

    // Camera follows the player inside the level bounds.
    me.game.viewport.setBounds(0, 0, level.width * TILE, level.height * TILE);
    me.game.viewport.follow(views.get(state.player), me.game.viewport.AXIS.BOTH);
  }

  onDestroyEvent() {
    telemetry.melon = [];
  }
}
