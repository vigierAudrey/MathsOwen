// Additions : organisées en "familles" de calcul mental, dans l'ordre
// pédagogique conseillé (CP → CE1 → CE2).
// Chaque famille correspond à une stratégie à automatiser.

import { range, uniqBy } from '../core/util.js';
import { tenFrames, baseTen } from '../ui/visuals.js';

const fact = (skill, a, b, extra = {}) => ({
  id: `add:${Math.max(a, b)}+${Math.min(a, b)}`, // id commun : 3+7 et 7+3 partagent le même progrès
  skill,
  a,
  b,
  c: a + b,
  ...extra,
});

const skill = (def) => ({ ...def, facts: uniqBy(def.facts, (f) => f.id) });

const SKILLS = [
  skill({
    id: 'plus12',
    label: '+1 et +2',
    emoji: '🐾',
    tip: 'Pour ajouter 1 ou 2, pars du plus grand nombre et avance d’un ou deux petits pas.',
    parentInfo: 'Surcomptage : la base du calcul mental.',
    facts: range(1, 18).flatMap((a) => [fact('plus12', a, 1), fact('plus12', a, 2)]),
  }),
  skill({
    id: 'bonds10',
    label: 'Les amoureux de 10',
    emoji: '💕',
    tip: 'Les amoureux de 10 vont toujours ensemble : 1 et 9, 2 et 8, 3 et 7, 4 et 6, 5 et 5.',
    parentInfo: 'Compléments à 10 : LE réflexe le plus utile (sert à passer la dizaine).',
    facts: range(0, 5).map((b) => fact('bonds10', 10 - b, b, { hideMix: 0.5 })),
  }),
  skill({
    id: 'doubles',
    label: 'Les doubles',
    emoji: '👯',
    tip: 'Un double, c’est un nombre ajouté à lui-même : 4 + 4 = 8.',
    parentInfo: 'Doubles de 1 à 10 : points d’appui pour beaucoup d’autres calculs.',
    facts: range(1, 10).map((n) => fact('doubles', n, n)),
  }),
  skill({
    id: 'within10',
    label: 'Jusqu’à 10',
    emoji: '🖐️',
    tip: 'Pars toujours du plus grand nombre, puis avance.',
    parentInfo: 'Toutes les additions dont le résultat ne dépasse pas 10.',
    facts: range(1, 9).flatMap((a) => range(1, Math.min(a, 10 - a)).map((b) => fact('within10', a, b))),
  }),
  skill({
    id: 'nearDoubles',
    label: 'Presque des doubles',
    emoji: '🤏',
    tip: '6 + 7, c’est le double de 6… plus 1 !',
    parentInfo: 'n + (n+1) : on s’appuie sur les doubles.',
    facts: range(1, 9).map((n) => fact('nearDoubles', n + 1, n)),
  }),
  skill({
    id: 'plus10',
    label: '+10',
    emoji: '🚀',
    tip: 'Ajouter 10, c’est avancer d’une dizaine : le chiffre des unités ne bouge pas !',
    parentInfo: 'Comprendre la numération : 23 + 10 = 33.',
    facts: range(1, 29).map((n) => fact('plus10', n, 10)),
  }),
  skill({
    id: 'crossTen',
    label: 'Passer la dizaine',
    emoji: '🌉',
    tip: 'Complète d’abord à 10, puis ajoute ce qui reste : 8 + 5 = 8 + 2 + 3 = 13.',
    parentInfo: 'Additions avec retenue (8 + 5) via les compléments à 10.',
    facts: range(2, 9).flatMap((a) => range(2, a).filter((b) => a + b > 10).map((b) => fact('crossTen', a, b))),
  }),
  skill({
    id: 'plus9',
    label: '+9 malin',
    emoji: '🎩',
    tip: 'Ajouter 9, c’est ajouter 10… puis enlever 1.',
    parentInfo: 'Stratégie +10 −1.',
    facts: range(1, 20).map((n) => fact('plus9', n, 9)),
  }),
  skill({
    id: 'tens',
    label: 'Les dizaines',
    emoji: '🧱',
    tip: '3 dizaines + 4 dizaines = 7 dizaines. Donc 30 + 40 = 70.',
    parentInfo: 'Dizaines entières (30 + 40).',
    facts: range(1, 9).flatMap((a) => range(1, Math.min(a, 10 - a)).map((b) => fact('tens', a * 10, b * 10))),
  }),
  skill({
    id: 'toNextTen',
    label: 'Jusqu’à la dizaine',
    emoji: '🎯',
    tip: 'Combien manque-t-il pour arriver à la dizaine ? 27 + 3 = 30.',
    parentInfo: 'Compléments à la dizaine supérieure (27 + ? = 30).',
    facts: range(11, 49)
      .filter((n) => n % 10)
      .map((n) => fact('toNextTen', n, 10 - (n % 10), { hide: 'b', noSwap: true })),
  }),
];

function countOn(from, steps) {
  return range(1, steps).map((i) => from + i).join(', ');
}

function hint(f) {
  const big = Math.max(f.a, f.b);
  const small = Math.min(f.a, f.b);
  const c = f.c;
  switch (f.skill) {
    case 'plus12':
      return [`Pars de ${big} et avance de ${small} : ${countOn(big, small)}.`];
    case 'bonds10':
      return [`${big} et ${small} sont des amoureux de 10 💕 : ensemble, ils font 10.`];
    case 'doubles':
      return [`Le double de ${f.a}, c’est ${c}.`, f.a <= 5 ? `Montre ${f.a} doigts sur chaque main : ça fait ${c} !` : null].filter(Boolean);
    case 'nearDoubles':
      return [`${small} + ${small} = ${small * 2} (un double).`, `Plus 1 → ${c}.`];
    case 'plus10':
      return [`+10, c’est une dizaine de plus.`, `${f.a} → ${c} : les unités ne bougent pas.`];
    case 'plus9':
      return [`+9, c’est +10 puis −1.`, `${f.a} + 10 = ${f.a + 10}, puis −1 = ${c}.`];
    case 'crossTen': {
      const need = 10 - big;
      return [`D’abord ${big} + ${need} = 10.`, `Il reste ${small - need}, donc 10 + ${small - need} = ${c}.`];
    }
    case 'tens':
      return [`${f.a / 10} dizaines + ${f.b / 10} dizaines = ${c / 10} dizaines.`, `Donc ${f.a} + ${f.b} = ${c}.`];
    case 'toNextTen':
      return [`De ${f.a} jusqu’à ${c}, il manque ${f.b}.`, `Pense aux amoureux de 10 : ${f.a % 10} et ${f.b} !`];
    default: // within10
      if (c === 10) return [`${big} et ${small} sont des amoureux de 10 💕.`];
      if (f.a === f.b) return [`C’est un double : ${f.a} + ${f.a} = ${c}.`];
      if (big - small === 1) return [`Presque un double : ${small} + ${small} = ${small * 2}, plus 1 → ${c}.`];
      return [`Pars du plus grand, ${big}, et avance de ${small}${small <= 4 ? ` : ${countOn(big, small)}` : ''}.`];
  }
}

export default {
  id: 'add',
  name: 'Additions',
  symbol: '+',
  emoji: '➕',
  mascotLine: 'Deviens un as du calcul mental !',
  minValue: 0,
  skillLayout: 'list',
  skills: SKILLS,
  defaultSkills: ['plus12', 'bonds10', 'doubles', 'within10'],
  options: [{ id: 'swap', label: 'Mélanger l’ordre (3 + 7 ou 7 + 3)', default: true }],
  hint,
  visual: (f) => (f.a <= 10 && f.b <= 10 && f.c <= 20 ? tenFrames(f.a, f.b) : baseTen(f.a, f.b)),
  distractors: (f) => [f.c + 1, f.c - 1, f.c + 2, f.c - 2, f.c + 10, f.c - 10],
  say: (a, b, c) => `${a} plus ${b} égale ${c}`,
};
