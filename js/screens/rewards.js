import { h } from '../ui/dom.js';
import { getState } from '../core/store.js';
import { STICKERS, STARS_PER_STICKER, unlockedCount } from '../core/rewards.js';
import { operations, getOp } from '../operations/index.js';
import { masteryOf, medal } from '../core/srs.js';
import { header, levelBadge } from '../ui/components.js';
import { BOSSES } from './boss.js';

export default function rewards() {
  const st = getState();
  const unlocked = unlockedCount(st.stars);
  const toNext = STARS_PER_STICKER - (st.stars % STARS_PER_STICKER);

  const medals = operations.map((op) =>
    h(
      'div',
      { class: `panel theme-${op.id}` },
      h('h2', {}, `${op.symbol} ${op.name}`),
      h(
        'div',
        { class: 'medal-grid' },
        op.skills.map((s) => {
          const md = medal(masteryOf(st, s.facts));
          return h('div', { class: 'medal' + (md ? '' : ' none') }, h('span', { class: 'medal-icon' }, md || '⚪'), h('span', {}, s.short || s.label));
        })
      )
    )
  );

  const recordRows = Object.entries(st.records)
    .filter(([k]) => k.startsWith('chrono:'))
    .map(([k, v]) => {
      const [, opId, skills, secs] = k.split(':');
      const op = getOp(opId);
      if (!op) return null;
      const labels = skills.split(',').map((id) => op.skills.find((s) => s.id === id)?.short || op.skills.find((s) => s.id === id)?.label).filter(Boolean);
      return h('div', { class: 'record-row' }, h('span', {}, `⏱️ ${op.symbol} ${labels.join(', ')} (${secs} s)`), h('b', {}, `${v}`));
    })
    .filter(Boolean);

  // Records des jeux d'arcade.
  const GAME_REC = {
    bubbles: (v) => ['🫧 Les bulles', `${v} / 10`],
    hunt: (v) => ['🎯 Chasse au nombre', `${v} / 6`],
    moles: (v, secs) => [`🐹 Les taupes (${secs} s)`, `${v}`],
    boss: (v) => ['👾 Boss vaincus', `${v} / ${BOSSES.length} ${BOSSES.slice(0, v).map((b) => b.emoji).join('')}`],
  };
  for (const [k, v] of Object.entries(st.records)) {
    const [game, opId, secs] = k.split(':');
    const op = getOp(opId);
    if (!GAME_REC[game] || !op || !v) continue;
    const [label, value] = GAME_REC[game](v, secs);
    recordRows.push(h('div', { class: 'record-row' }, h('span', {}, `${op.symbol} ${label}`), h('b', {}, value)));
  }

  return h(
    'div',
    { class: 'screen rewards' },
    header('Mes trophées'),
    levelBadge(),
    h(
      'div',
      { class: 'panel' },
      h('h2', {}, `🎁 Mes autocollants (${unlocked}/${STICKERS.length})`),
      unlocked < STICKERS.length ? h('p', { class: 'muted' }, `Encore ${toNext} ⭐ pour le prochain !`) : h('p', {}, 'Tu les as tous ! 🎉'),
      h('div', { class: 'sticker-grid' }, STICKERS.map((s, i) => h('div', { class: 'sticker' + (i < unlocked ? '' : ' locked') }, i < unlocked ? s : '?')))
    ),
    h('h2', { class: 'section-title' }, '🏅 Mes médailles'),
    medals,
    recordRows.length ? h('div', { class: 'panel' }, h('h2', {}, '🚀 Mes records'), recordRows) : null
  );
}
