/**
 * ASHEN SCUMM ENGINE
 * Actor — A character (player or NPC) with walking, talking, and animation.
 */
import { AnimationState } from '../engine/graphics/AnimationSystem.js';

export const FACING = { LEFT: 'left', RIGHT: 'right', UP: 'up', DOWN: 'down' };

export class Actor {
  /**
   * @param {object} def
   * {
   *   id, name,
   *   spriteKey: 'key',
   *   spriteSheet: SpriteSheet,
   *   anims: { idle_right: AnimDef, walk_left: AnimDef, ... },
   *   x, y, room,
   *   facing: 'right',
   *   walkSpeed: 60,    // pixels/sec
   *   talkColor: '#fff',
   *   visible: true,
   *   enabled: true,
   *   isPlayer: false,
   * }
   */
  constructor(def) {
    this.id        = def.id;
    this.name      = def.name       ?? def.id;
    this.spriteKey = def.spriteKey  ?? null;
    this.sheet     = def.spriteSheet ?? null;
    this.animDefs  = def.anims      ?? {};

    this.x         = def.x         ?? 0;
    this.y         = def.y         ?? 0;
    this.room      = def.room       ?? null;
    this.facing    = def.facing     ?? FACING.RIGHT;
    this.walkSpeed = def.walkSpeed  ?? 60;
    this.talkColor = def.talkColor  ?? '#ffffff';
    this.visible   = def.visible    !== false;
    this.enabled   = def.enabled    !== false;
    this.isPlayer  = def.isPlayer   ?? false;
    this.state     = def.state      ?? 'idle';
    this.vars      = def.vars       ?? {};   // per-actor script variables

    // Walk path
    this._path     = [];
    this._walking  = false;
    this._walkResolve = null;

    // Animation state
    this._animState = null;
    this._currentAnimName = null;
    this.playAnim('idle_' + this.facing);
  }

  // ─── ANIMATION ─────────────────────────────────────────────────────────────

  playAnim(name, loop = true) {
    if (this._currentAnimName === name) return;
    const def = this.animDefs[name];
    if (!def) return;
    this._currentAnimName = name;
    this._animState = new AnimationState({ ...def, loop }, name);
  }

  /** Play animation once and return a Promise that resolves on finish. */
  playAnimOnce(name) {
    return new Promise(resolve => {
      const def = this.animDefs[name];
      if (!def) { resolve(); return; }
      this._currentAnimName = name;
      this._animState = new AnimationState({ ...def, loop: false, onEnd: resolve }, name);
    });
  }

  get currentFrame() {
    return this._animState?.currentFrame ?? null;
  }

  // ─── WALKING ───────────────────────────────────────────────────────────────

  /**
   * Walk to (tx, ty). Returns a Promise that resolves on arrival.
   * @param {number} tx
   * @param {number} ty
   * @param {WalkArea} [walkArea] — optional, clamps destination
   */
  walkTo(tx, ty, walkArea) {
    const dest = walkArea ? walkArea.clamp(tx, ty) : { x: tx, y: ty };
    const path = walkArea
      ? walkArea.findPath(this.x, this.y, dest.x, dest.y)
      : [{ x: this.x, y: this.y }, dest];

    this._path    = path.slice(1); // skip current position
    this._walking = true;

    // Set facing direction immediately
    if (dest.x < this.x) this.facing = FACING.LEFT;
    else if (dest.x > this.x) this.facing = FACING.RIGHT;

    this._updateWalkAnim();

    return new Promise(resolve => {
      this._walkResolve = resolve;
      if (!this._path.length) { this._arriveAt(dest.x, dest.y); }
    });
  }

  _updateWalkAnim() {
    const animName = `walk_${this.facing}`;
    this.playAnim(this.animDefs[animName] ? animName : 'walk_right');
    this.state = 'walk';
  }

  _updateIdleAnim() {
    const animName = `idle_${this.facing}`;
    this.playAnim(this.animDefs[animName] ? animName : 'idle_right');
    this.state = 'idle';
  }

  stopWalking() {
    this._path    = [];
    this._walking = false;
    this._walkResolve?.();
    this._walkResolve = null;
    this._updateIdleAnim();
  }

  _arriveAt(x, y) {
    this.x = x; this.y = y;
    this._walking = false;
    this._updateIdleAnim();
    this._walkResolve?.();
    this._walkResolve = null;
  }

  // ─── TALKING ───────────────────────────────────────────────────────────────

  /**
   * Show a speech line above this actor.
   * Returns a Promise that resolves when the line is done.
   */
  say(text, voiceKey = null, textBox, soundPlayer) {
    const talkAnim = `talk_${this.facing}`;
    this.playAnim(this.animDefs[talkAnim] ? talkAnim : 'talk_right');
    this.state = 'talk';

    const linePromise = textBox
      ? textBox.say(text, { color: this.talkColor, x: this.x, y: this.y - 4 })
      : new Promise(r => setTimeout(r, Math.max(1500, text.length * 55)));

    const voicePromise = (voiceKey && soundPlayer)
      ? soundPlayer.speak(voiceKey)
      : Promise.resolve();

    return Promise.race([linePromise, voicePromise]).then(() => {
      this._updateIdleAnim();
      this.state = 'idle';
    });
  }

  // ─── UPDATE ────────────────────────────────────────────────────────────────

  update(dt, walkArea) {
    // Advance animation
    this._animState?.update(dt);

    if (!this._walking || !this._path.length) return;

    const target = this._path[0];
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy);
    const step = this.walkSpeed * dt;

    if (dist <= step) {
      this.x = target.x;
      this.y = target.y;
      this._path.shift();
      if (!this._path.length) {
        this._arriveAt(this.x, this.y);
      }
    } else {
      this.x += (dx / dist) * step;
      this.y += (dy / dist) * step;
      // Update facing mid-walk
      if (Math.abs(dx) > 2) {
        const newFacing = dx < 0 ? FACING.LEFT : FACING.RIGHT;
        if (newFacing !== this.facing) {
          this.facing = newFacing;
          this._updateWalkAnim();
        }
      }
    }
  }

  // ─── RENDER ────────────────────────────────────────────────────────────────

  render(renderer, assets, scale = 1) {
    if (!this.visible) return;

    const frame = this.currentFrame;
    if (!frame || !this.sheet) return;

    const fw = (this.sheet.getFrame(frame)?.w ?? 16) * scale;
    const fh = (this.sheet.getFrame(frame)?.h ?? 32) * scale;
    const dx = this.x - fw / 2;
    const dy = this.y - fh;

    const flipX = this.facing === FACING.LEFT;
    this.sheet.draw(renderer.ctx, frame, dx, dy, fw, fh, flipX);
  }

  // ─── SERIALISE ─────────────────────────────────────────────────────────────

  getSaveData() {
    return {
      id: this.id, room: this.room, x: this.x, y: this.y,
      facing: this.facing, visible: this.visible,
      enabled: this.enabled, state: this.state, vars: { ...this.vars },
    };
  }

  applySaveData(data) {
    if (!data) return;
    this.room    = data.room    ?? this.room;
    this.x       = data.x      ?? this.x;
    this.y       = data.y      ?? this.y;
    this.facing  = data.facing ?? this.facing;
    this.visible = data.visible ?? this.visible;
    this.enabled = data.enabled ?? this.enabled;
    this.state   = data.state  ?? this.state;
    this.vars    = { ...this.vars, ...(data.vars ?? {}) };
  }
}
