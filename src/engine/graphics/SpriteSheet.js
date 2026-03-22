/**
 * ASHEN SCUMM ENGINE
 * SpriteSheet — Parses and draws sprite sheets.
 * Supports grid-based sheets and JSON atlas format.
 */
export class SpriteSheet {
  /**
   * @param {HTMLImageElement} img
   * @param {object} config
   *   Grid mode: { frameW, frameH, cols?, rows? }
   *   Atlas mode: { atlas: { frameName: {x,y,w,h}, ... } }
   */
  constructor(img, config = {}) {
    this.img = img;
    this._frames = new Map();

    if (config.atlas) {
      // JSON atlas mode
      for (const [name, rect] of Object.entries(config.atlas)) {
        this._frames.set(name, rect);
      }
    } else if (config.frameW) {
      // Grid mode
      const cols = config.cols ?? Math.floor(img.width  / config.frameW);
      const rows = config.rows ?? Math.floor(img.height / config.frameH);
      let i = 0;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          this._frames.set(i++, {
            x: col * config.frameW,
            y: row * config.frameH,
            w: config.frameW,
            h: config.frameH,
          });
        }
      }
    }
  }

  /** Get a frame rect by name or index. */
  getFrame(key) { return this._frames.get(key) ?? null; }

  /** Draw a frame at dx, dy on the given canvas context. */
  draw(ctx, key, dx, dy, dw, dh, flipX = false, flipY = false) {
    const f = this.getFrame(key);
    if (!f || !this.img) return;

    ctx.save();
    if (flipX || flipY) {
      ctx.translate(dx + (flipX ? (dw ?? f.w) : 0), dy + (flipY ? (dh ?? f.h) : 0));
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      ctx.drawImage(this.img, f.x, f.y, f.w, f.h, 0, 0, dw ?? f.w, dh ?? f.h);
    } else {
      ctx.drawImage(this.img, f.x, f.y, f.w, f.h, dx, dy, dw ?? f.w, dh ?? f.h);
    }
    ctx.restore();
  }

  get frameCount() { return this._frames.size; }
  get frameKeys()  { return [...this._frames.keys()]; }
}
