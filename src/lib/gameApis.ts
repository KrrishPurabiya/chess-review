import type { ColorSide, FetchedGame } from "../types/chess";

function formatUnixDate(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function outcomeForPlayer(
  result: string,
  playerColor: ColorSide,
): "win" | "loss" | "draw" {
  if (result === "1-0") return playerColor === "w" ? "win" : "loss";
  if (result === "0-1") return playerColor === "b" ? "win" : "loss";
  return "draw";
}

function parseOpeningFromEcoUrl(ecoUrl?: string): string | undefined {
  if (!ecoUrl) return undefined;
  const slug = ecoUrl.split("/openings/")[1];
  if (!slug) return undefined;
  return slug
    .replace(/-\d+\..*$/, "")
    .replace(/-/g, " ")
    .trim();
}

interface ChessComGame {
  url?: string;
  pgn?: string;
  end_time: number;
  time_class?: string;
  eco?: string;
  white: { username: string; rating?: number; result?: string };
  black: { username: string; rating?: number; result?: string };
}

/** Fetches the latest up to 15 games from Chess.com's public API (no auth). */
export async function fetchChessComGames(username: string): Promise<FetchedGame[]> {
  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser) throw new Error("Enter a Chess.com username.");

  const archivesRes = await fetch(
    `https://api.chess.com/pub/player/${encodeURIComponent(cleanUser)}/games/archives`,
  );
  if (archivesRes.status === 404) {
    throw new Error(`No Chess.com player found for "${username.trim()}".`);
  }
  if (!archivesRes.ok) {
    throw new Error("Could not reach Chess.com right now. Try again shortly.");
  }

  const archivesData = (await archivesRes.json()) as { archives?: string[] };
  const archives = archivesData.archives ?? [];
  if (archives.length === 0) {
    throw new Error(`No public games found for "${username.trim()}".`);
  }

  const latestArchive = archives[archives.length - 1];
  const gamesRes = await fetch(latestArchive);
  if (!gamesRes.ok) {
    throw new Error("Could not load recent games from Chess.com.");
  }

  const gamesData = (await gamesRes.json()) as { games?: ChessComGame[] };
  const rawGames = (gamesData.games ?? []).filter((g) => Boolean(g.pgn));

  return rawGames
    .slice()
    .reverse()
    .slice(0, 15)
    .map((g, idx) => {
      const isWhite = g.white.username.toLowerCase() === cleanUser;
      const playerColor: ColorSide = isWhite ? "w" : "b";
      const resultMatch = g.pgn?.match(/\[Result\s+"([^"]+)"\]/);
      const result = resultMatch ? resultMatch[1] : "*";

      return {
        id: `cc-${g.end_time}-${idx}`,
        source: "chess.com",
        white: g.white.username,
        black: g.black.username,
        whiteElo: g.white.rating ? String(g.white.rating) : undefined,
        blackElo: g.black.rating ? String(g.black.rating) : undefined,
        result,
        opening: parseOpeningFromEcoUrl(g.eco),
        timeClass: g.time_class,
        date: formatUnixDate(g.end_time),
        pgn: g.pgn ?? "",
        url: g.url,
        playerColor,
        playerOutcome: outcomeForPlayer(result, playerColor),
      };
    });
}

interface LichessGame {
  id: string;
  speed?: string;
  createdAt?: number;
  winner?: "white" | "black";
  pgn?: string;
  opening?: { name?: string };
  players?: {
    white?: { user?: { name?: string }; rating?: number };
    black?: { user?: { name?: string }; rating?: number };
  };
}

/** Fetches the latest up to 15 games from Lichess's public API (no auth). */
export async function fetchLichessGames(username: string): Promise<FetchedGame[]> {
  const cleanUser = username.trim();
  if (!cleanUser) throw new Error("Enter a Lichess username.");

  const res = await fetch(
    `https://lichess.org/api/games/user/${encodeURIComponent(
      cleanUser,
    )}?max=15&pgnInJson=true&clocks=true&opening=true`,
    { headers: { Accept: "application/x-ndjson" } },
  );

  if (res.status === 404) {
    throw new Error(`No Lichess player found for "${cleanUser}".`);
  }
  if (!res.ok) {
    throw new Error("Could not reach Lichess right now. Try again shortly.");
  }

  const text = await res.text();
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    throw new Error(`No public games found for "${cleanUser}".`);
  }

  const targetLower = cleanUser.toLowerCase();
  const games: FetchedGame[] = [];

  for (const line of lines) {
    const g = JSON.parse(line) as LichessGame;
    if (!g.pgn) continue;

    const white = g.players?.white?.user?.name ?? "Anonymous";
    const black = g.players?.black?.user?.name ?? "Anonymous";
    const isWhite = white.toLowerCase() === targetLower;
    const playerColor: ColorSide = isWhite ? "w" : "b";
    const result =
      g.winner === "white" ? "1-0" : g.winner === "black" ? "0-1" : "1/2-1/2";

    games.push({
      id: `li-${g.id}`,
      source: "lichess",
      white,
      black,
      whiteElo: g.players?.white?.rating
        ? String(g.players.white.rating)
        : undefined,
      blackElo: g.players?.black?.rating
        ? String(g.players.black.rating)
        : undefined,
      result,
      opening: g.opening?.name,
      timeClass: g.speed,
      date: g.createdAt
        ? formatUnixDate(Math.floor(g.createdAt / 1000))
        : "Recent",
      pgn: g.pgn,
      url: `https://lichess.org/${g.id}`,
      playerColor,
      playerOutcome: outcomeForPlayer(result, playerColor),
    });
  }

  return games;
}
