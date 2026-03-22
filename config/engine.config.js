/**
 * ASHEN SCUMM — engine.config.js
 * Central engine configuration. Tune display, audio, UI layout, and debug here.
 */
export const CONFIG = {
  gameId: 'ashen',

  display: {
    width:  320,   // base render resolution
    height: 200,
    fps:    60,
  },

  debug: false,  // set true to see walk-area/hotspot overlays + FPS

  verbBar: {
    x:    0,
    y:    154,
    w:    160,
    h:    46,
    cols: 2,
    font: '6px monospace',
  },

  inventory: {
    x:    160,
    y:    154,
    w:    160,
    h:    46,
    cols: 4,
    rows: 2,
  },

  audio: {
    volumes: {
      master: 1.0,
      music:  0.70,
      sfx:    1.00,
      voice:  1.00,
      foley:  0.80,
    },
  },

  saves: {
    maxSlots:  20,
    compress:  false,   // set true once lz-string is included
  },
};
