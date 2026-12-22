# Rapport : la bibliothèque IA (Conception › Skills IA)

Fil « Coder la bibliothèque « Skills IA » » (Fable), nuit du 21 au 22 déc. 2026. Consigne : `CONSIGNE-2026-12-21-bibliotheque-ia.md` (branche `plan/cadrage-bibliotheque-prompts`). Visée : **1.284**. Branche `lot/bibliotheque-ia`, partie de `lot/copie-devient-production` (PR 194, b07f904, sur la 1.283.0). **PR en brouillon, ni fusion ni mise en ligne.**

## 1. Ce qui est livré

- **Onglet « Skills IA »**, huitième de Conception (`js/config.js`, autorisation du 21 déc., 15 h 27). Page au cadre des autres bibliothèques : « Consulter la bibliothèque », menu de sélection (fournis, puis les tiens, par section), fiche.
- **Fiche d'un skill** : nom, origine, section, à quoi il sert, « Reçoit », « Remet », « S'importe dans », case « Offrir dans la section », étoile « Par défaut », les deux gestes, le texte. Lecture seule pour un fourni ; champ modifiable pour une copie ou un skill reçu, enregistré au sortir du champ par le témoin commun.
- **Fenêtre « Bibliothèque IA »** (`BibliothequeUI.creerFenetreDeuxColonnes`) : « Fournis par Luciole » | « Dans ta bibliothèque », rangées par section ; « Garder une copie », « Exporter (.zip) », « Retirer » ; menu « Importer ou exporter » : « Importer un skill » (.zip, .md).
- **Import** : le texte se lit **en entier** dans une fenêtre avant « Accepter ce skill » ; rien n'est écrit avant. Si le fichier ne dit pas sa section, elle est demandée, et « Accepter » attend ce choix. Refus : pas d'en-tête, `name` ou `description` absent, nom mal formé, plus de 200 Ko, .zip qui contient autre chose que `SKILL.md`.
- **Zones de section** (« Préparer ta … avec une IA ») dans l'accueil de Pratiques, d'Échelles, de Grilles et de Cartouches, et sous les trois familles de la vue simple. Chaque zone offre les skills cochés de sa section ; un menu paraît dès qu'il y en a deux, l'étoile présélectionnée.
- **Les quatre skills fournis**, octet pour octet (`js/skills/skills-fournis.js`, copies dans `tests/fixtures/skills/`, empreintes au banc). Le module du 21 déc. (`skill-pratique-notation.js`, PR 186) est **retiré** : il est généralisé, pas doublé.
- **`copierPromptIA`** (bilan réflexif) n'est plus muet : un presse-papier qui refuse passe par le repli, et l'échec se dit (« Le texte n'a pas pu être copié. », mot validé le 21 déc.).

Fichiers : `js/skills/skills-fournis.js`, `js/skills/skills-ia.js` (modèle), `js/skills/bibliotheque-ia.js` (écrans) ; retouches à `index.html` (quatre zones vides, une sous-section, trois balises `script` à la place d'une), `styles.css`, `js/config.js`, `js/vue-simple.js`, `js/codex.js`, `js/mesure-usage.js`, `js/bilan-reflexif-import-export-texte.js`, `docs/DATA-OWNERSHIP.md`.

## 2. Stockage

Deux clés globales, hors trimestre, qui voyagent dans le codex :
- `bibliothequeSkillsIA` : les copies et les skills reçus (liste à `id`, fusionnée skill par skill) ;
- `reglagesSkillsIA` : `{ nonOfferts, parDefaut }`, la case et l'étoile, par clé de skill.

Les fournis ne sont jamais écrits. Source et stock : tout est neuf, aucun stock à reprendre.

## 3. Suppositions prises

**VALIDÉ par Grégoire le 22 déc. 2026, 4 h 17 (Toronto)** : les suppositions de cette section, les mots du § 4 (lots A à G), le nom d'auteur gardé dans le skill de cartouche (§ 5) et la ligne de Nouvelles du § 7, présentés en un seul lot. Restent deux essais de sa part : l'import dans Claude du .zip d'une copie (S2) et la rangée d'onglets en portrait sur l'iPad.

- **S1.** « Garder une copie » donne à la copie le nom `<nom>-copie` (la ligne `name:` de son en-tête est réécrite ; `-copie-2` ensuite). Raison : deux skills du même nom se confondent dans les menus et dans les skills de l'IA.
- **S2.** La section et « Modifié à partir de » voyagent dans le fichier sous `metadata:` (`luciole-section`, `luciole-origine`), la seule place qu'un en-tête de skill laisse à des champs libres (inférence, d'après la forme des skills de Claude). Luciole les retire du texte gardé et les remet à l'export. **Non vérifié : que Claude accepte à l'import le .zip d'une COPIE** (celui d'un fourni est inchangé, donc déjà vérifié le 21 déc.).
- **S3.** Le nom d'un skill doit être en minuscules, chiffres et traits d'union (64 caractères au plus) : il nomme le dossier du .zip.
- **S4.** Une zone n'a de menu qu'à partir de deux skills offerts ; une section qui n'offre plus rien cache sa zone.
- **S5.** La phrase d'une zone tient à la section, pas au skill choisi dans le menu.
- **S6.** « Reçoit », « Remet » et « S'importe dans » tiennent à la section : une copie les hérite.
- **S7.** Emplacement des zones d'Échelles, de Grilles et de Cartouches : dans l'accueil de la page, sous sa phrase (patron de la PR 186). Dans Cartouches, la zone voisine avec « Télécharger le prompt » (l'ancien prompt, hors de ce lot).
- **S8.** L'étoile ne se pose pas sur un skill décoché (bouton inactif) ; si le skill étoilé est décoché ou retiré, le premier skill offert prend la présélection.
- **S9.** « Retirer » pose la question habituelle (irréversible) ; pas de corbeille.
- **S10.** En démo, la bibliothèque de l'enseignant·e reste visible (du texte, aucune donnée d'élève) ; le pack démo n'en contient aucun.
- **S11.** Un .zip dont `SKILL.md` est à la racine (sans dossier) est accepté aussi.
- **S12.** La page est comptée par la mesure d'usage sous `/etendue/conception/skills-ia` (aucun objectif à créer dans Plausible).

## 4. Mots (validés le 22 déc. ; captures : `/mnt/project-files/bibliotheque-skills/captures-2026-12-22/`)

Validés avant ce lot, repris tels quels : « Skills IA », « Bibliothèque IA », « Fournis par Luciole », « Dans ta bibliothèque », « Modifié à partir de : », la zone de Pratiques, « Pour Claude (.zip) », « Pour une autre IA (copier le texte) » et leurs quatre messages.

**Lot A, la page et la fiche** (captures 01, 02, 08)
- A1. Accueil de la page : « Choisis un skill dans le menu ou consulte la bibliothèque »
- A2. Menu : « Aucun skill ouvert » ; options « Pratique : accompagner-pratique-de-notation », etc.
- A3. Origine : « Fourni par Luciole » · « Ta copie · Modifié à partir de : … » · « Reçu »
- A4. Lignes : « Section », « À quoi il sert », « Reçoit », « Remet », « S'importe dans »
- A5. Réglages : « Offrir dans la section », « Par défaut »
- A6. « Texte du skill », « Fermer »

**Lot B, ce que chaque section reçoit et remet** (fiche, et aperçu des rangées de la fenêtre)
- B1. Pratique. Reçoit : « Rien : c'est le premier maillon de la chaîne. » Remet : « Le résumé de ta pratique : tes cibles, tes critères, ton échelle et ta famille de pratiques. » S'importe dans : « Nulle part pour l'instant : le résumé se saisit à la main dans Conception › Pratiques. »
- B2. Échelle. Reçoit : « Le résumé de ta pratique. » Remet : « Le résumé de ton échelle et son fichier JSON. » S'importe dans : « Conception › Échelles › Consulter la bibliothèque › Importer ou exporter › Importer des échelles. »
- B3. Grille. Reçoit : « Le résumé de ta pratique et celui de ton échelle. » Remet : « Le résumé de ta grille et son fichier JSON. » S'importe dans : « Conception › Grilles › Consulter la bibliothèque › Importer ou exporter › Importer des grilles. »
- B4. Cartouche. Reçoit : « Le résumé de ta grille et celui de ton échelle. » Remet : « Un texte, une ligne par critère et par niveau. » S'importe dans : « Conception › Cartouches, dans une cartouche ouverte : Importer depuis un fichier texte. »

**Lot C, la fenêtre** (captures 03, 04, 05, 07)
- C1. Sous « Fournis par Luciole » : « Les skills que Luciole te fournit, un par maillon de la chaîne. Ils ne se modifient pas : garde une copie pour en faire le tien. »
- C2. Sous « Dans ta bibliothèque » : « Tes copies et les skills que tu as reçus. Tu peux modifier leur texte dans leur fiche. »
- C3. Vide : « Ta bibliothèque est vide. Garde une copie d'un skill fourni, ou importe un skill reçu. »
- C4. Gestes : « Garder une copie », « Exporter (.zip) », « Retirer », « Importer un skill », note « Fichiers .zip et .md »
- C5. Ligne d'une rangée : « Offert dans la section » · « Pas offert dans la section » · « Par défaut »
- C6. Question : « Retirer « … » de ta bibliothèque ? Son texte sera effacé. Cette action est irréversible. »

**Lot D, l'aperçu d'un skill reçu** (capture 06)
- D1. Titre : « Lis ce skill avant de l'accepter »
- D2. Phrase : « Un skill est une suite de consignes que ton IA suivra. Lis-le en entier : n'accepte que ce que tu comprends, d'une personne en qui tu as confiance. »
- D3. « Dans quelle section le ranger ? », « Choisis une section », « Accepter ce skill », « Annuler »

**Lot E, les refus**
- E1. « Ce texte n'est pas un skill : il doit commencer par un en-tête entre deux lignes « --- ». »
- E2. « L'en-tête du skill doit donner son nom (« name »). »
- E3. « Le nom du skill (« name ») s'écrit en minuscules, en chiffres et en traits d'union, sans espace ni accent. »
- E4. « L'en-tête du skill doit dire à quoi il sert (« description »). »
- E5. « Ce skill est trop long : la limite est de 200 Ko. »
- E6. « Ce fichier n'est pas un skill : choisis un .zip ou un .md. »
- E7. « Ce fichier .zip ne s'ouvre pas. » · « Ce .zip ne contient pas de fichier SKILL.md. »
- E8. « Ce .zip contient autre chose qu'un texte de skill. Luciole n'accepte que le fichier SKILL.md, sans script ni autre fichier. »

**Lot F, les trois zones neuves** (captures 10, 11, 12 ; même patron que celle de Pratiques, capture 09)
- F1. « Préparer ton échelle avec une IA » : « Ce guide t'accompagne avec l'IA de ton choix : une question à la fois, elle t'aide à décrire tes niveaux, leurs plages et tes seuils. Il ne contient aucune de tes données. Tu importes ensuite le fichier qu'elle te remet dans la bibliothèque d'échelles. »
- F2. « Préparer ta grille avec une IA » : « … elle t'aide à choisir les critères d'une production, leur poids et leurs descripteurs. Il ne contient aucune de tes données. Tu importes ensuite le fichier qu'elle te remet dans la bibliothèque de grilles. »
- F3. « Préparer ta cartouche avec une IA » : « … elle t'aide à rédiger un commentaire par critère et par niveau. Il ne contient aucune de tes données. Tu importes ensuite le texte qu'elle te remet dans une cartouche ouverte. »

**Lot G, la fusion de deux codex** (`LIBELLES_DES_CLES`)
- G1. « tes skills IA » (unité : « skill ») ; « les réglages de tes skills IA » ; où : « Conception › Skills IA »

## 5. Ce qui n'est pas fait, et les trouvailles

- **Aide** : aucune page d'aide ni info-bulle sur l'onglet (`js/navigation.js`, zone protégée, n'est pas touché). Inscrire et continuer.
- **Portrait de l'iPad (820 px)** : avec huit onglets, la rangée de Conception dépasse de 38 px ; « Skills IA » s'atteint en la faisant défiler (fondu au bord, comportement prévu de la rangée). L'Aide dépassait déjà de 8 px. À juger sur l'iPad.
- **Un nom de personne dans un texte fourni** : le skill de cartouche cite l'auteur des billets sur le seuil minimal de réussite. `sentinelle-690` (aucun prénom dans le code servi) en est exemptée pour `skills-fournis.js`, parce que le texte est gardé octet pour octet. À confirmer : cette attribution reste-t-elle dans le texte fourni ?
- Trois bancs exemptent ou comptent `skills-fournis.js` pour la même raison (texte octet pour octet) : `sentinelle-555-d` (le mot `seuilMaitrise`, nom du champ JSON), `sentinelle-nombres-a-la-francaise-1137` (pourcentages sans insécable dans la prose destinée à l'IA).
- Les trois prompts d'avant (cartouche, carte d'alignement, bilan réflexif ; lot 4 du cadrage) ne sont pas entrés dans la bibliothèque : hors de la consigne.
- Pas de dossiers ni de recherche de doublons dans la fenêtre ; pas d'export signé (.lcz).
- Le skill de pratique dit encore que son résumé « se saisit à la main » : le retour par collage n'est pas codé (hors lot).

## 6. Preuves

- **Vitest complet : 15 050 verts** (1 109 fichiers). Banc neuf `tests/unit/sentinelle-bibliotheque-ia.test.js` (67 essais ; il reprend ceux de `sentinelle-skill-pratique-notation`, parti avec son module). Break-tests joués : un autre fichier accepté dans un .zip, deux étoiles dans une section, un caractère changé dans un texte fourni, le bilan redevenu muet, le repli du presse-papier retiré ; chacun fait rougir le banc.
- **Playwright Chromium** : `tests/integration/bibliotheque-ia-2026-12-22.spec.js`, 13 sur 13 (onglet, fenêtre, copie modifiée, exportée, retirée, réimportée avec aperçu et section, section demandée, refus d'un .zip à script, zones, menu qui suit la case et l'étoile, vue simple). `vue-simple.spec.js` : 61 sur 61.
- `vue-simple-modeles-actuels-epingles` : l'écran « choix » de la référence repris sous Chromium (un seul écart : les deux `data-action` de la zone et son `data-zone-skills-ia`). L'écran « résultats » de ce banc est rouge sous Chromium pour une raison de plateforme (largeurs en pixels), comme sur la base.
- **WebKit, iPad : non jugés** (verdict du Mac). À voir sur l'iPad : la fenêtre d'aperçu d'un import (défilement du texte), le champ de texte d'une copie, la rangée d'onglets en portrait.

## 7. À l'assemblage

- Jetons `?v=` : les trois balises neuves portent `20261222a` ; ceux de `styles.css`, `config.js`, `vue-simple.js`, `codex.js`, `mesure-usage.js` et `bilan-reflexif-import-export-texte.js` ne sont pas montés.
- `index.html` : la balise `script` de `skill-pratique-notation.js` est remplacée par trois balises au même endroit ; le lot « machines modestes » touche les mêmes parages.
- `tests/unit/vue-simple.test.js` : empreinte de `config.js` reprise (691036c5…).
- Ligne de Nouvelles PROPOSÉE : « Conception : un nouvel onglet "Skills IA" réunit les guides à remettre à l'IA de ton choix pour préparer ta pratique, ton échelle, ta grille et ta cartouche. Tu peux en garder une copie, la modifier et l'échanger avec des collègues. Luciole n'envoie rien : c'est toi qui remets le texte à ton IA. »
