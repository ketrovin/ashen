/**
 * ASHEN SCUMM ENGINE
 * AssetLoader — Manages loading of all asset types with progress tracking.
 * Supports: images, audio buffers, JSON data, fonts, video.
 */
export class AssetLoader {
  constructor(audioCtx) {
    this._audioCtx = audioCtx;
    this._cache = new Map();
    this._queue = [];
    this._total = 0;
    this._loaded = 0;
    this.onProgress = null; // (loaded, total, assetName) => void
  }

  // --- Queueing ---
  queueImage(key, url)  { this._queue.push({ key, url, type: 'image' }); }
  queueAudio(key, url)  { this._queue.push({ key, url, type: 'audio' }); }
  queueJSON(key, url)   { this._queue.push({ key, url, type: 'json'  }); }
  queueFont(key, url, family) { this._queue.push({ key, url, type: 'font', family }); }
  queueVideo(key, url)  { this._queue.push({ key, url, type: 'video' }); }

  /** Load all queued assets. Returns a Promise. */
  async loadAll() {
    this._total = this._queue.length;
    this._loaded = 0;
    const tasks = this._queue.map(asset => this._loadAsset(asset));
    this._queue = [];
    await Promise.all(tasks);
  }

  async _loadAsset(asset) {
    try {
      let result;
      switch (asset.type) {
        case 'image':  result = await this._loadImage(asset.url);  break;
        case 'audio':  result = await this._loadAudio(asset.url);  break;
        case 'json':   result = await this._loadJSON(asset.url);   break;
        case 'font':   result = await this._loadFont(asset.url, asset.family); break;
        case 'video':  result = await this._loadVideo(asset.url);  break;
      }
      this._cache.set(asset.key, result);
    } catch (e) {
      console.warn(`[AssetLoader] Failed to load "${asset.key}" from ${asset.url}:`, e);
      this._cache.set(asset.key, null);
    }
    this._loaded++;
    this.onProgress?.(this._loaded, this._total, asset.key);
  }

  _loadImage(url) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = url;
    });
  }

  async _loadAudio(url) {
    const res = await fetch(url);
    const buf = await res.arrayBuffer();
    return this._audioCtx ? this._audioCtx.decodeAudioData(buf) : buf;
  }

  async _loadJSON(url) {
    const res = await fetch(url);
    return res.json();
  }

  async _loadFont(url, family) {
    const font = new FontFace(family, `url(${url})`);
    const loaded = await font.load();
    document.fonts.add(loaded);
    return loaded;
  }

  _loadVideo(url) {
    return new Promise((res, rej) => {
      const vid = document.createElement('video');
      vid.oncanplaythrough = () => res(vid);
      vid.onerror = rej;
      vid.src = url;
      vid.load();
    });
  }

  // --- Retrieval ---
  get(key) { return this._cache.get(key) ?? null; }
  has(key) { return this._cache.has(key); }

  get progress() {
    return this._total === 0 ? 1 : this._loaded / this._total;
  }
}
