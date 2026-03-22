/**
 * ASHEN SCUMM — rooms/index.js
 * Registers all game rooms and queues their assets.
 * Add new rooms here — one import per room file.
 */
import { introRoom } from './room_intro.js';

export function registerRooms(engine) {
  const rooms = [
    introRoom(engine),
    // Add more rooms here as you build them:
    // streetRoom(engine),
    // tavernRoom(engine),
  ];

  for (const room of rooms) {
    engine.world.rooms.set(room.id, room);
  }
}
