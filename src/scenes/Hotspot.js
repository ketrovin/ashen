/**
 * ASHEN SCUMM ENGINE
 * Hotspot — A named, clickable region in a room.
 * Supports polygon or rect shape, verb-action mapping, and enable/disable.
 */
export class Hotspot {
  /**
   * @param {object} def
   *   { id, name, shape: 'rect'|'poly', rect: {x,y,w,h}, points: [{x,y}...],
   *     actions: { 'Walk to': fn, 'Look at': fn, ... },
   *     cursor: 'hand'|'look'|'talk'|null,
   *     enabled: true }
   */
  constructor(def) {
    this.id      = def.id;
    this.name    = def.name    ?? def.id;
    this.shape   = def.shape   ?? 'rect';
    this.rect    = def.rect    ?? null;
    this.points  = def.points  ?? [];
    this.actions = def.actions ?? {};
    this.cursor  = def.cursor  ?? null;
    this.enabled = def.enabled !== false;
    this.visible = def.visible !== false; // for debug overlay
    this.layer   = def.layer   ?? 0;
    this.zOrder  = def.zOrder  ?? 0;
  }

  /** Test whether world-space point (wx, wy) is inside this hotspot. */
  contains(wx, wy) {
    if (!this.enabled) return false;
    return this.shape === 'poly'
      ? this._polyContains(wx, wy)
      : this._rectContains(wx, wy);
  }

  _rectContains(wx, wy) {
    const { x, y, w, h } = this.rect ?? {};
    return wx >= x && wx <= x + w && wy >= y && wy <= y + h;
  }

  /** Point-in-polygon (ray casting). */
  _polyContains(wx, wy) {
    const pts = this.points;
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y;
      const xj = pts[j].x, yj = pts[j].y;
      const intersect = (yi > wy) !== (yj > wy) &&
        wx < ((xj - xi) * (wy - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  /** Invoke the action for a given verb. Returns true if handled. */
  trigger(verb, context) {
    const handler = this.actions[verb];
    if (typeof handler === 'function') { handler(context); return true; }
    return false;
  }

  /** Debug: draw the hotspot boundary. */
  debugDraw(renderer) {
    if (!this.visible) return;
    const color = this.enabled ? 'rgba(0,255,128,0.35)' : 'rgba(255,0,0,0.25)';
    if (this.shape === 'poly' && this.points.length) {
      renderer.drawPolygon(this.points, color, this.enabled ? '#00ff80' : '#ff4444');
    } else if (this.rect) {
      const { x, y, w, h } = this.rect;
      renderer.fillRect(x, y, w, h, color);
      renderer.strokeRect(x, y, w, h, this.enabled ? '#00ff80' : '#ff4444');
    }
  }
}
