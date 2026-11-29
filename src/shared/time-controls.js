// The kinds of timed game: minutes for each player, and seconds added after
// each move.
const PRESETS = {
  '1+0': [1, 0], '3+2': [3, 2], '5+0': [5, 0], '10+0': [10, 0], '15+10': [15, 10], '90+30': [90, 30],
};
export const TIME_CHOICES = ['none', ...Object.keys(PRESETS), 'custom'];
export const LIMITS = { minutes: [1, 180], increment: [0, 60] };
const STANDARD = { minutes: 10, increment: 0 };
const A_DAY = 24 * 60 * 60 * 1000;

// A whole number inside the limits, or null if it is not a number at all.
function whole(value, [least, most]) {
  const number = typeof value === 'number' ? value
    : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  return Number.isFinite(number) ? Math.max(least, Math.min(most, Math.round(number))) : null;
}

export function cleanCustom(data) {
  return {
    minutes: whole(data?.minutes, LIMITS.minutes) ?? STANDARD.minutes,
    increment: whole(data?.increment, LIMITS.increment) ?? STANDARD.increment,
  };
}

// { minutes, increment } for a choice, or null for a game without a clock.
export function controlFor({ choice, minutes, increment } = {}) {
  if (choice === 'custom') return cleanCustom({ minutes, increment });
  if (!Object.hasOwn(PRESETS, choice)) return null;
  const [each, added] = PRESETS[choice];
  return { minutes: each, increment: added };
}

// A clock before the game starts. Times are in thousandths of a second.
export function newClockState({ minutes, increment }) {
  return {
    minutes, increment, w: minutes * 60000, b: minutes * 60000,
  };
}

// Saved data may have been edited: only a believable clock is accepted.
export function cleanClockState(data) {
  if (!data || typeof data !== 'object') return null;
  const {
    minutes, increment, w, b,
  } = data;
  const inside = (n, [least, most]) => Number.isInteger(n) && n >= least && n <= most;
  if (!inside(minutes, LIMITS.minutes) || !inside(increment, LIMITS.increment)) return null;
  const believable = t => typeof t === 'number' && t >= 0 && t <= A_DAY;
  if (!believable(w) || !believable(b)) return newClockState({ minutes, increment });
  return {
    minutes, increment, w, b,
  };
}
