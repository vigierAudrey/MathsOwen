import { h } from '../ui/dom.js';
import { getState } from '../core/store.js';
import { go } from '../core/router.js';
import { operations, comingSoon, enabledSkills, factsFor } from '../operations/index.js';
import { masteryOf } from '../core/srs.js';
import { mascot, starPill, levelBadge, parentGate } from '../ui/components.js';
import { pick } from '../core/util.js';
import { adventureCard } from '../adventure/homeCard.js';

const GREETINGS = [
  'On fait des maths ?',
  'Prêt pour une mission calcul ?',
  'Tu viens jouer avec les nombres ?',
  'Allez, on gagne des étoiles !',
];

export default function home() {
  const st = getState();
  const name = st.settings.childName;

  const opCard = (op) => {
    const skills = enabledSkills(op, st);
    const m = masteryOf(st, factsFor(op, skills.map((s) => s.id)));
    return h(
      'button',
      { class: `op-card theme-${op.id}`, onclick: () => go('op', { opId: op.id }) },
      h('span', { class: 'op-emoji' }, op.symbol),
      h('span', { class: 'op-name' }, op.name),
      h('span', { class: 'op-line' }, op.mascotLine),
      h('span', { class: 'bar small light' }, h('span', { class: 'bar-fill', style: { width: `${Math.round(m * 100)}%` } }))
    );
  };

  return h(
    'div',
    { class: 'screen home' },
    h(
      'div',
      { class: 'topbar' },
      starPill(),
      h('button', { class: 'parent-link', onclick: () => parentGate(() => go('parent')) }, '👤 Parents')
    ),
    mascot(h('span', {}, h('b', {}, `Salut ${name} !`), h('br'), pick(GREETINGS)), { size: 'big' }),
    levelBadge(),
    adventureCard(),
    h(
      'div',
      { class: 'op-cards' },
      operations.map(opCard),
      comingSoon.map((c) =>
        h('div', { class: 'op-card soon', 'aria-disabled': 'true' }, h('span', { class: 'op-emoji' }, c.emoji), h('span', { class: 'op-name' }, c.name), h('span', { class: 'op-line' }, '🔒 Bientôt !'))
      )
    ),
    h('button', { class: 'btn big trophies', onclick: () => go('rewards') }, '🏆 Mes trophées et autocollants')
  );
}
