/**
 * ASHEN SCUMM ENGINE
 * AudioEngine — Web Audio API wrapper.
 * Manages Music, SFX, Voice, and Foley channels with independent volume.
 */
export class AudioEngine {
  constructor() {
    this._ctx = null;
    this._master = null;
    this._channels = {};
    this._initialized = false;

    // Volume settings (0.0 – 1.0)
    this.volumes = { master: 1, music: 0.7, sfx: 1, voice: 1, foley: 0.8 };
  }

  /** Must be called from a user gesture (click/keydown). */
  async init() {
    if (this._initialized) return;
    this._ctx = new (window.AudioContext || window.webkitAudioContext)();
    this._master = this._ctx.createGain();
    this._master.gain.value = this.volumes.master;
    this._master.connect(this._ctx.destination);

    for (const ch of ['music', 'sfx', 'voice', 'foley']) {
      const gain = this._ctx.createGain();
      gain.gain.value = this.volumes[ch];
      gain.connect(this._master);
      this._channels[ch] = gain;
    }

    this._initialized = true;
    if (this._ctx.state === 'suspended') await this._ctx.resume();
  }

  get ctx() { return this._ctx; }
  get initialized() { return this._initialized; }

  /** Play an AudioBuffer on a channel. Returns the source node. */
  play(buffer, channel = 'sfx', { loop = false, volume = 1, offset = 0 } = {}) {
    if (!this._initialized || !buffer) return null;
    const src = this._ctx.createBufferSource();
    src.buffer = buffer;
    src.loop   = loop;

    const gainNode = this._ctx.createGain();
    gainNode.gain.value = volume;
    src.connect(gainNode);
    gainNode.connect(this._channels[channel] ?? this._master);
    src.start(0, offset);
    return { source: src, gain: gainNode };
  }

  /** Fade a gain node over duration (seconds). */
  fade(gainNode, targetValue, duration) {
    if (!gainNode) return;
    gainNode.gain.linearRampToValueAtTime(targetValue, this._ctx.currentTime + duration);
  }

  /** Stop a source returned by play(). */
  stop(handle) {
    try { handle?.source?.stop(); } catch {}
  }

  /** Set channel volume (0-1). */
  setVolume(channel, value) {
    this.volumes[channel] = value;
    if (channel === 'master' && this._master) {
      this._master.gain.value = value;
    } else if (this._channels[channel]) {
      this._channels[channel].gain.value = value;
    }
  }

  suspend() { this._ctx?.suspend(); }
  resume()  { this._ctx?.resume(); }
}
