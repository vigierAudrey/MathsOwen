// Composants partagés entre les écrans.

import { h } from './dom.js';
import { back } from '../core/router.js';
import { getState } from '../core/store.js';
import { levelOf } from '../core/rewards.js';
import { randInt } from '../core/util.js';

export const starPill = () => h('div', { class: 'stars-pill' }, '⭐ ', String(getState().stars));

export function header(title, { onBack = back, right } = {}) {
  return h(
    'header',
    { class: 'header' },
    h('button', { class: 'icon-btn', onclick: onBack, 'aria-label': 'Retour' }, '←'),
    h('h1', {}, title),
    right === undefined ? starPill() : right
  );
}

/** Pilou le hibou, la mascotte. mood : 'happy' | 'wow' | 'oops' | 'think' */
export function mascot(text, { mood = 'happy', size = '' } = {}) {
  return h(
    'div',
    { class: `mascot-row ${size}` },
    h('div', { class: `mascot mood-${mood}`, 'aria-hidden': 'true' }, '🦉'),
    text ? h('div', { class: 'bubble' }, text) : null
  );
}

/** Expression "a ∘ b = c" avec la case cachée. */
export function exprEl(q, { typed = '', reveal = false } = {}) {
  const part = (key, val) => {
    if (key === q.hide) {
      const txt = reveal ? String(q.answer) : typed || '?';
      return h('span', { class: 'slot' + (typed ? ' filled' : '') + (reveal ? ' reveal' : '') }, txt);
    }
    return h('span', { class: 'num' }, String(val));
  };
  const cVal = q.hide === null ? q.shown : q.c;
  return h(
    'div',
    { class: 'expr' },
    part('a', q.a),
    h('span', { class: 'sym' }, q.sym),
    part('b', q.b),
    h('span', { class: 'sym' }, '='),
    part('c', cVal)
  );
}

/** Le calcul juste, avec la réponse mise en valeur. */
export function factLine(q) {
  const hide = q.hide || 'c';
  const part = (k) => h('span', { class: k === hide ? 'hl' : '' }, String(q[k]));
  return h('div', { class: 'fact-line' }, part('a'), ` ${q.sym} `, part('b'), ' = ', part('c'));
}

export function levelBadge() {
  const lvl = levelOf(getState().stars);
  return h(
    'div',
    { class: 'level' },
    h('span', { class: 'level-emoji' }, lvl.emoji),
    h(
      'div',
      { class: 'level-info' },
      h('div', { class: 'level-name' }, `Niveau ${lvl.index} · ${lvl.name}`),
      h('div', { class: 'bar small' }, h('div', { class: 'bar-fill star', style: { width: `${Math.round(lvl.progress * 100)}%` } })),
      lvl.next ? h('div', { class: 'level-next' }, `Encore ${lvl.next.stars - getState().stars} ⭐ pour devenir ${lvl.next.name}`) : null
    )
  );
}

/** Petite question pour que seuls les adultes entrent dans l'espace parents. */
export function parentGate(onSuccess) {
  const a = randInt(12, 19);
  const b = randInt(3, 9);
  const input = h('input', { type: 'number', inputmode: 'numeric', class: 'gate-input', 'aria-label': 'Réponse' });
  const err = h('div', { class: 'gate-err' });
  const close = () => overlay.remove();
  const overlay = h(
    'div',
    { class: 'modal-bg', onclick: (e) => e.target === overlay && close() },
    h(
      'form',
      {
        class: 'modal',
        onsubmit: (e) => {
          e.preventDefault();
          if (Number(input.value) === a * b) {
            close();
            onSuccess();
          } else {
            err.textContent = 'Ce n’est pas ça…';
            input.value = '';
          }
        },
      },
      h('h2', {}, '👤 Espace parents'),
      h('p', {}, 'Pour entrer, calcule :'),
      h('div', { class: 'gate-q' }, `${a} × ${b} = ?`),
      input,
      err,
      h(
        'div',
        { class: 'row' },
        h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'Annuler'),
        h('button', { type: 'submit', class: 'btn' }, 'Entrer')
      )
    )
  );
  document.body.append(overlay);
  setTimeout(() => input.focus(), 50);
}
