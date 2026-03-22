/**
 * ASHEN SCUMM — room_intro.js
 * Demo introductory room: a dark cobblestone street at night.
 * Demonstrates hotspots, exits, objects, and an entry cutscene.
 */
import { Room }    from '../../scenes/Room.js';
import { VERBS }   from '../../engine/input/VerbSystem.js';

export function introRoom(engine) {
  const { assets, script } = engine;

  // Queue this room's assets
  assets.queueImage('bg_intro', 'assets/backgrounds/rooms/intro.png');
  assets.queueImage('obj_door', 'assets/sprites/objects/door_closed.png');

  return new Room({
    id:         'room_intro',
    name:       'The Ashen Street',
    background: 'bg_intro',
    width:      320,
    height:     144,
    music:      'music_intro',

    walkArea: {
      polygons: [{
        points: [
          { x: 0,   y: 90  },
          { x: 320, y: 90  },
          { x: 320, y: 144 },
          { x: 0,   y: 144 },
        ],
      }],
      walkBehind: [
        { yThreshold: 110, zOrder: 5 },
      ],
      scaleZone: { yTop: 90, yBottom: 144, scaleTop: 0.6, scaleBottom: 1.0 },
    },

    hotspots: [
      {
        id:     'hs_notice_board',
        name:   'Notice Board',
        shape:  'rect',
        rect:   { x: 240, y: 60, w: 40, h: 50 },
        cursor: 'look',
        actions: {
          [VERBS.LOOK_AT]: (ctx) => {
            ctx.actor?.say("A recruitment notice. Someone's offering coin for odd jobs.", null,
              engine.textBox, engine.sfx);
          },
          [VERBS.PICK_UP]: (ctx) => {
            ctx.actor?.say("I'll leave it up. Others might need to see it.", null,
              engine.textBox, engine.sfx);
          },
        },
      },
      {
        id:    'hs_drain',
        name:  'Storm Drain',
        shape: 'poly',
        points: [
          { x: 60, y: 130 }, { x: 90, y: 130 },
          { x: 90, y: 144 }, { x: 60, y: 144 },
        ],
        actions: {
          [VERBS.LOOK_AT]: (ctx) => {
            ctx.actor?.say("Dark. Wet. Smells like regret.", null, engine.textBox, engine.sfx);
          },
        },
      },
    ],

    exits: [
      {
        id:         'exit_to_tavern',
        hotspot:    'hs_door_tavern',  // defined as object hotspot below
        targetRoom: 'room_tavern',
        targetX:    30,
        targetY:    120,
      },
    ],

    objects: [
      {
        id:        'obj_door',
        spriteKey: 'obj_door',
        x:         10,
        y:         50,
        zOrder:    3,
        state:     'closed',
        hotspot: {
          id:    'hs_door_tavern',
          name:  'Tavern Door',
          shape: 'rect',
          rect:  { x: 10, y: 50, w: 28, h: 60 },
          actions: {
            [VERBS.OPEN]: (ctx) => {
              engine.world.currentRoom?.setObjectState('obj_door', 'open');
              ctx.actor?.say("The door groans open.", null, engine.textBox, engine.sfx);
            },
            [VERBS.LOOK_AT]: (ctx) => {
              ctx.actor?.say("A heavy oak door with iron fittings.", null, engine.textBox, engine.sfx);
            },
          },
        },
      },
    ],

    // Entry cutscene — runs once
    async onEnter(ctx) {
      if (ctx.world?.hasSeen('cutscene_intro')) return;
      ctx.world?.markCutsceneSeen('cutscene_intro');

      await ctx.wait(0.5);
      await ctx.say('player',
        "The city feels different tonight. Quieter. Like it's holding its breath.");
      await ctx.wait(0.3);
    },
  });
}
