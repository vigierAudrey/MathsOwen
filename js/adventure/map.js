// La carte de l'aventure : un chemin de monde en monde. Chaque étape réussie débloque la suivante ;
// Pilou 🦉 attend sur l'étape en cours, suivi des amis déjà libérés. Un gardien au bout de chaque monde.

import { h, svgBlock } from '../ui/dom.js';
import { getState, save } from '../core/store.js';
import { go } from '../core/router.js';
import { header, mascot } from '../ui/components.js';
import { sound } from '../ui/sound.js';
import { speak } from '../ui/speech.js';
import { confetti } from '../ui/confetti.js';
import { WORLDS, STEPS, KIND_INFO } from './worlds.js';
import { adv, stepStars, currentIndex, goalText, worldFreed, worldCrown, freedFriends, totalStars } from './progress.js';

const XS = [24, 68, 36, 76, 30, 62]; // positions horizontales (%) des étapes, en zigzag
const GAP = 112; // espace vertical entre deux étapes (px)
const TOP = 84;

export const starsRow = (n, cls = 'adv-stars') => h('div', { class: cls }, [1, 2, 3].map((i) => h('span', { class: i <= n ? 'on' : '' }, '⭐')));

export default function adventureMap() {
  const st = getState();
  const a = adv(st);
  const cur = currentIndex(st);
  const justUnlocked = cur > (a.seen || 0) && cur > 0;
  const friends = freedFriends(st);
  const el = h('div', { class: 'screen adventure' }, header('Mon aventure'));
  let curNode = null;

  const sheet = h('div', { class: 'sheet hidden', onclick: (e) => e.target === sheet && sheet.classList.add('hidden') });

  function openStep(step, idx, world) {
    if (idx > cur) {
      sound.ko();
      speak('Cette étape est encore fermée. Réussis d’abord celle où Pilou t’attend !');
      return;
    }
    sound.tap();
    const stars = stepStars(st, step.id);
    const isBoss = step.kind === 'boss';
    sheet.replaceChildren(
      h(
        'div',
        { class: 'sheet-inner center' },
        h('div', { class: 'adv-sheet-emoji' }, step.emoji),
        h('h2', {}, step.label),
        isBoss
          ? h('p', { class: 'adv-goal' }, `${world.guardian.name} a capturé ${world.friend.emoji} ${world.friend.name} ! Viens à son secours !`)
          : h('p', { class: 'adv-how' }, `${KIND_INFO[step.kind].how}`),
        h('p', { class: 'adv-goal' }, `🎯 ${goalText(step)}`),
        stars ? starsRow(stars) : null,
        h(
          'div',
          { class: 'row' },
          h('button', { class: 'btn ghost', onclick: () => sheet.classList.add('hidden') }, 'Plus tard'),
          h('button', { class: 'btn adv-go', onclick: () => go('quest', { stepId: step.id }) }, stars ? '🔁 Rejouer' : 'C’est parti ! ▶')
        )
      )
    );
    sheet.classList.remove('hidden');
    speak(`${step.label}. ${goalText(step)}.`);
  }

  let offset = 0;
  const worlds = WORLDS.map((w, wi) => {
    const first = offset;
    offset += w.steps.length;
    const reached = cur >= first;
    const freed = worldFreed(st, w);
    const crown = worldCrown(st, w);
    const doneCount = w.steps.filter((s) => stepStars(st, s.id)).length;
    const height = TOP + (w.steps.length - 1) * GAP + 76;
    const pts = w.steps.map((_, i) => `${XS[i % XS.length]},${TOP + i * GAP}`).join(' ');
    const path = svgBlock(
      `<svg viewBox="0 0 100 ${height}" preserveAspectRatio="none" width="100%" height="${height}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 14" vector-effect="non-scaling-stroke"/></svg>`,
      'adv-path'
    );
    const nodes = w.steps.map((step, i) => {
      const idx = first + i;
      const stars = stepStars(st, step.id);
      const state = stars ? 'done' : idx === cur ? 'current' : 'locked';
      const isBoss = step.kind === 'boss';
      const icon = state === 'locked' ? (isBoss ? w.guardian.emoji : '🔒') : isBoss && stars ? w.friend.emoji : step.emoji;
      const node = h(
        'button',
        {
          class: `adv-node ${state}${isBoss ? ' boss' : ''}${state === 'current' && justUnlocked ? ' fresh' : ''}`,
          style: { left: `${XS[i % XS.length]}%`, top: `${TOP + i * GAP}px` },
          'aria-label': `${step.label}${state === 'locked' ? ' (fermé)' : ''}`,
          onclick: () => openStep(step, idx, w),
        },
        state === 'current'
          ? h('span', { class: 'adv-pilou' }, h('span', { class: 'adv-owl' }, '🦉'), friends.slice(-3).map((f) => h('span', { class: 'adv-friend' }, f.emoji)))
          : null,
        h('span', { class: 'adv-circle' }, icon),
        h('span', { class: 'adv-label' }, step.label),
        stars ? h('span', { class: 'adv-node-stars' }, '⭐'.repeat(stars)) : null
      );
      if (state === 'current') curNode = node;
      return node;
    });
    return h(
      'section',
      { class: `adv-world world-${w.id}${reached ? '' : ' far'}` },
      h(
        'div',
        { class: 'adv-head' },
        h('span', { class: 'adv-world-emoji' }, w.emoji),
        h('span', { class: 'adv-title' }, h('b', {}, `${wi + 1}. ${w.name}`), h('small', {}, reached ? w.intro : '🔒 Termine le monde d’avant pour venir ici !')),
        h('span', { class: 'adv-count' }, crown ? '👑' : freed ? w.friend.emoji : `${doneCount}/${w.steps.length}`)
      ),
      h('div', { class: 'adv-map', style: { height: `${height}px` } }, path, nodes)
    );
  });

  const finished = cur >= STEPS.length;
  const total = totalStars(st);
  const line = finished
    ? 'Tu as libéré tous mes amis ! Merci ! Rejoue les étapes pour gagner les couronnes d’or 👑.'
    : cur === 0
      ? 'Oh non ! Le roi Zorglub a capturé mes amis. Tu m’aides à les libérer ? Touche l’étape où je t’attends !'
      : justUnlocked
        ? 'Bravo ! Une nouvelle étape est ouverte ! On continue ?'
        : 'On continue l’aventure ? Je t’attends sur la prochaine étape !';

  el.append(
    mascot(line, { mood: justUnlocked || finished ? 'wow' : 'happy' }),
    h(
      'div',
      { class: 'adv-progress' },
      h('span', {}, `🗺️ ${Math.min(cur + 1, STEPS.length)} / ${STEPS.length}`),
      h('span', { class: 'bar small' }, h('span', { class: 'bar-fill adv-fill', style: { width: `${Math.round((cur / STEPS.length) * 100)}%` } })),
      h('span', {}, `⭐ ${total} / ${STEPS.length * 3}`)
    ),
    h(
      'button',
      { class: 'adv-bag-btn', onclick: () => go('treasures') },
      h('span', { class: 'adv-bag-emoji' }, '🎒'),
      h('span', { class: 'adv-bag-txt' }, h('b', {}, 'Mon sac d’aventurier'), h('small', {}, friends.length ? `${friends.length} ami${friends.length > 1 ? 's' : ''} libéré${friends.length > 1 ? 's' : ''} sur ${WORLDS.length}` : 'Libère les amis de Pilou !')),
      h('span', { class: 'adv-bag-friends' }, WORLDS.map((w) => h('span', { class: worldFreed(st, w) ? '' : 'off' }, worldFreed(st, w) ? w.friend.emoji : '❔')))
    ),
    ...worlds,
    sheet
  );

  if (justUnlocked) {
    a.seen = cur;
    save();
    setTimeout(() => sound.combo(), 350);
  } else if ((a.seen || 0) < cur) {
    a.seen = cur;
    save();
  }
  // On amène l'étape en cours à l'écran.
  if (curNode) requestAnimationFrame(() => setTimeout(() => curNode.scrollIntoView({ block: 'center', behavior: 'smooth' }), 150));
  if (justUnlocked && cur % 6 === 0 && cur < STEPS.length) setTimeout(confetti, 600); // nouveau monde
  return el;
}
