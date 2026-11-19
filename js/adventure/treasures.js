// Mon sac d'aventurier : les amis libérés (un par monde), les couronnes d'or (3 étoiles partout
// dans un monde) et les mondes visités. Tout ce qui se débloque dans l'aventure se retrouve ici.

import { h } from '../ui/dom.js';
import { getState } from '../core/store.js';
import { header, mascot } from '../ui/components.js';
import { speak } from '../ui/speech.js';
import { sound } from '../ui/sound.js';
import { WORLDS, STEPS } from './worlds.js';
import { worldFreed, worldCrown, freedFriends, totalStars, currentIndex, stepStars } from './progress.js';

export default function treasures() {
  const st = getState();
  const friends = freedFriends(st);
  const crowns = WORLDS.filter((w) => worldCrown(st, w)).length;
  const cur = currentIndex(st);

  const friendCard = (w) => {
    const freed = worldFreed(st, w);
    const reached = cur >= STEPS.findIndex((s) => s.world === w.id);
    return h(
      'button',
      {
        class: 'adv-friend-card' + (freed ? ' freed' : ''),
        onclick: () => {
          sound.tap();
          speak(freed ? `${w.friend.name}, libéré dans ${w.name} !` : `Bats ${w.guardian.name} pour libérer cet ami.`, { force: true });
        },
      },
      h('span', { class: 'adv-friend-emoji' }, freed ? w.friend.emoji : '❔'),
      h('b', {}, freed ? w.friend.name : '???'),
      h('small', {}, freed ? `${w.emoji} ${w.name}` : reached ? `Gardé par ${w.guardian.emoji} ${w.guardian.name}` : `🔒 ${w.emoji} Monde ${WORLDS.indexOf(w) + 1}`)
    );
  };

  const crownRow = (w) => {
    const got = w.steps.reduce((n, s) => n + stepStars(st, s.id), 0);
    const max = w.steps.length * 3;
    return h(
      'div',
      { class: 'adv-crown-row' },
      h('span', { class: 'adv-crown' + (worldCrown(st, w) ? ' on' : '') }, '👑'),
      h('span', { class: 'adv-crown-name' }, `${w.emoji} ${w.name}`),
      h('span', { class: 'bar small' }, h('span', { class: 'bar-fill star', style: { width: `${Math.round((got / max) * 100)}%` } })),
      h('b', {}, `${got}/${max} ⭐`)
    );
  };

  const line = friends.length === WORLDS.length
    ? 'Tous mes amis sont libres ! Tu es un héros ! 🦸'
    : friends.length
      ? `Merci ! Déjà ${friends.length} ami${friends.length > 1 ? 's' : ''} sauvé${friends.length > 1 ? 's' : ''}. On continue ?`
      : 'Mes amis sont prisonniers… Bats les gardiens pour les ramener !';

  return h(
    'div',
    { class: 'screen adv-treasures' },
    header('Mon sac d’aventurier'),
    mascot(line, { mood: friends.length ? 'wow' : 'think' }),
    h(
      'div',
      { class: 'adv-team' },
      h('span', { class: 'adv-team-owl' }, '🦉'),
      friends.map((f, i) => h('span', { class: 'adv-team-friend', style: { animationDelay: `${i * 0.2}s` } }, f.emoji))
    ),
    h(
      'div',
      { class: 'panel' },
      h('h2', {}, `🐾 Les amis de Pilou (${friends.length}/${WORLDS.length})`),
      h('div', { class: 'adv-friend-grid' }, WORLDS.map(friendCard))
    ),
    h(
      'div',
      { class: 'panel' },
      h('h2', {}, `👑 Les couronnes d’or (${crowns}/${WORLDS.length})`),
      h('p', { class: 'muted' }, 'Gagne 3 étoiles à toutes les étapes d’un monde.'),
      WORLDS.map(crownRow)
    ),
    h('div', { class: 'panel center-txt' }, h('h2', {}, `⭐ Étoiles de l’aventure : ${totalStars(st)} / ${STEPS.length * 3}`))
  );
}
