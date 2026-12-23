import { answer, currentRound, next, startGame } from './game';
import type { GameState, Round } from './game';

export interface GameUi {
  getState(): GameState;
}

export interface MountOptions {
  rounds: Round[];
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function mountGame(root: HTMLElement, options: MountOptions): GameUi {
  let state = startGame(options.rounds);

  const render = () => {
    root.innerHTML = view(state);
    bind();
  };

  const bind = () => {
    root.querySelectorAll<HTMLButtonElement>('[data-testid^="quote-"]').forEach((button) => {
      button.addEventListener('click', () => {
        const choice = button.dataset.testid === 'quote-0' ? 0 : 1;
        state = answer(state, choice);
        render();
      });
    });

    root.querySelector('[data-testid="next"]')?.addEventListener('click', () => {
      state = next(state);
      render();
    });

    root.querySelector('[data-testid="replay"]')?.addEventListener('click', () => {
      state = startGame(options.rounds);
      render();
    });
  };

  render();
  return { getState: () => state };
}

function view(state: GameState): string {
  const round = currentRound(state);

  if (!round) {
    const ratio = `${state.score} / ${state.rounds.length}`;
    return `
      <section class="results" data-testid="results">
        <h2>Duel over</h2>
        <p class="final-score" data-testid="final-score">${ratio}</p>
        <p class="results-meta">Best streak: ${state.bestStreak}</p>
        <button type="button" class="next" data-testid="replay">Play again</button>
      </section>
    `;
  }

  const answered = state.answered;
  const isLastRound = state.index + 1 >= state.rounds.length;

  const cards = round.options
    .map((quote, i) => {
      const isCorrect = answered !== null && i === round.correctIndex;
      const isWrong = answered !== null && answered.choice === i && !answered.correct;
      const classes = ['card', isCorrect ? 'is-correct' : '', isWrong ? 'is-wrong' : '']
        .filter(Boolean)
        .join(' ');
      const author = answered ? `<span class="card-author">— ${escapeHtml(quote.author)}</span>` : '';

      return `
        <button type="button" class="${classes}" data-testid="quote-${i}" ${answered ? 'disabled' : ''}>
          <span class="card-label">${i === 0 ? 'A' : 'B'}</span>
          <span class="card-text">${escapeHtml(quote.text)}</span>
          ${author}
        </button>`;
    })
    .join('');

  const feedback = answered
    ? `<p class="feedback ${answered.correct ? 'is-good' : 'is-bad'}" data-testid="feedback">${
        answered.correct
          ? `Correct — that one is by ${escapeHtml(round.targetAuthor)}.`
          : `Wrong — that one is by ${escapeHtml(round.options[answered.choice].author)}. The quote by ${escapeHtml(round.targetAuthor)} was the other one.`
      }</p>
      <button type="button" class="next" data-testid="next">${isLastRound ? 'See results' : 'Next round'}</button>`
    : '';

  return `
    <header class="hud">
      <span data-testid="progress">Round ${state.index + 1} / ${state.rounds.length}</span>
      <span data-testid="score">Score ${state.score}</span>
    </header>
    <p data-testid="prompt">Which of these two quotes is really by <strong>${escapeHtml(round.targetAuthor)}</strong>?</p>
    <div class="options">${cards}</div>
    ${feedback}
  `;
}
