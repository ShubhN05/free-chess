// Scores for checkmate. MATE - n means "mate in n half-moves".
export const MATE = 100000;
export const isMateScore = score => Math.abs(score) > MATE - 1000;
