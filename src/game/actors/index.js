/**
 * ASHEN SCUMM — actors/index.js
 * Registers all actors and queues their sprite assets.
 */
import { Actor, FACING } from '../../actors/Actor.js';

export function registerActors(engine) {
  const { assets, world } = engine;

  // ── Player character ─────────────────────────────────────────────────────
  assets.queueImage('spr_player', 'assets/sprites/characters/player_sheet.png');

  const player = new Actor({
    id:        'player',
    name:      'Ash',
    spriteKey: 'spr_player',
    x:         160, y: 120,
    room:      'room_intro',
    facing:    FACING.RIGHT,
    walkSpeed: 55,
    talkColor: '#aaddff',
    isPlayer:  true,
    anims: {
      // Frame keys map to SpriteSheet grid indices
      idle_right:  { frames: [0],      fps: 1  },
      idle_left:   { frames: [4],      fps: 1  },
      walk_right:  { frames: [1,2,3],  fps: 8  },
      walk_left:   { frames: [5,6,7],  fps: 8  },
      talk_right:  { frames: [8,9],    fps: 6  },
      talk_left:   { frames: [10,11],  fps: 6  },
    },
  });

  world.player = player;
  world.actors.set(player.id, player);

  // ── NPCs ─────────────────────────────────────────────────────────────────
  assets.queueImage('spr_npc_oldman', 'assets/sprites/characters/oldman_sheet.png');

  const oldMan = new Actor({
    id:        'old_man',
    name:      'Old Man',
    spriteKey: 'spr_npc_oldman',
    x:         260, y: 118,
    room:      'room_intro',
    facing:    FACING.LEFT,
    walkSpeed: 30,
    talkColor: '#ffddaa',
    anims: {
      idle_left:  { frames: [0], fps: 1 },
      idle_right: { frames: [1], fps: 1 },
      talk_left:  { frames: [2,3], fps: 5 },
      talk_right: { frames: [4,5], fps: 5 },
    },
  });

  world.actors.set(oldMan.id, oldMan);

  // Add more actors here as you build them:
  // registerGuard(engine);
  // registerInnkeeper(engine);
}
