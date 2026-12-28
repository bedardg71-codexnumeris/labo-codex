# Cadrage et consigne : « Tes outils », à composer soi-même

Écrit le 27 déc. 2026 (Opus), fil « Composer l'accueil avec des raccourcis ».

- **Feu vert de Grégoire** : 27 déc., 12 h 28, « On est prêt à cadrer et coder » (cmsg_01RKzinztM57Dr587zTUePXbQs3hJLLtD8mZKLGRMYhY4C). Il vaut pour le codage en PR **brouillon**. Ni fusion ni mise en ligne. **Numéro de version : pas choisi**, c'est à lui.
- **Maquette approuvée** (« Ça fonctionne bien », 12 h 06) : https://claude.ai/artifact/VQUv2BUBQH9fmxcizRe3mf ; source `/mnt/project-files/accueil-raccourcis/` (`tpl.html`, `build.py`, `maquette-1/index.html`). Elle fait foi pour les gestes et l'aspect, sauf ce que le § 2 corrige.
- Codage avec Fable, une seule PR.

Lu au code sur `main` (`3bcb20e7e`, 1.304.0). Ce document dit « lu » pour ce qui vient du code, « supposé » pour le reste. Rien n'a été mesuré dans l'application ; la maquette a été éprouvée au doigt simulé (Chromium) et par Grégoire sur son appareil.

## 1. Ce qui est décidé (Grégoire, 27 déc.)

1. Seule la section « Tes outils » change. L'agenda et les trois cartes du haut restent tels quels.
2. En tête, **deux cartes récentes**, placées toutes seules. Ensuite, les cartes que l'enseignant·e choisit, dans l'ordre et le nombre voulus.
3. **Un seul jeu** de cartes, pas un par moment du trimestre.
4. Une carte est un **simple raccourci** vers un écran déjà accessible par les onglets. Rien de plus.
5. Gestes de l'écran d'accueil de l'iPad : appui long, « − » pour retirer, glisser pour déplacer.
6. On entre en réglage par la **petite icône des palettes** (`icons/luciole/reglages.svg`), même infobulle et même `aria-label` : « Personnaliser ». On en sort par le mot « Terminé ».

## 2. Ce que le code change à la maquette

1. **Départ : les huit outils d'aujourd'hui**, pas les six de la maquette. Personne ne doit perdre une carte à la mise à jour. Correspondance, dans l'ordre actuel : `conception-carte`, `calendrier-trimestre`, `conception-pratiques-notation`, `evaluations-importer`, `evaluations-annoter`, `suivi-groupe`, `suivi-profil`, `evaluations-tableau`.
2. **« Régler ma pratique » ouvre aujourd'hui l'assistant en fenêtre.** Devenue un raccourci, la carte « Pratiques » mène à Conception › Pratiques sans l'ouvrir (décision 4). `ouvrirWizardPratique` (js/accueil.js) sert aussi aux tâches de repli de l'accueil : ne pas la retirer dans ce lot.
3. **Sans carte récente, rien ne les remplace** : au premier lancement, les huit cartes seules. Aucune carte vide.
4. **L'accueil était en lecture seule.** Il écrit maintenant une chose : le choix des cartes. Corriger l'en-tête de `js/accueil-aujourdhui.js`, qui dit « aucune écriture ». Il ne calcule toujours aucune note.

## 3. Règles

### La banque
- Une carte par sous-onglet de Cadre, Conception, Évaluation, Suivi et Labo. Pas l'Aide ni les Réglages. La liste des écrans et les titres se lisent dans `configurationsOnglets` (js/config.js), jamais recopiés : un onglet renommé renomme sa carte. Seuls la description et l'icône sont écrites ici, par identifiant.
- Un sous-onglet sans description ni icône dans la table apparaît quand même (titre seul, icône `document`) ; un essai rougit pour qu'on complète la table.
- Respecter `COMPARATEUR_VISIBLE` pour « Exploration ».
- « Tableau blanc » **n'est pas dans la banque** tant que l'outil n'existe pas (la maquette le montrait « À venir » : ne pas le coder).
- Une carte enregistrée dont l'écran n'existe plus est ignorée à l'affichage, sans être effacée du rangement.

### Les récentes
- Deux au plus, la plus récente d'abord. Une carte déjà choisie n'y paraît pas une seconde fois.
- Source : l'observateur d'écran existant (`noterEcran`, js/rapport-bug.js, qui appelle déjà le compteur). Ne pas toucher à `navigation.js` ni à `config.js` (zones protégées) ; si c'était impossible, arrêter et le dire.
- **Un écran ne compte qu'après cinq secondes affiché.** Lu : ouvrir un onglet affiche d'office son premier sous-onglet ; sans ce délai, « Mon matériel » serait récent chaque fois qu'on passe par Conception.
- La vue simple, les services et la démo n'y inscrivent rien.

### Le rangement
- **Le choix des cartes** : clé neuve `outilsAccueil`, `{ version: 1, cartes: ['conception-carte', …] }`. Globale (`CLES_GLOBALES`, js/trimestres.js) : elle ne change pas d'un trimestre à l'autre. Elle voyage donc avec le codex, du Mac à l'iPad. À la fusion de deux codex, celle de l'appareil reste, sans question (`REGLAGES_DE_L_APPAREIL`, js/codex.js). Absente = les huit de départ. L'inscrire à `docs/DATA-OWNERSHIP.md`, avec un seul écrivain.
- **Les récentes** : `localStorage`, `laboCodex.outilsRecents`, sur l'appareil seulement. Dans le codex, chaque changement d'écran l'aurait marqué « Non enregistré ». `effacer.html` vide déjà tout le `localStorage` (lu) : rien à y ajouter. Lecture et écriture sous `try/catch`.
- Écrire à « Terminé » et après chaque geste ; une écriture refusée se dit comme ailleurs dans l'app, et l'écran revient à ce qui est rangé.
- En démo : mêmes cartes, rangées au même endroit. Vérifier que l'entrée et la sortie de la démo ne les touchent pas.

### Les gestes
- Reprendre la mécanique de la maquette. Deux pièges qu'elle règle :
  - pendant un glissement, les cartes changent de place par `order` (CSS) et **jamais dans le DOM** ; on réordonne le DOM au lâcher, sinon l'iPad peut perdre le doigt ;
  - au doigt, une carte ne part qu'après un court appui (170 ms en réglage, 480 ms hors réglage), pour que la page défile encore. `touchmove` non passif, `preventDefault` seulement pendant un glissement.
- Un `pointercancel` remet l'ordre d'avant. Un clic qui suit un glissement ne compte pas.
- Annuler (le dernier geste, plusieurs fois), « Cartes de départ », Échap pour sortir.
- **Au clavier** : flèches pour déplacer la carte, Suppr pour la retirer ; chaque geste annoncé (`role="status"`). Le focus reste sur la carte déplacée ; après un retrait, il va à la suivante. Le tremblement s'arrête avec `prefers-reduced-motion`.
- Le redessin de l'accueil (`redessinerAccueilSiVisible`, `afficherAccueil`) ne doit ni interrompre un glissement ni faire sortir du réglage. Quitter l'accueil sort du réglage.
- Écouteurs posés une fois, sans fuite : l'accueil se redessine par `innerHTML`.

### L'aspect
- Toute la carte est le bouton ; plus de bouton à l'intérieur. Icône, nom de l'onglet, description.
- Les récentes : contour seul, sans fond, avec le mot « Récent ». En réglage, « + » (« Garder ») au lieu de « − ».
- Icônes : dessins de `icons/luciole/` seulement, une seule couleur, aucun emoji. Un masque par `url()` ne charge pas en `file://` (commentaire d'`index.html`) : suivre la façon déjà en place. Deux écrans peuvent partager un dessin (la maquette le fait pour Calendrier et Présences, Trimestre et Étudiant·es) : le signaler à Grégoire dans le rapport, ne pas dessiner d'icône neuve.
- Quatre colonnes dès 820 px, deux en dessous. Tailles, hauteurs, contrastes et palette : ceux des 1.297 et 1.298. Aucune variable CSS hors palette. Cibles de 44 px.
- Tout le CSS neuf dans `css/accueil-aujourdhui.css`.

### Hors du lot
- L'accueil des **services** (centre d'aide, services adaptés) garde ses quatre outils : la vue n'a que ces quatre écrans. Il utilise les classes `.auj-outils` et `.auj-outil` : ne pas changer leur aspect chez lui.
- La vue simple. La carte « Tableau blanc ». Un jeu par moment du trimestre.

## 4. Où

- Module neuf `js/accueil-outils.js` : la banque, le rangement, le dessin, les gestes. Les fonctions pures (liste affichée à partir du choix et des récentes, déplacer, retirer, ajouter, nettoyer) à part, pour les essais.
- `js/accueil-aujourdhui.js` : `OUTILS` et `genererOutils` partent ; l'appel passe au module.
- `js/rapport-bug.js` : une ligne dans `noterEcran`. `js/trimestres.js`, `js/codex.js` : une ligne chacun.
- `index.html` : le script et les jetons de cache (jour du build).
- Compteur de pages : aucun geste neuf. La liste de Plausible est fermée et validée par Grégoire.

**Base** : `main` (1.304.0). Vérifié : les PR 314 à 318 (1.305) ne touchent ni l'accueil, ni la navigation, ni `codex.js`. Fichiers communs : `index.html`, `BACKLOG.md`, `docs/DATA-OWNERSHIP.md` et `js/trimestres.js` (autres endroits du fichier). La 1.306 n'est pas écrite : à comparer à l'assemblage.

## 5. Vérification

- Vitest : fonctions pures ; clé absente, abîmée, écran disparu, doublons, liste vide ; récente déjà choisie ; délai de cinq secondes ; table complète (chaque sous-onglet a sa description et son icône) ; la clé est globale et la fusion garde celle de l'appareil. Puis la suite entière une fois.
- Playwright, au doigt et à la souris : appui long, glisser d'un trait, retirer, annuler, garder une récente, ajouter au toucher, glisser depuis la banque avec défilement au bord, balayage rapide qui défile, clavier, rechargement, codex exporté puis rouvert.
- `accueil-epure-2026-11-07.spec.js` vérifie les huit outils, leurs boutons et leurs destinations : l'accorder à la décision, sans perdre la vérification de chaque destination. Parcours et bulles qui visent `.auj-outil` : les chercher.
- Captures à 1180 et 820 px, clair et sombre, au repos et en réglage.
- Safari et l'iPad restent à voir par Grégoire, jamais avec son codex dans un aperçu Netlify.
- Données fictives seulement : le dépôt est public.

## 6. À confirmer par Grégoire après le codage, en une fois

**Suppositions**
- S1. Départ : les huit outils d'aujourd'hui, sous le nom de leur onglet (« Préparation » devient « Alignement », « Travaux » devient « Préparer », etc.).
- S2. « Pratiques » mène à la page, sans ouvrir l'assistant.
- S3. Un écran devient récent après cinq secondes.
- S4. Le choix des cartes suit le codex ; les récentes restent sur l'appareil.
- S5. À la fusion de deux codex, les cartes de l'appareil restent.
- S6. La démo montre les mêmes cartes et n'inscrit aucune récente.
- S7. Les services gardent leurs quatre outils.

**Textes** (ceux de la maquette)
- T1. « Personnaliser » (infobulle) · « Terminé » · « Annuler » · « Cartes de départ » · « Récent »
- T2. « Ajouter une carte » · « Touche une carte pour l'ajouter à la fin, ou garde le doigt dessus un instant et glisse-la à sa place. » · « Déjà là »
- T3. « Aucune carte choisie. Touche l'icône de réglage pour en ajouter. » · en réglage : « Aucune carte choisie. Ajoutes-en une depuis la banque, plus bas. »
- T4. Annonces : « [Présences] : ajoutée » · « [Présences] : retirée »
- T5. Les descriptions des cartes, telles que dans la maquette (les relire contre ce que fait vraiment chaque écran ; signaler celles qui sont fausses).
- T6. Aide : une réponse neuve, « Comment changer les cartes de "Tes outils" ? », à proposer. L'icône est discrète : l'Aide et les Nouvelles doivent la nommer.

Rapport : `plans de travail/RAPPORT-2026-12-27-tes-outils-a-composer.md`, avec cette consigne copiée au même endroit. Fiche au `BACKLOG.md` (numéro à prendre au moment du codage ; dernier vu : #1414).
