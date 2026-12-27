# Rapport : « Tes outils », à composer soi-même

27 déc. 2026, session Fable dans le nuage. Consigne : `plans de travail/CONSIGNE-2026-12-27-tes-outils-a-composer.md`.
Branche `lot/1.307-tes-outils-a-composer`, partie de `main` (1.304.0, `3bcb20e`). PR en brouillon. Ni release, ni Nouvelles, ni fusion.
**Version : la 1.307**, après le ménage du code (1.305 et 1.306), choisie par Grégoire le 27 déc. à 12 h 31.

Ce rapport dit « mesuré » pour ce qui a été éprouvé par un banc, « lu » pour ce qui vient du code, « supposé » pour le reste.

## Ce qui est fait

- `js/accueil-outils.js` (neuf, `window.AccueilOutils`) : la banque, le rangement, le dessin, les gestes. Les fonctions pures sont à part (`AccueilOutils.pur`).
- `js/accueil-aujourdhui.js` : `OUTILS` et l'ancien `genererOutils` sont partis ; l'appel passe au module. L'en-tête ne dit plus « aucune écriture » sans nuance.
- `js/accueil.js` : une garde dans `afficherAccueil` (le redessin attend qu'une carte tenue soit lâchée). `ouvrirWizardPratique` reste, pour les tâches de repli.
- `js/rapport-bug.js` : une ligne dans `noterEcran`. `js/trimestres.js` (`CLES_GLOBALES`), `js/codex.js` (`REGLAGES_DE_L_APPAREIL`) : une entrée chacun.
- `css/accueil-aujourdhui.css` : tout le CSS neuf (classes `.auj-to-*`), et quatorze masques d'icônes en base64, à la façon de ceux d'`index.html`. Les classes `.auj-outils` et `.auj-outil` des services ne sont pas touchées.
- `index.html` : le script et les jetons de cache (`20261227f`). `docs/DATA-OWNERSHIP.md` : la clé `outilsAccueil`, un seul écrivain.
- `js/navigation.js` et `js/config.js` (zones protégées) : **non touchés**. La banque lit `configurationsOnglets` et `COMPARATEUR_VISIBLE`.

## Mesuré

- Vitest : `tests/unit/accueil-outils-2026-12-27.test.js`, 32 essais verts. Suite entière jouée une fois : 16 699 verts sur 16 702 ; les trois rouges venaient de ce lot (la ligne de `dossiersService` déplacée dans `CLES_GLOBALES`, une fonction au-dessus de 15, quatorze pauses de trop dans la spec) ; corrigés et rejoués seuls, verts. La suite entière n'a pas été rejouée après ces corrections.
- Playwright sous **Chromium** (le nuage n'a pas WebKit) : `tests/integration/accueil-tes-outils-2026-12-27.spec.js`, 12 essais verts : au repos, chaque destination, le réglage (retirer, annuler, garder, banque, cartes de départ, « Terminé », rechargement), le vide, la souris, le doigt (appui long, glisser, `pointercancel`, balayage rapide), la banque au doigt avec défilement au bord et redessin remis, le clavier, la sortie du réglage, les cinq secondes, la démo, le codex exporté puis rouvert dans un espace neuf.
- Vérification adverse : quatre mutations du module (délai à 100 ms, garde de la démo retirée, écrans disparus effacés au rangement, `pointercancel` qui garde l'ordre) font rougir chacune un essai.
- `accueil-epure-2026-11-07.spec.js` : ses trois essais des huit outils sont retirés, avec un renvoi ; la vérification de chaque destination vit dans la spec neuve. Son essai du pied de page est rouge sous Chromium, comme sur la base (connu, noté aux lots de la 1.304).
- Captures (Chromium) : `/mnt/project-files/accueil-raccourcis/captures-code/`, 1180 et 820 px, clair et sombre, au repos et en réglage.

**Non mesuré** : Safari et l'iPad. Le doigt est simulé par des `PointerEvent` de type « touch » ; le défilement natif sous le doigt (un balayage qui fait défiler la page, la page retenue pendant un glissement) ne se juge que sur l'appareil. Le verdict WebKit se fait sur le Mac à l'assemblage.

## Une trouvaille corrigée dans le lot

Dans l'application, une transition héritée s'applique aux cases : `order` s'anime comme un nombre, et les cartes arrivaient en retard sous le pointeur (mesuré : la carte glissée finissait à la deuxième place). La maquette, hors de l'application, ne pouvait pas le montrer. Corrigé par `transition: none` sur `.auj-to-case`. La règle d'origine n'a pas été cherchée.

## Écarts avec la maquette ou la consigne

1. Le titre « Tes outils » garde l'allure des titres de section de l'accueil (petit, gris), pas le grand titre de la maquette.
2. Annonce neuve pour le clavier : « Trimestre : position 3 sur 8 » (la consigne veut chaque geste annoncé ; la maquette n'avait pas ce texte).
3. L'avis (« Présences : ajoutée ») s'affiche au bas de l'écran comme dans la maquette, et sert aussi d'annonce au lecteur d'écran. Le témoin « Enregistré » de l'application paraît en plus, à chaque geste.
4. En réglage, un clic qui suit un lâcher ne compte pas pendant 350 ms (comme la maquette) : « Annuler » touché dans ce tiers de seconde est ignoré.
5. Aide (T6) : réponse acceptée par Grégoire le 27 déc. 2026 (13 h 14, Toronto) et posée dans Aide › Questions fréquentes, « Questions sur l'utilisation » (index.html), sans la virgule devant « et la banque ».

## Stock et source

Rien n'est écrit chez personne à la mise à jour : sans `outilsAccueil`, l'écran montre les huit cartes de départ. La clé ne s'écrit qu'au premier changement. Une carte dont l'écran disparaît reste rangée, ignorée à l'affichage.

## À confirmer par Grégoire, en une fois

**Suppositions de la consigne** : S1 à S7, codées telles quelles.

**Suppositions de plus**
- S8. Un appui long à la souris (480 ms) fait aussi entrer en réglage, comme au doigt.
- S9. En réglage, la banque n'offre pas « Interventions » différemment sur un service : l'accueil de l'enseignement seul est visé, les services gardent le leur.
- S10. Les noms des onglets de la banque (« Cadre », « Évaluation »…) se lisent sur les boutons de la navigation.

**Textes** : T1 à T4 de la consigne, tels que dans la maquette, plus « [Trimestre] : position 3 sur 8 ».

**T5, descriptions relues contre l'infobulle de chaque sous-onglet (lu, `js/accompagnement-contenu-hover.js`)**. Trois ne disent pas ce que fait l'écran :
- « Dépistage » : « Repérer qui a besoin d'aide ». L'écran porte les réglages du dépistage (la grille suivie, les seuils, SOLO et RàI). Proposé : « Les réglages du dépistage ».
- « Bilan » : « Ton retour sur le trimestre ». L'écran compose un bilan réflexif auprès des étudiant·es. Proposé : « Le bilan réflexif de fin de trimestre ».
- « Animation » : « Équipes, minuterie et autres outils ». L'infobulle nomme les questions flash, le tirage au sort, les équipes et la modélisation ; aucune minuterie n'a été trouvée dans la page (cherché par grep dans `js/boite-outils.js` et dans la section d'`index.html`, pas à l'écran). Proposé : « Questions flash, tirage au sort, équipes ».
Les autres concordent.

**Accepté par Grégoire le 27 déc. 2026, 13 h 01** (« j'accepte les remplacements ») : les trois descriptions proposées sont codées (« Les réglages du dépistage », « Le bilan réflexif de fin de trimestre », « Questions flash, tirage au sort, équipes »).

**T6, réponse de l'Aide** (acceptée et codée le 27 déc.) : « Comment changer les cartes de "Tes outils" ? » Réponse : « Sur l'accueil, touche la petite icône de réglage à droite de "Tes outils", ou garde le doigt sur une carte. Le "−" retire une carte, glisser la déplace, et la banque, dessous, en ajoute. Les deux premières cartes, marquées "Récent", sont les derniers écrans ouverts : le "+" en garde une. "Terminé" referme le réglage. »

**Dessins partagés** (aucune icône neuve dessinée) : `groupe` sert à « Trimestre » et à « Étudiant·es » ; `presences` à « Calendrier » et à « Présences ».

## Pour l'assemblage

- Fichiers communs avec les PR 314 à 318 (1.305), selon la consigne : `index.html`, `BACKLOG.md`, `docs/DATA-OWNERSHIP.md`, `js/trimestres.js`. Le sixième lot de la 1.305 et la 1.306 n'ont pas été comparés.
- Plafonds des sentinelles : aucune fonction neuve au-dessus de 15 ; aucune pause neuve dans les specs (le temps de la spec est celui de l'horloge de Playwright).
- Fiche #1415 au BACKLOG (dernier numéro vu : #1414 sur les branches de la 1.305) ; à renuméroter si collision.
- Les Nouvelles de la 1.307 doivent nommer l'icône de réglage : elle est discrète.
- Portes de Grégoire sur l'iPad : appui long, glisser, balayage qui défile, glisser depuis la banque, Safari en clair et en sombre.

## Ce que Grégoire a validé le 27 déc. 2026 (heure de Toronto)

- 13 h 01 : les trois descriptions de cartes (Dépistage, Bilan, Animation). Codées.
- 13 h 14 : la réponse de l'Aide (T6). Codée dans Aide › Questions fréquentes ; la sentinelle du lot 2d de l'Aide nomme la question neuve et vérifie que les mots cités sont ceux de l'écran.
- 13 h 15 : S1 à S8, présentées en huit points par le coordinateur (« c'est bon »). Aucun changement de code.
- NON présentés, gardés tels quels : S9 et S10 (détails internes), les textes T1 à T4 (déjà vus dans la maquette approuvée). Ce ne sont donc pas des validations explicites.
- Reste : l'essai sur Safari et sur iPad. La mise en ligne n'est pas approuvée ; l'assemblage de la 1.307 vient après la 1.306.
