// Multiplications : une "famille" par table (1 à 10).
// Le parent coche les tables à travailler dans l'espace parents.

import { range } from '../core/util.js';
import { dotArray } from '../ui/visuals.js';

const TIPS = {
  1: '× 1 : le nombre ne change pas !',
  2: '× 2, c’est le double.',
  3: 'Compte de 3 en 3 : 3, 6, 9, 12, 15…',
  4: '× 4, c’est le double… du double !',
  5: '× 5 : ça finit toujours par 0 ou par 5. C’est la moitié de × 10.',
  6: '× 6, c’est le double de × 3.',
  7: 'La table de 7 est coquine ! Retiens : 7 × 8 = 56 (5, 6, 7, 8 !).',
  8: '× 8, c’est le double de × 4.',
  9: '× 9, c’est × 10 moins une fois. Et les chiffres du résultat font toujours 9 : 63 → 6 + 3 = 9 !',
  10: '× 10 : on ajoute un 0 à droite.',
};
const EMOJIS = ['🐞', '🐰', '🐸', '🐙', '🖐️', '🐝', '🌈', '🕷️', '🐱', '🔟'];

const SKILLS = range(1, 10).map((n) => ({
  id: `t${n}`,
  label: `Table de ${n}`,
  short: `× ${n}`,
  emoji: EMOJIS[n - 1],
  tip: TIPS[n],
  facts: range(1, 10).map((k) => ({ id: `mul:${n}x${k}`, skill: `t${n}`, a: n, b: k, c: n * k, label: String(k) })),
}));

function hint(f) {
  const n = f.a;
  const k = f.b;
  const c = f.c;
  const lines = [];
  const easy = [1, 2, 5, 10];
  if (easy.includes(k) && !easy.includes(n)) {
    lines.push(`Astuce : ${n} × ${k} = ${k} × ${n}. Retourne-la, c’est plus facile !`);
  }
  switch (n) {
    case 1: lines.push(`${k} × 1 = ${k} : le nombre ne change pas.`); break;
    case 2: lines.push(`C’est le double de ${k} : ${k} + ${k} = ${c}.`); break;
    case 4: lines.push(`Double de ${k} = ${2 * k}, et encore le double → ${c}.`); break;
    case 5: lines.push(`${k} × 10 = ${10 * k}, la moitié → ${c}.`); break;
    case 6: lines.push(`${k} × 3 = ${3 * k}, et le double → ${c}.`); break;
    case 8: lines.push(`${k} × 4 = ${4 * k}, et le double → ${c}.`); break;
    case 9: lines.push(`${k} × 10 = ${10 * k}, moins ${k} → ${c}.`); break;
    case 10: lines.push(`On ajoute un 0 : ${k} → ${c}.`); break;
    default: // 3 et 7
      if (k <= 4) lines.push(`${Array(k).fill(n).join(' + ')} = ${c}.`);
      else lines.push(`${n} × ${k - 1} = ${n * (k - 1)}, plus ${n} → ${c}.`);
  }
  if (n === 7 && k === 8) lines.push('5, 6, 7, 8 : 56 = 7 × 8 !');
  return lines;
}

function distractors(f) {
  const { a: n, b: k, c } = f;
  const list = [n * (k + 1), n * (k - 1), (n + 1) * k, (n - 1) * k, c + 1, c - 1, c + 10, c - 10];
  if (c >= 10 && c % 10 !== Math.floor(c / 10) && c < 100) list.splice(2, 0, Number(String(c).split('').reverse().join('')));
  return list;
}

export default {
  id: 'mul',
  name: 'Multiplications',
  symbol: '×',
  emoji: '✖️',
  mascotLine: 'Les tables n’auront plus de secret !',
  minValue: 1,
  skillLayout: 'chips',
  skills: SKILLS,
  defaultSkills: ['t2', 't5', 't10'],
  options: [{ id: 'swap', label: 'Mélanger l’ordre (3 × 7 ou 7 × 3)', default: false }],
  hint,
  visual: (f) => dotArray(f.b, f.a),
  distractors,
  say: (a, b, c) => `${a} fois ${b} égale ${c}`,
};
