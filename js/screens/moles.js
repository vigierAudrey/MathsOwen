// Les taupes : un calcul s'affiche, des taupes sortent de leurs trous avec des
// nombres. Il faut taper vite celle qui a la bonne réponse ! Partie chronométrée.
// Une erreur montre tout de suite le bon calcul ; le calcul raté revient bientôt.

import { h } from '../ui/dom.js';
import { getState, save } from '../core/store.js';
import { go, back } from '../core/router.js';
import { getOp, factsFor } from '../operations/index.js';
import { createSession } from '../core/session.js';
import { buildQuestion, wrongValues } from '../core/question.js';
import { mascot, exprEl, endSheet } from '../ui/components.js';
import { pick, shuffle } from '../core/util.js';
import { sound } from '../ui/sound.js';
import { confetti } from '../ui/confetti.js';

const HOLES = 9;

export default function moles({ opId, skillIds = [] }) {
  const op = getOp(opId);
  const st = getState();
  const facts = factsFor(op, skillIds);
  const el = h('div', { class: `screen moles theme-${opId}` });
  if (!facts.length) {
    el.append(mascot('Demande à un parent de choisir des calculs pour jouer ! 👤', { mood: 'think' }));
    return el;
  }

  const session = createSession({ facts, state: st });
  const swap = !!st.settings.ops[opId]?.options?.swap;
  const seconds = st.settings.chronoSeconds;
  let timeLeft = seconds;
  let q = null;
  let values = [];
  let score = 0;
  let streak = 0;
  let locked = true;
  let over = false;
  let lastGood = 0;
  let timer = null;
  let spawner = null;
  const timeouts = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timeouts.delete(id);
      fn();
    }, ms);
    timeouts.add(id);
    return id;
  };

  const timerEl = h('div', { class: 'timer' });
  const scoreEl = h('div', { class: 'score-pill' });
  const card = h('div', { class: 'q-card mini' });
  const msg = h('div', { class: 'bubble-msg', 'aria-live': 'polite' });
  const holes = Array.from({ length: HOLES }, (_, i) => {
    const sign = h('span', { class: 'mole-sign' });
    const face = h('span', { class: 'mole-face' }, '🐹');
    const mole = h('button', { class: 'mole', 'aria-label': `Taupe ${i + 1}`, tabindex: '-1', onclick: () => whack(i) }, sign, face);
    const hole = h('div', { class: 'hole' }, mole);
    return { hole, mole, sign, face, value: null, up: false, hideAt: null };
  });
  const field = h('div', { class: 'mole-field' }, holes.map((x) => x.hole));

  const updateTop = () => {
    timerEl.className = 'timer' + (timeLeft <= 5 ? ' hurry' : '');
    timerEl.textContent = `⏱️ ${Math.max(0, timeLeft)}`;
    scoreEl.textContent = `🐹 ${score}`;
  };

  function down(x) {
    if (!x.up) return;
    x.up = false;
    x.value = null;
    clearTimeout(x.hideAt);
    x.mole.classList.remove('up', 'bonked', 'wrong');
    x.mole.setAttribute('tabindex', '-1');
  }

  function popUp() {
    if (locked || over) return;
    const free = holes.filter((x) => !x.up);
    if (!free.length) return;
    const x = pick(free);
    const goodUp = holes.some((y) => y.up && y.value === q.answer);
    // La bonne réponse revient souvent, et au plus tard après ~1,6 s d'absence.
    const wantGood = !goodUp && (Date.now() - lastGood > 1600 || Math.random() < 0.45);
    const taken = holes.filter((y) => y.up).map((y) => y.value);
    const choices = values.filter((v) => v !== q.answer && !taken.includes(v));
    const v = wantGood || !choices.length ? q.answer : pick(choices);
    if (v === q.answer) {
      if (goodUp) return;
      lastGood = Date.now();
    }
    x.value = v;
    x.up = true;
    x.sign.textContent = String(v);
    x.face.textContent = '🐹';
    x.mole.setAttribute('aria-label', String(v));
    x.mole.setAttribute('tabindex', '0');
    x.mole.classList.add('up');
    const stay = Math.max(1100, 2300 - score * 40);
    x.hideAt = setTimeout(() => {
      if (x.value === q?.answer) lastGood = Date.now() - 1000;
      down(x);
    }, stay);
  }

  function newQuestion() {
    if (over) return;
    holes.forEach(down);
    q = buildQuestion(op, session.next(), { kind: 'result', input: 'keypad', swap });
    values = shuffle(wrongValues(op, q.fact, q.hide, q.answer).slice(0, 6));
    card.className = 'q-card mini';
    card.replaceChildren(exprEl(q));
    locked = false;
    lastGood = 0;
    later(popUp, 150);
  }

  function whack(i) {
    const x = holes[i];
    if (locked || over || !x.up) return;
    if (x.value === q.answer) {
      locked = true;
      clearTimeout(x.hideAt);
      x.face.textContent = '😵';
      x.mole.classList.add('bonked');
      sound.bonk();
      session.answer(q.fact, true);
      score++;
      streak++;
      st.stars++;
      save();
      card.classList.add('ok');
      card.replaceChildren(exprEl(q, { reveal: true }));
      msg.textContent = streak >= 3 ? `🔥 ${streak} d’affilée !` : pick(['Bonk ! +1 ⭐', 'Touché ! +1 ⭐', 'Bien joué ! +1 ⭐']);
      updateTop();
      later(newQuestion, 550);
    } else {
      locked = true;
      streak = 0;
      clearTimeout(x.hideAt);
      x.face.textContent = '😜';
      x.mole.classList.add('wrong');
      sound.ko();
      session.answer(q.fact, false);
      save();
      card.classList.add('ko');
      card.replaceChildren(exprEl(q, { reveal: true }));
      msg.textContent = `Presque ! ${q.a} ${q.sym} ${q.b} = ${q.c}`;
      later(() => {
        msg.textContent = '';
        newQuestion();
      }, 1500);
    }
  }

  function end() {
    if (over) return;
    over = true;
    clearInterval(timer);
    clearInterval(spawner);
    holes.forEach(down);
    const key = `moles:${opId}:${seconds}`;
    const prev = st.records[key] || 0;
    const isNew = score > prev;
    let stars = score;
    if (isNew) {
      st.records[key] = score;
      st.stars += 5;
      stars += 5;
    }
    st.history.unshift({ t: Date.now(), op: opId, mode: 'moles', skills: skillIds, correct: score, asked: score });
    st.history = st.history.slice(0, 100);
    save();
    sound.win();
    if (isNew || score >= 10) confetti();
    endSheet(el, {
      text: isNew && prev ? `Nouveau record : ${score} taupes ! 🎉` : `Tu as attrapé ${score} taupe${score > 1 ? 's' : ''} !`,
      mood: score >= 8 ? 'wow' : 'happy',
      stars,
      extra: prev && !isNew ? h('div', { class: 'record' }, `Ton record : ${prev} 🐹`) : null,
      replay: () => go('moles', { opId, skillIds }, { replace: true }),
    });
  }

  function onKey(e) {
    if (over || locked) return;
    // Pavé numérique du PC : 7 8 9 en haut, 1 2 3 en bas (comme les trous).
    if (/^[1-9]$/.test(e.key)) {
      const n = Number(e.key);
      const idx = (2 - Math.floor((n - 1) / 3)) * 3 + ((n - 1) % 3);
      whack(idx);
    }
  }
  document.addEventListener('keydown', onKey);

  el.append(
    h('div', { class: 'session-top' }, h('button', { class: 'icon-btn', onclick: () => back(), 'aria-label': 'Quitter' }, '✕'), h('div', { class: 'progress' }, timerEl), scoreEl),
    card,
    field,
    msg
  );
  updateTop();
  card.replaceChildren(h('div', { class: 'q-sub' }, 'Tape la taupe qui a la bonne réponse !'));

  // Compte à rebours, puis c'est parti.
  const cd = h('div', { class: 'countdown' });
  el.append(cd);
  let n = 3;
  const step = () => {
    if (over) return;
    if (n > 0) {
      cd.replaceChildren(h('span', { class: 'cd-num' }, String(n)));
      sound.tick();
      n--;
      later(step, 800);
    } else {
      cd.replaceChildren(h('span', { class: 'cd-num go' }, 'GO !'));
      sound.go();
      later(() => {
        cd.remove();
        newQuestion();
        spawner = setInterval(popUp, 650);
        timer = setInterval(() => {
          timeLeft--;
          if (timeLeft <= 5 && timeLeft > 0) sound.tick();
          updateTop();
          if (timeLeft <= 0) end();
        }, 1000);
      }, 600);
    }
  };
  step();

  return {
    el,
    destroy() {
      over = true;
      clearInterval(timer);
      clearInterval(spawner);
      timeouts.forEach(clearTimeout);
      holes.forEach((x) => clearTimeout(x.hideAt));
    },
  };
}
