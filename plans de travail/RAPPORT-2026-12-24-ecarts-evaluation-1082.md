# Rapport : les écarts d'Évaluation (#1082), lot C de la 1.300

24 décembre 2026 (Fable), fil « Corriger les écarts d'Évaluation ». Consigne : `CONSIGNE-2026-12-24-evaluer-et-suivre.md`, lot C.

- Branche : `correctif/1082-ecarts-evaluation`.
- Base : `essai/reunion-provisoire-1.290-1.293-2026-12-24` (`1a88c8677`), qui contient le lot C de la 1.294 (PR 231). Si la vérification Safari de la 1.290 change encore le code, ces changements seront à joindre.
- PR en brouillon ; ni fusion, ni release, ni ligne des Nouvelles.

## 1. Le relevé, entrée par entrée

Seize entrées restaient à la fiche. Chacune a été relue dans le code de la base, pas dans la fiche d'octobre.

| Entrée | État mesuré | Suite |
|---|---|---|
| 5.18 | Vraie : l'infobulle du filtre Statut au masculin | **Codée** |
| 5.20 | Vraie : huit options du filtre au masculin | **Codée** |
| 5.23 | **Vraie** (la consigne la croyait faite) : un fichier rangé sous le portfolio écrit « Fichier sous … » sur chaque ligne sans fichier de l'élève. La ligne des Nouvelles annonce l'autre cas, réglé par #605 ; la sentinelle #605 fige celui-ci à onze mentions | À trancher (Q5) |
| 5.26 | Vraie : « Annoter » est un article du menu « Actions » de la deuxième barre (deux clics) | À trancher (Q1) |
| 5.45 | En partie périmée : la banque d'évaluations et sa suppression sont retirées (#489, 15 oct.). Seule la Liste supprime une évaluation | À trancher (Q2) |
| 5.49 | Vraie : la question de la corbeille a deux formes, aucune ne dit que d'autres fichiers du couple restent | À trancher (Q3) |
| 5.64 | **Périmée** : depuis le 10 nov. 2026, la liste fait foi (`regrouperParDocument` ne retrie plus ; banc `import-productions-d-un-tenant-2026-11-10`) | Rayée |
| 5.69 | Vraie : la garde lisait l'élève du fichier existant | **Codée**, banc |
| 5.70 | Vraie : `if (!nouvelleEval) continue;` sans un mot | **Codée**, banc |
| 5.77 | Vraie, et plus large que la fiche (voir S1) | **Codée**, banc |
| 5.85 | Vraie pour « réglage de sécurité » ; sans objet pour les navigateurs (voir S4) | **Codée** en partie |
| 5.88 | Vraie, mais voulue le 15 sept. (une sentinelle la fige) | **Codée** (voir S5) |
| 5.117 | Vraie : un seul appel de `demarrerChrono`, à la première annotation | À trancher (Q4) |
| 5.146 | Vraie, et pire que décrite (voir plus bas) | **Codée**, banc Chromium |
| 5.156 | Vraie à la lettre, mais c'est une convention du récit | **Non codée**, à trancher (Q6) |
| 5.208 | **Périmée** : « Deux modes d'archivage » est introuvable dans le code | Rayée |

## 2. Ce qui est codé

**5.18, 5.20. Le filtre Statut au féminin** (`index.html`, `js/accompagnement-contenu-hover.js`). « Toutes », « Non reçue », « Reçue », « Importée », « Annotée », « Évaluée », « Non évaluée », « Non associée » ; l'infobulle suit. Les valeurs des options ne bougent pas : un filtre retenu reste retenu.

**5.69. Le jeton de reprise, jamais pour un fichier sans élève** (`js/travaux-ui.js`, `_doublonPeutEtreUneReprise`). Dans la fenêtre « Doublon détecté », le bouton « Appliquer comme jeton de reprise » n'est offert que si le nouveau fichier porte le même élève que l'existant et une production. Avant : un fichier sans DA, reconnu par « même nom, même taille », se voyait offrir le jeton de l'élève de la copie existante ; il entrait comme reprise sans élève, et le jeton partait.

**5.70. Le balayage d'après import dit un jeton refusé** (`js/travaux-ui.js`, `appliquerJetonsReprisePostImport`, `phraseJetonsRefuses`). Un avis rouge « Jeton non appliqué » nomme les élèves dont la reprise est entrée sans jeton ; un seul avis pour tout le lot. Le bilan porte un champ de plus, `refuses`.

**5.77. Le mode « Jeton de reprise » du lot respecte les choix faits fichier par fichier** (`js/travaux-ui.js`). Le sélecteur commun, réglé sur « Jeton de reprise », ne remet plus à vide la production d'un fichier réglé dans « Production de ce fichier ». L'écran le promettait déjà, sous ce sélecteur.

**5.85. « Par sécurité, l'accès au dossier sera redemandé à chaque démarrage. »** (`js/travaux-ui.js`, `messageRappelDossierFSAPI`).

**5.88. Un PDF suit les signes des photos** (`js/travaux-ui.js`, `contenuApercuAbsent`). Dans la file de « Préparer » : points pendant le calcul de la miniature, cercle barré quand il n'y a rien à lire (fichier à re-déposer). Une copie en stock marquée manquante ou aux archives : cercle barré.

**5.146. Le jeton de délai sans évaluation parle comme la reprise** (`js/evaluation-sauvegarde.js`). Mesuré avant le correctif, sous Chromium : la case « Délai », cochée sur une copie sans évaluation, se décochait toute seule au redessin suivant ; aucun jeton n'était appliqué, ni au premier niveau, ni au verrouillage, et rien ne le disait. Le commentaire du code (« le jeton sera appliqué lors de la sauvegarde ») était faux. La case se décoche maintenant aussitôt et dit la phrase de la reprise.

Source ou stock : tous ces correctifs tarissent une source ; aucun n'écrit dans des données déjà enregistrées. Un reste assumé pour 5.70 : une reprise entrée sans jeton reste marquée « reprise, sans évaluation » ; le balayage de l'import suivant la retrouve et redit l'avis tant qu'elle n'est pas réglée.

## 3. Mesures

- Bancs neufs : `tests/unit/ecarts-evaluation-1082.test.js` (15 essais ; 11 rouges sans le correctif de `travaux-ui.js`, vus) ; `tests/integration/ecarts-evaluation-1082.spec.js` (2 essais, Chromium, joués trois fois de suite, verts).
- Sentinelles mises à jour : `sentinelle-apercu-absent-pipeline` (le PDF, 5.88) ; `sentinelle-608-jeton-maximum-par-production` (la forme du bilan, champ `refuses`).
- Vitest entier, depuis `tests/` : 15 871 essais, 15 870 verts au premier passage ; le rouge était la forme du bilan (#608), corrigée et rejouée seule, verte.
- Chromium, 18 bancs voisins (import, jetons, reprises, Liste, deux barres, « Recevoir ») : 89 essais, 88 verts, 1 rouge. Le rouge, `je-regarde-recevoir-2026-11-17` B à 1180 × 820, rougit aussi sur la base sans le lot (rejoué seul : rouge avec le lot à l'étape de la cartouche d'une production, rouge sans le lot à une étape antérieure du parcours). Il n'a pas été vu vert dans ce nuage ; aucune de ses deux étapes rouges ne passe par le code du lot.
- Non joués : le reste de Playwright, WebKit, Safari, iPad.

## 4. Ce qui se croise avec les autres lots

- `js/travaux-ui.js` : aussi touché par la 1.292 (PR 239) et la 1.294 C (PR 231), déjà dans la base. Les lots A, B et D de la 1.300 n'y touchent pas selon la consigne.
- `js/evaluation-sauvegarde.js` : hors de la liste « fichiers probables » de la consigne, une seule fonction touchée (`gererChangementCheckboxJetonDelai`).
- `BACKLOG.md` : une seule ligne changée (#1082) ; les autres lots changent d'autres fiches.
- `index.html` : huit lignes d'options, sans jeton anticache touché. Les jetons de `travaux-ui.js`, `evaluation-sauvegarde.js` et `accompagnement-contenu-hover.js` sont à refaire à l'assemblage (`scripts/release.mjs`).
- 5.156 touche `js/pratiques/pratique-sommative.js`, fichier du lot A : une raison de plus de ne pas la coder ici.

## 5. Trouvailles, avec leur issue

- `confirmerSuppressionEvaluationSidebar` (`js/evaluation.js`) n'a aucun appelant dans l'écran. Issue : dite ici (Q2), pas retirée dans ce lot.
- Le tampon « Délai » posé sur une copie sans évaluation coche la case par le même chemin : il affichera donc l'avis de 5.146, et le tampon reste sur la page. Même comportement que le tampon « Reprise » aujourd'hui. Issue : dite ici, non inscrite.
- Dans la fenêtre de doublon, « Appliquer comme jeton de reprise » sur un élève sans évaluation active importe la reprise sans rien dire ; le balayage de l'import suivant la traite (#1223). Issue : dite ici, non inscrite.

## 6. À valider ou à trancher par Grégoire

### Suppositions prises en codant

- **S1 (5.77)**. La fiche ne nommait que la production réglée à la main. J'ai protégé aussi le jeton choisi sur un fichier précis : le sélecteur commun ne le défait plus et ne change plus la production qu'il vise. Le sélecteur commun n'affiche plus « Jeton de reprise » quand un seul fichier, réglé à la main, est une reprise.
- **S2 (5.69)**. Un doublon reconnu par « même nom, même taille » n'offre jamais le jeton, même si le nouveau fichier a un élève : c'est le même document re-déposé.
- **S3 (5.70)**. L'avis est rouge et porte le titre de la fenêtre de doublon. Sa parenthèse nomme les deux causes probables sans savoir laquelle a joué.
- **S4 (5.85)**. Les navigateurs ne sont pas nommés sous le bouton : ce bloc ne s'affiche que dans un navigateur qui offre le stockage sur disque. L'infobulle nomme déjà ceux qui ne l'offrent pas.
- **S5 (5.88)**. Un PDF en stock, lisible mais sans miniature, garde son dessin de document : là, rien ne se calcule, et des points resteraient pour toujours.

### Textes

- **T3** (déjà arrêté le 13 oct.) : « Toutes », « Non reçue », « Reçue », « Importée », « Annotée », « Évaluée », « Non verrouillée », « Non évaluée », « Non associée ». Infobulle : « Filtre par statut de progression : non reçue, reçue, importée, annotée, évaluée, non verrouillée (ne compte pas encore dans la note) — ou par type de jeton. »
- **T6** (5.70, neuf). Titre : « Jeton non appliqué ». Message, un élève : « Le fichier de Zoé Lavoie est importé comme reprise, mais aucun jeton n'a été consommé (jetons épuisés ou maximum de reprises atteint pour cette production). À vérifier dans la liste des évaluations. » Plusieurs : « Les fichiers de Zoé Lavoie, Malik Tremblay sont importés comme reprises, mais aucun jeton… »
- **T7** (5.85, changé) : « Par sécurité, l'accès au dossier sera redemandé à chaque démarrage. Pour le mémoriser : Réglages > Préférences > Sécurité. »
- **T8** (5.146, mots déjà acceptés le 27 sept. pour la reprise) : « Choisis d'abord un niveau : l'évaluation n'existe pas encore. »

### Questions

- **Q1 (5.26)**. « Annoter » et « Évaluer » sont dans le menu « Actions » de la deuxième barre depuis la 1.276 : deux clics. L'intention d'octobre disait « à un clic ». Proposition : rayer l'entrée, la deuxième barre a remplacé cette intention. Sinon : deux boutons côte à côte dans la barre.
- **Q2 (5.45)**. La banque d'évaluations n'existe plus ; seule la Liste supprime une évaluation. Proposition : rayer l'entrée. La fonction orpheline du panneau se retire dans un lot de ménage.
- **Q3 (5.49)**. Corbeille, « Supprimer définitivement » : quand d'autres fichiers du même couple restent (une reprise active), la question ne le dit pas, alors que toutes les évaluations du couple partent. Proposition, une phrase de plus dans ce cas : « Les autres fichiers de cet·te étudiant·e pour cette production restent, sans évaluation. »
- **Q4 (5.117)**. Sans copie, rien ne lance le chronomètre : il vit dans la barre de la visionneuse, absente du formulaire sans copie. Proposition : rayer, sauf si tu évalues sans copie assez souvent pour vouloir un bouton « Démarrer » dans ce formulaire.
- **Q5 (5.23)**. Un fichier rangé sous le portfolio écrit « Fichier sous Portfolio » sur chaque ligne sans fichier de l'élève (onze mentions pour onze productions). Proposition : une seule mention, sur la première ligne de l'élève.
- **Q6 (5.156)**. Le récit des résultats écrit « évaluation non verrouillée · non comptée ». Le point médian y sépare partout un fait de sa conséquence (« obligatoire · comptée », « pondération 0 · non comptée », « non remise · hors du calcul »). Proposition : laisser, et rayer l'entrée. Sinon : la virgule dans les deux phrases « non verrouillée » et « sans critère évalué », aux deux endroits qui les écrivent, avec le lot A.
- **Q7 (5.20, suite)**. Le filtre est au féminin, mais les pastilles de la colonne Statut de la Liste restent au masculin (« Non reçu », « Reçu », « Importé », « Annoté », « Évalué »). Les accorder aussi ? « Non reçu » sert à beaucoup d'autres endroits (profil, récit) : je n'y ai pas touché.
- **Q8 (5.146, pédagogie)**. Un jeton de délai ne peut pas être accordé avant le premier niveau : c'était déjà le cas, sans le dire. Est-ce voulu, ou veux-tu pouvoir accorder un délai à une production pas encore évaluée ? Ce serait un autre lot.

## 7. Après la validation de Grégoire (24 déc. 2026, 15 h 04 : « validé »)

Lu ainsi : les six propositions (Q1 à Q6), les textes et les suppositions S1 à S5 sont acceptés. Q7 et Q8 ne portaient aucune proposition : rien n'y est touché.

| Entrée | Issue |
|---|---|
| 5.23 (Q5) | **Codée.** La mention « Fichier sous … » ne s'affiche que sur la première ligne affichée de l'élève (`marquerUneMentionFichierSousParEleve`, appelée juste avant le dessin du tableau, donc après le filtre et le tri). Les autres lignes gardent leur statut et leur drapeau : la règle de données de #605 ne bouge pas. |
| 5.49 (Q3) | **Codée.** Quand des évaluations partent et que d'autres fichiers du même couple restent, la question ajoute : « Les autres fichiers de cet·te étudiant·e pour cette production restent, sans évaluation. » |
| 5.26 (Q1), 5.45 (Q2), 5.117 (Q4), 5.156 (Q6) | **Rayées** à la fiche. |

Supposition neuve (S6) : s'il ne reste qu'un seul autre fichier, la phrase passe au singulier, « L'autre fichier de cet·te étudiant·e pour cette production reste, sans évaluation. » Seul le pluriel avait été montré.

Source ou stock : les deux changements ne touchent que l'affichage. Aucune donnée écrite, rien à réparer chez personne.

Mesures : le banc `ecarts-evaluation-1082` passe à 25 essais, verts ; 9 sont rouges sans `js/liste-evaluations.js` modifié (vu). Vitest entier : 15 880 essais, un rouge au premier passage (`sentinelle-contenir-complexite` : `genererLigneHTML` montait de 39 à 40), levé en sortant la condition dans `mentionFichierSousADire`, rejoué seul et vert. Chromium : `ecarts-evaluation-1082`, `1007-propose-codex-*`, `liste-colonnes-rechargement`, `temoin-enregistrement-lot-b`, 31 essais verts. WebKit, Safari et iPad non joués.

Reste hors fiche : Q7 (pastilles de la colonne Statut au féminin), sans réponse ; la fonction orpheline `confirmerSuppressionEvaluationSidebar`, pour un lot de ménage. À l'assemblage : jeton anticache de `js/liste-evaluations.js` en plus des trois autres, et cocher #1082.

## 8. Les pastilles de la colonne Statut (24 déc. 2026, 15 h 28 : « je confirme »)

Grégoire confirme le singulier de la phrase de la corbeille (S6) et l'accord des pastilles au féminin (Q7).

- **Codé** : `obtenirLibelleStatut` (`js/liste-evaluations.js`) dit « Non reçue », « Reçue », « Importée », « Annotée », « Évaluée ». Un seul lecteur, la colonne Statut de la Liste. Les pastilles des copies dans Annoter, le menu « Remise », le profil et le récit ne bougent pas.
- **Trouvaille, inscrite et non faite** : deux bulles du parcours « Recevoir » citent la pastille au masculin (« avec le statut « Importé ». Qui n'a rien remis reste « Non reçu » », et « Antilope Vaillante : « Importé » »). Leurs mots sont figés par les consignes du 17 et du 19 novembre (`sentinelle-modele-recevoir`, `sentinelle-parcours-recevoir`) : les accorder demande de retoucher ces consignes validées. Question posée à Grégoire.
- Source ou stock : affichage seulement, aucune donnée écrite. Le filtre mémorisé garde ses identifiants (`importe`, `evalue`), inchangés.
- Mesures : Vitest entier, 15 883 essais ; trois rouges au premier passage (deux sentinelles des bulles du parcours, levées en remettant les bulles ; le cliquet #858, levé en réécrivant mon essai), rejoués seuls et verts. Essai neuf rouge sans le correctif (vu). Chromium, neuf bancs qui lisent la Liste : 76 essais, 74 verts ; `evaluation-926` attendait « Évalué », mis à jour et vert ; `barre-outils-compacte` (1180 pt, chronomètre) est rouge aussi sans le lot (largeur 1170 au lieu de 1180 dans le nuage). WebKit, Safari, iPad non joués.

## 9. Les deux bulles du parcours « Recevoir » (24 déc. 2026, 15 h 46)

Décision du coordinateur, pas une réponse de Grégoire : accorder les bulles, qui citent les mots de l'écran. Le choix se défait en remettant quatre mots.

- `js/parcours-recevoir.js` : « … avec le statut « Importée ». Qui n'a rien remis reste « Non reçue » … ».
- `js/parcours-recevoir-modele.js` : « Loutre Enjouée, Tapir Doux et Antilope Vaillante : « Importée ». … ».
- Les textes de référence suivent, puisque les sentinelles comparent mot pour mot : `CONSIGNE-LOT-2026-11-17-recevoir-dix-bulles.md` (une ligne), `CONSIGNE-2026-11-19-nous-faisons-recevoir.md` (deux lignes), la table `tests/unit/_helpers/copie-devient-production.js` et le banc `nous-faisons-recevoir-2026-11-19.spec.js`. Rien d'autre n'y change.
- Parti des bulles telles que la base les porte (elle contient la PR 260 de la 1.291).
- Mesures : les dix fichiers Vitest qui lisent ces textes, 247 essais verts ; Chromium, `nous-faisons-recevoir` et `parcours-4-recevoir-et-rendre`, 8 essais verts. `je-regarde-recevoir` non rejoué (rouge sur la base dans le nuage). À l'assemblage : jetons anticache de `parcours-recevoir.js` et `parcours-recevoir-modele.js` en plus.

