import { h } from '../ui/dom.js';
import { getState } from '../core/store.js';
import { go, back } from '../core/router.js';
import { MODES } from '../modes.js';
import { STICKERS, unlockedCount } from '../core/rewards.js';
import { mascot } from '../ui/components.js';
import { confetti } from '../ui/confetti.js';
import { sound } from '../ui/sound.js';

export default function results(p) {
  const st = getState();
  const mode = MODES[p.mode];
  const name = st.settings.childName;
  const pct = p.asked ? p.correct / p.asked : 0;

  let rating;
  if (mode.timed) rating = p.record?.isNew ? 3 : p.correct >= 10 ? 2 : 1;
  else rating = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : 1;

  const titles = { 3: `Champion, ${name} ! 🏆`, 2: 'Très bien joué ! 👏', 1: 'Bien essayé, continue ! 💪' };
  const newStickers = STICKERS.slice(p.stickersBefore, unlockedCount(st.stars));

  const score = mode.timed
    ? h('div', { class: 'score-big' }, `${p.correct} bonne${p.correct > 1 ? 's' : ''} réponse${p.correct > 1 ? 's' : ''} en ${st.settings.chronoSeconds} s !`)
    : h('div', { class: 'score-big' }, `${p.correct} / ${p.asked}`);

  const recordEl = p.record
    ? p.record.isNew && p.record.value > 0
      ? h('div', { class: 'record new' }, `🎉 NOUVEAU RECORD ! (+5 ⭐)`)
      : h('div', { class: 'record' }, `Ton record : ${p.record.prev}. Tu peux le battre !`)
    : null;

  const replay = () => go('session', { opId: p.opId, skillIds: p.skillIds, mode: p.mode, factIds: p.factIds }, { replace: true });
  const replayMistakes = () =>
    go('session', { opId: p.opId, skillIds: p.skillIds, mode: 'quiz', factIds: p.mistakes.map((m) => m.id) }, { replace: true });

  const el = h(
    'div',
    { class: `screen results theme-${p.opId}` },
    h('div', { class: 'big-stars' }, [1, 2, 3].map((i) => h('span', { class: 'big-star' + (i <= rating ? ' on' : ''), style: { animationDelay: `${i * 180}ms` } }, '⭐'))),
    h('h1', { class: 'results-title' }, titles[rating]),
    score,
    recordEl,
    h('div', { class: 'earned' }, `+${p.earned} ⭐ gagnée${p.earned > 1 ? 's' : ''}`, p.bestStreak >= 3 ? `  ·  🔥 meilleure série : ${p.bestStreak}` : ''),
    newStickers.length
      ? h('div', { class: 'new-stickers' }, h('div', {}, 'Nouvel autocollant !'), h('div', { class: 'sticker-row' }, newStickers.map((s) => h('span', { class: 'sticker pop-in' }, s))))
      : null,
    p.mistakes.length
      ? h(
          'div',
          { class: 'panel mistakes' },
          h('h2', {}, '🧠 À retenir'),
          h('div', { class: 'mistake-list' }, p.mistakes.map((m) => h('span', { class: 'mistake' }, m.text)))
        )
      : mascot('Zéro erreur ! Tu es incroyable !', { mood: 'wow' }),
    h(
      'div',
      { class: 'col' },
      p.mistakes.length ? h('button', { class: 'btn big', onclick: replayMistakes }, '🎯 Rejouer mes erreurs') : null,
      h('button', { class: 'btn big' + (p.mistakes.length ? ' secondary' : ''), onclick: replay }, '🔁 Rejouer'),
      h('button', { class: 'btn ghost', onclick: () => back() }, '← Retour au menu')
    )
  );

  setTimeout(() => {
    if (rating === 3 || newStickers.length || p.record?.isNew) {
      sound.win();
      confetti();
    }
  }, 400);

  return el;
}
