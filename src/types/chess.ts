export type ColorSide = "w" | "b";

export type MoveRating =
  | "best"
  | "excellent"
  | "good"
  | "inaccuracy"
  | "mistake"
  | "blunder";

export type BlunderCause = "attack" | "threat" | "rushed" | "missed";

export interface EvalScore {
  /** Evaluation in centipawns from White's perspective, or null if mate score. */
  cp: number | null;
  /** Mate in N from White's perspective (+N means White mates, -N means Black mates). */
  mate: number | null;
}

export interface PositionEval {
  fen: string;
  depth: number;
  score: EvalScore;
  bestMoveUci: string;
  pvUci: string[];
}

export interface MoveRecord {
  ply: number; // 1-based index of the half-move
  moveNumber: number; // 1, 2, 3...
  color: ColorSide;
  san: string;
  uci: string;
  from: string;
  to: string;
  promotion?: string;
  piece: string;
  captured?: string;
  before: string;
  after: string;
  clockSeconds?: number;
  timeSpentSeconds?: number;
}

export interface MoveAnalysis {
  ply: number;
  rating: MoveRating;
  evalBefore: EvalScore;
  evalAfter: EvalScore;
  winPctBefore: number;
  winPctAfter: number;
  winPctLoss: number;
  bestMoveUci: string;
  bestMoveSan: string;
  pvSan: string[];
  coachText: string;
  guessedCause?: BlunderCause;
  userCause?: BlunderCause | "skipped";
  userPlan?: string;
}

export interface GameMeta {
  white: string;
  black: string;
  whiteElo?: string;
  blackElo?: string;
  result: string;
  opening?: string;
  eco?: string;
  date?: string;
  timeControl?: string;
  source: "pgn" | "chess.com" | "lichess" | "sample";
  url?: string;
}

export interface ParsedGame {
  id: string;
  pgn: string;
  meta: GameMeta;
  positions: string[]; // length = moves.length + 1
  moves: MoveRecord[];
}

export interface RatingCounts {
  best: number;
  excellent: number;
  good: number;
  inaccuracy: number;
  mistake: number;
  blunder: number;
}

export interface GameSummary {
  whiteAccuracy: number | null;
  blackAccuracy: number | null;
  whiteCounts: RatingCounts;
  blackCounts: RatingCounts;
  blunderCount: number;
  mistakeCount: number;
  topCause?: BlunderCause;
}

export interface BlunderPuzzle {
  id: string;
  gameId: string;
  gameLabel: string;
  ply: number;
  moveNumber: number;
  color: ColorSide;
  fen: string;
  playedSan: string;
  bestMoveUci: string;
  bestMoveSan: string;
  lossPct: number;
  rating: "mistake" | "blunder";
  cause?: BlunderCause;
  // Simple spaced-repetition fields
  attempts: number;
  solvedCount: number;
  streak: number;
  nextDueAt: number;
  lastResult?: "solved" | "missed";
}

export interface FetchedGame {
  id: string;
  source: "chess.com" | "lichess";
  white: string;
  black: string;
  whiteElo?: string;
  blackElo?: string;
  result: string;
  opening?: string;
  timeClass?: string;
  date: string;
  pgn: string;
  url?: string;
  playerColor: ColorSide;
  playerOutcome: "win" | "loss" | "draw";
}

export type AppView = "landing" | "review" | "blunder-buster";
