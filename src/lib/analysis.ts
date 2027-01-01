import { Chess } from "chess.js";
import type {
  BlunderCause,
  BlunderPuzzle,
  ColorSide,
  EvalScore,
  GameMeta,
  GameSummary,
  MoveAnalysis,
  MoveRating,
  MoveRecord,
  ParsedGame,
  PositionEval,
  RatingCounts,
} from "../types/chess";

/** Human-readable metadata for every move rating badge. */
export const RATING_META: Record<
  MoveRating,
  { label: string; symbol: string; color: string; bg: string }
> = {
  best: {
    label: "Best",
    symbol: "★",
    color: "#5eead4",
    bg: "rgba(94, 234, 212, 0.14)",
  },
  excellent: {
    label: "Excellent",
    symbol: "!",
    color: "#6ee7b7",
    bg: "rgba(110, 231, 183, 0.14)",
  },
  good: {
    label: "Good",
    symbol: "·",
    color: "#b4aa9c",
    bg: "rgba(180, 170, 156, 0.12)",
  },
  inaccuracy: {
    label: "Inaccuracy",
    symbol: "?!",
    color: "#facc15",
    bg: "rgba(250, 204, 21, 0.15)",
  },
  mistake: {
    label: "Mistake",
    symbol: "?",
    color: "#fb923c",
    bg: "rgba(251, 146, 60, 0.16)",
  },
  blunder: {
    label: "Blunder",
    symbol: "??",
    color: "#f87171",
    bg: "rgba(248, 113, 113, 0.18)",
  },
};

export const BLUNDER_CAUSE_OPTIONS: {
  id: BlunderCause;
  label: string;
  hint: string;
}[] = [
  { id: "attack", label: "Going for attack", hint: "Tunnel vision on my plan" },
  { id: "threat", label: "Missed threat", hint: "Overlooked opponent's reply" },
  { id: "rushed", label: "Rushed", hint: "Played too fast / clock pressure" },
  { id: "missed", label: "Didn't see it", hint: "Simple tactical blind spot" },
];

/** Converts a PGN clock string like "0:09:58" or "0:00:12.5" to seconds. */
function parseClockComment(comment?: string): number | undefined {
  if (!comment) return undefined;
  const match = comment.match(/\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/);
  if (!match) return undefined;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  return Math.round(hours * 3600 + minutes * 60 + seconds);
}

/** Simple deterministic hash so the same PGN keeps consistent local puzzle IDs. */
function makeGameId(pgn: string): string {
  let hash = 5381;
  for (let i = 0; i < pgn.length; i++) {
    hash = (hash * 33) ^ pgn.charCodeAt(i);
  }
  return "g-" + (hash >>> 0).toString(36);
}

/** Parses a PGN string into positions, move metadata, headers, and optional clocks. */
export function parseGamePgn(
  rawPgn: string,
  source: GameMeta["source"] = "pgn",
  overrides?: Partial<GameMeta>,
): ParsedGame {
  const cleaned = rawPgn.trim();
  if (!cleaned) {
    throw new Error("Paste a PGN first.");
  }

  const game = new Chess();
  game.loadPgn(cleaned);

  const verboseMoves = game.history({ verbose: true });
  if (verboseMoves.length === 0) {
    throw new Error("No moves found in that PGN.");
  }

  // Extract per-position clock comments keyed by FEN.
  const commentMap = new Map<string, string>();
  for (const entry of game.getComments()) {
    commentMap.set(entry.fen, entry.comment);
  }

  const headers = game.header();
  const positions = [
    verboseMoves[0].before,
    ...verboseMoves.map((m) => m.after),
  ];

  const lastClock: Record<ColorSide, number | undefined> = {
    w: undefined,
    b: undefined,
  };

  const moves: MoveRecord[] = verboseMoves.map((m, idx) => {
    const color = m.color as ColorSide;
    const clockSeconds = parseClockComment(commentMap.get(m.after));
    let timeSpentSeconds: number | undefined;
    if (clockSeconds !== undefined && lastClock[color] !== undefined) {
      timeSpentSeconds = Math.max(0, lastClock[color]! - clockSeconds);
    }
    if (clockSeconds !== undefined) {
      lastClock[color] = clockSeconds;
    }

    return {
      ply: idx + 1,
      moveNumber: Math.floor(idx / 2) + 1,
      color,
      san: m.san,
      uci: `${m.from}${m.to}${m.promotion ?? ""}`,
      from: m.from,
      to: m.to,
      promotion: m.promotion,
      piece: m.piece,
      captured: m.captured,
      before: m.before,
      after: m.after,
      clockSeconds,
      timeSpentSeconds,
    };
  });

  const meta: GameMeta = {
    white: headers.White || "White",
    black: headers.Black || "Black",
    whiteElo: headers.WhiteElo && headers.WhiteElo !== "?" ? headers.WhiteElo : undefined,
    blackElo: headers.BlackElo && headers.BlackElo !== "?" ? headers.BlackElo : undefined,
    result: headers.Result || "*",
    opening: headers.Opening || (headers.ECO ? `ECO ${headers.ECO}` : undefined),
    eco: headers.ECO || undefined,
    date: headers.Date && headers.Date !== "????.??.??" ? headers.Date : undefined,
    timeControl: headers.TimeControl || undefined,
    source,
    ...overrides,
  };

  return {
    id: makeGameId(cleaned),
    pgn: cleaned,
    meta,
    positions,
    moves,
  };
}

/**
 * Converts a Stockfish UCI score (always from side-to-move perspective)
 * into White's perspective.
 */
export function normalizeScoreToWhite(
  rawScore: EvalScore,
  sideToMove: ColorSide,
): EvalScore {
  const sign = sideToMove === "w" ? 1 : -1;
  if (rawScore.mate !== null) {
    return { cp: null, mate: rawScore.mate * sign };
  }
  return { cp: (rawScore.cp ?? 0) * sign, mate: null };
}

/** Converts an EvalScore (White's perspective) to White's winning percentage (0-100). */
export function scoreToWinPercent(score: EvalScore): number {
  if (score.mate !== null) {
    return score.mate > 0 ? 100 : 0;
  }
  const cp = Math.max(-1500, Math.min(1500, score.cp ?? 0));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

/** Formats an EvalScore (White's perspective) for display: "+1.4", "-0.6", "M3". */
export function formatEval(score?: EvalScore): string {
  if (!score) return "—";
  if (score.mate !== null) {
    if (score.mate === 0) return "Mate";
    return score.mate > 0 ? `M${score.mate}` : `-M${Math.abs(score.mate)}`;
  }
  const cp = score.cp ?? 0;
  const pawns = cp / 100;
  if (Math.abs(pawns) < 0.05) return "0.0";
  return `${pawns > 0 ? "+" : ""}${pawns.toFixed(1)}`;
}

/** Converts a UCI move like "e2e4" or "e7e8q" to SAN given the board FEN. */
export function uciToSan(fen: string, uci: string): string {
  if (!uci || uci.length < 4) return "";
  try {
    const chess = new Chess(fen);
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    const promotion = uci.length > 4 ? uci[4] : undefined;
    const move = chess.move({ from, to, promotion });
    return move ? move.san : uci;
  } catch {
    return uci;
  }
}

/** Converts a PV list of UCI moves into readable SAN moves. */
export function pvUciToSan(fen: string, pvUci: string[], maxMoves = 5): string[] {
  const result: string[] = [];
  try {
    const chess = new Chess(fen);
    for (const uci of pvUci.slice(0, maxMoves)) {
      if (uci.length < 4) break;
      const move = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.length > 4 ? uci[4] : undefined,
      });
      if (!move) break;
      result.push(move.san);
    }
  } catch {
    return result;
  }
  return result;
}

/** Classifies a move based on how much win percentage it lost. */
export function classifyMove(winPctLoss: number, isEngineBest: boolean): MoveRating {
  if (isEngineBest || winPctLoss <= 1.2) return "best";
  if (winPctLoss <= 3.5) return "excellent";
  if (winPctLoss <= 7.0) return "good";
  if (winPctLoss <= 12.5) return "inaccuracy";
  if (winPctLoss <= 22.0) return "mistake";
  return "blunder";
}

/** Computes a Lichess-style accuracy percentage for a list of win% losses. */
export function computeAccuracy(losses: number[]): number | null {
  if (losses.length === 0) return null;
  const moveAccuracies = losses.map((loss) => {
    const clamped = Math.max(0, loss);
    const raw = 103.1668 * Math.exp(-0.04354 * clamped) - 3.1669;
    return Math.max(0, Math.min(100, raw));
  });
  const total = moveAccuracies.reduce((sum, val) => sum + val, 0);
  return Math.round((total / moveAccuracies.length) * 10) / 10;
}

/** Guesses the likely cause behind a mistake or blunder using position + clock cues. */
export function guessBlunderCause(
  move: MoveRecord,
  rating: MoveRating,
  evalBefore: EvalScore,
  evalAfter: EvalScore,
): BlunderCause | undefined {
  if (rating !== "mistake" && rating !== "blunder") return undefined;

  // Played very fast compared to remaining clock?
  if (move.timeSpentSeconds !== undefined && move.timeSpentSeconds <= 4) {
    return "rushed";
  }

  // Opponent now has a forced mate or huge jump?
  const opponentMates =
    (move.color === "w" && evalAfter.mate !== null && evalAfter.mate < 0) ||
    (move.color === "b" && evalAfter.mate !== null && evalAfter.mate > 0);
  if (opponentMates) {
    return "threat";
  }

  // Moving a heavy piece forward or giving check while losing eval often signals tunnel vision
  const wasAhead =
    (move.color === "w" && (evalBefore.cp ?? 0) > 120) ||
    (move.color === "b" && (evalBefore.cp ?? 0) < -120);
  const aggressiveMove =
    move.san.includes("+") || move.piece === "q" || move.piece === "r" || Boolean(move.captured);
  if (wasAhead && aggressiveMove) {
    return "attack";
  }

  return "missed";
}

/**
 * Generates plain-English local coach feedback from real engine facts.
 * Slice 4 seam: send { fen, move, bestMoveSan, pvSan, rating } to an AWS Amplify
 * backend function here to upgrade this text with an LLM explanation.
 */
export function buildCoachText(
  move: MoveRecord,
  rating: MoveRating,
  evalBefore: EvalScore,
  evalAfter: EvalScore,
  winPctLoss: number,
  bestMoveSan: string,
  pvSan: string[],
): string {
  const before = formatEval(evalBefore);
  const after = formatEval(evalAfter);
  const pvLine = pvSan.slice(0, 4).join(" ");

  if (rating === "best") {
    return `${move.san} is the engine's top choice here (${after}). It keeps your pieces coordinated and stays ahead of any tactical surprises.`;
  }

  if (rating === "excellent") {
    return `Strong practical move. ${move.san} keeps almost the full value of the position (${before} → ${after})${
      bestMoveSan && bestMoveSan !== move.san
        ? `; Stockfish slightly preferred ${bestMoveSan}.`
        : "."
    }`;
  }

  if (rating === "good") {
    return `${move.san} is playable (${before} → ${after}).${
      bestMoveSan && bestMoveSan !== move.san
        ? ` ${bestMoveSan} was a bit more accurate, but this doesn't throw the game away.`
        : ""
    }`;
  }

  const rushNote =
    move.timeSpentSeconds !== undefined && move.timeSpentSeconds <= 4
      ? ` You played it in ${move.timeSpentSeconds}s — worth slowing down on forcing moves.`
      : "";

  const opponentMate =
    (move.color === "w" && evalAfter.mate !== null && evalAfter.mate < 0) ||
    (move.color === "b" && evalAfter.mate !== null && evalAfter.mate > 0);

  if (opponentMate && evalAfter.mate !== null) {
    return `${move.san} allows a forced mate in ${Math.abs(evalAfter.mate)}. Pause and check your opponent's checks and captures first. ${
      bestMoveSan ? `Playing ${bestMoveSan} kept you in the game.` : ""
    }${rushNote}`;
  }

  if (rating === "inaccuracy") {
    return `${move.san} slips a little (${before} → ${after}, −${Math.round(
      winPctLoss,
    )}% win chance). ${
      bestMoveSan ? `Better was ${bestMoveSan}` : "There was a cleaner option"
    }${pvLine ? ` (line: ${pvLine})` : ""}.${rushNote}`;
  }

  if (rating === "mistake") {
    return `${move.san} gives up a real edge (${before} → ${after}, −${Math.round(
      winPctLoss,
    )}% win chance). ${
      bestMoveSan ? `${bestMoveSan} kept things solid` : "Another move defended better"
    }${pvLine ? `, continuing ${pvLine}` : ""}.${rushNote}`;
  }

  return `${move.san} is a major swing (${before} → ${after}, −${Math.round(
    winPctLoss,
  )}% win chance). ${
    bestMoveSan ? `Right before this, ${bestMoveSan} was the best reply` : "There was a safer defense"
  }${pvLine ? ` (${pvLine})` : ""}.${rushNote} Tag what led to it below so Blunder Buster can drill the pattern.`;
}

/** Builds a full MoveAnalysis entry from the Stockfish eval before and after a move. */
export function buildMoveAnalysis(
  move: MoveRecord,
  evalBeforePos: PositionEval,
  evalAfterPos: PositionEval,
  existing?: Partial<MoveAnalysis>,
): MoveAnalysis {
  const evalBefore = evalBeforePos.score;
  const evalAfter = evalAfterPos.score;

  const whiteWinBefore = scoreToWinPercent(evalBefore);
  const whiteWinAfter = scoreToWinPercent(evalAfter);

  // Convert to the mover's perspective so a drop is always positive loss.
  const winPctBefore = move.color === "w" ? whiteWinBefore : 100 - whiteWinBefore;
  const winPctAfter = move.color === "w" ? whiteWinAfter : 100 - whiteWinAfter;
  const winPctLoss = Math.max(0, winPctBefore - winPctAfter);

  const isEngineBest = move.uci === evalBeforePos.bestMoveUci;
  const rating = classifyMove(winPctLoss, isEngineBest);
  const bestMoveSan = uciToSan(move.before, evalBeforePos.bestMoveUci);
  const pvSan = pvUciToSan(move.before, evalBeforePos.pvUci, 5);
  const guessedCause = guessBlunderCause(move, rating, evalBefore, evalAfter);

  return {
    ply: move.ply,
    rating,
    evalBefore,
    evalAfter,
    winPctBefore,
    winPctAfter,
    winPctLoss,
    bestMoveUci: evalBeforePos.bestMoveUci,
    bestMoveSan,
    pvSan,
    coachText: buildCoachText(
      move,
      rating,
      evalBefore,
      evalAfter,
      winPctLoss,
      bestMoveSan,
      pvSan,
    ),
    guessedCause,
    userCause: existing?.userCause,
    userPlan: existing?.userPlan,
  };
}

function emptyCounts(): RatingCounts {
  return {
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };
}

/** Summarizes accuracy and move counts across all analyzed moves. */
export function summarizeGame(
  moves: MoveRecord[],
  analyses: Record<number, MoveAnalysis>,
): GameSummary {
  const whiteCounts = emptyCounts();
  const blackCounts = emptyCounts();
  const whiteLosses: number[] = [];
  const blackLosses: number[] = [];
  const causeTallies: Record<BlunderCause, number> = {
    attack: 0,
    threat: 0,
    rushed: 0,
    missed: 0,
  };

  for (const move of moves) {
    const a = analyses[move.ply];
    if (!a) continue;
    if (move.color === "w") {
      whiteCounts[a.rating] += 1;
      whiteLosses.push(a.winPctLoss);
    } else {
      blackCounts[a.rating] += 1;
      blackLosses.push(a.winPctLoss);
    }

    if (a.rating === "blunder" || a.rating === "mistake") {
      const cause =
        a.userCause && a.userCause !== "skipped" ? a.userCause : a.guessedCause;
      if (cause) causeTallies[cause] += 1;
    }
  }

  let topCause: BlunderCause | undefined;
  let topCount = 0;
  for (const [cause, count] of Object.entries(causeTallies) as [
    BlunderCause,
    number,
  ][]) {
    if (count > topCount) {
      topCause = cause;
      topCount = count;
    }
  }

  return {
    whiteAccuracy: computeAccuracy(whiteLosses),
    blackAccuracy: computeAccuracy(blackLosses),
    whiteCounts,
    blackCounts,
    blunderCount: whiteCounts.blunder + blackCounts.blunder,
    mistakeCount: whiteCounts.mistake + blackCounts.mistake,
    topCause,
  };
}

/** Converts mistakes and blunders into Blunder Buster puzzle entries. */
export function extractBlunderPuzzles(
  game: ParsedGame,
  analyses: Record<number, MoveAnalysis>,
  existingById: Record<string, BlunderPuzzle> = {},
): BlunderPuzzle[] {
  const gameLabel = `${game.meta.white} vs ${game.meta.black}`;
  const puzzles: BlunderPuzzle[] = [];

  for (const move of game.moves) {
    const a = analyses[move.ply];
    if (!a || (a.rating !== "mistake" && a.rating !== "blunder")) continue;
    if (!a.bestMoveUci || a.bestMoveUci === move.uci) continue;

    const id = `${game.id}-p${move.ply}`;
    const existing = existingById[id];
    const cause =
      a.userCause && a.userCause !== "skipped" ? a.userCause : a.guessedCause;

    puzzles.push({
      id,
      gameId: game.id,
      gameLabel,
      ply: move.ply,
      moveNumber: move.moveNumber,
      color: move.color,
      fen: move.before,
      playedSan: move.san,
      bestMoveUci: a.bestMoveUci,
      bestMoveSan: a.bestMoveSan,
      lossPct: Math.round(a.winPctLoss),
      rating: a.rating,
      cause,
      attempts: existing?.attempts ?? 0,
      solvedCount: existing?.solvedCount ?? 0,
      streak: existing?.streak ?? 0,
      nextDueAt: existing?.nextDueAt ?? Date.now(),
      lastResult: existing?.lastResult,
    });
  }

  return puzzles;
}

/** Formats seconds as m:ss (e.g. "9:42"). */
export function formatClock(seconds?: number): string {
  if (seconds === undefined) return "";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}
