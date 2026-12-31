# Mandat : verdict WebKit de la 1.318.0 (consolidation)

Écrit le 31 déc. 2026 (Toronto) par le fil « Planifier la consolidation de la 1.318 » (Opus). Réunion, release et Vitest faits dans le nuage.

UN SEUL VERDICT POUR LES DEUX LOTS, la 1.318 et la 1.318.1 (décision de Grégoire, 31 déc., 9 h 12, Toronto). Ils sortent ensemble sous le numéro 1.318.0, ou pas du tout.

FUSION ET MISE EN LIGNE : approuvées par Grégoire le 31 déc. 2026, 10 h 42 (Toronto), SI SAFARI EST VERT ; un échec inexpliqué arrête tout. Elles se font par le fil d'assemblage, depuis le nuage, jamais par ta session. Nouvelles validées (9 h 13 et 10 h 42).

```
Mandat : verdict WebKit de la 1.318.0. Session de Claude Code dans le dossier du dépôt, sur secteur. Règles 17 et 18 de `PROTOCOLE.md`. Aucun nom d'élève réel. La garde de mémoire n'est jamais forcée. Tout se joue au premier plan : un demi-morceau, puis le suivant.

Contenu, sur `assemblage/1.318.0-2026-12-31` (sommet : le sha donné au lancement), qui part de `origin/main` `7866fd51f` (1.317.0 en ligne) : correctifs des vérifications de la 1.318 et de la 1.318.1, réparations d'essais instables (410), correctif de la pondération effacée dans « Préparer une production », « Copier / Coller mes consignes » (411) et skill de la production, version 4 (415). Aussi : skills vérifiés à chaque version (412), phrases sur le niveau 0 (413), compteur des démarches (414). PAS la 416 (« Construire une échelle »). Ne refais ni la réunion ni la release.

1. Ouverture : comme au point 1 du mandat de la 1.316.0 (`plans de travail/MANDAT-2026-12-30-assemblage-1.316.0.md`), avec les sha de ce lancement, l'arbre `../labo-codex-1.318.0` et un redémarrage du Mac fait depuis la dernière longue suite (verdict de la 1.317.0, sonde de #1296).

2. Vitest entier (depuis `tests/`), vert.

3. Avant le verdict, d'un trait. EN PREMIER : `demarche-production-2026-12-30` (dont l'essai de la pondération, vert au PREMIER essai). Puis les bancs neufs : `codex-de-la-1-0-pratique-2026-12-31`, `codex-ouverture-interrompue-2026-12-30`, `codex-relier-les-cours-2026-12-31`, `configurer-du-debut-a-la-fin-2026-12-30`, `deux-groupes-un-cours-2026-12-30`, `recevoir-un-zip-de-lea-2026-12-31`, `reprendre-une-production-2026-12-30`, `service-a-partir-de-rien-2026-12-31`, `consignes-dans-la-fiche-2026-12-31`. Puis les bancs accordés : `aide-lot-2c-bis-1152`, `groupe-nomme-son-cours-872b`, `lot-a-anonymisation-enregistre`, `profil-942-lecon-manquee`, `perspective-coins-2026-11-17`, `je-regarde-recevoir-2026-11-17`, `bibliotheque-ia-2026-12-22`, `carac-476-volet2-duplication`. RIEN D'AUTRE avant le verdict : les autres bancs touchés y sont tous.

3 bis. BANC ACCORDÉ EN ROUTE : comme au point 3 bis du mandat de la 1.317.0.

4. Verdict complet sous WebKit : même commande, mêmes règles et mêmes rouges connus qu'au point 4 du mandat de la 1.316.0, complétés par le rapport de la 1.317.0 (`plans de travail/RAPPORT-2026-12-31-assemblage-1.317.0.md`).
   POINTS D'ATTENTION :
   (a) AUCUNE NOTE NE CHANGE, ni aucun niveau inscrit, dans une classe existante. Un écart de note est un arrêt.
   (b) LES DONNÉES D'AVANT NE CHANGENT PAS à la mise à jour. Exception voulue : un codex de la 1.0 qu'on ouvre retrouve sa pratique de notation.
   (c) CHANGEMENTS VOULUS des constats : un travail noté sans cadenas est dit remis (la complétion ne change pas) et « Aucune trace » se tait tant que personne du groupe n'a de trace.
   (d) CHANGEMENT VOULU à la fusion de deux codex : deux cours de même sigle et de même nom ouvrent « Le même cours, créé sur deux appareils ? », bouton « Relier ».
   (e) `scripts/playwright-baseline.json` passe de 23 à 19 échecs connus : quatre bancs corrigés en sortent. S'ils rougissent, c'est neuf. Les autres échecs connus sont rapportés UN PAR UN, vert ou rouge, avec l'instruction : ceux qui sont verts sortiront de la liste (note `_note20261231`).
   (f) `constats-2026-12-30` « au clavier » est intermittent, sur la 1.317.0 aussi (Chromium, 1 rouge sur 12). #1345, #1352 et #1357 : dis s'ils sont verts au premier essai, ils se ferment si oui.
   (g) À RELEVER s'ils rougissent : `demarche-grille-2026-12-30:306` (un clic sur l'étape 1 sans effet, une fois sur le Mac, cause non établie) et `reserve-hors-ligne-lot-b:336` (l'essai lit la liste des réserves une seule fois, juste après « echec » ; rouge 1 fois sur 7 ici, machine chargée, vert 6 fois sur 6 sur la 1.317.0 ; code de la réserve inchangé).
   (h) CHANGEMENTS VOULUS de la 411 et de la 415 : une production dupliquée n'a ni date ni « Consignes transmises » ; « Préparer tes consignes avec une IA » paraît dans Conception › Productions et dans la démarche.
   (i) « Créer le cours » sans effet (#1344, sept premiers essais au verdict de la 1.317.0) : Luciole n'est très probablement pas en cause : le bouton descend d'environ 35 px pendant que l'essai clique. L'essai attend maintenant qu'il soit immobile (410). Un nouvel échec à cette ligne est à traiter comme un défaut possible de l'application, à expliquer.
   (j) CHANGEMENT VOULU dans Évaluer : la grille et « Verrouiller » n'acceptent aucun geste (`inert`, `aria-disabled`) tant que la copie n'est pas posée, une demi-seconde environ. Avant, un niveau choisi là s'effaçait. Un banc qui clique trop tôt attend maintenant ; un menu qui resterait bloqué plus de 5 s est un arrêt.
   (k) CHANGEMENTS VOULUS : la bibliothèque et la fiche d'un skill affichent sa version ; l'Aide et le guide SOLO disent qu'un 0 vaut pour un critère sans rien à juger ; le compteur connaît cinq adresses `/demarche/…` et deux gestes de plus. Rien ne s'envoie hors de `app.luciole.education`.
   (m) AJOUTÉ après la première liste courte (31 déc.) : `js/demarche-cadre.js` protège aussi un appui commencé dans les 50 ms du précédent (le clic sur « Évaluer » perdu 4 fois sur 12 sous Safari, en 1.317.0 aussi). `configurer-du-debut-a-la-fin` doit être vert au PREMIER essai, sans pause ajoutée ; peut-être aussi `demarche-grille:306`.
   (n) `je-regarde-recevoir` B : ligne 171 (820 × 1180), la bulle couvre « Réglages spécifiques » sur la copie qui n'est pas demandée ; mêmes places au pixel près en 1.317.0 et en 1.318.0 (Chromium, sept lectures par version, deux passages). Rien de neuf. L'essai a changé ; l'attente après l'export passe à 60 s, la page de Luciole ramenée devant.
   (l) Compare toujours l'INSTRUCTION qui échoue, contre la version EN LIGNE.

5. Rapport `plans de travail/RAPPORT-<date>-assemblage-1.318.0.md`, poussé après le jeton, comme au point 5 du mandat de la 1.316.0.

6. ARRÊT. Ta session ne met rien en ligne et ne fusionne rien. Ne pousse RIEN sur `main`. Ne touche pas aux demandes de fusion.
```

## Fait dans le nuage avant ce mandat

- Bilans : `/mnt/project-files/plan-1.318/BILAN-2026-12-31-verifications-1.318.md` et `BILAN-2026-12-31-verifications-1.318.1.md`.
- Vitest entier vert sur le code final (crochet du push). Chromium sur le code final, 16 fichiers : les huit bancs neufs, les cinq démarches, l'accueil des démarches, la version prête et les deux réserves ; un seul rouge, `reserve-hors-ligne-lot-b:336`, vert 6 fois sur 6 ensuite. Les voisins ont été joués avant la pondération gardée (voir les bilans).
- Mise à jour sur place de la 1.317.0 vers la 1.318.0 (Chromium, données fictives de la démo) : 134 clés identiques, aucune changée ni perdue, cinq fichiers sur cinq, aucune erreur de page. Une clé d'instantanés du jour apparaît, comme quand la 1.317.0 se rouvre elle-même.
- Pondération gardée : `lot/ponderation-gardee` (6fe8ff690), réunie. PAS jouée sous WebKit.
- Évaluer, sur le code final sous Chromium : 77 fichiers, 70 verts. Les sept autres : quatre rougissent aussi sur la 1.317.0 (`bareme-3-evaluer:160`, `critere-algorithmique-calculs-4a:71`, `evaluation-882`, `barre-outils-compacte:285`), `je-regarde-recevoir` est connu, `deux-barres-evaluer:347` et `retroaction-760-759` n'ont rougi qu'une fois et sont verts quatre fois sur quatre ensuite.
- PAS éprouvés : Safari, l'iPad, l'aller-retour entre le Mac et l'iPad.
