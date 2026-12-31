# Consigne – dépistage, lot 6 : trois groupes de démo, une même classe

Version visée : 1.315. Écrite le 30 déc. 2026 (Toronto). **Codage approuvé** par Grégoire le 30 déc. à 10 h 51 (cmsg_01RKzinztM57Dr587zTUePXb9PoaKXbMcdupPzwPhF35Lw). Fusion et mise en ligne pas approuvées. PR brouillon, à part, sur la branche du lot 7 (dernier de la pile).

But : montrer le même parcours d'élève sous trois pratiques de notation, sans arranger le résultat en faveur de l'une d'elles.

## Ce que Grégoire a décidé (30 déc.)

- 10 h 24 (cmsg_01RKzinztM57Dr587zTUePXbCAyjCoXVgiGLkBhwceQWtr) : les mêmes six portraits dans les trois groupes.
- 10 h 34 (cmsg_01RKzinztM57Dr587zTUePXbQnfYGu6gge5Fo6p6oFk9hJ) : un ensemble à part, ajouté à la demande.
- 10 h 47 (cmsg_01RKzinztM57Dr587zTUePXbX1LutXjJL1L1X85nkaeC6j) : le cours fictif et ses quatre apprentissages ; titre fixé à 11 h 02 : « Lecture et écriture » (cmsg_01RKzinztM57Dr587zTUePXb8wbKTtKuAXMQgEBiABBXF4).
- 10 h 49 (cmsg_01RKzinztM57Dr587zTUePXb3fzQXxSaPjnN4JRU1a6B31) : les six parcours, et un constat de plus du côté des forces, « En hausse depuis 3 travaux ».

## 1. Le constat « En hausse » (F5)

- Dans `js/constats.js`, du côté des forces, après F3. Les derniers résultats, en nombre égal à la fenêtre d'analyse (3 au départ), vont **chacun plus haut que le précédent**. Mêmes résultats que F3. En moins grand nombre que la fenêtre : rien.
- En « Par standards » : cible par cible, sur les niveaux inscrits.
- Si F3 paraît aussi pour le même élève (ou la même cible), F3 seul : une seule force pour un même fait.
- Aucun champ de plus dans Suivi › Dépistage ; la fenêtre suffit. Symbole SVG de la famille de Luciole, distinct de celui de F3. Vérifier la largeur de la liste.
- Aucune note, aucun niveau RàI ne le lit.

## 2. L'ensemble de démo

Un bloc à part, dans son propre fichier, chargé seulement au geste (le pack actuel pèse déjà 700 ko). **Aucune donnée actuelle de la démo ne change** : `GC_DEMO`, `GC_DEMO_STD` et le service d'orthopédagogie restent identiques.

- Un geste l'ajoute, depuis le bandeau de la démo ou à côté (`#bandeau-demo`, `index.html`, vers 3817 ; le bandeau fait 30 px de haut : vérifier la place à 820 px, sinon l'offrir dans Suivi). Le même endroit le retire.
- « Remettre la démo à neuf » le retire avec le reste. Ajouté deux fois : rien ne se double. Hors de la démo : le geste n'existe pas.
- Trois groupes-cours, trois cours, six élèves chacun. Même nom d'un groupe à l'autre, **DA distincts** : un élève n'appartient qu'à un groupe par trimestre.
- Noms : totems fictifs (animal et qualité), jamais ceux des groupes actuels.
- **Pièges** : `js/parcours-classe.js` reconnaît « le groupe créé par la personne » en écartant le pack (vers 807) ; ces groupes et leurs DA doivent être écartés aussi. Même vérification pour « Évaluer », « Découvrir », « Lire ta classe » et le parcours des cibles. Voir `plans de travail/RAPPORT-2026-11-22-demo-par-standards.md`, § 1.

## 3. Le cours et les travaux

« Lecture et écriture ». Huit travaux courts, répartis dans le trimestre de la démo, aux mêmes dates partout. Quatre apprentissages : dégager une idée, l'appuyer par des preuves, organiser son texte, soigner la langue.

| Groupe | Notation |
| --- | --- |
| Cumulative | un total de points par travail, pondérations égales, sans critère |
| Hybride | la même grille de quatre critères à chaque travail, un niveau par critère |
| Par standards | quatre cibles, un niveau inscrit à chaque travail remis ; « preuves » cochée « cible essentielle » (lot 3) |

Une échelle à quatre niveaux, avec ses **deux seuils**, dans les trois groupes. Présences saisies pour toutes les séances. RàI activée pour la démo comme aujourd'hui.

## 4. Les six parcours

| Portrait | Trimestre | Attendu |
| --- | --- | --- |
| Travaux non remis | 3 manquants sur 8 ; environ 75 % aux autres | D1 dans les trois groupes |
| Difficulté qui revient | environ 68 % ; preuves toujours sous le seuil, le reste solide | cumulative : aucun constat ; hybride : les preuves en défi au profil ; Par standards : D2 sur la cible |
| Baisse soudaine | autour de 80 %, puis 55 % au dernier travail | D3 dans les trois groupes |
| Progression lente | de 42 % à 60 %, par petits pas | D2, et F5 |
| Réussite solide | de 85 % à 92 % | F1, F2, F4 |
| Présence sans trace | deux travaux remis, puis rien ; toujours en classe | D1, D5, F4 |

**Règle d'écriture** : partir d'un seul tableau, un résultat par apprentissage et par travail, puis en tirer les trois groupes (total de points, niveaux par critère, niveaux par cible) par la même conversion. Ne pas écrire les trois groupes à la main. Les notes sont celles que le moteur calcule.

**Honnêteté** : la colonne « Attendu » est une prévision, pas un but. Si une pratique montre autre chose, garder les données et le dire au rapport. Points incertains : la progression lente peut disparaître une fois traduite en niveaux ; F2 peut manquer en cumulative si le seuil de maîtrise n'y est pas lu.

## Hors du lot

Le parcours guidé qui présenterait ces groupes ; un constat « En baisse » (à proposer à Grégoire, pas à coder) ; les groupes actuels.

## Textes à montrer à Grégoire à la fin du codage

- D1 (bouton) : « Ajouter les trois groupes à comparer » / « Retirer les trois groupes »
- D2 (après l'ajout) : « Trois groupes, les mêmes élèves, trois façons de noter. »
- D3 (noms des groupes) : « Cumulative », « Hybride », « Par standards », après le titre du cours
- D4 (constat, au profil) : « En hausse depuis 3 travaux : 52, 55 et 58. » ; par cible : « Les preuves : en hausse depuis 3 niveaux. »
- D5 (constat, liste et filtre) : « En hausse »
- D6 : les six noms d'élèves

## Suppositions à lui dire

- S1 : « en hausse » veut dire chacun plus haut que le précédent, sans écart minimal.
- S2 : F3 l'emporte sur F5.
- S3 : l'ensemble reste jusqu'à ce qu'on le retire ou qu'on remette la démo à neuf.

## Essais

- Avant et après l'ajout : groupes actuels, notes, niveaux et parcours assistés identiques. Rejouer les bancs de la démo et des parcours.
- Ajouter, retirer, ajouter deux fois, remettre à neuf, recharger.
- Un tableau des constats, notes et niveaux RàI obtenus pour les 18 élèves, à joindre au rapport, à côté de l'attendu.
- F5 : juste assez de résultats, un de moins, une égalité, fenêtre à 4.
- Captures des trois profils de chaque portrait, 1180 et 820 px, dans `/mnt/project-files/depistage/lot-6/`.
- Données fictives seulement ; aucun emoji. Dire ce qui n'est pas joué : iPad, Safari du Mac.
