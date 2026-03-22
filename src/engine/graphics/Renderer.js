/**
 * ASHEN SCUMM ENGINE
 * Renderer — Canvas 2D rendering pipeline.
 * Handles layers, parallax, camera, scaling, and debug overlays.
 */
export class Renderer {
  constructor(canvas, config = {}) {
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d');

    this.baseW = config.width   ?? 320;
    this.baseH = config.height  ?? 200;
    this.scale = 1;

    // Camera
    this.camera = { x: 0, y: 0, zoom: 1 };

    // Layer ordering (back to front)
    this.LAYERS = { BG: 0, WALKBEHIND: 1, ACTORS: 2, OBJECTS: 3, WALKFRONT: 4, UI: 5, DEBUG: 6 };

    this._drawCalls = [];
    this.debug = false;

    this._applyPixelFont();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  _applyPixelFont() {
    // Will be overridden by font config
    this.ctx.imageSmoothingEnabled = false;
  }

  resize() {
    const { innerWidth: W, innerHeight: H } = window;
    const scaleX = W / this.baseW;
    const scaleY = H / this.baseH;
    this.scale = Math.min(scaleX, scaleY);

    this.canvas.width  = this.baseW;
    this.canvas.height = this.baseH;
    this.canvas.style.width  = `${this.baseW * this.scale}px`;
    this.canvas.style.height = `${this.baseH * this.scale}px`;
    this.canvas.style.imageRendering = 'pixelated';

    this.ctx.imageSmoothingEnabled = false;
  }

  /** Clear the canvas. */
  clear(color = '#000') {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.baseW, this.baseH);
    this._drawCalls = [];
  }

  // --- World-space helpers ---
  worldToScreen(wx, wy) {
    return {
      x: (wx - this.camera.x) * this.camera.zoom,
      y: (wy - this.camera.y) * this.camera.zoom,
    };
  }

  // --- Drawing primitives ---
  drawImage(img, x, y, w, h) {
    if (!img) return;
    const s = this.worldToScreen(x, y);
    this.ctx.drawImage(img, s.x, s.y, w ?? img.width, h ?? img.height);
    this._drawCalls.push({ type: 'image', x, y });
  }

  drawImageDirect(img, x, y, w, h) {
    if (!img) return;
    this.ctx.drawImage(img, x, y, w ?? img.width, h ?? img.height);
  }

  drawSprite(img, sx, sy, sw, sh, dx, dy, dw, dh) {
    if (!img) return;
    const s = this.worldToScreen(dx, dy);
    this.ctx.drawImage(img, sx, sy, sw, sh, s.x, s.y, dw, dh);
  }

  fillRect(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    const s = this.worldToScreen(x, y);
    this.ctx.fillRect(s.x, s.y, w, h);
  }

  fillRectDirect(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(x, y, w, h);
  }

  strokeRect(x, y, w, h, color, lineWidth = 1) {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = lineWidth;
    const s = this.worldToScreen(x, y);
    this.ctx.strokeRect(s.x, s.y, w, h);
  }

  drawText(text, x, y, { font = '8px monospace', color = '#fff', align = 'left', baseline = 'top', shadow = false } = {}) {
    this.ctx.font      = font;
    this.ctx.textAlign = align;
    this.ctx.textBaseline = baseline;
    if (shadow) {
      this.ctx.fillStyle = '#000';
      this.ctx.fillText(text, x + 1, y + 1);
    }
    this.ctx.fillStyle = color;
    this.ctx.fillText(text, x, y);
  }

  drawLine(x1, y1, x2, y2, color = '#fff', lineWidth = 1) {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth   = lineWidth;
    this.ctx.beginPath();
    const s1 = this.worldToScreen(x1, y1);
    const s2 = this.worldToScreen(x2, y2);
    this.ctx.moveTo(s1.x, s1.y);
    this.ctx.lineTo(s2.x, s2.y);
    this.ctx.stroke();
  }

  drawPolygon(points, fillColor, strokeColor) {
    if (!points?.length) return;
    this.ctx.beginPath();
    const s0 = this.worldToScreen(points[0].x, points[0].y);
    this.ctx.moveTo(s0.x, s0.y);
    for (let i = 1; i < points.length; i++) {
      const s = this.worldToScreen(points[i].x, points[i].y);
      this.ctx.lineTo(s.x, s.y);
    }
    this.ctx.closePath();
    if (fillColor)   { this.ctx.fillStyle = fillColor; this.ctx.fill(); }
    if (strokeColor) { this.ctx.strokeStyle = strokeColor; this.ctx.stroke(); }
  }

  /** Alpha overlay for fades. */
  overlay(color, alpha) {
    this.ctx.globalAlpha = alpha;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.baseW, this.baseH);
    this.ctx.globalAlpha = 1;
  }

  /** Save/restore canvas state. */
  save()    { this.ctx.save(); }
  restore() { this.ctx.restore(); }

  /** Move camera smoothly to target. */
  panCamera(targetX, targetY, speed = 0.1) {
    this.camera.x += (targetX - this.camera.x) * speed;
    this.camera.y += (targetY - this.camera.y) * speed;
  }

  snapCamera(x, y) {
    this.camera.x = x;
    this.camera.y = y;
  }
}
