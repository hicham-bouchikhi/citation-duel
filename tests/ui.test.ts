import { describe, it, expect, beforeEach } from 'vitest';
import { buildRounds } from '../src/game';
import type { Round, Quote, Rng } from '../src/game';
import { mountGame } from '../src/ui';

function seededRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const QUOTES: Quote[] = [
  { text: 'I think, therefore I am.', author: 'René Descartes' },
  { text: 'Hell is other people.', author: 'Jean-Paul Sartre' },
  { text: 'We must cultivate our garden.', author: 'Voltaire' },
  { text: 'Man is a wolf to man.', author: 'Thomas Hobbes' },
];

const rounds = (): Round[] => buildRounds(QUOTES, seededRng(1));

const fixtureRound = (correctIndex: 0 | 1): Round => ({
  options: [
    { text: 'Option zero text', author: 'Author Zero' },
    { text: 'Option one text', author: 'Author One' },
  ],
  targetAuthor: correctIndex === 0 ? 'Author Zero' : 'Author One',
  correctIndex,
});

let root: HTMLElement;

beforeEach(() => {
  document.body.innerHTML = '';
  root = document.createElement('div');
  document.body.appendChild(root);
});

const tid = (id: string) => root.querySelector(`[data-testid="${id}"]`) as HTMLElement;
const cards = () => Array.from(root.querySelectorAll<HTMLButtonElement>('[data-testid^="quote-"]'));

describe('round screen', () => {
  it('asks which quote belongs to the target author and shows both quotes', () => {
    const r = fixtureRound(0);
    mountGame(root, { rounds: [r] });

    expect(tid('prompt').textContent).toContain('Author Zero');
    expect(cards()).toHaveLength(2);
    expect(cards()[0].textContent).toContain('Option zero text');
    expect(cards()[1].textContent).toContain('Option one text');
  });

  it('does not leak the authors before the player answers', () => {
    const r = fixtureRound(0);
    mountGame(root, { rounds: [r] });

    expect(tid('prompt').textContent).not.toContain('Author One');
    for (const card of cards()) {
      expect(card.textContent).not.toContain('Author Zero');
      expect(card.textContent).not.toContain('Author One');
    }
  });

  it('shows progress and a zeroed score at the start', () => {
    mountGame(root, { rounds: rounds() });

    expect(tid('progress').textContent).toContain('1');
    expect(tid('progress').textContent).toContain('2');
    expect(tid('score').textContent).toContain('0');
  });
});

describe('answering', () => {
  it('scores a correct pick, locks the cards and reveals both authors', () => {
    mountGame(root, { rounds: [fixtureRound(1)] });

    cards()[1].click();

    expect(tid('feedback').textContent).toContain('Correct');
    expect(tid('score').textContent).toContain('1');
    expect(cards()[0].disabled).toBe(true);
    expect(cards()[1].disabled).toBe(true);
    expect(cards()[0].textContent).toContain('Author Zero');
    expect(cards()[1].textContent).toContain('Author One');
    expect(tid('next')).toBeTruthy();
  });

  it('marks a wrong pick and still reveals which quote was the right one', () => {
    mountGame(root, { rounds: [fixtureRound(1)] });

    cards()[0].click();

    expect(tid('feedback').textContent).toContain('Wrong');
    expect(tid('score').textContent).toContain('0');
    expect(cards()[1].className).toContain('is-correct');
    expect(cards()[0].className).toContain('is-wrong');
    expect(cards()[0].textContent).toContain('Author Zero');
  });
});

describe('progression', () => {
  const twoRounds = () => [fixtureRound(0), fixtureRound(1)];

  it('shows the next round after clicking Next, with the cards unlocked again', () => {
    mountGame(root, { rounds: twoRounds() });
    cards()[0].click();

    tid('next').click();

    expect(tid('progress').textContent).toContain('2');
    expect(tid('prompt').textContent).toContain('Author One');
    expect(tid('feedback')).toBeNull();
    expect(cards()[0].disabled).toBe(false);
    expect(cards()[1].disabled).toBe(false);
  });

  it('shows the final score on a results screen after the last round', () => {
    mountGame(root, { rounds: twoRounds() });
    cards()[0].click();
    tid('next').click();
    cards()[0].click(); // wrong on round 2
    tid('next').click();

    const results = tid('results');
    expect(results).toBeTruthy();
    expect(results.textContent).toContain('1 / 2');
    expect(root.querySelector('[data-testid^="quote-"]')).toBeNull();
  });

  it('replays from round 1 with a clean score', () => {
    mountGame(root, { rounds: twoRounds() });
    cards()[0].click();
    tid('next').click();
    cards()[0].click();
    tid('next').click();

    tid('replay').click();

    expect(tid('progress').textContent).toContain('1');
    expect(tid('score').textContent).toContain('0');
    expect(tid('prompt').textContent).toContain('Author Zero');
    expect(tid('results')).toBeNull();
  });

  it('offers a finish label instead of "Next round" on the last question', () => {
    mountGame(root, { rounds: [fixtureRound(0)] });
    cards()[0].click();

    expect(tid('next').textContent).not.toContain('Next round');
  });
});
