// Registre des opérations. Pour en ajouter une : créer un fichier sur le modèle
// d'addition.js et l'ajouter au tableau `operations` (voir CLAUDE.md).

import addition from './addition.js';
import multiplication from './multiplication.js';
import { uniqBy } from '../core/util.js';

export const operations = [addition, multiplication];

export const comingSoon = [
  { name: 'Soustractions', emoji: '➖' },
  { name: 'Divisions', emoji: '➗' },
];

export const getOp = (id) => operations.find((o) => o.id === id);

export const factsFor = (op, skillIds) =>
  uniqBy(op.skills.filter((s) => skillIds.includes(s.id)).flatMap((s) => s.facts), (f) => f.id);

export const allFacts = (op) => uniqBy(op.skills.flatMap((s) => s.facts), (f) => f.id);

export function enabledSkills(op, state) {
  const ids = state.settings.ops[op.id]?.skills || [];
  return op.skills.filter((s) => ids.includes(s.id));
}
