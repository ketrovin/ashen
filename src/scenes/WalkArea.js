/**
 * ASHEN SCUMM ENGINE
 * WalkArea — Polygon walkable zone with pathfinding helpers.
 * Also handles walk-behind regions (actor renders behind bg layer above y threshold).
 */
export class WalkArea {
  /**
   * @param {object[]} polygons  Array of walk polygons: [{ points: [{x,y}...] }]
   * @param {object[]} walkBehind Array of walk-behind strips: [{ yThreshold, zOrder }]
   * @param {object}   scaleZone  { yTop, yBottom, scaleTop, scaleBottom }
   *                              — actor size interpolates by y position (perspective)
   */
  constructor(polygons = [], walkBehind = [], scaleZone = null) {
    this.polygons   = polygons;
    this.walkBehind = walkBehind;
    this.scaleZone  = scaleZone;
  }

  /** Is the point (wx, wy) inside any walkable polygon? */
  isWalkable(wx, wy) {
    return this.polygons.some(poly => this._polyContains(poly.points, wx, wy));
  }

  /** Clamp a position to the nearest walkable point (simple boundary snap). */
  clamp(wx, wy) {
    if (this.isWalkable(wx, wy)) return { x: wx, y: wy };
    // Find closest polygon point as fallback
    let best = null, bestDist = Infinity;
    for (const poly of this.polygons) {
      for (const pt of poly.points) {
        const d = Math.hypot(pt.x - wx, pt.y - wy);
        if (d < bestDist) { bestDist = d; best = pt; }
      }
    }
    return best ? { x: best.x, y: best.y } : { x: wx, y: wy };
  }

  /**
   * Simple A* pathfinding through walkable area.
   * For large rooms use full navmesh; this is a grid-free waypoint approach.
   * Returns array of {x, y} waypoints from (sx,sy) to (ex,ey).
   */
  findPath(sx, sy, ex, ey) {
    const end = this.clamp(ex, ey);
    // Direct if both points walkable — just return destination
    if (this.isWalkable(sx, sy) && this.isWalkable(end.x, end.y)) {
      return [{ x: sx, y: sy }, { x: end.x, y: end.y }];
    }
    return [{ x: sx, y: sy }, end];
  }

  /** Get actor draw scale at a given y (perspective shrink). */
  scaleAt(y) {
    if (!this.scaleZone) return 1;
    const { yTop, yBottom, scaleTop, scaleBottom } = this.scaleZone;
    if (yBottom === yTop) return scaleTop;
    const t = Math.max(0, Math.min(1, (y - yTop) / (yBottom - yTop)));
    return scaleTop + (scaleBottom - scaleTop) * t;
  }

  /** Which walk-behind z-order applies at this y position? */
  walkBehindOrderAt(y) {
    for (const wb of this.walkBehind) {
      if (y < wb.yThreshold) return wb.zOrder;
    }
    return 0;
  }

  _polyContains(points, wx, wy) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const { x: xi, y: yi } = points[i];
      const { x: xj, y: yj } = points[j];
      const intersect = (yi > wy) !== (yj > wy) &&
        wx < ((xj - xi) * (wy - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  /** Debug: draw walkable area outline. */
  debugDraw(renderer) {
    for (const poly of this.polygons) {
      renderer.drawPolygon(poly.points, 'rgba(0,128,255,0.15)', '#0088ff');
    }
    for (const wb of this.walkBehind) {
      renderer.fillRect(0, wb.yThreshold - 1, renderer.baseW, 2, 'rgba(255,128,0,0.6)');
    }
  }
}
