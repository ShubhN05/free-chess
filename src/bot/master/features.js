// The names of everything Master judges. Each group is a run of places in the
// lists of learned numbers (weights.js).
export const DANGER_STEPS = 40;

export const GROUPS = {
  squares: 6 * 64, // what a piece is worth on a square, seen from its own side
  tempo: 1, // having the move

  mobilityKnight: 9, // by the number of squares the piece can go to
  mobilityBishop: 14,
  mobilityRook: 15,
  mobilityQueen: 28,

  doubled: 1,
  isolated: 2, // behind another pawn's file, or open
  backward: 2,
  beside: 8, // pawns side by side, by how far they have come
  supported: 8, // pawns guarded by a pawn

  passed: 8, // passed pawns, by how far they have come
  passedBlocked: 8,
  passedSafe: 8, // may step forward without being attacked
  passedFree: 8, // nothing at all on the way
  passedGuarded: 8,
  passedOwnKing: 32, // how far the kings are, for pawns well up
  passedEnemyKing: 32,
  rookBehindOwn: 1,
  rookBehindEnemy: 1,
  unstoppable: 1,

  bishopPair: 1,
  rookOpen: 1,
  rookHalfOpen: 1,
  rookSeventh: 1,
  rookShut: 1, // shut in beside its own king
  outpostKnight: 1,
  outpostBishop: 1,
  behindPawn: 1, // a knight or bishop sheltering behind a pawn
  blockedCentre: 1,
  bishopPawns: 9, // own pawns on the bishop's colour
  knightPawns: 9, // own pawns, for each knight
  rookPawns: 9,
  space: 1,

  threatByPawn: 6, // by the kind of piece attacked
  threatByMinor: 6,
  threatByRook: 6,
  threatByKing: 2, // a pawn, or a piece
  hanging: 6, // attacked and not protected
  pushThreat: 1, // a pawn can step up and attack a piece

  dangerWithQueen: DANGER_STEPS,
  dangerWithout: DANGER_STEPS,
  safeCheck: 4 * 3, // knight, bishop, rook, queen; one, two, three or more
  shield: 4 * 7, // own pawn before the king, by file and distance
  storm: 4 * 7, // enemy pawn coming
  stormBlocked: 7,
  kingFileOpen: 2,
};

export const F = {};
let at = 0;
for (const [name, length] of Object.entries(GROUPS)) {
  F[name] = at;
  at += length;
}
export const SIZE = at;
