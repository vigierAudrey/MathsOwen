// Espace parents : choix des tables / familles, réglages, suivi des progrès.

import { h } from '../ui/dom.js';
import { getState, update, save, resetProgress, exportData, importData } from '../core/store.js';
import { operations } from '../operations/index.js';
import { factStat, masteryOf } from '../core/srs.js';
import { MODES as BASE_MODES, GAMES } from '../modes.js';

const MODES = { ...BASE_MODES, ...GAMES };
import { header } from '../ui/components.js';

export default function parent() {
  const body = h('div', { class: 'parent-body' });
  const el = h('div', { class: 'screen parent' }, header('Espace parents', { right: null }), body);

  const section = (title, ...kids) => h('section', { class: 'panel' }, h('h2', {}, title), ...kids);

  const switchRow = (label, checked, onChange, note) =>
    h(
      'label',
      { class: 'switch-row' },
      h('span', {}, label, note ? h('small', {}, note) : null),
      h('input', { type: 'checkbox', class: 'switch', checked, onchange: (e) => onChange(e.target.checked) })
    );

  const selectRow = (label, value, values, fmt, onChange) =>
    h(
      'label',
      { class: 'switch-row' },
      h('span', {}, label),
      h('select', { onchange: (e) => onChange(Number(e.target.value)) }, values.map((v) => h('option', { value: v, selected: v === value }, fmt(v))))
    );

  function render() {
    const y = window.scrollY;
    const st = getState();
    const S = st.settings;

    const opSections = operations.map((op) => {
      const conf = S.ops[op.id];
      const toggleSkill = (id, on) =>
        update(() => {
          conf.skills = on ? [...new Set([...conf.skills, id])] : conf.skills.filter((x) => x !== id);
        });

      const skillsEl =
        op.skillLayout === 'chips'
          ? h(
              'div',
              { class: 'chips' },
              op.skills.map((s) =>
                h(
                  'button',
                  {
                    class: 'chip' + (conf.skills.includes(s.id) ? ' on' : ''),
                    'aria-pressed': String(conf.skills.includes(s.id)),
                    onclick: () => { toggleSkill(s.id, !conf.skills.includes(s.id)); render(); },
                  },
                  s.short || s.label
                )
              )
            )
          : h(
              'div',
              { class: 'skill-list' },
              op.skills.map((s) =>
                switchRow(`${s.emoji} ${s.label}`, conf.skills.includes(s.id), (on) => toggleSkill(s.id, on), s.parentInfo)
              )
            );

      const sec = section(
        `${op.symbol} ${op.name}`,
        h('p', { class: 'muted' }, op.skillLayout === 'chips' ? 'Cochez les tables à travailler :' : 'Familles de calcul (dans l’ordre conseillé) :'),
        skillsEl,
        h(
          'div',
          { class: 'row left' },
          h('button', { class: 'btn small ghost', onclick: () => { update(() => (conf.skills = op.skills.map((s) => s.id))); render(); } }, 'Tout'),
          h('button', { class: 'btn small ghost', onclick: () => { update(() => (conf.skills = [])); render(); } }, 'Rien')
        ),
        (op.options || []).map((o) => switchRow(o.label, !!conf.options[o.id], (v) => update(() => (conf.options[o.id] = v))))
      );
      sec.classList.add(`theme-${op.id}`);
      return sec;
    });

    const progressSections = operations.map((op) => {
      const rows = op.skills
        .filter((s) => S.ops[op.id].skills.includes(s.id) || s.facts.some((f) => factStat(st, f.id).seen))
        .map((s) =>
          h(
            'div',
            { class: 'heat-row' },
            h('div', { class: 'heat-label' }, s.short || s.label, h('small', {}, ` ${Math.round(masteryOf(st, s.facts) * 100)} %`)),
            h(
              'div',
              { class: 'heat-cells' },
              s.facts.map((f) => {
                const fs = factStat(st, f.id);
                return h(
                  'span',
                  { class: `heat b${fs.box}`, title: `${f.a} ${op.symbol} ${f.b} = ${f.c} — ${fs.ok} ✓ / ${fs.ko} ✗` },
                  f.label || ''
                );
              })
            )
          )
        );
      const hard = op.skills
        .flatMap((s) => s.facts)
        .filter((f, i, arr) => arr.findIndex((x) => x.id === f.id) === i)
        .map((f) => ({ f, s: factStat(st, f.id) }))
        .filter((x) => x.s.ko > 0)
        .sort((a, b) => b.s.ko - a.s.ko || a.s.box - b.s.box)
        .slice(0, 8);
      return h(
        'div',
        { class: 'progress-op' },
        h('h3', {}, `${op.symbol} ${op.name}`),
        rows.length ? rows : h('p', { class: 'muted' }, 'Pas encore de données.'),
        hard.length
          ? h('div', {}, h('h4', {}, 'Les plus difficiles'), h('div', { class: 'mistake-list' }, hard.map((x) => h('span', { class: 'mistake' }, `${x.f.a} ${op.symbol} ${x.f.b} = ${x.f.c}`, h('small', {}, ` ✗${x.s.ko}`)))))
          : null
      );
    });

    const history = st.history.slice(0, 10).map((s) => {
      const op = operations.find((o) => o.id === s.op);
      const d = new Date(s.t);
      return h(
        'div',
        { class: 'record-row' },
        h('span', {}, `${d.toLocaleDateString('fr-FR')} ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · ${op?.symbol || ''} ${MODES[s.mode]?.label || s.mode}`),
        h('b', {}, MODES[s.mode]?.timed ? `${s.correct} ✓` : `${s.correct}/${s.asked}`)
      );
    });

    const fileInput = h('input', {
      type: 'file',
      accept: 'application/json,.json',
      class: 'hidden',
      onchange: async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          importData(await file.text());
          alert('Sauvegarde importée ✔');
          render();
        } catch {
          alert('Ce fichier n’est pas une sauvegarde valide.');
        }
      },
    });

    body.replaceChildren(
      section(
        '👦 Enfant',
        h(
          'label',
          { class: 'switch-row' },
          h('span', {}, 'Prénom'),
          h('input', {
            type: 'text',
            value: S.childName,
            maxlength: 20,
            class: 'text-input',
            onchange: (e) => update(() => (S.childName = e.target.value.trim() || 'Owen')),
          })
        )
      ),
      ...opSections,
      section(
        '⚙️ Séances',
        selectRow('Questions par séance', S.questionsPerSession, [5, 10, 15, 20], (v) => `${v}`, (v) => update(() => (S.questionsPerSession = v))),
        selectRow('Durée du défi chrono', S.chronoSeconds, [30, 60, 90, 120], (v) => `${v} s`, (v) => update(() => (S.chronoSeconds = v))),
        switchRow('🔈 Sons', S.sound, (v) => update(() => (S.sound = v))),
        switchRow('🗣️ Lire les calculs à voix haute', S.speech, (v) => update(() => (S.speech = v)), 'Aide la mémoire auditive (selon l’appareil).')
      ),
      section(
        '📊 Progrès',
        h('div', { class: 'legend' }, ['Jamais vu', 'À revoir', 'En cours', 'Presque', 'Su', 'Très bien su'].map((t, i) => h('span', {}, h('i', { class: `heat b${i}` }), t))),
        ...progressSections,
        h('h3', {}, 'Dernières séances'),
        history.length ? history : h('p', { class: 'muted' }, 'Aucune séance pour le moment.')
      ),
      section(
        '💾 Données',
        h('p', { class: 'muted' }, 'Les progrès sont enregistrés sur cet appareil. Exportez-les pour les transférer sur un autre.'),
        h(
          'div',
          { class: 'row left wrap' },
          h(
            'button',
            {
              class: 'btn small',
              onclick: () => {
                const blob = new Blob([exportData()], { type: 'application/json' });
                const a = h('a', { href: URL.createObjectURL(blob), download: `maths-owen-${new Date().toISOString().slice(0, 10)}.json` });
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              },
            },
            '⬇️ Exporter'
          ),
          h('button', { class: 'btn small ghost', onclick: () => fileInput.click() }, '⬆️ Importer'),
          h(
            'button',
            {
              class: 'btn small danger',
              onclick: () => {
                if (confirm('Effacer tous les progrès, étoiles et records ? (Les réglages sont conservés.)')) {
                  resetProgress();
                  render();
                }
              },
            },
            '🗑️ Tout effacer'
          ),
          fileInput
        )
      )
    );
    save();
    window.scrollTo(0, y);
  }

  render();
  return el;
}
