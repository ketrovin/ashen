/**
 * ASHEN SCUMM — bootstrap.js
 * Game-level setup: register states, queue assets, register rooms/actors/items.
 * Returns the { setupStates, queueAssets } object expected by Engine.init().
 */
import { STATES }        from '../engine/core/StateMachine.js';
import { setupGameState }    from './states/GameState.js';
import { setupLoadingState } from './states/LoadingState.js';
import { setupMenuState }    from './states/MenuState.js';
import { registerRooms }    from './rooms/index.js';
import { registerActors }   from './actors/index.js';
import { registerItems }    from './items/index.js';

export function bootstrap(engine) {
  return {

    setupStates(states, eng) {
      setupLoadingState(states, eng);
      setupMenuState(states, eng);
      setupGameState(states, eng);

      // Start in loading state
      states.transition(STATES.LOADING);
    },

    queueAssets(assets) {
      // Rooms, actors, items register their own asset keys
      registerRooms(engine);
      registerActors(engine);
      registerItems(engine);

      // After registration above, each module queues into engine.assets
    },

  };
}
