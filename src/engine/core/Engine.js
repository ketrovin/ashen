/**
 * ASHEN SCUMM ENGINE
 * Engine — Orchestrator. Wires all subsystems together and manages the room loop.
 * Deliberately thin: delegates everything to focused modules.
 */
import { World }          from './World.js';
import { GameLoop }       from './GameLoop.js';
import { AssetLoader }    from './AssetLoader.js';
import { SaveManager }    from './SaveManager.js';
import { EventBus }       from './EventBus.js';
import { StateMachine, STATES } from './StateMachine.js';
import { Renderer }       from '../graphics/Renderer.js';
import { AudioEngine }    from '../audio/AudioEngine.js';
import { MusicPlayer }    from '../audio/MusicPlayer.js';
import { SoundPlayer }    from '../audio/SoundPlayer.js';
import { InputManager }   from '../input/InputManager.js';
import { VerbSystem }     from '../input/VerbSystem.js';
import { ScriptEngine }   from '../scripting/ScriptEngine.js';
import { DialogueEngine } from '../scripting/DialogueEngine.js';
import { VerbBar }        from '../ui/VerbBar.js';
import { InventoryPanel } from '../ui/InventoryPanel.js';
import { TextBox }        from '../ui/TextBox.js';
import { Inventory }      from '../../items/Inventory.js';
import { EVENTS }         from './EventBus.js';

export class Engine {
  constructor(canvas, config = {}) {
    this.canvas  = canvas;
    this.config  = config;

    // ── Core subsystems ──────────────────────────────────────────────────────
    this.bus      = new EventBus();
    this.world    = new World();
    this.renderer = new Renderer(canvas, config.display ?? {});
    this.audio    = new AudioEngine();
    this.music    = new MusicPlayer(this.audio);
    this.sfx      = new SoundPlayer(this.audio);
    this.assets   = new AssetLoader(null); // audioCtx set after init()
    this.saves    = new SaveManager(config.gameId ?? 'ashen');
    this.states   = new StateMachine(this.bus);
    this.input    = new InputManager(canvas, this.renderer);
    this.verbs    = new VerbSystem(this.bus);
    this.script   = new ScriptEngine(this.world, this.bus);
    this.dialogue = new DialogueEngine(this.bus, this.sfx);
    this.textBox  = new TextBox(this.renderer);
    this.verbBar  = new VerbBar(this.renderer, this.verbs, config.verbBar ?? {});
    this.inventory= new Inventory(this.bus);
    this.invPanel = new InventoryPanel(this.renderer, this.verbs, config.inventory ?? {});

    this._loop    = new GameLoop({
      update: (dt) => this._update(dt),
      render: (alpha) => this._render(alpha),
      fps:    config.fps ?? 60,
    });

    this.debug = config.debug ?? false;
    this._fadeAlpha = 0;
    this._fadeDir   = null;

    // Stitch world refs
    this._wireWorld();
  }

  _wireWorld() {
    const w       = this.world;
    w.renderer    = this.renderer;
    w.assets      = this.assets;
    w.audio       = this.audio;
    w.music       = this.music;
    w.sfx         = this.sfx;
    w.bus         = this.bus;
    w.script      = this.script;
    w.dialogue    = this.dialogue;
    w.saves       = this.saves;
    w.inventory   = this.inventory;
  }

  // ─── INITIALISE ──────────────────────────────────────────────────────────

  /**
   * Call once on first user interaction to unlock audio,
   * then pass the queue of initial assets and the state setup callback.
   */
  async init({ setupStates, queueAssets } = {}) {
    await this.audio.init();
    this.assets = new AssetLoader(this.audio.ctx);
    this.world.assets = this.assets;

    // Wire input callbacks
    this.input.onMouseMove = ({ x, y }) => {
      this.verbBar.onMouseMove(x, y);
      this.invPanel.onMouseMove(x, y);
      const hovered = this.world.currentRoom?.hotspotAt(x + this.renderer.camera.x, y + this.renderer.camera.y);
      this.textBox.setStatus(this.verbs.describeAction(hovered?.name ?? null));
      this.bus.emit(EVENTS.HOTSPOT_HOVER, { hotspot: hovered });
    };

    this.input.onClick = ({ x, y, wx, wy }) => {
      if (this.verbBar.onClick(x, y)) return;
      if (this.invPanel.onClick(x, y)) return;
      if (this.textBox._msg) { this.textBox.advance(); return; }
      if (this.dialogue.isActive) return;
      this._handleWorldClick(wx, wy);
    };

    this.input.onRightClick = () => { this.verbs.reset(); };

    // Let the game register its own states
    setupStates?.(this.states, this);

    // Queue and load assets
    queueAssets?.(this.assets);
    await this.assets.loadAll();

    this.bus.emit(EVENTS.ENGINE_READY);
    this._loop.start();
  }

  // ─── WORLD CLICK ─────────────────────────────────────────────────────────

  _handleWorldClick(wx, wy) {
    const room = this.world.currentRoom;
    if (!room) return;

    // Check for exit first
    const exit = room.exitAt(wx, wy);
    if (exit) { this.loadRoom(exit.targetRoom, exit.targetX, exit.targetY); return; }

    // Check hotspot
    const hotspot = room.hotspotAt(wx, wy);
    if (hotspot) {
      this.bus.emit(EVENTS.HOTSPOT_CLICK, { hotspot });
      this.verbs.interact(hotspot, this.world.player);
      return;
    }

    // Walk to clicked position
    if (this.world.player) {
      this.world.player.walkTo(wx, wy, room.walkArea);
    }
  }

  // ─── ROOM MANAGEMENT ─────────────────────────────────────────────────────

  async loadRoom(roomId, entryX, entryY) {
    const room = this.world.rooms.get(roomId);
    if (!room) { console.error(`[Engine] Room not found: ${roomId}`); return; }

    // Save outgoing room state
    const prev = this.world.currentRoom;
    if (prev) {
      this.world.roomStates.set(prev.id, prev.getState());
      await prev.exit(this._scriptCtx());
    }

    this.bus.emit(EVENTS.ROOM_LOADING, { roomId });
    this.world.currentRoom = room;

    // Apply saved room state if returning
    const savedState = this.world.roomStates.get(roomId);
    if (savedState) room.applyState(savedState);

    // Position player
    if (this.world.player && entryX !== undefined) {
      this.world.player.x = entryX;
      this.world.player.y = entryY;
      this.world.player.room = roomId;
    }

    // Start room music
    if (room.music) this.music.play(room.music);

    await room.enter(this._scriptCtx());
    this.bus.emit(EVENTS.ROOM_LOADED, { room });

    // Autosave on room change
    this.saves.autoSave(this.world, this.canvas);
  }

  _scriptCtx() { return this.script._buildContext(); }

  // ─── UPDATE ──────────────────────────────────────────────────────────────

  _update(dt) {
    this.world.playtime += dt;
    this.states.update(dt);
    this.textBox.update(dt);

    // Update actors in current room
    const room = this.world.currentRoom;
    if (room) {
      for (const actor of this.world.actors.values()) {
        if (actor.room === room.id) {
          actor.update(dt, room.walkArea);
        }
      }
    }

    // Screen fade
    this._updateFade(dt);

    this.input.flush();
  }

  _updateFade(dt) {
    const f = this.world.fade;
    if (!f) return;
    f.elapsed += dt;
    const t = Math.min(1, f.elapsed / f.duration);
    this._fadeAlpha = f.dir === 'out' ? t : 1 - t;
    if (t >= 1) { f.done?.(); this.world.fade = null; }
  }

  // ─── RENDER ──────────────────────────────────────────────────────────────

  _render(alpha) {
    this.renderer.clear();

    // Room pass
    const room = this.world.currentRoom;
    if (room) {
      room.render(this.renderer, this.assets, this.debug);

      // Actors sorted by y (painter's algorithm)
      const roomActors = [...this.world.actors.values()]
        .filter(a => a.room === room.id && a.visible)
        .sort((a, b) => a.y - b.y);

      for (const actor of roomActors) {
        const scale = room.walkArea.scaleAt(actor.y);
        actor.render(this.renderer, this.assets, scale);
      }
    }

    // UI pass (always on top)
    this.verbBar.render();
    this.invPanel.render();
    this.textBox.render();

    // States can render additional overlays
    this.states.render(this.renderer);

    // Fade overlay
    if (this._fadeAlpha > 0) {
      this.renderer.overlay('#000', this._fadeAlpha);
    }

    // Debug HUD
    if (this.debug) this._renderDebugHUD();
  }

  _renderDebugHUD() {
    const stats = this._loop.stats;
    this.renderer.drawText(
      `FPS:${stats.fps} U:${stats.updateTime.toFixed(1)}ms R:${stats.renderTime.toFixed(1)}ms`,
      2, 2, { font: '5px monospace', color: '#00ff00' }
    );
  }

  // ─── SAVE / LOAD SHORTCUTS ───────────────────────────────────────────────

  save(slot)  { return this.saves.save(this.world, slot, this.canvas); }
  load(slot)  {
    const data = this.saves.load(slot);
    if (data) {
      this.saves.applyToWorld(data, this.world);
      this.loadRoom(data.room);
    }
    return !!data;
  }
  quickSave() { return this.saves.quickSave(this.world, this.canvas); }
  quickLoad() {
    const data = this.saves.quickLoad();
    if (data) { this.saves.applyToWorld(data, this.world); this.loadRoom(data.room); }
    return !!data;
  }

  // ─── LIFECYCLE ───────────────────────────────────────────────────────────

  pause()  { this._loop.stop();  this.audio.suspend(); this.bus.emit(EVENTS.ENGINE_PAUSED); }
  resume() { this._loop.start(); this.audio.resume();  this.bus.emit(EVENTS.ENGINE_RESUMED); }
}
