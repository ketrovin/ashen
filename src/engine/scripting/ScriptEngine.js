/**
 * ASHEN SCUMM ENGINE
 * ScriptEngine — Coroutine-style async cutscene/script runner.
 * Scripts are async generator functions yielding commands.
 *
 * Usage:
 *   engine.script.run(function*(ctx) {
 *     yield ctx.walkTo('dave', 100, 80);
 *     yield ctx.say('dave', "What is this place?");
 *     yield ctx.wait(1);
 *     yield ctx.playAnim('dave', 'scratch_head');
 *   });
 */
export class ScriptEngine {
  constructor(world, bus) {
    this._world    = world;
    this._bus      = bus;
    this._running  = false;
    this._paused   = false;
    this._resolve  = null;
    this._queue    = [];
  }

  get isBusy() { return this._running; }

  /** Run a script (async generator function). Queues if already running. */
  async run(scriptFn, priority = false) {
    if (priority) {
      this._queue.unshift(scriptFn);
    } else {
      this._queue.push(scriptFn);
    }
    if (!this._running) this._processQueue();
  }

  async _processQueue() {
    while (this._queue.length > 0) {
      const scriptFn = this._queue.shift();
      this._running = true;
      this._bus.emit('script:start');
      try {
        const ctx = this._buildContext();
        await scriptFn(ctx);
      } catch (e) {
        console.error('[ScriptEngine] Script error:', e);
      }
      this._bus.emit('script:end');
    }
    this._running = false;
  }

  /** Build the scripting context (API available inside scripts). */
  _buildContext() {
    const w = this._world;
    const b = this._bus;

    return {
      // Wait in seconds
      wait: (secs) => new Promise(r => setTimeout(r, secs * 1000)),

      // Walk actor to position
      walkTo: (actorId, x, y) => {
        const actor = w.actors?.get(actorId);
        if (actor) return actor.walkTo(x, y);
        return Promise.resolve();
      },

      // Actor says a line of dialogue
      say: (actorId, text, voiceKey) => {
        const actor = w.actors?.get(actorId);
        if (actor) return actor.say(text, voiceKey);
        return Promise.resolve();
      },

      // Play a named animation and wait for it to finish
      playAnim: (actorId, animName) => {
        const actor = w.actors?.get(actorId);
        if (actor) return actor.playAnimOnce(animName);
        return Promise.resolve();
      },

      // Set actor facing direction
      face: (actorId, dir) => {
        const actor = w.actors?.get(actorId);
        if (actor) actor.facing = dir;
        return Promise.resolve();
      },

      // Move camera
      panCamera: (x, y, speed) => {
        w.renderer?.panCamera(x, y, speed);
        return Promise.resolve();
      },

      // Change rooms
      goTo: async (roomId, entryX, entryY) => {
        await w.loadRoom(roomId);
        if (entryX !== undefined) {
          w.player.x = entryX;
          w.player.y = entryY;
        }
      },

      // Fade screen in/out
      fadeOut: (duration = 1) => {
        return new Promise(r => {
          w.fade = { dir: 'out', duration, elapsed: 0, done: r };
        });
      },
      fadeIn: (duration = 1) => {
        return new Promise(r => {
          w.fade = { dir: 'in', duration, elapsed: 0, done: r };
        });
      },

      // Play music
      music: (key, opts) => { w.music?.play(key, opts); return Promise.resolve(); },
      stopMusic: (fade) => { w.music?.stop(fade); return Promise.resolve(); },

      // Play SFX
      sfx: (key, ch) => { w.sfx?.play(key, ch); return Promise.resolve(); },

      // Set a game flag
      setFlag: (key, val = true) => { if (w.flags) w.flags[key] = val; return Promise.resolve(); },
      getFlag: (key) => w.flags?.[key],

      // Emit a custom bus event
      emit: (event, data) => { b.emit(event, data); return Promise.resolve(); },

      // Ref to the world
      world: w,
    };
  }

  /** Cancel all running/queued scripts. */
  cancel() {
    this._queue = [];
    this._running = false;
  }
}
