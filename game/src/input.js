// CALDERA CATCH — keyboard and mouse, polled once per frame.
// Held state drives charging and reeling; pressed-this-frame drives
// hooks, counters and menus.

const TRACKED = new Set([
  "Space", "Enter", "KeyA", "KeyD", "ArrowLeft", "ArrowRight",
  "KeyL", "KeyB", "KeyP", "KeyR", "KeyM", "KeyQ", "Escape",
  "Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7",
]);

export const input = {
  keys: new Set(),
  pressedSet: new Set(),
  mouse: { x: 0, y: 0, down: false, pressed: false, released: false },

  down(code) {
    return this.keys.has(code);
  },
  pressed(code) {
    return this.pressedSet.has(code);
  },
  actionHeld() {
    return this.keys.has("Space") || this.mouse.down;
  },
  actionPressed() {
    return this.pressedSet.has("Space") || this.mouse.pressed;
  },
  actionReleased() {
    return this.pressedSet.has("SpaceUp") || this.mouse.released;
  },
  endFrame() {
    this.pressedSet.clear();
    this.mouse.pressed = false;
    this.mouse.released = false;
  },
};

export function initInput(canvas) {
  window.addEventListener("keydown", (event) => {
    if (!TRACKED.has(event.code)) return;
    event.preventDefault();
    if (!event.repeat) {
      input.keys.add(event.code);
      input.pressedSet.add(event.code);
    }
  });
  window.addEventListener("keyup", (event) => {
    if (!TRACKED.has(event.code)) return;
    event.preventDefault();
    input.keys.delete(event.code);
    if (event.code === "Space") input.pressedSet.add("SpaceUp");
  });
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  };
  canvas.addEventListener("pointermove", toCanvas);
  canvas.addEventListener("pointerdown", (event) => {
    toCanvas(event);
    input.mouse.down = true;
    input.mouse.pressed = true;
  });
  window.addEventListener("pointerup", () => {
    if (input.mouse.down) input.mouse.released = true;
    input.mouse.down = false;
  });
  canvas.addEventListener("touchstart", (event) => event.preventDefault(), { passive: false });
}
