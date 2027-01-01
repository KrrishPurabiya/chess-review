import { useRef, useState } from "react";
import { fetchChessComGames, fetchLichessGames } from "../lib/gameApis";
import { SAMPLE_GAME_PGN } from "../lib/sampleGame";
import type { StreakData } from "../lib/storage";
import type { FetchedGame, GameMeta } from "../types/chess";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  ExternalLinkIcon,
  FlameIcon,
  KnightIcon,
  SearchIcon,
  SparkleIcon,
  TargetIcon,
} from "./Icons";

type ImportTab = "pgn" | "chess.com" | "lichess";

interface LandingViewProps {
  onLoadPgn: (
    pgn: string,
    source: GameMeta["source"],
    overrides?: Partial<GameMeta>,
  ) => void;
  onOpenBlunderBuster: () => void;
  onOpenSignIn: () => void;
  savedPuzzleCount: number;
  streak: StreakData;
}

export function LandingView({
  onLoadPgn,
  onOpenBlunderBuster,
  onOpenSignIn,
  savedPuzzleCount,
  streak,
}: LandingViewProps) {
  const [tab, setTab] = useState<ImportTab>("pgn");
  const [pgn, setPgn] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [games, setGames] = useState<FetchedGame[]>([]);
  const errorRef = useRef<HTMLDivElement | null>(null);

  function reportError(message: string) {
    setError(message);
    window.requestAnimationFrame(() => errorRef.current?.focus());
  }

  function handleSubmitPgn(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      onLoadPgn(pgn, "pgn");
    } catch (err) {
      reportError(
        err instanceof Error ? err.message : "Couldn't read that PGN.",
      );
    }
  }

  async function handleFetchGames(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setGames([]);
    setLoading(true);
    try {
      const results =
        tab === "chess.com"
          ? await fetchChessComGames(username)
          : await fetchLichessGames(username);
      setGames(results);
    } catch (err) {
      reportError(
        err instanceof Error ? err.message : "Could not load games right now.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handlePickGame(g: FetchedGame) {
    setError("");
    try {
      onLoadPgn(g.pgn, g.source, {
        white: g.white,
        black: g.black,
        whiteElo: g.whiteElo,
        blackElo: g.blackElo,
        result: g.result,
        opening: g.opening,
        date: g.date,
        url: g.url,
      });
    } catch (err) {
      reportError(
        err instanceof Error ? err.message : "Could not parse that game.",
      );
    }
  }

  return (
    <div className="min-h-dvh flex flex-col bg-chess-ambient">
      {/* Slim navigation bar */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[var(--felt-soft)] border border-[var(--felt)]/45 flex items-center justify-center text-[var(--felt-bright)] shrink-0">
            <KnightIcon size={20} />
          </div>
          <span className="font-display text-lg tracking-tight text-[var(--text)] truncate">
            Second Look
          </span>
        </div>

        <nav aria-label="Primary actions" className="flex items-center gap-2">
          {savedPuzzleCount > 0 && (
            <button
              type="button"
              onClick={onOpenBlunderBuster}
              className="focus-ring min-h-10 text-xs font-medium px-3.5 py-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-raised)] text-[var(--text)] transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <TargetIcon size={14} className="text-[var(--accent)]" />
              <span>Blunder Buster</span>
              <span className="font-mono-num text-[var(--text-muted)]">
                ({savedPuzzleCount})
              </span>
              {streak.count > 0 && (
                <span className="hidden sm:inline-flex items-center gap-0.5 font-mono-num text-[var(--accent)] ml-0.5">
                  <FlameIcon size={13} />
                  {streak.count}d
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSignIn}
            className="focus-ring min-h-10 text-xs font-medium px-3.5 py-2 rounded-full border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors whitespace-nowrap"
          >
            Sign in
          </button>
        </nav>
      </header>

      {/* Main hero: one box, zero sign-up wall */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pt-4 pb-14">
        <div className="animate-rise w-full max-w-2xl text-center space-y-3.5 mb-8">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-[var(--felt-soft)] border border-[var(--felt)]/40 text-[var(--felt-bright)]">
            <SparkleIcon size={13} />
            Local Stockfish 19 WASM · No sign-up wall
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[var(--text)] tracking-tight leading-[1.08] text-balance">
            Find out <span className="text-[var(--accent)] italic">why</span> you
            blundered.
          </h1>
          <p className="text-base text-[var(--text-muted)] max-w-lg mx-auto leading-relaxed">
            Paste a PGN or look up your Chess.com or Lichess games. Review comes
            first; stats and accounts wait until you want them.
          </p>
        </div>

        <section
          aria-label="Import a chess game"
          className="animate-rise w-full max-w-xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.5)] space-y-4"
        >
          {/* Segmented source selector */}
          <div
            role="tablist"
            aria-label="Game source"
            className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg)] border border-[var(--border)]"
          >
            {(
              [
                { id: "pgn", label: "Paste PGN" },
                { id: "chess.com", label: "Chess.com" },
                { id: "lichess", label: "Lichess" },
              ] as { id: ImportTab; label: string }[]
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  id={`tab-${item.id}`}
                  role="tab"
                  aria-selected={active}
                  aria-controls={`panel-${item.id}`}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setError("");
                  }}
                  className={`focus-ring min-h-10 text-sm font-medium px-2 rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? "bg-[var(--surface-raised)] text-[var(--text)] border border-[var(--border-strong)] shadow-sm"
                      : "text-[var(--text-muted)] hover:text-[var(--text)] border border-transparent"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {error && (
            <div
              ref={errorRef}
              role="alert"
              tabIndex={-1}
              className="focus-ring flex items-start gap-2 text-sm text-[#fecaca] bg-[#dc2626]/15 border border-[#f87171]/35 rounded-xl px-3.5 py-2.5"
            >
              <AlertTriangleIcon
                size={16}
                className="text-[#f87171] shrink-0 mt-0.5"
              />
              <span>{error}</span>
            </div>
          )}

          {tab === "pgn" ? (
            <form
              id="panel-pgn"
              role="tabpanel"
              aria-labelledby="tab-pgn"
              onSubmit={handleSubmitPgn}
              className="space-y-3"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="pgn-input"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  Game PGN
                </label>
                <textarea
                  id="pgn-input"
                  value={pgn}
                  onChange={(e) => setPgn(e.target.value)}
                  placeholder={`1. d4 d5 2. c4 e6 3. Nc3 Nf6 ...\n\nPaste a PGN from Chess.com, Lichess, or your notes.`}
                  className="focus-ring w-full h-36 rounded-xl bg-[var(--bg)] border border-[var(--border)] focus:border-[var(--accent)] p-3.5 text-base sm:text-sm font-mono-num text-[var(--text)] placeholder:text-[var(--text-faint)] resize-none transition-colors"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="submit"
                  className="focus-ring flex-1 min-h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-[var(--on-accent)] font-semibold py-2.5 px-4 text-sm transition-colors inline-flex items-center justify-center gap-2"
                >
                  <span>Review game</span>
                  <ArrowRightIcon size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    onLoadPgn(SAMPLE_GAME_PGN, "sample");
                  }}
                  className="focus-ring min-h-11 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] hover:bg-[var(--surface-hover)] text-[var(--text)] font-medium py-2.5 px-4 text-sm transition-colors whitespace-nowrap"
                >
                  Try sample game
                </button>
              </div>
            </form>
          ) : (
            <div
              id={`panel-${tab}`}
              role="tabpanel"
              aria-labelledby={`tab-${tab}`}
              className="space-y-3"
            >
              <form onSubmit={handleFetchGames} className="space-y-1.5">
                <label
                  htmlFor="username-input"
                  className="block text-xs font-medium text-[var(--text-muted)]"
                >
                  {tab === "chess.com"
                    ? "Chess.com username"
                    : "Lichess username"}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <SearchIcon
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-faint)]"
                    />
                    <input
                      id="username-input"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      placeholder={
                        tab === "chess.com" ? "e.g. hikaru" : "e.g. DrNykterstein"
                      }
                      className="focus-ring w-full min-h-11 rounded-xl bg-[var(--bg)] border border-[var(--border)] focus:border-[var(--accent)] pl-10 pr-3.5 py-2.5 text-base sm:text-sm text-[var(--text)] placeholder:text-[var(--text-faint)] transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="focus-ring min-h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-strong)] disabled:opacity-60 text-[var(--on-accent)] font-semibold px-5 py-2.5 text-sm transition-colors whitespace-nowrap"
                  >
                    {loading ? "Loading…" : "Find games"}
                  </button>
                </div>
              </form>

              {games.length > 0 && (
                <div className="max-h-64 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] divide-y divide-[var(--border)]">
                  {games.map((g) => {
                    const opponent = g.playerColor === "w" ? g.black : g.white;
                    const oppElo =
                      g.playerColor === "w" ? g.blackElo : g.whiteElo;
                    const outcomeStyle =
                      g.playerOutcome === "win"
                        ? "text-[#6ee7b7] bg-[var(--felt-soft)] border-[var(--felt)]/35"
                        : g.playerOutcome === "loss"
                          ? "text-[#fca5a5] bg-[#dc2626]/15 border-[#f87171]/30"
                          : "text-[var(--text-muted)] bg-[var(--surface-raised)] border-[var(--border)]";

                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => handlePickGame(g)}
                        className="focus-ring w-full min-h-12 text-left px-3.5 py-2.5 hover:bg-[var(--surface)] transition-colors flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm">
                            <span
                              className={`w-2.5 h-2.5 rounded-full border border-[var(--border-strong)] shrink-0 ${
                                g.playerColor === "w"
                                  ? "bg-[#ede6d6]"
                                  : "bg-[#2e2a23]"
                              }`}
                              aria-hidden="true"
                            />
                            <span className="sr-only">
                              Played as {g.playerColor === "w" ? "White" : "Black"}
                            </span>
                            <span className="font-medium text-[var(--text)] truncate">
                              vs {opponent}
                            </span>
                            {oppElo && (
                              <span className="text-xs font-mono-num text-[var(--text-faint)] shrink-0">
                                ({oppElo})
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[var(--text-faint)] truncate mt-0.5 pl-4">
                            {g.opening || "Unknown opening"}
                            {g.timeClass ? ` · ${g.timeClass}` : ""} · {g.date}
                          </div>
                        </div>

                        <span
                          className={`text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full border shrink-0 whitespace-nowrap ${outcomeStyle}`}
                        >
                          {g.playerOutcome}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {games.length === 0 && !loading && (
                <button
                  type="button"
                  onClick={() => onLoadPgn(SAMPLE_GAME_PGN, "sample")}
                  className="focus-ring rounded-md text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors inline-flex items-center gap-1 py-1"
                >
                  <span>Or try a sample Queen&apos;s Gambit game</span>
                  <ArrowRightIcon size={13} />
                </button>
              )}
            </div>
          )}
        </section>

        {/* Three-step coaching loop */}
        <section
          aria-label="How Second Look works"
          className="w-full max-w-2xl mt-10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left"
        >
          {[
            {
              step: "01",
              title: "Review first",
              body: "Stockfish marks key swings and highlights the move you missed.",
            },
            {
              step: "02",
              title: "Tag the cause",
              body: "One tap: attack tunnel vision, missed threat, rushed, or blind spot.",
            },
            {
              step: "03",
              title: "Blunder Buster",
              body: "Drill your own blunder positions with spaced repetition.",
            },
          ].map((card) => (
            <div
              key={card.step}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 p-4"
            >
              <div className="font-mono-num text-[11px] font-medium text-[var(--accent)] mb-1">
                {card.step}
              </div>
              <h2 className="text-sm font-semibold text-[var(--text)]">
                {card.title}
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                {card.body}
              </p>
            </div>
          ))}
        </section>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 text-xs text-[var(--text-faint)] flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/60">
        <span>Analysis runs locally in your browser with Stockfish 19 WASM.</span>
        <a
          href="/stockfish-license.txt"
          target="_blank"
          rel="noreferrer"
          className="focus-ring rounded inline-flex items-center gap-1 hover:text-[var(--text)] underline underline-offset-2 transition-colors"
        >
          <span>Stockfish GPLv3 license</span>
          <ExternalLinkIcon size={12} />
        </a>
      </footer>
    </div>
  );
}
