/**
 * ASHEN SCUMM ENGINE
 * InputManager — Unified mouse, keyboard, and touch input.
 * Tracks hover, click, drag, and key state. Converts screen to world coords.
 */
export class InputManager {
  constructor(canvas, renderer) {
    this._canvas   = canvas;
    this._renderer = renderer;

    // State
    this.mouse    = { x: 0, y: 0, wx: 0, wy: 0, down: false, button: -1 };
    this.keys     = new Set();
    this.keyDown  = new Set(); // keys pressed this frame
    this.keyUp    = new Set(); // keys released this frame
    this.clicks   = [];        // cleared each frame
    this.rightClicks = [];
    this._enabled = true;

    // Callbacks
    this.onMouseMove  = null;
    this.onMouseDown  = null;
    this.onMouseUp    = null;
    this.onClick      = null;
    this.onRightClick = null;
    this.onKeyDown    = null;
    this.onKeyUp      = null;

    this._bind();
  }

  _bind() {
    const c = this._canvas;
    c.addEventListener('mousemove',  e => this._onMove(e));
    c.addEventListener('mousedown',  e => this._onDown(e));
    c.addEventListener('mouseup',    e => this._onUp(e));
    c.addEventListener('contextmenu',e => { e.preventDefault(); this._onRightClick(e); });
    c.addEventListener('touchstart', e => this._onTouch(e, 'start'), { passive: false });
    c.addEventListener('touchmove',  e => this._onTouch(e, 'move'),  { passive: false });
    c.addEventListener('touchend',   e => this._onTouch(e, 'end'),   { passive: false });
    window.addEventListener('keydown', e => this._onKeyDown(e));
    window.addEventListener('keyup',   e => this._onKeyUp(e));
  }

  _screenToWorld(clientX, clientY) {
    const rect = this._canvas.getBoundingClientRect();
    const scale = this._renderer.scale;
    const sx = (clientX - rect.left) / scale;
    const sy = (clientY - rect.top)  / scale;
    return {
      sx, sy,
      wx: sx + this._renderer.camera.x,
      wy: sy + this._renderer.camera.y,
    };
  }

  _onMove(e) {
    if (!this._enabled) return;
    const { sx, sy, wx, wy } = this._screenToWorld(e.clientX, e.clientY);
    this.mouse.x = sx; this.mouse.y = sy;
    this.mouse.wx = wx; this.mouse.wy = wy;
    this.onMouseMove?.({ x: sx, y: sy, wx, wy });
  }

  _onDown(e) {
    if (!this._enabled) return;
    this.mouse.down = true; this.mouse.button = e.button;
    const { sx, sy, wx, wy } = this._screenToWorld(e.clientX, e.clientY);
    this.onMouseDown?.({ x: sx, y: sy, wx, wy, button: e.button });
  }

  _onUp(e) {
    if (!this._enabled) return;
    this.mouse.down = false;
    const { sx, sy, wx, wy } = this._screenToWorld(e.clientX, e.clientY);
    if (e.button === 0) {
      this.clicks.push({ x: sx, y: sy, wx, wy });
      this.onClick?.({ x: sx, y: sy, wx, wy });
    }
    this.onMouseUp?.({ x: sx, y: sy, wx, wy, button: e.button });
  }

  _onRightClick(e) {
    if (!this._enabled) return;
    const { sx, sy, wx, wy } = this._screenToWorld(e.clientX, e.clientY);
    this.rightClicks.push({ x: sx, y: sy, wx, wy });
    this.onRightClick?.({ x: sx, y: sy, wx, wy });
  }

  _onTouch(e, phase) {
    e.preventDefault();
    if (!e.touches.length) return;
    const t = e.touches[0];
    const { sx, sy, wx, wy } = this._screenToWorld(t.clientX, t.clientY);
    this.mouse.x = sx; this.mouse.y = sy;
    this.mouse.wx = wx; this.mouse.wy = wy;
    if (phase === 'start') { this.mouse.down = true; this.onMouseDown?.({ x: sx, y: sy, wx, wy, button: 0 }); }
    if (phase === 'end')   { this.mouse.down = false; this.clicks.push({ x: sx, y: sy, wx, wy }); this.onClick?.({ x: sx, y: sy, wx, wy }); }
  }

  _onKeyDown(e) {
    if (!this._keys) return;
    this.keys.add(e.code); this.keyDown.add(e.code);
    this.onKeyDown?.({ code: e.code, key: e.key, e });
  }

  _onKeyUp(e) {
    this.keys.delete(e.code); this.keyUp.add(e.code);
    this.onKeyUp?.({ code: e.code, key: e.key, e });
  }

  /** Call at end of each frame to clear frame-specific state. */
  flush() {
    this.clicks.length = 0;
    this.rightClicks.length = 0;
    this.keyDown.clear();
    this.keyUp.clear();
  }

  isKeyHeld(code)  { return this.keys.has(code); }
  wasKeyDown(code) { return this.keyDown.has(code); }
  wasKeyUp(code)   { return this.keyUp.has(code); }

  enable()  { this._enabled = true; }
  disable() { this._enabled = false; }
}
