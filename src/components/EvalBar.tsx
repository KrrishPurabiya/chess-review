import { formatEval, scoreToWinPercent } from "../lib/analysis";
import type { EvalScore } from "../types/chess";

interface EvalBarProps {
  score?: EvalScore;
  orientation: "white" | "black";
}

/** Slim vertical evaluation bar hugging the left side of the board. */
export function EvalBar({ score, orientation }: EvalBarProps) {
  const whitePct = score ? scoreToWinPercent(score) : 50;
  const isMate = score?.mate !== null && score?.mate !== undefined;
  const displayWhitePct = isMate ? whitePct : Math.max(4, Math.min(96, whitePct));

  const label = formatEval(score);
  const whiteAdvantage =
    (score?.mate !== null && (score?.mate ?? 0) > 0) || (score?.cp ?? 0) >= 0;

  const whiteOnBottom = orientation === "white";
  const labelOnBottom = whiteOnBottom ? whiteAdvantage : !whiteAdvantage;

  return (
    <div
      className="relative w-7 sm:w-8 self-stretch rounded-md overflow-hidden border border-[var(--border-strong)] select-none shrink-0 shadow-inner"
      style={{ backgroundColor: "#24211c" }}
      title={score ? `Evaluation: ${label}` : "Waiting for Stockfish evaluation"}
      role="meter"
      aria-label="Position evaluation"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(whitePct)}
      aria-valuetext={score ? `Eval ${label}` : "Pending evaluation"}
    >
      <div
        className="absolute left-0 right-0 transition-[height] duration-300 ease-out"
        style={{
          backgroundColor: "#ede6d6",
          height: `${displayWhitePct}%`,
          ...(whiteOnBottom ? { bottom: 0 } : { top: 0 }),
        }}
      />

      <div
        className={`absolute left-0 right-0 px-0.5 text-center font-mono-num text-[10px] font-semibold leading-none ${
          labelOnBottom ? "bottom-1.5" : "top-1.5"
        }`}
        style={{
          color: whiteAdvantage ? "#1e1a15" : "#f4efe6",
        }}
      >
        {score ? label.replace("+", "") : "·"}
      </div>
    </div>
  );
}
