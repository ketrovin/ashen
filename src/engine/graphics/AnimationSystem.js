/**
 * ASHEN SCUMM ENGINE
 * AnimationSystem — Defines and plays sprite animations.
 * Supports: frame sequences, ping-pong, looping, callbacks.
 */
export class AnimationSystem {
  constructor() {
    this._defs = new Map(); // name -> AnimDef
  }

  /**
   * Define an animation.
   * @param {string} name
   * @param {object} def
   *   { frames: [key,...], fps: 8, loop: true, pingPong: false, onEnd: fn }
   */
  define(name, def) {
    this._defs.set(name, {
      frames:   def.frames   ?? [],
      fps:      def.fps      ?? 8,
      loop:     def.loop     !== undefined ? def.loop : true,
      pingPong: def.pingPong ?? false,
      onEnd:    def.onEnd    ?? null,
    });
    return this;
  }

  get(name) { return this._defs.get(name) ?? null; }
  has(name) { return this._defs.has(name); }

  /** Create a new live animation state for an actor. */
  createState(animName) {
    return new AnimationState(this._defs.get(animName) ?? null, animName);
  }
}

/** Per-actor live animation playback state. */
export class AnimationState {
  constructor(def, name) {
    this.def         = def;
    this.name        = name;
    this._frame      = 0;
    this._elapsed    = 0;
    this._direction  = 1; // 1 = forward, -1 = reverse (pingpong)
    this.done        = false;
    this.paused      = false;
  }

  update(dt) {
    if (!this.def || this.done || this.paused) return;

    this._elapsed += dt;
    const frameDuration = 1 / this.def.fps;

    if (this._elapsed >= frameDuration) {
      this._elapsed -= frameDuration;
      this._advance();
    }
  }

  _advance() {
    const lastIdx = this.def.frames.length - 1;
    this._frame += this._direction;

    if (this._frame > lastIdx) {
      if (this.def.pingPong) {
        this._direction = -1;
        this._frame = lastIdx - 1;
      } else if (this.def.loop) {
        this._frame = 0;
      } else {
        this._frame = lastIdx;
        this.done = true;
        this.def.onEnd?.();
      }
    } else if (this._frame < 0) {
      this._direction = 1;
      this._frame = 1;
    }
  }

  get currentFrame() {
    return this.def?.frames[this._frame] ?? null;
  }

  reset() {
    this._frame     = 0;
    this._elapsed   = 0;
    this._direction = 1;
    this.done       = false;
  }

  pause()  { this.paused = true; }
  resume() { this.paused = false; }
}
