# Rapport du lot « Parcours assistés à jour » (1.291), 24 décembre 2026

Branche `lot/1.291-parcours-a-jour`, partie de la réunion provisoire `essai/reunion-provisoire-1.288-1.290-parcours`
(`1101839d`). PR en brouillon. Ni release, ni Nouvelles, ni fusion. Plan : `PLAN-2026-12-23-parcours-assistes.md` ;
relevé de l'étape 1 et page des mots M1 à M20 (validée par Grégoire le 23 déc., 21 h 50) dans le dossier du projet.

## 1. Ce qui est codé

**Lot A, parcours de l'enseignant·e**
- Parcours 4 (« Recevoir »), 7 (« Lire ta classe ») et 8 (« Commentaires ») : la phrase « Par standards » renvoie
  au parcours 9 au lieu d'annoncer une version à venir.
- Parcours 4 : le ZIP se dépose tel quel ; la photo d'une production sur papier a sa phrase ; la ligne « L'outil
  « Stylo » sera raffiné… » est retirée (aussi dans le modèle « Je regarde »).
- Parcours 7 : la bulle « Ta grille de dépistage » dit ce que la carte du profil écrit ; « Après l'intervention »
  annonce la question sur l'absence.
- Parcours 9 (cibles) : « à l'onglet « Pratiques », sur la fiche » ; les niveaux s'écrivent « 3 · Acquis » comme
  à l'écran ; la règle du niveau retenu nomme ses deux autres choix ; la note en attente nomme la note provisoire ;
  la dernière bulle nomme « Relevés du groupe ».
- Parcours 3 (« Évaluer ») : la note sur « Complexité SOLO », champ caché depuis la 1.288, est retirée.

**Lot C, skills** : une phrase à la bulle 1 du parcours 3, montrée seulement si la zone « Préparer ta pratique
avec une IA » est à l'écran ; une carte d'Aide « Préparer ton matériel avec une IA » dans Aide › Conception.

**Lot B, « Ouvrir ton service »** : dans un centre d'aide, les bulles disent « étudiant·e » ; la bulle « Une
séance » dit qu'on peut corriger ou retirer une séance ; la dernière bulle dit où trouver la suite, selon le
service (adaptés ou centre d'aide).

**Écart 1 du relevé** (`js/parcours-moteur.js`, `amenerLeGesteSuivant`) : quand les éléments que la bulle montre
et le geste suivant tiennent ensemble dans la vue, la page défile juste assez pour les garder ensemble au lieu
de centrer le geste. Le champ du code du cours reste à l'écran à 1180 × 820.

## 2. À valider par Grégoire, d'un coup

1. **Parcours 4, l'exposé.** La phrase d'origine couvrait le papier et l'exposé. Le papier a maintenant sa phrase
   (validée). J'ai gardé l'autre moitié ainsi : « Ta production est un exposé, une performance, une entrevue ?
   « Rien à importer » te mène directement à l'évaluation. » Supposition : tu veux la garder.
2. **Deux virgules retirées de textes validés.** Un essai interdit la virgule devant « et » dans les bulles.
   « Une erreur ? Tu pourras corriger la séance ou la retirer : retirée, elle reste au dossier, barrée. Tu peux
   la reprendre. » et, au centre d'aide, « Pour la suite : le bilan d'un·e étudiant·e se prépare depuis son
   dossier et celui du service a son propre écran. Une visite sans dossier s'inscrit sous « Rencontres
   ponctuelles », à l'onglet des dossiers. »
3. **La carte d'Aide.** Son contenu en cinq points est validé, sa rédaction est de moi (dans `index.html`,
   `accordeon-aide-materiel-ia`). J'ai écrit « Tes versions. » plutôt que « Tes copies. ».
4. **« élève » avant la création du service.** Le parcours lit le mot du service à l'écran : tant qu'aucun centre
   d'aide n'existe, les deux premières bulles gardent le vocabulaire de départ. Supposition : acceptable.
5. **Non vus à l'écran dans le nuage** : la question sur l'absence (parcours 7) et la ligne du « Stylo » retirée
   en « Nous faisons » (l'essai fige avant, sur la base aussi).

## 3. Trouvailles et leur issue

- **Écarts 4, 5 et 7 du relevé** (bulles au texte coupé, « Verrouiller » et « Fermer » hors de la vue) :
  *inscrire et continuer*. Ils demandent de toucher au placement dans le moteur, que dix parcours partagent ;
  pas codés ici. Trois phrases ajoutées allongent des bulles : à revoir à l'écran sur iPad.
- **« Approche : undefined »** au récapitulatif de l'assistant de pratique (`js/wizard-pratique-v2.js`, ligne 2807,
  `r.approcheEvaluation` absent) : *inscrire*. Code étranger au lot, fiche à ouvrir à l'assemblage.
- **Écarts 11 et 12** (avis orange persistant, halo sans flèche) : *inscrire*, non touchés.

## 4. Vérifications

- **Vitest complet** : 15 616 verts, 1 rouge attendu (`sentinelle-anticache-fichiers-modifies`, qui attend la
  release). Onze sentinelles « mot pour mot » amendées par des retouches datées, sans perdre de vérification.
- **WebKit de Linux, dans le nuage** (ce n'est pas Safari), 75 essais des parcours, trois files : la base a
  24 rouges, le lot en avait 34. Les 13 propres au lot venaient de textes changés ; essais mis à jour puis
  rejoués verts, sauf « voie des fichiers » de `nous-faisons-recevoir` (rouge connu du Mac, fige à la bulle 3
  sur la base aussi). `je-regarde-cours` à 1180 × 820 passe maintenant l'étape 1 et rougit plus loin, comme sur
  `main`.
- **Familles rouges sur la base ET sur le lot**, non départagées ici : `je-regarde-commentaires`,
  `je-regarde-lire-ta-classe`, `je-regarde-recevoir`, `nous-faisons-donnees`, deux essais de
  `parcours-je-regarde`, et un blocage intermittent à la mise en place de la classe (`classe-de-banc.js`).
- **Pas fait** : Chromium, Safari, iPad. Le verdict revient à l'assemblage, sur le Mac.

## 5. Source ou stock

Le lot ne change que des textes de bulles, une carte d'Aide et le défilement du moteur : aucune donnée écrite
chez l'utilisateur, rien à réparer dans le stock.

## 6. À refaire sur la 1.290 réelle

La base est une réunion provisoire. Si les écrans de la 1.288 à la 1.290 bougent à l'assemblage, rejouer les
parcours 3, 4, 7 et « Ouvrir ton service ».
