// Jeu de Memory : associer chaque calcul à son résultat.

import { h } from '../ui/dom.js';
import { getState, save } from '../core/store.js';
import { go, back } from '../core/router.js';
import { getOp, factsFor } from '../operations/index.js';
import { header, mascot } from '../ui/components.js';
import { shuffle } from '../core/util.js';
import { sound } from '../ui/sound.js';
import { confetti } from '../ui/confetti.js';

const PAIRS = 6;

export default function memory({ opId, skillIds }) {
  const op = getOp(opId);
  const st = getState();
  const el = h('div', { class: `screen memory theme-${opId}` }, header('Memory'));

  // Des résultats tous différents, sinon le jeu serait ambigu.
  const chosen = [];
  for (const f of shuffle(factsFor(op, skillIds))) {
    if (!chosen.some((c) => c.c === f.c)) chosen.push(f);
    if (chosen.length === PAIRS) break;
  }
  if (chosen.length < 3) {
    el.append(mascot('Choisis plus de familles de calculs pour jouer au Memory !', { mood: 'think' }));
    return el;
  }

  const cards = shuffle(
    chosen.flatMap((f) => [
      { key: f.id, text: `${f.a} ${op.symbol} ${f.b}`, kind: 'expr' },
      { key: f.id, text: String(f.c), kind: 'res' },
    ])
  );
  let first = null;
  let busy = false;
  let moves = 0;
  let found = 0;
  let pending = null;
  const movesEl = h('div', { class: 'score-pill' }, '👣 0 coup');

  const board = h(
    'div',
    { class: 'memory-board' },
    cards.map((c) => {
      const btn = h(
        'button',
        { class: `mem-card ${c.kind}`, 'aria-label': 'Carte cachée', onclick: () => flip(c, btn) },
        h('span', { class: 'mem-back' }, '🦉'),
        h('span', { class: 'mem-front' }, c.text)
      );
      return btn;
    })
  );

  function flip(c, btn) {
    if (busy || btn.classList.contains('flipped')) return;
    sound.flip();
    btn.classList.add('flipped');
    btn.setAttribute('aria-label', c.text);
    if (!first) {
      first = { c, btn };
      return;
    }
    moves++;
    movesEl.textContent = `👣 ${moves} coup${moves > 1 ? 's' : ''}`;
    if (first.c.key === c.key) {
      sound.ok();
      first.btn.classList.add('matched');
      btn.classList.add('matched');
      first = null;
      found++;
      if (found === chosen.length) pending = setTimeout(win, 500);
    } else {
      busy = true;
      const prev = first;
      first = null;
      pending = setTimeout(() => {
        prev.btn.classList.remove('flipped');
        btn.classList.remove('flipped');
        prev.btn.setAttribute('aria-label', 'Carte cachée');
        btn.setAttribute('aria-label', 'Carte cachée');
        busy = false;
      }, 1000);
    }
  }

  function win() {
    const key = `memory:${opId}:${chosen.length}`;
    const prev = st.records[key];
    const isRecord = prev === undefined || moves < prev;
    if (isRecord) st.records[key] = moves;
    const bonus = moves <= chosen.length + 3 ? 5 : 3;
    st.stars += bonus;
    save();
    sound.win();
    confetti();
    el.append(
      h(
        'div',
        { class: 'sheet' },
        h(
          'div',
          { class: 'sheet-inner center' },
          mascot(isRecord && prev !== undefined ? `Nouveau record : ${moves} coups ! 🎉` : `Bravo ! Tu as trouvé toutes les paires en ${moves} coups !`, { mood: 'wow' }),
          h('div', { class: 'earned' }, `+${bonus} ⭐`),
          h(
            'div',
            { class: 'row' },
            h('button', { class: 'btn ghost', onclick: () => back() }, '← Menu'),
            h('button', { class: 'btn', onclick: () => go('memory', { opId, skillIds }, { replace: true }) }, '🔁 Rejouer')
          )
        )
      )
    );
  }

  el.append(h('div', { class: 'memory-top' }, h('div', {}, 'Trouve le calcul et son résultat !'), movesEl), board);
  return { el, destroy: () => clearTimeout(pending) };
}
