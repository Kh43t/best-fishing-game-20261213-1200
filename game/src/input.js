// Lantern Tide — keyboard and mouse, polled once per frame.
// `down` answers "is it held right now" (charging, reeling);
// `pressed` answers "did it go down this frame" (hook, menus).
// The main loop clears `pressed` after every update.

import { VIEW } from "./config.js";
import { initAudio } from "./audio.js";

export const input = {
  keys: new Set(),
  pressedSet: new Set(),
  mouse: { x: 820, y: 300, down: false, pressed: false, released: false },
  down(code) { return this.keys.has(code); },
  pressed(code) { return this.pressedSet.has(code); },
  actionHeld() { return this.keys.has("Space") || this.mouse.down; },
  actionPressed() { return this.pressedSet.has("Space") || this.mouse.pressed; },
  actionReleased() { return this.pressedSet.has("SpaceUp") || this.mouse.released; },
  endFrame() {
    this.pressedSet.clear();
    this.mouse.pressed = false;
    this.mouse.released = false;
  },
};

const GAME_KEYS = new Set([
  "Space", "Enter", "KeyA", "KeyD", "ArrowLeft", "ArrowRight",
  "KeyL", "KeyB", "KeyP", "KeyR", "KeyM", "KeyQ", "Escape",
  "Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7",
]);

export function initInput(canvas) {
  window.addEventListener("keydown", (event) => {
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    initAudio();
    if (!event.repeat) {
      input.keys.add(event.code);
      input.pressedSet.add(event.code);
    }
  });
  window.addEventListener("keyup", (event) => {
    input.keys.delete(event.code);
    if (event.code === "Space") input.pressedSet.add("SpaceUp");
  });
  window.addEventListener("blur", () => {
    input.keys.clear();
    input.mouse.down = false;
  });

  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  };

  canvas.addEventListener("pointermove", (event) => {
    const p = toCanvas(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener("pointerdown", (event) => {
    initAudio();
    const p = toCanvas(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.pressed = true;
    canvas.setPointerCapture?.(event.pointerId);
  });
  const release = () => {
    if (input.mouse.down) input.mouse.released = true;
    input.mouse.down = false;
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
}
