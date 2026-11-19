// "J'apprends" : voir la table / la famille, comprendre avec un visuel,
// puis jouer à cache-cache avec les résultats.

import { h, svgBlock } from '../ui/dom.js';
import { getOp } from '../operations/index.js';
import { header, factLine, mascot } from '../ui/components.js';
import { speak, speakList, speechAvailable, stopSpeaking } from '../ui/speech.js';
import { factStat, MASTERED } from '../core/srs.js';
import { getState } from '../core/store.js';
import { sound } from '../ui/sound.js';

export default function learn({ opId, skillIds }) {
  const op = getOp(opId);
  const skills = op.skills.filter((s) => skillIds.includes(s.id));
  let current = skills[0];
  let hideMode = false;
  let revealed = new Set();

  const chips = h('div', { class: 'chips' });
  const tip = h('div', { class: 'tip' });
  const toggle = h('div', { class: 'seg' });
  const grid = h('div', { class: 'learn-grid' });
  const sheet = h('div', { class: 'sheet hidden', onclick: (e) => e.target === sheet && closeSheet() });
  const tools = h('div', { class: 'row' });

  const toQ = (f) => ({ ...f, sym: op.symbol, hide: f.hide || (f.hideMix ? 'b' : 'c') });

  function render() {
    chips.replaceChildren(
      ...(skills.length > 1
        ? skills.map((s) =>
            h('button', { class: 'chip' + (s === current ? ' on' : ''), onclick: () => { current = s; revealed = new Set(); render(); } }, `${s.emoji} ${s.short || s.label}`)
          )
        : [])
    );
    tip.replaceChildren(mascot(current.tip, { mood: 'happy' }));
    toggle.replaceChildren(
      h('button', { class: !hideMode ? 'on' : '', onclick: () => { hideMode = false; render(); } }, '👀 Je regarde'),
      h('button', { class: hideMode ? 'on' : '', onclick: () => { hideMode = true; revealed = new Set(); render(); } }, '🙈 Cache-cache')
    );
    tools.replaceChildren(
      speechAvailable()
        ? h('button', { class: 'btn ghost', onclick: () => speakList(current.facts.map((f) => op.say(f.a, f.b, f.c))) }, '🔊 Écouter tout')
        : null
    );
    const st = getState();
    grid.replaceChildren(
      ...current.facts.map((f) => {
        const q = toQ(f);
        const hidden = hideMode && !revealed.has(f.id);
        const known = factStat(st, f.id).box >= MASTERED;
        const parts = { a: f.a, b: f.b, c: f.c };
        const show = (k) => (hidden && q.hide === k ? h('span', { class: 'slot small' }, '?') : h('span', { class: q.hide === k ? 'hl' : '' }, String(parts[k])));
        return h(
          'button',
          {
            class: 'learn-card' + (hidden ? ' hidden-card' : '') + (known ? ' known' : ''),
            onclick: () => {
              if (hidden) {
                revealed.add(f.id);
                sound.flip();
                speak(op.say(f.a, f.b, f.c));
                render();
              } else openSheet(f);
            },
          },
          show('a'), ` ${op.symbol} `, show('b'), ' = ', show('c'),
          known ? h('span', { class: 'known-star' }, '⭐') : null
        );
      })
    );
  }

  function openSheet(f) {
    sheet.replaceChildren(
      h(
        'div',
        { class: 'sheet-inner' },
        h('div', { class: 'fact-big' }, factLine(toQ(f))),
        svgBlock(op.visual(f)),
        h('ul', { class: 'hints' }, op.hint(f).map((l) => h('li', {}, '💡 ', l))),
        h(
          'div',
          { class: 'row' },
          speechAvailable() ? h('button', { class: 'btn ghost', onclick: () => speak(op.say(f.a, f.b, f.c), { force: true }) }, '🔊 Écouter') : null,
          h('button', { class: 'btn', onclick: closeSheet }, 'Fermer')
        )
      )
    );
    sheet.classList.remove('hidden');
    speak(op.say(f.a, f.b, f.c));
  }
  function closeSheet() {
    sheet.classList.add('hidden');
    stopSpeaking();
  }

  render();
  const el = h('div', { class: `screen learn theme-${opId}` }, header('J’apprends'), chips, tip, toggle, grid, tools, sheet);
  return { el, destroy: stopSpeaking };
}
