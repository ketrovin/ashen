/**
 * ASHEN SCUMM ENGINE
 * World — Shared game state container.
 * Holds all live instances; passed into scripts and subsystems.
 * This is NOT a logic file — it's a plain state bag wired together by Engine.
 */
export class World {
  constructor() {
    // ── Runtime state ────────────────────────────────────────────────────────
    this.playtime    = 0;      // seconds elapsed (incremented by Engine)
    this.chapter     = 1;
    this.checkpoint  = null;   // string label for current checkpoint

    // ── Collections ──────────────────────────────────────────────────────────
    this.rooms       = new Map();  // id -> Room
    this.actors      = new Map();  // id -> Actor
    this.itemDefs    = new Map();  // id -> Item (master definitions)
    this.roomStates  = new Map();  // id -> room state object (for save/load)
    this.quests      = new Map();  // id -> Quest

    // ── Current location ─────────────────────────────────────────────────────
    this.currentRoom = null;   // Room instance
    this.player      = null;   // Actor instance (player character)

    // ── Inventory ────────────────────────────────────────────────────────────
    this.inventory   = null;   // Inventory instance (set by Engine)

    // ── Flags & Vars ─────────────────────────────────────────────────────────
    this.flags       = {};     // boolean gate flags
    this.vars        = {};     // numeric / string game variables

    // ── Narrative tracking ───────────────────────────────────────────────────
    this.journal         = [];         // string array of discovered notes/lore
    this.seenCutscenes   = new Set();  // ids of played cutscenes

    // ── Screen fade state (used by ScriptEngine) ─────────────────────────────
    this.fade = null;  // { dir:'in'|'out', duration, elapsed, done }

    // ── Engine subsystem refs (set by Engine.init()) ─────────────────────────
    this.renderer  = null;
    this.assets    = null;
    this.audio     = null;
    this.music     = null;
    this.sfx       = null;
    this.bus       = null;
    this.script    = null;
    this.dialogue  = null;
    this.saves     = null;
  }

  // ── Convenience flag helpers ─────────────────────────────────────────────
  flag(key)            { return !!this.flags[key]; }
  setFlag(key, v=true) { this.flags[key] = v; }
  clearFlag(key)       { delete this.flags[key]; }

  // ── Convenience var helpers ──────────────────────────────────────────────
  getVar(key, fallback = 0) { return this.vars[key] ?? fallback; }
  setVar(key, value)        { this.vars[key] = value; }
  incVar(key, by = 1)       { this.vars[key] = (this.vars[key] ?? 0) + by; }

  // ── Quest helpers ────────────────────────────────────────────────────────
  questState(id)       { return this.quests.get(id)?.state ?? 'inactive'; }
  startQuest(id)       { const q = this.quests.get(id); if (q) q.state = 'active'; }
  completeQuest(id)    { const q = this.quests.get(id); if (q) q.state = 'complete'; }
  failQuest(id)        { const q = this.quests.get(id); if (q) q.state = 'failed'; }

  // ── Journal ──────────────────────────────────────────────────────────────
  addJournalEntry(entry) {
    if (!this.journal.includes(entry)) this.journal.push(entry);
  }

  // ── Cutscene tracking ────────────────────────────────────────────────────
  markCutsceneSeen(id)  { this.seenCutscenes.add(id); }
  hasSeen(id)           { return this.seenCutscenes.has(id); }
}
