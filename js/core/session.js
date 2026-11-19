// Moteur de séance : choisit la prochaine question et gère les "rattrapages".
// Un calcul raté revient 2 questions plus tard : c'est la clé de la mémorisation.

import { pickWeighted, recordAnswer } from './srs.js';

export function createSession({ facts, state, count = Infinity }) {
  const recent = [];
  const retry = [];
  let i = 0;

  return {
    get index() {
      return i;
    },
    count,
    done() {
      return i >= count;
    },
    next() {
      let fact;
      const due = retry.findIndex((r) => r.due <= i);
      if (due >= 0) fact = retry.splice(due, 1)[0].fact;
      else {
        const avoid = facts.length > 2 ? recent.slice(-2) : recent.slice(-1);
        fact = pickWeighted(facts, state, facts.length > 1 ? avoid : []);
      }
      recent.push(fact.id);
      i++;
      return fact;
    },
    answer(fact, correct) {
      recordAnswer(state, fact.id, correct);
      if (!correct && facts.length > 1 && !retry.some((r) => r.fact.id === fact.id)) {
        retry.push({ fact, due: i + 2 });
      }
    },
  };
}
