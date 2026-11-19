// Lecture à voix haute (synthèse vocale du navigateur) : la mémoire auditive aide beaucoup.

import { getState } from '../core/store.js';

export const speechAvailable = () => 'speechSynthesis' in window;

function frVoice() {
  const voices = speechSynthesis.getVoices();
  return voices.find((v) => v.lang === 'fr-FR') || voices.find((v) => v.lang?.startsWith('fr'));
}

function utter(text) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR';
  const v = frVoice();
  if (v) u.voice = v;
  u.rate = 0.9;
  u.pitch = 1.1;
  return u;
}

/** Lit si l'option "voix" est activée (ou si force = true, ex. bouton 🔊). */
export function speak(text, { force = false } = {}) {
  if (!speechAvailable() || (!force && !getState().settings.speech)) return;
  speechSynthesis.cancel();
  speechSynthesis.speak(utter(text));
}

export function speakList(texts) {
  if (!speechAvailable()) return;
  speechSynthesis.cancel();
  texts.forEach((t) => speechSynthesis.speak(utter(t)));
}

export function stopSpeaking() {
  if (speechAvailable()) speechSynthesis.cancel();
}
