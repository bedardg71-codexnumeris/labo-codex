# Rapport – « Par standards » : le niveau retenu devient un choix (le meilleur ou le plus récent) – 30 nov. 2026

**Branche** : `claude/friendly-davinci-l7f3nn`, partie de `origin/main` (1.262.0, `a74ed986`). Demande de fusion en brouillon : [bedardg71-codexnumeris/labo-codex#73](https://github.com/bedardg71-codexnumeris/labo-codex/pull/73), aperçu `https://deploy-preview-73--codexnumeris-051225.netlify.app`.
**Fait** : le réglage (points 1 et 2), un seul calcul (3), tous les lecteurs (4), la fiche et l'écran « Pratique de notation » de la vue simple (5), les textes acceptés (6), la confirmation et son compte (7), les définitions (8), le voyage (9).
**Arrêts** : aucun ne s'est déclenché (§ 9).
**Pas fait** : le verdict WebKit (aucun WebKit ici) ; le chemin d'essai n'a pas été rejoué sur l'URL de l'aperçu (hôte refusé par le réseau de cette session), il l'a été sur le même commit en local (§ 8).
**Pas de fusion vers `main`, pas de bump, pas d'entrée aux Nouvelles** (mandat). Aucun des cinq fichiers réservés à l'autre session n'est touché.
**Reste à Grégoire** : les textes à relire (§ 3 b), les suppositions (§ 4), l'essai sur l'iPad (§ 8).
**Portes terrain** : aucune. Règle 2 du skill `portes-terrain` : aucun raté n'est irréversible ici (le réglage se défait, rien n'est écrit sans un geste sur lui). Ce qui n'a pas été joué est au § 8, avec le chemin d'essai demandé.

## 1. Le choix du point 3 : étendre `note-cibles.js`

**Étendu `note-cibles.js`, `_retenirSelonLaRegle` non réemployée** : `retenirDansLHistorique` calculait déjà la dernière inscription lue, dans l'ordre exact que demande le mandat (date de la trace, puis moment de l'écriture). `_retenirSelonLaRegle`, elle, départage deux égalités par l'ordre de stockage : la réemployer aurait changé, sous « le meilleur », l'inscription retenue (sa date, son origine, sa rétroaction) et lié le moteur des cibles au registre du portfolio.

Le calcul reste à un seul endroit et en lecture seule. La règle 0, ajoutée en tête des règles du module : `lireRegleRetenu(configuration)` rend `'recent'` seulement si `configuration.niveauRetenu === 'recent'`, sinon `'meilleur'`. `retenirDansLHistorique(historique, ordre, regle)` retient le meilleur ou le dernier ; `retenirParCible` et `lireEleve` passent la règle. Le compte de la confirmation, `notesQuiChangent(configuration, regle)`, appelle `lireEleve` deux fois par étudiant·e : aucun second calcul.

## 2. Les lecteurs du niveau retenu (point 4), avant et après

Liste faite par greps (`NoteCibles`, `retenirParCible`, `lireEleve`, `dernierPlusBas`, les familles `cibles` des lecteurs de note).

| Lecteur | Fichier | Avant | Après |
|---|---|---|---|
| Le calcul (seule source) | `js/pratiques/note-cibles.js` | le meilleur niveau | selon le réglage |
| La pratique : `calculerPerformance`, `decrireCalcul`, la cause d'une note absente | `js/pratiques/pratique-configurable.js` (`_noteParStandards` → `lireEleve`) | le meilleur | suit, sans code touché (lit `configuration`) |
| Par la pratique : `simulerIndices`, l'export CSV des résultats finaux, l'indice P stocké, la matrice du Comparateur, la liste des étudiant·es | `portfolio.js`, `export-resultats-finaux.js`, `comparateur-pratiques.js`, `etudiants.js` | le meilleur | suit, sans code touché. Liste mesurée au navigateur : Zoé fictive passe de 100 % à 75 % après le changement de règle |
| Tableau des cibles, vue étendue et vue simple : la case, la colonne de la note | `js/tableau-cibles.js` (`completerContexte`, `eleveDuContexte`) | le meilleur | suit |
| Légende du tableau | `js/tableau-cibles.js` | « Une case montre le niveau retenu : le meilleur niveau inscrit, qui ne redescend pas. […] » | inchangée sous « le meilleur » ; sous « le plus récent » : « Une case montre le niveau retenu : le dernier niveau inscrit. […] » |
| Note finale de la vue simple | `TableauCibles.notesDuGroupe` | le meilleur | suit |
| Historique d'une case (fenêtre, vue étendue et vue simple) | `js/tableau-cibles.js` (`retenuHTML`) | « Le dernier niveau inscrit, X (le date), est plus bas : le niveau retenu ne redescend pas. » | sous « le meilleur » : inchangé. Sous « le plus récent » : cette phrase ne paraît plus ; à la place, quand un niveau plus élevé a déjà été démontré : « Un niveau plus élevé, X (le date), a déjà été démontré : le niveau retenu est le plus récent. » |
| Profil, section « Cibles » (la note, son récit, chaque cible) | `js/profil-cibles.js` (par le contexte et les gabarits du tableau) | le meilleur | suit, la phrase de l'historique comprise |
| « Observer » | `js/observation-cibles.js` | ne montre jamais le niveau retenu (ne lit pas `NoteCibles`, mesuré) | inchangé |
| Comparateur, « Construction de la note », ligne « Reprises » | `js/pratiques/construction-attributs.js`, `js/comparateur-pratiques.js` | « Le meilleur niveau démontré est retenu pour chaque cible ; une reprise ne le fait jamais baisser » | inchangée sous « le meilleur » ; sous « le plus récent » : « Le niveau le plus récent de chaque cible est retenu ; un niveau plus bas inscrit ensuite fait baisser la note » |
| Vue simple, écran « Pratique de notation » | `js/vue-simple.js` | « Tes niveaux » : « Pour chaque cible, le niveau retenu est le meilleur que l'étudiant·e a démontré. Ces niveaux se règlent en vue étendue. » | un bloc neuf, « Quels résultats comptent dans la note ? » (la réponse choisie et sa description, « Régler ») ; l'aide de « Tes niveaux » garde sa seconde phrase seulement |
| Récapitulatif de l'assistant | `js/wizard-pratique-v2.js` | « […] pour chaque cible, le meilleur niveau inscrit. […] » | une pratique neuve : inchangé ; une pratique modifiée réglée sur « le plus récent » : « […] pour chaque cible, le dernier niveau inscrit. […] » |
| PDF de l'étudiant·e, rétroactions | `synthese-retroaction-*.js` | ne couvrent pas « Par standards » (note STD ou SOM seulement, mesuré) | inchangés |

## 3. Les textes

### a) Posés, acceptés

- Le réglage, mot pour mot (Grégoire, 30 nov., 15 h 34) : la question, les deux réponses et leurs descriptions. Une seule source, `NoteCibles.TEXTES_REGLE`, lue par la fiche et par la vue simple.
- La définition (Grégoire, 29 nov.) « La note se construit d'après les niveaux que l'étudiant·e a démontrés pour chaque cible. » remplace « la note vient du meilleur niveau démontré pour chaque cible » à sept endroits. Elle suit, après un point, « Un niveau par cible d'apprentissage (du cours) », qui reste :
  - `FAMILLES_TAXONOMIQUES.cibles` (`js/pratiques-gestion.js`, sans point final, comme les autres familles) ;
  - la bulle du badge `TOOLTIPS_PAN.CIB` (`js/pratiques-gestion.js`) ;
  - `TYPE_BADGES.cibles` et l'option « Par standards » de `voie-rapide` (`js/wizard-pratique-v2.js`) ; dans `TYPE_BADGES`, « en moyenne pondérée » part avec l'ancienne phrase ;
  - la carte « Note » de Conception › Pratiques et la tête de la fiche (`index.html`) ;
  - le terme du glossaire « STD — PAN par standards » (`js/accompagnement-contenu-terme.js`).
- La carte du modèle de la vue simple portait déjà la phrase acceptée : rien à changer.

### b) Textes à relire

1. **La confirmation** (proposée par Cowork, posée) : titre « Changer la règle change des notes » ; texte « Avec la règle « [réponse choisie] », la note de N étudiant·es change. Aucun niveau inscrit n'est effacé : tu peux revenir à la règle précédente. » ; boutons « Changer la règle » et « Garder la règle actuelle ». Trois ajustements de forme : les guillemets “ ” du texte proposé (imbriqués dans « ») deviennent « » à l'écran ; « 1 étudiant·e » au singulier ; une espace insécable entre N et le nom. Le nom de la règle est la réponse telle qu'elle s'affiche (« Le niveau le plus récent de chaque cible »).
2. La légende du tableau sous « le plus récent » (§ 2).
3. La phrase de l'historique sous « le plus récent » (§ 2).
4. La ligne « Reprises » du Comparateur sous « le plus récent » (§ 2).
5. Le récapitulatif de l'assistant sous « le plus récent » : « […] pour chaque cible, le dernier niveau inscrit. […] ».
6. La fiche, paragraphe « La note du cours » : « […] la valeur ponctuelle de son meilleur niveau inscrit […] » devient « […] de son niveau retenu […] », vrai sous les deux règles ; la question est juste au-dessus.
7. La vue simple, aide de « Tes niveaux » : la première phrase est retirée (le bloc de la règle la dit) ; reste « Ces niveaux se règlent en vue étendue. »
8. La vue simple réemploie « Règle enregistrée. » (le mot de la règle des standards) après ce réglage.

### c) Laissés tels quels (point 8) et pourquoi

| Texte | Où | Motif |
|---|---|---|
| « PAN par standards (STD) — […] la note vient du meilleur niveau démontré pour chaque cible. » | `js/accompagnement-contenu-popup.js`, l. 244 | fichier réservé à l'autre session aujourd'hui ; à remplacer par la phrase du 29 nov. à l'assemblage |
| « L'application retient le meilleur niveau démontré et construit la note. » | `js/changelog-data.js`, Nouvelles de la 1.253 | dit ce que faisait cette version publiée ; on ne réécrit pas une entrée passée |
| Le parcours 9 : « le meilleur retenu », « Le niveau retenu ne redescend pas : un niveau plus bas inscrit plus tard ne le remplacerait pas. » | `js/parcours-cibles.js`, l. 7, 177, 181, 208 | textes validés par Grégoire le 22 nov., verrouillés mot pour mot par une sentinelle ; vrais tant que la pratique de la démo reste sur « le meilleur ». Ils deviennent faux si on passe la démo sur « le plus récent » avant de suivre le parcours |

## 4. Ce que j'ai supposé

1. **Le niveau « sans donnée » en dernier, sous « le plus récent »** : la règle 11 s'applique telle quelle, comme le mandat le demande. La cible est en attente pendant la session, même si l'étudiant·e avait démontré « Avancé » avant ; à l'arrêt des notes, elle vaut 0 %. Banc N4. C'est le cas que tu voudras peut-être revoir.
2. **Un code absent de l'échelle en dernier** n'est pas lu (règle 6 inchangée) : la dernière inscription dont le niveau se lit est retenue.
3. **Ordre des niveaux illisible** : rien n'est retenu sous les deux règles, avec le même motif. Sous « le plus récent », l'ordre n'est pas nécessaire pour trouver la dernière ; j'ai gardé la règle 6 telle quelle.
4. **Le compte N** porte sur chaque étudiant·e qui a au moins une inscription dans l'ensemble de cibles de la pratique, inscrit·e ou non dans un groupe actif. Une note « change » quand son état change (une note, en attente, non calculable) ou quand son nombre change ; deux notes « en attente » de cibles différentes ne changent pas.
5. **« Dernière »** compare la date de la trace puis l'horodatage comme deux chaînes, exactement comme la règle d'égalité d'avant, lue dans l'autre sens.
6. **Revenir à « le meilleur »** dans la fiche écrit `niveauRetenu: 'meilleur'` : le champ reste, la lecture est la même qu'en son absence.
7. **La démo** : en vue étendue, la fiche de « Par standards (démo) » est en lecture seule (comme ses autres champs : « Dupliquer pour créer ma pratique ») ; en vue simple, la règle se règle, comme ses cibles déjà.
8. **L'assistant** n'offre pas le réglage (hors du lot, consigne à venir) ; il le garde à la réédition (`conserverCeQueLAssistantNEditePas` ne touche pas un champ qu'il n'édite pas). Une pratique neuve part sur « le meilleur ».

## 5. Source ou stock

**Source seulement, aucun stock à réparer.** Aucune pratique enregistrée ne porte le champ ; elle se lit « le meilleur », donc chaque niveau retenu et chaque note restent ceux d'avant (bancs N0 et d'équivalence). Rien n'est écrit sans un geste de l'enseignant·e sur le réglage : enregistrer un champ voisin de la fiche ne l'écrit pas (banc navigateur 2). L'indice P stocké se recalcule par ses déclencheurs habituels : la vue simple le relance après l'écriture ; après la fiche, le prochain rendu de la liste le relance (mesuré), comme pour le double seuil.

## 6. Le réglage dans la vue simple (point 5)

L'écran existait : « Pratique de notation », pour une pratique par standards, porte déjà des blocs réglables (« Tes cibles »). Le réglage y est un bloc de plus, avec le mécanisme existant (« Régler », « Enregistrer », « Annuler »). Aucun écran neuf.

## 7. Les bancs et le break-test

**Équivalence.** Les bancs de « Par standards » restent verts sans qu'aucune valeur attendue de calcul ne change : `sentinelle-par-standards-lots-3-4` (43), `-lot-2-inscrire` (41), `sentinelle-comparateur-par-standards` (37), `sentinelle-par-standards-vue-simple` (19), `sentinelle-observation-par-standards` (15), `demo-par-standards-2026-11-22`, `sentinelle-moteur-cibles-0-garde`. Quatre attendus de **texte** suivent les textes du mandat : la bulle `CIB` (`sentinelle-sigles-sel-std-2026-11-21`) ; la description de `TYPE_BADGES.cibles` dans le gabarit du récapitulatif (`fixtures/recap-familles-avant.json`, deux entrées) ; le cliquet des interpolations de `pratiques-gestion.js`, 17 → 18, avec son motif (`sentinelle-467`). Complexité : le compte au-dessus de 15 ne monte pas (431). Les questions d'avant l'écriture sortent de `sauvegarderConfigPratiqueMat` dans `questionsAvantDEcrireMat`, la dénotation telle quelle.

**Banc neuf** `tests/unit/par-standards-niveau-retenu-2026-11-30.test.js`, 28 cas, élèves fictifs. Il couvre chacun des cas du mandat : un niveau plus bas inscrit après un plus haut ; deux inscriptions du même jour ; une trace datée d'avant mais écrite après ; la dernière inscription annulée ; une remarque sans niveau en dernier ; le niveau « sans donnée » en dernier ; le double seuil allumé ; l'arrêt des notes. S'y ajoutent l'export puis l'import (emporter, déposer, la bibliothèque, la liste blanche d'un fichier), puis le compte N, les lecteurs (pratique, tableau, historique, profil, Comparateur) et les textes mot pour mot.

**Break-tests** (le fichier rétabli et vert après chacun) :

- BT1, le calcul ignore le réglage (`const retenu = meilleur;`) : 17 cas sur 28 rougissent. Les 11 verts sont ceux qui doivent l'être : l'équivalence, un niveau plus haut inscrit après, le tableau sans réglage, la ligne du Comparateur (qui ne passe pas par le moteur du niveau retenu), le voyage et les textes.
- BT2, « dernière » lue par le seul moment de l'écriture : 1 rougit, le cas visé (la trace datée d'avant mais écrite après).

**Navigateur** `tests/integration/par-standards-niveau-retenu.spec.js`, 3 cas, verts sous Chromium :

1. La fiche : la question, « Garder la règle actuelle » qui n'écrit rien et recoche « le meilleur », « Changer la règle » qui écrit, le compte (1), le tableau qui suit (4 → 2, 81 % → 69 %), la légende, l'historique.
2. Un champ voisin n'écrit pas le réglage ; sans note qui change, pas de question.
3. Le chemin d'essai du § 8, dans la démo.

Specs voisines de « Par standards » rejouées sous Chromium : 27 sur 27.

**Vitest complet** : 13 401 verts, 3 rouges, les mêmes sur `main`. `sentinelle-e3-renvoyer-trimestre` (2) et `sentinelle-lot-A2-verifier-archive` (1) attendent « 1 décembre », l'application rend « 1er décembre », à raison. Ils rougissent le 1er de chaque mois, en UTC (dans ce conteneur, il est le 1er décembre) ; à l'heure de Toronto, encore le 30 novembre, ils sont verts. Le hook pré-push a donc tourné à l'heure de Toronto (`TZ=America/Toronto git push`), suite complète, sans `--no-verify`. Trouvaille, issue **inscrire et continuer** : construire l'attendu de ces bancs par `dateEnLettres`, ou accepter « 1er » dans l'expression. Le job « Vitest » de GitHub tourne en UTC : il sera rouge sur ce push pour cette seule raison.

## 8. Ce qui n'a pas été joué et le chemin d'essai pour l'iPad

**Pas joué** : WebKit et Safari (aucun WebKit ici) ; l'iPad ; l'URL de l'aperçu (le réseau de cette session refuse `netlify.app`) ; l'aller-retour export puis import au navigateur (joué au banc seulement) ; « Dupliquer » dans la fiche (lu : une copie JSON entière de la pratique, son réglage compris ; pas de banc dédié). La baseline Playwright (`scripts/playwright-baseline.json`) ne se réécrit que depuis une passe WebKit du Mac : la spec neuve y entrera à l'assemblage.

**Le chemin d'essai**, joué par moi de bout en bout sur ce commit, dans un espace vide comme l'est l'aperçu sur l'iPad (Chromium, 1180 × 820). Rien de tes vraies données : tout se passe dans la démo.

1. Ouvre l'aperçu. Il s'ouvre en vue simple, sur « La notation alternative, simplifiée ».
2. Touche ☰ (en haut à droite), puis « Vue étendue ».
3. Sur l'accueil, dans la carte de la démo, touche « Explorer ». La fenêtre « Données démo » s'ouvre : ferme-la par ×.
4. En haut, dans le menu du groupe, choisis « 601-998-DM · gr. 00003 ».
5. Touche ☰, puis « Vue simple ».
6. Touche « Résultats ». Rangée « Panthère Cordiale » : « La lecture stratégique » montre 4, la note 95 %.
7. Touche cette case (le 4). Dans la fenêtre, touche la tuile « 2 Ça y est presque », puis « Inscrire le niveau ». La case montre toujours 4, son petit nombre passe à 2, la note reste 95 % : c'est la règle d'aujourd'hui.
8. Touche « Pratique de notation ». Descends jusqu'au bloc « Quels résultats comptent dans la note ? » : il dit « Le meilleur niveau de chaque cible » et sa description. Touche « Régler ».
9. Coche « Le niveau le plus récent de chaque cible », puis touche « Enregistrer ».
10. La fenêtre « Changer la règle change des notes » dit : « Avec la règle « Le niveau le plus récent de chaque cible », la note de 1 étudiant·e change. […] ». Touche « Changer la règle ». « Règle enregistrée. » s'affiche ; le bloc dit maintenant « Le niveau le plus récent de chaque cible ».
11. Touche « Résultats ». Panthère Cordiale : « La lecture stratégique » montre 2, la note 83 %. La légende dit « […] le dernier niveau inscrit. […] ».
12. Touche la case (le 2). Sous « Niveau retenu : 2 · Ça y est presque », la phrase « Un niveau plus élevé, 4 · Avancé (le 17 septembre 2025), a déjà été démontré : le niveau retenu est le plus récent. » Touche « Fermer ».
13. Pour revenir : « Pratique de notation », « Régler », « Le meilleur niveau de chaque cible », « Enregistrer », « Changer la règle » (la fenêtre compte encore 1). Dans « Résultats », la note de Panthère Cordiale revient à 95 %.

Ce que l'iPad seul peut dire : la taille des boutons radio au doigt, la fenêtre de confirmation sous Safari et les tons en mode clair.

## 9. Les arrêts

- **Un texte que l'étudiant·e reçoit** : aucun ne lit le niveau retenu d'une pratique par standards. Le PDF couvre la note des standards (sélection) et de la sommative seulement ; les rétroactions portent sur des productions. Mesuré par greps sur `synthese-retroaction-*.js`, `export-*.js`, `partage-*.js` et `travaux-export-pdf.js`. L'export CSV est pour l'enseignant·e et ne porte qu'un nombre. Pas d'arrêt.
- **Écrire dans des données enregistrées** : jamais (§ 5). Pas d'arrêt.
- **Le banc d'équivalence** : vert sans changer de valeur attendue de calcul (§ 7). Pas d'arrêt.

## 10. Trouvailles hors lot et leur issue

1. Les trois bancs du 1er du mois (§ 7) : **inscrire et continuer**.
2. `js/accompagnement-contenu-popup.js`, l. 244 : la définition « meilleur niveau » (§ 3 c), dans un fichier réservé aujourd'hui. **Inscrire et continuer**, à faire à l'assemblage.

## 11. Fichiers du lot

Application : `js/pratiques/note-cibles.js`, `js/tableau-cibles.js`, `js/pratiques-gestion.js`, `js/vue-simple.js`, `js/wizard-pratique-v2.js`, `js/pratiques/construction-attributs.js`, `js/comparateur-pratiques.js`, `js/accompagnement-contenu-terme.js`, `css/tableau-cibles.css`, `index.html` (la fiche, la carte « Note » et neuf jetons `?v=` demandés par le hook pré-commit).
Documentation : `docs/DATA-OWNERSHIP.md` (le champ `configuration.niveauRetenu`), le skill `pratiques-notation` (§ 2 et historique).
Bancs : `tests/unit/par-standards-niveau-retenu-2026-11-30.test.js` (neuf), `tests/integration/par-standards-niveau-retenu.spec.js` (neuf) ; mis à jour : `tests/unit/sentinelle-sigles-sel-std-2026-11-21.test.js`, `tests/unit/sentinelle-467-affichage-echappe.test.js`, `tests/unit/fixtures/recap-familles-avant.json`.
