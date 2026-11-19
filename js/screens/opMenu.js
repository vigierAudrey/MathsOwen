// Menu d'une opération : l'enfant choisit ce qu'il travaille (parmi ce que
// le parent a coché) puis un mode de jeu.

import { h } from '../ui/dom.js';
import { getState } from '../core/store.js';
import { go } from '../core/router.js';
import { getOp, enabledSkills } from '../operations/index.js';
import { masteryOf, medal } from '../core/srs.js';
import { MODES, MODE_ORDER, GAMES, GAME_ORDER } from '../modes.js';
import { header, mascot } from '../ui/components.js';

const selections = {}; // mémorise le choix de l'enfant pendant la visite

export default function opMenu({ opId }) {
  const op = getOp(opId);
  const st = getState();
  const enabled = enabledSkills(op, st);
  const el = h('div', { class: `screen op-menu theme-${opId}` }, header(op.name));

  if (!enabled.length) {
    el.append(mascot('Demande à un parent de choisir ce que tu vas travailler ! 👤', { mood: 'think' }));
    return el;
  }

  let sel = new Set([...(selections[opId] || [])].filter((id) => enabled.some((s) => s.id === id)));
  if (!sel.size) sel = new Set(enabled.map((s) => s.id));
  selections[opId] = sel;

  const chips = h('div', { class: 'chips' });
  const renderChips = () => {
    chips.replaceChildren(
      ...enabled.map((s) => {
        const md = medal(masteryOf(st, s.facts));
        return h(
          'button',
          {
            class: 'chip' + (sel.has(s.id) ? ' on' : ''),
            'aria-pressed': String(sel.has(s.id)),
            onclick: () => {
              if (sel.has(s.id)) {
                if (sel.size > 1) sel.delete(s.id);
              } else sel.add(s.id);
              renderChips();
            },
          },
          `${s.emoji} ${s.short || s.label}`,
          md ? h('span', { class: 'chip-medal' }, md) : null
        );
      })
    );
    if (enabled.length > 2) {
      chips.append(
        h('button', { class: 'chip all', onclick: () => { sel = new Set(enabled.map((s) => s.id)); selections[opId] = sel; renderChips(); } }, '✨ Tout')
      );
    }
  };
  renderChips();

  const params = () => ({ opId, skillIds: enabled.filter((s) => sel.has(s.id)).map((s) => s.id) });
  const games = GAME_ORDER.filter((g) => !op.games || op.games.includes(g)).map((id) => GAMES[id]);
  const gameGrid = h(
    'div',
    { class: 'game-grid' },
    games.map((g) =>
      h(
        'button',
        { class: `game-card game-${g.id}`, onclick: () => go(g.screen, params()) },
        h('span', { class: 'game-emoji' }, g.emoji),
        h('span', { class: 'game-txt' }, h('b', {}, g.label), h('small', {}, g.desc))
      )
    )
  );

  const modes = MODE_ORDER.filter((m) => !op.modes || op.modes.includes(m)).map((id) => MODES[id]);
  const grid = h(
    'div',
    { class: 'mode-grid' },
    modes.map((m) =>
      h(
        'button',
        {
          class: `mode-card mode-${m.id}`,
          onclick: () => {
            if (m.screen) go(m.screen, params());
            else go('session', { ...params(), mode: m.id });
          },
        },
        h('span', { class: 'mode-emoji' }, m.emoji),
        h('span', { class: 'mode-label' }, m.label),
        h('span', { class: 'mode-desc' }, m.desc)
      )
    )
  );

  el.append(h('h2', { class: 'section-title' }, 'Je travaille…'), chips, h('h2', { class: 'section-title' }, 'Je m’entraîne…'), grid, h('h2', { class: 'section-title' }, '🕹️ Les jeux'), gameGrid);
  return el;
}
