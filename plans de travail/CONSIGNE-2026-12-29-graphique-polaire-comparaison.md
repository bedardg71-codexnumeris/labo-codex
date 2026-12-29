# Consigne de codage : le graphique polaire de la comparaison

29 déc. 2026. Grégoire, 10 h 30 : « Continue comme prévu » (en brouillon, dans l'ordre convenu). **Ni version, ni
fusion, ni mise en ligne approuvées.** Base : `lot/comparaison-parcours-guide` (PR 367, 6d1b98374) ; PR à part, en
brouillon, empilée dessus. Codage sous Opus 5.6.

Esquisse qui fait foi pour l'apparence : https://claude.ai/artifact/YCmeHDitJKSYp2YGriyT6X, seconde carte
(source : `/mnt/project-files/comparaison-guidee/polaire.html`). Grégoire : « très intéressante et visuellement efficace ».

Avec douze cibles et le choix des rayons : https://claude.ai/artifact/5RjSQNheXkFLqTWy8fwfp1 (source : `polaire-cibles.html`, même
dossier), dont le placement des étiquettes fait foi. « Ça fonctionne bien » (Grégoire, 10 h 37).

Les points marqués [S] sont des suppositions : les porter au rapport, numérotées, pour qu'il les valide.

## 1. Ce que le lot livre

Dans Labo › Comparaison › « Des groupes », entre l'avis d'écart de seuils et le tableau, une carte : un rayon par
critère (ou cible), un contour par colonne prête, une mesure à la fois.

1. **Deux mesures**, par un bouton à deux choix : « Atteignent la réussite » (en progression et en force ; choisie à
   l'ouverture) et « En force ». Le choix dure le temps de la visite [S].
2. **Les rayons** sont les lignes de `ResumeCohorte.aligner`, dans l'ordre du tableau, jamais triés. Une ligne présente
   dans une seule colonne n'a pas de rayon : elle est nommée sous le graphique. Avec une seule colonne prête, tous ses
   critères ont un rayon.
3. **La part** se compte sur les élèves situés (défi, progression, force), pas sur la cohorte entière [S]. Un élève sans
   repère n'est pas un élève qui échoue. Le tableau, lui, compte sur la cohorte : les deux pourcentages peuvent donc
   différer, et l'écran le dit dès qu'il manque quelqu'un (« 24 élèves sur 25 »).
4. **L'axe interrompu.** Pour une colonne, aucun point et aucun trait vers ses voisins, jamais zéro, quand :
   - aucun élève n'est situé ;
   - ou moins de la moitié des élèves le sont [S] ;
   - ou une raison est `echelle-sans-reperes`. Motif : avec un seul des deux seuils, `ObjetSuivi` (règle 5) ne classe
     que d'un côté ; la part serait fausse (100 % en force, par exemple).
   La raison est dite dans la liste voisine, avec « Régler les seuils » quand c'est ce qui manque.
5. **Moins de trois rayons** qui portent un point : pas de vue polaire. À la place, des barres horizontales, une par
   colonne sous chaque critère, même mesure, même échelle de 0 à 100 %. **Plus de douze** : les mêmes barres [S].
6. **Les nombres** à côté (dessous à l'étroit) : critère, part de chaque colonne, élèves situés. L'écart en points
   seulement avec deux colonnes. Ils sont l'équivalent textuel du graphique.
7. **Deux phrases sous le graphique** : ce qu'un élève vaut en points, calculé sur la plus petite colonne ; et « L'écart
   se constate entre des groupes ; il ne prouve pas l'effet d'une pratique. »

Aucune donnée nouvelle, aucune écriture, aucune règle de calcul touchée. L'avis d'écart de seuils reste au-dessus.

## 2. Le dessin

- Un module neuf et pur, `js/graphique-polaire.js` : il reçoit des axes et des séries, rend une chaîne SVG échappée. Il
  ne connaît ni la comparaison ni le profil : le lot suivant (profil de l'élève) s'en sert. Il accepte donc des cercles
  repères nommés, une valeur absente et un second texte sous le nom d'un axe. Pas de Chart.js.
- Contour sans surface remplie. Cercles à 25, 50, 75 et 100 % ; 50 et 100 nommés, entre deux rayons.
- Quatre colonnes au plus, distinguées par trois signes : couleur, forme du point, trait plein ou pointillé. Couleurs
  éprouvées avec le validateur sur `--surface-carte` : sombre `#4a90e0 #d9822b #2fa58c #c265b8`, clair
  `#1f66b8 #b85c00 #0f8a72 #9a3f92` ; à quatre, deux paires sont proches en daltonisme, d'où la forme et le trait
  obligatoires. Les poser en variables de `styles.css`. La couleur suit la colonne, pas son rang après un retrait.
- Légende : le titre de chaque colonne (trimestre et groupe). Texte en couleurs de texte, jamais en couleur de série.
- L'axe d'une cible porte son étiquette, pas son énoncé. Un nom long passe sur deux lignes, coupé au plus égal, puis se
  tronque ; il est entier dans les nombres. À douze axes, aucune étiquette ne doit en chevaucher une autre.
- `role="img"` et un résumé en `aria-label`. Aucune information seulement au survol. Aucun nom d'élève ni DA.

## 2 bis. Choisir les rayons

Tranché par Grégoire, 10 h 40 : on compte les traces (« L'idée des traces est bonne »). Trois choix, au-dessus du
graphique : « Toutes » (à l'ouverture ; « Tous » pour des critères), « Avec un niveau », « Avec au moins deux traces ».

- Une trace : production, observation ou conversation, même sans niveau, non annulée : la somme de `objet.traces`.
- Le compte se fait par élève. Une observation ne porte aucune occasion commune au groupe : ne pas en compter.
- Pour un groupe, un rayon paraît si au moins la moitié des élèves de CHAQUE colonne prête répondent au choix [S] : la
  liste est donc la même pour toutes. `ResumeCohorte` compte ces élèves par objet (avec un niveau ; deux traces ou plus).
- Toujours dire ce qui est caché : « 9 cibles affichées sur 12. 3 sont cachées par ton choix. » Le choix vaut pour le
  graphique et ses nombres ; le tableau du dessous montre toujours tout. Il dure le temps de la visite [S].
- Un choix qui laisse moins de trois rayons mène aux barres ; aucun rayon : le dire, sans carte vide.
- Douze cibles sont le cas réel de Grégoire cet hiver : douze rayons lisibles à 820 px.

## 3. Critères de réussite

1. Deux colonnes, cinq critères : chaque point est à la part attendue (rayon mesuré, les deux mesures).
2. Un critère sans élève situé, un autre situé à moins de la moitié, un autre dont l'échelle n'a qu'un seuil : trois axes
   interrompus, trois raisons dites, aucun point au centre.
3. Une part réelle de 0 % a un point au centre : elle ne se confond pas avec un axe interrompu.
4. Deux critères communs, puis treize : des barres.
5. Une ligne sans vis-à-vis est nommée, sans rayon.
6. Une, puis quatre colonnes ; retirer la première ne repeint pas les autres.
7. Une pratique par cibles.
8. Le tableau rend les mêmes nombres qu'avant ; stockage inchangé.
9. Un critère nommé `<img src=x onerror=…>` s'affiche tel quel.
10. Les trois choix : deux groupes dont un seul atteint la moitié (cible cachée) ; le compte des cachés ; une remarque
    sans niveau compte comme trace, une trace annulée non.
11. 820 et 1180 px, clair et sombre : ni débordement, ni étiquette coupée ou superposée ; boutons à 44 px ; clavier.

Chaque banc neuf vu rouge avant d'être cru. Chromium et WebKit. Au rapport : les mots de l'écran, numérotés, à valider.
