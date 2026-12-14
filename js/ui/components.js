// Composants partagés entre les écrans.

import { h, svgBlock } from './dom.js';
import { back } from '../core/router.js';
import { speak, speechAvailable, stopSpeaking } from './speech.js';
import { getState } from '../core/store.js';
import { levelOf } from '../core/rewards.js';
import { randInt, pick } from '../core/util.js';
import { linked, parentLogin } from '../core/sync.js';

export const OOPS = ['Presque !', 'Pas grave, on apprend !', 'Oups ! Regarde bien :', 'On le retient ensemble :'];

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
  // Appareil relié au serveur : le parent se connecte avec son compte (core/sync.js).
  if (linked()) return parentLogin(onSuccess);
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

/**
 * Contenu de la correction : le bon calcul, le visuel et l'astuce.
 * q : question issue de buildQuestion (ou { fact, a, b, c, sym, hide }).
 */
export function correctionContent(op, q, onOk) {
  const real = { ...q, hide: q.hide ?? 'c' };
  const ok = h('button', { class: 'btn ok-btn', onclick: onOk }, 'J’ai compris ✓');
  const inner = h(
    'div',
    { class: 'sheet-inner' },
    mascot(pick(OOPS), { mood: 'think' }),
    h('div', { class: 'fact-big' }, factLine(real)),
    svgBlock(op.visual({ ...q.fact, a: q.a, b: q.b })),
    h('ul', { class: 'hints' }, op.hint(q.fact).map((l) => h('li', {}, '💡 ', l))),
    h(
      'div',
      { class: 'row' },
      speechAvailable() ? h('button', { class: 'btn ghost', onclick: () => speak(op.say(q.a, q.b, q.c), { force: true }) }, '🔊 Écouter') : null,
      ok
    )
  );
  speak(op.say(q.a, q.b, q.c));
  setTimeout(() => ok.focus(), 50);
  return inner;
}

/**
 * Feuille de correction autonome pour les jeux : s'ajoute à `parent`,
 * se ferme avec le bouton, Entrée ou Espace, puis appelle onClose.
 */
export function showCorrectionSheet(parent, op, q, onClose) {
  const close = () => {
    if (!sheet.isConnected) return;
    document.removeEventListener('keydown', onKey, true);
    sheet.remove();
    stopSpeaking();
    onClose?.();
  };
  const onKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  const sheet = h('div', { class: 'sheet' }, correctionContent(op, q, close));
  document.addEventListener('keydown', onKey, true);
  parent.append(sheet);
  return { el: sheet, close };
}

/** Écran de fin d'un jeu : Pilou, étoiles gagnées, rejouer / retour. */
export function endSheet(parent, { text, mood = 'wow', stars, replay, extra }) {
  parent.append(
    h(
      'div',
      { class: 'sheet' },
      h(
        'div',
        { class: 'sheet-inner center' },
        mascot(text, { mood }),
        stars ? h('div', { class: 'earned' }, `+${stars} ⭐`) : null,
        extra || null,
        h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: () => back() }, '← Menu'), h('button', { class: 'btn', onclick: replay }, '🔁 Rejouer'))
      )
    )
  );
}
