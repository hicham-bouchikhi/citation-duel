# Citation Duel

Two quotes, two choices: pick the one that is really by the author named.

## Play

https://hicham-bouchikhi.github.io/citation-duel/

## How it works

- The deck holds curated quotes with their true author.
- `buildRounds` shuffles the deck and pairs quotes so no round ever holds two quotes by the same author, then picks which of the two authors is the target and shuffles the card order.
- Each round: the prompt names an author, two quote cards are shown (A / B). Picking a card reveals both real authors, locks the cards, and moves on.
- After the last round a results screen shows score, best streak and a replay button.

## Develop

```bash
npm install
npm test          # vitest (game logic + UI with jsdom)
npm run dev       # local dev server
npm run build     # tsc + vite build -> dist/
```

## Layout

- `src/game.ts` — pure game logic: deck building, state machine (`startGame`, `answer`, `next`)
- `src/ui.ts` — DOM rendering (`mountGame`) driven entirely by `GameState`
- `src/quotes.ts` — curated quote deck
- `tests/` — 21 vitest specs written test-first (RED → GREEN)
