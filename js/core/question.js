// Transforme un "fait" (a, b, c) en question affichable selon le mode de jeu.
// Toutes les opérations sont binaires "a ∘ b = c" : ce module est donc générique.

import { pick, shuffle } from './util.js';

/**
 * kind  : 'result' (on cherche c), 'operand' (on cherche a ou b), 'truefalse'
 * input : 'keypad' | 'choices' | 'truefalse'
 */
export function buildQuestion(op, fact, { kind = 'result', input = 'keypad', swap = false } = {}) {
  let { a, b } = fact;
  if (swap && !fact.noSwap && Math.random() < 0.5) [a, b] = [b, a];
  const c = fact.c;

  let hide = 'c';
  if (kind === 'operand') hide = Math.random() < 0.5 ? 'a' : 'b';
  else if (kind === 'result') {
    if (fact.hide) hide = fact.hide;
    else if (fact.hideMix && Math.random() < fact.hideMix) hide = 'b';
  }

  const q = { fact, a, b, c, sym: op.symbol, hide, answer: { a, b, c }[hide] };

  if (kind === 'truefalse') {
    const isTrue = Math.random() < 0.5;
    q.hide = null;
    q.shown = isTrue ? c : pick(wrongValues(op, fact, 'c', c).slice(0, 4));
    q.answer = isTrue;
  }

  if (input === 'choices') {
    const wrong = shuffle(wrongValues(op, fact, hide, q.answer).slice(0, 5)).slice(0, 3);
    q.choices = shuffle([q.answer, ...wrong]);
  }
  return q;
}

/** Mauvaises réponses plausibles (les plus crédibles d'abord). */
export function wrongValues(op, fact, hide, value) {
  const specific = hide === 'c' && op.distractors ? op.distractors(fact) : [];
  const generic = [value + 1, value - 1, value + 2, value - 2, value + 3, value - 3, value + 10, value - 10];
  const min = op.minValue ?? 0;
  const out = [];
  for (const v of [...specific, ...generic]) {
    if (Number.isInteger(v) && v >= min && v !== value && !out.includes(v)) out.push(v);
  }
  return out;
}

export const questionText = (q) => `${q.a} ${q.sym} ${q.b} = ${q.c}`;
