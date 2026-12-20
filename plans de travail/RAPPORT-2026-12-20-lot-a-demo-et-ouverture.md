# Rapport – 1.281, lot A : la démo et l'ouverture d'un codex (20 décembre 2026)

> Codé par Claude (Fable), fil « Coder la démo et l'ouverture d'un codex (1.281, lot A) ».
> Consigne : `plans de travail/CONSIGNE-2026-12-20-lots-1.281.md` (branche `plan/consigne-1.281`, `6e50938`).
> Branche : `lot/1.281-a-demo-ouverture-codex`, partie de `main` `a5f8f8c` (1.280.1). PR en brouillon. Ni fusion, ni release, ni mise en ligne.
> Mesuré = joué sous Chromium dans le nuage. WebKit (Safari, iPad) n'a pas été joué : dû au verdict du Mac.

## 1. Ce qui est fait

| Fiche | Avant | Après | Où |
|---|---|---|---|
| #1312 | La démo ouverte, « Ouvrir un codex » écrivait le fichier ; `demo-actif` restait à l'appareil, la bande verte coiffait les données du fichier. | La démo est quittée d'office, après les confirmations et avant la première écriture. Un refus d'avant la laisse intacte. | `_quitterLaDemoAvantDEcrire`, `chargerCodex` (`js/codex.js`) |
| #1313 | Le plan de purge n'était qu'affiché en console et exécuté à la main (`Codex.purgerEspacePrecedent()`). | Après une ouverture complète par « Remplacer », le plan s'exécute d'office. Périmètre de `_planifierPurgeEspace` inchangé. | `chargerCodex`, étape 5 ter |
| #1314 | « Modèle antérieur détecté », majuscules, identifiants bruts, « incidents des 10-11 juin ». | Le texte validé par Grégoire le 20 déc. (« tel quel »). | `_fenetreModeleAnterieur`, `_nomsPourLaGarde` |
| #1308 | « 601-998-DM · gr. 00003 » | Dans la démo : « 601-998-DM · gr. 00003 · Par standards ». Hors de la démo, rien ne change. | `_pratiqueDiteAuLibelleEnDemo` (`js/trimestre-v2-orchestre.js`) |
| BACKLOG | | #1310, #1316, #1317 cochées, chacune avec la ligne qui dit pourquoi. #1312, #1313, #1314, #1308 annotées « fait sur la branche », à cocher à la livraison. | `BACKLOG.md` |

Retiré avec #1313 (stabilité zéro-dette) : `purgerEspacePrecedent`, `_restaurerPlanPurge`, `_afficherPlanPurge`, le plan persistant et son réaffichage au démarrage.

## 2. Textes d'écran neufs

Validé par Grégoire le 20 déc. (9 h 30, « tel quel ») :

- T1. Titre : « Ce fichier ne parle pas des mêmes cours »
- T2. « Fichier : « [nom] », modifié le [18 décembre 2026]. »
- T3. « Pour [Automne 2026], ce fichier porte [601-101-MQ, 601-102-MQ] ; ton espace porte [601-103-MQ]. Aucun cours n'est commun aux deux. »
- T4. « Ce fichier vient peut-être d'un autre appareil ou d'une ancienne sauvegarde. « Remplacer » met son contenu à la place de ton espace : ce que ton espace porte et que le fichier n'a pas sera retiré. »
- T5. Fusion : « « Fusionner » réunira deux espaces qui ne parlent pas des mêmes cours. »
- T6. « « Annuler » ne touche à rien. »

Validé par Grégoire le 20 déc. (9 h 44) :

- T7. « · Par standards » au libellé du groupe, dans la démo.

**Validés un à un par Grégoire le 20 déc. (10 h 23 à 10 h 25), tels quels** (mots ajoutés pour des cas que le texte validé ne couvrait pas) :

- T8. Un cours dont ni le fichier ni l'espace ne disent le sigle ou le titre : « un cours sans nom » ; plusieurs : « 2 cours sans nom ». Le cas réel : un vieux codex dont le cours n'existe plus dans la liste des cours. Sans ces mots, il faudrait montrer l'identifiant.
- T9. Au-delà de trois cours : « A, B, C et 1 autre », « A, B, C et 2 autres ».
- T10. Fichier sans date lisible : « Fichier : « [nom] ». » (la date est omise).
- T11. Trimestre sans nom au registre : le nom est écrit depuis sa clé (« Hiver 2026 » pour `h2026`). Si même cela manque, la phrase commence par « Ce fichier porte… ».
- T12. Plusieurs trimestres sans cours commun : une phrase « Pour …, ce fichier porte … ; ton espace porte …. » par trimestre, une par ligne ; « Aucun cours n'est commun aux deux. » une seule fois, à la fin.
- T13. Ligne de la barre de progression pendant la purge : « Retrait de ce que le fichier ne porte pas… »
- T14. Bouton de la fusion : « Fusionner » (au lieu de « Fusionner quand même »). Voir S-A4.

## 3. Suppositions

- **S-A1** (consigne). Ouverture incomplète : rien n'est purgé. J'ai ajouté le même refus quand la vérification de persistance échoue (une écriture non relue) : on ne retire rien tant que l'écriture du fichier n'est pas confirmée.
- **S-A2** (validée le 20 déc.). Le libellé réel porte « gr. » : « 601-998-DM · gr. 00003 · Par standards ». Le groupe est reconnu par sa pratique (type « cibles »), pas par un identifiant du pack : un groupe « Par standards » que l'utilisateur crée lui-même dans la démo le dirait aussi. Les trois groupes du pack : seul le troisième change (mesuré).
- **S-A3** (consigne). Quitter la démo à l'ouverture ne montre aucun message de plus.
- **S-A4** (validée le 20 déc., 10 h 25). La consigne dit « bouton de confirmation inchangé » ; le texte validé cite « Fusionner » entre guillemets, alors que le bouton disait « Fusionner quand même ». J'ai accordé le bouton au texte : « Fusionner ».
- **S-A5** (validée le 20 déc., 10 h 25). Quand la sortie de la démo est refusée (un import de copies est en cours ; la démo donne déjà son avis « Attends la fin de l'import des copies avant de quitter la démo. »), l'ouverture s'arrête avant toute écriture, avec le message existant « Import annulé : ton espace de travail n'a pas été modifié. » Aucun mot neuf.
- **S-A6** (validée le 20 déc., 10 h 25). La clé `_codex_planPurge336` qu'une ouverture d'avant a pu laisser est retirée à la prochaine ouverture complète d'un codex. C'est une clé interne (un plan pour la console), pas une donnée.

## 4. Source et stock

- #1312 : la source est tarie. Un appareil déjà resté « en démo » sur les données d'un fichier (le cas vécu le 25 nov.) n'est pas réparé par ce lot ; « Quitter la démo » le répare, comme avant.
- #1313 : la source est tarie. Un espace déjà mélangé le reste jusqu'à la prochaine ouverture d'un codex, qui le nettoie alors d'office. C'est la décision Q2 ; aucune autre écriture en masse.
- Non purgé, hors périmètre : les vignettes `thumbnail_<id>` (clés globales) des images retirées restent. Lu, pas mesuré en taille. Inscrire et continuer : à juger avec le chantier de l'espace de l'iPad.

## 5. La fusion pendant la démo

**Mesuré avant de coder** (Chromium ; espace réel peuplé, codex actif, démo ouverte, « Fusionner » avec un codex sans cours commun) :

- La fenêtre de fusion comparait, côté « ICI », des valeurs que la démo ouverte avait posées : la ligne « infoCours » montrait `id : « demo-cours »`, et « trimestres » se comparait avec le trimestre de la démo actif.
- « Tout garder d'ici » : la démo restait ouverte ; `demo_modalitesEvaluation` devenait `{}`.
- « Tout prendre de l'autre codex » : `demo-actif` restait à `true` alors que le trimestre actif redevenait `a2026` et `infoCours` celui de l'autre codex (le symptôme de #1312, par la fusion) ; `seancesCompletes_gc_GC_DEMO` était réécrite avec des dates de 2026.

**Décidé par Grégoire le 20 déc. (10 h 20) : « il faut quitter la démo ». Codé** (`actionFusionner`, `js/codex.js`) :

- L'espace se compare tel que la sortie de la démo le rendra (`_sansLeDemo`, la règle de #1300 déjà employée pour écrire un codex) : la fenêtre ne montre plus rien de la démo.
- La démo est quittée après la confirmation des choix, juste avant la première écriture. « Annuler », à la garde ou à la fenêtre des choix, laisse la démo intacte.
- Sortie refusée (import de copies en cours) : la fusion s'arrête sans rien écrire, avec le message existant « Fusion annulée ».

Deux essais de plus au banc (la fusion faite ; l'annulation), deux contre-épreuves (sans la comparaison hors démo ; sans la sortie), chacune rougit.

**Trouvaille, hors du lot (inscrire et continuer, non inscrite faute de symptôme vécu)** : une sortie ordinaire de la démo retire de la base les clés `demo_cartouches_GRILLE_DEMO_…` (mesuré sur `main`, sans ce lot). Lu : `retirerItemsDemoDesGlobaux` (`js/demo-activation.js`) écrit par `cle()` alors que le trimestre actif est encore celui de la démo. Inféré, non mesuré : l'entrée suivante les repose depuis le pack. Aucune conséquence observée à l'écran.

## 6. #1315 tient-il encore ?

Oui, d'après le code (lu, pas rejoué à l'écran) : `enregistrerRetroObservations` (`js/travaux-outils.js`) range toujours le nom de chaque tampon affiché. Le retrait de la préférence « Observation des actions » et du profil « Gestes cognitifs » (#1316, #1317) ne touche pas ce mécanisme. Incertitude : le jeu de tampons a changé depuis (1.278, 1.279, 1.280) ; ce que voit aujourd'hui un espace dans ce cas n'a pas été remesuré.

## 7. Preuves

Banc neuf : `tests/integration/codex-1281-lot-a-demo-et-ouverture.spec.js`, 9 essais, verts sous Chromium.

| Essai | Juge |
|---|---|
| #1312 par le menu, par la case de Réglages › Données | bande partie, `demo-actif` et `demo-etat-precedent` retirés, trimestre de la démo sorti du registre, groupe du fichier choisi, démo installée intacte |
| #1312 annuler à la garde | la démo reste ouverte, aucune clé ne bouge ; puis « Remplacer » la quitte |
| #1312, suite : fusionner pendant la démo | la fenêtre ne montre rien de la démo ; la fusion faite, démo quittée, ni trimestre ni cours ni séances de la démo dans le réel ; l'annulation laisse tout intact |
| #1314 | le message mot pour mot, aucun identifiant |
| #1313 second fichier par-dessus un premier | évaluation, production, clé du trimestre et image orphelines retirées ; une bibliothèque et un réglage global que le fichier ne porte pas, les préférences, la démo installée et sa copie intactes ; le plan d'avant retiré |
| #1313 ouverture incomplète | rien n'est retiré |
| #1308 | les trois libellés en démo ; hors de la démo avant et après |

Contre-épreuve : les 7 premiers essais rougissent sur le code de `main`. Comme trois d'entre eux y rougissent au titre de la fenêtre (avant d'arriver à ce qu'ils jugent), quatre défauts remis à la main sur le code neuf, chacun rougit son essai : sans l'exécution de la purge ; sans la garde de l'ouverture incomplète ; sans la sortie de la démo ; la sortie de la démo placée avant la garde.

Vitest : 14 776 essais verts (1 099 fichiers). Sentinelles reprises : `sentinelle-purge-espace-336D` (câblage neuf), `sentinelle-modele-anterieur-335A` (+ 6 essais du texte), `sentinelle-t2-codex-sans-le-demo` (la protection de la démo installée se juge maintenant sur les fichiers réellement retirés).

Bancs voisins sous Chromium : `codex-1012-fichier-d-origine` (5 verts, titre de la fenêtre accordé), `demo-par-standards` (libellé accordé), `demo-deja-ouverte-troisieme-groupe`, `je-regarde-cibles`, `par-standards-niveau-retenu` : 15 verts, 2 rouges. Les deux rouges (« une flèche va de la bulle à #v2-btnCreerCours », à 1180 × 900) sont ceux du lot C de la consigne (gouttière de Chrome), rouges aussi sur `main` selon le tri du verdict Chromium ; je ne les ai pas rejoués sur `main`.

Non joué : la suite Playwright entière ; WebKit.

## 8. À regarder sur l'iPad (par toi, sans y ouvrir ton codex dans un aperçu)

- Le libellé « 601-998-DM · gr. 00003 · Par standards » dans l'en-tête, en portrait : 316 px de large sous Chromium à 820 px, sans coupure mesurée. Safari reste à voir, avec la démo seule.
- La fenêtre de #1314 : capture `/mnt/project-files/plan-1.281/captures-lot-a/fenetre-1314-ouverture.png` (Chromium).

## 9. Jetons anti-cache

`js/codex.js` `20261218f`, `js/comptes-erreurs-stock.js` et `js/trimestre-v2-orchestre.js` `20261218a` (`node scripts/verifier-anticache-stage.mjs` : vert).
