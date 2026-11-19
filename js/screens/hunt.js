// La chasse au nombre : un nombre-cible s'affiche (ex. 12) et des bulles portent
// des calculs. Il faut éclater TOUS ceux qui font ce nombre (3 × 4, 4 × 3, 2 × 6…).
// Une bulle ratée se retourne et montre son vrai résultat ; à la fin de la manche,
// on revoit le calcul raté avec son visuel et son astuce.

import { h } from '../ui/dom.js';
import { getState, save } from '../core/store.js';
import { go } from '../core/router.js';
import { getOp, factsFor, allFacts } from '../operations/index.js';
import { createSession } from '../core/session.js';
import { header, mascot, showCorrectionSheet, endSheet } from '../ui/components.js';
import { shuffle } from '../core/util.js';
import { stopSpeaking } from '../ui/speech.js';
import { sound } from '../ui/sound.js';
import { confetti } from '../ui/confetti.js';

const ROUNDS = 6;
const BUBBLES = 6;
const MAX_GOOD = 3;

export default function hunt({ opId, skillIds = [] }) {
  const op = getOp(opId);
  const st = getState();
  const facts = factsFor(op, skillIds);
  const el = h('div', { class: `screen bubbles hunt theme-${opId}` }, header('La chasse 🎯'));
  if (facts.length < 2) {
    el.append(mascot('Choisis plus de calculs pour jouer à la chasse ! 👤', { mood: 'think' }));
    return el;
  }

  const session = createSession({ facts, state: st, count: ROUNDS });
  const factIds = new Set(facts.map((f) => f.id));
  const every = allFacts(op);
  let target = 0;
  let left = 0;
  let clean = 0;
  let found = 0;
  let firstMiss = null;
  let roundMissed = false;
  let pending = null;
  let over = false;

  const topEl = h('div', { class: 'memory-top' });
  const goal = h('div', { class: 'hunt-goal' });
  const sky = h('div', { class: 'bubble-sky' });
  const msg = h('div', { class: 'bubble-msg', 'aria-live': 'polite' });

  const updateTop = () =>
    topEl.replaceChildren(h('span', {}, `Manche ${Math.min(session.index, ROUNDS)} / ${ROUNDS}`), h('span', { class: 'score-pill' }, `🎯 ${found}`));
  const renderGoal = () =>
    goal.replaceChildren(
      h('span', {}, 'Éclate les calculs qui font'),
      h('b', { class: 'hunt-target' }, String(target)),
      h('small', {}, left > 0 ? `Encore ${left} à trouver` : 'Tous trouvés ! 🎉')
    );

  // Un calcul affichable, avec l'ordre éventuellement inversé.
  const exprOf = (f, swapped = false) => (swapped ? { fact: f, a: f.b, b: f.a, c: f.c } : { fact: f, a: f.a, b: f.b, c: f.c });
  const textOf = (e) => `${e.a} ${op.symbol} ${e.b}`;

  function newRound() {
    if (over) return;
    if (session.done()) return end();
    const main = session.next();
    target = main.c;
    roundMissed = false;
    firstMiss = null;

    // Les bons calculs : le fait tiré, ses "jumeaux" (même résultat) et les versions inversées.
    const goods = [];
    const addGood = (e) => {
      if (!goods.some((g) => textOf(g) === textOf(e))) goods.push(e);
    };
    addGood(exprOf(main, Math.random() < 0.5));
    const twins = facts
      .filter((f) => f.c === target)
      .flatMap((f) => (f.a !== f.b && !f.noSwap ? [exprOf(f), exprOf(f, true)] : [exprOf(f)]));
    shuffle(twins).forEach(addGood);
    const good = goods.slice(0, Math.min(MAX_GOOD, BUBBLES - 3));

    // Les pièges : des calculs au résultat proche (de préférence parmi ceux travaillés).
    const near = shuffle(every.filter((f) => f.c !== target)).sort(
      (x, y) => Math.abs(x.c - target) - Math.abs(y.c - target) + (factIds.has(y.id) - factIds.has(x.id)) * 0.5
    );
    const traps = [];
    for (const f of near.slice(0, 14)) {
      const e = exprOf(f, Math.random() < 0.5);
      if (![...good, ...traps].some((g) => textOf(g) === textOf(e))) traps.push(e);
      if (good.length + traps.length >= BUBBLES) break;
    }
    const items = shuffle([...good.map((e) => ({ ...e, ok: true })), ...shuffle(traps).map((e) => ({ ...e, ok: false }))]);
    left = good.length;

    // 3 couloirs, 2 bulles par couloir décalées d'une demi-montée : pas de chevauchement.
    const durs = [0, 1, 2].map(() => 10 + Math.random() * 3);
    const lanes = shuffle([0, 1, 2]);
    sky.classList.remove('done', 'paused');
    sky.replaceChildren(
      ...items.map((it, i) => {
        const lane = lanes[i % 3];
        const dur = durs[lane];
        const phase = i < 3 ? Math.random() * 0.25 : 0.5 + Math.random() * 0.25;
        const b = h(
          'button',
          {
            class: 'bub wide',
            style: { left: `${3 + lane * 32.5}%`, width: '29%', animationDuration: `${dur}s`, animationDelay: `${-dur * phase}s` },
            'aria-label': textOf(it),
            onclick: () => tap(it, b),
          },
          h('span', { class: 'bub-num' }, textOf(it))
        );
        return b;
      })
    );
    msg.textContent = '';
    renderGoal();
    updateTop();
  }

  function tap(it, b) {
    if (over || b.classList.contains('popped') || b.classList.contains('miss') || sky.classList.contains('done')) return;
    if (it.ok) {
      b.classList.add('popped');
      sound.pop();
      found++;
      left--;
      st.stars++;
      if (factIds.has(it.fact.id)) session.answer(it.fact, true);
      save();
      msg.textContent = `${textOf(it)} = ${target} ✓ +1 ⭐`;
      renderGoal();
      updateTop();
      if (left === 0) {
        sky.classList.add('done');
        if (!roundMissed) clean++;
        sound.combo();
        pending = setTimeout(() => {
          if (firstMiss) showCorrectionSheet(el, op, { ...firstMiss, sym: op.symbol, hide: 'c' }, newRound);
          else newRound();
        }, 1100);
      }
    } else {
      sound.ko();
      roundMissed = true;
      if (!firstMiss) firstMiss = it;
      if (factIds.has(it.fact.id)) session.answer(it.fact, false);
      save();
      b.classList.add('miss');
      b.querySelector('.bub-num').textContent = `${textOf(it)} = ${it.c}`;
      msg.textContent = `Presque ! ${textOf(it)} = ${it.c}, pas ${target}.`;
    }
  }

  function end() {
    over = true;
    const perfect = clean === ROUNDS;
    const bonus = perfect ? 5 : clean >= ROUNDS - 1 ? 2 : 0;
    st.stars += bonus;
    const key = `hunt:${opId}`;
    const prev = st.records[key] || 0;
    if (clean > prev) st.records[key] = clean;
    st.history.unshift({ t: Date.now(), op: opId, mode: 'hunt', skills: skillIds, correct: clean, asked: ROUNDS });
    st.history = st.history.slice(0, 100);
    save();
    sound.win();
    if (clean >= 4) confetti();
    endSheet(el, {
      text: perfect ? 'Chasse parfaite : aucune erreur ! 🏹🎉' : `Tu as trouvé ${found} calculs, et ${clean} manches sans erreur sur ${ROUNDS} !`,
      mood: clean >= 4 ? 'wow' : 'happy',
      stars: found + bonus,
      replay: () => go('hunt', { opId, skillIds }, { replace: true }),
    });
  }

  el.append(topEl, goal, sky, msg);
  newRound();
  return {
    el,
    destroy() {
      over = true;
      clearTimeout(pending);
      stopSpeaking();
    },
  };
}
