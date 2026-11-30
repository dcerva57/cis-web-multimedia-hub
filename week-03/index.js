import * as me from "melonjs";
import DataManifest from "./js/resources.js";
import TitleScreen from "./js/screens/title.js";
import PlayScreen from "./js/screens/play.js";
import { startPacman } from "./js/pacman/pacman.js";
import { startActorTable } from "./js/telemetry.js";

me.device.onReady(() => {
  // 1) Initialise the melonJS video system inside <div id="screen">.
  if (!me.video.init(640, 480, { parent: "screen", scale: 1.0 })) {
    alert("Your browser does not support HTML5 canvas.");
    return;
  }

  // 2) Audio: our sound files are .wav (see resources.js).
  me.audio.init("wav");

  // 3) Asynchronous asset loading: melonJS shows its loading bar, fetches every
  //    entry in DataManifest, then calls this callback once ALL have loaded.
  me.loader.preload(DataManifest, () => {
    // Register the two states of the app.
    me.state.set(me.state.MENU, new TitleScreen());
    me.state.set(me.state.PLAY, new PlayScreen());
    me.state.transition("fade", "#000000", 250);

    // Key bindings (arrows + space for the platformer; WASD is left for Pac-Man).
    me.input.bindKey(me.input.KEY.LEFT, "left");
    me.input.bindKey(me.input.KEY.RIGHT, "right");
    me.input.bindKey(me.input.KEY.UP, "jump");
    me.input.bindKey(me.input.KEY.SPACE, "jump");
    me.input.bindKey(me.input.KEY.ENTER, "enter", true);

    me.state.change(me.state.MENU);
  });

  // 4) Second renderer: the plain-canvas Pac-Man port, plus the live actor table.
  startPacman("pacman", "pacCoords");
  startActorTable("actorTable");
});
