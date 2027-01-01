import { Chess } from "chess.js";
import { normalizeScoreToWhite } from "./analysis";
import type { ColorSide, EvalScore, PositionEval } from "../types/chess";

/**
 * Thin wrapper around the local Stockfish 19 WASM Web Worker in /public.
 * Runs single-threaded so no special COOP/COEP headers are required.
 */
export class StockfishClient {
  private worker: Worker;
  private readyPromise: Promise<void>;
  private activeResolve: ((line: string) => void) | null = null;
  private onInfo: ((line: string) => void) | null = null;
  private disposed = false;

  constructor(workerUrl = "/stockfish-19-lite-single.js") {
    this.worker = new Worker(workerUrl);

    this.readyPromise = new Promise<void>((resolve, reject) => {
      let sawUciOk = false;
      const timeout = window.setTimeout(() => {
        reject(new Error("Stockfish took too long to start."));
      }, 15000);

      const handleMessage = (event: MessageEvent<unknown>) => {
        const line = typeof event.data === "string" ? event.data.trim() : "";
        if (!line) return;

        if (line === "uciok") {
          sawUciOk = true;
          this.worker.postMessage("isready");
          return;
        }
        if (line === "readyok" && sawUciOk) {
          window.clearTimeout(timeout);
          this.worker.removeEventListener("message", handleMessage);
          this.worker.addEventListener("message", this.dispatchMessage);
          resolve();
        }
      };

      this.worker.addEventListener("message", handleMessage);
      this.worker.addEventListener("error", (err) => {
        window.clearTimeout(timeout);
        reject(new Error(err.message || "Failed to load Stockfish worker."));
      });
      this.worker.postMessage("uci");
    });
  }

  private dispatchMessage = (event: MessageEvent<unknown>) => {
    const line = typeof event.data === "string" ? event.data.trim() : "";
    if (!line) return;

    if (line.startsWith("info ") && this.onInfo) {
      this.onInfo(line);
    }

    if (line.startsWith("bestmove ") && this.activeResolve) {
      const resolve = this.activeResolve;
      this.activeResolve = null;
      this.onInfo = null;
      resolve(line);
    }
  };

  /** Evaluates a single FEN to the requested depth and returns White-perspective eval. */
  async evaluate(fen: string, depth = 11): Promise<PositionEval> {
    await this.readyPromise;
    if (this.disposed) {
      throw new Error("Stockfish client has been closed.");
    }

    const sideToMove = (fen.split(" ")[1] === "b" ? "b" : "w") as ColorSide;

    // Handle terminal positions (checkmate/stalemate) instantly without asking Stockfish.
    const chess = new Chess(fen);
    if (chess.isCheckmate()) {
      return {
        fen,
        depth,
        // Side to move is checkmated, so raw score is -mate(0) -> White gets -0 / +0
        score: { cp: null, mate: sideToMove === "w" ? -0 : 0 },
        bestMoveUci: "",
        pvUci: [],
      };
    }
    if (chess.isDraw()) {
      return {
        fen,
        depth,
        score: { cp: 0, mate: null },
        bestMoveUci: "",
        pvUci: [],
      };
    }

    let latestScore: EvalScore = { cp: 0, mate: null };
    let latestPv: string[] = [];
    let latestDepth = 0;

    return new Promise<PositionEval>((resolve) => {
      this.onInfo = (line: string) => {
        // Ignore upperbound/lowerbound info lines if we already have an exact one at >= depth
        const depthMatch = line.match(/\bdepth\s+(\d+)/);
        const infoDepth = depthMatch ? Number(depthMatch[1]) : 0;

        const mateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/);
        const cpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/);

        if (mateMatch) {
          latestScore = { cp: null, mate: Number(mateMatch[1]) };
          latestDepth = Math.max(latestDepth, infoDepth);
        } else if (cpMatch) {
          latestScore = { cp: Number(cpMatch[1]), mate: null };
          latestDepth = Math.max(latestDepth, infoDepth);
        }

        const pvMatch = line.match(/\bpv\s+(.+)$/);
        if (pvMatch) {
          latestPv = pvMatch[1].trim().split(/\s+/);
        }
      };

      this.activeResolve = (bestMoveLine: string) => {
        const parts = bestMoveLine.split(/\s+/);
        const bestMoveUci = parts[1] && parts[1] !== "(none)" ? parts[1] : "";
        resolve({
          fen,
          depth: latestDepth || depth,
          score: normalizeScoreToWhite(latestScore, sideToMove),
          bestMoveUci,
          pvUci: latestPv.length > 0 ? latestPv : bestMoveUci ? [bestMoveUci] : [],
        });
      };

      this.worker.postMessage(`position fen ${fen}`);
      this.worker.postMessage(`go depth ${depth}`);
    });
  }

  /** Stops any in-flight search. */
  stop() {
    if (!this.disposed) {
      this.worker.postMessage("stop");
    }
  }

  /** Terminates the Web Worker cleanly. */
  dispose() {
    this.disposed = true;
    this.activeResolve = null;
    this.onInfo = null;
    this.worker.terminate();
  }
}
