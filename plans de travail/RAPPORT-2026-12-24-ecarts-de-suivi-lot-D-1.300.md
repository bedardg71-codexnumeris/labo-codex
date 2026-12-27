# Rapport : les écarts de Suivi et du dépistage (1.300, lot D)

24 décembre 2026 (Fable), fil « Corriger les écarts de Suivi ». Fiches #1083 et #1084 (reste 7.37).
Consigne : `CONSIGNE-2026-12-24-evaluer-et-suivre.md`, lot D. Base : `essai/reunion-provisoire-1.290-1.293-2026-12-24` (1a88c8677), qui n'est pas en ligne.
Branche : `lot/1.300-d-ecarts-de-suivi-2026-12-24`. PR en brouillon ; ni fusion, ni release, ni ligne des Nouvelles.

## Le relevé, entrée par entrée

« Lu » = lu au code de la base. « Joué » = éprouvé par un banc.

| Entrée | État | Ce qui est vrai aujourd'hui | Suite |
|---|---|---|---|
| 6.5 | **à coder, codée** | Lu : presque tous les gestes du Suivi annoncent déjà (« lot F », #982). Un seul geste écrivait en silence une donnée : les cases « Inclure… » du rapport du profil (`sauvegarderPreferencesRapport`). | Annonce ajoutée. |
| 6.37 | **à trancher** | Lu : le Suivi du groupe n'a pas de carte Contexte ; sa barre RàI suit la règle du groupe. La carte Contexte du profil dit « En attente » selon les remises de l'élève. | Question 1. |
| 6.40 | **à trancher** | Lu : la phrase dit « N (x %) en difficulté sur les fondamentaux (1 récente, 2 constantes, 1 en consolidation) ». Cette forme a été validée le 13 oct. (7.14), après l'audit. | Question 2 (T4). |
| 6.53 | **à trancher** | Lu : `horsGroupe` est rendu par `calculerTousLesIndices` et lu par aucun écran ; le profil d'un DA absent du groupe répond « Étudiant·e introuvable ». | Question 3 (T5). |
| 6.65 | faite | 16dea020 (constat de la consigne, non rejoué). | Rien. |
| 6.75 | **périmée** | Lu : le réglage « Seuil de défi spécifique » est retiré depuis la 1.278 (16 déc.) ; « Forces et défis » lit le dernier niveau de chaque critère. L'intention parle d'un réglage qui n'existe plus. | Rayée. |
| 6.100 | faite | `genererSectionCompletion` retirée le 29 oct. | Rien. |
| 6.107 | **à coder, codée** | Lu : quitter la saisie vers un autre écran de l'application ne vidait pas l'écriture en attente ; la minuterie écrivait 1,5 s plus tard. Rien ne se perdait, mais l'écran d'arrivée se dessinait sur l'assiduité d'avant. | Vidage au clic. |
| 6.119 | **à coder, codée** | Lu : « Séance non saisie » s'affichait entre « Rapport » et « Confirmer la séance ». | État déplacé devant « Rapport ». |
| Code mort | **périmé** | `obtenirCouleurMobilisation` est introuvable. | Rayé. |
| 7.37 | **à trancher** | Lu : aucun gabarit d'exemple « critères EUF » n'est livré (ni démo, ni départs). Depuis le 26 oct., un critère neuf naît sans discipline ; la sentinelle #790 interdit une phrase de signalement écrite par le code. | Question 4. |

### 6.5, le relevé complet des écritures directes du Suivi

Cherché : `db.setSync`, `db.set`, `db.modifier`, `localStorage.setItem` dans les modules du Suivi.

| Écriture | Nature | État |
|---|---|---|
| `preferencesRapport` (cases « Inclure… ») | geste, donnée de forme | **annonce ajoutée** |
| `notesRapport` (« Mes notes ») | geste | annonçait déjà |
| `etudiantsSuivis` (ajouter, retirer, vider) | geste | annonçait déjà |
| `datesVerrouillees` (verrou d'une séance) | geste | annonçait déjà |
| `seuilsInterpretation` (Dépistage) | geste | passe par le témoin |
| `grilleDepistage` du trimestre | geste | écrit hors témoin exprès (1.286, permis sur un trimestre clos) ; le panneau annonce |
| semis de `etudiantsSuivis` et de `datesVerrouillees` | machine (reprise d'un ancien stock) | muet, voulu |
| `presences_date`, `presences_groupe`, `presences_tri`, `recherchePresences`, `profilOngletDeveloppementActif` | état d'affichage | muet, **laissé tel quel** (supposition S1) |
| `indicesPatternsRaI`, `interventions` vide à l'ouverture | machine | muet, voulu |

Hors du Suivi, vu en passant, non touché : « Retenir ces équipes » (Labo › Animation, `equipes.js`) écrit sans annonce. Issue : inscrire et continuer ; non inscrit au BACKLOG faute de symptôme vécu, signalé ici.

## Ce qui est codé

1. **6.5** `js/profil-etudiant-rapport.js` : `sauvegarderPreferencesRapport` annonce `preferencesRapport`. Le cliquet du lot F passe de 1 à 2 pour ce fichier.
2. **6.107** `js/saisie-presences.js` : `_viderSiOnQuitteLaSaisie`. Un clic hors de `#suivi-saisie` vide l'attente en phase de capture, donc avant que la navigation dessine l'écran d'arrivée ; `sectionAffichee` vers une autre sous-section sert de filet pour la navigation sans clic. `js/navigation.js` (zone protégée) n'est pas touché.
3. **6.119** `index.html` : le span `#etat-seance-presences` passe devant le bouton « Rapport ». Captures : `barre-presences-1180.png`, `barre-presences-820.png`.

Source ou stock : les trois correctifs tarissent la source et n'ont pas de stock (aucune donnée écrite autrement, aucune clé neuve).

## Essais

- Vitest entier depuis `tests/` : 15 860 verts sur 15 860 (1 153 fichiers). Les deux sentinelles annoncées rouges par la réunion (`anticache-fichiers-modifies`, `825-ouverture-immuable`) sont vertes dans ce clone ; non expliqué, sans doute l'historique court du clone. Les jetons d'`index.html` ne sont pas refaits (`release.mjs` le fera).
- Bancs neufs : `presences-quitter-vide-l-attente-1083.test.js` (5), `sentinelle-1083-ecarts-de-suivi.test.js` (2). Break-tests faits : sans le vidage, les cas 1 et 3 rougissent ; sans la garde « clic dans la saisie », le cas 2 ; sans l'annonce, 6.5 ; le span remis entre les boutons, 6.119.
- Chromium, `presences-lot-d-enregistrement.spec.js` : 13 verts. L'essai « Liste dans la seconde qui suit » lit maintenant la note en base aussitôt après le clic, sans attendre.
- Non joués : le reste de Playwright, WebKit, Safari, iPad.

## Ce qui se croise avec les autres lots

- `js/tableau-bord-apercu.js` : **non touché** par ce lot (6.37 et 6.40 attendent une réponse). Si la question 2 ou 1 mène à du code, il y aura croisement avec les lots A et B de la 1.300.
- `js/profil-etudiant-calculs.js` : non touché (le lot B y retire `_rapprochementParLeDebut`). La question 1 y mènerait.
- `js/evaluation-projection.js` : non touché ; 7.37 est proposée à la 1.301 avec #668.
- `index.html` : une ligne déplacée dans la barre des présences ; les jetons de cache ne sont pas touchés.
- `BACKLOG.md` : deux fiches complétées en fin de ligne (#1083, #1084) ; conflit possible avec tout lot qui écrit aux mêmes lignes.

## Suppositions

- **S1.** L'état d'affichage (date, sous-groupe, tri, recherche de la saisie ; onglet ouvert du profil) ne dit pas « Enregistré » : ce n'est pas une saisie. Seules les cases du rapport ont reçu l'annonce.
- **S2.** Les cases du rapport restent permises sur un trimestre clos, comme avant : l'annonce est ajoutée, pas le refus.
- **S3.** 6.107 : tout clic hors de la saisie vide l'attente, pas seulement un clic sur un onglet. C'est plus large que l'intention, et sans effet quand rien n'attend.

## À valider ou à trancher par Grégoire

1. **6.37, la carte Contexte du profil.** Aujourd'hui, un·e élève qui n'a rien remis lit « En attente. Données insuffisantes pour évaluer le contexte. En attente des premières remises. », même quand un travail est dû et que des copies du groupe sont évaluées ; sur le même profil, la carte RàI dit alors « Non-participation ». Proposé : la carte Contexte suit la règle du groupe (« En attente » seulement tant qu'aucun travail n'est dû ou qu'aucune copie du groupe n'est évaluée) ; ensuite, elle qualifie le contexte avec une complétion de 0 %. Lu, non joué ; la vérification du 3 nov. notait un doute (« le code paraît plus juste que l'intention »). Ou : laisser tel quel et rayer l'entrée.
2. **6.40, texte T4.** Garder « (1 récente, 2 constantes, 1 en consolidation) », validé le 13 oct., et rayer l'entrée (recommandé). Ou : « (1 difficulté récente, 2 difficultés constantes, 1 en consolidation) ».
3. **6.53, texte T5.** Proposé : à l'ouverture du profil d'un DA qui n'est plus dans le groupe, remplacer la fenêtre « Étudiant·e introuvable » par l'avis « N'est plus dans le groupe. » et garder `horsGroupe`. Ou : retirer le champ `horsGroupe`, que rien ne lit, et garder le message actuel.
4. **7.37.** Rayer l'entrée (aucun gabarit d'exemple n'est livré, et l'enseignant·e écrit sa propre phrase de signalement), ou la joindre à #668 dans la 1.301 sous la forme d'une grille d'exemple à ajouter.
5. **S1 à S3** ci-dessus.
6. **6.119** : la nouvelle place de « Séance non saisie », devant « Rapport » (captures).

## Suite du 24 déc., 15 h 05 : « validé » par Grégoire

Sa réponse tient en un mot, pour les six points. Lecture retenue, à corriger si elle est fausse :

| Point | Lecture | Fait |
|---|---|---|
| 1 (6.37) | la proposition est acceptée | **codée** : `determinerAlerteContextuelle` (`js/profil-etudiant-calculs.js`) ne rend « En attente » que si le groupe ne permet pas de juger ; sinon l'élève sans remise est qualifié·e avec C = 0 % (palier le plus bas, « fragile »). |
| 2 (6.40, T4) | la recommandation est acceptée | phrase gardée, entrée rayée. |
| 3 (6.53, T5) | la première option (« Proposé » au rapport) | **codée** : le profil d'un DA absent du groupe répond « N'est plus dans le groupe. » (même fenêtre qu'avant, mots changés) ; `horsGroupe` reste. |
| 4 (7.37) | la première option, rayer | entrée rayée ; rien n'est joint à #668. **Supposition S4** : le message offrait deux voies sans recommandation. |
| 5 (S1 à S3) | acceptées | rien à changer. |
| 6 (6.119) | acceptée | rien à changer. |

Mesures de cette suite :
- 6.37 sur la démo (Chromium, 10 élèves) : aucun·e élève ne change ; personne n'y est sans remise. Niveaux lus : 3 très favorables, 5 favorables, 2 fragiles.
- Banc `audit-onglet-suivi-2026-09-05` : D1 dit maintenant « fragile » pour l'élève présent·e qui n'a rien remis quand quatre travaux sont évalués (avant : « En attente ») ; D2 tient « En attente » tant qu'aucune copie n'est évaluée. Break-tests : la garde retirée, D1 rougit ; « En attente » supprimé, D2 rougit.
- 6.53 : `sentinelle-lot-E-745-eleve-exclu` (o) et `profil-867-confidentiel-enregistrer.spec.js` (Chromium, 3 verts) lisent les nouveaux mots.
- Vitest entier : 15 860 verts.
- Stock : aucun ; les deux correctifs changent ce qu'un écran dit, pas ce qui est écrit.

Croisement neuf : `js/profil-etudiant-calculs.js` est maintenant touché (une condition dans `determinerAlerteContextuelle`, vers la ligne 2470) ; le lot B de la 1.300 y retire `_rapprochementParLeDebut` (vers la ligne 852). Lieux éloignés, jonction attendue sans conflit. `js/profil-etudiant-sections-affichage.js` : une ligne.

Limite connue de 6.53 : un DA qui n'a jamais été dans le groupe lit aussi « N'est plus dans le groupe. » ; rien ne distingue les deux cas.
