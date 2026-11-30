// Preloader registry.
// Every visual and audio asset the game uses is listed here so that
// me.loader.preload() can fetch them all asynchronously BEFORE the game starts
// (the same idea as Eloquent JavaScript Ch. 16's promise-based loading).
//
// Images: `src` is the full path (served from /public).
// Audio:  `src` is the folder; melonJS appends "<name>.<format>" using the
//         format passed to me.audio.init() in index.js ("wav").
const DataManifest = [
  // --- images ---
  { name: "tile",   type: "image", src: "data/img/tile.png" },
  { name: "player", type: "image", src: "data/img/player.png" },
  { name: "ghost",  type: "image", src: "data/img/ghost.png" },
  { name: "coin",   type: "image", src: "data/img/coin.png" },
  { name: "spikes", type: "image", src: "data/img/spikes.png" },

  // --- sound effects ---
  { name: "jump", type: "audio", src: "data/sfx/" },
  { name: "coin", type: "audio", src: "data/sfx/" },
  { name: "die",  type: "audio", src: "data/sfx/" },
  { name: "win",  type: "audio", src: "data/sfx/" },
];

export default DataManifest;
