/**
 * ASHEN SCUMM ENGINE
 * VerbBar — Classic 9-verb SCUMM interface rendered on the UI layer.
 */
import { VERBS } from '../input/VerbSystem.js';

export class VerbBar {
  constructor(renderer, verbSystem, config = {}) {
    this._r    = renderer;
    this._vs   = verbSystem;

    // Layout — sits at the bottom of the screen
    this.x     = config.x      ?? 0;
    this.y     = config.y      ?? 154;  // for 320x200
    this.w     = config.w      ?? 160;
    this.h     = config.h      ?? 46;
    this.cols  = config.cols   ?? 2;

    this._verbList = Object.values(VERBS);
    this._verbW = this.w / this.cols;
    this._verbH = this.h / Math.ceil(this._verbList.length / this.cols);

    this._hovered = null;
    this.font   = config.font  ?? '6px monospace';
    this.colorNormal   = '#c0c0c0';
    this.colorHover    = '#ffff00';
    this.colorActive   = '#ffffff';
    this.colorBg       = '#1a1a2e';
    this.colorBorder   = '#333355';
  }

  /** Check if screen coords hit a verb (called from InputManager). */
  hitTest(sx, sy) {
    if (sx < this.x || sx > this.x + this.w) return null;
    if (sy < this.y || sy > this.y + this.h)  return null;
    const col = Math.floor((sx - this.x) / this._verbW);
    const row = Math.floor((sy - this.y) / this._verbH);
    const idx = row * this.cols + col;
    return this._verbList[idx] ?? null;
  }

  onMouseMove(sx, sy) { this._hovered = this.hitTest(sx, sy); }

  onClick(sx, sy) {
    const verb = this.hitTest(sx, sy);
    if (verb) { this._vs.selectVerb(verb); return true; }
    return false;
  }

  render() {
    const r = this._r;
    // Background panel
    r.fillRectDirect(this.x, this.y, this.w, this.h, this.colorBg);

    this._verbList.forEach((verb, i) => {
      const col = i % this.cols;
      const row = Math.floor(i / this.cols);
      const vx  = this.x + col * this._verbW;
      const vy  = this.y + row * this._verbH;

      // Highlight active / hovered
      const isActive  = this._vs.activeVerb === verb;
      const isHovered = this._hovered === verb;

      if (isActive || isHovered) {
        r.fillRectDirect(vx + 1, vy + 1, this._verbW - 2, this._verbH - 2,
          isActive ? '#2a2a5e' : '#22224a');
      }

      // Border
      r.ctx.strokeStyle = this.colorBorder;
      r.ctx.lineWidth   = 0.5;
      r.ctx.strokeRect(vx, vy, this._verbW, this._verbH);

      // Label
      const color = isActive ? this.colorActive : isHovered ? this.colorHover : this.colorNormal;
      r.drawText(verb, vx + this._verbW / 2, vy + this._verbH / 2, {
        font:     this.font,
        color,
        align:    'center',
        baseline: 'middle',
        shadow:   true,
      });
    });
  }
}
