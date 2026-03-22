/**
 * ASHEN SCUMM — MenuState.js
 * Main menu: New Game, Continue, Load, Options, Quit.
 */
import { STATES } from '../../engine/core/StateMachine.js';

const ITEMS = ['New Game', 'Continue', 'Load Game', 'Options', 'Credits'];

export function setupMenuState(states, engine) {
  const r = engine.renderer;
  let selected = 0;
  let hasSave  = false;

  states.register(STATES.MENU, {
    enter() {
      hasSave = engine.saves.hasSlot('auto') || engine.saves.hasSlot('quick');
      selected = 0;

      engine.input.onKeyDown = ({ code }) => {
        if (code === 'ArrowUp')   { selected = (selected - 1 + ITEMS.length) % ITEMS.length; }
        if (code === 'ArrowDown') { selected = (selected + 1) % ITEMS.length; }
        if (code === 'Enter' || code === 'Space') { _activate(); }
      };
    },
    render() {
      r.clear('#0d0d1a');

      // Title
      r.drawText('ASHEN SCUMM', r.baseW / 2, 30, {
        font: '14px monospace', color: '#cc88ff', align: 'center', shadow: true,
      });
      r.drawText('A MODERN SCUMM ENGINE', r.baseW / 2, 48, {
        font: '5px monospace', color: '#664488', align: 'center',
      });

      // Menu items
      ITEMS.forEach((label, i) => {
        const disabled = label === 'Continue' && !hasSave;
        const isSelected = i === selected;
        const color = disabled ? '#443355' : isSelected ? '#ffff88' : '#aa88cc';
        const prefix = isSelected && !disabled ? '▶ ' : '  ';
        r.drawText(prefix + label, r.baseW / 2, 80 + i * 13, {
          font: '7px monospace', color, align: 'center', shadow: isSelected,
        });
      });

      r.drawText('↑↓ Navigate   Enter Select', r.baseW / 2, r.baseH - 10, {
        font: '5px monospace', color: '#443355', align: 'center',
      });
    },
    exit() {
      engine.input.onKeyDown = null;
    },
  });

  async function _activate() {
    const label = ITEMS[selected];
    if (label === 'New Game') {
      await states.transition(STATES.GAME);
      engine.loadRoom('room_intro');
    } else if (label === 'Continue') {
      if (hasSave) {
        await states.transition(STATES.GAME);
        engine.load('auto') || engine.load('quick');
      }
    } else if (label === 'Load Game') {
      // TODO: push load-game screen state
    } else if (label === 'Credits') {
      await states.transition(STATES.CREDITS);
    }
  }
}
