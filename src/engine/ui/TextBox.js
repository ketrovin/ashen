/**
 * ASHEN SCUMM ENGINE
 * TextBox — Speech bubbles, status bar text, and floating messages.
 * Handles word-wrap, speaker colour coding, and timed auto-dismiss.
 */
export class TextBox {
  constructor(renderer) {
    this._r   = renderer;
    this._msg = null;    // { text, speaker, color, x, y, duration, elapsed, portrait }
    this._statusText = '';
    this.CHARS_PER_LINE = 38;
    this.LINE_H = 9;
    this.PADDING = 4;
    this.STATUS_Y = 148; // line above verb bar
  }

  /** Show a speech line above a character. */
  say(text, { speaker = null, color = '#ffffff', x = 160, y = 10, duration } = {}) {
    const lines    = this._wrap(text, this.CHARS_PER_LINE);
    const dur      = duration ?? Math.max(2000, text.length * 55);
    this._msg    = { lines, speaker, color, x, y: Math.max(4, y), duration: dur, elapsed: 0 };
    return new Promise(res => { this._msg._resolve = res; });
  }

  /** Set the status-bar description text (verb + hotspot name). */
  setStatus(text) { this._statusText = text; }

  update(dt) {
    if (!this._msg) return;
    this._msg.elapsed += dt * 1000;
    if (this._msg.elapsed >= this._msg.duration) {
      this._msg._resolve?.();
      this._msg = null;
    }
  }

  /** Advance / dismiss the current speech line. */
  advance() {
    if (this._msg) {
      this._msg._resolve?.();
      this._msg = null;
    }
  }

  render() {
    const r = this._r;

    // Status bar text
    if (this._statusText) {
      r.drawText(this._statusText, 160, this.STATUS_Y, {
        font:     '6px monospace',
        color:    '#ffff88',
        align:    'center',
        baseline: 'top',
        shadow:   true,
      });
    }

    if (!this._msg) return;

    const { lines, color, x, y } = this._msg;
    const bw  = Math.min(300, this.CHARS_PER_LINE * 4 + this.PADDING * 2);
    const bh  = lines.length * this.LINE_H + this.PADDING * 2;
    const bx  = Math.max(2, Math.min(x - bw / 2, this._r.baseW - bw - 2));
    const by  = Math.max(2, y - bh - 4);

    // Shadow box
    r.ctx.fillStyle = 'rgba(0,0,0,0.6)';
    r.ctx.fillRect(bx + 1, by + 1, bw, bh);
    // Box
    r.ctx.fillStyle = 'rgba(10,10,30,0.85)';
    r.ctx.fillRect(bx, by, bw, bh);
    r.ctx.strokeStyle = color;
    r.ctx.lineWidth = 0.5;
    r.ctx.strokeRect(bx, by, bw, bh);

    // Lines
    lines.forEach((line, i) => {
      r.drawText(line, bx + this.PADDING, by + this.PADDING + i * this.LINE_H, {
        font:  '6px monospace',
        color,
        align: 'left',
        baseline: 'top',
      });
    });
  }

  _wrap(text, maxChars) {
    const words  = text.split(' ');
    const lines  = [];
    let   line   = '';
    for (const word of words) {
      if ((line + (line ? ' ' : '') + word).length > maxChars) {
        if (line) lines.push(line);
        line = word;
      } else {
        line = line ? `${line} ${word}` : word;
      }
    }
    if (line) lines.push(line);
    return lines;
  }
}
