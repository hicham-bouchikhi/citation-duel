export interface Quote {
  text: string;
  author: string;
}

export interface Round {
  options: [Quote, Quote];
  targetAuthor: string;
  correctIndex: 0 | 1;
}

export type Rng = () => number;

export interface Answer {
  choice: 0 | 1;
  correct: boolean;
}

export interface GameState {
  rounds: Round[];
  index: number;
  score: number;
  streak: number;
  bestStreak: number;
  answered: Answer | null;
  finished: boolean;
}

function shuffle<T>(items: T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Pairs quotes so that no round ever holds two quotes by the same author. */
function pairQuotes(quotes: Quote[], rng: Rng): Quote[][] {
  const buckets = new Map<string, Quote[]>();
  for (const quote of shuffle(quotes, rng)) {
    const bucket = buckets.get(quote.author);
    if (bucket) bucket.push(quote);
    else buckets.set(quote.author, [quote]);
  }

  const pairs: Quote[][] = [];
  for (;;) {
    const nonEmpty = [...buckets.entries()]
      .filter(([, list]) => list.length > 0)
      .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
    if (nonEmpty.length < 2) break;

    const first = nonEmpty[0][1].pop() as Quote;
    const second = nonEmpty[1][1].pop() as Quote;
    pairs.push([first, second]);
  }

  return pairs;
}

export function buildRounds(quotes: Quote[], rng: Rng = Math.random): Round[] {
  return pairQuotes(quotes, rng).map(([first, second]) => {
    const targetAuthor = rng() < 0.5 ? first.author : second.author;
    const options = shuffle([first, second], rng) as [Quote, Quote];
    return {
      options,
      targetAuthor,
      correctIndex: options[0].author === targetAuthor ? 0 : 1,
    };
  });
}

export function startGame(rounds: Round[]): GameState {
  return { rounds, index: 0, score: 0, streak: 0, bestStreak: 0, answered: null, finished: false };
}

export function currentRound(game: GameState): Round | null {
  if (game.finished) return null;
  return game.rounds[game.index] ?? null;
}

export function answer(game: GameState, choice: 0 | 1): GameState {
  const round = currentRound(game);
  if (!round || game.answered) return game;

  const correct = choice === round.correctIndex;
  const streak = correct ? game.streak + 1 : 0;

  return {
    ...game,
    score: game.score + (correct ? 1 : 0),
    streak,
    bestStreak: Math.max(game.bestStreak, streak),
    answered: { choice, correct },
  };
}

export function next(game: GameState): GameState {
  if (!game.answered) return game;
  if (game.index + 1 >= game.rounds.length) return { ...game, finished: true, answered: null };
  return { ...game, index: game.index + 1, answered: null };
}
