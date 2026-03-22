/**
 * ASHEN SCUMM ENGINE
 * Room — A self-contained game location.
 * Owns: background, hotspots, walk area, exits, objects, ambient sound, entry scripts.
 */
import { Hotspot }  from './Hotspot.js';
import { WalkArea } from './WalkArea.js';

export class Room {
  /**
   * @param {object} def — room definition (from JSON or inline)
   * {
   *   id, name,
   *   background: 'key',         // AssetLoader key for background image
   *   width, height,             // room dimensions (may scroll)
   *   hotspots: [...],           // Hotspot defs
   *   walkArea: { polygons, walkBehind, scaleZone },
   *   exits: [{ id, hotspot, targetRoom, targetX, targetY }],
   *   objects: [...],            // SceneObject defs (props with state)
   *   music: 'key',              // ambient music track
   *   ambientSfx: 'key',         // looping ambient sfx
   *   onEnter: async fn(ctx),    // entry script
   *   onExit:  async fn(ctx),    // exit script
   * }
   */
  constructor(def) {
    this.id        = def.id;
    this.name      = def.name      ?? def.id;
    this.bgKey     = def.background ?? null;
    this.width     = def.width     ?? 320;
    this.height    = def.height    ?? 144; // room area above UI bar
    this.music     = def.music     ?? null;
    this.ambientSfx= def.ambientSfx ?? null;

    this._onEnter = def.onEnter ?? null;
    this._onExit  = def.onExit  ?? null;

    // Hotspots
    this.hotspots = (def.hotspots ?? []).map(h =>
      h instanceof Hotspot ? h : new Hotspot(h)
    );

    // Walk area
    this.walkArea = def.walkArea
      ? (def.walkArea instanceof WalkArea ? def.walkArea : new WalkArea(
          def.walkArea.polygons  ?? [],
          def.walkArea.walkBehind ?? [],
          def.walkArea.scaleZone  ?? null,
        ))
      : new WalkArea([{ points: [
          { x: 0,          y: 0           },
          { x: this.width, y: 0           },
          { x: this.width, y: this.height },
          { x: 0,          y: this.height },
        ] }]);

    // Exits
    this.exits = def.exits ?? [];

    // Scene objects (props/items visible in room)
    this.objects = new Map();
    (def.objects ?? []).forEach(o => this.objects.set(o.id, {
      id:      o.id,
      spriteKey: o.spriteKey ?? null,
      x:       o.x ?? 0,
      y:       o.y ?? 0,
      visible: o.visible !== false,
      state:   o.state ?? 'default',
      zOrder:  o.zOrder ?? 0,
      hotspot: o.hotspot ? new Hotspot(o.hotspot) : null,
    }));

    // Live state (visible actors in this room, etc.)
    this.actors   = new Set();
    this._bgImage = null; // loaded image ref
  }

  // ─── LIFECYCLE ─────────────────────────────────────────────────────────────

  /** Called by World when entering this room. */
  async enter(ctx) {
    await this._onEnter?.(ctx);
  }

  /** Called by World just before leaving this room. */
  async exit(ctx) {
    await this._onExit?.(ctx);
  }

  // ─── HOTSPOT QUERY ─────────────────────────────────────────────────────────

  /** Return the topmost enabled hotspot at world coords (wx, wy). */
  hotspotAt(wx, wy) {
    // Check scene objects first (they sit above bg hotspots)
    for (const obj of this.objects.values()) {
      if (!obj.visible) continue;
      if (obj.hotspot?.contains(wx, wy)) return obj.hotspot;
    }
    // Then background hotspots (reverse so higher-index = topmost)
    for (let i = this.hotspots.length - 1; i >= 0; i--) {
      if (this.hotspots[i].contains(wx, wy)) return this.hotspots[i];
    }
    return null;
  }

  /** Return the exit triggered at (wx, wy), or null. */
  exitAt(wx, wy) {
    return this.exits.find(e => {
      const hs = this.hotspots.find(h => h.id === e.hotspot);
      return hs?.contains(wx, wy);
    }) ?? null;
  }

  // ─── OBJECT STATE ──────────────────────────────────────────────────────────

  getObject(id)             { return this.objects.get(id) ?? null; }
  setObjectState(id, state) { const o = this.objects.get(id); if (o) o.state = state; }
  showObject(id)            { const o = this.objects.get(id); if (o) o.visible = true;  }
  hideObject(id)            { const o = this.objects.get(id); if (o) o.visible = false; }

  // ─── RENDER ────────────────────────────────────────────────────────────────

  /**
   * Render the room background and static objects.
   * Actors are rendered by World in z-order separately.
   * @param {Renderer} renderer
   * @param {AssetLoader} assets
   * @param {boolean} debug
   */
  render(renderer, assets, debug = false) {
    // Background
    const bg = assets?.get(this.bgKey);
    if (bg) {
      renderer.drawImage(bg, 0, 0, this.width, this.height);
    } else {
      renderer.fillRect(0, 0, this.width, this.height, '#1a0f2e');
    }

    // Scene objects (sorted by zOrder)
    const sortedObjs = [...this.objects.values()]
      .filter(o => o.visible)
      .sort((a, b) => a.zOrder - b.zOrder);

    for (const obj of sortedObjs) {
      const img = assets?.get(obj.spriteKey);
      if (img) renderer.drawImage(img, obj.x, obj.y);
    }

    // Debug overlays
    if (debug) {
      this.walkArea.debugDraw(renderer);
      this.hotspots.forEach(h => h.debugDraw(renderer));
      sortedObjs.forEach(o => o.hotspot?.debugDraw(renderer));
    }
  }

  // ─── SERIALISE (for save system) ───────────────────────────────────────────

  getState() {
    const objects = {};
    for (const [id, obj] of this.objects) {
      objects[id] = { visible: obj.visible, state: obj.state };
    }
    return { visited: true, objects, hotspots: {} };
  }

  applyState(state) {
    if (!state) return;
    for (const [id, s] of Object.entries(state.objects ?? {})) {
      const obj = this.objects.get(id);
      if (obj) { obj.visible = s.visible; obj.state = s.state; }
    }
  }
}
