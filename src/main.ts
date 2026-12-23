import './style.css';
import { buildRounds } from './game';
import { QUOTES } from './quotes';
import { mountGame } from './ui';

const root = document.getElementById('app');
if (root) {
  mountGame(root, { rounds: buildRounds(QUOTES) });
}
