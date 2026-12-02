// input.js — keyboard + mouse state for the flame.
// The mouse steers by position (the flame leans after the pointer); the
// arrows/WASD steer by velocity and take over while a key is held. Clicks
// and keys also drive the title / game-over screens, exposed as one-shot
// flags the main loop consumes.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouseX = 640;
    this.mouseY = 420;
    this.mouseSeen = false;
    this.keys = new Set();
    this.clicked = false; // one-shot: a click since last frame
    this.pressed = new Set(); // one-shot: keys that went down since last frame

    canvas.addEventListener('pointermove', (ev) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((ev.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((ev.clientY - rect.top) / rect.height) * canvas.height;
      this.mouseSeen = true;
    });
    canvas.addEventListener('pointerdown', () => {
      this.clicked = true;
    });
    window.addEventListener('keydown', (ev) => {
      const key = ev.key.toLowerCase();
      if (!this.keys.has(key)) this.pressed.add(key);
      this.keys.add(key);
      if (key.startsWith('arrow') || key === ' ') ev.preventDefault();
    });
    window.addEventListener('keyup', (ev) => {
      this.keys.delete(ev.key.toLowerCase());
    });
    window.addEventListener('blur', () => this.keys.clear());
  }

  /** Keyboard steering vector, -1..1 on each axis, (0,0) when idle. */
  axis() {
    const k = this.keys;
    const x = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0);
    const y = (k.has('arrowdown') || k.has('s') ? 1 : 0) - (k.has('arrowup') || k.has('w') ? 1 : 0);
    return { x, y };
  }

  get keyboardActive() {
    const a = this.axis();
    return a.x !== 0 || a.y !== 0;
  }

  /** Consume the one-shot click flag. */
  takeClick() {
    const was = this.clicked;
    this.clicked = false;
    return was;
  }

  /** Consume a one-shot key press ('r', 'm', ' ', ...). */
  takePress(key) {
    if (!this.pressed.has(key)) return false;
    this.pressed.delete(key);
    return true;
  }

  /** End of frame: drop unconsumed one-shots so they cannot leak forward. */
  endFrame() {
    this.clicked = false;
    this.pressed.clear();
  }
}
