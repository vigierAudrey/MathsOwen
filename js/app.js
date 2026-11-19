// Point d'entrée : initialise les données, déclare les écrans, démarre.

import { operations } from './operations/index.js';
import { initStore } from './core/store.js';
import { register, start } from './core/router.js';
import home from './screens/home.js';
import opMenu from './screens/opMenu.js';
import sessionScreen from './screens/session.js';
import results from './screens/results.js';
import learn from './screens/learn.js';
import memory from './screens/memory.js';
import rewards from './screens/rewards.js';
import parent from './screens/parent.js';

initStore(operations);

register('home', home);
register('op', opMenu);
register('session', sessionScreen);
register('results', results);
register('learn', learn);
register('memory', memory);
register('rewards', rewards);
register('parent', parent);

start();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
