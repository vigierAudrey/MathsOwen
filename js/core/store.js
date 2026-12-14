// Persistance locale (localStorage) : réglages, progrès, étoiles, records.
// Les valeurs par défaut sont fusionnées avec la sauvegarde, ce qui permet
// d'ajouter de nouveaux réglages / opérations sans casser les anciennes données.

const KEY = 'mathsowen';
const VERSION = 1;
let state = null;
// Prévenu à chaque sauvegarde ('save') ou remise à zéro / import ('replace') : synchronisation (core/sync.js).
let hook = null;
export const onStoreEvent = (fn) => (hook = fn);

function defaults(operations) {
  return {
    version: VERSION,
    settings: {
      childName: 'Owen',
      sound: true,
      speech: false,
      questionsPerSession: 10,
      chronoSeconds: 60,
      ops: Object.fromEntries(
        operations.map((op) => [
          op.id,
          {
            skills: [...op.defaultSkills],
            options: Object.fromEntries((op.options || []).map((o) => [o.id, o.default])),
          },
        ])
      ),
    },
    progress: {}, // factId -> { box, seen, ok, ko, last }
    stars: 0,
    records: {}, // clé -> meilleur score
    history: [], // dernières séances
  };
}

function merge(base, saved) {
  if (saved === undefined) return base;
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  if (isObj(base) && isObj(saved)) {
    const out = { ...base };
    for (const k in saved) out[k] = merge(base[k], saved[k]);
    return out;
  }
  return saved;
}

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || undefined;
  } catch {
    return undefined;
  }
}

let operationsRef = [];

export function initStore(operations) {
  operationsRef = operations;
  state = merge(defaults(operations), load());
  save();
  return state;
}

export const getState = () => state;

function write() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* stockage indisponible (navigation privée) : on continue en mémoire */
  }
}

export function save() {
  write();
  hook?.('save');
}

/** Données reçues du serveur : remplacées sur place (les écrans gardent le même objet). */
export function replaceState(next) {
  for (const k of Object.keys(state)) if (!(k in next)) delete state[k];
  Object.assign(state, next);
  write();
}

export function update(fn) {
  fn(state);
  save();
}

export function resetProgress() {
  state.progress = {};
  state.stars = 0;
  state.records = {};
  state.history = [];
  save();
  hook?.('replace');
}

export function exportData() {
  return JSON.stringify(state, null, 2);
}

export function importData(json) {
  const data = JSON.parse(json);
  if (!data || typeof data !== 'object' || !data.settings) throw new Error('Fichier invalide');
  state = merge(defaults(operationsRef), data);
  save();
  hook?.('replace');
}
