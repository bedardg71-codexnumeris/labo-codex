# Portes terrain du 12 déc. 2026 : les icônes de Luciole

> Lot `claude/sharp-bell-1y73ss`, partie de `main` à `e505416` (1.273.0), avec le rangement de
> `claude/nifty-lamport-sivsi4` (`873091466`) fusionné. Rapport : `RAPPORT-2026-12-12-icones-luciole.md`.
> **Markdown jumeau** : Claude Code écrit cette trace, Cowork publie l'artefact (bouton « Copier mes résultats »).
>
> **Ce lot ne touche aucune donnée.** Il change des images, rien d'autre : un raté se voit, se signale et se
> corrige. D'où une liste courte. Les vérifications qu'une machine pouvait faire sont faites (§4) ; restent celles
> que seul Safari peut trancher, sur le Mac et sur l'iPad.
>
> Un échec devient un item de backlog, avec le numéro de la porte.
>
> **Relevé du 12 déc. 2026 (Grégoire, artefact « Portes terrain des icônes ») : 10 réussies, 0 échec, rien
> au backlog.** Décisions : 3.2 sans icône (l'état livré), 3.3 les six fichiers rangés dans `icons/inutilisees/`.
> **Toutes les portes de ce lot sont closes.**

---

## §0 · Préalable

**0.1  Le lot est en ligne** · *à faire une fois la fusion dans `main` annoncée*

┌ POURQUOI ─────────────────────────────────────────────────────────────┐
│ Tant que ce lot n'est pas déployé, l'application en ligne montre      │
│ encore les anciennes icônes, et toute porte ci-dessous serait un faux │
│ rouge. Le numéro de version ne change pas (1.273.0) : c'est le build  │
│ qui le dit.                                                           │
└────────────────────────────────────────────────────────────────────────┘

- [x] Ouvre `https://app.codexnumeris.org`, recharge avec vidage du cache, et lis le numéro en bas de page.
      ⮕ Attendu : « 1.273.0 · build 1211-2112 », ou un build plus récent. Si tu lis « build 1211-1228 », la mise
      en ligne n'est pas faite : arrête ici.

---

## §2 · Interface

**2.1  Les icônes dessinées en masque s'affichent dans Safari** · *Mac et iPad*

┌ POURQUOI ─────────────────────────────────────────────────────────────┐
│ Les icônes de l'accueil et de l'en-tête sont des pochoirs colorés par │
│ l'application. Si Safari refusait le nouveau dessin, tu verrais un    │
│ carré plein ou une case vide à la place de l'image. Le navigateur de  │
│ la session ne peut pas imiter Safari.                                 │
└────────────────────────────────────────────────────────────────────────┘

- [x] Sur le Mac, dans Safari, va à l'Accueil, en mode sombre.
      ⮕ Attendu : chaque carte de « Tes outils » montre un dessin au trait vert (Préparation : trois cases reliées ;
      Listes : deux personnes ; Pratique de notation : une balance ; Travaux : une feuille où entre une flèche).
      Aucun carré plein, aucune case vide. `Safari Mac`
- [x] Bascule en mode clair (le cercle à moitié plein, en haut à droite).
      ⮕ Attendu : les mêmes dessins, lisibles sur fond clair. `Safari Mac`
- [x] Ouvre le menu ≡ en haut à droite.
      ⮕ Attendu : Assistance, Explorer la démo, Aide, Signaler (un drapeau), Soutenir (un cœur au trait, et non plus
      plein), Réglages ; les six dessins de même taille, les mots alignés. `Safari Mac`
- [x] Refais les trois gestes ci-dessus sur l'iPad.
      ⮕ Attendu : le même résultat. `iPad`

**2.2  La palette d'annotation et sa barre**

┌ POURQUOI ─────────────────────────────────────────────────────────────┐
│ C'est l'écran qui porte le plus d'icônes neuves (une vingtaine). Ce   │
│ sont des images, pas des pochoirs, mais Safari les colore lui-même :  │
│ un dessin trop pâle ou invisible en mode clair ne se voit qu'à l'œil. │
└────────────────────────────────────────────────────────────────────────┘

- [x] Sur l'iPad, ouvre une copie dans Annoter, en mode sombre.
      ⮕ Attendu : dans la palette Annotation, chaque tuile a son dessin (Déplacer : quatre flèches ; Sélection : un
      pointeur ; Dupliquer : deux feuilles ; Stylo, Surligneur, Texte, Cercle, Rectangle, Polygone à points pleins,
      Droite, Pointillée, Ondulée ; Annuler, Supprimer, Rétablir en bas). `iPad`
- [x] Bascule en mode clair, sans quitter la copie.
      ⮕ Attendu : les mêmes dessins, foncés sur fond clair, aucun ne disparaît. `iPad`
- [x] Regarde la barre au-dessus de la copie, à droite.
      ⮕ Attendu : Bibliothèque (des livres), Codes (un « # » dans un carré arrondi), Tampons (une étoile dans un
      cercle), les flèches de page, Plein écran (quatre coins). `iPad`

**2.3  Le menu du codex, sans icônes**

┌ POURQUOI ─────────────────────────────────────────────────────────────┐
│ Tu as retiré les icônes de ce menu et demandé qu'il occupe moins de   │
│ place. Chaque ligne garde une hauteur pensée pour le doigt : c'est ce │
│ qu'il faut confirmer sur l'iPad.                                      │
└────────────────────────────────────────────────────────────────────────┘

- [x] Sur l'iPad, touche « Codex » en haut à droite.
      ⮕ Attendu : une liste de mots, sans images, les quatre blocs séparés par un trait fin. `iPad`
- [x] Touche « Archiver… », puis ferme la fenêtre qui s'ouvre.
      ⮕ Attendu : la fenêtre « Archiver » s'ouvre du premier coup, et son titre porte une boîte d'archives. `iPad`

---

## §3 · Décisions (ce ne sont pas des vérifications)

Deux choix que la correspondance ne tranchait pas restent ouverts. Je les ai posés pour finir le lot ; chacun se
défait en une minute. **Écris ta réponse dans le champ** : une case cochée ne dit pas laquelle.

**3.1  La vue d'orthopédagogie** · *tranchée le 11 déc., plus de réponse attendue*
Dossiers → profil, Interventions → interventions, Processus et Besoins → la loupe (`processus`, neuf), Échelle →
l'échelle (`echelle`, neuf). C'est en place sur la branche.

**3.2  Le titre « Plusieurs fichiers par étudiant »** · *tranchée le 12 déc. : sans icône*
Il portait l'ancien classeur, devenu « Archiver ». Une boîte d'archives sur une fenêtre de doublons aurait menti :
j'ai retiré l'icône, comme pour « Comparaison de codex ».
⮕ Ta réponse : sans icône, ou une image à nommer.

**3.3  Six anciens fichiers gardés en place** · *tranchée le 12 déc. : rangés dans `icons/inutilisees/`*
`icon-bug`, `icon-black-and-white`, `icon-tune`, `icon-pencil`, `icon-profile` et `icon-combo-chart` ne servent plus
à l'application, mais les deux référentiels de couleurs de `plans de travail/` les affichent encore. Je les ai
laissés dans `icons/`, selon le critère de la session du rangement, qui en avait gardé six autres pour la même raison.
⮕ Ta réponse : les laisser, ou les ranger dans `icons/inutilisees/` (les référentiels montreraient alors des cases
vides).

---

## §4 · Ce que je n'ai pas pu vérifier

- **Safari et l'iPad** : WebKit n'existe pas dans le conteneur. Tout le rendu a été vu sous Chromium (captures avant
  et après de l'accueil, de l'en-tête, des deux menus, de la palette d'annotation, des cinq notifications).
- **Le verdict Playwright du projet** (WebKit) n'a pas été pris ici. Les specs touchées ont tourné sous Chromium, à
  titre indicatif seulement (voir le rapport).
- **Les dessins écrits dans le code**, hors de l'inventaire de Luciole, n'ont pas été touchés : « Effacer la page »,
  la loupe de la carte d'alignement, les deux boutons de version des palettes (compacte ou étendue), la flèche des
  catégories de tampons, les trois illustrations du matériel, le petit chevron des menus de l'en-tête, les deux
  engrenages de la boîte à outils (« Questions Flash », « Tirage au sort »). La loupe de la carte fait maintenant
  double emploi avec celle des processus : elle sera revue avec ces dessins, pas dans ce lot.
- **L'accueil de l'orthopédagogie** n'a été vu que sous Chromium, ses quatre cases insérées dans la vraie page :
  le même mécanisme de masque que les tâches de l'accueil (porte 2.1), d'où aucune porte à part.
- **Les tampons** (`autocollants/`) ne font pas partie de ce lot : dix-neuf d'entre eux sont des fichiers d'Icons8.
