# Textes proposés, non posés : retouches de la 1.262 (1er déc. 2026)

**Branche** : `lot/retouches-1.262-2026-12-01`. Rapport du lot : `plans de travail/RAPPORT-2026-12-01-retouches-1.262.md`.

**Aucun de ces textes n'est posé dans le code.** Pour chacun : le texte actuel, l'endroit (fichier et ligne, mesurés sur la branche), ce qui le rend faux, puis UNE proposition numérotée. Tu corriges la proposition ; la session suivante la pose mot pour mot.

Repère : 📄 = un texte du PDF, lu par les étudiant·es.

Les exemples chiffrés viennent de la démo, mesurés sous Chromium le 1er déc. 2026 : la copie de « Hybride (démo) » (« 6 meilleures », 9 productions dans le bloc Sélection, une évaluation terminale), le bloc Obligatoires coché à la main.

---

## Cas 1. La fiche d'une pratique hybride quand le bloc « Obligatoires » est coché et vide

**Textes actuels**, à l'écran de la fiche, tels que la démo les montre :

- sous « Ta note, en clair » : « Les 6 meilleures des 9 productions du bloc Sélection comptent pour 65 %. » puis « Les 0 productions du bloc Obligatoires comptent pour 35 %, à parts égales. » ;
- sous la carte Sélection : « 9 productions dans ce bloc. Chaque production retenue vaut 10,83 % de la note, sans compter l'évaluation terminale. »

**Où** :

- `js/pratiques/fiche-deux-blocs.js:425` (la phrase du bloc Sélection) et `:434` (celle du bloc Obligatoires), dans `phrasesEnClair` ;
- `js/pratiques/fiche-deux-blocs.js:328` (le pourcentage par production), dans `lignesDEtat`.

**Ce qui le rend faux.** Le calcul (`calculerNoteDeuxBlocs`, `js/pratiques/pratique-registre.js:1348` à `:1354`) ne pondère les deux blocs que lorsque chacun a au moins une copie comptée. Un bloc Obligatoires vide n'en a jamais : le bloc Sélection porte alors toute la part du portfolio. Dans la démo, chaque production retenue vaut 16,67 % (100 ÷ 6), pas 10,83 % (65 ÷ 6) ; dans l'exemple du 29 nov., 14,29 % et non 9,29 %. La phrase « Les 0 productions… comptent pour 35 % » annonce une part qui n'existe pas. La note est juste, les trois phrases ne le sont pas.

**Proposition 1** (les trois phrases ensemble, puisqu'elles décrivent le même état) :

> Les 6 meilleures des 9 productions du bloc Sélection comptent pour toute la note, tant que le bloc Obligatoires est vide.
>
> Le bloc Obligatoires ne contient encore aucune production. Dès qu'il en contiendra une, il comptera pour 35 %.
>
> 9 productions dans ce bloc. Chaque production retenue vaut 16,67 % de la note, sans compter l'évaluation terminale.

La troisième phrase garde ses mots d'aujourd'hui : seul le pourcentage change (le poids du bloc devient 100 tant que l'autre est vide). La phrase de l'évaluation terminale (« L'évaluation terminale compte à part, selon sa pondération. ») ne bouge pas.

*Limite, que la phrase ne couvre pas* : un bloc Obligatoires qui contient des productions, mais où un·e étudiant·e n'a encore aucune copie comptée, fait la même chose pour cet·te étudiant·e seulement. La fiche ne parle pas d'un·e étudiant·e en particulier : ce cas reste au profil.

---

## Cas 2. L'annonce « Les deux blocs sont utilisés »

**Texte actuel**, dans la démo, en cochant « Utiliser ce bloc » sur la carte Obligatoires d'une copie de « Hybride (démo) » :

> Les deux blocs sont utilisés
> 11 productions rangées dans le bloc Sélection : « Artefact 1 », « Artefact 2 », « Artefact 3 », « Artefact 4 », « Artefact 5 », « Artefact 6 », « Artefact 7 », « Artefact 8 », « Artefact 9 », « Stratégies de lecture sur « Deux-Rives » » et « Stratégies de lecture sur « Marine » ».

Au même moment, la carte Sélection dit « 9 productions dans ce bloc. »

**Où** : le texte, `js/pratiques/fiche-deux-blocs.js:456` et `:457` (`annonceSecondBloc`) ; la liste qu'il compte, `js/pratiques-gestion.js:3436` (`planActiverSecondBloc(configAvant, _productionsDuTrimestreMat())`).

**Ce qui le rend faux. La cause est vérifiée.** L'annonce compte les productions de TOUS les cours du trimestre (`_productionsDuTrimestreMat`, `js/pratiques-gestion.js:3376` : 13 productions dans la démo, 11 du cours « 601-101 » et 2 du cours « 601-998 »). La carte ne compte que celles du cours ouvert (`lireProductionsStdDuCoursActif`, `js/pratiques-gestion.js:3334`). Les deux de trop sont les deux productions du groupe « Par standards » de la démo, qui n'ont rien à voir avec cette pratique. Les mots de l'annonce ne sont pas en cause : c'est la liste qu'elle reçoit.

**Proposition 2** : garder les mots de l'annonce tels qu'ils sont, et lui donner la liste de la carte (les productions du cours ouvert). Dans la démo, elle se lirait :

> Les deux blocs sont utilisés
> 9 productions rangées dans le bloc Sélection : « Artefact 1 », « Artefact 2 », « Artefact 3 », « Artefact 4 », « Artefact 5 », « Artefact 6 », « Artefact 7 », « Artefact 8 » et « Artefact 9 ».

*Ce que cette proposition demande* : un changement de code, pas de texte. Le même geste écrit aussi ces deux productions d'un autre cours dans le rangement de la pratique (`configuration.categories.rangement`) : inscrit au rapport du lot, trouvaille n° 3.

---

## Cas 3. Les huit phrases de règle laissées telles quelles le 29 nov.

Relevées dans `plans de travail/RAPPORT-2026-11-29-calcul-hybride-unique-reprise.md`, « Phrases laissées telles quelles, et ce qui bloque » : les huit lignes du tableau. Lignes remesurées sur la branche. « récentes » : la règle « Les plus récentes » ; « parmi » : la règle « Les plus récentes parmi les meilleures ». Exemples avec N = 3.

Les tournures validées par Grégoire le 29 nov. (`DEBUT_PAR_REGLE`, `js/pratiques/fiche-deux-blocs.js:388` à `:392`) : « Les N meilleures », « Les N plus récentes », « Les N plus récentes parmi la meilleure moitié ». Les propositions s'en servent sans les couper.

### 3.1 📄 PDF, hors deux blocs, règle « parmi »

**Texte actuel** : « Voici les 3 meilleures productions que tu as réalisées »
**Où** : `js/synthese-retroaction-rendu.js:892` (et `lesNDuPdf`, `:95`).
**Ce qui le rend faux** : la règle ne garde pas les 3 meilleures, mais les 3 plus récentes de la meilleure moitié. La substitution stricte de la tournure casse la phrase (« les 3 plus récentes parmi la meilleure moitié productions »).

**Proposition 3.1** : « Voici les 3 plus récentes parmi la meilleure moitié de tes productions »

### 3.2 📄 PDF, hors deux blocs, « Toutes »

**Texte actuel** : « Voici les 4 meilleures productions que tu as réalisées » (mesuré le 29 nov. : 4 évaluées, 4 listées).
**Où** : `js/synthese-retroaction-rendu.js:892`.
**Ce qui le rend faux** : sous « Toutes », rien n'est choisi parmi les meilleures ; toutes les productions comptent.

**Proposition 3.2** : « Voici les 4 productions comptées dans ta note » (les mots que tu as validés le 24 sept. 2026 pour la pratique cumulative, `js/synthese-retroaction-rendu.js:885` : la même situation, aucune production n'est laissée de côté).

### 3.3 Tableau de notation, deux blocs

**Texte actuel** : « La note retient les catégories de ta pratique, et la terminale. » (sans terminale : « La note retient les catégories de ta pratique. »)
**Où** : `js/tableau-notation.js:581` (`phraseRegleStd`).
**Ce qui le rend faux** : il ne dit pas la règle, et « catégories » est le mot d'avant les deux blocs : l'écran de la pratique ne le montre plus nulle part.

**Proposition 3.3** : « La note retient les 3 plus récentes du bloc Sélection et les productions du bloc Obligatoires, et la terminale. » (la tournure de la règle, sans majuscule ; sous « Les meilleures » : « les 3 meilleures du bloc Sélection »).

### 3.4 Profil, performance, deux blocs

**Texte actuel** : « Performance du portfolio actuel (3 meilleures Sélection 65 % + Obligatoires 35 %) »
**Où** : `js/profil-etudiant-sections-affichage.js:182` (carte de mobilisation) et `:3671` (le même texte, dans le rapport du profil).
**Ce qui le rend faux** : « 3 meilleures » sous les règles « récentes » et « parmi ». La phrase n'a pas d'article : la tournure validée ne s'y glisse pas sans être coupée.

**Proposition 3.4** : « Performance du portfolio actuel (bloc Sélection : les 3 plus récentes, 65 % ; bloc Obligatoires, 35 %) »

### 3.5 Profil, titre des retenues, deux blocs

**Texte actuel** : « 5 productions retenues (3 meilleures Sélection + Obligatoires) »
**Où** : `js/profil-etudiant-sections-affichage.js:196`.
**Ce qui le rend faux** : le même « 3 meilleures » sous les règles « récentes » et « parmi » ; même blocage (pas d'article).

**Proposition 3.5** : « 5 productions retenues (bloc Sélection : les 3 plus récentes ; bloc Obligatoires : toutes) »

### 3.6 Profil, titre de la carte Sélection quand le nombre à retenir manque

**Texte actuel** : « Sélection (2 meilleures) »
**Où** : `js/profil-etudiant-sections-affichage.js:3022`.
**Ce qui le rend faux** : « meilleures » sous les règles « récentes » et « parmi » (cas d'une pratique sans nombre à retenir écrit).

**Proposition 3.6** : « Sélection (les 2 plus récentes) » (la tournure, comme la ligne voisine `:3021` le fait déjà quand le nombre est connu).

### 3.7 📄 PDF, deux blocs, quand le nombre à retenir manque

**Texte actuel** : « Sélection (les 2 meilleures sur 5 évaluées) »
**Où** : `js/synthese-retroaction-rendu.js:880`, composé à `:887`.
**Ce qui le rend faux** : « meilleures » sous les règles « récentes » et « parmi ». Le 29 nov., le profil a reçu la tournure à cet endroit (`js/profil-etudiant-sections-affichage.js:3021`) ; le PDF, non, faute de décision.

**Proposition 3.7** : « Sélection (les 2 plus récentes sur 5 évaluées) » (la même substitution que le profil ; sous « parmi » : « Sélection (les 2 plus récentes parmi la meilleure moitié sur 5 évaluées) », la forme lourde que tu as déjà lue au profil le 29 nov.).

### 3.8 Hors deux blocs, profil et tableau, règle « parmi »

**Textes actuels** : profil, « Les 3 plus récentes productions parmi les 50 % meilleures sont retenues pour le calcul de l'indice P (approche combinée) » ; tableau de notation, « La note retient 3 productions, récentes parmi les meilleures. »
**Où** : `js/profil-etudiant-sections-affichage.js:3649` ; `js/tableau-notation.js:579`.
**Ce qui le rend faux** : rien. Ces phrases disent la règle, avec les mots d'avant le 29 nov. Elles sont seulement d'un autre vocabulaire que la fiche (« la meilleure moitié »).

**Proposition 3.8** : les aligner sur la tournure validée. Profil : « Les 3 plus récentes parmi la meilleure moitié des productions sont retenues pour le calcul de l'indice P » ; tableau : « La note retient les 3 plus récentes parmi la meilleure moitié des productions. » Si tu préfères ne rien toucher à ce qui est juste, c'est aussi défendable : dis-le, et la ligne sort de la liste.

---

## Cas 4. La description du modèle fourni « N meilleures évaluations »

**Texte actuel** : « Garde les 7 meilleures évaluations sur 10, valorise la progression »
**Où** : `js/pratiques-bibliotheque.js:175`. Le même nombre revient dans une bulle du parcours « Évaluer » : « L'exemple prend « N meilleures évaluations », une pratique hybride : chaque production reçoit un niveau de maîtrise et la note retient les 7 meilleures évaluations sur 10 » (`js/parcours-evaluer.js:1443`).
**Ce qui le rend faux** : le modèle ne fixe que le nombre à retenir (7) ; le total dépend des productions du cours. La démo en a 9, et le cours d'un·e enseignant·e en aura un autre nombre.

**Proposition 4** : retirer « sur 10 » aux deux endroits.

> Garde les 7 meilleures évaluations, valorise la progression
>
> L'exemple prend « N meilleures évaluations », une pratique hybride : chaque production reçoit un niveau de maîtrise et la note retient les 7 meilleures évaluations

*Ce que cette proposition entraîne, en code* : changer la description d'un modèle fourni fait lire comme « modifiée » toute copie rangée avant (le bug du 22 nov. : « Supprimer » revenait sur une ligne qui réapparaît). La paire d'avant (nom et description) doit entrer dans `FORMES_ANTERIEURES_DES_MODELES` (`js/pratiques-bibliotheque.js:224`), comme on l'a fait pour « Modèle sommatif » le 28 nov.
