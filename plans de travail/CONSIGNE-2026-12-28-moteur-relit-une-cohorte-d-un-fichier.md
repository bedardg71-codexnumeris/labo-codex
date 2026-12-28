# Consigne : le moteur de simulation relit une cohorte depuis un fichier

28 décembre 2026. Écrite dans le fil « Repenser la clôture définitive d'un trimestre », approuvée dans son principe par Grégoire (« Oui », 9 h 30), corrigée à 9 h 45 après la discussion sur la nature de la note (§ 3). Codage : Fable. Version : non choisie. PR en brouillon, ni fusion ni mise en ligne.

À lire d'abord : /mnt/project-files/cloture/ETAT-DES-LIEUX-2026-12-28-comparer-des-trimestres.md (le besoin, § 1 ; la mesure, § 6).

## 1. Pourquoi

Grégoire veut comparer ses pratiques d'un trimestre à l'autre : « C'est mon enseignement dont il est question ici. Ce n'est pas l'individu, ce n'est pas l'élève. » La mémoire d'un trimestre passé est le codex data anonymisé fait à « Clore ». Pour qu'un futur écran de comparaison s'en serve, le moteur doit pouvoir refaire la note d'une cohorte à partir de ce fichier SEUL, sans que le trimestre soit ouvert, ni même présent dans l'appareil.

Ce lot est le préalable. Il ne livre aucun écran.

## 2. Ce qui est mesuré (Chromium du nuage, démo, main b79da0a)

- Groupe en pratique hybride (GC_DEMO, `demo-std-litt`) : les dix notes refaites en injectant les évaluations et les productions du fichier sont identiques à celles de l'application. Mais la pratique et les échelles ont été lues dans le trimestre ouvert.
- Groupe en Par standards (GC_DEMO_STD, `demo-cib-litt`, 49 inscriptions aux cibles, aucune évaluation) : 42,5 à 95 dans l'application ; toutes à 0, non constructibles, depuis le fichier.
- Cause lue : `_CLES_SIMULABLES` (js/modes.js) ne contient que `evaluationsSauvegardees` et `productions`. Le commentaire le dit : « on ne simule que les artefacts d'élèves, pas les règles ». Les inscriptions se lisent par `db.getSync(cle('inscriptionsCibles'))` (js/pratiques/inscriptions-cibles.js, `lireToutes`), la pratique par `db.getSync(cle('pratiquesConfigurables'))` (`trouverPratiqueEnBibliotheque`, pratique-registre.js), les échelles par `cle('echellesTemplates')`.
- Le fichier contient ce qu'il faut : par groupe, `inscriptionsCibles`, `ensemblesCibles`, `groupeEtudiants`, `groupesCours`, `productions`, `evaluationsSauvegardees` ; et `bibliotheques` (`pratiques`, `echelles`, `grilles`, `cartouches`, `cours`).
- Outil de la mesure, à reprendre comme point de départ du banc : /mnt/project-files/cloture/outils/essai-memoire-par-standards.spec.js. La démo est exclue des archives : neutraliser `window.estRessourceDemo` et `window.filtrerRessourcesNonDemo` le temps de `Reserve.lireGroupeCoursEnBase('demo', gc)`.

## 3. Ce qu'il faut obtenir

Une fonction de lecture seule, par exemple `simulerCohorteDepuisCodexData(document, dossierDuGroupe, pratiqueId)`, qui rend pour chaque élève du groupe ce que rend `simulerIndices` (`P`, `C`, `noteConstructible`, `details`), en ne lisant QUE le document.

La note n'est pas l'étalon (Grégoire, 28 déc., 9 h 34 à 9 h 42). En pratique cumulative, la note est construite d'abord et on en tire un jugement ; en Par standards, on juge la compétence sur la cible et la note en est la traduction exigée par le règlement. « Se servir uniquement de la note chiffrée finale pour comparer les pratiques est insuffisant. » La fonction rend donc trois étages pour chaque élève (structure approuvée par Grégoire, 28 déc., 9 h 46), sans rien y ajouter :

1. L'ÉTAT DES OBJETS SUIVIS, commun à toutes les pratiques. C'est le lecteur qui existe déjà, `ObjetSuivi` (js/pratiques/objet-suivi.js, 1.278, décisions du 14 déc.) : les critères du cours ou les cibles de la pratique, en trois états fixés par les deux seuils de l'échelle (défi, en progression, force), ou « sans repère ». Ne pas le réécrire : lui donner ce qui a été lu dans le fichier. À VÉRIFIER et à dire au rapport : son en-tête nomme la cumulative, l'hybride, les spécifications, la sommative et « Par standards », pas la dénotation.
2. LE JUGEMENT PROPRE À LA PRATIQUE :
   - cumulative, hybride : par critère d'une évaluation, son type (holistique, analytique, algorithmique), son niveau et la donnée brute qui y mène (niveau attribué, points, comptes) ;
   - Par standards : par cible, le niveau retenu et la règle qui l'a retenu ;
   - par spécifications : par production, acceptable ou non et le seuil appliqué ; l'ensemble de productions atteint ;
   - dénotation : la note saisie par l'enseignant·e et les cibles confirmées atteintes.
3. LA NOTE, avec sa position face aux deux seuils.

Elle ne calcule aucune mesure de comparaison et ne choisit aucun étalon : ce choix appartient à Grégoire, après son hiver en Par standards. Si l'une de ces données n'existe pas dans le moteur sous une forme lisible, le dire au rapport plutôt que de l'inventer.

Critères de réussite, sur la démo (les deux groupes fictifs couvrent l'hybride et le Par standards ; pour la cumulative, les spécifications et la dénotation, monter un petit corpus fictif au banc, comme le fait déjà l'audit des calculs du 24 déc.) :
1. Groupe hybride : mêmes dix notes que l'application.
2. Groupe Par standards : mêmes dix notes que l'application.
3. Les deux tiennent quand le trimestre ouvert est un AUTRE trimestre, vide, sans la pratique ni les échelles de la démo. C'est l'épreuve qui compte : elle prouve que rien n'est lu en douce dans le trimestre ouvert.
4. Sous une autre pratique que celle du groupe (`pratiqueId` différent, prise dans `bibliotheques.pratiques` du même document), la fonction rend une note ou un « non constructible » motivé, jamais un 0 muet.
5. Les jugements rendus pour un élève sont ceux que montrent son profil et ses évaluations dans l'application (trois élèves vérifiés à la main dans chaque groupe).

## 4. Comment, et ce qu'il ne faut pas faire

- D'abord, relever par la mesure toutes les lectures du chemin de calcul d'une note (les trois familles : cumulative, hybride, Par standards) qui ne passent pas par le contexte de simulation. La liste du § 2 est un début, pas un inventaire. Au moins : inscriptions aux cibles, ensembles de cibles, pratique, échelles, grilles, liste des élèves, groupe-cours, modalités d'évaluation, jetons et jugements.
- Étendre le contexte de simulation à ces lectures. Hors simulation, le comportement ne change pas d'un octet : c'est la règle déjà écrite dans modes.js (« repli sur l'appel direct existant »).
- Aucune écriture. Ni base, ni localStorage, ni `indicesCP`. Le contexte se pose et s'efface en `try/finally`, comme aujourd'hui.
- Ne pas toucher aux règles de calcul. Si une règle semble fausse en chemin, l'inscrire au rapport, ne pas la corriger ici.
- Ne pas verser le fichier dans un trimestre temporaire pour le faire calculer : `labo-codex-data.js` l'exclut exprès (« pas de namespace IDB temporaire »).
- Les identifiants du fichier ne sont pas des DA (des lettres, jamais sept chiffres). Vérifier qu'aucun chemin ne les rejette ou ne les compare à un DA.

## 5. Les notes sont une zone sensible

- Parité : les sentinelles de parité de `simulerIndices` restent vertes sans retouche. Une sentinelle qu'il faudrait retoucher est un signal d'arrêt, à rapporter.
- Banc neuf, rouge avant le correctif (le cas Par standards l'est déjà), vert après, sous Chromium et sous WebKit du conteneur.
- Vitest entier vert.
- Non couverts ici, à dire au rapport : Safari du Mac, iPad, les données réelles de Grégoire.

## 6. Hors du lot

- Tout écran : ni le Comparateur, ni un écran « Comparer des trimestres ».
- La mesure commune entre deux cohortes. Pistes notées, aucune retenue : les deux seuils de l'échelle comme étalon (hypothèse de Grégoire) ; un terrain commun « critère d'avant, cible de maintenant » par une table de correspondance que l'enseignant trace ; un critère holistique est un jugement de même nature qu'une cible, un critère analytique ou algorithmique donne un niveau dérivé d'un nombre.
- Le geste de clôture, l'anonymisation sur place, la sortie en tableaux.
- La limite des 12 élèves du Comparateur.

## 7. À rapporter, d'un seul coup

Selon la règle du 23 déc. : à la fin, présenter à Grégoire en un seul lot, numérotés, en mots simples, les suppositions faites et tout mot nouveau. Ce lot ne devrait en avoir aucun à l'écran.

Signaler en particulier :
- chaque lecture trouvée hors du contexte de simulation, et ce qui en a été fait ;
- si `indicesCP` manque bien au fichier pour un groupe jamais ouvert avant la clôture (inférence de l'état des lieux, non prouvée) ;
- ce que le fichier ne contient PAS et qu'un calcul demanderait (jetons, jugements, modalités), car cela touche la liste blanche de l'anonymisation, donc une décision de Grégoire.

Rapport dans `plans de travail/`, copie dans /mnt/project-files/cloture/.
