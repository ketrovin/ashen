/**
 * ASHEN SCUMM ENGINE
 * GameLoop — requestAnimationFrame-based fixed-timestep game loop.
 * Separates update (fixed dt) from render (interpolated).
 */
export class GameLoop {
  constructor({ update, render, fps = 60 } = {}) {
    this._update = update;
    this._render = render;
    this._targetFPS = fps;
    this._fixedDt = 1000 / fps;
    this._maxDelta = this._fixedDt * 5; // prevent spiral-of-death

    this._running = false;
    this._rafId = null;
    this._lastTime = 0;
    this._accumulator = 0;

    // Perf stats
    this.stats = { fps: 0, frameTime: 0, updateTime: 0, renderTime: 0 };
    this._fpsFrames = 0;
    this._fpsAccum = 0;
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._tick.bind(this));
  }

  stop() {
    this._running = false;
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._rafId = null;
  }

  _tick(now) {
    if (!this._running) return;
    this._rafId = requestAnimationFrame(this._tick.bind(this));

    let frameStart = performance.now();
    let delta = Math.min(now - this._lastTime, this._maxDelta);
    this._lastTime = now;
    this._accumulator += delta;

    // Fixed-step updates
    let updateStart = performance.now();
    while (this._accumulator >= this._fixedDt) {
      this._update?.(this._fixedDt / 1000); // seconds
      this._accumulator -= this._fixedDt;
    }
    this.stats.updateTime = performance.now() - updateStart;

    // Render with interpolation alpha
    let renderStart = performance.now();
    const alpha = this._accumulator / this._fixedDt;
    this._render?.(alpha);
    this.stats.renderTime = performance.now() - renderStart;

    // FPS tracking
    this._fpsAccum += delta;
    this._fpsFrames++;
    if (this._fpsAccum >= 1000) {
      this.stats.fps = Math.round(this._fpsFrames * 1000 / this._fpsAccum);
      this._fpsFrames = 0;
      this._fpsAccum = 0;
    }
    this.stats.frameTime = performance.now() - frameStart;
  }

  setFPS(fps) {
    this._targetFPS = fps;
    this._fixedDt = 1000 / fps;
  }
}
