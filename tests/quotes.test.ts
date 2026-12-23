import { describe, it, expect } from 'vitest';
import { QUOTES } from '../src/quotes';
import { buildRounds } from '../src/game';
import type { Rng } from '../src/game';

function seededRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('QUOTES dataset', () => {
  it('ships enough complete, unique quotes for a real game', () => {
    expect(QUOTES.length).toBeGreaterThanOrEqual(16);
    for (const quote of QUOTES) {
      expect(quote.text.trim().length).toBeGreaterThan(0);
      expect(quote.author.trim().length).toBeGreaterThan(0);
    }
    expect(new Set(QUOTES.map((q) => q.text)).size).toBe(QUOTES.length);
  });

  it('builds a full deck of valid rounds', () => {
    const rounds = buildRounds(QUOTES, seededRng(9));

    expect(rounds.length).toBeGreaterThanOrEqual(8);
    for (const round of rounds) {
      expect(round.options[0].author).not.toBe(round.options[1].author);
      expect(round.options[round.correctIndex].author).toBe(round.targetAuthor);
    }
    expect(new Set(rounds.map((r) => r.correctIndex))).toEqual(new Set([0, 1]));
  });
});
