/**
 * ASHEN SCUMM ENGINE
 * EventBus — Publish/Subscribe event system for decoupled engine communication.
 */
export class EventBus {
  constructor() {
    this._listeners = new Map();
    this._onceListeners = new Map();
  }

  /** Subscribe to an event. Returns an unsubscribe function. */
  on(event, handler) {
    if (!this._listeners.has(event)) this._listeners.set(event, new Set());
    this._listeners.get(event).add(handler);
    return () => this.off(event, handler);
  }

  /** Subscribe to an event once. Auto-removes after first fire. */
  once(event, handler) {
    if (!this._onceListeners.has(event)) this._onceListeners.set(event, new Set());
    this._onceListeners.get(event).add(handler);
    return () => {
      const s = this._onceListeners.get(event);
      if (s) s.delete(handler);
    };
  }

  /** Unsubscribe a handler from an event. */
  off(event, handler) {
    this._listeners.get(event)?.delete(handler);
    this._onceListeners.get(event)?.delete(handler);
  }

  /** Emit an event with optional payload. */
  emit(event, data) {
    this._listeners.get(event)?.forEach(h => h(data));
    const once = this._onceListeners.get(event);
    if (once) {
      once.forEach(h => h(data));
      once.clear();
    }
  }

  /** Remove all listeners for an event, or all events. */
  clear(event) {
    if (event) {
      this._listeners.delete(event);
      this._onceListeners.delete(event);
    } else {
      this._listeners.clear();
      this._onceListeners.clear();
    }
  }
}

export const EVENTS = {
  // Engine lifecycle
  ENGINE_READY:        'engine:ready',
  ENGINE_PAUSED:       'engine:paused',
  ENGINE_RESUMED:      'engine:resumed',

  // Room
  ROOM_LOADING:        'room:loading',
  ROOM_LOADED:         'room:loaded',
  ROOM_EXIT:           'room:exit',

  // Actor
  ACTOR_WALK_START:    'actor:walk:start',
  ACTOR_WALK_END:      'actor:walk:end',
  ACTOR_TALK_START:    'actor:talk:start',
  ACTOR_TALK_END:      'actor:talk:end',
  ACTOR_ANIM_CHANGE:   'actor:anim:change',

  // Interaction
  VERB_SELECTED:       'verb:selected',
  HOTSPOT_HOVER:       'hotspot:hover',
  HOTSPOT_CLICK:       'hotspot:click',
  ITEM_PICKED_UP:      'item:picked_up',
  ITEM_USED:           'item:used',
  ITEM_COMBINED:       'item:combined',

  // Dialogue
  DIALOGUE_START:      'dialogue:start',
  DIALOGUE_END:        'dialogue:end',
  DIALOGUE_LINE:       'dialogue:line',
  DIALOGUE_CHOICE:     'dialogue:choice',

  // Audio
  MUSIC_START:         'music:start',
  MUSIC_STOP:          'music:stop',
  MUSIC_FADE:          'music:fade',
  SFX_PLAY:            'sfx:play',

  // Script
  SCRIPT_START:        'script:start',
  SCRIPT_END:          'script:end',
  CUTSCENE_START:      'cutscene:start',
  CUTSCENE_END:        'cutscene:end',

  // Save/Load
  GAME_SAVE:           'game:save',
  GAME_LOAD:           'game:load',

  // UI
  UI_INVENTORY_OPEN:   'ui:inventory:open',
  UI_INVENTORY_CLOSE:  'ui:inventory:close',
  UI_MENU_OPEN:        'ui:menu:open',
  UI_MENU_CLOSE:       'ui:menu:close',
};
