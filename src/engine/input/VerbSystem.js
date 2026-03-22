/**
 * ASHEN SCUMM ENGINE
 * VerbSystem — Classic SCUMM verb interface logic.
 * Manages the active verb and dispatches interactions.
 */
export const VERBS = {
  WALK_TO:    'Walk to',
  LOOK_AT:    'Look at',
  TALK_TO:    'Talk to',
  PICK_UP:    'Pick up',
  USE:        'Use',
  OPEN:       'Open',
  CLOSE:      'Close',
  PUSH:       'Push',
  PULL:       'Pull',
  GIVE:       'Give',
};

export class VerbSystem {
  constructor(bus) {
    this._bus       = bus;
    this._verb      = VERBS.WALK_TO;
    this._subject   = null;  // first object selected for USE … WITH / GIVE … TO
    this._target    = null;  // second object
  }

  get activeVerb()   { return this._verb; }
  get activeSubject(){ return this._subject; }

  selectVerb(verb) {
    this._verb    = verb;
    this._subject = null;
    this._target  = null;
    this._bus.emit('verb:selected', { verb });
  }

  /**
   * Called when the player clicks a hotspot / item.
   * Handles two-part verbs (USE … WITH, GIVE … TO).
   */
  interact(target, player) {
    const verb = this._verb;

    // Two-part verbs
    if ((verb === VERBS.USE || verb === VERBS.GIVE) && !this._subject) {
      this._subject = target;
      this._bus.emit('verb:awaiting_target', { verb, subject: target });
      return;
    }

    if ((verb === VERBS.USE || verb === VERBS.GIVE) && this._subject) {
      this._target = target;
      const subject = this._subject;
      this._subject = null;
      this._bus.emit('hotspot:click', { verb, target: this._target, subject, actor: player });
      return;
    }

    // Single-target verbs
    this._bus.emit('hotspot:click', { verb, target, subject: null, actor: player });
    // Reset to WALK_TO after interaction
    this._verb    = VERBS.WALK_TO;
    this._subject = null;
  }

  /** Build the verb description text shown in the status bar. */
  describeAction(hoveredName) {
    const parts = [this._verb];
    if (this._subject) parts.push(this._subject.name ?? '?', 'with');
    if (hoveredName)   parts.push(hoveredName);
    return parts.join(' ');
  }

  reset() {
    this._verb    = VERBS.WALK_TO;
    this._subject = null;
    this._target  = null;
  }
}
