# Context handoff: chess review app

Paste or attach this in a new chat, along with chess-app-features.md (the full feature list).

## About me
- Krrish, second-year B.Tech CSE at MIT-WPU, Pune. Exams are done; college starts January 5, and I expect to travel to Pune on January 4.
- I know Python and C, have not seriously studied Java, and don't know C++ yet beyond the early lectures (Apna College playlist, at least up to do-while in lecture 3, maybe lecture 5: to confirm).
- I enjoy this work and plan about 6 hours a day: C++ videos, LeetCode, then Python and project work. Timing is flexible.
- I play the Queen's Gambit as White. I lose more as Black (sometimes I play the Scandinavian).

## The project
- A chess game review website: paste a PGN, search a chess.com or Lichess username, or connect an account.
- Stockfish finds key moments; an AI coach explains them in plain English; friends can review games together.
- Main angle: why you blunder (such as tunnel vision on checkmate), with one-tap cause tags and Blunder Buster puzzles.
- Review comes first; stats sit behind it. No sign-up wall before the first review.
- I want it on GitHub and my resume. I'll build it even if I don't submit it to the hackathon.
- Not in the features file: a "clock story" idea (where time goes in a game) was suggested but never decided.

## Hackathon
- AWS Amplify "Amplify Your Ideas", started December 7, 2026; deadline January 15, 2027. Read the rules before building.

## Tech stack
- React + TypeScript + Tailwind, started from a Vite template.
- chess.js and react-chessboard for the board.
- Stockfish in the browser (WebAssembly, web worker). It is GPL-licensed, so keep the licence in mind.
- AWS Amplify: sign-in, database, and a backend function that calls the AI model. Keep the API key off the frontend, with a usage limit.
- Free chess.com and Lichess APIs.

## Build plan (suggested slices; 1 to 4 make version one)
1. Empty app deployed on Amplify from GitHub
2. Paste a PGN and step through the board
3. Stockfish labels mistakes
4. AI explains key moments
5. Sign-in and saved games

## How I plan to learn
- TypeScript crash course (Traversy Media or Programming with Mosh), then a short React tutorial, then build.
- Readiness check: functions, arrays and objects are fine. Passing functions into functions (callbacks, map, filter) I've seen but not coded.
- Let Antigravity or another agent scaffold the boring parts; write the core logic myself and don't commit code I can't explain.

## Next steps
- Crash course, then create the repo and do slice 1.
- Sketch the landing page and review screen. Claude offered a review-screen mockup; I'll ask for it when I'm home. A dark, warm, board-first style was suggested, not yet confirmed.

## How to talk with me
- When I speak Hindi in voice chat, I'm talking to someone else. Ignore it.
