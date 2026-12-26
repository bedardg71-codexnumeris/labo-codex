# Rapport : suivi longitudinal borné, lot B (fermer et anonymiser)

**25 décembre 2026.** Feu vert de Grégoire : 25 déc., 14 h 24 (« Oui »). Cadrage : `CADRAGE-2026-12-25-suivi-longitudinal-borne-et-anonymise.md` (§ 3.3, 3.4). Lot A : `RAPPORT-2026-12-25-suivi-longitudinal-borne-lot-a.md`.

## Ce que le lot fait

- Labo › Suivi longitudinal : une zone « Suivis à fermer » paraît quand au moins un suivi est « à fermer » (toutes les notes là, ou délai passé). Elle est vide sinon.
- Le geste « Fermer ces suivis » : (1) offre un fichier anonymisé, un seul pour tous les suivis à fermer ; (2) demande d'écrire « fermer » ; (3) efface ces fiches du registre (dossiers, résultats, règle propre), purge les grilles et échelles devenues orphelines ; (4) laisse une trace sans nom : la date, le nombre, fichier ou non.
- Le fichier (`suivis-anonymes-AAAA-MM-JJ.json`, format `suivis-longitudinaux-anonymes` v1) : par suivi, un identifiant et un surnom tirés au hasard pour ce fichier, les dossiers d'origine (évaluations, présences, interventions, captures, indices, portfolio), puis les notes sous chaque cours visé. Même moteur que le codex data anonymisé : liste blanche, relecture des passages douteux, sceau qui refuse un nom ou un DA resté.
- Rien n'est fermé si l'on quitte l'offre ou la confirmation, si le fichier échoue, ou si le moteur d'anonymisation est absent.

Source et stock. Le lot n'écrit que `registreLongitudinal`, au geste. Un registre d'avant n'a pas de trace : elle naît à la première fermeture. Aucun trimestre n'est touché (vérifié octet pour octet au banc et dans Chromium). Un fichier déjà enregistré n'est jamais repris.

## Décisions techniques prises seul (dites ici)

- La garde du mode archive (`index.html`) laisse maintenant passer les champs, les choix et le bouton rouge des fenêtres de l'application (`#overlay-ui-dialogue`) et de la fenêtre de clôture. **Mesuré dans Chromium** : sans cela, dans un trimestre actif clos, ils ne recevaient aucun toucher. Le bloc est le même, ligne pour ligne, que celui posé sur la pile de la 1.303 (PR 297, a302f70c0), pour que l'assemblage ne voie aucun conflit.
- Le bouton de la page n'est pas rouge (`.btn-secondaire`) : la garde ferme tout `.btn-supprimer` dans un trimestre clos. Le rouge est sur le bouton de la confirmation.
- La conversation du pseudonyme et de la relecture est celle du dossier d'aide (`DossierAnonyme.faire`), partagée plutôt que recopiée ; ses mots (A6 à A12) sont déjà validés.
- Aucun codex « à part » n'est proposé avant la fermeture (il garderait les noms), comme à « Clore définitivement ».

## Mots à valider par Grégoire

| N° | Où | Texte |
|---|---|---|
| F1 | Titre de la zone | Suivis à fermer |
| F2 | Sous le titre | 1 suivi est à fermer. Fermer un suivi efface de Luciole le dossier gardé sous le nom de l'étudiant·e. Avant, tu peux en garder un fichier anonymisé. (Au pluriel : « 3 suivis sont à fermer. ») |
| F3 | Bouton | Fermer ce suivi / Fermer ces suivis |
| F4 | Fenêtre 1, titre | Garder un fichier anonymisé ? |
| F5 | Fenêtre 1, question | Avant de fermer, tu peux garder un fichier anonymisé de ces suivis : sans nom, sans DA, chaque étudiant·e sous un surnom tiré au hasard. Ce fichier suit chaque personne sur plusieurs trimestres : moins il compte de suivis, plus quelqu'un qui connaît ces étudiant·es pourrait les reconnaître. |
| F6 | Fenêtre 1, choix | Enregistrer un fichier anonymisé, puis fermer / Fermer sans garder de fichier |
| F7 | Fenêtre 2, titre | Fermer 2 suivis ? (Fermer 1 suivi ?) |
| F8 | Fenêtre 2, qui | Suivis fermés : Absent, Boréal ; Assidu, Alice. (Suivi fermé : Assidu, Alice.) |
| F9 | Fenêtre 2, ce qui part | Les dossiers gardés sous leur nom, leurs résultats ultérieurs et leur inscription au registre seront effacés de Luciole. Ce geste ne se défait pas. (Au singulier : Le dossier gardé sous son nom, ses résultats ultérieurs et son inscription au registre…) |
| F10 | Fenêtre 2, vieux codex | Un codex enregistré avant aujourd'hui contient encore ces suivis : si tu l'ouvres, ils reviennent. |
| F11 | Fenêtre 2, le mot | Pour confirmer, écris « fermer ». Refus : Écris « fermer » pour confirmer. |
| F12 | Refus | Le fichier porte encore un nom ou un DA : il n'a pas été enregistré, et aucun suivi n'est fermé. |
| F13 | Refus | Le fichier n'a pas pu être fait. Aucun suivi n'est fermé. |
| F14 | Titre de la trace | Suivis déjà fermés |
| F15 | Ligne de la trace | 2026-12-25 : 2 suivis fermés, avec un fichier anonymisé. / … 1 suivi fermé, sans fichier. |
| F16 | Dans le fichier, « limites » | Chaque suivi raconte le parcours d'UNE personne sur plusieurs trimestres : quelqu'un qui la connaît peut la reconnaître à ce parcours, même sans son nom, surtout si le fichier compte peu de suivis. · Les textes libres ont été relus par une personne : un nom que les listes ne connaissaient pas peut y rester. · Les dates, les trimestres et les codes de cours sont ceux d'origine. |

## Suppositions à valider par Grégoire

| N° | Supposition |
|---|---|
| S1 | Le geste ferme d'un coup TOUS les suivis à fermer, complets ou au délai passé. Pour en garder un plus longtemps, on lui donne une règle propre avec une attente plus longue. |
| S2 | La confirmation est forte : il faut écrire « fermer », comme « détruire » pour un dossier d'aide. |
| S3 | D'une intervention, le fichier garde la date, le type, le niveau, le titre et la note individuelle de l'élève. Les textes écrits pour tout le sous-groupe (description, analyse, observations) ne partent pas : ils nomment d'autres élèves que Luciole ne connaît plus. |
| S4 | Ne partent pas : le programme, le groupe d'origine, la date d'inscription au suivi. Restent : les dates, les trimestres et les codes de cours réels. |
| S5 | Le nom d'un·e autre élève que Luciole connaît encore devient « [élève] » dans les textes ; son DA est retiré. |
| S6 | Aucun codex nominatif n'est proposé avant de fermer (contrairement à « Retirer du registre »). |
| S7 | La trace ne garde que la date, le nombre de suivis et « avec » ou « sans » fichier. |
| S8 | Luciole ne retient pas qui a été fermé : tant que son trimestre existe, un·e élève peut être réinscrit·e. |

## Vérifié

- Vitest complet : 15 941 verts, 0 rouge. Bancs neufs : `tests/unit/suivi-longitudinal-borne-lot-b-2026-12-25.test.js` (23 essais, dont 3 témoins sur source mutée).
- Chromium, 768 px, trimestre actif clos : essai R7 neuf vert (vraies fenêtres, vrai téléchargement, fichier relu). Témoin vu rouge sans l'exception de la garde.
- Non vu : Safari, iPad (l'enregistrement du fichier sur iPad), mode sombre, mode anonymisation dans la fenêtre de confirmation.

## Trouvailles (inscrites, pas corrigées)

1. « Détruire ce dossier » (services d'aide, en ligne depuis la 1.294) : dans un trimestre actif clos, son bouton est gelé par la garde du mode archive (mesuré dans Chromium). Rien n'est perdu, mais le geste ne s'offre pas. L'ouvrir est un choix sur des données réelles : remonté à Grégoire, pas corrigé.
2. Le champ de `demanderSaisie` n'a pas de style (petit, collé au texte) : partout, pas seulement ici. Inscrire et continuer.
3. La fusion de deux codex ne réunit ni les règles ni la trace des fermetures : lot C.
4. Chromium, rouges aussi sur `main` sans ce lot : R5 du registre, `annotation-tampon-premier-toucher-1209`, un essai de `palette-evaluation-compacte`.

## Ajout du 25 déc., 15 h : « Détruire ce dossier » dans un trimestre actif clos

Décision de Grégoire (25 déc., 14 h 58, « oui ») : le geste reste possible quand le trimestre actif est clos.
Mesuré avant : le bouton de la page était gelé par la garde du mode archive. Corrigé : le bloc du bouton porte
`ouvert-au-trimestre-clos` (`js/orthopedagogie/vue-orthopedagogie.js`). Banc par de vrais touchers, mené au bout
(dossier parti, trace sans nom posée), vu rouge sans le correctif :
`tests/integration/detruire-dossier-trimestre-clos-2026-12-25.spec.js`. Chromium seulement ; WebKit, Safari et iPad
non vus. Source ou stock : aucune donnée déjà écrite n'est touchée, le correctif ouvre un geste.

## Validation du 26 déc. 2026, 7 h 26 (Grégoire : « Tout est validé sauf un »)

VALIDÉS : F1 à F16, S1, S2, S4 à S8. REFUSÉ tel quel : S3 (« il faut trouver une solution à la perte de données »).

### S3 refaite (accord de Grégoire à 7 h 27 sur la voie proposée)

Les textes d'une intervention écrits pour tout le sous-groupe (`description`, `observations`) PARTENT dans le fichier,
et `analyse` aussi (des comptes, aucun nom). Deux protections :

1. les noms que Luciole connaît encore y deviennent « [élève] », comme ailleurs ;
2. chaque texte passe d'office à la relecture, EN ENTIER (gardé par défaut, retirable d'un geste), puis chaque mot à
   majuscule en cours de phrase est proposé comme un nom possible (gardé par défaut, retirable).

Limite dite, inscrite dans les « limites » du fichier : le nom d'une personne que Luciole ne connaît plus n'est pas
repéré par la machine quand il ouvre une phrase ; c'est la relecture du texte entier qui l'attrape.

Décisions techniques prises seul : le texte entier vient avant ses mots, et qui le retire n'a plus à répondre pour eux ;
un mot tout en majuscules (un sigle) n'est pas proposé ; `analyse` part sans relecture.

Bancs : E3, E3b, E3c, E3d (témoin par mutation), G1b (la relecture à l'écran, par les fenêtres scriptées). Vitest complet
vert sauf l'essai connu de fin de semaine, repris de main (d47052a2a). La fenêtre de relecture d'un texte entier n'a
été vue dans AUCUN navigateur.

### Mots neufs : VALIDÉS par Grégoire le 26 déc. 2026, 7 h 46 (« Validé »), avec la S3 refaite

| N° | Où | Texte |
|---|---|---|
| G1 | Relecture d'un texte de sous-groupe | « (le texte) » Ce texte a été écrit pour tout un sous-groupe. Relis-le : nomme-t-il encore quelqu'un ? |
| G2 | Choix | Le garder dans le fichier |
| G3 | Choix | Retirer ce texte du fichier |
| G4 | Dans le fichier, « limites » | Les textes d'une intervention écrits pour tout un sous-groupe ont été relus en entier par une personne : le nom d'un·e élève que Luciole ne connaissait plus peut y rester. |
