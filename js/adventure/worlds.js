// La grande aventure de Pilou : 8 mondes, 6 étapes chacun, dans l'ordre d'une progression CE1.
// Histoire : le roi Zorglub a capturé les amis de Pilou. Au bout de chaque monde, un gardien
// (le boss du monde) retient un ami prisonnier : le battre libère l'ami et ouvre le monde suivant.
//
// Une étape : { id, emoji, label, opId, skills, kind, count?, goal? }
//   kind   'quiz' (j'écris le résultat) | 'qcm' (je choisis) | 'missing' (nombre caché)
//          | 'truefalse' | 'chrono' (goal bonnes réponses en CHRONO_SECONDS) | 'boss'
//   count  nombre de questions (par défaut STEP_QUESTIONS)
// ⚠️ L'id d'une étape (et d'un monde) est la clé de progression : ne pas le changer.

export const STEP_QUESTIONS = 8;
export const CHRONO_SECONDS = 60;
export const BOSS_SHIELDS = 5; // erreurs permises contre un gardien
export const CHEST_STARS = 10; // bonus quand on libère un ami

export const WORLDS = [
  {
    id: 'plage',
    name: 'La plage des petits pas',
    emoji: '🏖️',
    intro: 'On commence en douceur, les pieds dans le sable !',
    guardian: { emoji: '🦀', name: 'Crabe Pinceur', hp: 6 },
    friend: { emoji: '🐢', name: 'Tortue Câline' },
    steps: [
      { id: 'w1-1', emoji: '🐾', label: '+1 et +2', opId: 'add', skills: ['plus12'], kind: 'quiz' },
      { id: 'w1-2', emoji: '🎯', label: 'Choisis la bonne', opId: 'add', skills: ['within10'], kind: 'qcm' },
      { id: 'w1-3', emoji: '👍', label: 'Vrai ou faux ?', opId: 'add', skills: ['plus12', 'within10'], kind: 'truefalse' },
      { id: 'w1-4', emoji: '🕵️', label: 'Le nombre caché', opId: 'add', skills: ['within10'], kind: 'missing' },
      { id: 'w1-5', emoji: '⏱️', label: 'La course du sable', opId: 'add', skills: ['plus12', 'within10'], kind: 'chrono', goal: 8 },
      { id: 'w1-6', emoji: '🦀', label: 'Le Crabe Pinceur', opId: 'add', skills: ['plus12', 'within10'], kind: 'boss' },
    ],
  },
  {
    id: 'foret',
    name: 'La forêt des amoureux',
    emoji: '🌳',
    intro: 'Ici, les nombres vont toujours par deux !',
    guardian: { emoji: '🐺', name: 'Loup Grognon', hp: 7 },
    friend: { emoji: '🦊', name: 'Renard Malin' },
    steps: [
      { id: 'w2-1', emoji: '💕', label: 'Les amoureux de 10', opId: 'add', skills: ['bonds10'], kind: 'qcm' },
      { id: 'w2-2', emoji: '🕵️', label: 'Qui manque pour faire 10 ?', opId: 'add', skills: ['bonds10'], kind: 'missing' },
      { id: 'w2-3', emoji: '👯', label: 'Les doubles', opId: 'add', skills: ['doubles'], kind: 'quiz' },
      { id: 'w2-4', emoji: '👍', label: 'Vrai ou faux ?', opId: 'add', skills: ['bonds10', 'doubles'], kind: 'truefalse' },
      { id: 'w2-5', emoji: '⏱️', label: 'La course des feuilles', opId: 'add', skills: ['bonds10', 'doubles'], kind: 'chrono', goal: 8 },
      { id: 'w2-6', emoji: '🐺', label: 'Le Loup Grognon', opId: 'add', skills: ['bonds10', 'doubles', 'within10'], kind: 'boss' },
    ],
  },
  {
    id: 'volcan',
    name: 'Le volcan des doubles',
    emoji: '🌋',
    intro: 'Ça chauffe ! Les doubles vont t’aider.',
    guardian: { emoji: '🦖', name: 'T-Rex Bougon', hp: 8 },
    friend: { emoji: '🐧', name: 'Pingouin Rigolo' },
    steps: [
      { id: 'w3-1', emoji: '🤏', label: 'Presque des doubles', opId: 'add', skills: ['nearDoubles'], kind: 'qcm' },
      { id: 'w3-2', emoji: '✏️', label: 'Doubles et presque', opId: 'add', skills: ['doubles', 'nearDoubles'], kind: 'quiz' },
      { id: 'w3-3', emoji: '🕵️', label: 'Le nombre caché', opId: 'add', skills: ['doubles', 'nearDoubles'], kind: 'missing' },
      { id: 'w3-4', emoji: '👍', label: 'Vrai ou faux ?', opId: 'add', skills: ['nearDoubles', 'within10'], kind: 'truefalse' },
      { id: 'w3-5', emoji: '⏱️', label: 'La course de lave', opId: 'add', skills: ['doubles', 'nearDoubles'], kind: 'chrono', goal: 8 },
      { id: 'w3-6', emoji: '🦖', label: 'Le T-Rex Bougon', opId: 'add', skills: ['doubles', 'nearDoubles', 'bonds10'], kind: 'boss' },
    ],
  },
  {
    id: 'espace',
    name: 'La station des dizaines',
    emoji: '🚀',
    intro: 'On compte par dizaines, comme les fusées !',
    guardian: { emoji: '👽', name: 'Martien Farceur', hp: 8 },
    friend: { emoji: '🐶', name: 'Chiot Fusée' },
    steps: [
      { id: 'w4-1', emoji: '🚀', label: '+10', opId: 'add', skills: ['plus10'], kind: 'quiz' },
      { id: 'w4-2', emoji: '🧱', label: 'Les dizaines', opId: 'add', skills: ['tens'], kind: 'qcm' },
      { id: 'w4-3', emoji: '🎩', label: '+9 malin', opId: 'add', skills: ['plus9'], kind: 'qcm' },
      { id: 'w4-4', emoji: '👍', label: 'Vrai ou faux ?', opId: 'add', skills: ['plus10', 'plus9', 'tens'], kind: 'truefalse' },
      { id: 'w4-5', emoji: '✏️', label: '+9 sans aide', opId: 'add', skills: ['plus9'], kind: 'quiz' },
      { id: 'w4-6', emoji: '👽', label: 'Le Martien Farceur', opId: 'add', skills: ['plus10', 'plus9', 'tens'], kind: 'boss' },
    ],
  },
  {
    id: 'pont',
    name: 'Le pont de la dizaine',
    emoji: '🌉',
    intro: 'Pour traverser, complète d’abord à 10 !',
    guardian: { emoji: '👹', name: 'Troll du Pont', hp: 9 },
    friend: { emoji: '🦁', name: 'Lionceau Courageux' },
    steps: [
      { id: 'w5-1', emoji: '🎯', label: 'Jusqu’à la dizaine', opId: 'add', skills: ['toNextTen'], kind: 'qcm' },
      { id: 'w5-2', emoji: '✏️', label: 'Jusqu’à la dizaine', opId: 'add', skills: ['toNextTen'], kind: 'quiz' },
      { id: 'w5-3', emoji: '🌉', label: 'Passer la dizaine', opId: 'add', skills: ['crossTen'], kind: 'qcm' },
      { id: 'w5-4', emoji: '✏️', label: 'Passer la dizaine', opId: 'add', skills: ['crossTen'], kind: 'quiz' },
      { id: 'w5-5', emoji: '⏱️', label: 'La course du pont', opId: 'add', skills: ['crossTen', 'bonds10'], kind: 'chrono', goal: 6 },
      { id: 'w5-6', emoji: '👹', label: 'Le Troll du Pont', opId: 'add', skills: ['crossTen', 'toNextTen', 'plus9'], kind: 'boss' },
    ],
  },
  {
    id: 'bonbons',
    name: 'La vallée des bonbons',
    emoji: '🍭',
    intro: 'Les premières tables, douces comme du sucre !',
    guardian: { emoji: '🐙', name: 'Pieuvre Gourmande', hp: 9 },
    friend: { emoji: '🐰', name: 'Lapin Bondissant' },
    steps: [
      { id: 'w6-1', emoji: '🐰', label: 'La table de 2', opId: 'mul', skills: ['t2'], kind: 'qcm' },
      { id: 'w6-2', emoji: '🔟', label: 'La table de 10', opId: 'mul', skills: ['t10'], kind: 'quiz' },
      { id: 'w6-3', emoji: '🖐️', label: 'La table de 5', opId: 'mul', skills: ['t5'], kind: 'qcm' },
      { id: 'w6-4', emoji: '👍', label: 'Vrai ou faux ?', opId: 'mul', skills: ['t2', 't5', 't10'], kind: 'truefalse' },
      { id: 'w6-5', emoji: '⏱️', label: 'La course des bonbons', opId: 'mul', skills: ['t2', 't5', 't10'], kind: 'chrono', goal: 7 },
      { id: 'w6-6', emoji: '🐙', label: 'La Pieuvre Gourmande', opId: 'mul', skills: ['t2', 't5', 't10'], kind: 'boss' },
    ],
  },
  {
    id: 'glace',
    name: 'La montagne de glace',
    emoji: '🏔️',
    intro: 'Brrr ! Les tables de 3 et de 4 t’attendent.',
    guardian: { emoji: '⛄', name: 'Bonhomme Givré', hp: 10 },
    friend: { emoji: '🐼', name: 'Panda Douillet' },
    steps: [
      { id: 'w7-1', emoji: '🐸', label: 'La table de 3', opId: 'mul', skills: ['t3'], kind: 'qcm' },
      { id: 'w7-2', emoji: '✏️', label: 'La table de 3', opId: 'mul', skills: ['t3'], kind: 'quiz' },
      { id: 'w7-3', emoji: '🐙', label: 'La table de 4', opId: 'mul', skills: ['t4'], kind: 'qcm' },
      { id: 'w7-4', emoji: '🕵️', label: 'Le nombre caché', opId: 'mul', skills: ['t2', 't4'], kind: 'missing' },
      { id: 'w7-5', emoji: '👍', label: 'Vrai ou faux ?', opId: 'mul', skills: ['t3', 't4'], kind: 'truefalse' },
      { id: 'w7-6', emoji: '⛄', label: 'Le Bonhomme Givré', opId: 'mul', skills: ['t3', 't4', 't5'], kind: 'boss' },
    ],
  },
  {
    id: 'chateau',
    name: 'Le château de Zorglub',
    emoji: '🏰',
    intro: 'Le dernier défi : libère la licorne !',
    guardian: { emoji: '👾', name: 'Roi Zorglub', hp: 12 },
    friend: { emoji: '🦄', name: 'Licorne Étoilée' },
    steps: [
      { id: 'w8-1', emoji: '🐝', label: 'La table de 6', opId: 'mul', skills: ['t6'], kind: 'qcm' },
      { id: 'w8-2', emoji: '🌈', label: 'La table de 7', opId: 'mul', skills: ['t7'], kind: 'qcm' },
      { id: 'w8-3', emoji: '🕷️', label: 'La table de 8', opId: 'mul', skills: ['t8'], kind: 'qcm' },
      { id: 'w8-4', emoji: '🐱', label: 'La table de 9', opId: 'mul', skills: ['t9'], kind: 'qcm' },
      { id: 'w8-5', emoji: '⏱️', label: 'La course du château', opId: 'mul', skills: ['t2', 't3', 't4', 't5', 't10'], kind: 'chrono', goal: 7 },
      { id: 'w8-6', emoji: '👾', label: 'Le Roi Zorglub', opId: 'mul', skills: ['t2', 't3', 't4', 't5', 't6', 't7', 't8', 't9', 't10'], kind: 'boss' },
    ],
  },
];

export const STEPS = WORLDS.flatMap((w) => w.steps.map((s) => ({ ...s, world: w.id })));
export const STEP_BY = Object.fromEntries(STEPS.map((s) => [s.id, s]));
export const WORLD_BY = Object.fromEntries(WORLDS.map((w) => [w.id, w]));

/** Consigne d'une étape (kind → comment on joue). */
export const KIND_INFO = {
  quiz: { input: 'keypad', kind: 'result', how: 'J’écris la réponse' },
  qcm: { input: 'choices', kind: 'result', how: 'Je choisis la bonne réponse' },
  missing: { input: 'keypad', kind: 'operand', how: 'Je trouve le nombre caché' },
  truefalse: { input: 'truefalse', kind: 'truefalse', how: 'Je dis si c’est juste' },
  chrono: { input: 'keypad', kind: 'result', how: 'Le plus vite possible !' },
  boss: { input: 'keypad', kind: 'result', how: 'Chaque bonne réponse lance un éclair' },
};
