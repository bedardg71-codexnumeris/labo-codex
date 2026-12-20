# Consigne de codage – 1.281 (20 décembre 2026)

> Écrite par Claude (Opus), fil « Proposer le contenu de la 1.281 », sur main `a5f8f8c` (1.280.1 + relais).
> Codage : **Fable** (règle du projet). Une PR en **brouillon** par lot, vers `main`. Ni fusion, ni release, ni mise en ligne.
> Contenu choisi par Grégoire le 18 déc. 2026 (7 h 51, Toronto) : lots A et B. Ajout du 20 déc. (plan de match vers le hors-ligne) : lot C, **sous réserve de la réponse de Grégoire à Q10** du cadrage hors-ligne ; ne pas le coder avant ce « oui ».
> Faits « lus » = lus dans le code de `a5f8f8c`, pas vus à l'écran. À vérifier par un banc avant de coder dessus.
> PR 176 (« Afficher : Niveau | Note chiffrée » au tableau de notation) et 177 (noms scouts élargis) : brouillons déjà codés, fondus dans la 1.281 par Grégoire le 20 déc. (9 h 29, « oui, on fonds les PR »). Rien à recoder ; ils touchent le tableau de notation, pas `js/codex.js`. Ils se réunissent à l'assemblage.

## Règles communes

- Chaque lot part de `main` à jour. Banc Vitest pour le cœur pur, banc Playwright pour le geste (Chromium dans le nuage, avec `export LANG=C.UTF-8 LC_ALL=C.UTF-8` ; WebKit au verdict du Mac).
- Contre-épreuve : chaque essai neuf doit rougir sur `main` d'aujourd'hui.
- Tout texte d'écran neuf est listé dans le rapport du lot (numéroté), pour validation par Grégoire. Aucun emoji (règle du 16 déc.). Guillemets français, tutoiement.
- Jetons anti-cache : `node scripts/verifier-anticache-stage.mjs` à la main avant chaque commit (le crochet pre-commit n'est pas installé dans un clone du nuage).
- Aucune écriture en masse dans les données d'un utilisateur, hors ce que la décision Q2 du lot A autorise expressément.
- Un rapport par lot dans `plans de travail/`, copie dans `/mnt/project-files/plan-1.281/`.

---

## Lot A – la démo et l'ouverture d'un codex (#1312, #1313, #1314, #1308)

Défauts vécus par Grégoire sur l'iPad les 24 et 25 nov. (aperçus n° 58, 60, 62).

### Décisions de Grégoire
- **Q1, #1312 (18 déc. 8 h 11)** : ouvrir un codex pendant la démo **quitte la démo d'office**, sans question.
- **Q2, #1313 (18 déc. 8 h 11)** : à « Remplacer », **retirer d'office** ce que le fichier ne porte pas, dans le périmètre de la purge de #336 (clés namespacées par trimestre, fichiers non référencés). Bibliothèques, préférences et clés globales jamais touchées.
- **Q3, #1314** : texte proposé le 18 déc. (ci-dessous), **À VALIDER** : la carte est encore ouverte. Le coder tel quel, le marquer « à valider » au rapport.

### Faits lus
- #1312 : ouvrir un codex n'appelle jamais `desactiverModeDemo` (`js/demo-activation.js` ~568). `_commeHorsDeLaDemo` (`js/codex.js` ~429) nettoie les clés de démo **du fichier**, pas celles de l'appareil : `demo-actif` reste à `'true'`, la bande verte reste. Mesuré au banc Chromium le 25 nov. (rapport du lot 3 des tampons d'observation, § 10 a).
- #1313 : `_planifierPurgeEspace` (`js/codex.js` ~2157) calcule les orphelins ; à l'ouverture (~1171-1203) le plan n'est qu'affiché en console et persisté sous `_codex_planPurge336` ; `purgerEspacePrecedent()` (~2258) l'exécute seulement à la main en console, par `_executerPurgeEspace`. La fusion ne passe jamais par là.
- #1314 : la fenêtre « Modèle antérieur détecté » (`chargerCodex` ~962, et ~4335 pour la fusion) ; message composé par `_messageModeleAnterieur` (~2022) : majuscules, identifiants de cours bruts, « incidents des 10-11 juin ». Condition (`_detecterModeleAnterieur`) : pour un même trimestre, aucun cours commun.
- #1308 : le sélecteur de l'en-tête (`js/trimestre-v2-orchestre.js` ~140) affiche sigle et numéro de groupe : « 601-998-DM · 00003 ». Le titre du cours de démo, « Lire et écrire par cibles (Démo) » (`js/pack-demo-10.js` ~50), n'y paraît pas.

### À coder
1. **#1312** : quand un codex s'ouvre (menu et case de Réglages › Données) pendant la démo, la démo est quittée **après** les confirmations et **avant** la première écriture (repère : le commentaire #1012 « à partir d'ici, l'espace change » de `chargerCodex`). Une annulation ou un refus d'avant laisse la démo intacte. Après l'ouverture : plus de bande, un groupe du fichier choisi. Mesurer aussi la **fusion** pendant la démo et le dire au rapport, sans la changer.
2. **#1313** : après une ouverture **complète** par « Remplacer », exécuter le plan de purge d'office (`_executerPurgeEspace`), sans console ni rechargement à part. Garder intactes les exclusions de `_planifierPurgeEspace` (globales, démo installée). Retirer l'affichage en console et le plan persistant devenus sans objet (ou dire au rapport pourquoi les garder). Ouverture **incomplète** (fichiers manquants) : ne rien purger (supposition S-A1).
3. **#1314** : remplacer le titre et le message par le texte ci-dessous ; cours nommés par leur sigle, sinon leur titre, lus dans les cours du fichier et de l'espace ; trimestre par son nom ; date en toutes lettres ; plus de trois cours : « et N autres ». Variante fusion comprise. Bouton de confirmation inchangé (« Remplacer », ou celui de la fusion).
4. **#1308** : dans la démo seulement, le libellé du groupe « Par standards » dans le sélecteur dit sa pratique (supposition S-A2).
5. **BACKLOG** : cocher, avec une ligne qui dit pourquoi, **#1310** (le message « Ton espace de travail est prêt » n'existe plus dans le code ; `js/transitions.js` retiré), **#1316** et **#1317** (préférence « Observation des actions » et profil « Gestes cognitifs » retirés au lot A de la 1.275, commentaires de `js/preferences.js` ~57 et `js/graphiques-progression.js` ~3178). Les quatre fiches du lot une fois livrées. Dire au rapport si **#1315** tient encore après ce retrait.

### Texte de #1314 (À VALIDER par Grégoire, carte du 18 déc.)
Titre : **Ce fichier ne parle pas des mêmes cours**

> Fichier : « [nom du fichier] », modifié le [18 décembre 2026].
>
> Pour [Automne 2026], ce fichier porte [601-101-MQ, 601-102-MQ] ; ton espace porte [601-103-MQ]. Aucun cours n'est commun aux deux.
>
> Ce fichier vient peut-être d'un autre appareil ou d'une ancienne sauvegarde. « Remplacer » met son contenu à la place de ton espace : ce que ton espace porte et que le fichier n'a pas sera retiré.
>
> « Annuler » ne touche à rien.

Fusion : la phrase « « Remplacer » met… retiré. » devient « « Fusionner » réunira deux espaces qui ne parlent pas des mêmes cours. »

### Suppositions à faire valider (dire au rapport)
- S-A1. Ouverture incomplète : pas de purge (on ne retire rien quand le fichier lui-même manque de quelque chose).
- S-A2. #1308 : libellé « 601-998-DM · 00003 · Par standards » dans la démo ; aucun autre groupe ne change. Mot à proposer au rapport si un autre semble plus juste.
- S-A3. Quitter la démo à l'ouverture ne montre aucun message de plus.

### Bancs attendus
Ouvrir pendant la démo (bande partie, `demo-actif` retiré, groupe du fichier) ; annuler à la garde (démo intacte) ; second fichier par-dessus un premier (plus d'évaluation ni d'image orpheline ; bibliothèques et préférences intactes ; démo installée intacte) ; ouverture incomplète (rien purgé) ; fenêtre de #1314 (aucun identifiant interne, sigles et nom du trimestre) ; libellé de #1308 en démo et hors démo.

---

## Lot B – #1183 : la palette des tampons coupée en deux à la fusion

### La fiche (BACKLOG, 29 oct.)
Les réglages d'affichage de la palette (`categoriesMasquees`, `couleursCategories`, `ordreCategories`, `elementsMasques`, `raccourcisAnnotation`, aussi `categoriesTamponsRepliees`) restent à l'appareil (`REGLAGES_DE_L_APPAREIL`, `js/codex.js` ~2298) ; ses textes (`retroactionsObservations`) et ses tampons personnalisés (`personnalisationObservations`) sont des données, montrées à la fusion (~2728). Prendre l'autre codex pour les textes seuls laisse des tampons affichés sans leur texte, ou des catégories sans réglage. Piste de la fiche : **traiter la palette comme un tout**.

### Avant de coder : mesurer, sur main d'aujourd'hui
Depuis le 29 oct. : nouveau jeu de tampons (1.278, 4 catégories), tampons jamais effacés (1.279), bibliothèque qui montre tout et « Retrouvés » (1.280). Mesurer au banc ce que voit l'utilisateur, après une fusion où les deux côtés ont une palette différente (une catégorie et ses textes présents d'un côté seulement ; un ordre et des couleurs différents). Si plus rien de visible ne se perd ni ne se contredit, **s'arrêter**, le dire au rapport et proposer de cocher la fiche.

### À coder si le défaut tient
La fenêtre de fusion montre **une seule ligne « Ta palette de tampons »** (garder la mienne, prendre l'autre) qui emporte ensemble les réglages d'affichage, les textes et les tampons personnalisés. Les réglages de palette quittent `REGLAGES_DE_L_APPAREIL` pour la fusion seulement ; à l'ouverture d'un codex, rien ne change (supposition S-B1). Un tampon personnalisé présent d'un seul côté n'est jamais perdu (règle « la fusion n'efface rien », 29 oct.) : il rejoint la palette gardée.

### Suppositions à faire valider
- S-B1. À l'ouverture (Remplacer), les réglages d'affichage de la palette restent ceux de l'appareil, comme aujourd'hui.
- S-B2. Le mot de la ligne : « Ta palette de tampons », avec, dessous, ce qu'elle emporte en une phrase (texte au rapport).

---

## Lot C – deux défauts de Chrome en ligne (SOUS RÉSERVE de Q10)

Source : `/mnt/project-files/verdict-chromium/TRI-2026-12-19-verdict-chromium.md` (Fable, 19-20 déc.).

1. **L'aperçu du PDF s'ouvre sur « Consignes » seulement** (retour de #512 sous Chrome) : `ouvrirApercuPDFPour` pose `selectCran.value = ''` sans réglage mémorisé (`js/export-pdf.js` ~3168) ; `accorderSelecteurCran` (~2535) désactive des options puis lit `select.value`, que Chromium a resélectionné sur la première option active. Corriger (lire la demande avant de toucher aux options, ou remettre `''` après la boucle). Essais rouges sous Chromium : `autoevaluation-consignes` :428, :436, :446.
2. **La gouttière de 10 px décale la bulle des parcours** : `html { scrollbar-gutter: stable }` (`styles.css` ~991) et `* { scrollbar-width: thin }` (~26646). Sous Chrome à barres classiques (Windows, Linux, ChromeOS), une bulle se place contre « Créer le cours » et sa flèche manque (capture de `demo-par-standards`). Corriger le placement des bulles pour tenir compte de la gouttière **sans rien changer sous Safari ni sur l'iPad**. Essais : `demo-deja-ouverte-troisieme-groupe`:60, `demo-par-standards`:55, `deux-temps-modelisation`:153, `parcours-2-ma-classe`:540, `bulle-et-bandeau`:193, `bulle-fixe`:28.

---

## À l'assemblage seulement (pas dans les lots)
Les brouillons n° 176 et 177 (déjà codés, fondus dans la 1.281), n° 172 et 173 (tampons) et la branche `correctif/ferme-cet-onglet-toucher-a-cote`.
