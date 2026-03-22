/**
 * ASHEN SCUMM — items/index.js
 * Registers all inventory item definitions and queues their icon sprites.
 */
import { Item } from '../../items/Item.js';
import { VERBS } from '../../engine/input/VerbSystem.js';

export function registerItems(engine) {
  const { assets, world } = engine;

  const defs = [

    new Item({
      id:          'item_coin',
      name:        'Gold Coin',
      shortName:   'Coin',
      description: 'An old coin. Someone scratched a rune into it.',
      spriteKey:   'icon_coin',
      actions: {
        [VERBS.LOOK_AT]: (ctx) => {
          ctx.actor?.say("Heads or tails? Neither — it's a rune.", null,
            engine.textBox, engine.sfx);
        },
        [VERBS.USE]: (ctx) => {
          ctx.actor?.say("I flip it. Rune side up. Naturally.", null,
            engine.textBox, engine.sfx);
        },
      },
    }),

    new Item({
      id:          'item_key',
      name:        'Rusty Key',
      shortName:   'Key',
      description: 'A heavy iron key, rough with rust.',
      spriteKey:   'icon_key',
      usableWith:  ['hs_door_tavern'],
      actions: {
        [VERBS.LOOK_AT]: (ctx) => {
          ctx.actor?.say("This could open something. Or nothing. Keys are like that.", null,
            engine.textBox, engine.sfx);
        },
        [VERBS.USE]: (ctx) => {
          ctx.actor?.say("I need something to use this on.", null,
            engine.textBox, engine.sfx);
        },
      },
    }),

    new Item({
      id:          'item_note',
      name:        'Crumpled Note',
      shortName:   'Note',
      description: 'Someone tore this from the notice board.',
      spriteKey:   'icon_note',
      actions: {
        [VERBS.LOOK_AT]: (ctx) => {
          ctx.actor?.say('"Meet me at the Ashen Gate. Come alone. -S"', null,
            engine.textBox, engine.sfx);
        },
      },
    }),

    // Add more items here:
    // new Item({ id: 'item_lantern', ... }),
  ];

  for (const item of defs) {
    world.itemDefs.set(item.id, item);
    // Queue icon sprites
    if (item.spriteKey) {
      assets.queueImage(item.spriteKey, `assets/sprites/ui/items/${item.spriteKey}.png`);
    }
  }
}
