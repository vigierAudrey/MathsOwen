// Progression de l'aventure, rangée à part dans st.adventure (n'interfère avec rien d'autre).
//   done   : étape -> étoiles (1 à 3)
//   seen   : dernière étape « en cours » déjà montrée sur la carte (pour fêter un déblocage)
// La sauvegarde est fusionnée par store.js : la clé est conservée telle quelle.

import { getState, save } from '../core/store.js';
import { STEPS, WORLDS, STEP_QUESTIONS, CHRONO_SECONDS, BOSS_SHIELDS } from './worlds.js';

export const adv = (st = getState()) => (st.adventure ||= { done: {}, seen: 0 });

export const stepStars = (st, id) => adv(st).done[id] || 0;

/** Index de l'étape en cours (la première non réussie) ; STEPS.length si tout est fini. */
export function currentIndex(st) {
  const i = STEPS.findIndex((s) => !stepStars(st, s.id));
  return i < 0 ? STEPS.length : i;
}

export const indexOf = (id) => STEPS.findIndex((s) => s.id === id);
export const isUnlocked = (st, id) => indexOf(id) <= currentIndex(st);
export const nextStep = (id) => STEPS[indexOf(id) + 1] || null;

/** Monde dont le gardien est vaincu ⇒ ami libéré. */
export const worldFreed = (st, w) => stepStars(st, w.steps[w.steps.length - 1].id) > 0;
/** Couronne d'or : 3 étoiles sur toutes les étapes du monde. */
export const worldCrown = (st, w) => w.steps.every((s) => stepStars(st, s.id) === 3);

export const freedFriends = (st) => WORLDS.filter((w) => worldFreed(st, w)).map((w) => w.friend);
export const totalStars = (st) => STEPS.reduce((n, s) => n + stepStars(st, s.id), 0);

/** Ce qu'il faut faire pour réussir l'étape. */
export function goalText(step) {
  const n = step.count || STEP_QUESTIONS;
  if (step.kind === 'chrono') return `Au moins ${step.goal} bonnes réponses en ${CHRONO_SECONDS} secondes`;
  if (step.kind === 'boss') return `Bats le gardien avant de perdre tes ${BOSS_SHIELDS} boucliers`;
  return `Au moins ${passMark(n)} bonnes réponses sur ${n}`;
}

export const passMark = (n) => Math.ceil(n * 0.7);

/** Enregistre le résultat. Renvoie { first, improved } : première réussite, meilleur score. */
export function recordStep(step, stars) {
  const st = getState();
  const a = adv(st);
  const before = a.done[step.id] || 0;
  a.done[step.id] = Math.max(before, stars);
  save();
  return { first: !before, improved: stars > before };
}
