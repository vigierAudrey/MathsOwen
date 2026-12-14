// Mise à jour automatique de l'appli installée.
//
// Le service worker sert l'appli depuis le cache (elle marche hors-ligne). À chaque ouverture
// (et à chaque retour dans l'appli), le navigateur vérifie si sw.js a changé : si oui, la
// nouvelle version s'installe et prend la main (skipWaiting + clients.claim dans sw.js).
// On recharge alors la page pour l'afficher tout de suite — mais jamais en plein exercice :
// seulement sur un écran de menu. Sinon on attend que l'enfant revienne à un menu.
// ⚠️ Le fichier est identique dans FrançaisOwen, MathsOwen et AnglaisOwen.

// Écrans où l'on peut recharger sans rien faire perdre.
const SAFE = ['home', 'unit', 'op', 'games', 'adventure', 'rewards', 'treasures', 'learn'];

const isSafe = () => SAFE.includes(history.state?.name || 'home');

export function setupUpdates() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  // Première installation : aucune ancienne version à remplacer, donc rien à recharger.
  // (En venant de l'accueil commun, la page peut être d'abord contrôlée par le service worker
  // de l'accueil : ce n'est pas une ancienne version de CETTE appli.)
  const mine = new URL('./sw.js', location.href).href;
  const hadController = navigator.serviceWorker.controller?.scriptURL === mine;
  let waiting = null;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || waiting) return;
    if (isSafe()) return location.reload();
    waiting = setInterval(() => isSafe() && location.reload(), 1500);
  });

  const check = () => navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());

  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
