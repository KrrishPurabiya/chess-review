import { useEffect, useMemo, useRef, useState } from "react";
import { Chessboard } from "react-chessboard";
import type { Arrow, SquareRenderer } from "react-chessboard";
import {
  BLUNDER_CAUSE_OPTIONS,
  formatClock,
  formatEval,
  RATING_META,
  summarizeGame,
} from "../lib/analysis";
import type {
  BlunderCause,
  MoveAnalysis,
  MoveRating,
  MoveRecord,
  ParsedGame,
  PositionEval,
} from "../types/chess";
import { EvalBar } from "./EvalBar";
import { EvalGraph } from "./EvalGraph";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookmarkIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FlipIcon,
  KnightIcon,
  RefreshIcon,
  RouteArrowIcon,
  SkipBackIcon,
  SkipForwardIcon,
  TargetIcon,
} from "./Icons";

interface ReviewViewProps {
  game: ParsedGame;
  ply: number;
  onChangePly: (ply: number) => void;
  positionEvals: Record<number, PositionEval>;
  analyses: Record<number, MoveAnalysis>;
  analyzing: boolean;
  analyzedCount: number;
  analysisError: string;
  orientation: "white" | "black";
  onFlipBoard: () => void;
  onTagCause: (ply: number, cause: BlunderCause | "skipped") => void;
  onSavePlan: (ply: number, plan: string) => void;
  onBackHome: () => void;
  onOpenBlunderBuster: () => void;
  onOpenSignIn: () => void;
  onRetryAnalysis: () => void;
  puzzleCount: number;
}

const HIGHLIGHT_RATINGS: MoveRating[] = ["inaccuracy", "mistake", "blunder"];

export function ReviewView({
  game,
  ply,
  onChangePly,
  positionEvals,
  analyses,
  analyzing,
  analyzedCount,
  analysisError,
  orientation,
  onFlipBoard,
  onTagCause,
  onSavePlan,
  onBackHome,
  onOpenBlunderBuster,
  onOpenSignIn,
  onRetryAnalysis,
  puzzleCount,
}: ReviewViewProps) {
  const [showBestArrow, setShowBestArrow] = useState(true);
  const activeMoveRef = useRef<HTMLButtonElement | null>(null);

  const totalPlies = game.moves.length;
  const activeMove = ply > 0 ? game.moves[ply - 1] : undefined;
  const activeAnalysis = ply > 0 ? analyses[ply] : undefined;
  const activeEval = positionEvals[ply];
  const summary = useMemo(
    () => summarizeGame(game.moves, analyses),
    [game.moves, analyses],
  );

  useEffect(() => {
    activeMoveRef.current?.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }, [ply]);

  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};
    if (activeMove) {
      const highlight =
        activeAnalysis && HIGHLIGHT_RATINGS.includes(activeAnalysis.rating)
          ? `${RATING_META[activeAnalysis.rating].color}4a`
          : "rgba(217, 155, 67, 0.34)";
      styles[activeMove.from] = { backgroundColor: "rgba(217, 155, 67, 0.24)" };
      styles[activeMove.to] = { backgroundColor: highlight };
    }
    return styles;
  }, [activeMove, activeAnalysis]);

  const arrows: Arrow[] = useMemo(() => {
    if (!showBestArrow || !activeMove || !activeAnalysis?.bestMoveUci) return [];
    if (activeAnalysis.bestMoveUci === activeMove.uci) return [];
    if (!HIGHLIGHT_RATINGS.includes(activeAnalysis.rating)) return [];
    return [
      {
        startSquare: activeAnalysis.bestMoveUci.slice(0, 2),
        endSquare: activeAnalysis.bestMoveUci.slice(2, 4),
        color: "rgba(94, 234, 212, 0.88)",
      },
    ];
  }, [showBestArrow, activeMove, activeAnalysis]);

  const squareRenderer: SquareRenderer = ({ square, children }) => {
    const showBadge =
      activeMove &&
      activeAnalysis &&
      activeMove.to === square &&
      activeAnalysis.rating !== "good";
    const meta = showBadge ? RATING_META[activeAnalysis.rating] : null;

    return (
      <div className="relative w-full h-full">
        {children}
        {meta && (
          <span
            className="pointer-events-none absolute top-0.5 right-0.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center text-[9px] sm:text-[10px] font-bold shadow-md border border-[#12110f]/80"
            style={{ backgroundColor: meta.color, color: "#12110f" }}
            aria-hidden="true"
          >
            {meta.symbol}
          </span>
        )}
      </div>
    );
  };

  const moveRows = useMemo(() => {
    const rows: {
      number: number;
      white?: MoveRecord;
      black?: MoveRecord;
    }[] = [];
    for (let i = 0; i < game.moves.length; i += 2) {
      rows.push({
        number: Math.floor(i / 2) + 1,
        white: game.moves[i],
        black: game.moves[i + 1],
      });
    }
    return rows;
  }, [game.moves]);

  const topPlayer =
    orientation === "white"
      ? {
          name: game.meta.black,
          elo: game.meta.blackElo,
          side: "Black",
          acc: summary.blackAccuracy,
        }
      : {
          name: game.meta.white,
          elo: game.meta.whiteElo,
          side: "White",
          acc: summary.whiteAccuracy,
        };
  const bottomPlayer =
    orientation === "white"
      ? {
          name: game.meta.white,
          elo: game.meta.whiteElo,
          side: "White",
          acc: summary.whiteAccuracy,
        }
      : {
          name: game.meta.black,
          elo: game.meta.blackElo,
          side: "Black",
          acc: summary.blackAccuracy,
        };

  const progressPct = Math.min(
    100,
    Math.round((analyzedCount / (totalPlies + 1)) * 100),
  );

  const ratingMeta = activeAnalysis ? RATING_META[activeAnalysis.rating] : null;
  const isErrorMove =
    activeAnalysis &&
    (activeAnalysis.rating === "mistake" || activeAnalysis.rating === "blunder");
  const topCauseLabel = summary.topCause
    ? BLUNDER_CAUSE_OPTIONS.find((c) => c.id === summary.topCause)?.label
    : undefined;

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Slim sticky header */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              aria-label="Back to import game screen"
              className="focus-ring min-h-10 inline-flex items-center gap-1.5 text-xs font-medium px-2.5 sm:px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-raised)] text-[var(--text)] transition-colors shrink-0 whitespace-nowrap"
            >
              <ArrowLeftIcon size={14} />
              <span className="hidden sm:inline">New game</span>
            </button>

            <div className="min-w-0">
              <h1 className="flex items-center gap-2 text-sm font-semibold text-[var(--text)] truncate">
                <span className="truncate">{game.meta.white}</span>
                <span className="text-[var(--text-faint)] font-normal">vs</span>
                <span className="truncate">{game.meta.black}</span>
                <span className="hidden md:inline font-mono-num text-xs text-[var(--accent)] px-1.5 py-0.5 rounded bg-[var(--accent-soft)] whitespace-nowrap">
                  {game.meta.result}
                </span>
              </h1>
              <p className="text-[11px] text-[var(--text-faint)] truncate">
                {game.meta.opening || "Chess Game"}
                {game.meta.date ? ` · ${game.meta.date}` : ""}
                {game.meta.source !== "pgn" ? ` · ${game.meta.source}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div aria-live="polite" className="hidden sm:flex items-center">
              {analyzing ? (
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
                  <span className="font-mono-num">Stockfish {progressPct}%</span>
                </div>
              ) : analysisError ? (
                <button
                  type="button"
                  onClick={onRetryAnalysis}
                  className="focus-ring inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-[#dc2626]/15 text-[#fca5a5] border border-[#f87171]/35 whitespace-nowrap"
                >
                  <RefreshIcon size={12} />
                  <span>Retry engine</span>
                </button>
              ) : (
                <div className="flex items-center gap-1 text-xs text-[#6ee7b7] px-2.5 py-1 rounded-full bg-[var(--felt-soft)] border border-[var(--felt)]/40 whitespace-nowrap">
                  <CheckIcon size={13} />
                  <span>Analyzed</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenBlunderBuster}
              className="focus-ring min-h-10 inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-raised)] text-[var(--text)] transition-colors whitespace-nowrap"
            >
              <TargetIcon size={14} className="text-[var(--accent)]" />
              <span className="hidden sm:inline">Blunder Buster</span>
              {puzzleCount > 0 && (
                <span className="font-mono-num text-[var(--accent)]">
                  {puzzleCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSignIn}
              className="focus-ring min-h-10 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-[var(--on-accent)] transition-colors whitespace-nowrap"
            >
              <BookmarkIcon size={14} />
              <span>Save</span>
            </button>
          </div>
        </div>

        {/* Thin live analysis progress rail */}
        {analyzing && (
          <div className="h-[2px] w-full bg-[var(--surface)]">
            <div
              className="h-full bg-[var(--felt-bright)] transition-[width] duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </header>

      {/* Main 2-column board-first workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 lg:py-5">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.22fr)_minmax(340px,0.78fr)] gap-5 items-start">
          {/* LEFT COLUMN: Eval bar + Board + Controls + Eval Graph */}
          <section
            aria-label="Chessboard and controls"
            className="flex flex-col gap-3 max-w-[660px] w-full mx-auto lg:mx-0"
          >
            {/* Top player nameplate */}
            <div className="flex items-center justify-between px-1 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-3 h-3 rounded-sm border border-[var(--border-strong)] shrink-0 ${
                    topPlayer.side === "White" ? "bg-[#ede6d6]" : "bg-[#2e2a23]"
                  }`}
                  aria-hidden="true"
                />
                <span className="font-semibold text-[var(--text)] truncate">
                  {topPlayer.name}
                </span>
                {topPlayer.elo && (
                  <span className="font-mono-num text-[var(--text-faint)]">
                    ({topPlayer.elo})
                  </span>
                )}
              </div>
              {topPlayer.acc !== null && (
                <span className="font-mono-num text-[var(--text-muted)] whitespace-nowrap">
                  {topPlayer.acc.toFixed(1)}% accuracy
                </span>
              )}
            </div>

            {/* Eval Bar + Chessboard */}
            <div className="flex items-stretch gap-2.5">
              <EvalBar score={activeEval?.score} orientation={orientation} />
              <div className="flex-1 min-w-0 rounded-xl overflow-hidden border border-[var(--border-strong)] shadow-[0_22px_56px_rgba(0,0,0,0.5)]">
                <Chessboard
                  options={{
                    id: "review-board",
                    position: game.positions[ply],
                    boardOrientation: orientation,
                    allowDragging: false,
                    arrows,
                    squareStyles,
                    squareRenderer,
                    lightSquareStyle: { backgroundColor: "#ede6d6" },
                    darkSquareStyle: { backgroundColor: "#5f7d52" },
                    animationDurationInMs: 160,
                  }}
                />
              </div>
            </div>

            {/* Bottom player nameplate */}
            <div className="flex items-center justify-between px-1 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-3 h-3 rounded-sm border border-[var(--border-strong)] shrink-0 ${
                    bottomPlayer.side === "White"
                      ? "bg-[#ede6d6]"
                      : "bg-[#2e2a23]"
                  }`}
                  aria-hidden="true"
                />
                <span className="font-semibold text-[var(--text)] truncate">
                  {bottomPlayer.name}
                </span>
                {bottomPlayer.elo && (
                  <span className="font-mono-num text-[var(--text-faint)]">
                    ({bottomPlayer.elo})
                  </span>
                )}
              </div>
              {bottomPlayer.acc !== null && (
                <span className="font-mono-num text-[var(--text-muted)] whitespace-nowrap">
                  {bottomPlayer.acc.toFixed(1)}% accuracy
                </span>
              )}
            </div>

            {/* Playback controls (44px touch targets) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden">
                {[
                  {
                    icon: <SkipBackIcon size={16} />,
                    label: "Jump to start",
                    onClick: () => onChangePly(0),
                    disabled: ply === 0,
                  },
                  {
                    icon: <ChevronLeftIcon size={18} />,
                    label: "Previous move",
                    onClick: () => onChangePly(Math.max(0, ply - 1)),
                    disabled: ply === 0,
                  },
                  {
                    icon: <ChevronRightIcon size={18} />,
                    label: "Next move",
                    onClick: () => onChangePly(Math.min(totalPlies, ply + 1)),
                    disabled: ply === totalPlies,
                  },
                  {
                    icon: <SkipForwardIcon size={16} />,
                    label: "Jump to end",
                    onClick: () => onChangePly(totalPlies),
                    disabled: ply === totalPlies,
                  },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    aria-label={btn.label}
                    title={btn.label}
                    disabled={btn.disabled}
                    onClick={btn.onClick}
                    className="focus-ring min-w-11 min-h-11 flex items-center justify-center text-[var(--text)] hover:bg-[var(--surface-raised)] disabled:opacity-35 disabled:hover:bg-transparent transition-colors border-r last:border-r-0 border-[var(--border)]"
                  >
                    {btn.icon}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono-num text-xs text-[var(--text-faint)] hidden sm:inline mr-1">
                  {ply}/{totalPlies}
                </span>
                <button
                  type="button"
                  aria-pressed={showBestArrow}
                  onClick={() => setShowBestArrow((v) => !v)}
                  className={`focus-ring min-h-11 inline-flex items-center gap-1.5 text-xs font-medium px-3.5 rounded-xl border transition-colors whitespace-nowrap ${
                    showBestArrow
                      ? "border-[#5eead4]/45 bg-[#5eead4]/12 text-[#5eead4]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <RouteArrowIcon size={14} />
                  <span>Best arrow</span>
                </button>
                <button
                  type="button"
                  onClick={onFlipBoard}
                  aria-label="Flip board orientation"
                  title="Flip board (F)"
                  className="focus-ring min-h-11 inline-flex items-center gap-1.5 text-xs font-medium px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-raised)] text-[var(--text)] transition-colors whitespace-nowrap"
                >
                  <FlipIcon size={15} />
                  <span>Flip</span>
                </button>
              </div>
            </div>

            {/* Interactive evaluation graph */}
            <EvalGraph
              moves={game.moves}
              positionEvals={positionEvals}
              analyses={analyses}
              currentPly={ply}
              onSelectPly={onChangePly}
            />
          </section>

          {/* RIGHT COLUMN: Game report + Coach card + Move list */}
          <aside
            aria-label="Coach commentary and move list"
            className="flex flex-col gap-4 lg:max-h-[calc(100dvh-5.5rem)]"
          >
            {/* Compact accuracy & blunder summary */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-xs uppercase tracking-wider text-[var(--text-faint)] font-semibold">
                  Game report
                </h2>
                {topCauseLabel && (
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/30 whitespace-nowrap">
                    Top habit: {topCauseLabel}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] px-3 py-2.5 flex items-center justify-between">
                  <span className="text-xs text-[var(--text-muted)]">White</span>
                  <span className="font-mono-num text-base font-semibold text-[var(--text)]">
                    {summary.whiteAccuracy !== null
                      ? `${summary.whiteAccuracy.toFixed(1)}%`
                      : "—"}
                  </span>
                </div>
                <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] px-3 py-2.5 flex items-center justify-between">
                  <span className="text-xs text-[var(--text-muted)]">Black</span>
                  <span className="font-mono-num text-base font-semibold text-[var(--text)]">
                    {summary.blackAccuracy !== null
                      ? `${summary.blackAccuracy.toFixed(1)}%`
                      : "—"}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
                {(["best", "inaccuracy", "mistake", "blunder"] as MoveRating[]).map(
                  (r) => {
                    const count = summary.whiteCounts[r] + summary.blackCounts[r];
                    const meta = RATING_META[r];
                    return (
                      <span
                        key={r}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full whitespace-nowrap"
                        style={{ color: meta.color, backgroundColor: meta.bg }}
                      >
                        <span aria-hidden="true">{meta.symbol}</span>
                        <span className="font-semibold">{count}</span>
                        <span className="font-sans text-[11px] opacity-90">
                          {meta.label}
                        </span>
                      </span>
                    );
                  },
                )}
              </div>

              {puzzleCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenBlunderBuster}
                  className="focus-ring w-full min-h-10 inline-flex items-center justify-center gap-2 text-xs font-semibold py-2 rounded-xl bg-[var(--felt-soft)] hover:bg-[var(--felt)]/30 border border-[var(--felt)]/45 text-[var(--felt-bright)] transition-colors"
                >
                  <TargetIcon size={14} />
                  <span>
                    Practice {puzzleCount} mistake
                    {puzzleCount === 1 ? "" : "s"} &amp; blunder
                    {puzzleCount === 1 ? "" : "s"}
                  </span>
                  <ArrowRightIcon size={13} />
                </button>
              )}
            </div>

            {/* Coach card for the active move */}
            <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
              {!activeMove ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-[var(--felt-soft)] border border-[var(--felt)]/40 text-[var(--felt-bright)] flex items-center justify-center">
                      <KnightIcon size={17} />
                    </span>
                    <h2 className="font-display text-lg text-[var(--text)]">
                      Ready to review
                    </h2>
                  </div>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    Use{" "}
                    <kbd className="font-mono-num text-[11px] px-1.5 py-0.5 rounded bg-[var(--surface-raised)] border border-[var(--border-strong)] text-[var(--text)]">
                      ←
                    </kbd>{" "}
                    <kbd className="font-mono-num text-[11px] px-1.5 py-0.5 rounded bg-[var(--surface-raised)] border border-[var(--border-strong)] text-[var(--text)]">
                      →
                    </kbd>{" "}
                    or click any move below. Colored symbols flag inaccuracies,
                    mistakes, and blunders live as Stockfish scans each position.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center flex-wrap gap-2">
                        <h2 className="font-mono-num text-lg font-semibold text-[var(--text)]">
                          {activeMove.moveNumber}
                          {activeMove.color === "w" ? "." : "..."} {activeMove.san}
                        </h2>
                        {ratingMeta && (
                          <span
                            className="text-xs font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap"
                            style={{
                              color: ratingMeta.color,
                              backgroundColor: ratingMeta.bg,
                            }}
                          >
                            {ratingMeta.symbol} {ratingMeta.label}
                          </span>
                        )}
                      </div>
                      {activeAnalysis && (
                        <div className="font-mono-num text-xs text-[var(--text-faint)] mt-0.5">
                          {formatEval(activeAnalysis.evalBefore)} →{" "}
                          {formatEval(activeAnalysis.evalAfter)}
                          {activeMove.timeSpentSeconds !== undefined &&
                            ` · took ${activeMove.timeSpentSeconds}s`}
                        </div>
                      )}
                    </div>

                    {activeAnalysis?.bestMoveSan &&
                      activeAnalysis.bestMoveSan !== activeMove.san && (
                        <div className="text-right shrink-0">
                          <div className="text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
                            Best
                          </div>
                          <div className="font-mono-num text-sm font-semibold text-[#5eead4]">
                            {activeAnalysis.bestMoveSan}
                          </div>
                        </div>
                      )}
                  </div>

                  {analysisError ? (
                    <p className="text-sm text-[#fca5a5]">{analysisError}</p>
                  ) : activeAnalysis ? (
                    <>
                      <p className="text-sm text-[var(--text)]/95 leading-relaxed">
                        {activeAnalysis.coachText}
                      </p>

                      {activeAnalysis.pvSan.length > 0 &&
                        HIGHLIGHT_RATINGS.includes(activeAnalysis.rating) && (
                          <div className="text-xs text-[var(--text-muted)] bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 font-mono-num overflow-x-auto whitespace-nowrap">
                            Line: {activeAnalysis.pvSan.join(" ")}
                          </div>
                        )}

                      {/* One-tap blunder cause tags */}
                      {isErrorMove && (
                        <div className="pt-3 border-t border-[var(--border)] space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-[var(--text-muted)] font-medium">
                              Why did this happen?
                            </span>
                            {activeAnalysis.guessedCause &&
                              !activeAnalysis.userCause && (
                                <span className="text-[var(--text-faint)]">
                                  Guess:{" "}
                                  {
                                    BLUNDER_CAUSE_OPTIONS.find(
                                      (o) => o.id === activeAnalysis.guessedCause,
                                    )?.label
                                  }
                                </span>
                              )}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {BLUNDER_CAUSE_OPTIONS.map((opt) => {
                              const selected =
                                activeAnalysis.userCause === opt.id;
                              const isGuess =
                                !activeAnalysis.userCause &&
                                activeAnalysis.guessedCause === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  aria-pressed={selected}
                                  title={opt.hint}
                                  onClick={() => onTagCause(activeMove.ply, opt.id)}
                                  className={`focus-ring min-h-9 text-xs px-3 py-1.5 rounded-full border transition-colors whitespace-nowrap ${
                                    selected
                                      ? "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)] font-semibold"
                                      : isGuess
                                        ? "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/45"
                                        : "bg-[var(--surface-raised)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)] hover:border-[var(--border-strong)]"
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              aria-pressed={activeAnalysis.userCause === "skipped"}
                              onClick={() => onTagCause(activeMove.ply, "skipped")}
                              className={`focus-ring min-h-9 text-xs px-3 py-1.5 rounded-full border transition-colors whitespace-nowrap ${
                                activeAnalysis.userCause === "skipped"
                                  ? "border-[var(--border-strong)] text-[var(--text)] bg-[var(--surface-raised)]"
                                  : "border-transparent text-[var(--text-faint)] hover:text-[var(--text-muted)]"
                              }`}
                            >
                              Skip
                            </button>
                          </div>

                          {/* Optional "What was your plan here?" reflection */}
                          <div>
                            <label htmlFor="plan-input" className="sr-only">
                              What was your plan on this move?
                            </label>
                            <input
                              id="plan-input"
                              key={`${game.id}-${activeMove.ply}`}
                              type="text"
                              defaultValue={activeAnalysis.userPlan ?? ""}
                              onBlur={(e) =>
                                onSavePlan(activeMove.ply, e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  onSavePlan(
                                    activeMove.ply,
                                    e.currentTarget.value,
                                  );
                                  e.currentTarget.blur();
                                }
                              }}
                              placeholder="Optional: what was your plan here?"
                              className="focus-ring w-full min-h-10 text-base sm:text-xs rounded-xl bg-[var(--bg)] border border-[var(--border)] focus:border-[var(--accent)] px-3 py-2 text-[var(--text)] placeholder:text-[var(--text-faint)]"
                            />
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-[var(--text-muted)] flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--felt-bright)] animate-pulse" />
                      Stockfish is checking this move…
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Scrollable 2-column move list */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden flex flex-col min-h-[220px] max-h-[360px] lg:flex-1 lg:max-h-none">
              <div className="px-4 py-2.5 border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--text-faint)] font-semibold flex justify-between">
                <span>Moves</span>
                <span>{totalPlies} plies</span>
              </div>
              <div className="overflow-y-auto divide-y divide-[var(--border)]/50 text-xs">
                {moveRows.map((row) => (
                  <div
                    key={row.number}
                    className="grid grid-cols-[2.4rem_1fr_1fr] items-center px-2 py-0.5 gap-1"
                  >
                    <span className="font-mono-num text-[var(--text-faint)] text-center">
                      {row.number}.
                    </span>
                    {[row.white, row.black].map((m, colIdx) => {
                      if (!m) {
                        return <div key={colIdx} className="px-2 py-2" />;
                      }
                      const isActive = ply === m.ply;
                      const a = analyses[m.ply];
                      const meta = a ? RATING_META[a.rating] : null;
                      return (
                        <button
                          key={m.ply}
                          ref={isActive ? activeMoveRef : null}
                          type="button"
                          aria-current={isActive ? "step" : undefined}
                          onClick={() => onChangePly(m.ply)}
                          className={`focus-ring min-h-9 flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg font-mono-num transition-colors ${
                            isActive
                              ? "bg-[var(--accent-soft)] text-[var(--text)] ring-1 ring-[var(--accent)]/55"
                              : "text-[var(--text-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--text)]"
                          }`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            {meta && (
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: meta.color }}
                                aria-hidden="true"
                              />
                            )}
                            <span
                              className={
                                isActive ? "font-semibold text-[var(--text)]" : ""
                              }
                            >
                              {m.san}
                            </span>
                            {meta &&
                              (a?.rating === "blunder" ||
                                a?.rating === "mistake" ||
                                a?.rating === "inaccuracy") && (
                                <span
                                  className="text-[10px] font-bold"
                                  style={{ color: meta.color }}
                                >
                                  {meta.symbol}
                                </span>
                              )}
                          </span>
                          {m.clockSeconds !== undefined && (
                            <span className="text-[10px] text-[var(--text-faint)]">
                              {formatClock(m.clockSeconds)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
