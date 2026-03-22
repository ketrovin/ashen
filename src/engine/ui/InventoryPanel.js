/**
 * ASHEN SCUMM ENGINE
 * InventoryPanel — On-screen inventory with scrolling, item descriptions, and drag hints.
 */
export class InventoryPanel {
  constructor(renderer, verbSystem, config = {}) {
    this._r  = renderer;
    this._vs = verbSystem;

    // Layout — right side of UI bar
    this.x    = config.x  ?? 160;
    this.y    = config.y  ?? 154;
    this.w    = config.w  ?? 160;
    this.h    = config.h  ?? 46;
    this.cols = config.cols ?? 4;
    this.rows = config.rows ?? 2;

    this._items   = [];   // Item objects
    this._scroll  = 0;    // row offset
    this._hovered = null;
    this._selected = null;

    this.cellW = this.w / this.cols;
    this.cellH = this.h / this.rows;

    this.colorBg     = '#0d0d1a';
    this.colorBorder = '#333355';
    this.colorHover  = '#22224a';
    this.colorSelect = '#2a2a5e';
    this.font        = '5px monospace';
  }

  setItems(items) { this._items = items; }

  _visibleItems() {
    const start = this._scroll * this.cols;
    return this._items.slice(start, start + this.cols * this.rows);
  }

  hitTest(sx, sy) {
    if (sx < this.x || sx > this.x + this.w) return null;
    if (sy < this.y || sy > this.y + this.h) return null;
    const col = Math.floor((sx - this.x) / this.cellW);
    const row = Math.floor((sy - this.y) / this.cellH);
    const idx = row * this.cols + col;
    return this._visibleItems()[idx] ?? null;
  }

  onMouseMove(sx, sy) { this._hovered = this.hitTest(sx, sy); }

  onClick(sx, sy) {
    const item = this.hitTest(sx, sy);
    if (!item) return false;
    this._selected = item;
    this._vs.interact(item, null);
    return true;
  }

  scrollUp()   { if (this._scroll > 0) this._scroll--; }
  scrollDown() {
    const maxScroll = Math.max(0, Math.ceil(this._items.length / this.cols) - this.rows);
    if (this._scroll < maxScroll) this._scroll++;
  }

  render() {
    const r = this._r;
    r.fillRectDirect(this.x, this.y, this.w, this.h, this.colorBg);

    const visible = this._visibleItems();
    visible.forEach((item, i) => {
      const col = i % this.cols;
      const row = Math.floor(i / this.cols);
      const cx  = this.x + col * this.cellW;
      const cy  = this.y + row * this.cellH;

      const isHovered  = this._hovered  === item;
      const isSelected = this._selected === item;

      r.fillRectDirect(cx + 1, cy + 1, this.cellW - 2, this.cellH - 2,
        isSelected ? this.colorSelect : isHovered ? this.colorHover : this.colorBg);
      r.ctx.strokeStyle = this.colorBorder;
      r.ctx.lineWidth = 0.5;
      r.ctx.strokeRect(cx, cy, this.cellW, this.cellH);

      // Draw item sprite if available
      if (item.sprite) {
        const iw = Math.min(item.sprite.width,  this.cellW - 4);
        const ih = Math.min(item.sprite.height, this.cellH - 8);
        r.drawImageDirect(item.sprite, cx + (this.cellW - iw) / 2, cy + 2, iw, ih);
      } else {
        // Fallback: item name text
        r.drawText(item.shortName ?? item.name?.substring(0, 6) ?? '?',
          cx + this.cellW / 2, cy + this.cellH / 2,
          { font: this.font, color: '#aaaacc', align: 'center', baseline: 'middle' });
      }
    });

    // Scroll arrows
    if (this._scroll > 0) {
      r.drawText('▲', this.x + this.w - 8, this.y + 4,
        { font: '6px sans-serif', color: '#8888aa', align: 'center' });
    }
    if (this._items.length > this.cols * (this._scroll + this.rows)) {
      r.drawText('▼', this.x + this.w - 8, this.y + this.h - 6,
        { font: '6px sans-serif', color: '#8888aa', align: 'center' });
    }
  }
}
