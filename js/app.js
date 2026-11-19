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
import bubbles from './screens/bubbles.js';
import hunt from './screens/hunt.js';
import moles from './screens/moles.js';
import boss from './screens/boss.js';
import rewards from './screens/rewards.js';
import parent from './screens/parent.js';
// L'aventure (zone à part : js/adventure/)
import adventureMap from './adventure/map.js';
import quest from './adventure/quest.js';
import treasures from './adventure/treasures.js';

initStore(operations);

register('home', home);
register('op', opMenu);
register('session', sessionScreen);
register('results', results);
register('learn', learn);
register('memory', memory);
register('bubbles', bubbles);
register('hunt', hunt);
register('moles', moles);
register('boss', boss);
register('rewards', rewards);
register('parent', parent);
register('adventure', adventureMap);
register('quest', quest);
register('treasures', treasures);

start();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
