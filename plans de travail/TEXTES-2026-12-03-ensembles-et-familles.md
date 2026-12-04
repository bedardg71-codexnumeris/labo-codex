# Textes du 3 déc. 2026 — « ensemble » et les noms de familles

Retouches à la fiche d'une pratique, points 4 et 5 (branche `lot/fiche-composee-2026-12-02`). Chaque phrase changée,
avant et après. Aucun nom de champ ni de clé ne change (`configuration.forfaits`, `tableBundles`, `modeleBundle`,
`variante: 'bundles'`, les identifiants `mat-spec-forfaits-liste`, `ajouterForfaitMat`…). Les Nouvelles déjà publiées
ne sont pas touchées.

**Décisions de Grégoire (3 déc.)** : « Ensemble » remplace « forfait » et « bundle », partout. Une seule liste de noms
de familles : « Cumulative », « Hybride », « Par spécifications », « Dénotation », « Par standards ». Les sigles (CUM,
HYB, SPE, DEN, STD) ne changent pas.

**Le seul point des noms** : `REPRESENTATIONS_PRATIQUES[...].nom` de `js/pratiques/pratique-registre.js`, lu par
`nomDeLaFamille(type)`. La fiche (bibliothèque, chaîne « Méthode … »), l'assistant (badges, cartes, titres du
récapitulatif), le profil et le Comparateur le lisent. Le menu « Type de pratique » de `index.html` et la prose de
l'Aide sont écrits en dur : la sentinelle `sentinelle-ensembles-et-familles-2026-12-03.test.js` les juge contre le registre.

## 1. Les phrases changées

Les lignes « (registre) » sont des noms qui ne sont plus écrits à cet endroit : ils se lisent au registre.

| Fichier | Où | Avant | Après |
|---|---|---|---|
| `index.html` | Fiche, champ du nom (exemple en gris) | `placeholder="Ex: PAN-Standards Littérature"` | `placeholder="Ex. : Littérature, automne"` |
| `index.html` | Fiche, menu « Type de pratique » | `<option value="specifications">PAN-Spécifications</option>` | `<option value="specifications">Par spécifications</option>` |
| `index.html` | Fiche, menu « Type de pratique » | `<option value="denotation">PAN-Dénotation</option>` | `<option value="denotation">Dénotation</option>` |
| `index.html` | Fiche, encadré des spécifications | `<strong>PAN-Spécifications</strong> : Chaque travail est évalué de façon binaire` | `<strong>Par spécifications</strong> : Chaque travail est évalué de façon binaire` |
| `index.html` | Fiche, encadré des spécifications | `La note finale dépend du « forfait » de travaux complétés.` | `La note finale dépend de l'ensemble de travaux complétés.` |
| `index.html` | Fiche, titre (mot pour mot) | `font-size: 1rem">Table des forfaits (bundles)</h4>` | `font-size: 1rem">Ensembles de productions</h4>` |
| `index.html` | Fiche (mot pour mot) | `Chaque forfait définit un ensemble de productions requises et la note associée.` | `Chaque ensemble réunit les productions requises pour obtenir une note.` |
| `index.html` | Fiche, bouton (mot pour mot) | `+ Ajouter un forfait` | `+ Ajouter un ensemble` |
| `index.html` | Fiche, encadré de la dénotation | `<strong>PAN-Dénotation</strong> : la note finale certificative` | `<strong>Dénotation</strong> : la note finale certificative` |
| `index.html` | Aide, « Régler ta pratique » | `<h4 class="u-mb-10 u-texte-bleu">PAN – Spécifications</h4>` | `<h4 class="u-mb-10 u-texte-bleu">Par spécifications</h4>` |
| `index.html` | Aide, « Régler ta pratique » | `et la note finale se compose par forfaits.</p>` | `et la note finale se compose par ensembles.</p>` |
| `index.html` | Aide, « Régler ta pratique » | `la « Table des forfaits (bundles) ».</p>` | `les « Ensembles de productions ».</p>` |
| `index.html` | Aide, « Régler ta pratique » | `<h4 class="u-mb-10 u-texte-bleu">PAN – Dénotation</h4>` | `<h4 class="u-mb-10 u-texte-bleu">Dénotation</h4>` |
| `index.html` | Aide, « Comment la note se calcule » | `<p><strong>PAN – Spécifications.</strong> Chaque travail` | `<p><strong>Par spécifications.</strong> Chaque travail` |
| `index.html` | Aide, « Comment la note se calcule » | `puis retient le forfait le plus haut dont tous les requis sont atteints` | `puis retient l'ensemble le plus haut dont tous les requis sont atteints` |
| `index.html` | Aide, « Comment la note se calcule » | `avec un seuil de 70 et un forfait à 100 qui demande` | `avec un seuil de 70 et un ensemble à 100 qui demande` |
| `index.html` | Aide, « Comment la note se calcule » | `la note tombe au forfait suivant, à 80` | `la note tombe à l'ensemble suivant, à 80` |
| `index.html` | Aide, « Comment la note se calcule » | `Si aucun forfait n'est atteint, c'est le forfait d'échec que tu as prévu (un forfait sans requis)` | `Si aucun ensemble n'est atteint, c'est l'ensemble d'échec que tu as prévu (un ensemble sans requis)` |
| `index.html` | Aide, « Comment la note se calcule » | `<p><strong>PAN – Dénotation.</strong> La note n'est pas calculée` | `<p><strong>Dénotation.</strong> La note n'est pas calculée` |
| `js/pratiques-gestion.js` | Bibliothèque, ligne de famille (le nom vient du registre) | `'specifications': { nom: 'PAN-Spécifications', anglais: 'Specifications Grading', resume: 'Évaluation dichotomique par forfaits' },` | `'specifications': { anglais: 'Specifications Grading', resume: 'Évaluation dichotomique par ensembles' },` |
| `js/pratiques-gestion.js` | Bibliothèque, ligne de famille : « PAN-Dénotation » → « Dénotation » (registre) | `'denotation': { nom: 'PAN-Dénotation', resume:` | `'denotation': { resume:` |
| `js/pratiques-gestion.js` | Bulle du badge de famille | `SPE: 'PAN – Spécifications — travaux acceptables ou non ; note selon les forfaits réussis.',` | `SPE: 'Par spécifications : travaux acceptables ou non ; note selon les ensembles réussis.',` |
| `js/pratiques-gestion.js` | Bulle du badge de famille | `DEN: 'PAN – Dénotation — note finale certificative posée` | `DEN: 'Dénotation : note finale certificative posée` |
| `js/pratiques-gestion.js` | Fiche (mot pour mot) | `font-style: italic;">Aucun forfait défini</p>` | `font-style: italic;">Aucun ensemble défini</p>` |
| `js/wizard-pratique-v2.js` | Assistant, badge et récapitulatif : « PAN – Spécifications » → « Par spécifications » ; « (forfaits) » → « (ensembles) » | `'specifications': { code: 'SPE', classe: 'spe', label: 'PAN – Spécifications', description: 'Chaque travail est jugé acceptable ou non. La note finale dépend du nombre de spécifications réussies (forfaits).' },` | `'specifications': { code: 'SPE', classe: 'spe', get label() { return _nomFamille('specifications'); }, description: 'Chaque travail est jugé acceptable ou non. La note finale dépend du nombre de spécifications réussies (ensembles).' },` |
| `js/wizard-pratique-v2.js` | Assistant, badge et récapitulatif : « PAN – Dénotation » → « Dénotation » | `'denotation': { code: 'DEN', classe: 'den', label: 'PAN – Dénotation', description:` | `'denotation': { code: 'DEN', classe: 'den', get label() { return _nomFamille('denotation'); }, description:` |
| `js/wizard-pratique-v2.js` | Assistant, « Partir d’un modèle » : « PAN – Spécifications (SPE) » → « Par spécifications (SPE) » ; « forfaits » → « ensembles » | `{ value: 'acceptable', label: 'PAN – Spécifications (SPE)', description: 'Travaux acceptables ou non ; note selon les forfaits réussis.' },` | `{ value: 'acceptable', get label() { return _nomFamille('specifications') + ' (SPE)'; }, description: 'Travaux acceptables ou non ; note selon les ensembles réussis.' },` |
| `js/wizard-pratique-v2.js` | Assistant : « PAN – Dénotation (DEN) » → « Dénotation (DEN) » | `{ value: 'jugement', label: 'PAN – Dénotation (DEN)', description:` | `{ value: 'jugement', get label() { return _nomFamille('denotation') + ' (DEN)'; }, description:` |
| `js/wizard-pratique-v2.js` | Assistant, « Décrire ma pratique » | `label: 'Acceptable / Non acceptable avec forfaits',` | `label: 'Acceptable / Non acceptable avec ensembles',` |
| `js/wizard-pratique-v2.js` | Assistant, « Décrire ma pratique » : « (PAN – Dénotation) » → « (Dénotation) » | `label: 'Note finale posée, pas calculée (PAN – Dénotation)',` | `get label() { return 'Note finale posée, pas calculée (' + _nomFamille('denotation') + ')'; },` |
| `js/wizard-pratique-v2.js` | Assistant, titre de l’étape | `titre: 'Forfaits de spécifications',` | `titre: 'Ensembles de productions',` |
| `js/wizard-pratique-v2.js` | Assistant, exemple de repli | `un forfait atteint, un palier de note.'` | `un ensemble atteint, un palier de note.'` |
| `js/wizard-pratique-v2.js` | Assistant, ligne « Variante » | `'bundles': 'Forfaits de spécifications'` | `'bundles': 'Ensembles de productions'` |
| `js/wizard-pratique-v2.js` | Assistant, récapitulatif | `<strong>Types de productions et forfaits` | `<strong>Types de productions et ensembles` |
| `js/wizard-pratique-v2.js` | Assistant, récapitulatif : « Configuration PAN-Spécifications » → « Configuration – Par spécifications » | `html += '<h4>Configuration PAN-Spécifications</h4>';` | `html += '<h4>Configuration – ' + _nomFamille('specifications') + '</h4>';` |
| `js/wizard-pratique-v2.js` | Assistant, récapitulatif : « Configuration PAN-Dénotation » → « Configuration – Dénotation » | `html += '<h4>Configuration PAN-Dénotation</h4>';` | `html += '<h4>Configuration – ' + _nomFamille('denotation') + '</h4>';` |
| `js/pratiques/pratique-registre.js` | Registre : profil (« Méthodologie de calcul »), chaîne, Comparateur | `famille: 'PAN', nom: 'PAN par spécifications' },` | `famille: 'PAN', nom: 'Par spécifications' },` |
| `js/pratiques/pratique-registre.js` | Registre : profil (« Méthodologie de calcul »), chaîne, Comparateur | `famille: 'PAN', nom: 'PAN par standards' }` | `famille: 'PAN', nom: 'Par standards' }` |
| `js/pratiques/pratique-pan-specifications.js` | Nom de la pratique codée (récit du calcul, export des résultats finaux) | `return "PAN par spécifications";` | `return "Par spécifications";` |
| `js/pratiques/pratique-pan-specifications.js` | Cause d’une note non calculable | `quand aucun forfait n'est atteint.'` | `quand aucun ensemble n'est atteint.'` |
| `js/pratiques/pratique-pan-specifications.js` | Cause d’une note non calculable | `ses types de productions et ses forfaits : aucune note` | `ses types de productions et ses ensembles : aucune note` |
| `js/pratiques/construction-attributs.js` | Comparateur | `'Forfaits par type de travaux'` | `'Ensembles par type de travaux'` |
| `js/pratiques/construction-attributs.js` | Assistant et Comparateur, modèles | `label: 'Forfaits progressifs',` | `label: 'Ensembles progressifs',` |
| `js/pratiques/construction-attributs.js` | Assistant, modèles | `'Plusieurs forfaits, du plus exigeant au plus accessible.` | `'Plusieurs ensembles, du plus exigeant au plus accessible.` |
| `js/pratiques/construction-attributs.js` | Assistant et Comparateur, modèles | `label: 'Forfait unique',` | `label: 'Ensemble unique',` |
| `js/pratiques/construction-attributs.js` | Assistant, modèles | `'Un seul forfait pour tous les travaux.` | `'Un seul ensemble pour tous les travaux.` |
| `js/pratiques/construction-attributs.js` | Assistant et Comparateur, modèles | `label: 'Forfaits flexibles',` | `label: 'Ensembles flexibles',` |
| `js/pratiques/construction-attributs.js` | Assistant, modèles | `'Plusieurs forfaits, avec de la place` | `'Plusieurs ensembles, avec de la place` |
| `js/pratiques/construction-attributs.js` | Assistant, modèles | `'Crée tes propres forfaits de spécifications.'` | `'Crée tes propres ensembles de productions.'` |
| `js/pratiques/construction-attributs.js` | Comparateur, ligne du tableau | `'Forfaits (bundles)',` | `'Ensembles',` |
| `js/pratiques/pratiques-exploration.js` | Comparateur, exploration | `'Les forfaits (bundles) changent :` | `'Les ensembles changent :` |
| `js/pratiques/pratiques-exploration.js` | Comparateur, exploration | `(sélection d'artefacts, forfaits tout-ou-rien, jugement…)` | `(sélection d'artefacts, ensembles tout-ou-rien, jugement…)` |
| `js/codex.js` | Question avant une suppression | `premiere: 'Retirer ce forfait l'efface pour de bon,` | `premiere: 'Retirer cet ensemble l'efface pour de bon,` |
| `js/guides-pedagogiques.js` | Guide pédagogique | `<h4>PAN-Spécifications (code SPE)</h4>` | `<h4>Par spécifications (code SPE)</h4>` |
| `js/guides-pedagogiques.js` | Guide pédagogique | `(les « forfaits »)` | `(les « ensembles »)` |
| `js/accompagnement-contenu-terme.js` | Glossaire, « Pratique de notation » | `PAN par standards (STD), PAN par spécifications (SPE) et dénotation (DEN)` | `par standards (STD), par spécifications (SPE) et dénotation (DEN)` |
| `js/accompagnement-contenu-terme.js` | Glossaire, titre du terme | `terme: 'STD — PAN par standards',` | `terme: 'STD — Par standards',` |
| `js/accompagnement-contenu-terme.js` | Glossaire, titre du terme | `terme: 'SPE — PAN par spécifications',` | `terme: 'SPE — Par spécifications',` |
| `js/pratiques.js` | Indicateur de la pratique par défaut | `'Cumulative habituelle' : 'PAN-Standards';` | `'Cumulative habituelle' : 'Hybride';` |
| `js/donnees-v2.js` | Format d’un type de pratique | `'pan-specifications': 'PAN-Spécifications',` | `'pan-specifications': 'Par spécifications',` |

## 2. Ce que j'ai supposé (à corriger en dix secondes si c'est faux)

1. Le titre de l'étape de l'assistant « Forfaits de spécifications » et la ligne « Variante » du même nom deviennent
   « Ensembles de productions », le titre que tu as donné à la fiche, et non « Ensembles de spécifications » (qui se
   lirait comme un groupe de spécifications).
2. « Crée tes propres forfaits de spécifications. » devient « Crée tes propres ensembles de productions. », pour la même raison.
3. L'exemple en gris du champ du nom, « Ex: PAN-Standards Littérature », devient « Ex. : Littérature, automne » : il
   proposait un nom de pratique bâti sur une ancienne forme de famille.
4. Les titres du récapitulatif « Configuration PAN-Spécifications » et « Configuration PAN-Dénotation » prennent la forme
   déjà en place pour les deux autres (« Configuration – Hybride », « Configuration – Par standards »).
5. Les deux bulles du badge de famille s'écrivaient « PAN – Spécifications — travaux… » : le tiret long est remplacé par
   un deux-points, comme la bulle « Par standards : … » d'à côté.
6. Au glossaire, la définition de « Pratique de notation » dit maintenant « cumulative (CUM), hybride (HYB), par standards
   (STD), par spécifications (SPE) et dénotation (DEN) ».

## 3. Laissé aux autres sessions (rien n'y est touché)

| Fichier et ligne | Ce qu'on y lit |
|---|---|
| `js/accompagnement-contenu-hover.js:489` | « Un forfait dit ce qu'il faut réussir pour obtenir une note. La note finale est celle du plus haut forfait atteint. » (bulle de l'étape de l'assistant ; sa clé, `wizard-etape-choix-modele-bundles`, ligne 488, n'est pas lue par les gens) |
| `js/accompagnement-contenu-hover.js:316` | « STD = PAN par standards (…), SPE = PAN par spécifications (…) » (bulle de « Type de pratique ») |
| `js/accompagnement-contenu-popup.js:244` | « **PAN par standards (STD)** — donne un niveau par cible… » |
| `js/accompagnement-contenu-popup.js:245` | « **PAN par spécifications (SPE)** — fonctionne par contrat… » |

Les parcours (`js/parcours-*.js`) et `js/orthopedagogie/` : aucune occurrence de « forfait », de « bundle » ni d'une
ancienne forme de nom de famille (mesuré par `grep` le 4 déc.). Ils disent déjà « Par standards ».

## 4. Les pratiques fournies, qui gardent leur nom

Ce sont des noms de pratiques, pas de familles : ils ne sont pas renommés.

| Où | Nom |
|---|---|
| Démo (`js/pack-demo-10.js:7422`) | « Hybride (démo) » |
| Démo (`js/pack-demo-10.js:7448`) | « PAN – Spécifications (démo) » |
| Démo (`js/pack-demo-10.js:10153`) | « Par standards (démo) » |
| Modèles prédéfinis (`js/pratiques/pratiques-predefines.js:24`) | « PAN-Standards (5 niveaux) » |
| Modèles prédéfinis (`:159`) | « Cumulative habituelle » |
| Modèles prédéfinis (`:265`) | « PAN-Spécifications (notes fixes) » |
| Modèles prédéfinis (`:361`) | « PAN-Standards (IDME + SRPNF) » |
| Modèles prédéfinis (`:482`) | « Cumulative avec remplacement » |
| Modèles prédéfinis (`:590`) | « PAN-Jugement global » |

## 5. Laissé dans mes fichiers, et pourquoi

| Fichier et ligne | Ce qu'on y lit | Pourquoi |
|---|---|---|
| `js/pratiques-bibliotheque.js:69` | description du « Modèle simple » : « Pour débuter avec PAN – Spécifications » | Elle voyage avec le modèle : une sentinelle fige les cinq modèles octet pour octet (`sentinelle-modele-par-standards`, M1). La changer change ce que les gens adoptent. À toi de dire. |
| `js/guides-pedagogiques.js:320` | « PAN-Standards (code STD, aussi appelée Maîtrise) » | Le paragraphe décrit une notation par niveaux de maîtrise ; aucun des cinq noms ne le dit sans réécrire la prose du guide. |
| `js/guides-pedagogiques.js:325` | « La sommative classique calcule une moyenne pondérée. » | Prose du guide, même raison. |
| `js/gabarits-utils.js:203` | description d'un gabarit de grille : « Gabarit PAN-Standards : Critères alignés sur les objectifs du cours » | Texte d'un gabarit fourni (une grille, pas une pratique). |
| `js/pratiques/pratique-pan-standards.js:94` | « Pratique PAN-Standards (SBG) basée sur les N meilleurs artefacts… » | Description de la pratique codée ; aucun écran ne la lit (mesuré : un seul lecteur, la liste interne du registre). |

## 6. Observation, sans geste

La vue simple et le tableau de notation ne disaient déjà ni « forfait » ni « bundle » : ils disent « palier » pour le
même objet (`js/vue-simple.js`, `js/tableau-notation.js`). Deux mots pour une chose (« ensemble » dans la fiche et
l'assistant, « palier » dans la vue simple). Non touché : ce n'était pas dans la consigne.

---

## Ajouts du 4 déc. 2026 (suite des retouches) — textes PROPOSÉS, à corriger sur l'aperçu

| Où | Texte |
|---|---|
| Fiche, « Système de jetons », sous « Évaluation originale » | Ce réglage vaut pour les reprises accordées par un jeton, sur une évaluation avec une grille. *(dicté par Grégoire)* |
| Fiche, avertissement en tête, titre (cumulative, par spécifications, par standards) | Cette pratique calcule encore comme une dénotation. |
| idem, texte | Elle a déjà eu le type « Dénotation », puis en a reçu un autre : sa note attend toujours ton jugement. Tes étudiant·es n'ont donc pas de note, ou gardent celle d'un ancien jugement, quelles que soient leurs évaluations. Touche « Réparer cette pratique » : la note se calculera de nouveau selon le type affiché. Rien d'autre ne change, et aucune évaluation n'est modifiée. |
| Fiche, avertissement en tête, titre (hybride) | Cette pratique garde une trace de la dénotation. |
| idem, texte | Elle a déjà eu le type « Dénotation », puis en a reçu un autre. Sa note se calcule bien selon le type affiché, mais le profil de tes étudiant·es offre encore l'onglet « Jugement », qui ne sert plus. Touche « Réparer cette pratique » : l'onglet partira. Rien d'autre ne change, et aucune évaluation n'est modifiée. |
| Bouton de l'avertissement | Réparer cette pratique |

