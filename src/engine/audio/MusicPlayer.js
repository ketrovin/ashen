/**
 * ASHEN SCUMM ENGINE
 * MusicPlayer — Manages background music with seamless crossfading and looping.
 */
export class MusicPlayer {
  constructor(audioEngine) {
    this._audio   = audioEngine;
    this._current = null;   // { handle, trackKey }
    this._pending = null;
    this._buffers = new Map();
    this.FADE_TIME = 1.5;   // seconds
  }

  /** Register a pre-loaded AudioBuffer under a key. */
  register(key, buffer) { this._buffers.set(key, buffer); }

  /** Play a track, crossfading from whatever is currently playing. */
  play(key, { loop = true, crossFade = true } = {}) {
    if (this._current?.trackKey === key) return;

    const buffer = this._buffers.get(key);
    if (!buffer) { console.warn(`[MusicPlayer] No buffer for key: ${key}`); return; }

    if (this._current && crossFade) {
      this._fadeOut(this._current.handle);
    } else if (this._current) {
      this._audio.stop(this._current.handle);
    }

    const handle = this._audio.play(buffer, 'music', { loop, volume: crossFade ? 0 : 1 });
    if (crossFade && handle) {
      this._audio.fade(handle.gain, 1, this.FADE_TIME);
    }
    this._current = { handle, trackKey: key };
  }

  /** Stop music with optional fadeout. */
  stop(fade = true) {
    if (!this._current) return;
    if (fade) {
      this._fadeOut(this._current.handle);
    } else {
      this._audio.stop(this._current.handle);
    }
    this._current = null;
  }

  _fadeOut(handle) {
    if (!handle) return;
    this._audio.fade(handle.gain, 0, this.FADE_TIME);
    setTimeout(() => this._audio.stop(handle), this.FADE_TIME * 1000 + 100);
  }

  get currentTrack() { return this._current?.trackKey ?? null; }
}
