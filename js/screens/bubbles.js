// Les bulles : un calcul s'affiche, il faut éclater la bulle qui porte la bonne
// réponse avant qu'elle s'envole. En cas d'erreur : correction (calcul, visuel,
// astuce), puis on éclate la bonne bulle. Le calcul raté revient 2 bulles plus tard.

import { h } from '../ui/dom.js';
import { getState, save } from '../core/store.js';
import { go } from '../core/router.js';
import { getOp, factsFor } from '../operations/index.js';
import { createSession } from '../core/session.js';
import { buildQuestion, wrongValues } from '../core/question.js';
import { header, mascot, exprEl, showCorrectionSheet, endSheet } from '../ui/components.js';
import { pick, shuffle } from '../core/util.js';
import { stopSpeaking } from '../ui/speech.js';
import { sound } from '../ui/sound.js';
import { confetti } from '../ui/confetti.js';

const ROUNDS = 10;
const BUBBLES = 5;
const PRAISE = ['Pop !', 'Bravo !', 'Super !', 'Bien vu !', 'Génial !', 'Yes !'];

export default function bubbles({ opId, skillIds = [] }) {
  const op = getOp(opId);
  const st = getState();
  const facts = factsFor(op, skillIds);
  const el = h('div', { class: `screen bubbles theme-${opId}` }, header('Les bulles'));
  if (!facts.length) {
    el.append(mascot('Demande à un parent de choisir des calculs pour jouer ! 👤', { mood: 'think' }));
    return el;
  }

  const session = createSession({ facts, state: st, count: ROUNDS });
  const swap = !!st.settings.ops[opId]?.options?.swap;
  let q = null;
  let score = 0;
  let missed = false;
  let pending = null;
  let over = false;

  const topEl = h('div', { class: 'memory-top' });
  const card = h('div', { class: 'q-card mini' });
  const sky = h('div', { class: 'bubble-sky' });
  const msg = h('div', { class: 'bubble-msg', 'aria-live': 'polite' });

  const updateTop = () =>
    topEl.replaceChildren(h('span', {}, `Bulle ${Math.min(session.index, ROUNDS)} / ${ROUNDS}`), h('span', { class: 'score-pill' }, `🫧 ${score}`));

  function newRound() {
    if (over) return;
    if (session.done()) return end();
    q = buildQuestion(op, session.next(), { kind: 'result', input: 'keypad', swap });
    missed = false;
    const wrong = shuffle(wrongValues(op, q.fact, q.hide, q.answer).slice(0, 7)).slice(0, BUBBLES - 1);
    const values = shuffle([q.answer, ...wrong]);
    const lanes = shuffle(values.map((_, i) => i));
    const w = Math.min(92 / values.length, 22);
    card.className = 'q-card mini';
    card.replaceChildren(exprEl(q));
    msg.textContent = '';
    sky.classList.remove('done', 'paused');
    sky.replaceChildren(
      ...values.map((v, i) => {
        const dur = 8 + Math.random() * 4;
        const b = h(
          'button',
          {
            class: 'bub',
            style: { left: `${2 + lanes[i] * (96 / values.length)}%`, width: `${w}%`, animationDuration: `${dur}s`, animationDelay: `${-Math.random() * dur * 0.6}s` },
            'aria-label': String(v),
            onclick: () => tap(v, b),
          },
          h('span', { class: 'bub-num' }, String(v))
        );
        b.dataset.value = String(v);
        return b;
      })
    );
    updateTop();
  }

  function tap(v, b) {
    if (over || b.classList.contains('popped') || sky.classList.contains('done') || sky.classList.contains('paused')) return;
    if (v === q.answer) {
      b.classList.add('popped');
      sound.pop();
      sky.classList.add('done');
      card.classList.add('ok');
      card.replaceChildren(exprEl(q, { reveal: true }));
      if (!missed) {
        session.answer(q.fact, true);
        score++;
        st.stars++;
        save();
        msg.textContent = `${pick(PRAISE)} +1 ⭐`;
      } else msg.textContent = 'Voilà, tu l’as retenu ! 💪';
      updateTop();
      pending = setTimeout(newRound, 1200);
    } else {
      sound.ko();
      b.classList.remove('wobble');
      void b.offsetWidth;
      b.classList.add('wobble');
      if (!missed) {
        missed = true;
        session.answer(q.fact, false);
        save();
      }
      msg.textContent = 'Presque !';
      sky.classList.add('paused');
      pending = setTimeout(
        () =>
          showCorrectionSheet(el, op, q, () => {
            sky.classList.remove('paused');
            sky.querySelector(`.bub[data-value="${q.answer}"]`)?.classList.add('glow');
            msg.textContent = 'Maintenant, éclate la bonne bulle ! 🫧';
          }),
        450
      );
    }
  }

  function end() {
    over = true;
    const perfect = score === ROUNDS;
    const bonus = perfect ? 3 : 0;
    st.stars += bonus;
    const key = `bubbles:${opId}`;
    const prev = st.records[key] || 0;
    if (score > prev) st.records[key] = score;
    st.history.unshift({ t: Date.now(), op: opId, mode: 'bubbles', skills: skillIds, correct: score, asked: ROUNDS });
    st.history = st.history.slice(0, 100);
    save();
    sound.win();
    if (score >= 7) confetti();
    endSheet(el, {
      text: perfect ? 'Toutes les bulles du premier coup ! 🎉' : `${score} bulles éclatées du premier coup sur ${ROUNDS} !${score > prev && prev ? ' Nouveau record !' : ''}`,
      mood: score >= 7 ? 'wow' : 'happy',
      stars: score + bonus,
      replay: () => go('bubbles', { opId, skillIds }, { replace: true }),
    });
  }

  function onKey(e) {
    if (over || sky.classList.contains('paused')) return;
    if (/^[1-5]$/.test(e.key)) [...sky.querySelectorAll('.bub')].sort((a, b) => parseFloat(a.style.left) - parseFloat(b.style.left))[Number(e.key) - 1]?.click();
  }
  document.addEventListener('keydown', onKey);

  el.append(topEl, card, sky, msg);
  newRound();
  return {
    el,
    destroy() {
      over = true;
      clearTimeout(pending);
      stopSpeaking();
      document.removeEventListener('keydown', onKey);
    },
  };
}
