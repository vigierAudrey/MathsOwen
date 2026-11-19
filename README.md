# 🦉 Maths Owen

Application pour apprendre le **calcul mental** et les **tables de multiplication** en s'amusant
(conçue pour un enfant de 7 ans). Elle fonctionne sur smartphone, tablette et PC, s'installe
comme une vraie application et marche **hors connexion**.

👉 **Jouer / installer : https://vigieraudrey.github.io/MathsOwen/**

## Ce qu'il y a dedans

**Additions**, en familles de calcul mental dans l'ordre conseillé :
+1/+2 · amoureux de 10 · doubles · jusqu'à 10 · presque-doubles · +10 · passer la dizaine ·
+9 malin · dizaines · jusqu'à la dizaine.

**Multiplications** : tables de 1 à 10, que le parent coche lui-même.

**7 façons de jouer** : 📖 J'apprends (avec cache-cache) · ✏️ Je calcule · 🎯 Je choisis ·
🕵️ Le nombre caché · 👍 Vrai ou faux · 🃏 Memory · ⏱️ Défi chrono (avec records).

Jeux d’arcade : 🫧 Les bulles · 🎯 La chasse au nombre · 🐹 Les taupes · 👾 Le boss (6 monstres à battre).

**Pour mémoriser** :
- Les calculs ratés reviennent plus souvent (répétition espacée).
- Chaque erreur montre une image (cadres de 10, points) et une astuce.
- Le bouton « Rejouer mes erreurs » propose une courte séance sur les calculs ratés.
- Les calculs peuvent être lus à voix haute (option).

**Pour s'amuser** :
- On gagne des étoiles ⭐ et des niveaux (de 🐣 à 🐉), et on collectionne 40 autocollants.
- Des médailles 🥉🥈🥇 récompensent chaque table, et les bonnes séries 🔥 sont fêtées.
- Confettis, sons, et Pilou le hibou qui réagit.

**Espace parents** (protégé par un petit calcul) :
- Choisir les tables et les familles, le prénom, le nombre de questions, la durée du chrono, le son et la voix.
- Voir les progrès calcul par calcul, les calculs les plus difficiles et l'historique.
- Exporter / importer la sauvegarde.

## Essayer sur l'ordinateur

```bash
cd MathsOwen
python3 -m http.server 8000
```
Puis ouvrir http://localhost:8000

## Mettre en ligne pour l'installer et la partager

Ce sont des fichiers statiques : n'importe quel hébergement gratuit convient (GitHub Pages,
Netlify, Vercel…). Il faut une adresse **https** pour que l'installation fonctionne.
Le plus simple : glisser le dossier sur https://app.netlify.com/drop.

**Installer sur le téléphone** : ouvrir le lien puis
- Android (Chrome) : menu ⋮ → « Installer l'application » / « Ajouter à l'écran d'accueil » ;
- iPhone (Safari) : bouton Partager → « Sur l'écran d'accueil » ;
- PC (Chrome/Edge) : icône d'installation dans la barre d'adresse.

Pour partager, il suffit d'envoyer le lien. Chaque appareil garde ses propres progrès, et l'on peut changer le prénom dans l'espace parents.

## Structure

Voir [CLAUDE.md](CLAUDE.md) (architecture, ajout d'une opération ou d'un mode).
