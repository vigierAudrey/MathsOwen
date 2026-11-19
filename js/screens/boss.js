// Le boss : chaque bonne réponse lance un éclair sur le monstre et lui enlève
// un cœur ; 3 bonnes réponses d'affilée = coup spécial (2 cœurs).
// Une erreur fait rire le monstre et ouvre la correction (calcul, visuel, astuce).
// Chaque boss vaincu débloque le suivant (progression par opération).

import { h } from '../ui/dom.js';
import { getState, save } from '../core/store.js';
import { go, back } from '../core/router.js';
import { getOp, factsFor } from '../operations/index.js';
import { createSession } from '../core/session.js';
import { buildQuestion } from '../core/question.js';
import { keypad } from '../ui/keypad.js';
import { mascot, exprEl, showCorrectionSheet, endSheet } from '../ui/components.js';
import { pick } from '../core/util.js';
import { stopSpeaking } from '../ui/speech.js';
import { sound } from '../ui/sound.js';
import { confetti } from '../ui/confetti.js';

export const BOSSES = [
  { emoji: '🐌', name: 'Lambin l’escargot', hp: 5 },
  { emoji: '🐙', name: 'Pieuvre Farceuse', hp: 7 },
  { emoji: '🦖', name: 'T-Rex Grognon', hp: 9 },
  { emoji: '👹', name: 'Ogre Glouton', hp: 11 },
  { emoji: '🐉', name: 'Dragon des Nombres', hp: 13 },
  { emoji: '👾', name: 'Roi Zorglub', hp: 15 },
];

const TAUNTS = ['Tu ne m’auras pas !', 'Hé hé, essaie donc !', 'Je suis trop fort pour toi !', 'Grrr… même pas mal !'];
const HURT = ['Aïe !', 'Ouille !', 'Hiii !', 'Oh non !', 'Pas juste !'];
const LAUGH = ['Ha ha ha !', 'Hé hé hé !', 'Raté, gnark gnark !'];

export default function boss({ opId, skillIds = [] }) {
  const op = getOp(opId);
  const st = getState();
  const facts = factsFor(op, skillIds);
  const el = h('div', { class: `screen session boss theme-${opId}` });
  if (!facts.length) {
    el.append(mascot('Demande à un parent de choisir des calculs pour jouer ! 👤', { mood: 'think' }));
    return el;
  }

  const recKey = `boss:${opId}`;
  const beaten = st.records[recKey] || 0;
  const level = Math.min(beaten, BOSSES.length - 1);
  const foe = BOSSES[level];
  const session = createSession({ facts, state: st });
  const swap = !!st.settings.ops[opId]?.options?.swap;

  let hp = foe.hp;
  let q = null;
  let typed = '';
  let locked = true;
  let over = false;
  let streak = 0;
  let asked = 0;
  let correct = 0;
  let pending = null;

  const hearts = h('div', { class: 'boss-hp', 'aria-label': 'Cœurs du monstre' });
  const say = h('div', { class: 'bubble boss-say' }, pick(TAUNTS));
  const face = h('div', { class: 'boss-face' }, foe.emoji);
  const bolt = h('div', { class: 'bolt', 'aria-hidden': 'true' }, '⚡');
  const arena = h('div', { class: 'boss-arena' }, h('div', { class: 'boss-name' }, `${foe.name}`), hearts, h('div', { class: 'boss-stage' }, face, say), bolt);
  const card = h('div', { class: 'q-card mini' });
  const praise = h('div', { class: 'praise', 'aria-live': 'polite' });
  const kp = keypad({ onDigit, onDelete, onSubmit });

  const renderHearts = () =>
    hearts.replaceChildren(...Array.from({ length: foe.hp }, (_, i) => h('span', { class: 'heart' + (i < hp ? '' : ' lost') }, i < hp ? '❤️' : '🤍')));

  const anim = (node, cls) => {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  };

  function renderCard(cls = '', reveal = false) {
    card.className = 'q-card mini' + (cls ? ` ${cls}` : '');
    card.replaceChildren(exprEl(q, { typed, reveal }));
  }

  function next() {
    if (over) return;
    q = buildQuestion(op, session.next(), { kind: 'result', input: 'keypad', swap });
    typed = '';
    locked = false;
    praise.textContent = '';
    renderCard();
  }

  function onDigit(d) {
    if (locked || typed.length >= 3) return;
    typed = (typed === '0' ? '' : typed) + d;
    renderCard('typing');
  }
  function onDelete() {
    if (locked) return;
    typed = typed.slice(0, -1);
    renderCard();
  }
  function onSubmit() {
    if (locked || typed === '') return;
    submit(Number(typed));
  }

  function submit(value) {
    locked = true;
    asked++;
    const ok = value === q.answer;
    session.answer(q.fact, ok);
    if (ok) {
      correct++;
      streak++;
      st.stars++;
      const special = streak % 3 === 0;
      const dmg = special ? 2 : 1;
      hp = Math.max(0, hp - dmg);
      renderCard('ok');
      bolt.textContent = special ? '🌟' : '⚡';
      anim(bolt, 'fire');
      special ? sound.combo() : sound.zap();
      pending = setTimeout(() => {
        anim(face, 'hit');
        say.textContent = pick(HURT);
        renderHearts();
        praise.textContent = special ? `Coup spécial ! −2 ❤️ +1 ⭐` : 'Touché ! +1 ⭐';
        save();
        pending = setTimeout(hp <= 0 ? win : next, hp <= 0 ? 700 : 750);
      }, 380);
    } else {
      streak = 0;
      sound.laugh();
      anim(face, 'laugh');
      say.textContent = pick(LAUGH);
      renderCard('ko');
      save();
      pending = setTimeout(() => showCorrectionSheet(el, op, q, () => {
        say.textContent = pick(TAUNTS);
        next();
      }), 600);
    }
  }

  function win() {
    over = true;
    face.classList.add('ko-out');
    say.textContent = 'Je me rends !';
    const bonus = 5 + level * 2;
    st.stars += bonus;
    if (beaten < BOSSES.length) st.records[recKey] = beaten + 1;
    st.history.unshift({ t: Date.now(), op: opId, mode: 'boss', skills: skillIds, correct, asked });
    st.history = st.history.slice(0, 100);
    save();
    sound.win();
    confetti();
    const nextFoe = BOSSES[Math.min(beaten + 1, BOSSES.length - 1)];
    const unlocked = beaten + 1 < BOSSES.length;
    pending = setTimeout(
      () =>
        endSheet(el, {
          text: `Tu as battu ${foe.name} ! ${foe.emoji}💥`,
          mood: 'wow',
          stars: correct + bonus,
          extra: h('div', { class: 'record' }, unlocked ? `Prochain boss : ${nextFoe.emoji} ${nextFoe.name}` : 'Tu as battu tous les boss ! Tu es une légende ! 👑'),
          replay: () => go('boss', { opId, skillIds }, { replace: true }),
        }),
      900
    );
  }

  function onKey(e) {
    if (over || el.querySelector('.sheet')) return;
    if (/^[0-9]$/.test(e.key)) onDigit(e.key);
    else if (e.key === 'Backspace') onDelete();
    else if (e.key === 'Enter') onSubmit();
  }
  document.addEventListener('keydown', onKey);

  el.append(
    h(
      'div',
      { class: 'session-top' },
      h('button', { class: 'icon-btn', onclick: () => back(), 'aria-label': 'Quitter' }, '✕'),
      h('div', { class: 'progress boss-level' }, `Boss ${level + 1} / ${BOSSES.length}`),
      h('div', { class: 'streak' }, '')
    ),
    arena,
    card,
    praise,
    h('div', { class: 'answer-zone' }, kp.el)
  );
  renderHearts();
  next();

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
