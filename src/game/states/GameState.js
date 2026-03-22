/**
 * ASHEN SCUMM — GameState.js
 * Active gameplay state. Delegates all logic to Engine subsystems.
 */
import { STATES } from '../../engine/core/StateMachine.js';
import { VERBS }  from '../../engine/input/VerbSystem.js';

export function setupGameState(states, engine) {
  states.register(STATES.GAME, {
    enter() {
      // Quicksave / quickload keyboard shortcuts
      engine.input.onKeyDown = ({ code, e }) => {
        if (code === 'F5')  { engine.quickSave(); e?.preventDefault(); }
        if (code === 'F9')  { engine.quickLoad(); e?.preventDefault(); }
        if (code === 'F1')  { engine.debug = !engine.debug; }
        if (code === 'Escape') { states.push(STATES.PAUSE); }
      };
    },
    update(dt) {
      // All per-frame game logic is handled by Engine._update()
      // Game-specific "think" hooks can be added here per-room if needed
    },
    render(renderer) {
      // Engine._render() handles drawing; this can add overlays
    },
    exit() {
      engine.input.onKeyDown = null;
    },
  });

  states.register(STATES.PAUSE, {
    enter()  { engine.audio.suspend?.(); _drawPause(engine.renderer); },
    render(r) { _drawPause(r); },
    exit()   { engine.audio.resume?.(); },
  });

  states.register(STATES.CREDITS, {
    render(r) {
      r.clear('#000');
      r.drawText('ASHEN SCUMM', r.baseW/2, 40,  { font:'10px monospace', color:'#cc88ff', align:'center' });
      r.drawText('Engine by: You', r.baseW/2, 70, { font:'6px monospace', color:'#888888', align:'center' });
      r.drawText('Press any key to return', r.baseW/2, 120, { font:'5px monospace', color:'#443355', align:'center' });
    },
    enter() {
      engine.input.onKeyDown = () => states.transition(STATES.MENU);
    },
    exit() { engine.input.onKeyDown = null; },
  });
}

function _drawPause(r) {
  r.overlay('#000', 0.5);
  r.drawText('PAUSED', r.baseW/2, r.baseH/2 - 10, {
    font: '10px monospace', color: '#cc88ff', align: 'center', shadow: true,
  });
  r.drawText('Press Esc to resume', r.baseW/2, r.baseH/2 + 8, {
    font: '5px monospace', color: '#8866cc', align: 'center',
  });
}
