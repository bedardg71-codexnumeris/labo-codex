# Rapport · L'entrée dans la démo en une bulle, et deux défauts en ligne de l'audit des fenêtres d'aide (30 nov. 2026)

**Relais.** Branche `claude/vigilant-wright-cjtgnz`, partie de `origin/main` à `a74ed9865` (1.262.0). Ni version ni
Nouvelles (l'assemblage de mercredi s'en charge). Aucun fichier de `js/pratiques/`, de la fiche d'une pratique, de
l'assistant ni de la vue simple n'est touché.
**État** : poussé par le hook pre-push (Vitest vert), demande de fusion en brouillon ouverte (numéro et aperçu :
section 10). Le premier push avait été refusé par le hook : trois bancs rouges le 1er décembre seulement (T1). Sur la
réponse de Cowork (30 nov., 21 h 35, voie 1), ils sont corrigés dans un commit à part, **`620a8107d`**, qui ne touche que
leurs deux fichiers et se reprend tel quel sur `main` par `git cherry-pick` (essayé sur `a74ed9865` : propre).
Reste : le verdict WebKit sur le Mac, à l'assemblage.
**Fait** : A1 à A4, A5 pour l'encart « Groupe », B1 à B4, C1 à C5. **Hors lot** (décision de Cowork, 30 nov., 21 h 35) :
les chiffres des encarts Productions, Grilles et Échelles restent tels quels ; Grégoire décidera ce qu'un encart
compte, sur un texte que Cowork lui proposera.
**Amendement du 1er déc.** (Cowork, 13 h 05, sur la règle de Grégoire de 13 h 04, après son essai sur l'iPad) : la bulle
revient à chaque entrée tant qu'aucun de ses deux boutons n'est touché. Fait ; détail en « A6 », plus bas, et le § 8
refait. **Pour revoir la bulle dans l'aperçu, Grégoire doit repartir UNE fois d'un stockage neuf** : l'aperçu d'hier a
écrit la clé chez lui dès le premier affichage (§ 5).
**Second amendement du 1er déc.** (Cowork, 13 h 40, sur la décision de Grégoire de 13 h 39) : les trois jalons de
`js/transitions.js` sont retirés, et le mécanisme avec eux. Fait ; détail en section 11.
**Le défaut de « Quitter la démo »** (Grégoire, Safari, 13 h 42) : **non reproduit sous Chromium** (section 12) ; à voir
sur le Mac. **Troisième amendement du 1er déc.** (Cowork, 13 h 47, décision de Grégoire de 13 h 45) : les 17 encarts de
la démo sont retirés, et leur mécanisme avec eux (section 13). Les encarts aux comptes faux (A5) partent avec les autres.

## 1. Ce qui est fait, partie par partie

### Partie A · L'entrée dans la démo

- **A1.** À la première entrée par « Explorer » (la porte de l'accueil, ou la ligne « Explorer la démo » du menu, qui
  appelle la même fonction), la fenêtre « Données démo » ne s'ouvre plus. À sa place, UNE bulle rendue par le moteur
  des parcours (`js/parcours-moteur.js`), dans la forme de carte que la carte d'« Apporter mon matériel » emploie déjà
  (`sansRang`) : même apparence que les bulles des parcours, sans voile, rien de bloqué derrière, sans « n sur N » ni
  lien de sortie. Elle montre la bande verte : la ligne qui la nomme porte une flèche jusqu'à elle, et le moteur
  l'en tient éloignée. Elle paraît même l'aide dans les pages éteinte. ↻ Elle paraissait une seule fois ; depuis
  l'amendement du 1er déc., elle revient tant qu'aucun de ses deux boutons n'est touché (A6).
  Code : `js/accueil.js:346` (`explorerDonneesDemo`), `:382` (les textes), `:438` (« Commencer la visite »).
  Le moteur savait le faire sans travail de plus : aucune ligne de `js/parcours-moteur.js` n'a changé.
- **A2.** Les textes acceptés le 30 nov. à 16 h 43, posés mot pour mot (le moteur ajoute à l'affichage les insécables
  devant « : » et dans « », comme pour toutes les bulles). **La bande verte est bien au bas de l'écran** : mesuré sous
  Chromium à 1440 × 900 (ordinateur), 820 × 1180 et 1180 × 820 (iPad Air) ; elle est fixée en bas (`index.html`, la
  règle `.bandeau-demo`, `position: fixed; bottom: 0`), sans exception de largeur hors de l'impression. La phrase n'a
  pas eu à changer.
- **A3.** « Commencer la visite » ferme la bulle et lance « Découvrir » à sa première bulle (« Ta classe d'un coup
  d'œil », 1 sur 8). La logique existante tient : `depart.demoDejaOuverte` vaut vrai quand la personne a ouvert la
  démo, et « Quitter le parcours » la laisse alors ouverte (`js/parcours-decouvrir.js:483` et `:502`). Couvert par
  l'essai. « Explorer seul·e » ferme la bulle, rien d'autre. Quand « Découvrir » ouvre la démo (par `activerModeDemo`),
  la bulle ne paraît pas, et elle reste à venir.
- **A4.** La fiche `accueil-donnees-demo` ne s'ouvre plus d'elle-même. Elle perd son premier bloc (la description et
  ses comptes) et « Le parcours en trois temps » ; ses cinq autres blocs restent mot pour mot. Plus rien ne l'ouvrait :
  dans Aide › Commencer › « Prendre en main l'application », le libellé existant « Données démo » devient le lien qui
  l'ouvre (`index.html:10071`, la classe et l'écouteur des liens « Voir aussi », sans code neuf). Il marche l'aide
  éteinte. **Sentinelles mises à jour** : `sentinelle-guidage-demo-2026-10-29` (la forme de la fiche : cinq blocs, les
  deux retirés absents), `sentinelle-copie-demo-bibliotheque-2026-10-31` (elle gardait la phrase « Autonomie », partie
  avec son bloc : elle garde maintenant que la fiche ne promet de sortie à aucune famille), `sentinelle-en-tete-epure-
  2026-11-07` (la ligne de l'Aide, devenue lien). Essais de navigateur mis à jour : `menu-demo-2026-11-16`,
  `accueil-epure-2026-11-07` ; dans `pages-sans-doublons-2026-11-07`, le test du 7 nov. (« Explorer ouvre la fenêtre la
  première fois ») est retiré : `entree-demo-2026-11-30` le remplace.
- **A5, l'encart « Groupe »** : masqué tant que « Découvrir » joue (`js/guidage-demo.js:130`), par le signal que le
  moteur émet déjà au lancement et à la fermeture (`parcoursMoteur`) et par `ParcoursMoteur.joue(définition de
  Découvrir)`. Son texte ne change pas ; il revient à la fin du parcours. ↻ **Retiré le 1er déc.** avec tous les
  encarts (section 13).
- **A5, les chiffres : arrêtés, puis sortis du lot** (Cowork, 30 nov., 21 h 35 : les trois encarts restent tels quels).
  ↻ Le 1er déc., les encarts sont retirés : la question ci-dessous ne se pose plus.
  Compté par moi, dans le pack (`js/pack-demo-10.js`) et à l'écran (menus des pages,
  Chromium, démo ouverte) :

  | Encart | Ce qu'il dit | Pack : premier cours | Pack : les deux cours | À l'écran |
  |---|---|---|---|---|
  | Productions | « La démo en a 11 : un portfolio, les 9 artefacts qu'il rassemble et une évaluation terminale » | 11 | 13 | 13 (les deux du second cours « rangées sous 601-998-DM ») |
  | Grilles | « La démo en a 3 : deux toutes holistiques, une avec un critère algorithmique » | 3 | 3 | 4 (+ « Grille de départ », celle de l'application) |
  | Échelles | « La démo en a 2, sur les niveaux I, D, M et E ; l'une ajoute un niveau 0 » | 2 | 3 | 4 (+ « Échelle de départ (IDME) », celle de l'application) |

  Changer le chiffre seul rend chaque phrase fausse autrement : « 13 : un portfolio, les 9 artefacts… et une
  évaluation terminale » fait 11 ; « 4 : deux holistiques, une algorithmique » fait 3 ; et la troisième échelle du pack
  (« Échelle de départ – Par standards ») va de 0 « Données insuffisantes » à 4 « Avancé », pas sur I, D, M et E. Pour
  les grilles et les échelles, le pack et l'écran ne donnent même pas le même nombre. Les trois encarts sont inchangés.
  **La question, pour le texte que Cowork proposera** : ce que compte l'encart, est-ce le premier cours de la démo (le
  chiffre actuel est juste), toute la démo, ou ce que montre le menu (avec la grille et l'échelle de départ de
  l'application) ?

- **A6, l'amendement du 1er déc. : la bulle revient tant qu'aucun bouton n'est touché.**
  - **La clé garde son nom**, `aideDemoVue`. Son sens se lit encore : « l'entrée dans la démo est réglée ». Jusqu'au
    30 nov., la fenêtre avait été vue ; depuis, un des deux boutons a été touché. Le renommer aurait obligé à lire deux
    clés pour respecter qui porte déjà l'ancienne. Le commentaire de la clé le dit (`js/preferences.js`).
  - **Elle ne s'écrit plus à l'affichage**, mais au toucher de « Commencer la visite » ou d'« Explorer seul·e », par
    une seule fonction, `choisir` (`js/accueil.js`). Qui porte déjà `aideDemoVue: true` ne voit pas la bulle, et rien
    n'est écrit chez lui (essayé : `preferencesUtilisateur` identique, octet pour octet, après l'entrée).
  - **Une croix ?** La bulle n'en a pas, ni lien de sortie. Elle se ferme autrement de quatre façons, et **aucune n'est
    un choix** ni n'écrit rien : Échap (il fermait comme « Explorer seul·e » ; il ferme maintenant sans retenir) ; la
    sortie de la démo pendant qu'elle est à l'écran ; un autre parcours lancé par-dessus ; un rechargement. Un
    changement d'écran dans la démo ne la ferme pas.
  - **Quand « Découvrir » ouvre la démo**, la bulle ne paraît toujours pas, et rien n'est écrit (essayé).
  - Jetons anti-cache : `accueil.js` passe à 20261129b (le 20261129a a été servi par l'aperçu, un iPad peut le garder
    en cache) ; `preferences.js` à 20261129a.

### Partie B · L'aide dans les pages démarre éteinte chez une personne nouvelle

- **B1, la mesure** : refaite sous Chromium, profil vierge, au premier chargement : `preferencesUtilisateur` =
  `{"accompagnementActif":false}`, la classe `aide-contextuelle-active` absente du `body`. **Depuis quand** : depuis
  **`eda8b9060`** (8 août 2026, 11 h 59 UTC, « fix(boot)!: #414 + #417 », 1.55.0), le commit qui a réveillé
  `migrerPreferencesV3`. Mesuré au navigateur sur ce commit (`false`) et sur son parent (`preferencesUtilisateur`
  absent, aide allumée). **Ce n'est pas `b8c0feb7d`** (1.56.4, l'hypothèse de l'audit) : le défaut y est déjà, avant et
  après.
- **B2, la source** : `migrerPrefAccompagnement` (`js/accompagnement.js:151`) ne calcule plus rien quand le profil ne
  porte aucune des quatre anciennes préférences qu'elle migre (`tourGuide`, `tooltips`, `aideContextuelle`,
  `flechesDidactiquesActives`, `:146`) : il n'a rien à migrer, et le défaut `true` (`js/preferences.js:95`) s'applique.
  Un vrai choix (`accompagnementActif` déjà présent, allumé ou éteint) n'est jamais touché ; un ancien profil garde sa
  formule. L'ordre des deux migrations n'a pas changé. **Les autres lecteurs, audités** : `migrerPreferencesV3` n'a
  qu'un appelant (`lancerMigrationAuDemarrage`) ; `migrerPrefAccompagnement` qu'un (`initialiserTout`) ; le drapeau
  `accompagnement-pref-migration-v2` et les quatre anciennes clés ne sont lus que par elle ; `accompagnementActif`
  n'est écrit que par `definirAccompagnementActif` et le repli de `js/modes.js:1601`. Archives et codex emportent
  `preferencesUtilisateur` (`js/reserve.js:117`) : un import rend le choix qu'il porte, ce qui reste juste.
- **B3, le stock : rien n'est rallumé.** Peut-on distinguer un `false` né du défaut d'un `false` choisi ?
  **Pas de façon sûre.** Faits : les deux sont identiques octet pour octet dans `preferencesUtilisateur` ; le geste
  « éteindre » n'écrit rien d'autre que cette clé (`definirAccompagnementActif`) ; le drapeau de migration vaut `'1'`
  dans les deux cas ; aucune date de première ouverture n'est gardée (cherché par les noms usuels, rien trouvé).
  Inférences, un seul signal partiel et à sens unique : les clés `accompagnement-vu__*` ne s'écrivent que lorsqu'une
  flèche didactique s'est montrée, donc l'aide allumée ; un `false` à côté de ces clés est très probablement un choix.
  Leur absence ne dit rien. Un profil ouvert la première fois avant le 8 août 2026 ne peut pas porter un `false` né du
  défaut, mais rien ne garde cette date. Réparer le stock demanderait donc de demander à la personne : c'est à
  Grégoire. Rien n'a été codé.
- **B4, le banc** : `tests/unit/aide-allumee-profil-vierge-2026-11-30.test.js`, six cas, qui rejoue le premier
  chargement dans l'ordre d'`index.html` (le vrai `preferences.js`, puis le vrai `accompagnement.js`, sur un stockage
  partagé). L'essai de navigateur de la partie A juge aussi l'aide allumée au premier chargement.

### Partie C · La fiche « Informations confidentielles »

- **C1, vérifié : l'export du matériel pédagogique n'emporte pas ces informations.** `exporterConfigurationComplete`
  (`js/import-export.js:3983`, « Exporter ma config ») ne lit que les échelles, les grilles, les productions, les
  cartouches et quatre paramètres, et la Défense K valide les clés de l'objet avant le téléchargement. Les exports par
  pièce (grilles, échelles, cartouches, productions en PDF, carte d'alignement) lisent leurs gabarits (inférence : lu
  par leurs noms et les clés qu'ils lisent, pas relus un à un ; aucun ne nomme `confidentielEtudiants`). Seuls quatre
  fichiers de `js/` nomment `confidentielEtudiants` : le propriétaire (`profil-etudiant-confidentiel.js`), le registre
  des clés par trimestre (`trimestres.js`), la correction d'un DA (`correction-da.js`) et la liste des archives
  (`reserve.js:95`). Le codex prend toutes les clés (`js/codex.js:481`), le codex data copie les archives hors de leurs
  bibliothèques (`js/codex-data.js`, `_retirerBibliothequesDuGroupe`) avec `anonymise: false` (`:337`). Le texte
  accepté dit donc vrai.
- **C2** : posé mot pour mot (`js/accompagnement-contenu-popup.js`, fiche `modal-confidentiel`).
- **C3** : la phrase telle qu'elle était, entière : « Ces informations sont stockées localement et ne sont jamais
  partagées. » Posée : « Ces informations sont stockées localement et restent dans ton navigateur et dans les fichiers
  que tu exportes. » (`index.html:12313`). Voir « Textes à relire ».
- **C4** : plus bas, section 4.
- **C5** : `tests/unit/promesse-anonymisation-2026-11-30.test.js`. Elle lit les chaînes et gabarits de tous les
  fichiers de `js/` (pas leurs commentaires) et `index.html` hors commentaires, et échoue si l'un d'eux reparle d'un
  « codex data anonymisé » tant que `codex-data.js` écrit `anonymise: false`. Le jour où l'anonymisation est codée,
  son premier cas le dit. Elle fige aussi le texte de C2.

## 2. Les textes posés

- **La bulle** (A2), mot pour mot : titre « Tu es dans la démo » ; les quatre phrases ; « Commencer la visite » et
  « Explorer seul·e ».
- **La fiche confidentielle** (C2), mot pour mot.
- **La fiche « Données démo »** : deux blocs retirés, aucun mot neuf. Le lien de l'Aide garde le libellé « Données
  démo ».

### Textes à relire (Grégoire)

1. **Le sous-titre de la fenêtre confidentielle** (C3, proposé par Cowork, posé, pas encore relu) : « Ces
   informations sont stockées localement et restent dans ton navigateur et dans les fichiers que tu exportes. »
   Trois remarques, sans réécriture : « stockées localement » et « restent dans ton navigateur » disent la même chose ;
   « les fichiers que tu exportes » comprend l'export du matériel, qui ne les contient pas (C1) ; la phrase enchaîne
   deux « et ».
2. **Les trois encarts de A5** : hors lot ; la question du tableau ci-dessus, pour le texte que Cowork proposera.
3. **Les textes de C4** (section 4) : à proposer, aucun n'est récrit.

## 3. Ce que j'ai supposé

1. Les deux boutons de la bulle ont le même poids (aucun en avant), comme la fin des parcours (règle du 20 nov.).
2. « S'ancrer à la bande » : la bulle désigne la bande par une flèche et se pose loin d'elle, selon la règle du moteur
   (Grégoire, 11 nov. : « la flèche fait le lien »), plutôt que collée à elle. La flèche vise le contenu de la bande
   (« Mode démonstration » et « Quitter la démo »), pas toute sa largeur.
3. Échap ferme la bulle sans rien retenir (↻ 1er déc. : il valait « Explorer seul·e »). Si la personne quitte la démo
   pendant que la bulle est là, la bulle se ferme, sans rien retenir non plus.
4. Si un parcours est déjà à l'écran quand on entre par le menu, la bulle ne paraît pas (la lancer fermerait ce
   parcours sans sa sortie) : elle paraîtra à une entrée suivante.
5. La page ne défile pas à l'ouverture de la bulle (sans cela, le moteur faisait défiler la page pour « amener » la
   bande, qui est fixe, et l'en-tête sortait de l'écran : mesuré, puis empêché par l'option `centre` du moteur).
6. Le lien de l'Aide prend la forme d'un lien « Voir aussi » (une pastille) plutôt que du gras d'avant.
7. B : un profil qui ne porte aucune ancienne préférence n'a rien à migrer. Conséquence marginale : un profil d'avant
   le 20 avril 2026 sans `tourGuide` enregistré, jamais rouvert depuis, démarrerait l'aide allumée (l'ancienne formule
   l'éteignait). Ce cas exige un navigateur resté fermé sept mois.
8. Les jetons anti-cache portent le jour du build de `version.json` (1129-2050), comme l'exige
   `sentinelle-anticache-fichiers-modifies` : `accompagnement-contenu-popup.js` 20261129c, `accompagnement.js`,
   `accueil.js` et `guidage-demo.js` 20261129a (le prochain jeton jamais servi, calculé par
   `scripts/verifier-anticache-stage.mjs`). J'avais d'abord posé 20261201a, la date du jour : ce cliquet l'a refusé.
   Avec l'amendement : `accueil.js` 20261129b, `preferences.js` 20261129a.

## 4. C4 · Les autres promesses du même ordre (à proposer, non récrites)

Cherché : « codex data anonymisé », « jamais partagé(es) », « jamais envoyé(es) », « anonymisé » à propos d'un export
ou d'un fichier, dans `index.html` et les chaînes de `js/`. Aucune autre mention d'un « codex data anonymisé » ni de
« jamais partagées » (la sentinelle C5 passe).

| Où | Ce qui est affiché | Ce que fait le code |
|---|---|---|
| `index.html:9692` à `:9699`, Réglages › Données, carte « Export anonymisé pour la recherche » | « Génère un export anonymisé… », « Indices A-C-P anonymisés », « **Aucune donnée nominative n'est incluse.** » | `exporterFormatRecherche` (`js/trimestres.js:1961`) produit deux fichiers. Le premier remplace chaque DA par un code tiré d'une clé secrète (pseudonymisation, réversible avec le second), sans nom ni DA ; il porte par code le programme et les services adaptés (`:2233`). Le second (« …_PRIVE_… ») garde la clé et le DA de chaque code : il est nominatif. La phrase est vraie du premier fichier seul. |
| `js/accompagnement-contenu-hover.js:196` (`donnees-export-recherche`) | « Export anonymisé des indices A-C-P… Aucune donnée nominative incluse. » | Même export, même écart. |
| `js/accompagnement-contenu-hover.js:132`, `:184`, `:720` | « l'export de recherche anonymisé », « l'export anonymisé » | Le nom du même export. |
| `js/trimestres.js:2700` (fenêtre d'attente) | « Génération de l'export anonymisé. » | Idem. |
| `index.html:11428`, Aide (« Rien ne quitte ton appareil… ») | Dit les deux fichiers et que le second est nominatif. | **Juste** : à garder comme modèle. |

Hors écran : `exporterExperienceAnonymisee` (`js/journal.js:321`) n'a aucun appelant dans `index.html` ni `js/` ;
son avis (« évaluations anonymisées ») ne paraît pas.

## 5. Source ou stock

- **A** : la source (le comportement de l'entrée). Le stock : qui a déjà vu la fenêtre porte `aideDemoVue: true` et ne
  verra pas la bulle. C'est assumé (l'information lui a été donnée), et confirmé par l'amendement (rien n'est écrit
  chez lui). **Conséquences pour l'essai** : sur son profil habituel, Grégoire ne verra pas la bulle. Dans l'aperçu
  n° 74, la version d'hier a écrit `aideDemoVue: true` dès le premier affichage : la nouvelle règle respecte ce `true`.
  Pour revoir la bulle dans l'aperçu, il faut donc repartir **une fois** d'un stockage neuf (§ 8) ; ensuite, plus
  besoin, tant qu'aucun bouton n'est touché. Ce stock-là ne vit que dans l'aperçu.
- **B** : la source est tarie ; le stock (les `false` déjà écrits) n'est pas touché (B3).
- **C** : des textes, pas de stock dans l'application. Le stock réel est hors d'elle : les codex data et archives déjà
  partagés sur la foi de l'ancienne phrase, s'il y en a. Rien à faire dans le code.

## 6. Bancs et break-tests

Chaque break-test : copie, mutation, lancement ciblé, restauration vérifiée (empreinte identique).

| Banc | Ce qu'il juge | Break-test | Résultat |
|---|---|---|---|
| `tests/unit/aide-allumee-profil-vierge-2026-11-30.test.js` (6) | premier chargement : aide allumée ; vrais choix gardés ; anciens profils ; drapeau | la condition `&& porteUneAnciennePrefAide(stored)` retirée | ROUGE (cas 1), rétablie : vert |
| `tests/unit/promesse-anonymisation-2026-11-30.test.js` (4) | aucun « codex data anonymisé » affiché ; le texte de C2 | l'ancienne phrase remise dans la fiche | ROUGE, retirée : vert |
| `tests/unit/entree-demo-2026-11-30.test.js` (4) | les sept textes de la bulle, mot pour mot ; plus d'ouverture de la fiche ; le lien de l'Aide ; ↻ 1er déc. : `aideDemoVue` écrite par `choisir` seule, appelée par les deux boutons seuls | « au bas » changé en « en bas » ; l'appel à la fiche remis | ROUGE les deux fois, rétabli : vert |
| `tests/integration/entree-demo-2026-11-30.spec.js` (9, Chromium) | voir son en-tête ; trois écrans pour l'entrée, deux (l'iPad) pour la visite. ↻ 1er déc. : entrée, sortie sans toucher, seconde entrée (la bulle revient), « Explorer seul·e », sortie, troisième entrée (rien) ; la même chose avec « Commencer la visite » ; Échap et un rechargement ne retiennent rien ; qui porte déjà la clé ne voit rien et rien n'est écrit | 30 nov. : A1 la fiche au lieu de la bulle ; A2 sans `centre` ; A3 sans la flèche ; A4 l'encart jamais masqué ; A5 la démo refermée avant la visite. 1er déc. : M1 la clé écrite à l'affichage (l'ancienne règle) ; M2 « Explorer seul·e » sans `choisir` ; M3 « Commencer la visite » sans `choisir` ; M4 Échap compté comme un choix | ROUGE les neuf fois (A1 : bulle absente ; A2 : la page a défilé ; A3 : aucune flèche ; A4 : l'encart visible ; A5 : la démo fermée après « Quitter le parcours » ; M1 : « la bulle s'est retenue à son affichage », « seconde entrée sans choix : la bulle ne revient pas », 5 rouges ; M2 : le choix non retenu, 3 rouges ; M3 : « « Commencer la visite » est un choix : il se retient », 2 rouges ; M4 : « Échap s'est retenu comme un choix ») |

L'essai attend la fin réelle de chaque entrée (la promesse de `explorerDonneesDemo`, que le bouton appelle) : la bulle
paraît environ 300 ms après le passage en démo, et une première version de l'essai, qui regardait trop tôt, rougissait
une fois sur deux sans défaut du code (mesuré, corrigé, puis 9/9 deux fois de suite).

Suites : **Vitest** 13 390 tests, tous verts (1er déc., après l'amendement ; le hook les rejuge au push).
**Playwright, Chromium**, les essais touchés : `entree-demo` 9/9 ; `menu-demo` 4/4 (mis à jour : la clé se lit après
« Explorer seul·e ») ; `pages-sans-doublons` 3/3 ; `guidage-demo-29-oct` vert ; `accueil-epure` vert au 1er déc. (le
30 nov., « Joindre la communauté » y était rouge, « 1024 : cible tactile », rouge aussi sur la base : instable sous
Chromium) ; `parcours-1-et-2` vert sauf la largeur du panneau « Assistance » (430 attendu, mesures variables), rouge
aussi sur la base. Ces deux rouges Chromium ne disent rien de WebKit. Audit statique des fichiers modifiés :
aucun `innerHTML` neuf, aucun handler inline, aucun `console.log`, aucune zone protégée. Le skill
`verification-adverse` ne s'est pas chargé seul.

## 7. Ce qui n'a pas été joué

- **WebKit et Safari** : rien ici (pas de WebKit dans ce conteneur). Le verdict se prend sur le Mac à l'assemblage.
- **L'iPad réel** : le toucher, la rotation en cours de bulle, le pincement, la flèche et la bulle sous Safari. Les
  dimensions de l'iPad Air ont été jouées sous Chromium seulement.
- **Le téléphone** (moins de 500 px) : non joué. Le moteur y range la bulle en bas ; l'option `centre` n'y empêche pas
  le défilement vers la bande (inférence, lu dans le moteur).
- **Le mode sombre** de la bulle : non regardé (la bulle est celle des parcours, déjà vue dans les deux modes).

## 8. L'essai de Grégoire sur l'iPad, dans l'aperçu

↻ Refait le 1er déc. après l'amendement. Joué par moi, d'un seul passage, sous Chromium à 820 × 1180 avec le toucher
(`tap`), sur un profil vierge, sans erreur de page.

**Avant de commencer, une fois seulement** : ouvre l'aperçu dans un **onglet de navigation privée** de Safari. L'aperçu
d'hier a retenu la bulle chez toi dès son premier affichage, et la nouvelle règle respecte ce qui est déjà retenu.
(Je n'ai pas vérifié sur l'iPad qu'un onglet privé part d'un stockage neuf. Autre voie : Réglages › Safari › Avancé ›
Données des sites web, chercher « netlify », supprimer cette ligne. Cela ne touche ni l'application en ligne ni tes
vraies données, qui vivent sous une autre adresse.)

1. Dans l'onglet privé, ouvre l'aperçu. Tu arrives sur l'accueil, « À propos » ouvert.
2. Touche « Explorer », sous « Tu es conseiller·ère pédagogique ? ». La démo s'ouvre dans Suivi › Groupe. **La bulle
   « Tu es dans la démo » paraît en haut à droite**, une flèche descend jusqu'à la bande verte, au bas de l'écran ;
   aucune fenêtre ne s'ouvre, rien n'assombrit l'écran. À côté du titre « Observation globale des indices
   d'engagement », un « i » orange : l'aide dans les pages est allumée (partie B).
3. Sans toucher la bulle, touche « Quitter la démo », dans la bande verte. Tu reviens sur l'accueil.
4. Touche « Explorer » de nouveau : **la bulle revient**. Tant que tu ne touches aucun de ses deux boutons, elle
   reviendra à chaque entrée : c'est ainsi que tu la revois, sans onglet privé.
5. Touche « Commencer la visite ». La bulle se ferme ; « Découvrir » s'ouvre à « Ta classe d'un coup d'œil »
   (1 sur 8).
6. Touche « Quitter le parcours ». La bulle part, la bande verte reste : tu es encore dans la démo. Un avis dit
   « Tu pourras reprendre ce parcours depuis « Assistance », dans le menu. » (↻ 1er déc. : plus d'encart bleu en tête
   de Suivi › Groupe, ni avant ni après la visite.)
7. Touche « Quitter la démo ».
8. Touche « Explorer » : **rien ne paraît**, tu as fait ton choix à l'étape 5. Quitte la démo.
9. Menu en haut à droite › « Aide » › onglet « Commencer » › ouvre « Prendre en main l'application » › touche la
   pastille « Données démo » : la fiche s'ouvre, sans sa description ni « Le parcours en trois temps ».

Pour essayer « Explorer seul·e » plutôt que la visite : ferme l'onglet privé, ouvre-en un autre, et touche ce bouton à
l'étape 5 : la bulle se ferme, la démo reste, et à l'entrée suivante rien ne paraît.

## 9. Trouvailles en chemin

- **T1 · Trois bancs Vitest rouges le premier de chaque mois** (`sentinelle-lot-A2-verifier-archive`, cas (d) ;
  `sentinelle-e3-renvoyer-trimestre`, cas (a) et (c) ; deux fichiers). Ils attendaient « 1 décembre 2026 »
  (`toLocaleDateString`, ou `\d{1,2}` dans une expression) ; l'application écrit « 1er décembre 2026 » par
  `dateEnLettres` depuis le 23 nov. Rouges aussi sans mes changements ; ils bloquaient tout push le 1er déc.
  **Issue : d'abord inscrite, puis corrigée sur décision de Cowork (voie 1)**, dans le commit à part **`620a8107d`**, qui ne
  touche que ces deux fichiers. L'attendu se calcule comme l'application l'écrit, pour tous les mois, par un oracle
  propre au banc (`toLocaleDateString`, puis « 1 » en tête devenu « 1er »), pas par la fonction de l'application.
  Les trois bancs fixent la date au **1er mars 2027, 10 h** (`vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime:
  true })`, `vi.setSystemTime`) : le cas qui rougissait se joue à chaque lancement, sans attendre l'horloge.
  **La preuve** (date fixée dans le banc) : les anciens attendus remis → **3 rouges**, par exemple
  `- Depuis son archive du 1 mars 2027` contre `+ Depuis son archive du 1er mars 2027`, et
  `expected 'Vérifiée le 1er mars 2027' to match /^Vérifiée le \d{1,2} \S+ \d{4}$/` ; le correctif → **80/80 verts**
  dans les deux fichiers ; le correctif avec la date fixée au 15 juillet 2027 (essai, non committé) → 80/80 verts.
  Fichiers restaurés à l'identique après chaque essai (empreintes vérifiées).
- **T2 · L'entrée dans la démo garde la position de la page.** Touché depuis l'accueil, « Explorer » ouvre Suivi
  › Groupe à la hauteur où était l'accueil (mesuré : 854 px plus bas à 820 × 1180, avec ou sans bulle). La personne
  arrive au milieu de la page. **Issue : inscrire et continuer** (antérieur au lot, ne casse pas la bulle).
  ↻ 1er déc., les encarts retirés : la page bouge en plus d'elle-même à l'entrée (854 → 974 px à 820 × 1180, avec ou
  sans bulle). L'essai de la bulle ne juge donc plus la position, mais les défilements que le moteur demande (aucun).
- **T3 · Le jalon « Tes premières évaluations sont enregistrées »** (`js/transitions.js`, l'audit § 5.4) se tait
  pendant la bulle (le moteur ferme les jalons au lancement), mais reparaît ensuite, y compris dans l'Aide après la
  sortie de la démo (vu sur la capture de l'étape 7). **Issue : d'abord inscrite ; puis, vu par Grégoire sur l'iPad,
  les trois jalons sont retirés sur sa décision du 1er déc. (section 11).**
- **T4 · Deux essais Chromium rouges sur la base** (`accueil-epure`, « Joindre la communauté » ; `parcours-1-et-2`,
  largeur du panneau). **Issue : commenter et oublier** ici : ce sont des écarts de Chromium, le verdict est WebKit.

## 10. La demande de fusion et l'aperçu

- Demande de fusion en brouillon : [bedardg71-codexnumeris/labo-codex#74](https://github.com/bedardg71-codexnumeris/labo-codex/pull/74).
- Aperçu : `https://deploy-preview-74--codexnumeris-051225.netlify.app` (le motif des aperçus du site ; le déploiement
  était en cours à l'ouverture de la demande, je n'ai pas pu l'ouvrir d'ici : le conteneur ne joint pas Netlify).
- Sur GitHub, les tâches Playwright du push sont « skipped », comme prévu hors d'une demande de jugement : le verdict au
  navigateur reste celui du Mac.

## 11. Second amendement · les jalons de `js/transitions.js` retirés (1er déc. 2026)

**Le constat** (Grégoire, sur l'iPad, capture à l'appui) : après avoir quitté la démo, sur l'accueil et sans trimestre,
le bandeau du bas disait « Tes premières évaluations sont enregistrées. Le tableau de bord commence à se remplir.
[…] ». Il n'avait rien enregistré. **La décision** (13 h 39) : retirer les trois jalons et le mécanisme avec eux. Ils
datent d'avril 2026, d'avant les parcours assistés ; les parcours et le panneau « Assistance » disent maintenant où la
personne en est.

### 11.1 L'inventaire, fait par greps avant d'écrire

Motifs cherchés dans `js/`, `index.html`, `styles.css`, `css/`, `tests/`, `docs/`, `.claude/skills/`, `CLAUDE.md`,
`PROTOCOLE.md` et la CI : `transitions.js`, `window.transitions`, `fermerBandeau`, `evaluerTransitions`,
`transition-bandeau`, les six drapeaux, `espaceDeTravailEstPret`, `textes-manquants-bloc4`.

| Ce qui touchait au mécanisme | Où | Ce qui en est fait |
|---|---|---|
| Le module (trois jalons, la variante `messageDemo` d'`espace-pret`, l'affichage, la mémorisation, l'écoute de `sectionAffichee`) | `js/transitions.js`, 274 lignes | **retiré** |
| Sa balise | `index.html`, après `etats-vides.js` | **retirée** ; le commentaire du groupe dit le retrait |
| Ses styles (`.transition-bandeau` et ses six règles, dont celle de l'iPad) | `styles.css` | **retirés** |
| « Pendant un parcours, le jalon ne couvre pas l'étape » | `css/parcours.css` | **retirée** |
| L'appel du moteur des parcours au lancement (`window.transitions.fermerBandeau()`) | `js/parcours-moteur.js` | **retiré** |
| Les six drapeaux de mémorisation, dans les défauts | `js/preferences.js` | **retirés des défauts** ; un commentaire les nomme (le stock reste, 11.3) |
| L'écoute de `sectionAffichee` | émise par `js/navigation.js` (zone protégée), lue par une vingtaine de modules | le module n'en était **pas** le seul lecteur : l'émission reste, rien d'autre à retirer |
| Les bancs | 3 fichiers propres au mécanisme, 23 autres fichiers d'essais qui le citaient, la liste des exclus de la CI | 11.4 |
| `docs/refonte-textes/textes-manquants-bloc4.md` | l'historique des textes d'avril | **une ligne datée ajoutée**, rien d'autre |
| `docs/DATA-OWNERSHIP.md` | la ligne `preferencesUtilisateur` | **les six clés orphelines y sont nommées** (et le sens neuf d'`aideDemoVue`) |
| Mentions historiques | `docs/refonte-textes/palette-accompagnement.md`, `AUDIT-POST-IMPLEMENTATION.md`, `RAPPORT-AUDIT-ACCOMPAGNEMENT.md`, `docs/archive/description-beta-9*.md` ; le commentaire de `js/accueil.js` sur l'avis daté retiré le 31 août | **laissées** : elles racontent un état passé, elles ne commandent rien |
| Skills, `CLAUDE.md`, `PROTOCOLE.md` | aucune mention | rien |

**L'arrêt n'a pas lieu** : aucun module ne dépendait du mécanisme pour autre chose que ces bandeaux. Hors de lui,
`window.transitions` n'avait qu'un appelant, le moteur des parcours, qui fermait le bandeau ; le reste, ce sont des
bancs.

### 11.2 Les textes à relire

Cherché dans les textes d'aide, de parcours, du panneau « Assistance », des Nouvelles et d'`index.html` : « un message
t'avertira », « te préviendra », « bandeau de jalon », « jalon du parcours », et les quatre textes eux-mêmes. **Aucun
texte n'annonce ces messages à la personne** : rien à relire.

### 11.3 Le stock

Les six clés de mémorisation restent où elles sont, chez qui les a, dans `preferencesUtilisateur` :
`transition_num_crois_vue`, `transition_num_crois_vue_demo`, `transition_crois_obs_vue`,
`transition_crois_obs_vue_demo`, `transition_obs_comp_vue`, `transition_obs_comp_vue_demo`. Rien ne les efface et
rien n'est écrit chez personne : l'application cesse de les lire. `definirPreference` réécrit l'objet entier et les
conserve donc, comme l'ancienne `planifReserveDisposition` (le précédent du 8 oct.). Elles sont nommées dans
`docs/DATA-OWNERSHIP.md`. **Source ou stock** : la source est tarie (plus aucun bandeau) ; le stock reste, orphelin et
sans effet, et c'est assumé.

### 11.4 Les bancs

- **Retirés, parce qu'ils ne jugeaient que le mécanisme** : `tests/integration/transitions-ciblage-section.spec.js` (le
  ciblage des bandeaux par section) ; `tests/integration/bandeau-non-modal-508.spec.js` (les clics traversent le
  bandeau) ; `tests/unit/sentinelle-1310-bandeau-espace-pret.test.js` (la condition des cinq éléments, #1310).
- **La liste des essais exclus sous WebKit Linux** nommait `bandeau-non-modal-508` : elle perd cette entrée
  (`tests/playwright.config.js`), le cliquet qui la verrouille aussi (`tests/unit/sentinelle-ci-paths-ignore.test.js`),
  et l'étape de la CI qui en dit le compte passe à « 5 essais NON JUGÉS ici (4 specs, …) », avec la vérification qui
  la suit (`.github/workflows/tests.yml`).
- **Adaptés, parce qu'ils exigeaient le mécanisme** :
  - `vue-simple.spec.js` appelait `window.transitions.evaluerTransitions()` pour juger que « Ton espace de travail est
    prêt » ne parlait pas d'horaire en vue simple : le bandeau parti, le bloc de six lignes part ;
  - `bareme-3-evaluer.spec.js` posait les trois drapeaux « déjà vus » pour que la croix du bandeau ne couvre pas un
    champ : retiré (les clés ne sont plus des défauts, et `definirPreference` aurait averti d'une clé inconnue) ;
  - `parcours-1-et-2-2026-11-08.spec.js` exigeait que le bandeau soit caché pendant « Découvrir » : retiré ;
  - `pages-sans-emboitement-2026-11-07.spec.js` et `import-productions-d-un-tenant-2026-11-10.spec.js` fermaient le
    bandeau avant leurs captures : retiré.
- **Dix-huit retraits de précaution** qui ôtaient `#transition-bandeau` du DOM avant un geste (`chaine-carte-1172`,
  `planif-*` (treize fichiers), `bibliotheque-*` (trois), `tableau-de-notation-1`) : retirés, avec leur commentaire
  quand il ne parlait que du bandeau. Ce n'était plus que du code mort.
- **La sentinelle neuve** : `tests/unit/jalons-retires-2026-12-01.test.js`. Elle échoue si le module revient, si
  `index.html` le charge, si l'un des quatre textes reparaît dans les chaînes de `js/` ou dans `index.html` hors
  commentaires, si quelque chose appelle `window.transitions` ou pose `#transition-bandeau`, si une feuille de style
  garde une règle `.transition-bandeau`, ou si les six drapeaux redeviennent des défauts. **Break-test** : le module et
  sa balise remis depuis le commit d'avant → 3 rouges (module, textes, appels) ; la règle de style remise → 1 rouge ;
  retirés → 5/5 verts, fichiers restaurés à l'identique (empreintes vérifiées).

### 11.5 Les jetons anti-cache

`styles.css` 20261129c, `css/parcours.css` 20261129a, `js/parcours-moteur.js` 20261129a, `js/preferences.js` 20261129b
(le 20261129a avait été servi par l'aperçu), chacun le prochain jamais servi.

### 11.6 Les suites, et ce qui n'a pas été joué

- **Vitest** : 13 380 tests, tous verts. Un cliquet a demandé un geste : `sentinelle-pauses-apres-ouverture` compte
  les pauses des essais, et deux des bancs retirés en portaient. Son plafond descend de 617 à 616, comme il le
  demande (« pour que le terrain gagné le reste »).
- **Playwright, Chromium** : les 23 essais adaptés, plus `entree-demo-2026-11-30` et `menu-demo-2026-11-16` :
  249 passés, 20 sautés (des captures, conditionnées à une variable), 4 rouges. Les quatre sont **rouges aussi sans ce
  commit**, mesuré sur `e11ff8167` : `bareme-3-evaluer` (deux essais, le focus d'un bouton de valeur), `planif-corbeille-
  fixe-1070` (le glisser vers la corbeille) et `parcours-1-et-2` (la largeur du panneau, déjà vue en T4). Ce sont des
  écarts de Chromium, pas de ce retrait.
- **Non joué** : WebKit et Safari (pas dans ce conteneur ; le verdict se prend sur le Mac à l'assemblage) ; l'iPad
  réel. **Non vérifié** : le run de la CI GitHub avec son étape renommée « 5 essais NON JUGÉS ici (4 specs, …) ». La
  sentinelle `sentinelle-ci-paths-ignore` en contrôle le nom et le compte ; l'étape elle-même ne tourne que sur GitHub.

## 12. Le défaut de « Quitter la démo » (Grégoire, Safari, 1er déc., 13 h 42) : non reproduit sous Chromium

La suite exacte de Grégoire (« Explorer » ; « Quitter la démo » sans toucher la bulle ; « Explorer » ; « Commencer la
visite » ; « Quitter le parcours » ; « Quitter la démo »), rejouée au doigt (`touchscreen.tap` aux coordonnées du
centre, sans l'attente d'actionnabilité de Playwright, qui masquerait un calque), en 820 × 1180 et 1180 × 820, sur la
version d'aujourd'hui et sur celle que l'aperçu servait à 13 h 42 (`e11ff8167`, jalons encore présents).

- Après « Quitter le parcours », de 250 ms à 5 s : la démo est ouverte, aucun parcours n'est actif, et
  `elementFromPoint` au centre du bouton rend **le bouton lui-même** : ni calque du moteur, ni bandeau, ni avis par-dessus.
- « Quitter la démo », touché aussitôt ou après 5 s : la démo se ferme, chaque fois, aux deux tailles, sur les deux
  versions. Aucune erreur de page.

**Non reproduit** ; dit à Grégoire en une ligne, sans chercher plus loin (consigne de Cowork). Le défaut serait propre à
Safari : à voir sur le Mac. L'essai de la bulle mesure désormais, à ce point exact de la suite, que rien ne couvre le
bouton (`elementFromPoint`).

## 13. Troisième amendement · les 17 encarts de la démo retirés (1er déc. 2026)

**Le constat** (Grégoire, sur l'iPad) : l'encart bleu en tête de Suivi › Groupe lui paraissait désuet, à côté de la
ligne d'introduction de la page et de ses deux « i ». **La décision** (13 h 45) : retirer les 17 encarts et leur
mécanisme. **L'autorisation** (13 h 46) : retirer de `js/navigation.js` les lignes qui appellent `afficherGuidageDemo`,
rien d'autre.

### 13.1 L'inventaire, fait par greps avant d'écrire

Motifs : `guidage-demo`, `afficherGuidageDemo`, `retirerGuidageDemo`, `GUIDAGE_TEXTES`, `guidage-demo-encart`,
`reglerEncartGroupe`, `decouvrirEnCours`, `TEXTES-2026-10-28-guidage-demo`, et « encart », « encadré », « explique
chaque page » dans les textes affichés.

| Ce qui touchait aux encarts | Où | Ce qui en est fait |
|---|---|---|
| Le module (les 17 textes, l'insertion, le retrait, le masquage de l'encart « Groupe » posé le 30 nov.) | `js/guidage-demo.js` | **retiré** |
| Sa balise | `index.html` | **retirée** |
| L'appel à chaque sous-section | `js/navigation.js` (zone protégée, autorisée) | **retiré, ces quatre lignes seules** (diff ci-dessous) |
| Le retrait à la sortie de la démo (`retirerGuidageDemo`) | `js/demo-activation.js` | **retiré** |
| Le moteur des parcours, `js/parcours-decouvrir.js` | aucun appel | rien |
| Styles propres | aucun (le gabarit `.info-box--info` sert ailleurs, il reste) | rien |
| La doc du module de la démo | `docs/modules/demo-et-autonomisation.md`, l'étape 7 de la sortie | **mise à jour** |
| L'historique des textes | `plans de travail/TEXTES-2026-10-28-guidage-demo.md` | **une ligne datée ajoutée**, rien d'autre |
| Mentions historiques | `docs/AUDIT-PHASE5-PRE-TENTATIVE-2.md`, `docs/securite/audits/AUDIT-INNERHTML-2026-05-06.md`, `docs/archive/…`, plusieurs `plans de travail/` ; le commentaire de la fiche « Données démo » qui cite le fichier des textes | **laissées** : elles racontent un état passé |
| Skills, `CLAUDE.md`, `PROTOCOLE.md`, `js/config.js`, `noms_stables.json` | aucune mention | rien |

**L'arrêt n'a pas lieu** : aucun autre module ne dépendait des encarts, et le retrait n'a demandé aucune autre ligne de
`js/navigation.js` ni de `js/config.js`. La ligne d'introduction de chaque page (« Observe où en est le groupe et repère
qui prioriser. ») n'est pas un encart : elle reste.

### 13.2 Le diff de `js/navigation.js`, en entier

```diff
diff --git a/js/navigation.js b/js/navigation.js
index ecc898d72..4bc9446e1 100644
--- a/js/navigation.js
+++ b/js/navigation.js
@@ -675,10 +675,6 @@ function afficherSousSection(idSousSection) {
         }
     }
 
-    // Chantier 4 : Guidage contextuel en mode démo
-    if (typeof afficherGuidageDemo === 'function') {
-        afficherGuidageDemo(idSousSection);
-    }
 
     // Événement public : permet aux modules externes (ex: flèches didactiques)
     // de réagir à un changement de sous-section sans coupler navigation.js.
```

(Les deux lignes vides qui entouraient le bloc restent : y toucher aurait été toucher une autre ligne.)

### 13.3 Les textes à relire

Aucun texte n'annonce les encarts à la personne : cherché dans la section Aide (dont « Explorer la démonstration » et
« Prendre en main l'application »), la fiche « Données démo », les bulles des parcours, le panneau « Assistance » et
`index.html`. Rien à relire. (Remarque, hors de cet amendement : la carte « Explorer la démonstration » de l'Aide cite
encore les comptes du premier cours seul, « 10 étudiant·es, 11 productions… », le même écart que C01 ; elle est gardée par
`sentinelle-audit-aide-lot-A`. **Inscrire et continuer.**)

### 13.4 Les bancs

- **Retiré** : `tests/integration/guidage-demo-29-oct.spec.js` (il exigeait l'encart « Groupe » sous Suivi).
- **Réduit** : `tests/unit/sentinelle-guidage-demo-2026-10-29.test.js` ne garde que la fenêtre « Données démo » (titre,
  blocs 3 et 5 à 7, bloc 2 du 7 oct.) ; partent la confrontation des 17 encarts à leurs textes, la vérification de leurs
  clés et le recompte des nombres qu'ils citaient.
- **Adapté** : `tests/unit/sentinelle-626-retraits-surs.test.js` ne lit plus `js/guidage-demo.js` ; son témoin « les
  entrées de guidage vivantes restent » part ; la vérification de la fiche d'aide reste.
- **Adapté** : `tests/integration/entree-demo-2026-11-30.spec.js` n'attend plus que l'encart « Groupe » disparaisse et
  revienne ; à sa place, la mesure du défaut de 13 h 42 (section 12). Sa garde du défilement compte désormais les
  défilements que le moteur demande (T2 : la page bouge seule à l'entrée) ; break-test refait : sans `centre`, les
  trois essais d'entrée rougissent.
- **Réempreinte** : `tests/unit/vue-simple.test.js` fige l'empreinte de `js/navigation.js` (« les deux fichiers protégés
  n'ont pas bougé d'un octet ») ; refaite, avec un commentaire qui cite l'autorisation de 13 h 46, comme le précédent du
  11 nov. ⚠ **Ce fichier relève de la vue simple**, que le mandat du 30 nov. réservait à l'autre session ; le second
  amendement a aussi dû retoucher `tests/integration/vue-simple.spec.js` (six lignes qui appelaient
  `window.transitions`). Deux retouches de tests, aucune du code de la vue simple ; à signaler à l'assemblage.
- **Sentinelle neuve** : `tests/unit/encarts-demo-retires-2026-12-01.test.js`. Elle échoue si le module revient, si
  `index.html` le charge, si `js/navigation.js` (ou tout autre fichier de `js/`) appelle `afficherGuidageDemo`,
  `retirerGuidageDemo` ou `GUIDAGE_TEXTES`, ou pose `#guidage-demo-encart`, ou si l'un des 17 textes, lus dans
  l'historique, reparaît entier dans le code affiché. (Comparés entiers : la section Aide reprend, à juste titre, la
  définition qui ouvrait l'encart « Cartouches », mesuré.) **Break-test** : le module et sa balise remis → 3 rouges ;
  l'appel remis dans `js/navigation.js` → 1 rouge ; retirés → 3/3 verts, fichiers restaurés à l'identique.

### 13.5 Les jetons anti-cache, source ou stock

`js/navigation.js` 20261129a, `js/demo-activation.js` 20261129a. **Source ou stock** : des encarts d'écran, aucune
donnée écrite ; rien ne reste chez personne.

### 13.6 Les suites, et ce qui n'a pas été joué

- **Vitest** : 13 374 tests, tous verts.
- **Playwright, Chromium** : `entree-demo-2026-11-30` 9/9 ; `menu-demo-2026-11-16` vert ; `parcours-1-et-2-2026-11-08`
  vert sauf la largeur du panneau « Assistance », rouge aussi sur la base (T4).
- **Non joué** : WebKit et Safari, l'iPad réel (le défaut de 13 h 42 compris) ; le verdict se prend sur le Mac.
