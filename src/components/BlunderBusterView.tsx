import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import type { Arrow, PieceDropHandlerArgs, SquareHandlerArgs } from "react-chessboard";
import { BLUNDER_CAUSE_OPTIONS, RATING_META } from "../lib/analysis";
import type { StreakData } from "../lib/storage";
import type { BlunderPuzzle } from "../types/chess";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ExternalLinkIcon,
  FlameIcon,
  TargetIcon,
} from "./Icons";

interface BlunderBusterViewProps {
  puzzles: BlunderPuzzle[];
  currentGameId?: string;
  streak: StreakData;
  onAttempt: (puzzleId: string, solved: boolean) => void;
  onBack: () => void;
  onJumpToGamePly?: (ply: number) => void;
}

type PuzzleStatus = "idle" | "correct" | "wrong" | "revealed";

export function BlunderBusterView({
  puzzles,
  currentGameId,
  streak,
  onAttempt,
  onBack,
  onJumpToGamePly,
}: BlunderBusterViewProps) {
  const [scope, setScope] = useState<"game" | "all">(
    currentGameId ? "game" : "all",
  );
  const [index, setIndex] = useState(0);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [status, setStatus] = useState<PuzzleStatus>("idle");
  const [lastAttemptSan, setLastAttemptSan] = useState<string>("");

  const filteredPuzzles = useMemo(() => {
    const base =
      scope === "game" && currentGameId
        ? puzzles.filter((p) => p.gameId === currentGameId)
        : puzzles;
    return [...base].sort((a, b) => b.lossPct - a.lossPct);
  }, [puzzles, scope, currentGameId]);

  const safeIndex =
    filteredPuzzles.length > 0 ? index % filteredPuzzles.length : 0;
  const activePuzzle = filteredPuzzles[safeIndex];

  function resetTurnState() {
    setSelectedSquare(null);
    setStatus("idle");
    setLastAttemptSan("");
  }

  const masteredCount = puzzles.filter((p) => p.streak >= 2).length;
  const solvedCount = puzzles.filter((p) => p.solvedCount > 0).length;

  function tryMove(from: string, to: string): boolean {
    if (!activePuzzle || status === "correct" || status === "revealed") {
      return false;
    }

    const chess = new Chess(activePuzzle.fen);
    const promotion = activePuzzle.bestMoveUci[4] || "q";
    let moveResult;
    try {
      moveResult = chess.move({ from, to, promotion });
    } catch {
      return false;
    }
    if (!moveResult) return false;

    const playedUci = `${moveResult.from}${moveResult.to}${
      moveResult.promotion ?? ""
    }`;
    const targetPrefix = activePuzzle.bestMoveUci.slice(0, 4);
    const isCorrect =
      playedUci === activePuzzle.bestMoveUci ||
      playedUci.slice(0, 4) === targetPrefix;

    setLastAttemptSan(moveResult.san);
    setSelectedSquare(null);

    if (isCorrect) {
      setStatus("correct");
      onAttempt(activePuzzle.id, true);
    } else {
      setStatus("wrong");
      onAttempt(activePuzzle.id, false);
    }
    return true;
  }

  function handlePieceDrop({
    sourceSquare,
    targetSquare,
  }: PieceDropHandlerArgs): boolean {
    if (!targetSquare || sourceSquare === targetSquare) return false;
    return tryMove(sourceSquare, targetSquare);
  }

  function handleSquareClick({ square }: SquareHandlerArgs) {
    if (!activePuzzle || status === "correct" || status === "revealed") return;
    if (!selectedSquare) {
      const chess = new Chess(activePuzzle.fen);
      const piece = chess.get(square as never);
      if (piece && piece.color === activePuzzle.color) {
        setSelectedSquare(square);
      }
      return;
    }
    if (selectedSquare === square) {
      setSelectedSquare(null);
      return;
    }
    const moved = tryMove(selectedSquare, square);
    if (!moved) {
      const chess = new Chess(activePuzzle.fen);
      const piece = chess.get(square as never);
      setSelectedSquare(
        piece && piece.color === activePuzzle.color ? square : null,
      );
    }
  }

  function handleNext() {
    resetTurnState();
    setIndex((i) => i + 1);
  }

  const arrows: Arrow[] = [];
  if (activePuzzle && (status === "correct" || status === "revealed")) {
    arrows.push({
      startSquare: activePuzzle.bestMoveUci.slice(0, 2),
      endSquare: activePuzzle.bestMoveUci.slice(2, 4),
      color: "rgba(94, 234, 212, 0.9)",
    });
  }

  const squareStyles: Record<string, React.CSSProperties> = {};
  if (selectedSquare) {
    squareStyles[selectedSquare] = {
      backgroundColor: "rgba(217, 155, 67, 0.45)",
    };
  }
  if (activePuzzle && status === "correct") {
    squareStyles[activePuzzle.bestMoveUci.slice(2, 4)] = {
      backgroundColor: "rgba(94, 234, 212, 0.36)",
    };
  }

  const boardFen = useMemo(() => {
    if (!activePuzzle) return new Chess().fen();
    if (status === "correct" || status === "revealed") {
      try {
        const chess = new Chess(activePuzzle.fen);
        chess.move({
          from: activePuzzle.bestMoveUci.slice(0, 2),
          to: activePuzzle.bestMoveUci.slice(2, 4),
          promotion: activePuzzle.bestMoveUci[4],
        });
        return chess.fen();
      } catch {
        return activePuzzle.fen;
      }
    }
    return activePuzzle.fen;
  }, [activePuzzle, status]);

  const causeInfo = activePuzzle?.cause
    ? BLUNDER_CAUSE_OPTIONS.find((c) => c.id === activePuzzle.cause)
    : undefined;

  return (
    <div className="min-h-dvh flex flex-col bg-chess-ambient">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="focus-ring min-h-10 inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-raised)] text-[var(--text)] transition-colors shrink-0 whitespace-nowrap"
            >
              <ArrowLeftIcon size={14} />
              <span>Back</span>
            </button>
            <div className="min-w-0 flex items-center gap-2">
              <TargetIcon size={17} className="text-[var(--accent)] shrink-0" />
              <div className="min-w-0">
                <h1 className="font-display text-lg text-[var(--text)] leading-tight truncate">
                  Blunder Buster
                </h1>
                <p className="text-[11px] text-[var(--text-faint)] truncate hidden sm:block">
                  Puzzles from your own games · zero extra AI cost
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 font-mono-num text-xs">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/35 whitespace-nowrap">
              <FlameIcon size={13} />
              <span>{streak.count}d streak</span>
            </span>
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full bg-[var(--surface)] text-[var(--text-muted)] border border-[var(--border)] whitespace-nowrap">
              {solvedCount}/{puzzles.length} solved · {masteredCount} mastered
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {currentGameId && (
          <div
            role="tablist"
            aria-label="Puzzle filter"
            className="inline-flex gap-1 p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)] mb-5"
          >
            {(
              [
                { id: "game", label: "This game" },
                { id: "all", label: `All saved (${puzzles.length})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                role="tab"
                aria-selected={scope === opt.id}
                type="button"
                onClick={() => {
                  resetTurnState();
                  setScope(opt.id);
                  setIndex(0);
                }}
                className={`focus-ring min-h-9 text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                  scope === opt.id
                    ? "bg-[var(--surface-raised)] text-[var(--text)] border border-[var(--border-strong)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text)] border border-transparent"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {!activePuzzle ? (
          <div className="animate-rise max-w-lg mx-auto text-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-8 mt-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/35 text-[var(--accent)] flex items-center justify-center mx-auto">
              <TargetIcon size={22} />
            </div>
            <h2 className="font-display text-2xl text-[var(--text)]">
              No blunder puzzles yet
            </h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              Analyze a game first. Every mistake and blunder Stockfish finds is
              automatically turned into a spaced-repetition puzzle here.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="focus-ring mt-2 min-h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-[var(--on-accent)] font-semibold px-5 py-2.5 text-sm transition-colors"
            >
              Go back
            </button>
          </div>
        ) : (
          <div className="animate-rise grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)] gap-6 items-start">
            {/* Board */}
            <div className="max-w-[540px] w-full mx-auto lg:mx-0">
              <div className="rounded-xl overflow-hidden border border-[var(--border-strong)] shadow-[0_22px_54px_rgba(0,0,0,0.5)]">
                <Chessboard
                  options={{
                    id: "blunder-buster-board",
                    position: boardFen,
                    boardOrientation:
                      activePuzzle.color === "w" ? "white" : "black",
                    allowDragging: status === "idle" || status === "wrong",
                    onPieceDrop: handlePieceDrop,
                    onSquareClick: handleSquareClick,
                    arrows,
                    squareStyles,
                    lightSquareStyle: { backgroundColor: "#ede6d6" },
                    darkSquareStyle: { backgroundColor: "#5f7d52" },
                    animationDurationInMs: 180,
                  }}
                />
              </div>
              <p className="text-xs text-[var(--text-faint)] mt-2.5 text-center">
                Drag a piece or click source square, then destination square.
              </p>
            </div>

            {/* Puzzle coach panel */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs text-[var(--text-muted)]">
                    Puzzle {safeIndex + 1} of {filteredPuzzles.length}
                  </span>
                  <span
                    className="text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap"
                    style={{
                      color: RATING_META[activePuzzle.rating].color,
                      backgroundColor: RATING_META[activePuzzle.rating].bg,
                    }}
                  >
                    {RATING_META[activePuzzle.rating].symbol}{" "}
                    {RATING_META[activePuzzle.rating].label} · −
                    {activePuzzle.lossPct}%
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-2xl text-[var(--text)] leading-snug">
                    Find a better move for{" "}
                    <span className="text-[var(--accent)]">
                      {activePuzzle.color === "w" ? "White" : "Black"}
                    </span>
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed">
                    {activePuzzle.gameLabel} · Move {activePuzzle.moveNumber}
                    {activePuzzle.color === "w" ? "." : "..."} (played{" "}
                    <span className="font-mono-num text-[#fca5a5] font-medium">
                      {activePuzzle.playedSan}
                    </span>
                    )
                  </p>
                </div>

                {causeInfo && (
                  <div className="inline-flex items-center gap-2 text-xs rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-[var(--text-muted)]">
                    <span>Cause tag:</span>
                    <span className="text-[var(--text)] font-medium">
                      {causeInfo.label}
                    </span>
                  </div>
                )}

                <div aria-live="polite" className="space-y-2">
                  {status === "correct" && (
                    <div className="rounded-xl border border-[#5eead4]/35 bg-[#5eead4]/10 p-3.5 text-sm text-[#e0fff8] flex items-start gap-2.5">
                      <CheckCircleIcon
                        size={17}
                        className="text-[#5eead4] shrink-0 mt-0.5"
                      />
                      <div>
                        <p className="font-semibold">
                          Nailed it — {activePuzzle.bestMoveSan}!
                        </p>
                        <p className="text-xs text-[#99f6e4]/90 mt-1">
                          Scheduled to return in{" "}
                          {activePuzzle.streak === 0
                            ? "3"
                            : activePuzzle.streak === 1
                              ? "7"
                              : "14"}{" "}
                          days via spaced repetition.
                        </p>
                      </div>
                    </div>
                  )}

                  {status === "wrong" && (
                    <div className="rounded-xl border border-[#f87171]/35 bg-[#dc2626]/15 p-3.5 text-sm text-[#fecaca]">
                      <p className="font-semibold">
                        Not {lastAttemptSan} — try again.
                      </p>
                      <p className="text-xs text-[#fecaca]/85 mt-1">
                        Look for the move that shores up weak squares or answers
                        your opponent&apos;s strongest threat.
                      </p>
                    </div>
                  )}

                  {status === "revealed" && (
                    <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3.5 text-sm text-[var(--text)]">
                      <p className="font-semibold">
                        Best move was{" "}
                        <span className="font-mono-num text-[var(--accent)]">
                          {activePuzzle.bestMoveSan}
                        </span>
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-1">
                        You played {activePuzzle.playedSan} instead. This puzzle
                        returns in 2 days for another shot.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {status !== "correct" && status !== "revealed" && (
                    <button
                      type="button"
                      onClick={() => {
                        setStatus("revealed");
                        onAttempt(activePuzzle.id, false);
                      }}
                      className="focus-ring min-h-11 text-xs font-medium px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] hover:bg-[var(--surface-hover)] text-[var(--text)] transition-colors"
                    >
                      Show best move
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleNext}
                    className="focus-ring flex-1 min-h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-[var(--on-accent)] transition-colors"
                  >
                    <span>Next puzzle</span>
                    <ArrowRightIcon size={15} />
                  </button>
                </div>

                {currentGameId &&
                  activePuzzle.gameId === currentGameId &&
                  onJumpToGamePly && (
                    <button
                      type="button"
                      onClick={() => onJumpToGamePly(activePuzzle.ply)}
                      className="focus-ring w-full min-h-9 rounded-lg inline-flex items-center justify-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
                    >
                      <span>Open this moment in game review</span>
                      <ExternalLinkIcon size={12} />
                    </button>
                  )}
              </div>

              {/* Compact progress summary */}
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="font-mono-num text-xl font-semibold text-[var(--text)]">
                    {streak.solvedTotal}
                  </div>
                  <div className="text-[11px] text-[var(--text-faint)]">
                    Total solved
                  </div>
                </div>
                <div>
                  <div className="font-mono-num text-xl font-semibold text-[var(--felt-bright)]">
                    {masteredCount}
                  </div>
                  <div className="text-[11px] text-[var(--text-faint)]">
                    Mastered
                  </div>
                </div>
                <div>
                  <div className="font-mono-num text-xl font-semibold text-[var(--accent)]">
                    {streak.count}d
                  </div>
                  <div className="text-[11px] text-[var(--text-faint)]">
                    Daily streak
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
