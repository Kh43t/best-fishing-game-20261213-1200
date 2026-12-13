// Lantern Tide — entry point. Wires input, the game state machine and
// the painters into one requestAnimationFrame loop. With ?shot=<name>
// it instead renders a single frozen staged scene (see shots.js), which
// is how the entry screenshots are produced from the real game.

import { createGame, updateGame } from "./game.js";
import { drawScene } from "./render.js";
import { drawHud, drawTitle } from "./hud.js";
import { drawPanel } from "./panels.js";
import { initInput, input } from "./input.js";
import { stageShot, SHOT_NAMES } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
document.getElementById("stage").classList.add("ready");

const shotName = new URLSearchParams(window.location.search).get("shot");
const isShot = SHOT_NAMES.includes(shotName);

const world = createGame(isShot ? 20261213 : null);
// Inspection hook for smoke tests, only when explicitly requested.
if (new URLSearchParams(window.location.search).has("debug")) {
  window.__lanternTide = world;
}
initInput(canvas);

function draw() {
  drawScene(ctx, world);
  drawHud(ctx, world);
  drawPanel(ctx, world);
  drawTitle(ctx, world);
}

if (isShot) {
  stageShot(world, shotName);
  draw();
  // A second pass once layout settles, so headless captures are stable.
  requestAnimationFrame(draw);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    updateGame(world, dt);
    draw();
    input.endFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
