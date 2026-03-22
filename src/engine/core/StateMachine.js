/**
 * ASHEN SCUMM ENGINE
 * StateMachine — Manages high-level game states (splash, game, pause, cutscene, etc.)
 */
export class StateMachine {
  constructor(bus) {
    this.bus = bus;
    this._states = new Map();
    this._current = null;
    this._previous = null;
    this._stack = [];
  }

  /** Register a state with enter/update/exit hooks. */
  register(name, { enter, update, exit, render } = {}) {
    this._states.set(name, { name, enter, update, exit, render });
    return this;
  }

  /** Transition to a new state (replaces current). */
  async transition(name, data = {}) {
    if (!this._states.has(name)) throw new Error(`[StateMachine] Unknown state: "${name}"`);
    const next = this._states.get(name);
    if (this._current) {
      await this._current.exit?.(data);
    }
    this._previous = this._current;
    this._current = next;
    this._stack = [name];
    await this._current.enter?.(data);
  }

  /** Push a state on top (overlay — previous keeps update paused). */
  async push(name, data = {}) {
    if (!this._states.has(name)) throw new Error(`[StateMachine] Unknown state: "${name}"`);
    if (this._current) await this._current.exit?.({ pushed: true });
    this._stack.push(name);
    this._current = this._states.get(name);
    await this._current.enter?.(data);
  }

  /** Pop the current state and return to the previous. */
  async pop(data = {}) {
    if (this._stack.length <= 1) return;
    await this._current.exit?.(data);
    this._stack.pop();
    const prevName = this._stack[this._stack.length - 1];
    this._current = this._states.get(prevName);
    await this._current.enter?.({ resumed: true, ...data });
  }

  update(dt) { this._current?.update?.(dt); }
  render(renderer) { this._current?.render?.(renderer); }

  get currentName() { return this._current?.name ?? null; }
  is(name) { return this._current?.name === name; }
}

// --- Built-in state names ---
export const STATES = {
  SPLASH:    'splash',
  LOADING:   'loading',
  GAME:      'game',
  PAUSE:     'pause',
  CUTSCENE:  'cutscene',
  DIALOGUE:  'dialogue',
  MENU:      'menu',
  CREDITS:   'credits',
  GAMEOVER:  'gameover',
};
