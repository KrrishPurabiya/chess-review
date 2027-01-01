# Chess Review App - Features

A game review website for chess players, built for the Amplify Your Ideas hackathon (AWS Amplify, due January 15, 2027) and meant to go on GitHub and the resume.

## Core idea

A game review site with a coach feel, where friends can review games together. The review comes first. Stats and the weekly focus build up over time behind it.

## Getting games in

- Paste a PGN
- Search by chess.com or Lichess username
- Connect an account

## Review

- Stockfish finds the key moments in a game
- An AI model explains each moment in plain English, like a coach talking
- Social review: friends open the same game, comment on moves and talk it through

## Coach

- Phase-by-phase advice: opening, middlegame, tactics, endgame
- Split by color, so white and black results are judged separately (for example, strong as white with the Queen’s Gambit, weaker as black with the Scandinavian)
- Opening advice across many games, such as where a line usually goes wrong and a sturdier option to try
- Remembers repeated mistakes over time, like missing forks
- One weekly focus, a single thing to work on instead of ten tips

## Stats

- Behind the review, not the first thing users see
- Fun achievements, such as delivering checkmate with the king
- Ideas: how you win, fastest win, longest game, favorite opening, most-captured piece
- Friend head-to-head comparisons

## Ideas still being explored

- Guess the move: pause at a key moment, you and a friend both guess, then see who was closer to the best move
- Mistake replay: turn your worst blunders into puzzles

## First visit flow

1. The landing page has one big box: paste a game or enter a username. No sign-up wall.
2. The review loads right away, with the board on one side and the coach talking on the other, key moments highlighted.
3. After the review, the app offers to save it and show stats, which asks for sign-in. That is when accounts, stats and friends come in.

## Improvement path

- The user enters a rating and a goal, such as reaching 1000.
- The coach finds the biggest leak in their games, such as hanging pieces.
- The app builds short puzzles from the user’s own mistakes of that kind.
- A progress line shows the leak closing, such as blunders per game dropping from 40% to 20% over a month.
- When one leak is fixed, the coach moves on to the next, such as forks or openings.

## Rivalries

- Friends who play each other often get a running story between them: who is winning, which openings each one beats the other with, and the longest streak.
- Light trash talk, such as “Krrish has lost to the Queen’s Gambit four times in a row”, shown here and there across the app.
- It builds on the friends and stats features, so it is a small add.

## Review screen

- Accuracy score and move ratings such as brilliant, best and excellent.
- On each move, the coach explains why it was played, whether it matches what the user was thinking, and what would have been better.
- Optionally, the app asks “what was your plan here?” and compares the answer with the engine’s idea.

## Blunder causes (tunnel vision)

- When the user blunders, the coach explains why, not only that it happened.
- Each blunder gets a cause tag, such as tunnel vision on checkmate while ignoring defense, missing the opponent’s threat, or playing too fast.
- After a blunder, the app shows a few one-tap buttons: going for the attack, missed their threat, rushed, just didn’t see it. The user can skip it.
- The app also guesses the cause from the position and the clock. The taps make the guess better over time.
- Across many games the coach spots the user’s pattern, such as dropping pieces while chasing checkmate, and feeds it into the weekly focus.

## Blunder Buster

- A mode on the main page. The name is a working title.
- It takes the user’s most frequent blunders and all their blunders, and sets up puzzles based on them.
- It tracks how many puzzles are solved.
- A stats screen shows whether blunders in real games are dropping, as a percentage, such as hanging pieces falling from 40% of games to 25%.
- It closes the loop: review finds the blunder, the tap explains why, Blunder Buster trains it, and the stat shows whether it worked.

## Blunder Buster puzzles

- Each puzzle is the exact position from the user’s own game, right before the blunder. The user has to find the better move.
- Stockfish already knows the best move, so there is no puzzle database and no AI call per puzzle. This keeps costs near zero.
- After a miss, the app shows what the user could have done better.
- The puzzle then disappears for a few days and comes back (spaced repetition).
- A puzzle that is solved correctly comes back after a longer gap, such as a week, and eventually stops coming once it is learned.
- Puzzles mastered count toward the improvement stat.

## Blunder Buster extras

- Daily streak: solving a few puzzles a day grows a streak, like Duolingo, to bring people back.
- Blunder of the week: the app picks the user’s most painful blunder and shows it big, with its cause tag.
- Friend challenges: send a friend your worst blunder as a puzzle, so they try to find what you missed.

## Fun extras

- Game story: after a review, the coach tells the game like a short sports broadcast, such as “Move twelve, and here’s where it all fell apart”. It can be shared with a friend.
- Rating forecast: based on the user’s blunder habits, the app says what fixing the top two habits could be worth in rating points.
- Rating roast and praise: a blunder gets a line like “that’s a blunder a 400-rated player would make”, and a strong move gets “a move a 2000-rated player would find”.
- The roast and praise numbers should come from real data, such as how often players at each rating make the same mistake, built from the open Lichess games database.

## Opening trainer

- The app looks at the openings the user actually plays and suggests one solid setup, for example as black, where the user struggles.
- It drills the first ten moves or so, using the same spaced repetition as Blunder Buster.
- The result is a small repertoire built around the user’s own games, not random opening theory.

## Arsenal

- A page that ranks the user’s openings, tactics and fundamentals by how well they work in real games, from most to least lethal. It is not a list of one-time achievements.
- Each item is scored from the user’s games, using win rate, how often the position is good by move ten, and how often the user blunders inside it.
- Example: the Queen’s Gambit as white sits at the top, and the Scandinavian as black sinks to the bottom, with a note on why.
- The ranking changes as the user plays, which gives a reason to come back.
- The name Arsenal is a working title.
