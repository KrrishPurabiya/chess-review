import { useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";

const START = new Chess().fen();

export default function App() {
  const [pgn, setPgn] = useState("");
  const [positions, setPositions] = useState([START]);
  const [ply, setPly] = useState(0);
  const [error, setError] = useState("");

  function loadGame() {
    try {
      const game = new Chess();
      game.loadPgn(pgn);
      const moves = game.history({ verbose: true });
      if (moves.length === 0) throw new Error("No moves");
      setPositions([moves[0].before, ...moves.map((m) => m.after)]);
      setPly(0);
      setError("");
    } catch {
      setError("Couldn't read that PGN.");
    }
  }

  return (
    <main className="max-w-md mx-auto p-4 space-y-3">
      <textarea
        className="w-full border rounded p-2 h-32"
        placeholder="Paste PGN here"
        value={pgn}
        onChange={(e) => setPgn(e.target.value)}
      />
      <button className="border rounded px-4 py-2" onClick={loadGame}>Load game</button>
      {error && <p className="text-red-600">{error}</p>}

      <Chessboard options={{ position: positions[ply], allowDragging: false }} />

      <div className="flex gap-2 items-center">
        <button className="border rounded px-4 py-2" onClick={() => setPly(Math.max(0, ply - 1))}>Back</button>
        <button className="border rounded px-4 py-2" onClick={() => setPly(Math.min(positions.length - 1, ply + 1))}>Next</button>
        <span>Move {ply} of {positions.length - 1}</span>
      </div>
    </main>
  );
}