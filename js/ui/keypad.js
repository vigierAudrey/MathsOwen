// Pavé numérique géant (évite le clavier du téléphone, trop petit pour un enfant).

import { h } from './dom.js';
import { sound } from './sound.js';

export function keypad({ onDigit, onDelete, onSubmit }) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
  const press = (k) => {
    sound.tap();
    if (k === 'del') onDelete();
    else if (k === 'ok') onSubmit();
    else onDigit(k);
  };
  const el = h(
    'div',
    { class: 'keypad' },
    keys.map((k) =>
      h(
        'button',
        {
          class: 'key' + (k === 'ok' ? ' key-ok' : k === 'del' ? ' key-del' : ''),
          'aria-label': k === 'del' ? 'Effacer' : k === 'ok' ? 'Valider' : k,
          onclick: () => press(k),
        },
        k === 'del' ? '⌫' : k === 'ok' ? '✓' : k
      )
    )
  );
  return { el };
}
