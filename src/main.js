/**
 * ASHEN SCUMM — main.js
 * Entry point. Does exactly three things:
 *   1. Wait for user gesture (to unlock audio)
 *   2. Instantiate Engine
 *   3. Hand off to the game bootstrap module
 * No game logic lives here.
 */
import { Engine }    from './engine/core/Engine.js';
import { bootstrap } from './game/bootstrap.js';
import { CONFIG }    from '../config/engine.config.js';

const canvas = document.getElementById('game-canvas');

// Show "Click to Start" until first user interaction
const splash = document.getElementById('splash-overlay');
canvas.addEventListener('click', async () => {
  if (splash) splash.remove();
  const engine = new Engine(canvas, CONFIG);
  await engine.init(bootstrap(engine));
}, { once: true });
