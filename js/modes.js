// Modes de jeu. Un mode "question par question" se décrit seulement par :
//   kind  : ce qu'on cherche ('result' | 'operand' | 'truefalse')
//   input : comment l'enfant répond ('keypad' | 'choices' | 'truefalse')
//   timed : défi chronométré
// Les modes avec `screen` ont leur propre écran (apprendre, memory).

export const MODES = {
  learn: { id: 'learn', label: 'J’apprends', emoji: '📖', desc: 'Regarde et retiens', screen: 'learn' },
  quiz: { id: 'quiz', label: 'Je calcule', emoji: '✏️', desc: 'J’écris la réponse', kind: 'result', input: 'keypad' },
  qcm: { id: 'qcm', label: 'Je choisis', emoji: '🎯', desc: 'Une seule est juste', kind: 'result', input: 'choices' },
  missing: { id: 'missing', label: 'Le nombre caché', emoji: '🕵️', desc: 'Trouve celui qui manque', kind: 'operand', input: 'keypad' },
  truefalse: { id: 'truefalse', label: 'Vrai ou faux ?', emoji: '👍', desc: 'Est-ce que c’est juste ?', kind: 'truefalse', input: 'truefalse' },
  memory: { id: 'memory', label: 'Memory', emoji: '🃏', desc: 'Retrouve les paires', screen: 'memory' },
  chrono: { id: 'chrono', label: 'Défi chrono', emoji: '⏱️', desc: 'Bats ton record !', kind: 'result', input: 'keypad', timed: true },
};

export const MODE_ORDER = ['learn', 'quiz', 'qcm', 'missing', 'truefalse', 'memory', 'chrono'];
