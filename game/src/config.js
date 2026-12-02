// WORDTIDE — tuning constants. One place for every number that shapes
// how the game feels, so balancing is editing data, not hunting through code.
export const CONFIG = {
  rackSize: 9,
  minWord: 3,
  roundSeconds: 90,
  // Score: length * length * 10 (3 -> 90, 4 -> 160, 5 -> 250, 6 -> 360, 7 -> 490).
  scorePerLetterSquared: 10,
  // +50 when a submitted word uses the tile the tide was about to steal.
  saveBonus: 50,
  // Every Nth submitted word is a HIGH TIDE that washes away this many tiles.
  highTideEvery: 3,
  highTideSteals: 3,
  // The lighthouse setting: the round ends at 5:40 AM, dawn after 90 seconds.
  dawnTime: '5:40 AM',
  // Screenshot viewport the shots are framed for.
  view: { width: 1280, height: 800 },
};
