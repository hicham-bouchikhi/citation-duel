import { describe, it, expect } from 'vitest';
import { buildRounds, startGame, answer, next, currentRound } from '../src/game';
import type { Quote, Rng } from '../src/game';

const q = (text: string, author: string): Quote => ({ text, author });

const FIXTURE: Quote[] = [
  q('alpha', 'Author A'),
  q('beta', 'Author B'),
  q('gamma', 'Author C'),
  q('delta', 'Author D'),
];

function seededRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const fixtureRounds = () => buildRounds(FIXTURE, seededRng(1));

describe('buildRounds', () => {
  it('turns every pair of quotes into one round with two options by different authors', () => {
    const rounds = buildRounds(FIXTURE, () => 0.5);

    expect(rounds).toHaveLength(2);
    for (const round of rounds) {
      expect(round.options).toHaveLength(2);
      expect(round.options[0].author).not.toBe(round.options[1].author);
    }
  });

  it('spreads the correct answer across both positions', () => {
    const many: Quote[] = Array.from({ length: 20 }, (_, i) => q(`text ${i}`, `Author ${i}`));

    const rounds = buildRounds(many, seededRng(42));

    expect(new Set(rounds.map((r) => r.correctIndex))).toEqual(new Set([0, 1]));
  });

  it('never pairs two quotes by the same author, even when the deck has duplicates', () => {
    const quotes = [q('a', 'Author A'), q('b', 'Author A'), q('c', 'Author B'), q('d', 'Author C')];

    const rounds = buildRounds(quotes, seededRng(1));

    expect(rounds).toHaveLength(2);
    for (const round of rounds) {
      expect(round.options[0].author).not.toBe(round.options[1].author);
    }
  });

  it('always points targetAuthor and correctIndex at the same single option', () => {
    const many: Quote[] = Array.from({ length: 20 }, (_, i) => q(`text ${i}`, `Author ${i}`));

    for (const round of buildRounds(many, seededRng(3))) {
      expect(round.options[round.correctIndex].author).toBe(round.targetAuthor);
      expect(round.options.filter((o) => o.author === round.targetAuthor)).toHaveLength(1);
    }
  });
});

describe('game flow', () => {
  it('starts on the first round with a clean scoreboard', () => {
    const rounds = fixtureRounds();
    const game = startGame(rounds);

    expect(game.index).toBe(0);
    expect(game.score).toBe(0);
    expect(game.streak).toBe(0);
    expect(game.answered).toBeNull();
    expect(game.finished).toBe(false);
    expect(currentRound(game)).toBe(rounds[0]);
  });

  it('scores a correct answer and reveals the result', () => {
    const rounds = fixtureRounds();
    const game = startGame(rounds);
    const correctIndex = rounds[0].correctIndex;

    const after = answer(game, correctIndex);

    expect(after.score).toBe(1);
    expect(after.streak).toBe(1);
    expect(after.answered).toEqual({ choice: correctIndex, correct: true });
  });

  it('keeps the score on a wrong answer and resets the streak', () => {
    const rounds = fixtureRounds();
    const first = rounds[0];
    const wrong = (1 - first.correctIndex) as 0 | 1;

    const after = answer(startGame(rounds), wrong);

    expect(after.score).toBe(0);
    expect(after.streak).toBe(0);
    expect(after.answered).toEqual({ choice: wrong, correct: false });
  });

  it('refuses a second answer on the same round', () => {
    const rounds = fixtureRounds();
    const game = answer(startGame(rounds), rounds[0].correctIndex);
    const twice = answer(game, (1 - rounds[0].correctIndex) as 0 | 1);

    expect(twice).toEqual(game);
    expect(twice.score).toBe(1);
  });

  it('moves to the next round and finishes after the last one', () => {
    const rounds = fixtureRounds();
    let game = answer(startGame(rounds), rounds[0].correctIndex);
    game = next(game);

    expect(game.index).toBe(1);
    expect(game.answered).toBeNull();
    expect(game.finished).toBe(false);
    expect(currentRound(game)).toBe(rounds[1]);

    game = answer(game, rounds[1].correctIndex);
    game = next(game);

    expect(game.finished).toBe(true);
    expect(game.score).toBe(2);
    expect(currentRound(game)).toBeNull();
  });

  it('tracks the best streak across the game', () => {
    const rounds = fixtureRounds();
    let game = startGame(rounds);

    game = answer(game, rounds[0].correctIndex);
    expect(game.bestStreak).toBe(1);

    game = answer(next(game), rounds[1].correctIndex);
    expect(game.bestStreak).toBe(2);

    game = next(game);
    expect(game.finished).toBe(true);
  });
});
