# Maths Owen — instructions projet

Application d'entraînement au calcul pour **Owen, 7 ans (CE1)**, destinée à être partagée
ensuite avec d'autres enfants. Elle doit être **amusante avant tout** tout en faisant
réellement progresser (calcul mental, tables de multiplication).

## Principes non négociables

- **Public : enfant de 7 ans.** Textes courts, tutoiement, vocabulaire simple, ton
  encourageant (jamais « Faux ! » sec : « Presque ! », « On le retient ensemble »).
  Toute l'interface est en **français** (typographie : apostrophe ’, espace avant ! ? :).
- **Amusant** : chaque nouvelle fonctionnalité doit garder du feedback ludique (étoiles,
  sons, animation de Pilou le hibou 🦉, confettis, autocollants, records). Pas d'écran austère.
- **Gros éléments tactiles** (≥ 56 px), pavé numérique intégré (jamais le clavier du téléphone
  pour l'enfant), utilisable aussi au clavier sur PC.
- **Comprendre puis mémoriser** : chaque erreur affiche le bon calcul + un visuel
  (cadres de 10, barres de dizaines, quadrillage de points) + une astuce de stratégie.
  Le calcul raté revient 2 questions plus tard.
- **Mobile d'abord** (dès 360 px de large), mais doit rester beau sur PC (max-width 760 px).
- **Aucune dépendance, aucun build** : HTML/CSS/JS (modules ES) servis tels quels.
  Ne pas introduire de framework ni de bundler sans le demander.
- **Données locales uniquement** (localStorage). Pas de compte, pas de serveur, pas de pistage.
- Ne jamais insérer de texte via `innerHTML` : utiliser `h()` (js/ui/dom.js). Seuls les SVG
  générés par `ui/visuals.js` passent par `svgBlock()`.

## Architecture

```
index.html, manifest.webmanifest, sw.js   PWA (installable, hors-ligne)
css/style.css                             tout le style ; couleur par opération via .theme-<id>
js/app.js                                 démarrage + déclaration des écrans
js/modes.js                               modes d'entraînement (MODES) + jeux d'arcade (GAMES)
js/core/
  store.js     état persistant (réglages, progrès, étoiles, records, historique)
  srs.js       répétition espacée (boîtes de Leitner 0→5), médailles
  session.js   choix de la question suivante + rattrapage des erreurs
  question.js  fait (a, b, c) → question selon le mode ; mauvaises réponses plausibles
  router.js    navigation par l'historique (bouton retour Android OK)
  rewards.js   autocollants et niveaux
js/operations/
  index.js            registre des opérations (+ « Bientôt » sur l'accueil)
  addition.js         familles de calcul mental (compléments à 10, doubles, …)
  multiplication.js   tables 1 à 10
js/ui/        dom (h), keypad, visuals (SVG), sound (Web Audio), speech, confetti, components
js/screens/   home, opMenu, session, results, learn, memory, rewards, parent
              + jeux : bubbles, hunt (chasse au nombre), moles (taupes), boss
js/adventure/ L'AVENTURE (zone à part, ne modifie pas les écrans existants)
  worlds.js    8 mondes × 6 étapes (ids w1-1… = clés de progression, ne pas renommer)
  progress.js  st.adventure = { done: { étape: étoiles }, seen } ; déblocage, amis, couronnes
  map.js       écran 'adventure' (carte, Pilou + amis libérés sur l'étape en cours)
  quest.js     écran 'quest' : joue une étape (quiz, qcm, missing, truefalse, chrono, boss)
  treasures.js écran 'treasures' : sac d'aventurier (amis libérés, couronnes d'or)
  homeCard.js  carte « Mon aventure » de l'accueil
css/adventure.css   style de l'aventure (.adv-*, .world-<id>)
```

### L'aventure

Histoire : le roi Zorglub a capturé les amis de Pilou. Chaque monde finit par un gardien
qui retient un ami : le battre (avant de perdre 5 boucliers 🛡️) libère l'ami (+10 ⭐) et ouvre
le monde suivant. Étapes : 8 questions, réussite à 70 % (1 à 3 étoiles) ; chrono : objectif
`goal` en 60 s. 3 étoiles sur tout un monde = couronne d'or 👑. Les réponses alimentent la
même répétition espacée que le reste de l'appli. Ajouter un monde : une entrée dans `WORLDS`
(+ `.world-<id>` dans `css/adventure.css`). Branchements dans l'existant : `app.js` (3 écrans),
`home.js` (carte), `index.html` (CSS), `sw.js`.

### Concepts

- **Fait** (`fact`) : `{ id, skill, a, b, c, hide?, hideMix?, noSwap?, label? }`.
  L'`id` est stable et sert de clé de progression (`add:7+3`, `mul:6x7`) — ne jamais le
  renommer sans migration, sinon les progrès sont perdus.
- **Famille / skill** : groupe de faits qui partage une stratégie (`t7`, `bonds10`…).
  Le parent coche les familles actives dans l'espace parents (`settings.ops[opId].skills`).
- **Opération** : objet exporté par `js/operations/<nom>.js` :
  `id, name, symbol, emoji, mascotLine, minValue, skillLayout ('chips'|'list'), skills,
  defaultSkills, options, hint(fact) → string[], visual(fact) → svg, distractors(fact) → number[],
  say(a, b, c) → texte lu à voix haute`, et optionnellement `modes` pour restreindre les modes.

### Ajouter une opération (ex. soustractions)

1. Créer `js/operations/subtraction.js` sur le modèle d'`addition.js` (familles dans l'ordre
   pédagogique, astuces, visuel, `say`).
2. L'ajouter à `operations` dans `js/operations/index.js` et la retirer de `comingSoon`.
3. Ajouter `.theme-<id>` dans `css/style.css` (variables `--accent`, `--accent-d`, `--accent-l`, `--va`, `--vb`).
4. Ajouter le fichier à `ASSETS` dans `sw.js` et **incrémenter `VERSION`**.
Les réglages par défaut sont fusionnés automatiquement avec les anciennes sauvegardes.

### Ajouter un mode de jeu

- Mode « question par question » : une entrée dans `MODES` (`kind`, `input`, `timed`) suffit,
  plus le libellé dans `MODE_ORDER`. Le gérer dans `screens/session.js` s'il faut une nouvelle saisie.
- Mode avec écran propre (comme `memory`) : `screen: '<nom>'`, créer `js/screens/<nom>.js`,
  l'enregistrer dans `js/app.js`, l'ajouter à `sw.js`.
- Jeu d'arcade (section « 🕹️ Les jeux » du menu) : entrée dans `GAMES` + `GAME_ORDER`
  (`modes.js`), écran propre comme ci-dessus, style `.game-<id>` (couleurs `--g1`/`--g2`).
  Réutiliser `createSession` (rattrapage des erreurs), `showCorrectionSheet` (correction
  avec visuel + astuce) et `endSheet` de `ui/components.js`. Records : `st.records['<jeu>:<opId>']`,
  à afficher dans `screens/rewards.js` ; historique : `st.history` avec `mode: '<jeu>'`.
  Une opération peut restreindre ses jeux avec `games: ['bubbles', …]`.

## Lancer / tester

```bash
python3 -m http.server 8000      # puis http://localhost:8000
```
(Les modules ES ne fonctionnent pas en ouvrant index.html directement en file://.)

- Le service worker sert le cache d'abord : après une modification, recharger **deux fois**
  (ou DevTools → Application → « Update on reload »).
- **À chaque modification de fichiers livrés : incrémenter `VERSION` dans `sw.js`**, et y
  ajouter tout nouveau fichier.
- Vérifier sur un viewport de téléphone (390×844) et sur PC, et regarder la console.

## Git et déploiement

- Dépôt : https://github.com/vigierAudrey/MathsOwen (branche `main`).
- Hébergement : **GitHub Pages** depuis `main` (racine) → https://vigieraudrey.github.io/MathsOwen/
- Aussi servie par le serveur Hetzner → https://owen.blobsurf.com/MathsOwen/ (accueil commun des 3 applis,
  dépôt `../OwenAccueil`, voir son CLAUDE.md) : le serveur récupère `main` toutes les 2 min.
  `js/core/update.js` (identique dans les 3 applis) recharge l'appli installée dès qu'une nouvelle
  version est publiée (sur un menu, jamais en plein exercice) : **incrémenter `VERSION` reste indispensable**.
- `js/core/sync.js` (identique dans les 3 applis, voir `../OwenAccueil/CLAUDE.md`) : sur un appareil relié,
  la progression et les réglages se synchronisent avec le serveur. `store.js` le prévient via
  `onStoreEvent` ; ne jamais réassigner l'état ailleurs que dans store.js. Le service worker ne met
  jamais `/api/` en cache.
  Chaque `git push` sur `main` met le site à jour (1 à 2 min). Penser à incrémenter `VERSION` dans `sw.js`.
- Messages de commit en français. L'e-mail de commit du dépôt est l'adresse noreply GitHub
  (configurée localement) : ne pas la remplacer par une adresse personnelle (dépôt public).

## Idées prévues (feuille de route)

Soustractions, divisions, compléments à 100, défis du jour, plusieurs profils enfants,
export Play Store via PWABuilder / Capacitor.
