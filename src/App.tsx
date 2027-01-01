import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BlunderBusterView } from "./components/BlunderBusterView";
import { LandingView } from "./components/LandingView";
import { ReviewView } from "./components/ReviewView";
import { SignInModal } from "./components/SignInModal";
import {
  buildMoveAnalysis,
  extractBlunderPuzzles,
  parseGamePgn,
} from "./lib/analysis";
import { StockfishClient } from "./lib/stockfishWorker";
import {
  applyPuzzleAttempt,
  loadSavedPuzzles,
  loadStreak,
  recordSolvedPuzzle,
  savePuzzles,
  type StreakData,
} from "./lib/storage";
import type {
  AppView,
  BlunderCause,
  BlunderPuzzle,
  GameMeta,
  MoveAnalysis,
  ParsedGame,
  PositionEval,
} from "./types/chess";

const ANALYSIS_DEPTH = 10;

export default function App() {
  const [view, setView] = useState<AppView>("landing");
  const [game, setGame] = useState<ParsedGame | null>(null);
  const [ply, setPly] = useState(0);
  const [orientation, setOrientation] = useState<"white" | "black">("white");

  const [positionEvals, setPositionEvals] = useState<Record<number, PositionEval>>({});
  const [analyses, setAnalyses] = useState<Record<number, MoveAnalysis>>({});
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzedCount, setAnalyzedCount] = useState(0);
  const [analysisError, setAnalysisError] = useState("");

  const [savedPuzzles, setSavedPuzzles] = useState<Record<string, BlunderPuzzle>>(
    () => loadSavedPuzzles(),
  );
  const [streak, setStreak] = useState<StreakData>(() => loadStreak());
  const [signInOpen, setSignInOpen] = useState(false);

  const clientRef = useRef<StockfishClient | null>(null);
  const runIdRef = useRef(0);

  // Persist puzzles to localStorage whenever they change.
  useEffect(() => {
    savePuzzles(savedPuzzles);
  }, [savedPuzzles]);

  // Terminate Stockfish worker when the app unmounts.
  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      clientRef.current?.dispose();
      clientRef.current = null;
    };
  }, []);

  const stopAnalysis = useCallback(() => {
    runIdRef.current += 1;
    clientRef.current?.stop();
    setAnalyzing(false);
  }, []);

  const runAnalysis = useCallback(async (targetGame: ParsedGame) => {
    const runId = runIdRef.current + 1;
    runIdRef.current = runId;

    setPositionEvals({});
    setAnalyses({});
    setAnalyzedCount(0);
    setAnalysisError("");
    setAnalyzing(true);

    try {
      if (!clientRef.current) {
        clientRef.current = new StockfishClient("/stockfish-19-lite-single.js");
      }
      const engine = clientRef.current;

      const evalList: PositionEval[] = [];
      const builtAnalyses: Record<number, MoveAnalysis> = {};

      for (let i = 0; i < targetGame.positions.length; i++) {
        if (runIdRef.current !== runId) return;

        const fen = targetGame.positions[i];
        const result = await engine.evaluate(fen, ANALYSIS_DEPTH);

        if (runIdRef.current !== runId) return;

        evalList[i] = result;
        setPositionEvals((prev) => ({ ...prev, [i]: result }));
        setAnalyzedCount(i + 1);

        if (i > 0) {
          const move = targetGame.moves[i - 1];
          const moveAnalysis = buildMoveAnalysis(move, evalList[i - 1], result);
          builtAnalyses[move.ply] = moveAnalysis;
          setAnalyses((prev) => ({ ...prev, [move.ply]: moveAnalysis }));

          // Immediately register mistakes & blunders as local Blunder Buster puzzles.
          if (moveAnalysis.rating === "mistake" || moveAnalysis.rating === "blunder") {
            setSavedPuzzles((prev) => {
              const extracted = extractBlunderPuzzles(targetGame, builtAnalyses, prev);
              const next = { ...prev };
              for (const p of extracted) {
                next[p.id] = p;
              }
              return next;
            });
          }
        }
      }

      if (runIdRef.current === runId) {
        setAnalyzing(false);
      }
    } catch (err) {
      if (runIdRef.current !== runId) return;
      setAnalysisError(
        err instanceof Error
          ? err.message
          : "Stockfish encountered an error while analyzing.",
      );
      setAnalyzing(false);
      clientRef.current?.dispose();
      clientRef.current = null;
    }
  }, []);

  const handleLoadPgn = useCallback(
    (pgn: string, source: GameMeta["source"], overrides?: Partial<GameMeta>) => {
      stopAnalysis();
      const parsed = parseGamePgn(pgn, source, overrides);
      setGame(parsed);
      setPly(0);
      setOrientation("white");
      setView("review");
      void runAnalysis(parsed);
    },
    [stopAnalysis, runAnalysis],
  );

  const handleBackHome = useCallback(() => {
    stopAnalysis();
    setView("landing");
  }, [stopAnalysis]);

  const handleTagCause = useCallback(
    (targetPly: number, cause: BlunderCause | "skipped") => {
      setAnalyses((prev) => {
        const entry = prev[targetPly];
        if (!entry) return prev;
        return {
          ...prev,
          [targetPly]: { ...entry, userCause: cause },
        };
      });

      if (game) {
        const puzzleId = `${game.id}-p${targetPly}`;
        setSavedPuzzles((prev) => {
          const existing = prev[puzzleId];
          if (!existing) return prev;
          return {
            ...prev,
            [puzzleId]: {
              ...existing,
              cause: cause === "skipped" ? existing.cause : cause,
            },
          };
        });
      }
    },
    [game],
  );

  const handleSavePlan = useCallback((targetPly: number, plan: string) => {
    setAnalyses((prev) => {
      const entry = prev[targetPly];
      if (!entry || entry.userPlan === plan) return prev;
      return {
        ...prev,
        [targetPly]: { ...entry, userPlan: plan },
      };
    });
  }, []);

  const handlePuzzleAttempt = useCallback((puzzleId: string, solved: boolean) => {
    setSavedPuzzles((prev) => {
      const existing = prev[puzzleId];
      if (!existing) return prev;
      return {
        ...prev,
        [puzzleId]: applyPuzzleAttempt(existing, solved),
      };
    });
    if (solved) {
      setStreak((prev) => recordSolvedPuzzle(prev));
    }
  }, []);

  // Keyboard shortcuts while reviewing a game.
  useEffect(() => {
    if (view !== "review" || !game) return;
    const totalPlies = game.moves.length;

    function handleKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || signInOpen) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setPly((p) => Math.max(0, p - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setPly((p) => Math.min(totalPlies, p + 1));
      } else if (e.key === "Home") {
        e.preventDefault();
        setPly(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setPly(totalPlies);
      } else if (e.key === "f" || e.key === "F") {
        setOrientation((o) => (o === "white" ? "black" : "white"));
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [view, game, signInOpen]);

  const allPuzzles = useMemo(
    () => Object.values(savedPuzzles),
    [savedPuzzles],
  );
  const currentGamePuzzleCount = useMemo(
    () => (game ? allPuzzles.filter((p) => p.gameId === game.id).length : 0),
    [allPuzzles, game],
  );

  return (
    <>
      {view === "landing" && (
        <LandingView
          onLoadPgn={handleLoadPgn}
          onOpenBlunderBuster={() => setView("blunder-buster")}
          onOpenSignIn={() => setSignInOpen(true)}
          savedPuzzleCount={allPuzzles.length}
          streak={streak}
        />
      )}

      {view === "review" && game && (
        <ReviewView
          game={game}
          ply={ply}
          onChangePly={setPly}
          positionEvals={positionEvals}
          analyses={analyses}
          analyzing={analyzing}
          analyzedCount={analyzedCount}
          analysisError={analysisError}
          orientation={orientation}
          onFlipBoard={() =>
            setOrientation((o) => (o === "white" ? "black" : "white"))
          }
          onTagCause={handleTagCause}
          onSavePlan={handleSavePlan}
          onBackHome={handleBackHome}
          onOpenBlunderBuster={() => setView("blunder-buster")}
          onOpenSignIn={() => setSignInOpen(true)}
          onRetryAnalysis={() => void runAnalysis(game)}
          puzzleCount={currentGamePuzzleCount}
        />
      )}

      {view === "blunder-buster" && (
        <BlunderBusterView
          puzzles={allPuzzles}
          currentGameId={game?.id}
          streak={streak}
          onAttempt={handlePuzzleAttempt}
          onBack={() => setView(game ? "review" : "landing")}
          onJumpToGamePly={(targetPly) => {
            setPly(targetPly);
            setView("review");
          }}
        />
      )}

      <SignInModal
        open={signInOpen}
        onClose={() => setSignInOpen(false)}
        savedPuzzleCount={allPuzzles.length}
      />
    </>
  );
}
