# Rapport du lot « Anonymiser et figer » (1.325) — 2 janvier 2027

Cadrage : `plans de travail/CADRAGE-2027-01-02-anonymiser-et-figer.md` (approuvé par Grégoire le 2 janv. 2027, avec
sept suppositions). Branche : `lot/1.325-anonymiser-et-figer`, partie de `assemblage/1.323.0-2027-01-02`, à recaler sur
`main` quand la 1.323 y sera. **PR en brouillon. Ni fusion ni mise en ligne : elles ne sont pas approuvées.**
Fait dans le nuage (Fable). Aucune donnée réelle n'a été touchée ni lue.

## 1. Ce qui est fait

| Pièce | Fichier | Ce qu'elle fait |
|---|---|---|
| Moteur sur place | `js/codex-data-anonyme.js` (`construireSurPlace`) | Réécrit tout un trimestre dans sa forme d'origine : identifiant « E-XXXXXXXX » à la place du DA, surnom à la place du nom (prénom = animal, nom = qualité et nombre). Aucune table de correspondance. |
| Le geste | `js/anonymiser-trimestre.js` (neuf) | Refus, préparation, contrôle (refuse d'écrire si un nom ou un DA resterait), écriture, reprise après une panne. |
| La fenêtre | `js/cloture-trimestre.js` (mode `anonymiser`) | Rappel de conservation, fichier offert, ce qui disparaît et ce qui reste, relecture des passages douteux, nom du trimestre à retaper. |
| La bibliothèque | `js/trimestre-v2-liste.js` | ⋮ › « Anonymiser et figer… » sur un trimestre clos, juste avant « Clore définitivement… », qui reste. Après : « Anonymisé », plus de « Rouvrir ». |
| Le trimestre figé | `js/trimestres.js`, `js/modes.js` | « Rouvrir » refusé ; bandeau « ANONYMISÉ ET FIGÉ » ; « Permission d'écriture » retirée et sans effet ; seules les clés déjà ouvertes au trimestre clos (bilan, appréciation, portrait du groupe) s'écrivent. |
| Le codex | `js/codex.js` | Une fusion met de côté ce que l'autre codex porte d'un trimestre anonymisé (ici ou là-bas) et le dit. L'ouverture d'un codex qui porte encore, avec les noms, un trimestre anonymisé ici pose la question avant de remplacer. |
| Aide | `index.html` | Deux paragraphes proposés (H1, H2). |
| Registres | `docs/DATA-OWNERSHIP.md`, `BACKLOG.md` (#591 annotée, reste ouverte) | Clé `_anonymisationEnCours`, champ `anonymise` du registre `trimestres`. |

## 2. Les sept suppositions du cadrage, telles que codées

1. **Seulement sur un trimestre déjà clos, nom retapé** : codé. En plus : refusé sur le trimestre ouvert à l'écran (il faut en activer un autre), comme « Clore définitivement ».
2. **Planification et carte d'alignement restent, textes nettoyés** : codé. Un nom d'élève trouvé dans le matériel (une consigne, une grille) est montré à la relecture au lieu d'être remplacé sans le dire.
3. **« Rouvrir » et « Permission d'écriture » disparaissent** : codé.
4. **Relecture des passages douteux avec la fenêtre existante** : codé (mêmes lignes, mêmes choix).
5. **Fichier anonymisé offert, pas imposé** : codé (même étape 1 que « Clore définitivement »).
6. **Disparaissent aussi** : informations confidentielles, tracés à la main sur les productions, corbeille, copies de sécurité du trimestre : codé. En plus, décidé en codant : la trace des élèves supprimés (elle porte leur nom) et le **programme** de chaque élève (absent de la liste blanche du moteur : une donnée rare dans un petit groupe).
7. **Fusion et ouverture d'un ancien codex** : codé comme dit plus haut.

## 3. Ce que j'ai décidé seul, à corriger si ce n'est pas ça

- **L'ordre de la liste des élèves est mélangé**, pour que le rang dans la classe ne dise pas qui est qui.
- **Le numéro de groupe et l'identifiant du groupe-cours restent** (le fichier anonymisé, lui, les remplace) : l'application en a besoin pour calculer. L'essai de faisabilité l'a montré : sans la fiche entière du groupe-cours, l'indice A passait de 93 à 68.
- **Les noms de l'enseignant·e, des collègues et de l'établissement ne sont pas cherchés** : le trimestre reste chez toi, dans ton Luciole.
- **Un lien reste ; un courriel et un numéro de téléphone sont masqués.** Un nombre de sept chiffres isolé reste, sauf si c'est le DA d'un élève du trimestre.
- **Une annotation garde ses mots** (texte tapé, tampons, codes posés) et perd ses tracés et ses positions.
- **Une fiche liée à un élève ne garde que les champs de la liste blanche du moteur** ; le reste part. Pour une évaluation, trois champs s'ajoutent parce que l'application les relit (groupe-cours, réglages d'affichage, témoin de rétroaction réécrite).
- **Une clé que le moteur ne connaît pas est gardée**, nettoyée des noms et des DA connus.
- **Écriture qui ne reste pas à moitié faite** : le plan entier, déjà anonymisé, est rangé avant la première écriture et rejoué au démarrage s'il est resté là.
- **Mot laissé tel quel à la relecture** : il reste dans le trimestre (le titre d'un conte qui porte le prénom d'une élève).

## 4. Source ou stock

Le geste réécrit le **stock** du trimestre, à la demande de la personne, après relecture et nom retapé. Il ne touche
à aucun autre trimestre. **Ce qu'il ne peut pas atteindre** et que la fenêtre dit : les codex déjà enregistrés, les
archives, les fichiers exportés, la copie du dossier d'un élève inscrit au suivi d'un trimestre à l'autre.

## 5. Limites à dire (fenêtre et Aide)

Anonymisé ne veut pas dire sans risque (petit groupe, combinaison rare, commentaire). Les anciens fichiers portent les
noms. Le suivi longitudinal garde des noms et des notes qui pourraient se recouper. **Le mot « anonymisé », au sens du
règlement québécois, n'a été validé par personne.** Ce qui est écrit à la main sur un tableau blanc n'est pas relu.

## 6. Conséquences constatées, à connaître

- **Tampons, codes et autres traces restent lisibles** (décision de Grégoire, 2 janv. 2027, 8 h 57). La fiche de chaque production déposée est gardée, réduite à ce qui relie : l'élève sous son identifiant, la production, le groupe-cours, la date du dépôt. Son fichier et son nom de fichier partent. Vérifié sous Chromium : le lecteur de « Traces d'apprentissage » retrouve le tampon sous le nouvel identifiant.
- La même fiche sert aux pratiques où recevoir une production vaut remise (`lireCopiesRecues`) : sans elle, la note aurait pu changer. **Lu au code ; la démonstration n'a aucune production déposée, donc non mesuré.**
- Dans Annoter, une production anonymisée paraît sans son fichier, avec le titre A39 et la phrase A38, en gris. **Vu sous Chromium** (capture du 2 janv.). La pastille « MNQ » des vignettes, elle, n'est jamais affichée : son conteneur `travaux-miniatures` n'existe nulle part (code mort d'avant ce lot ; *commenté ici et laissé*). Les outils d'annotation restent offerts ; une écriture y est refusée avec A40 (*inscrit et continué* : à juger à l'essai).
- Le tracé à la main, les formes et les positions des annotations restent détruits.
- `resultatsUlterieurs`, jetons et anciens `snapshots` restent, nettoyés.

## 7. Preuves

| Banc | Résultat |
|---|---|
| `tests/unit/anonymiser-et-figer-2027-01-02.test.js` | 23 essais verts, avec leurs témoins par mutation. |
| `tests/integration/anonymiser-et-figer-2027-01-02.spec.js` | 4 essais verts sous **Chromium du nuage** : le parcours de la fenêtre et le stockage sans nom ; le trimestre figé ; la reprise après une panne ; **A, C, P et la note identiques pour tous les élèves de la démonstration après la réécriture**, recalculés par l'application. Contre-épreuve faite : présences détruites exprès, l'essai rougit. |
| Bancs voisins (clôture, clôture définitive, portrait, question avant de remplacer) | 24 essais verts sous Chromium. |
| Vitest complet (`npm run test:unit`, depuis `tests/`) | 18 213 essais verts. |

**Non joué** : Safari du Mac, iPad, WebKit, la suite Playwright complète, une fusion réelle de deux codex dans le
navigateur (jugée par la fonction pure seulement), un trimestre avec des productions déposées réelles, des données
réelles. Le vert de Chromium est une indication, pas un verdict Safari.

## 8. Avant de figer l'Automne 2025 (rappel du cadrage)

Vérifications #453, #1142, #1298 sur le Mac ; outil #342 ; puis **essai sur une copie du codex**. Hiver 2026 reste
clos avec ses noms.

## 9. Textes à valider par Grégoire

### Fenêtre, menu, bandeau (`AnonymiserTrimestre.MOTS`)

- **A1** (menu ⋮ de la rangée) : Anonymiser et figer…
- **A2** (infobulle du menu) : Détruire les noms de ce trimestre et le garder en lecture seule, pour de bon
- **A3** (titre de la fenêtre) : Anonymiser et figer le trimestre « Automne 2025 »
- **A4** (haut de la fenêtre) : Ce geste détruit les noms et les DA des élèves de ce trimestre, ainsi que leurs productions. Le trimestre reste dans Luciole et s'ouvre comme avant : chaque élève y porte un surnom tiré au hasard, avec ses notes, ses évaluations et tes commentaires. Plus rien n'y changera, sauf ton bilan et l'appréciation des élèves. Ce geste ne se défait pas : aucun nom ne pourra être retrouvé.
- **A5** (avis, avant tout) : Avant de continuer, vérifie combien de temps ton cégep exige de garder les noms avec les notes (révision de notes, plainte, demande du registrariat). Après ce geste, Luciole ne pourra plus dire à qui appartient une note.
- **A6** (étape 1, le fichier) : Facultatif. Un fichier pour la recherche, hors de Luciole : les résultats du trimestre, sans nom ni DA. Le trimestre anonymisé reste de toute façon dans Luciole. Les surnoms du fichier ne sont pas ceux que les élèves porteront dans Luciole.
- **A7** (titre) : 2. Ce qui disparaît, ce qui reste
- **A8** (étape 2) : Détruit dans Luciole : le nom, le prénom et le DA de chaque élève, son programme, les informations confidentielles, les productions déposées et ce que tu y as tracé à la main, la corbeille et les copies de sécurité de ce trimestre.
- **A9** (étape 2) : Reste : les évaluations avec les niveaux par critère, les notes, tes commentaires et tes rétroactions, les tampons et les codes posés, les présences, les interventions, les services adaptés et la mesure d'aide, ton matériel, ta planification et ta carte d'alignement.
- **A10** (étape 2) : Luciole ne peut pas détruire tes fichiers : les codex déjà enregistrés, les archives et les fichiers exportés de ce trimestre portent encore les noms. Après ce geste, mets ton codex à jour, puis supprime toi-même les anciens fichiers.
- **A11** (étape 2) : Anonymisé ne veut pas dire sans risque : dans un petit groupe, une combinaison rare ou un commentaire peut suffire à reconnaître quelqu'un. Ce que tu as écrit à la main sur un tableau blanc n'est pas relu.
- **A12** (étape 2, si des élèves sont suivis) : 1 élève de ce trimestre est inscrit au suivi d'un trimestre à l'autre. La copie de son dossier y reste sous son nom : ses notes pourraient se recouper avec celles de ce trimestre. / 3 élèves de ce trimestre sont inscrits au suivi d'un trimestre à l'autre. La copie de leur dossier y reste sous leur nom : leurs notes pourraient se recouper avec celles de ce trimestre.
- **A13** (titre) : 3. Relire, puis anonymiser
- **A14** (étape 3, tant que le fichier n’est pas décidé) : Décide d'abord du fichier : prépare-le, ou choisis de ne pas en garder.
- **A15** (bouton) : Préparer l'anonymisation
- **A16** (bouton, pendant la lecture) : Lecture du trimestre…
- **A17** (étape 3) : Prêt : 1 élève recevra un surnom. / Prêt : 24 élèves recevront un surnom.
- **A18** (au-dessus des passages) : Dans les textes, ces mots sont peut-être des noms. Pour chacun, dis ce qu'il devient dans le trimestre.
- **A19** (libellé du champ) : Pour anonymiser et figer, retape le nom du trimestre (« Automne 2025 ») :
- **A20** (bouton final) : Anonymiser et figer
- **A21** (bouton, pendant l’écriture) : Anonymisation en cours…
- **A22** (notification) : Trimestre « Automne 2025 » anonymisé et figé.
- **A23** (notification, suite) : Mets ton codex à jour, puis supprime les anciens fichiers de ce trimestre.
- **A24** (notification, si des fichiers n’ont pas pu être retirés) : Des fichiers de ses productions sont restés dans ce navigateur. Réglages › Données › Maintenance les retrouve.
- **A25** (notification au démarrage) : L'anonymisation du trimestre « Automne 2025 », interrompue, vient d'être terminée.
- **A26** (bandeau du trimestre consulté) : ANONYMISÉ ET FIGÉ
- **A27** (bandeau, suite) : Les productions déposées ont été retirées ; les évaluations, les commentaires et les résultats restent.
- **A28** (rangée de la bibliothèque) : Anonymisé
- **A29** (refus : introuvable) : Trimestre non trouvé
- **A30** (refus : nonClos) : Ce trimestre n'est pas clos. Clos-le d'abord.
- **A31** (refus : actif) : Ce trimestre est ouvert à l'écran. Active un autre trimestre d'abord.
- **A32** (refus : deja) : Ce trimestre est déjà anonymisé.
- **A33** (refus : aucunEleve) : Ce trimestre n'a aucun élève : il n'y a rien à anonymiser.
- **A34** (refus : rouvrir) : Ce trimestre est anonymisé et figé : il ne se rouvre plus.
- **A35** (erreur : fuite) : Rien n'est changé : un nom ou un DA resterait dans le trimestre. Revois les passages laissés tels quels.
- **A36** (erreur : preparation) : Le trimestre n'a pas pu être lu. Rien n'est changé.
- **A37** (erreur : ecriture) : L'anonymisation n'a pas pu se terminer. Recharge la page : Luciole la reprendra où elle s'est arrêtée.
- **A38** (page d'Annoter, production sans fichier ; **validé le 2 janv. 2027, 9 h 19**) : Cette production a été retirée quand le trimestre a été anonymisé. Ses évaluations et ses traces restent.
- **A39** (titre au-dessus de A38 ; **validé le 2 janv. 2027, 9 h 38**) : Production retirée
- **A40** (suite de « Non enregistré : » quand on tente d'écrire ; **validé le 2 janv. 2027, 9 h 38**) : ce trimestre est anonymisé et figé. Seuls le bilan et l'appréciation des élèves s'y écrivent encore.

**A1 à A37, M1, C1, C2, H1, H2 : validés par Grégoire le 2 janv. 2027, 9 h 09.**

### Relecture (`ClotureTrimestre.MOTS.motifs`)

- **M1** (motif d'un passage) : Ce mot est dans ton matériel ou tes notes, et c'est aussi le nom d'un·e élève du trimestre. Si ce n'est pas cette personne, laisse-le.

### Codex (`js/codex.js`)

- **C1** (fenêtre « Ouvrir ce codex ») : Automne 2025 est anonymisé ici, mais ce codex le porte encore avec les noms des élèves : les noms reviendront. / … sont anonymisés ici, mais ce codex les porte encore avec les noms des élèves : les noms reviendront.
- **C2** (notification à la fusion) : Automne 2025 est anonymisé : il ne se fusionne pas. Celui d'ici reste tel qu'il est. / … sont anonymisés : ils ne se fusionnent pas. Ceux d'ici restent tels qu'ils sont.

### Aide (`index.html`)

- **H1** (carte des trimestres, après « Clore définitivement ») : **Anonymiser et figer.** La rangée d'un trimestre clos offre aussi ⋮ › « Anonymiser et figer… » : Luciole détruit les noms, les DA et les productions déposées, et garde le reste. Le trimestre s'ouvre comme avant, chaque élève sous un surnom tiré au hasard, avec ses notes, ses évaluations et tes commentaires. Plus rien n'y change, sauf ton bilan et l'appréciation des élèves ; « Rouvrir » et « Permission d'écriture » n'y sont plus offerts. Ce geste ne se défait pas.
- **H2** (carte « Ce que Luciole fait des noms de tes élèves », après l'étape 3) : **Ou « Anonymiser et figer », pour garder les résultats sans les noms.** Luciole détruit le nom, le prénom et le DA de chaque élève, son programme, les informations confidentielles, les productions déposées, la corbeille et les copies de sécurité du trimestre. Restent les évaluations, les notes, tes commentaires, les présences, les interventions, les services adaptés et la mesure d'aide, sous un surnom que rien ne relie à l'élève. Le trimestre est figé : seuls ton bilan et l'appréciation des élèves s'écrivent encore. Avant de le faire, vérifie combien de temps ton cégep exige de garder les noms avec les notes.
  Anonymisé ne veut pas dire sans risque : dans un petit groupe, une combinaison rare ou un commentaire peut suffire à reconnaître quelqu'un. Les codex déjà enregistrés, les archives et les fichiers exportés portent encore les noms : mets ton codex à jour, puis supprime toi-même les anciens. Si tu ouvres plus tard un codex d'avant ce geste, Luciole te prévient que les noms reviendraient ; une fusion laisse le trimestre anonymisé tel qu'il est. Le mot « anonymisé » est pris ici au sens courant : personne n'a vérifié qu'il répond à la définition du règlement québécois sur l'anonymisation.

## 10. Trouvailles en chemin

Aucune hors du lot.
