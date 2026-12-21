# Consigne de codage : vue de captation, premier temps

20 décembre 2026, 21 h 25 (Toronto). Fil « Cadrer le mode satellite de Luciole » (Opus).
Cadrage source : `photo-copie/CADRAGE-2026-12-20-mode-satellite.md` (décisions D1 à D19).
État : **APPROUVÉE telle quelle par Grégoire (20 déc., 21 h 23), mots C1-C6 compris.** Codage avec Fable, après la fusion de la PR 182.

## 1. Le but

Sur l'iPad, codex ouvert, une vue réservée à la captation en classe : choisir le groupe qu'on a devant soi, puis photographier une production ou observer, sans chercher ces gestes dans des écrans pensés pour l'ordinateur. Tout entre directement dans le codex, par les chemins qui existent.

Ce lot est à **essayer en classe** (D15). Il ne fixe ni le fichier d'information ni le lot d'importation : ils viennent au deuxième temps, avec le téléphone (D17).

## 2. Ce qui est décidé (Grégoire, 20 déc.)

| N° | Décision |
|---|---|
| D11 | Une vue à part, sorte de « vue simple » réservée à la captation, avec ses quelques gestes en évidence. Pas de refonte des écrans. |
| D13 | La vue de captation est un sous-ensemble de Luciole : aucun geste qui n'existe pas ailleurs. Codex ouvert, elle se prend et se quitte librement. |
| D15 | Premier temps : réunir l'existant (photographier une production, observer). La photo jointe à une observation vient au deuxième temps. |
| D16 | « Copie » est retiré au profit de « production ». |
| D17 | Premier temps sur l'iPad, codex ouvert. Ni fichier d'information, ni lot d'importation, ni téléphone. |
| D18 | Entrée et sortie par le menu de l'en-tête, troisième vue à côté de « Vue simple » et « Vue étendue ». |
| D19 | Un menu du groupe en haut de la vue ; les gestes travaillent sur ce groupe. |

## 3. Dépendance

La vue appelle `PhotoCopie.ouvrir()` (`js/photo-copie.js`), qui n'existe que sur la **PR 182** (branche `lot/photographier-une-copie`, brouillon). Partir de main **après** la fusion de la PR 182, ou de sa branche si Grégoire le demande. Ne pas toucher au contenu de la PR 182.

## 4. Ce qu'il faut construire

### 4.1 La troisième vue

- `js/vue-simple.js` sait déjà basculer entre deux vues (`VueSimple.basculer`, choix gardé dans `localStorage`, rien écrit dans `db`). Y ajouter une troisième valeur, ou un petit module voisin qui suit la même règle : **basculer n'écrit rien dans les données**.
- Le menu de l'en-tête (index.html, autour de `#menu-vue-simple` et `#menu-vue-etendue`) reçoit une troisième ligne, avec sa sous-ligne, sur le même modèle.
- Depuis la vue de captation, le menu offre de revenir à « Vue simple » ou « Vue étendue ».
- La vue de captation n'est jamais la vue de départ d'un codex qui n'a rien (règle `vueAuDemarrage` de `vue-simple-donnees.js` : à lire et à respecter, pas à contourner).
- Zones protégées : `js/config.js` et `js/navigation.js` ne sont pas touchés (même règle que la vue simple). Une section neuve dans index.html, affichée par `afficherSection`.

### 4.2 Le contenu de la vue

De haut en bas, rien d'autre :

1. **Le menu du groupe** : les groupes-cours du trimestre actif. Choisir un groupe passe par le chemin existant (`changerCoursDepuisEntete(id, true)`, `js/contexte.js`), qui règle `groupeCoursActif`. Pas de second écrivain de cette clé.
2. **« Photographier une production »** : gros bouton, appelle `PhotoCopie.ouvrir()` sans argument (la fenêtre demande alors l'étudiant·e et la production). La liste d'étudiant·es de la fenêtre doit être celle du groupe choisi : à vérifier, et à régler dans la vue si la fenêtre lit autre chose.
3. **« Observer »** : gros bouton, qui ouvre la même porte que la pratique du groupe :
   - pratique « Par standards » : l'écran d'observation par le chemin du tableau des cibles (`js/tableau-cibles.js`, geste `data-tc="observer"`, puis `ObservationCibles.ouvrir`) ;
   - autres pratiques : `ObserverCriteres.ouvrir` (`js/observation-criteres.js`).
   Quand la porte n'est pas offerte (aucun critère, aucun·e étudiant·e), la fenêtre existante le dit ; la vue ne réinvente pas ces messages.

Après une photo ou une observation, on revient à la vue de captation, groupe gardé.

### 4.3 Ce que la vue ne montre pas

Aucun résultat, aucune note, aucun tableau (D10, par anticipation du satellite). Pas de « Mettre à jour le codex » ajouté à la vue ; le menu habituel de l'en-tête reste tel quel.

## 5. Hors de ce lot

- Fichier d'information, lot d'importation, téléphone, `navigator.share` (deuxième temps).
- Photo jointe à une observation (D14, D15 : deuxième temps).
- Titre de collecte sans production (D6) : avec un codex ouvert, la production existe ou se crée à l'ordinateur.
- Les services (orthopédagogie, centre d'aide) : leur « Observer » vit dans leur vue. Supposition : la vue de captation est celle de l'enseignant·e seulement. À dire au rapport.
- Le mode anonymisé (QS6) : la vue suit la règle de l'app telle qu'elle est.
- Tout autre « copie » → « production » : fil « Remplacer « copie » par « production » ».

## 6. Mots

Tous **PROPOSÉS**, à valider par Grégoire, listés au rapport un par ligne. Les noms « satellite » et « Luciole entière » sont des noms de travail (QS9) : **ne jamais les écrire dans l'app**.

| Réf. | Où | Proposé |
|---|---|---|
| C1 | Ligne du menu | « Vue de captation » |
| C2 | Sous-ligne | « Photographier et observer en classe » |
| C3 | Titre de la vue | « En classe » |
| C4 | Étiquette du menu du groupe | « Groupe » |
| C5 | Bouton | « Photographier une production » (repris de la PR 182) |
| C6 | Bouton | « Observer » (repris tel quel) |

Aucun emoji (règle du 16 déc.) ; icônes SVG de l'app seulement, s'il en faut.

## 7. Mise en page

- Pensée pour un iPad tenu d'une main : boutons d'au moins 44 px de haut (mesure M1 : 11 contrôles sur 20 de « Préparer » étaient sous 44 px).
- Doit aussi tenir à 390 px de large sans débordement (le téléphone viendra au deuxième temps).

## 8. Essais

- Vitest : la bascule entre trois vues (rien écrit dans `db`), le choix du groupe passe par le chemin existant, la porte d'Observer suit la pratique.
- Chromium : entrer par le menu, choisir un groupe, ouvrir chaque geste, revenir à la vue ; en 1 024 × 768 et en 390 × 844.
- Le verdict WebKit reste celui de l'assemblage, sur le Mac.
- Non jugé ici, à dire au rapport : l'appareil photo réel et l'usage en classe (essai de Grégoire sur l'iPad, sur un petit codex d'essai, jamais son codex dans un aperçu Netlify).

## 9. Livraison

PR en **brouillon**, ni fusion ni mise en ligne. Rapport dans `photo-copie/RAPPORT-…-vue-de-captation.md` : suppositions, mots C1-C6, captures aux deux largeurs, Nouvelles proposées. Version : à placer par Grégoire (la 1.282 suit déjà un ordre décidé).
