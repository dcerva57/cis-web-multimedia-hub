import * as me from "melonjs";

// Small helper renderable that watches for Enter and switches state.
class StartListener extends me.Renderable {
  constructor() {
    super(0, 0, 1, 1);
    this.alwaysUpdate = true;
  }
  update() {
    if (me.input.isKeyPressed("enter")) me.state.change(me.state.PLAY);
    return false;
  }
  draw() {}
}

// State 1 of the dual-state app: the title / menu screen.
export default class TitleScreen extends me.Stage {
  onResetEvent() {
    const w = me.game.viewport.width;
    const h = me.game.viewport.height;
    me.game.world.addChild(new me.ColorLayer("bg", "#101030"), 0);

    const title = new me.Text(w / 2, h / 2 - 60, {
      font: "Arial", size: 36, fillStyle: "#ffd600", textAlign: "center",
      text: "PAC-PLATFORMER",
    });
    const sub = new me.Text(w / 2, h / 2, {
      font: "Arial", size: 18, fillStyle: "#ffffff", textAlign: "center",
      text: "Collect every pellet. Avoid ghosts and spikes.",
    });
    const start = new me.Text(w / 2, h / 2 + 50, {
      font: "Arial", size: 20, fillStyle: "#9cf", textAlign: "center",
      text: "Press ENTER to start",
    });
    me.game.world.addChild(title, 10);
    me.game.world.addChild(sub, 10);
    me.game.world.addChild(start, 10);
    me.game.world.addChild(new StartListener(), 1);
  }
}
