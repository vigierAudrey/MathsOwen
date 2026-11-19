// Séance de questions (modes quiz, choix, nombre caché, vrai/faux, chrono).

import { h, svgBlock } from '../ui/dom.js';
import { getState, save } from '../core/store.js';
import { go, back } from '../core/router.js';
import { getOp, factsFor, allFacts } from '../operations/index.js';
import { MODES } from '../modes.js';
import { createSession } from '../core/session.js';
import { buildQuestion, questionText } from '../core/question.js';
import { keypad } from '../ui/keypad.js';
import { sound } from '../ui/sound.js';
import { speak, speechAvailable, stopSpeaking } from '../ui/speech.js';
import { exprEl, factLine, mascot } from '../ui/components.js';
import { pick } from '../core/util.js';
import { unlockedCount } from '../core/rewards.js';

const PRAISE = ['Bravo !', 'Super !', 'Génial !', 'Trop fort !', 'Excellent !', 'Parfait !', 'Waouh !', 'Bien vu !', 'Yes !'];
const OOPS = ['Presque !', 'Pas grave, on apprend !', 'Oups ! Regarde bien :', 'On le retient ensemble :'];

export default function sessionScreen(params) {
  const { opId, skillIds = [], mode: modeId, factIds } = params;
  const op = getOp(opId);
  const mode = MODES[modeId];
  const st = getState();
  const opSet = st.settings.ops[opId];
  const facts = factIds ? allFacts(op).filter((f) => factIds.includes(f.id)) : factsFor(op, skillIds);
  const timed = !!mode.timed;
  // "Rejouer mes erreurs" : séance plus courte (chaque erreur revient 2 à 3 fois).
  const total = timed ? Infinity : factIds ? Math.min(st.settings.questionsPerSession, Math.max(4, facts.length * 3)) : st.settings.questionsPerSession;
  const session = createSession({ facts, state: st, count: total });
  const stickersBefore = unlockedCount(st.stars);

  let q = null;
  let typed = '';
  let locked = true;
  let finished = false;
  let correct = 0;
  let asked = 0;
  let streak = 0;
  let bestStreak = 0;
  let earned = 0;
  let timeLeft = st.settings.chronoSeconds;
  let timer = null;
  let pending = null;
  let kp = null;
  const mistakes = new Map();

  const progressEl = h('div', { class: 'progress' });
  const streakEl = h('div', { class: 'streak' });
  const card = h('div', { class: 'q-card' });
  const praiseEl = h('div', { class: 'praise', 'aria-live': 'polite' });
  const owl = h('div', { class: 'mini-owl', 'aria-hidden': 'true' }, '🦉');
  const answerZone = h('div', { class: 'answer-zone' });
  const sheet = h('div', { class: 'sheet hidden' });

  const el = h(
    'div',
    { class: `screen session theme-${opId}` },
    h('div', { class: 'session-top' }, h('button', { class: 'icon-btn', onclick: () => back(), 'aria-label': 'Quitter' }, '✕'), progressEl, streakEl),
    h('div', { class: 'q-area' }, owl, card, praiseEl),
    answerZone,
    sheet
  );

  if (!facts.length) {
    el.replaceChildren(mascot('Il n’y a rien à travailler ici. Demande à un parent ! 👤', { mood: 'think' }));
    return el;
  }

  const owlMood = (m) => {
    owl.className = `mini-owl mood-${m}`;
    void owl.offsetWidth;
    owl.classList.add('react');
  };

  function updateTop() {
    if (timed) {
      progressEl.replaceChildren(
        h('div', { class: 'timer' + (timeLeft <= 5 ? ' hurry' : '') }, '⏱️ ', String(Math.max(0, timeLeft))),
        h('div', { class: 'score-pill' }, '✅ ', String(correct))
      );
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

  function renderCard(stateCls = '', reveal = false) {
    card.className = 'q-card' + (stateCls ? ` ${stateCls}` : '');
    card.replaceChildren(exprEl(q, { typed, reveal }));
    if (mode.input === 'truefalse') card.append(h('div', { class: 'q-sub' }, 'C’est juste ?'));
  }

  function renderAnswer() {
    if (mode.input === 'keypad') {
      if (!kp) {
        kp = keypad({ onDigit, onDelete, onSubmit });
        answerZone.replaceChildren(kp.el);
      }
    } else if (mode.input === 'choices') {
      answerZone.replaceChildren(
        h('div', { class: 'choices' }, q.choices.map((v) => h('button', { class: 'btn choice', onclick: (e) => submit(v, e.currentTarget) }, String(v))))
      );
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
    if (session.done() || (timed && timeLeft <= 0)) return finish();
    q = buildQuestion(op, session.next(), { kind: mode.kind, input: mode.input, swap: !!opSet.options?.swap });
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
      bestStreak = Math.max(bestStreak, streak);
      earned++;
      st.stars++;
      btn?.classList.add('right');
      renderCard('ok');
      if (streak % 5 === 0) {
        sound.combo();
        praiseEl.textContent = `🔥 ${streak} d’affilée ! +1 ⭐`;
        owlMood('wow');
      } else {
        sound.ok();
        praiseEl.textContent = `${pick(PRAISE)} +1 ⭐`;
        owlMood('happy');
      }
      save();
      updateTop();
      pending = setTimeout(next, timed ? 450 : 950);
    } else {
      streak = 0;
      sound.ko();
      btn?.classList.add('wrong');
      mistakes.set(q.fact.id, q);
      owlMood('oops');
      save();
      updateTop();
      if (timed) {
        renderCard('ko', true);
        pending = setTimeout(next, 1300);
      } else {
        renderCard('ko');
        pending = setTimeout(showCorrection, 500);
      }
    }
  }

  function showCorrection() {
    const real = { ...q, hide: q.hide ?? 'c' };
    const ok = h('button', { class: 'btn ok-btn', onclick: closeSheet }, 'J’ai compris ✓');
    sheet.replaceChildren(
      h(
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
      )
    );
    sheet.classList.remove('hidden');
    speak(op.say(q.a, q.b, q.c));
    ok.focus();
  }

  function closeSheet() {
    if (sheet.classList.contains('hidden')) return;
    sheet.classList.add('hidden');
    stopSpeaking();
    next();
  }

  function finish() {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    clearTimeout(pending);
    let record = null;
    if (timed) {
      const key = `chrono:${opId}:${[...skillIds].sort().join(',')}:${st.settings.chronoSeconds}`;
      const prev = st.records[key] || 0;
      record = { prev, value: correct, isNew: correct > prev };
      if (record.isNew) {
        st.records[key] = correct;
        st.stars += 5;
        earned += 5;
      }
    }
    st.history.unshift({ t: Date.now(), op: opId, mode: modeId, skills: skillIds, correct, asked });
    st.history = st.history.slice(0, 100);
    save();
    go(
      'results',
      {
        opId,
        skillIds,
        mode: modeId,
        factIds,
        correct,
        asked,
        earned,
        bestStreak,
        record,
        stickersBefore,
        mistakes: [...mistakes.values()].map((m) => ({ id: m.fact.id, text: questionText(m) })),
      },
      { replace: true }
    );
  }

  function onKey(e) {
    if (!sheet.classList.contains('hidden')) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        closeSheet();
      }
      return;
    }
    if (mode.input === 'keypad') {
      if (/^[0-9]$/.test(e.key)) onDigit(e.key);
      else if (e.key === 'Backspace') onDelete();
      else if (e.key === 'Enter') onSubmit();
    } else if (mode.input === 'choices' && /^[1-4]$/.test(e.key)) {
      answerZone.querySelectorAll('.choice')[Number(e.key) - 1]?.click();
    } else if (mode.input === 'truefalse') {
      if (e.key.toLowerCase() === 'v') answerZone.querySelector('.tf-yes')?.click();
      if (e.key.toLowerCase() === 'f') answerZone.querySelector('.tf-no')?.click();
    }
  }
  document.addEventListener('keydown', onKey);

  // Démarrage : compte à rebours pour le chrono, direct sinon.
  if (timed) {
    updateTop();
    const cd = h('div', { class: 'countdown' });
    el.append(cd);
    let n = 3;
    const step = () => {
      if (finished) return;
      if (n > 0) {
        cd.replaceChildren(h('span', { class: 'cd-num' }, String(n)));
        sound.tick();
        n--;
        pending = setTimeout(step, 800);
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
    step();
  } else next();

  return {
    el,
    destroy() {
      finished = true;
      clearInterval(timer);
      clearTimeout(pending);
      stopSpeaking();
      document.removeEventListener('keydown', onKey);
    },
  };
}
