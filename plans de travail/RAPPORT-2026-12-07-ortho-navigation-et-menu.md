# Orthopédagogie, lot 3 : la navigation et le menu de la vue (7 déc. 2026)

**Relais.**
- **Branche** : `lot/ortho-3-navigation-et-menu-2026-12-07`, partie de `origin/main` (`f13567d70`, qui contient `1a68a073`). Demande de fusion en brouillon ; l'aperçu Netlify porte son numéro (`deploy-preview-<n>--codexnumeris-051225.netlify.app`).
- **Fait** : « Dossiers » et « Réglages du service » sont dans le bandeau du haut, à l'allure de la navigation principale. Sous « Réglages du service », une seconde rangée : « Processus », « Échelle », « Interventions ». L'écran « Interventions » montre la banque et y corrige un nom, sans rien effacer. Le menu de droite, dans la vue : « Assistance », « Aide », « Signaler », « Soutenir », un filet, « Vue étendue ». L'Aide s'ouvre dans la vue, avec un retour visible. Les bulles du parcours visent les nouvelles places.
- **Consigne puis amendement** : appliqués dans cet ordre, l'amendement l'emportant.
- **Rien dans `main`. Ni bump ni changelog.** Aucune zone protégée touchée (`js/navigation.js`, `js/config.js`, `noms_stables.json`).
- **Je ne me suis arrêté sur aucun des trois points d'arrêt** (§ 5).
- **Fichiers des autres sessions** : aucun de ceux que l'amendement nomme. Fichiers communs touchés : `styles.css`, `js/vue-simple.js`, `js/assistance.js`, `js/rapport-bug.js`, `index.html` (§ 1 E).
- **Reste, hors de ma portée** : WebKit (absent du conteneur), l'iPad, Edge sous Windows ; la relecture des textes (`TEXTES-2026-12-07-ortho-navigation-et-menu.md`, n° 2, 17, 176 à 191).

Légende : **mesuré** = lu dans le code ou obtenu par une commande ; **supposé** = décidé par moi, à corriger si tu le vois autrement.

---

## 1. Ce que j'ai bâti, et où

### A. Le bandeau et la seconde rangée
- `index.html` : `<nav id="ortho-navigation" class="navigation-vue-ortho">` dans la première ligne du bandeau ; `<nav id="ortho-sous-navigation" class="entete-ortho-sous" hidden>` sous `.entete-bas`. Les deux sont vides hors de la vue.
- `js/orthopedagogie/vue-orthopedagogie.js` : `construireNavigationHTML`, `construireSousNavigationHTML`, `_rendreBarres`. Chaque bouton passe par `data-action="VueOrthopedagogie.aller"`. Une classe à part (`navigation-vue-ortho`) plutôt que `navigation-principale` : `main.js` branche tout bouton de `.navigation-principale` sur `afficherSection`, et `navigation.js` y pose et retire `actif`.
- `styles.css` : les règles de `.navigation-principale` et de `.sous-navigation button` reçoivent les nouveaux sélecteurs (même soulignement orangé, mêmes états). `css/orthopedagogie.css` : la rangée du bas, sa bascule sous 779 px comme en vue simple.
- `aria-current` : `page` sur l'onglet et le sous-onglet actifs ; `true` sur « Dossiers » quand un dossier est ouvert (supposé, § 2).
- Le titre de page reste le nom du service. Les onglets de la page (`.ortho-onglets`) et le bouton « Vue étendue » à leur droite sont retirés.

### B. L'écran « Interventions »
- `js/orthopedagogie/dossiers-service.js` : `usagesBanque` (nom, nombre d'interventions, nombre de dossiers), `motifsRefusNomIntervention`, `corrigerNomIntervention`. Schéma : `docs/orthopedagogie/SCHEMA-dossiers-service.md`.
- Mesuré, ce qu'une correction change : la banque n'est pas rangée, c'est une lecture des dossiers. Corriger un nom réécrit le champ `nom` de chaque intervention qui le porte (sans égard à la casse), dans tous les dossiers et tous les épisodes, **fermés compris**. L'identité, le besoin, les dates et les séances rattachées ne bougent pas. Une seule écriture, donc une seule annulation.
- Refusé : donner un nom déjà dans la banque. Ce serait une fusion de deux interventions, qu'aucun geste ne saurait défaire. Changer la casse seule est permis (les variantes de casse paraissaient déjà comme une seule).

### C. Le menu de droite et l'Aide
- `css/orthopedagogie.css` : dans la vue, le menu montre « Assistance », « Aide », « Signaler », « Soutenir », le filet, « Vue étendue », avec leurs icônes et leurs fenêtres d'origine. « Explorer la démo », « Réglages », « Vue simple » n'y sont pas. La ligne « Parcours guidé » du lot précédent est retirée (§ 2).
- **Comment l'Aide reste dans la vue.** La classe `vue-ortho` reste posée ; la section Aide prend la page ; sa sous-navigation est révélée par une règle `:has(#section-aide.active)`. Les deux onglets du haut restent visibles, aucun actif, et chacun ramène à la vue. En haut de l'Aide, une ligne « ‹ Revenir à ta vue d'orthopédagogie » (`HoteOrthopedagogie.revenirALaVue`). `js/vue-simple.js` ne prend plus la main sur l'Aide tant que la vue d'orthopédagogie est posée (un retour anticipé, une ligne). Ainsi la vue étendue ne s'installe jamais sans que la personne l'ait choisie au menu.
- **Assistance.** Le panneau existant s'ouvre. Ses neuf parcours d'enseignant·e mènent tous à des écrans de la vue étendue : dans la vue, il ne garde que « Aide dans les pages » et une seule carte, le parcours « Ouvrir ton service d'orthopédagogie » (`js/assistance.js`). Il ne reste donc pas vide : pas d'arrêt.

### D. Le parcours (amendement)
`js/orthopedagogie/parcours-orthopedagogie.js` : les repères des onglets visent le bandeau ; deux repères neufs pour la seconde rangée ; `allerALEcran` remplace `allerALOnglet`. Détail des bulles au § 3.

### E. Fichiers communs
- `styles.css` : sélecteurs ajoutés, aucune règle existante changée.
- `js/vue-simple.js` : un retour anticipé dans `_surSectionEtendue`.
- `js/assistance.js` : la branche « dans la vue ».
- `js/rapport-bug.js` : les écrans de la vue dans le rapport « Signaler » (processus, échelle, interventions, formulaire « nom d'intervention », aide) ; `ecranAffiche` scindé pour rester sous le plafond de complexité.
- `index.html` : la navigation de la vue, la ligne de retour de l'Aide, le retrait du bouton « Parcours guidé », et les jetons `?v=` des neuf fichiers touchés (`20261206o`, le jour de build qu'exige la sentinelle anticache).

---

## 2. Ce que j'ai supposé

1. L'onglet « Réglages du service » mène à « Processus », le premier écran de sa rangée.
2. Dans un dossier ouvert, « Dossiers » porte `aria-current="true"` et non `page` : la page est le dossier, pas la liste.
3. Le parcours s'ouvre par « Assistance » et non plus par une ligne du menu : le mandat fixe les lignes du menu, et la ligne « Parcours guidé » n'y est pas.
4. `.ortho-entete` garde une hauteur minimale de 44 px. Sans elle, la page remontait de 13 px quand les onglets ont quitté l'en-tête de page, et la bulle 5 couvrait la ligne de l'élève à 1093 × 614.
5. Le refus de fusion des noms (§ 1 B).
6. Le nom « Réglages du service » est provisoire et tenu en un seul point (`NOM_REGLAGES`) ; T17 et les bulles le lisent de là.

---

## 3. Les bulles touchées (amendement)

Rejoué de bout en bout sous Chromium à 1180 et à 820 px (`ortho-parcours-ouvrir-ton-service.spec.js`, vert). WebKit n'est pas disponible ici.

| Bulle | Avant | Après |
|---|---|---|
| Entrée | Menu de droite › « Parcours guidé » | « Assistance » › carte « Ouvrir ton service d'orthopédagogie » › « Commencer ». `MOT PROPOSÉ 2026-12-07` (T191, la ligne de la carte) |
| 3. Un processus | « Tu es à l'onglet « Processus et échelle », dans la section « Processus » : c'est là que tu dis ce que tu suivras chez tes élèves. » | « Tu es à l'onglet « Réglages du service », dans la section « Processus » : c'est là que tu dis ce que tu suivras chez tes élèves. » `MOT PROPOSÉ 2026-12-07`. Cible : l'onglet du bandeau. |
| 4. L'échelle | « Tu es dans la section « Échelle du service » : c'est là que se trouvent les niveaux. » | « Tu es à l'onglet « Réglages du service », dans la section « Échelle » : c'est là que se trouvent les niveaux. » `MOT PROPOSÉ 2026-12-07`. Cible et contour : le sous-onglet « Échelle » s'ajoute. |
| 5. Le dossier | Cible : l'onglet « Dossiers » de la page | Cible : l'onglet « Dossiers » du bandeau. Texte inchangé. |

Aucune autre retouche du parcours.

---

## 4. Source ou stock

La **source** seulement. Aucun champ neuf, aucune version de schéma. La correction d'un nom est un geste de la personne, pas une réécriture à l'ouverture.

---

## 5. Les points d'arrêt

- **Zone protégée nécessaire** : non.
- **La vue étendue ou la vue simple change** : non. Leurs bancs sont verts (`vue-simple.spec`, `menu-demo`, `modal-soutien`). Le seul changement visible hors de la vue : la ligne « Parcours guidé » quitte le menu de la vue simple (elle n'y paraissait que pour ce parcours).
- **Les onglets et les trois boutons de droite ne tiennent pas à 820 px** : ils tiennent, mesuré par le banc (`bandeauTient`), à 820 et à 1180.
- **Assistance vide** : non (§ 1 C).

---

## 6. Ce que j'ai inscrit, sans le faire

- Les fenêtres « i » ; les tampons ; les codes sur une copie ; le nom définitif du second onglet.
- Les liens, dans le texte de l'Aide, qui mènent vers des sections de la vue étendue : ouverts depuis la vue, ils y mènent.
- Les largeurs sous 779 px (iPhone) : non mesurées.

---

## 7. Mesures

- **Vitest** : 13 851 / 13 851 verts. Le banc neuf `tests/unit/ortho-lot-3-navigation-et-menu-2026-12-07.test.js` : 8 tests (usage de la banque, correction à travers les épisodes fermés, refus sans écriture, `aria-current`, un seul point pour le nom, échappement et aucune action d'effacement).
- **Playwright sous Chromium** : 92 passés, 1 sauté, 1 rouge. Banc neuf `tests/integration/ortho-lot-3-navigation-et-menu.spec.js`, à 1180 et à 820 px : création du service, bandeau qui tient, seconde rangée, clavier, ajout puis correction d'un nom, menu de cinq lignes, Assistance à une carte, Aide et son retour, Signaler, Soutenir, Vue étendue.
- **Rouges déjà là avant moi** (vérifié en remisant mes changements) : `en-tete-epure` (bureau, iPad vertical, iPhone variante C) et `parcours-1-et-2` « panneau : titre, phrase… ».

### Break-test
Retirer le refus de fusion, laisser la correction toucher aussi le besoin, forcer `aria-current="page"` partout : trois tests rouges. Rétabli : 8 / 8 verts.

---

## 8. Gestes pour Grégoire

**Trois gestes, sur l'iPad, dans Chrome, sur l'aperçu.** Je les ai joués sous Chromium avant de les écrire. L'aperçu s'ouvre sur un espace vide : commence par menu ☰ › « Vue d'orthopédagogie », crée un service fictif, inscris une intervention dans un dossier (comme au lot 2).

| # | Geste | Ce que tu dois voir |
|---|---|---|
| 1 | Touche « Réglages du service », puis « Échelle », puis « Interventions ». Sur l'intervention, « Corriger le nom », écris un autre nom, « Enregistrer le nom ». | La seconde rangée sous le bandeau, l'onglet actif souligné. « Nom corrigé dans 1 intervention. » Le nouveau nom dans le dossier de l'élève. |
| 2 | Menu ☰ : touche « Assistance », ferme ; puis « Aide », puis « ‹ Revenir à ta vue d'orthopédagogie ». Puis « Signaler » et « Soutenir ». | Cinq lignes et un filet. Assistance : une seule carte de parcours. L'Aide garde tes deux onglets en haut ; le retour te ramène à la vue. Les deux fenêtres habituelles. |
| 3 | Menu ☰ › « Vue étendue ». | La vue étendue, comme avant. Les deux onglets de la vue ont disparu du bandeau. |

**Ce qu'un essai sous Edge sur Windows devrait regarder en premier** : l'Aide ouverte depuis la vue (la règle `:has` qui révèle sa sous-navigation) ; le bandeau à 125 % d'agrandissement, l'échelle d'affichage par défaut de bien des portables Windows (les onglets et les trois boutons tiennent-ils ?) ; la bulle 5 du parcours sur un écran bas, autour de 1093 × 614.
