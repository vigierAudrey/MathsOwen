// Synchronisation avec le serveur (owen.blobsurf.com, PocketBase) : la progression d'Owen le suit
// d'un appareil à l'autre, et les réglages choisis par le parent « editor » s'appliquent partout.
// ⚠️ Fichier identique dans FrançaisOwen, MathsOwen et AnglaisOwen.
//
// - L'appareil est « relié » au profil de l'enfant depuis l'accueil (OwenAccueil) : localStorage
//   'owen-auth' = { token, child }. Sans ce lien (ex. GitHub Pages), rien ne change : tout reste local.
// - Une sauvegarde par appli sur le serveur : data (tout sauf les réglages) + settings.
// - Fusion à 3 voies avec la dernière version connue du serveur (« base ») : rien n'est perdu si
//   Owen a joué sur deux appareils (progression par élément la plus récente, étoiles additionnées…).
// - Les réglages ne sont envoyés qu'avec un parent « editor » connecté dans l'espace parents ;
//   sinon ceux du serveur s'imposent (un parent « viewer » consulte seulement).
// - On ne synchronise que sur un écran de menu : jamais en plein exercice.

import { h } from '../ui/dom.js';

const AUTH_KEY = 'owen-auth';
const PARENT_KEY = 'owen-parent';
const PARENT_MINUTES = 30;
const SAFE = ['home', 'unit', 'op', 'games', 'adventure', 'rewards', 'treasures', 'learn', 'parent'];

let cfg = null; // { app, getState, replaceState }
let base = null; // dernière version connue du serveur : { id, data, settings }
let timer = null;
let running = false;
let again = false;
let replacePending = false;

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const isSafe = () => SAFE.includes(history.state?.name || 'home');
const baseKey = () => `owen-sync:${cfg.app}`;

// ── Lien de l'appareil et session parent ─────────────────────────────────────

export function auth() {
  try {
    const a = JSON.parse(localStorage.getItem(AUTH_KEY));
    return a?.token && a.child?.id && !a.invalid ? a : null;
  } catch {
    return null;
  }
}

export const linked = () => !!auth();

export function parentSession() {
  try {
    const p = JSON.parse(sessionStorage.getItem(PARENT_KEY));
    return p && p.until > Date.now() && p.child === auth()?.child.id ? p : null;
  } catch {
    return null;
  }
}

const endParentSession = () => sessionStorage.removeItem(PARENT_KEY);

async function api(method, path, body, token) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.message || res.statusText), { status: res.status });
  return json;
}

// ── Fusion ───────────────────────────────────────────────────────────────────

// Sans base : l'appareil a gagné ; avec base : le côté qui a changé gagne (l'appareil si les deux).
const threeWay = (l, r, b) => (b !== undefined && same(l, b) ? r : l);

function perKey(l, r, b, fn) {
  const out = {};
  for (const k of new Set([...Object.keys(l || {}), ...Object.keys(r || {})])) {
    if (l?.[k] === undefined) out[k] = r[k];
    else if (r?.[k] === undefined) out[k] = l[k];
    else out[k] = fn(l[k], r[k], b?.[k]);
  }
  return out;
}

// Nombres : le plus grand (étoiles d'une étape, compteurs) ; objets : clé par clé.
const maxDeep = (l, r, b) => (typeof l === 'number' && typeof r === 'number' ? Math.max(l, r) : isObj(l) && isObj(r) ? perKey(l, r, b, maxDeep) : threeWay(l, r, b));

const RULES = {
  // Étoiles : on additionne ce que chaque côté a gagné depuis la base.
  stars: (l, r, b) => (typeof b === 'number' ? Math.max(0, r + (l - b)) : Math.max(l, r)),
  // Progression par élément : la plus récente.
  progress: (l, r) => perKey(l, r, null, (x, y) => ((y.last || 0) > (x.last || 0) || ((y.last || 0) === (x.last || 0) && (y.seen || 0) > (x.seen || 0)) ? y : x)),
  records: (l, r, b) => perKey(l, r, b, threeWay),
  history: (l, r) => {
    const seen = new Set();
    return [...l, ...r]
      .filter((s) => !seen.has(s.t) && seen.add(s.t))
      .sort((a, b) => b.t - a.t)
      .slice(0, 100);
  },
  days: (l, r) => [...new Set([...l, ...r])].sort().reverse().slice(0, 400),
  adventure: maxDeep,
  version: (l, r) => Math.max(l, r),
};

// Fusion de la progression (exportée pour les tests : tools/sync-test.mjs dans OwenAccueil).
export function mergeData(l, r, b) {
  return Object.fromEntries(
    [...new Set([...Object.keys(l), ...Object.keys(r)])].map((k) => {
      if (l[k] === undefined) return [k, r[k]];
      if (r[k] === undefined) return [k, l[k]];
      return [k, (RULES[k] || threeWay)(l[k], r[k], b?.[k])];
    })
  );
}

// Réglages du serveur appliqués par-dessus ceux de l'appareil (les nouveaux réglages locaux,
// inconnus du serveur, sont gardés).
function overlay(local, remote) {
  if (!isObj(local) || !isObj(remote)) return clone(remote);
  const out = { ...local };
  for (const k in remote) out[k] = overlay(local[k], remote[k]);
  return out;
}

const splitState = (st) => {
  const { settings, ...data } = st;
  return { data: clone(data), settings: clone(settings) };
};
const isFresh = (data) => !data.stars && !Object.keys(data.progress || {}).length;

// ── Synchronisation ──────────────────────────────────────────────────────────

async function syncNow() {
  const a = auth();
  if (!cfg || !a) return;
  if (!isSafe()) return schedule(3000);
  if (running) return void (again = true);
  running = true;
  try {
    const q = encodeURIComponent(`child="${a.child.id}" && app="${cfg.app}"`);
    const list = await api('GET', `/collections/saves/records?filter=${q}&perPage=1`, undefined, a.token);
    const remote = list.items[0] || null;
    const local = splitState(cfg.getState());

    if (!remote) {
      const rec = await api('POST', '/collections/saves/records', { child: a.child.id, app: cfg.app, data: local.data }, a.token);
      return saveBase({ id: rec.id, data: local.data, settings: null });
    }

    const parent = parentSession();
    let data;
    if (replacePending) {
      // Remise à zéro ou import dans l'espace parents : seul un editor peut écraser le serveur.
      replacePending = false;
      if (parent?.editor) {
        data = local.data;
        await api('PATCH', `/collections/saves/records/${remote.id}`, { data, rev: (remote.rev || 0) + 1 }, parent.token);
        remote.data = data;
        remote.rev = (remote.rev || 0) + 1;
      } else {
        data = remote.data || {};
        notice('Seul le parent qui gère les réglages peut remettre à zéro ou importer une sauvegarde.');
      }
    } else if (!base && remote.data && isFresh(local.data)) {
      data = remote.data; // nouvel appareil : on récupère tout
    } else {
      data = mergeData(local.data, remote.data || {}, base?.data);
    }

    let settings = local.settings;
    const settingsChanged = base && !same(local.settings, base.settings ?? local.settings);
    if (remote.settings && !(parent?.editor && settingsChanged)) settings = overlay(local.settings, remote.settings);
    if (parent?.editor && (settingsChanged || !remote.settings)) {
      try {
        await api('PATCH', `/collections/saves/records/${remote.id}`, { settings }, parent.token);
        remote.settings = settings;
      } catch (e) {
        if (e.status === 401 || e.status === 403) endParentSession();
        if (remote.settings) settings = overlay(local.settings, remote.settings);
      }
    }

    const next = { ...data, settings };
    if (!same(next, cfg.getState())) {
      cfg.replaceState(clone(next));
      refreshScreen();
    }
    if (!same(data, remote.data)) {
      await api('PATCH', `/collections/saves/records/${remote.id}`, { data, rev: (remote.rev || 0) + 1 }, a.token);
    }
    saveBase({ id: remote.id, data, settings: remote.settings ?? null });
  } catch (e) {
    // Un autre appareil a envoyé entre-temps : on relit, on refusionne et on renvoie.
    if (e.status === 409) again = true;
    if (e.status === 401 || e.status === 403) {
      // Jeton révoqué (« déconnecter tous les appareils ») : l'appareil n'est plus relié.
      localStorage.setItem(AUTH_KEY, JSON.stringify({ ...a, invalid: true }));
    }
    /* hors-ligne ou serveur indisponible : on réessaiera plus tard */
  } finally {
    running = false;
    if (again) {
      again = false;
      schedule(500);
    }
  }
}

function saveBase(b) {
  base = b;
  try {
    localStorage.setItem(baseKey(), JSON.stringify(b));
  } catch {}
}

function schedule(ms = 3000) {
  clearTimeout(timer);
  timer = setTimeout(syncNow, ms);
}

// Réaffiche l'écran courant (menu) pour montrer les données reçues.
function refreshScreen() {
  if (isSafe() && history.state?.name !== 'parent') window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
}

function notice(text) {
  const el = h('div', { class: 'owen-notice', role: 'status' }, text);
  document.body.append(el);
  setTimeout(() => el.remove(), 6000);
}

/**
 * À appeler juste après initStore.
 * @param {{ app: 'francais'|'maths'|'anglais', getState: Function, replaceState: Function, onStoreEvent: Function }} c
 */
export function startSync(c) {
  cfg = c;
  injectStyle();
  if (!auth()) return;
  try {
    base = JSON.parse(localStorage.getItem(baseKey())) || null;
  } catch {}
  c.onStoreEvent((kind) => {
    if (kind === 'replace') replacePending = true;
    schedule(kind === 'replace' ? 200 : 3000);
  });
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && schedule(300));
  window.addEventListener('online', () => schedule(300));
  schedule(300);
}

// ── Espace parents ───────────────────────────────────────────────────────────

/** Remplace la question de calcul : sur un appareil relié, le parent se connecte avec son compte. */
export function parentLogin(onSuccess) {
  if (parentSession()) return onSuccess();
  const a = auth();
  const email = h('input', { type: 'email', class: 'gate-input owen-field', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', placeholder: 'E-mail', 'aria-label': 'E-mail' });
  const pass = h('input', { type: 'password', class: 'gate-input owen-field', autocomplete: 'current-password', placeholder: 'Mot de passe', 'aria-label': 'Mot de passe' });
  const eye = h('button', { type: 'button', class: 'owen-eye', 'aria-label': 'Afficher le mot de passe', onclick: () => {
    const show = pass.type === 'password';
    pass.type = show ? 'text' : 'password';
    eye.textContent = show ? '🙈' : '👁️';
    eye.setAttribute('aria-label', show ? 'Cacher le mot de passe' : 'Afficher le mot de passe');
  } }, '👁️');
  const err = h('div', { class: 'gate-err' });
  const submit = h('button', { type: 'submit', class: 'btn' }, 'Entrer');
  const close = () => overlay.remove();
  const overlay = h(
    'div',
    { class: 'modal-bg', onclick: (e) => e.target === overlay && close() },
    h(
      'form',
      {
        class: 'modal',
        onsubmit: async (e) => {
          e.preventDefault();
          err.textContent = '';
          submit.disabled = true;
          try {
            const res = await api('POST', '/collections/users/auth-with-password', { identity: email.value.trim(), password: pass.value });
            let child;
            try {
              child = await api('GET', `/collections/children/records/${a.child.id}`, undefined, res.token);
            } catch {
              throw Object.assign(new Error(), { msg: `Ce compte n’est pas relié au profil de ${a.child.name}.` });
            }
            const editor = (child.editors || []).includes(res.record.id);
            sessionStorage.setItem(
              PARENT_KEY,
              JSON.stringify({ token: res.token, id: res.record.id, name: res.record.name || res.record.email, editor, child: a.child.id, until: Date.now() + PARENT_MINUTES * 60000 })
            );
            close();
            onSuccess();
          } catch (e) {
            err.textContent = e.msg || (e.status === 429 ? 'Trop d’essais : patiente un peu.' : e.status ? 'E-mail ou mot de passe incorrect (compte parent, pas le compte administrateur).' : 'Pas de connexion internet.');
            pass.value = '';
          } finally {
            submit.disabled = false;
          }
        },
      },
      h('h2', {}, '👤 Espace parents'),
      h('p', {}, 'Connecte-toi avec ton compte parent :'),
      email,
      h('div', { class: 'owen-pass' }, pass, eye),
      err,
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'Annuler'), submit)
    )
  );
  document.body.append(overlay);
  setTimeout(() => email.focus(), 50);
}

/** Enveloppe l'écran « parent » : bandeau qui dit qui est connecté et ce qu'il peut faire. */
export function withParentInfo(screen) {
  return (params) => {
    const r = screen(params);
    const p = linked() && parentSession();
    if (!p) return r;
    const el = r instanceof Node ? r : r.el;
    const who = auth().child.name;
    const banner = h(
      'div',
      { class: `owen-banner ${p.editor ? 'editor' : 'viewer'}` },
      h(
        'span',
        {},
        p.editor ? `✏️ ${p.name} : tes réglages s’appliquent sur tous les appareils de ${who}.` : `👀 ${p.name} : lecture seule. Les réglages sont choisis par l’autre parent.`
      ),
      h('button', { class: 'btn small ghost', onclick: () => (endParentSession(), history.back()) }, 'Se déconnecter')
    );
    if (!p.editor) el.classList.add('owen-readonly');
    const head = el.querySelector('.header');
    if (head) head.after(banner);
    else el.prepend(banner);
    return r;
  };
}

/** Enveloppe l'écran d'accueil de l'appli : lien vers l'accueil commun (sur owen.blobsurf.com). */
export function withHomeLink(screen) {
  return (params) => {
    const r = screen(params);
    if (location.hostname.endsWith('github.io')) return r;
    const el = r instanceof Node ? r : r.el;
    el.prepend(h('a', { class: 'owen-home', href: '../' }, '🏠 Toutes mes applis'));
    return r;
  };
}

function injectStyle() {
  if (document.getElementById('owen-sync-style')) return;
  const css = `
.owen-home{display:inline-block;margin:0 0 8px;padding:6px 14px;border-radius:999px;background:#fff;color:inherit;font-weight:600;text-decoration:none;box-shadow:0 3px 0 rgba(0,0,0,.08)}
.owen-field{display:block;width:100%;margin:8px 0;font-size:1.1rem}
.owen-pass{position:relative}.owen-pass .owen-field{padding-right:52px}
.owen-eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);border:0;background:none;font-size:1.4rem;padding:6px;cursor:pointer}
.owen-banner{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:8px 0 12px;padding:10px 14px;border-radius:14px;font-weight:600}
.owen-banner.editor{background:#E7F8EE;color:#11643A}
.owen-banner.viewer{background:#FFF1D6;color:#7A4B00}
.owen-readonly .panel :is(button,input,select,label,.chip){pointer-events:none;opacity:.55}
.owen-notice{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);max-width:90vw;padding:12px 16px;border-radius:14px;background:#2B2440;color:#fff;font-weight:600;z-index:1000}`;
  document.head.append(h('style', { id: 'owen-sync-style' }, css));
}
