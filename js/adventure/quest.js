// Une étape de l'aventure. Selon step.kind :
//   quiz / qcm / missing / truefalse : STEP_QUESTIONS questions, réussite à 70 %
//   chrono : step.goal bonnes réponses en CHRONO_SECONDS secondes
//   boss   : battre le gardien (ses cœurs) avant de perdre ses boucliers 🛡️
// Réutilise le moteur commun (createSession : rattrapage des erreurs + répétition espacée),
// buildQuestion et la feuille de correction (calcul juste + visuel + astuce).

import { h } from '../ui/dom.js';
import { getState, save } from '../core/store.js';
import { go, back } from '../core/router.js';
import { getOp, factsFor } from '../operations/index.js';
import { createSession } from '../core/session.js';
import { buildQuestion } from '../core/question.js';
import { keypad } from '../ui/keypad.js';
import { sound } from '../ui/sound.js';
import { stopSpeaking, speak } from '../ui/speech.js';
import { confetti } from '../ui/confetti.js';
import { exprEl, mascot, showCorrectionSheet } from '../ui/components.js';
import { pick } from '../core/util.js';
import { STEP_BY, WORLD_BY, KIND_INFO, STEP_QUESTIONS, CHRONO_SECONDS, BOSS_SHIELDS, CHEST_STARS } from './worlds.js';
import { isUnlocked, goalText, passMark, recordStep, nextStep, worldCrown, stepStars } from './progress.js';
import { starsRow } from './map.js';

const PRAISE = ['Bravo !', 'Super !', 'Génial !', 'Trop fort !', 'Excellent !', 'Parfait !', 'Waouh !', 'Bien vu !'];
const TAUNTS = ['Tu ne passeras pas !', 'Hé hé, essaie donc !', 'Je suis trop fort pour toi !', 'Grrr… même pas peur !'];
const HURT = ['Aïe !', 'Ouille !', 'Hiii !', 'Oh non !', 'Pas juste !'];
const LAUGH = ['Ha ha ha !', 'Hé hé hé !', 'Raté, gnark gnark !'];

export default function quest({ stepId }) {
  const st = getState();
  const step = STEP_BY[stepId];
  const el = h('div', { class: 'screen session quest' });
  if (!step || !isUnlocked(st, stepId)) {
    el.append(mascot('Cette étape est encore fermée !', { mood: 'think' }), h('button', { class: 'btn', onclick: () => back() }, '🗺️ Retour à la carte'));
    return el;
  }

  const world = WORLD_BY[step.world];
  const op = getOp(step.opId);
  const facts = factsFor(op, step.skills);
  const info = KIND_INFO[step.kind];
  const isBoss = step.kind === 'boss';
  const timed = step.kind === 'chrono';
  const total = isBoss || timed ? Infinity : step.count || STEP_QUESTIONS;
  const session = createSession({ facts, state: st, count: total });
  const swap = !!st.settings.ops[op.id]?.options?.swap;
  const foe = world.guardian;
  el.classList.add(`theme-${op.id}`, `world-${world.id}`);

  let q = null;
  let typed = '';
  let locked = true;
  let finished = false;
  let correct = 0;
  let asked = 0;
  let streak = 0;
  let timeLeft = CHRONO_SECONDS;
  let hp = foe.hp;
  let shields = BOSS_SHIELDS;
  let timer = null;
  let pending = null;
  let kp = null;
  let corr = null; // feuille de correction ouverte

  const progressEl = h('div', { class: 'progress' });
  const streakEl = h('div', { class: 'streak' });
  const card = h('div', { class: 'q-card' + (isBoss ? ' mini' : '') });
  const praiseEl = h('div', { class: 'praise', 'aria-live': 'polite' });
  const answerZone = h('div', { class: 'answer-zone' });
  const banner = h(
    'div',
    { class: 'adv-banner' },
    h('span', { class: 'adv-banner-emoji' }, step.emoji),
    h('span', { class: 'adv-banner-txt' }, h('b', {}, step.label), h('small', {}, `🎯 ${goalText(step)}`))
  );

  // Arène du gardien
  const hearts = h('div', { class: 'boss-hp', 'aria-label': 'Cœurs du gardien' });
  const shieldsEl = h('div', { class: 'adv-shields', 'aria-label': 'Tes boucliers' });
  const say = h('div', { class: 'bubble boss-say' }, pick(TAUNTS));
  const face = h('div', { class: 'boss-face' }, foe.emoji);
  const bolt = h('div', { class: 'bolt', 'aria-hidden': 'true' }, '⚡');
  const cage = h('div', { class: 'adv-cage', 'aria-label': `${world.friend.name}, capturé par le gardien` }, world.friend.emoji);
  const arena = isBoss
    ? h('div', { class: 'boss-arena adv-arena' }, h('div', { class: 'boss-name' }, foe.name), hearts, h('div', { class: 'boss-stage' }, face, say, cage), bolt)
    : null;

  const owl = h('div', { class: 'mini-owl', 'aria-hidden': 'true' }, '🦉');

  el.append(
    h('div', { class: 'session-top' }, h('button', { class: 'icon-btn', onclick: () => back(), 'aria-label': 'Quitter' }, '✕'), progressEl, streakEl),
    banner,
    ...(isBoss ? [arena, shieldsEl] : []),
    h('div', { class: 'q-area' + (isBoss ? ' boss-q' : '') }, isBoss ? null : owl, card, praiseEl),
    answerZone
  );

  if (!facts.length) {
    el.replaceChildren(mascot('Oups, il n’y a pas de calcul ici.', { mood: 'think' }));
    return el;
  }

  const anim = (node, cls) => {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  };
  const owlMood = (m) => {
    owl.className = `mini-owl mood-${m}`;
    anim(owl, 'react');
  };

  function renderHearts() {
    hearts.replaceChildren(...Array.from({ length: foe.hp }, (_, i) => h('span', { class: 'heart' + (i < hp ? '' : ' lost') }, i < hp ? '❤️' : '🤍')));
    shieldsEl.replaceChildren(
      h('span', { class: 'adv-shields-label' }, 'Tes boucliers :'),
      ...Array.from({ length: BOSS_SHIELDS }, (_, i) => h('span', { class: 'shield' + (i < shields ? '' : ' lost') }, '🛡️'))
    );
  }

  function updateTop() {
    if (timed) {
      progressEl.replaceChildren(
        h('div', { class: 'timer' + (timeLeft <= 5 ? ' hurry' : '') }, '⏱️ ', String(Math.max(0, timeLeft))),
        h('div', { class: 'score-pill' + (correct >= step.goal ? ' adv-goal-ok' : '') }, `✅ ${correct} / ${step.goal}`)
      );
    } else if (isBoss) {
      progressEl.replaceChildren(h('div', { class: 'boss-level' }, `${world.emoji} ${world.name}`));
    } else {
      const pct = Math.min(100, (asked / total) * 100);
      progressEl.replaceChildren(
        h('div', { class: 'bar' }, h('div', { class: 'bar-fill', style: { width: `${pct}%` } })),
        h('span', { class: 'count' }, `${Math.min(asked + 1, total)}/${total}`)
      );
    }
    streakEl.textContent = streak >= 2 ? `🔥 ${streak}` : '';
    streakEl.classList.toggle('hot', streak >= 5);
  }

  function renderCard(cls = '', reveal = false) {
    card.className = 'q-card' + (isBoss ? ' mini' : '') + (cls ? ` ${cls}` : '');
    card.replaceChildren(exprEl(q, { typed, reveal }));
    if (info.input === 'truefalse') card.append(h('div', { class: 'q-sub' }, 'C’est juste ?'));
  }

  function renderAnswer() {
    if (info.input === 'keypad') {
      if (!kp) {
        kp = keypad({ onDigit, onDelete, onSubmit });
        answerZone.replaceChildren(kp.el);
      }
    } else if (info.input === 'choices') {
      answerZone.replaceChildren(h('div', { class: 'choices' }, q.choices.map((v) => h('button', { class: 'btn choice', onclick: (e) => submit(v, e.currentTarget) }, String(v)))));
    } else {
      answerZone.replaceChildren(
        h(
          'div',
          { class: 'tf' },
          h('button', { class: 'btn tf-yes', onclick: (e) => submit(true, e.currentTarget) }, '👍 Vrai'),
          h('button', { class: 'btn tf-no', onclick: (e) => submit(false, e.currentTarget) }, '👎 Faux')
        )
      );
    }
  }

  function next() {
    if (finished) return;
    if (session.done() || (timed && timeLeft <= 0) || (isBoss && (hp <= 0 || shields <= 0))) return finish();
    q = buildQuestion(op, session.next(), { kind: info.kind, input: info.input, swap });
    typed = '';
    locked = false;
    praiseEl.textContent = '';
    renderCard();
    renderAnswer();
    updateTop();
  }

  function onDigit(d) {
    if (locked || typed.length >= 3) return;
    typed = (typed === '0' ? '' : typed) + d;
    renderCard('typing');
    if (timed && typed.length === String(q.answer).length) submit(Number(typed));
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

  function submit(value, btn) {
    if (locked || finished) return;
    locked = true;
    const ok = value === q.answer;
    asked++;
    session.answer(q.fact, ok);
    if (ok) {
      correct++;
      streak++;
      st.stars++;
      btn?.classList.add('right');
      renderCard('ok');
      save();
      if (isBoss) return bossHit();
      if (streak % 5 === 0) {
        sound.combo();
        praiseEl.textContent = `🔥 ${streak} d’affilée ! +1 ⭐`;
        owlMood('wow');
      } else {
        sound.ok();
        praiseEl.textContent = `${pick(PRAISE)} +1 ⭐`;
        owlMood('happy');
      }
      updateTop();
      pending = setTimeout(next, timed ? 450 : 900);
    } else {
      streak = 0;
      btn?.classList.add('wrong');
      save();
      updateTop();
      if (isBoss) return bossMiss();
      sound.ko();
      owlMood('oops');
      if (timed) {
        renderCard('ko', true);
        pending = setTimeout(next, 1300);
      } else {
        renderCard('ko');
        pending = setTimeout(() => (corr = showCorrectionSheet(el, op, q, next)), 500);
      }
    }
  }

  function bossHit() {
    const special = streak % 3 === 0;
    hp = Math.max(0, hp - (special ? 2 : 1));
    bolt.textContent = special ? '🌟' : '⚡';
    anim(bolt, 'fire');
    special ? sound.combo() : sound.zap();
    updateTop();
    pending = setTimeout(() => {
      anim(face, 'hit');
      say.textContent = hp <= 0 ? 'Je me rends !' : pick(HURT);
      renderHearts();
      praiseEl.textContent = special ? 'Coup spécial ! −2 ❤️ +1 ⭐' : 'Touché ! +1 ⭐';
      if (hp <= 0) face.classList.add('ko-out');
      pending = setTimeout(next, hp <= 0 ? 900 : 750);
    }, 380);
  }

  function bossMiss() {
    shields--;
    sound.laugh();
    anim(face, 'laugh');
    say.textContent = pick(LAUGH);
    renderCard('ko');
    renderHearts();
    praiseEl.textContent = shields > 0 ? `Oups, un bouclier de moins ! Encore ${shields} 🛡️` : '';
    pending = setTimeout(
      () =>
        (corr = showCorrectionSheet(el, op, q, () => {
          say.textContent = pick(TAUNTS);
          next();
        })),
      600
    );
  }

  /** Étoiles et réussite selon le type d'étape. */
  function grade() {
    if (isBoss) {
      const won = hp <= 0;
      return { ok: won, stars: !won ? 0 : shields >= BOSS_SHIELDS - 1 ? 3 : shields >= 2 ? 2 : 1 };
    }
    if (timed) {
      const g = step.goal;
      return { ok: correct >= g, stars: correct >= g + 4 ? 3 : correct >= g + 2 ? 2 : correct >= g ? 1 : 0 };
    }
    const need = passMark(total);
    const s = correct >= total ? 3 : correct >= total - 1 ? 2 : correct >= need ? 1 : 0;
    return { ok: correct >= need, stars: s };
  }

  function finish() {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    clearTimeout(pending);
    const { ok, stars } = grade();
    const crownBefore = worldCrown(st, world);
    const before = stepStars(st, step.id);
    let freed = false;
    if (ok) {
      const r = recordStep(step, stars);
      if (r.first && isBoss) {
        freed = true;
        st.stars += CHEST_STARS;
      }
    }
    const crownNew = ok && !crownBefore && worldCrown(st, world);
    st.history.unshift({ t: Date.now(), op: op.id, mode: 'aventure', skills: step.skills, correct, asked });
    st.history = st.history.slice(0, 100);
    save();
    if (ok) {
      sound.win();
      if (freed || crownNew || stars === 3) setTimeout(confetti, 200);
    } else sound.ko();
    setTimeout(() => showResult({ ok, stars, before, freed, crownNew }), isBoss && ok ? 300 : 0);
  }

  function showResult({ ok, stars, before, freed, crownNew }) {
    const nxt = nextStep(step.id);
    const name = st.settings.childName;
    let text;
    if (freed) text = `Tu as battu ${foe.name} ! ${world.friend.emoji} ${world.friend.name} est libre et rejoint Pilou ! +${CHEST_STARS} ⭐`;
    else if (crownNew) text = `Incroyable, ${name} ! 3 étoiles partout dans ce monde : tu gagnes la couronne d’or 👑 !`;
    else if (ok) text = before ? (stars > before ? 'Encore mieux que la dernière fois !' : 'Bravo, bien rejoué !') : nxt ? 'Bravo ! L’étape suivante est débloquée !' : 'Tu as fini toute l’aventure ! 🏆';
    else if (isBoss) text = hp <= foe.hp / 2 ? `${foe.name} s’est sauvé… Tu étais tout près ! On réessaie ?` : `${foe.name} s’est sauvé… Pas grave, on s’entraîne et on y retourne !`;
    else if (timed) text = `${correct} bonne${correct > 1 ? 's' : ''} réponse${correct > 1 ? 's' : ''}. Il en fallait ${step.goal}. Tu peux le faire !`;
    else text = `${correct} sur ${asked}. Il en faut ${passMark(total)} pour passer. On réessaie ensemble ?`;

    const replay = () => go('quest', { stepId: step.id }, { replace: true });
    const goNext = () => go('quest', { stepId: nxt.id }, { replace: true });
    // Après un gardien, on retourne sur la carte pour voir le nouveau monde s'ouvrir.
    const showNext = ok && nxt && !isBoss && !before;

    el.append(
      h(
        'div',
        { class: 'sheet' },
        h(
          'div',
          { class: 'sheet-inner center adv-result' + (ok ? ' ok' : '') },
          h('h2', {}, ok ? (isBoss ? '🎉 Victoire !' : '🗺️ Étape réussie !') : '🗺️ Pas encore…'),
          ok ? starsRow(stars, 'adv-stars big') : null,
          freed ? h('div', { class: 'adv-freed' }, h('span', { class: 'adv-freed-friend' }, world.friend.emoji)) : null,
          crownNew ? h('div', { class: 'adv-freed' }, h('span', { class: 'adv-freed-friend' }, '👑')) : null,
          mascot(text, { mood: ok ? 'wow' : 'think' }),
          correct || freed ? h('div', { class: 'earned' }, `+${correct + (freed ? CHEST_STARS : 0)} ⭐`) : null,
          h(
            'div',
            { class: 'row wrap' },
            h('button', { class: 'btn ghost', onclick: () => back() }, '🗺️ Carte'),
            !ok || !showNext ? h('button', { class: 'btn' + (ok ? ' ghost' : ''), onclick: replay }, '🔁 Réessayer') : null,
            showNext ? h('button', { class: 'btn adv-go', onclick: goNext }, 'Étape suivante ▶') : null
          )
        )
      )
    );
    speak(text);
  }

  function onKey(e) {
    if (finished || el.querySelector('.sheet')) return;
    if (info.input === 'keypad') {
      if (/^[0-9]$/.test(e.key)) onDigit(e.key);
      else if (e.key === 'Backspace') onDelete();
      else if (e.key === 'Enter') onSubmit();
    } else if (info.input === 'choices' && /^[1-4]$/.test(e.key)) {
      answerZone.querySelectorAll('.choice')[Number(e.key) - 1]?.click();
    } else if (info.input === 'truefalse') {
      if (e.key.toLowerCase() === 'v') answerZone.querySelector('.tf-yes')?.click();
      if (e.key.toLowerCase() === 'f') answerZone.querySelector('.tf-no')?.click();
    }
  }
  document.addEventListener('keydown', onKey);

  if (isBoss) renderHearts();
  if (timed) {
    updateTop();
    const cd = h('div', { class: 'countdown' });
    el.append(cd);
    let n = 3;
    const tick = () => {
      if (finished) return;
      if (n > 0) {
        cd.replaceChildren(h('span', { class: 'cd-num' }, String(n)));
        sound.tick();
        n--;
        pending = setTimeout(tick, 800);
      } else {
        cd.replaceChildren(h('span', { class: 'cd-num go' }, 'GO !'));
        sound.go();
        pending = setTimeout(() => {
          cd.remove();
          next();
          timer = setInterval(() => {
            timeLeft--;
            if (timeLeft <= 5 && timeLeft > 0) sound.tick();
            updateTop();
            if (timeLeft <= 0) finish();
          }, 1000);
        }, 600);
      }
    };
    tick();
  } else next();

  return {
    el,
    destroy() {
      finished = true;
      clearInterval(timer);
      clearTimeout(pending);
      stopSpeaking();
      document.removeEventListener('keydown', onKey);
      // Une feuille de correction ouverte écoute le clavier : on la ferme proprement.
      corr?.close();
    },
  };
}
