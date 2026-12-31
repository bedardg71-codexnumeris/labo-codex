# Mandat : verdict WebKit de la 1.317.0 (démarches, espaces des services d'aide, parcours de la pratique, Réglages)

Écrit le 30 déc. 2026 (Toronto) par le fil « Assembler la version 1.317.0 » (Opus). Réunion, release et Vitest faits dans le nuage.

PRÊT (30 déc., 23 h). La 1.316.0, qui contient la 1.315.0, est en ligne et sur `main` (`f34b2d3c9`) ; `main` est jointe à la branche et la release est refaite. Il manque le redémarrage du Mac par Grégoire.

FUSION ET MISE EN LIGNE DE LA 1.317.0 : PAS approuvées. Grégoire a accepté l'assemblage le 30 déc. à 19 h 10 (Toronto) et validé les Nouvelles et la phrase neuve des démarches à 19 h 38. La PR 369 n'en fait pas partie.

```
Mandat : verdict WebKit de la 1.317.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. La garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.317.0-2026-12-30` (sommet : le sha donné au lancement), qui part de `origin/main` `f34b2d3c9` (1.316.0 en ligne) : « Préparer une production » (402), « Recevoir les productions » (405), « Mettre ta classe en place » (406), espaces des services d'aide (403), parcours « Choisir ta pratique de notation », fiche d'aide, « ? » retirés du profil et du PDF (404), Réglages › Préférences (407) et › Données (408), bas de page (409). Ne refais ni la réunion ni la release.

1. Ouverture : comme au point 1 du mandat de la 1.316.0 (`plans de travail/MANDAT-2026-12-30-assemblage-1.316.0.md`), avec les sha de ce lancement, l'arbre `../labo-codex-1.317.0` et un redémarrage du Mac fait depuis la fin du verdict de la 1.316.0. Playwright : celui de la branche.

2. Vitest entier (depuis `tests/`), vert. `sentinelle-lot-A1-archive-sans-copier` (« TÉMOIN — des empreintes lancées sans s'attendre ») a rougi une fois dans le nuage, puis trois fois vert seul : rejoue-le seul avant de conclure.

3. Avant le verdict, d'un trait. EN PREMIER, les essais d'appui, verts au PREMIER essai : `demarche-production-2026-12-30` et `demarche-grille-2026-12-30` (« quitter un champ en appuyant sur un bouton »), `demarche-recevoir-2026-12-30` (« la file change pendant un appui »), `demarche-classe-2026-12-30` (« quitter une date en appuyant plus bas »), `demarche-cartouche-2026-12-30` (« quitter le nom en appuyant »). Puis les bancs neufs en entier : ces cinq-là, `parcours-pratique-2026-12-30`, `reglages-preferences-2026-12-30`, `services-deux-espaces-2026-12-30`. Puis les bancs accordés depuis : `deux-temps-modelisation-2026-11-12`, `essai-novice-lot2-moteur-2026-11-14`, `en-tete-epure-2026-11-07`, `profil-graphique-polaire-2026-12-29`, `moyenne-du-groupe-2026-12-30`. RIEN D'AUTRE avant le verdict : les autres bancs touchés y sont tous. Au verdict de la 1.316.0, 58 bancs joués avant avaient coûté 17 points de mémoire et un second redémarrage ; Grégoire dort et ne pourra pas en faire un. Un rouge : rejoue-le une fois ; encore rouge, et pas à la base des rouges connus POUR LA MÊME INSTRUCTION : ne lance pas le verdict, dis-le, joue les autres bancs du point 3 en reconnaissance, puis applique le point 3 bis.

3 bis. BANC ACCORDÉ EN ROUTE (règle 18, cas 2), autorisé d'avance. Quand le point 3 ou le verdict montre un banc à accorder, décris-le dans ta réponse (essai, instruction, reçu, cause mesurée) et ne modifie rien. Le fil d'assemblage peut pousser un nouveau sommet sur la branche. Refais `git fetch` toutes les dix minutes, au plus une heure. Un nouveau sommet s'accepte sans autre accord SEULEMENT si l'ancien en est l'ancêtre, si `origin/main` n'a pas bougé (hors documents `.md`) et si `git diff --name-only ancien..nouveau` ne rend que des fichiers de `tests/` ou de `plans de travail/`. Avance alors par `git merge --ff-only`, rejoue le banc accordé, puis joue le verdict DE ZÉRO. Tout autre changement, ou rien après une heure : rapport et arrêt.

4. Verdict complet sous WebKit : même commande, mêmes règles et mêmes rouges connus qu'au point 4 du mandat de la 1.316.0, complétés par le rapport de son verdict  `plans de travail/RAPPORT-2026-12-30-assemblage-1.316.0.md` (§ 4.1 : les 13 rouges ; § 4.2 : les 24 verts au second essai ; aucun rouge neuf). `profil-graphique-polaire-2026-12-29` et `moyenne-du-groupe-2026-12-30`, accordés depuis, n'ont pas été rejoués sur le Mac : un rouge y est à expliquer.
   POINTS D'ATTENTION :
   (a) AUCUNE NOTE NE CHANGE, ni aucun niveau inscrit. Un écart de note est un arrêt. Changement VOULU d'affichage : une production notée sans grille montre « (42,4 %) », plus « (? 42,4 %) », au profil et dans le PDF.
   (b) LES DONNÉES D'AVANT NE CHANGENT PAS : la mise à jour n'écrit aucune clé. `productionEnChantier` et `receptionEnChantier` (par trimestre) ne naissent que d'un geste dans une démarche. Les anciennes préférences (`sisDefaut`, `modeExpert`, vol des lucioles) restent enregistrées ; plus rien ne les lit.
   (c) MENUS NATIFS : sous Safari du Mac, tout menu d'une démarche mesure 46 px. Celui du jour (« Mettre ta classe en place », étape 2) était oublié : corrigé ici, jamais vu sur le Mac. Regarde aussi les champs de date et d'heure de la même étape.
   (d) Dix parcours au menu (« 1 sur 10 ») ; `en-tete-epure:178` accordé.
   (e) Mots changés, voulus : « Ouvrir un Codex » devient « Ouvrir une configuration partagée » ; « Vue étendue » et « Vue orthopédagogie » deviennent « Espace enseignement », « Espace orthopédagogie », « Espace centre d'aide », « Espace services d'aide ».
   (f) Compare toujours l'INSTRUCTION qui échoue, contre la version EN LIGNE.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.317.0.md`, poussé après le jeton, comme au point 5 du mandat de la 1.316.0.

6. ARRÊT. Ta session ne met rien en ligne et ne fusionne rien. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion.
```

## Fait dans le nuage avant ce mandat

- Réunion : conflits d'`index.html` limités aux jetons anti-cache ; deux bancs corrigés des deux côtés, la version de la 1.316.0 gardée.
- Trouvé et corrigé à l'assemblage : (1) le menu « Jour » de « Mettre ta classe en place » n'avait pas `vs-select` (22 px sous Safari du Mac) ; sentinelle `demarches-menus-safari-2026-12-30`, contre-éprouvée. (2) Quitter Annoter pendant qu'une production déjà évaluée s'ouvre : la fin de l'ouverture ramenait à Annoter et laissait un écran vide (`chargerEvaluationExistanteSiPresente`, js/travaux-ui.js ; code déjà présent en 1.316.0, plus facile à atteindre depuis « Recevoir les productions »). Essai neuf dans `demarche-recevoir`, contre-éprouvé. (3) Un essai unitaire de l'accueil ne connaissait que deux démarches ; `en-tete-epure:178` n'acceptait qu'un chiffre au rang.
- VRAIE mise à jour 1.316.0 vers 1.317.0 par « Recharger » (Chromium) : démo et petit groupe fictif ; aucune clé changée, aucun écart sur les notes simulées dans les pratiques de la démo, ouverture sans réseau, aucune erreur de page. Rejouée sur le code final.
- Vitest entier sur le code final : 17 657 verts. Textes de l'Aide sur la grille et la cartouche ajoutés le 30 déc. à 19 h 59 (accord de Grégoire), après la mise à jour réelle et les bancs Chromium : `index.html` seulement.
- Chromium, 58 fichiers (touchés, neufs, voisins) puis neuf fichiers d'Annoter et d'Évaluer. Rouges aussi sur la 1.316.0 (`0f24db91c`), donc des rouges de Chromium, PAS des rouges connus de Safari : `1028-archiver-copies:245`, `e1-archiver-trimestre:141`, `e3-renvoyer-trimestre:251`, `en-tete-epure:29`, `:103` et `:129`, `ortho-menu-vue-orthopedagogie:183`, `ortho-lot-3-navigation-et-menu:77`, `vue-simple-modeles-actuels-epingles:134`, `profil-travaux-761:48` (`ERR_FAILED`, réseau du nuage).
- Intermittents sous charge, sans cause établie : `codex-1012-avertissement:323` (rouge une fois ici, une fois sur la 1.316.0, vert une fois ici), `bibliotheque-ia-2026-12-22:205` (rouge une fois, puis vert), `je-regarde-evaluer-2026-11-18:426` (rouge une fois, puis deux verts ; `:338` rouge une fois sur la 1.316.0). Rouges aux deux essais sous Safari, ils restent à expliquer.
- `demarche-recevoir:74` était rouge 2 fois sur 15 : c'était le défaut (2) ; 20 verts sur 20 depuis.
- Suite WebKit de GitHub, passage 52874436640 sur `737e3049d` (WebKit de Linux) : 2 944 verts, 19 au second essai, 45 rouges, dont 31 hors de sa liste. Comparée aux passages de la 1.315.0 (52847924421) et de la 1.316.0 (52825843660), 10 rouges sont neufs :
  - quatre bancs périmés, ACCORDÉS (dix parcours au lieu de neuf, « Espace services d'aide ») : `deux-temps-modelisation:47`, `essai-novice-lot2-moteur:315` et `:349`, `vue-simple:1468`. Verts sous Chromium.
  - cinq de `demarche-recevoir-2026-12-30` (`:74`, `:166`, `:226` aux trois largeurs), tous à la même attente (« Classées » après « Oui, importer »). Verts sous Chromium. Cause : le WebKit de Playwright refuse un fichier en base, sous Linux comme sur le Mac (« famille A », mesurée à la 1.278.0). Le banc n'avait pas le relais prévu (`harness/fichiers-en-base-webkit.js`) : ajouté le 30 déc. Ce relais ne juge PAS le rangement d'un vrai fichier : sous Safari, l'import de « Recevoir les productions » se vérifie à la main ou avec un profil permanent.
  - `codex-de-depart:51` (« Recevoir les productions ») : le rappel de la copie de secours (1,5 s après l'ouverture) s'ouvre avant le clic. Ce code n'a pas changé ; vert sous Chromium. À rejouer une fois.
  - Rejouée sur `8201f2d10`, passage 52881268546 : 2 951 verts, 22 au second essai, 35 rouges, AUCUN neuf (chacun rouge ou instable aussi en 1.315.0 ou en 1.316.0). Les dix ci-dessus sont verts.
- PAS éprouvés : Safari, l'iPad, un vrai ZIP de Léa dans « Recevoir les productions ». Le skill des consignes n'est pas validé : sa zone reste cachée.
