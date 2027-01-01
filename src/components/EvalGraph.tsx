import { useState } from "react";
import { formatEval, RATING_META, scoreToWinPercent } from "../lib/analysis";
import type { MoveAnalysis, MoveRecord, PositionEval } from "../types/chess";

interface EvalGraphProps {
  moves: MoveRecord[];
  positionEvals: Record<number, PositionEval>;
  analyses: Record<number, MoveAnalysis>;
  currentPly: number;
  onSelectPly: (ply: number) => void;
}

/**
 * Interactive evaluation timeline with hover tooltip, keyboard scrubbing,
 * and non-color-only markers for mistakes and blunders.
 */
export function EvalGraph({
  moves,
  positionEvals,
  analyses,
  currentPly,
  onSelectPly,
}: EvalGraphProps) {
  const [hoverPly, setHoverPly] = useState<number | null>(null);
  const totalPlies = moves.length;
  if (totalPlies === 0) return null;

  const width = 560;
  const height = 76;
  const midY = height / 2;

  const points: { ply: number; x: number; y: number; hasEval: boolean }[] = [];
  for (let ply = 0; ply <= totalPlies; ply++) {
    const evalEntry = positionEvals[ply];
    const x = (ply / totalPlies) * width;
    const winPct = evalEntry ? scoreToWinPercent(evalEntry.score) : 50;
    const y = height - 6 - (winPct / 100) * (height - 12);
    points.push({ ply, x, y, hasEval: Boolean(evalEntry) });
  }

  const evaluatedPoints = points.filter((p) => p.hasEval);
  const linePath =
    evaluatedPoints.length > 1
      ? evaluatedPoints
          .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(" ")
      : "";

  const areaPath =
    evaluatedPoints.length > 1
      ? `${linePath} L${evaluatedPoints[evaluatedPoints.length - 1].x.toFixed(
          1,
        )},${height} L${evaluatedPoints[0].x.toFixed(1)},${height} Z`
      : "";

  const currentX = (currentPly / totalPlies) * width;
  const inspectPly = hoverPly ?? currentPly;
  const inspectMove = inspectPly > 0 ? moves[inspectPly - 1] : undefined;
  const inspectEval = positionEvals[inspectPly];
  const inspectAnalysis = inspectPly > 0 ? analyses[inspectPly] : undefined;
  const inspectPct = (inspectPly / totalPlies) * 100;

  function plyFromPointer(e: React.MouseEvent<SVGSVGElement>): number {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    return Math.round(ratio * totalPlies);
  }

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 pt-2.5 pb-2">
      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
        <span className="text-[var(--text-muted)] font-medium">
          Advantage timeline
        </span>
        <div className="flex items-center gap-3 text-[11px] text-[var(--text-faint)]">
          <span className="hidden sm:inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--rate-mistake)]" />
            Mistake
          </span>
          <span className="hidden sm:inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--rate-blunder)]" />
            Blunder
          </span>
          <span className="font-mono-num text-[var(--text)]">
            {inspectEval ? formatEval(inspectEval.score) : "—"}
          </span>
        </div>
      </div>

      <div className="relative">
        {/* Hover tooltip */}
        {hoverPly !== null && inspectMove && (
          <div
            className="pointer-events-none absolute -top-9 z-10 -translate-x-1/2 rounded-md border border-[var(--border-strong)] bg-[var(--surface-raised)] px-2 py-1 text-[11px] whitespace-nowrap shadow-lg flex items-center gap-1.5"
            style={{ left: `${Math.max(12, Math.min(88, inspectPct))}%` }}
          >
            <span className="font-mono-num text-[var(--text)] font-medium">
              {inspectMove.moveNumber}
              {inspectMove.color === "w" ? "." : "..."} {inspectMove.san}
            </span>
            {inspectEval && (
              <span className="font-mono-num text-[var(--accent)]">
                {formatEval(inspectEval.score)}
              </span>
            )}
            {inspectAnalysis && (
              <span
                className="font-semibold"
                style={{ color: RATING_META[inspectAnalysis.rating].color }}
              >
                {RATING_META[inspectAnalysis.rating].symbol}
              </span>
            )}
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-16 cursor-pointer overflow-visible"
          onClick={(e) => onSelectPly(plyFromPointer(e))}
          onMouseMove={(e) => setHoverPly(plyFromPointer(e))}
          onMouseLeave={() => setHoverPly(null)}
          role="img"
          aria-label={`Game evaluation graph. Current move ${currentPly} of ${totalPlies}. Evaluation ${formatEval(
            positionEvals[currentPly]?.score,
          )}.`}
        >
          <defs>
            <linearGradient id="evalFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ede6d6" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#2f855a" stopOpacity="0.06" />
            </linearGradient>
          </defs>

          {/* Dashed center equality line */}
          <line
            x1={0}
            x2={width}
            y1={midY}
            y2={midY}
            stroke="#464037"
            strokeDasharray="3 4"
            strokeWidth={1}
          />

          {areaPath && <path d={areaPath} fill="url(#evalFill)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#ede6d6"
              strokeWidth={1.75}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* Hover vertical guide */}
          {hoverPly !== null && (
            <line
              x1={(hoverPly / totalPlies) * width}
              x2={(hoverPly / totalPlies) * width}
              y1={0}
              y2={height}
              stroke="#998f81"
              strokeWidth={1}
              strokeDasharray="2 3"
            />
          )}

          {/* Current ply marker */}
          <line
            x1={currentX}
            x2={currentX}
            y1={0}
            y2={height}
            stroke="#d99b43"
            strokeWidth={1.75}
          />

          {/* Mistake (square) & Blunder (circle) markers — shape + color */}
          {moves.map((m) => {
            const analysis = analyses[m.ply];
            if (
              !analysis ||
              (analysis.rating !== "blunder" && analysis.rating !== "mistake")
            ) {
              return null;
            }
            const pt = points[m.ply];
            if (!pt) return null;
            const meta = RATING_META[analysis.rating];
            if (analysis.rating === "mistake") {
              return (
                <rect
                  key={m.ply}
                  x={pt.x - 3}
                  y={pt.y - 3}
                  width={6}
                  height={6}
                  rx={1}
                  fill={meta.color}
                  stroke="#12110f"
                  strokeWidth={1.2}
                />
              );
            }
            return (
              <circle
                key={m.ply}
                cx={pt.x}
                cy={pt.y}
                r={4.2}
                fill={meta.color}
                stroke="#12110f"
                strokeWidth={1.2}
              />
            );
          })}
        </svg>

        {/* Keyboard-accessible scrubber */}
        <label htmlFor="eval-scrubber" className="sr-only">
          Jump to move number
        </label>
        <input
          id="eval-scrubber"
          type="range"
          min={0}
          max={totalPlies}
          value={currentPly}
          onChange={(e) => onSelectPly(Number(e.target.value))}
          className="sr-only focus:not-sr-only focus:mt-2 focus:block focus:w-full accent-[var(--accent)]"
        />
      </div>
    </div>
  );
}
