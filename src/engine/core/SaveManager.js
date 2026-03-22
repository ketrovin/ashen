/**
 * ASHEN SCUMM ENGINE
 * SaveManager — Comprehensive save/load system for a large-scale game.
 *
 * Features:
 *  • 20 manual save slots + 1 autosave + 1 quicksave
 *  • Full world state: actors, rooms, inventory, flags, vars, quest logs
 *  • Chapter / checkpoint tracking
 *  • Canvas thumbnail capture per save
 *  • JSON + optional LZString compression
 *  • Versioned format with migration hooks
 *  • Backup slot (last-good-save fallback)
 *  • Event hooks: onSave, onLoad, onDelete
 */

// Optional: include lz-string for compression (loaded separately)
// https://pieroxy.net/blog/pages/lz-string/index.html
const LZ = window.LZString ?? null;

export const SAVE_VERSION = 3;

export class SaveManager {
  constructor(gameId = 'ashen') {
    this._ns         = `${gameId}`;
    this.MAX_SLOTS   = 20;
    this.COMPRESS    = !!LZ;

    // Callbacks
    this.onSave   = null;  // (slot, data) => void
    this.onLoad   = null;  // (slot, data) => void
    this.onDelete = null;  // (slot) => void
    this.onError  = null;  // (op, err) => void

    // Migration handlers: { [fromVersion]: (data) => migratedData }
    this._migrations = {};
  }

  // ─── KEY SCHEME ────────────────────────────────────────────────────────────
  _key(slot) {
    if (slot === 'auto')  return `${this._ns}:autosave`;
    if (slot === 'quick') return `${this._ns}:quicksave`;
    if (slot === 'backup')return `${this._ns}:backup`;
    return `${this._ns}:slot_${String(slot).padStart(2, '0')}`;
  }

  // ─── SERIALISATION ─────────────────────────────────────────────────────────

  /** Build a complete save object from live world state. */
  buildSaveData(world, canvas = null) {
    const data = {
      version:    SAVE_VERSION,
      timestamp:  Date.now(),
      playtime:   world.playtime   ?? 0,
      chapter:    world.chapter    ?? 1,
      checkpoint: world.checkpoint ?? null,

      // Current room + player
      room:   world.currentRoom?.id ?? null,
      player: this._serializeActor(world.player),

      // All actors (NPC state)
      actors: this._serializeActorMap(world.actors),

      // Inventory
      inventory: (world.inventory?.items ?? []).map(i => ({
        id:       i.id,
        state:    i.state ?? null,
        quantity: i.quantity ?? 1,
      })),

      // Boolean flags (quest gates, seen-flags, door states, etc.)
      flags: { ...(world.flags ?? {}) },

      // Numeric/string variables (counters, codes, names)
      vars: { ...(world.vars ?? {}) },

      // Room states (visited, object states per room)
      rooms: this._serializeRoomStates(world.roomStates),

      // Quest log
      quests: this._serializeQuests(world.quests),

      // Journal entries (discovered lore, notes)
      journal: [...(world.journal ?? [])],

      // Which cutscenes were seen (for skip logic)
      seenCutscenes: [...(world.seenCutscenes ?? [])],

      // Thumbnail (base64 PNG, ~2KB at 80×50)
      thumbnail: canvas ? this._captureThumbnail(canvas, 80, 50) : null,
    };

    return data;
  }

  _serializeActor(actor) {
    if (!actor) return null;
    return {
      id:      actor.id,
      room:    actor.room,
      x:       actor.x,
      y:       actor.y,
      facing:  actor.facing,
      visible: actor.visible,
      enabled: actor.enabled,
      state:   actor.state,
      vars:    { ...(actor.vars ?? {}) },
    };
  }

  _serializeActorMap(actors = new Map()) {
    const out = {};
    for (const [id, actor] of actors) {
      out[id] = this._serializeActor(actor);
    }
    return out;
  }

  _serializeRoomStates(roomStates = new Map()) {
    const out = {};
    for (const [roomId, state] of roomStates) {
      out[roomId] = {
        visited:   state.visited ?? false,
        objects:   { ...(state.objects ?? {}) },   // objectId -> { visible, state }
        hotspots:  { ...(state.hotspots ?? {}) },  // hotspotId -> { enabled }
      };
    }
    return out;
  }

  _serializeQuests(quests = new Map()) {
    const out = {};
    for (const [id, quest] of quests) {
      out[id] = {
        state:    quest.state,     // 'inactive' | 'active' | 'complete' | 'failed'
        step:     quest.step ?? 0,
        flags:    { ...(quest.flags ?? {}) },
      };
    }
    return out;
  }

  _captureThumbnail(canvas, w, h) {
    try {
      const tmp = document.createElement('canvas');
      tmp.width  = w; tmp.height = h;
      tmp.getContext('2d').drawImage(canvas, 0, 0, w, h);
      return tmp.toDataURL('image/jpeg', 0.6);
    } catch { return null; }
  }

  // ─── SAVE ──────────────────────────────────────────────────────────────────

  /**
   * Save game to a slot.
   * @param {object} world - live World instance
   * @param {number|'auto'|'quick'} slot
   * @param {HTMLCanvasElement} [canvas] - for thumbnail
   * @returns {{ success: boolean, data?: object, error?: string }}
   */
  save(world, slot = 0, canvas = null) {
    try {
      const data = this.buildSaveData(world, canvas);
      const raw  = JSON.stringify(data);
      const stored = this.COMPRESS ? LZ.compress(raw) : raw;
      localStorage.setItem(this._key(slot), stored);
      this.onSave?.(slot, data);
      return { success: true, data };
    } catch (e) {
      this.onError?.('save', e);
      console.error('[SaveManager] Save failed:', e);
      return { success: false, error: e.message };
    }
  }

  /** Quicksave shortcut. */
  quickSave(world, canvas) { return this.save(world, 'quick', canvas); }

  /** Autosave (called automatically at room transitions, etc.). */
  autoSave(world, canvas) { return this.save(world, 'auto', canvas); }

  // ─── LOAD ──────────────────────────────────────────────────────────────────

  /**
   * Load a save slot.
   * @returns {object|null} Save data, or null if not found.
   */
  load(slot = 0) {
    try {
      const stored = localStorage.getItem(this._key(slot));
      if (!stored) return null;
      const raw  = this.COMPRESS ? LZ.decompress(stored) : stored;
      const data = JSON.parse(raw);
      const migrated = this._migrate(data);
      this.onLoad?.(slot, migrated);
      return migrated;
    } catch (e) {
      this.onError?.('load', e);
      console.error('[SaveManager] Load failed:', e);
      return null;
    }
  }

  quickLoad() { return this.load('quick'); }
  autoLoad()  { return this.load('auto'); }

  // ─── MIGRATION ─────────────────────────────────────────────────────────────

  /** Register a migration from one version to the next. */
  registerMigration(fromVersion, migratorFn) {
    this._migrations[fromVersion] = migratorFn;
  }

  _migrate(data) {
    let d = data;
    while (d.version < SAVE_VERSION) {
      const migrator = this._migrations[d.version];
      if (!migrator) {
        console.warn(`[SaveManager] No migrator for v${d.version} → v${d.version + 1}`);
        d.version++;
        continue;
      }
      d = migrator(d);
    }
    return d;
  }

  // ─── APPLY TO WORLD ────────────────────────────────────────────────────────

  /**
   * Apply loaded save data back onto a live world object.
   * The world must already have its actors/rooms instantiated.
   */
  applyToWorld(data, world) {
    if (!data) return false;
    try {
      world.playtime   = data.playtime   ?? 0;
      world.chapter    = data.chapter    ?? 1;
      world.checkpoint = data.checkpoint ?? null;
      world.flags      = { ...(data.flags ?? {}) };
      world.vars       = { ...(data.vars  ?? {}) };
      world.journal    = [...(data.journal ?? [])];
      world.seenCutscenes = new Set(data.seenCutscenes ?? []);

      // Player
      if (data.player && world.player) {
        Object.assign(world.player, data.player);
      }

      // Actors
      for (const [id, saved] of Object.entries(data.actors ?? {})) {
        const actor = world.actors?.get(id);
        if (actor) Object.assign(actor, saved);
      }

      // Inventory
      if (world.inventory && data.inventory) {
        world.inventory.clear();
        data.inventory.forEach(({ id, state, quantity }) => {
          const item = world.itemDefs?.get(id);
          if (item) {
            item.state    = state;
            item.quantity = quantity;
            world.inventory.add(item);
          }
        });
      }

      // Room states
      if (world.roomStates) {
        for (const [roomId, rstate] of Object.entries(data.rooms ?? {})) {
          if (!world.roomStates.has(roomId)) world.roomStates.set(roomId, {});
          Object.assign(world.roomStates.get(roomId), rstate);
        }
      }

      // Quests
      if (world.quests) {
        for (const [id, qstate] of Object.entries(data.quests ?? {})) {
          const q = world.quests.get(id);
          if (q) Object.assign(q, qstate);
        }
      }

      return true;
    } catch (e) {
      this.onError?.('apply', e);
      console.error('[SaveManager] applyToWorld failed:', e);
      return false;
    }
  }

  // ─── SLOT MANAGEMENT ───────────────────────────────────────────────────────

  /** Delete a save slot. */
  delete(slot) {
    localStorage.removeItem(this._key(slot));
    this.onDelete?.(slot);
  }

  /** Check whether a slot has save data. */
  hasSlot(slot) { return localStorage.getItem(this._key(slot)) !== null; }

  /**
   * List all occupied save slots with metadata.
   * Returns array of { slot, timestamp, playtime, chapter, room, thumbnail }.
   */
  listSlots() {
    const result = [];

    const tryRead = (slot) => {
      try {
        const stored = localStorage.getItem(this._key(slot));
        if (!stored) return null;
        const raw  = this.COMPRESS ? LZ.decompress(stored) : stored;
        const d    = JSON.parse(raw);
        return {
          slot,
          timestamp:  d.timestamp,
          playtime:   d.playtime,
          chapter:    d.chapter,
          checkpoint: d.checkpoint,
          room:       d.room,
          thumbnail:  d.thumbnail ?? null,
          label:      this._slotLabel(slot),
        };
      } catch { return null; }
    };

    // Special slots
    [0, 'auto', 'quick'].forEach(s => {
      const m = tryRead(s);
      if (m) result.push(m);
    });

    // Numbered slots
    for (let i = 1; i < this.MAX_SLOTS; i++) {
      const m = tryRead(i);
      if (m) result.push(m);
    }

    return result.sort((a, b) => b.timestamp - a.timestamp);
  }

  _slotLabel(slot) {
    if (slot === 'auto')  return 'Autosave';
    if (slot === 'quick') return 'Quicksave';
    return `Save ${slot}`;
  }

  // ─── BACKUP ────────────────────────────────────────────────────────────────

  /** Write a backup of a slot (slot 'backup' — the last known good state). */
  makeBackup(world, canvas) { return this.save(world, 'backup', canvas); }
  loadBackup() { return this.load('backup'); }

  // ─── UTILITIES ─────────────────────────────────────────────────────────────

  /** Returns total bytes used by this game's saves. */
  storageUsed() {
    let bytes = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(this._ns)) bytes += localStorage.getItem(k)?.length ?? 0;
    }
    return bytes;
  }

  /** Export ALL saves as a JSON blob (for backup/transfer). */
  exportAll() {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(this._ns)) out[k] = localStorage.getItem(k);
    }
    return JSON.stringify(out);
  }

  /** Import saves from an exportAll() blob. */
  importAll(json) {
    try {
      const data = JSON.parse(json);
      for (const [k, v] of Object.entries(data)) {
        if (k.startsWith(this._ns)) localStorage.setItem(k, v);
      }
      return true;
    } catch (e) {
      this.onError?.('import', e);
      return false;
    }
  }

  /** Clear ALL saves for this game (use with caution!). */
  clearAll() {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(this._ns)) keys.push(k);
    }
    keys.forEach(k => localStorage.removeItem(k));
  }

  static formatPlaytime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  static formatTimestamp(ms) {
    return new Date(ms).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }
}
