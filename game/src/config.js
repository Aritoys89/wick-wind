// config.js — every constant WICK & WIND tunes by, in one place.
// The palette is a single limited set; ice blue is the reserved accent and
// belongs to rain (danger) alone, so the eye learns it means "move".

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 648; // top edge of the floorboards the candle stands on

export const COLORS = {
  roomTop: '#0A0D1E',
  roomBottom: '#141A33',
  floor: '#1B2242',
  floorLine: '#2A3260',
  furniture: '#11172E',
  furnitureEdge: '#232C55',
  flameOuter: '#FF7A1A',
  flameMid: '#FFB347',
  flameCore: '#FFE9A8',
  ember: '#FFD166',
  emberHot: '#FFF3C4',
  rain: '#6EC6FF',
  rainSoft: 'rgba(110,198,255,0.5)',
  cream: '#F5EFE0',
  slate: '#8A93B2',
  wax: '#FFE9A8',
  leaf: '#7FB069',
  moth: '#EDE6D6',
  smoke: 'rgba(180,188,214,0.55)',
};

// Flame "fuel" is the only health the game has: 0..100, and both the flame
// radius and the light radius are pure functions of it (see world.js).
export const FUEL_MAX = 100;
export const FUEL_START = 78;
export const FUEL_AFTER_WICK = 55;
export const FUEL_BURN_PER_SEC = 1.55; // the candle is always dying
export const FUEL_PER_EMBER = 7;
export const FUEL_RAIN_HIT = 16;
export const FUEL_WAX_PER_SEC = 13; // regrow while resting in a wax pool

export const FLAME_R_MIN = 9; // a blue-ish nub, seconds from dark
export const FLAME_R_MAX = 30;
export const LIGHT_PER_FLAME = 6.4; // light radius = flame radius * this
export const CATCH_PAD = 10; // forgiveness ring around the flame for catches

export const WICKS_START = 3;
export const WAVE_SECONDS = 25;

export const SCORE_EMBER = 10;
export const SCORE_CLOSE = 15; // a raindrop that nearly hits
export const SCORE_MOTH = 250;
export const COMBO_STEP = 0.1; // each ember in a row adds this to the multiplier
export const COMBO_MAX = 3;

export const GUST_TELEGRAPH_SEC = 1.25; // leaves + arrows warn first
export const GUST_BLOW_SEC = 2.3;
export const GUST_FORCE = 660; // px/s^2 shove at wave 1

export const PLAYER_SPEED = 760; // keyboard top speed, px/s
export const PLAYER_FOLLOW = 14; // mouse follow stiffness, 1/s
