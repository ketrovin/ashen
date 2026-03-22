/**
 * ASHEN SCUMM ENGINE
 * SoundPlayer — One-shot and looping SFX/foley/voice playback.
 */
export class SoundPlayer {
  constructor(audioEngine) {
    this._audio   = audioEngine;
    this._buffers = new Map();
    this._active  = new Set();   // currently playing handles
  }

  register(key, buffer) { this._buffers.set(key, buffer); }

  /**
   * Play a sound.
   * @param {string} key - registered buffer key
   * @param {string} channel - 'sfx' | 'foley' | 'voice'
   * @param {object} opts - { loop, volume, onEnd }
   * @returns {object|null} handle (pass to stop() to cancel early)
   */
  play(key, channel = 'sfx', { loop = false, volume = 1, onEnd } = {}) {
    const buffer = this._buffers.get(key);
    if (!buffer) { console.warn(`[SoundPlayer] No buffer: ${key}`); return null; }

    const handle = this._audio.play(buffer, channel, { loop, volume });
    if (!handle) return null;

    this._active.add(handle);
    if (!loop) {
      const duration = buffer.duration * 1000;
      setTimeout(() => {
        this._active.delete(handle);
        onEnd?.();
      }, duration + 50);
    }
    return handle;
  }

  stop(handle) {
    this._audio.stop(handle);
    this._active.delete(handle);
  }

  stopAll() {
    this._active.forEach(h => this._audio.stop(h));
    this._active.clear();
  }

  /** Play a voice line and return a Promise that resolves when done. */
  async speak(key, volume = 1) {
    return new Promise(resolve => {
      this.play(key, 'voice', { loop: false, volume, onEnd: resolve });
    });
  }
}
