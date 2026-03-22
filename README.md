# ASHEN SCUMM — Engine Framework

A modern, modular SCUMM-style point-and-click adventure game engine built in vanilla JavaScript (ES modules). No build step required — open `index.html` in a browser via a local server.

---

## Quick Start

```bash
# Any static file server works:
npx serve .
# or
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

---

## Project Structure

```
ashen/
├── index.html                    # Entry HTML — canvas + splash overlay
├── style.css                     # Global styles (splash, canvas centering)
├── config/
│   └── engine.config.js          # Central config (resolution, fps, volumes, UI)
│
├── src/
│   ├── main.js                   # Thin entry point — wires Engine on first click
│   │
│   ├── engine/                   # ── CORE ENGINE (no game logic) ──────────────
│   │   ├── core/
│   │   │   ├── Engine.js         # Orchestrator — wires all subsystems
│   │   │   ├── World.js          # Shared state container (plain data bag)
│   │   │   ├── EventBus.js       # Pub/sub event system + EVENTS constants
│   │   │   ├── StateMachine.js   # Game state machine (push/pop/transition)
│   │   │   ├── GameLoop.js       # Fixed-timestep RAF loop with stats
│   │   │   ├── AssetLoader.js    # Multi-type asset loader with progress
│   │   │   └── SaveManager.js    # 20-slot save system with full world serialisation
│   │   ├── audio/
│   │   │   ├── AudioEngine.js    # Web Audio API wrapper (master + 4 channels)
│   │   │   ├── MusicPlayer.js    # Crossfading music with loop control
│   │   │   └── SoundPlayer.js    # SFX / foley / voice (async speak support)
│   │   ├── graphics/
│   │   │   ├── Renderer.js       # Canvas 2D renderer with camera + layers
│   │   │   ├── SpriteSheet.js    # Grid + JSON-atlas sprite sheet parser
│   │   │   └── AnimationSystem.js# Frame animation with pingpong/loop/callbacks
│   │   ├── input/
│   │   │   ├── InputManager.js   # Mouse/keyboard/touch → world coords
│   │   │   └── VerbSystem.js     # Classic SCUMM verbs + two-part verb logic
│   │   ├── scripting/
│   │   │   ├── ScriptEngine.js   # Async cutscene runner with rich API
│   │   │   └── DialogueEngine.js # Branching dialogue tree with voice + choices
│   │   └── ui/
│   │       ├── VerbBar.js        # 9-verb SCUMM UI bar
│   │       ├── InventoryPanel.js # Scrollable inventory with item sprites
│   │       └── TextBox.js        # Speech bubbles + status bar
│   │
│   ├── scenes/                   # ── SCENE PRIMITIVES ─────────────────────────
│   │   ├── Room.js               # Room: bg, hotspots, walk area, exits, objects
│   │   ├── Hotspot.js            # Rect/polygon hotspot with verb-action dispatch
│   │   └── WalkArea.js           # Walkable polygons, perspective scale, pathfind
│   │
│   ├── actors/
│   │   └── Actor.js              # Character: walk, talk, animate, save/load
│   │
│   ├── items/
│   │   ├── Item.js               # Inventory item: verbs, state, combine rules
│   │   └── Inventory.js          # Item collection with stacking + events
│   │
│   └── game/                     # ── GAME-SPECIFIC CONTENT ────────────────────
│       ├── bootstrap.js          # Registers states, rooms, actors, items
│       ├── states/
│       │   ├── LoadingState.js   # Progress bar loading screen
│       │   ├── MenuState.js      # Main menu (New/Continue/Load/Options)
│       │   └── GameState.js      # Active play + Pause + Credits states
│       ├── rooms/
│       │   ├── index.js          # Room registry (add rooms here)
│       │   └── room_intro.js     # Demo intro room with hotspots + cutscene
│       ├── actors/
│       │   └── index.js          # Actor registry (player + NPCs)
│       └── items/
│           └── index.js          # Item registry (all inventory definitions)
│
└── assets/
    ├── sprites/
    │   ├── characters/           # Character sprite sheets (PNG)
    │   ├── objects/              # Room prop sprites (PNG)
    │   ├── ui/items/             # Inventory item icons (PNG)
    │   ├── effects/              # Particle / VFX sprites
    │   └── cursors/              # Custom cursor sprites
    ├── backgrounds/
    │   ├── rooms/                # Room background images (PNG)
    │   └── cutscenes/            # Cutscene backgrounds
    ├── audio/
    │   ├── music/themes/         # Music tracks (OGG/MP3)
    │   ├── music/ambient/        # Ambient loops
    │   ├── foley/footsteps/      # Footstep sounds per surface
    │   ├── foley/interactions/   # Object interaction sounds
    │   ├── sfx/ui/               # UI click/confirm sounds
    │   ├── sfx/environment/      # Environmental one-shots
    │   ├── voice/dialogue/       # Voiced dialogue lines
    │   └── voice/narration/      # Narration/inner monologue
    ├── fonts/                    # Custom bitmap/web fonts
    ├── shaders/                  # Future WebGL shader source
    ├── video/cutscenes/          # Pre-rendered video cutscenes
    ├── video/logos/              # Intro logo videos
    └── data/
        ├── rooms/                # Room definition JSON
        ├── actors/               # Actor definition JSON
        ├── items/                # Item definition JSON
        ├── scripts/              # External script JSON
        ├── strings/              # Localisation string tables
        ├── animations/           # Animation definition JSON
        └── cursors/              # Cursor definition JSON

```

---

## Key Design Principles

- **Modular** — every file has one job. `main.js` only bootstraps.
- **Additive** — new features extend existing modules; broken things get fixed in the same PR.
- **No build step** — plain ES modules, works with `npx serve` or any static host.
- **Scalable saves** — 20 manual slots + auto/quick/backup, full world state serialised.
- **SCUMM-faithful** — 9 verbs, two-part USE…WITH, walk areas with perspective, room exits, z-ordered actors.

---

## Adding Content

### New Room
1. Create `src/game/rooms/room_yourroom.js` (copy `room_intro.js`)
2. Import and add it in `src/game/rooms/index.js`
3. Add background PNG to `assets/backgrounds/rooms/`

### New Actor
1. Add sprite sheet to `assets/sprites/characters/`
2. Define in `src/game/actors/index.js`

### New Item
1. Add icon PNG to `assets/sprites/ui/items/`
2. Define in `src/game/items/index.js`

### New Music / SFX
1. Drop audio file in the appropriate `assets/audio/` subfolder
2. Register with `engine.assets.queueAudio(key, url)` and then `engine.music.register(key, buffer)` or `engine.sfx.register(key, buffer)`

---

## Save System

| Slot | Key | Description |
|------|-----|-------------|
| 0–19 | Manual | Player-named save slots |
| `auto` | Autosave | Written automatically on room transitions |
| `quick` | Quicksave | F5 to save, F9 to load |
| `backup` | Backup | Written before risky transitions |

**Keyboard shortcuts in-game:**
- `F5` — Quicksave
- `F9` — Quickload
- `F1` — Toggle debug overlay
- `Esc` — Pause menu

---

## Move to X:\ashen

```powershell
robocopy "C:\Users\ketro\.gemini\antigravity\scratch\ashen" "X:\ashen" /E /MOVE
```

> Run this in PowerShell to move the entire project to your X drive.
