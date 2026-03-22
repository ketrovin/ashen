/**
 * ASHEN SCUMM — LoadingState.js
 * Displays a progress bar while AssetLoader loads all queued assets.
 */
import { STATES } from '../../engine/core/StateMachine.js';

export function setupLoadingState(states, engine) {
  const r = engine.renderer;

  states.register(STATES.LOADING, {
    enter() {
      engine.assets.onProgress = (loaded, total) => {
        engine._loadProgress = total ? loaded / total : 0;
      };
    },
    update() {
      // Transition to MENU when loading is complete
      if ((engine._loadProgress ?? 0) >= 1) {
        states.transition(STATES.MENU);
      }
    },
    render() {
      r.clear('#0d0d1a');

      const cx = r.baseW / 2;
      const cy = r.baseH / 2;
      const bw = 180, bh = 8;

      r.drawText('ASHEN SCUMM', cx, cy - 24, {
        font: '10px monospace', color: '#cc88ff', align: 'center', shadow: true,
      });

      const progress = engine._loadProgress ?? 0;

      // Bar outline
      r.fillRectDirect(cx - bw / 2,     cy - bh / 2,     bw,          bh,     '#222244');
      // Bar fill
      r.fillRectDirect(cx - bw / 2 + 1, cy - bh / 2 + 1, (bw - 2) * progress, bh - 2, '#9955ff');

      r.drawText(`Loading… ${Math.round(progress * 100)}%`, cx, cy + 10, {
        font: '5px monospace', color: '#8866cc', align: 'center',
      });
    },
    exit() {
      engine.assets.onProgress = null;
    },
  });
}
