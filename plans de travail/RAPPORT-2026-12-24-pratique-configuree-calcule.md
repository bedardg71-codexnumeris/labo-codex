# Rapport : la pratique configurée est celle qui calcule (1.300, lot A)

24 décembre 2026 (Fable, nuage). Fiches #465 et #1347. Consigne : `plan-1.300/CONSIGNE-2026-12-24-evaluer-et-suivre.md` (fichiers du projet).

- Branche : `lot/1.300-A-pratique-configuree-calcule-2026-12-24`, partie de `essai/reunion-provisoire-1.290-1.293-2026-12-24` (`1a88c8677`).
- PR en brouillon. Ni fusion, ni release, ni ligne des Nouvelles.
- Données : pratiques, copies et jugements fictifs ; pack de démo ; codex fictifs de l'audit d'intégrité. Aucune donnée de personne.

## À savoir en premier : une correction change des notes

**Une variante dérivée, puis retouchée, ne calculait pas comme elle était réglée.** « Dériver une variante » (Labo › Exploration des pratiques) écrit dans la copie un instantané (`.config`) à côté des réglages que la fiche et l'assistant éditent. Une maquette adoptée le garde. Le moteur lisait l'instantané en premier ; ni la fiche ni l'assistant ne l'écrivent.

Mesuré sur des pratiques fictives, avant la correction :

| Geste sur la variante | Réglage affiché | Ce que le moteur faisait | Après |
|---|---|---|---|
| Dénotation : une cible retirée dans la fiche | une cible, cochée | la cible retirée restait exigée : 80 plafonné à 59 | 80 |
| Dénotation : une cible ajoutée | trois cibles, deux cochées | la cible ajoutée n'était pas exigée : 80 certifié | 59 |
| Type changé (sélection vers cumulative) | cumulative | famille et méthode de l'instantané, aucune performance à l'instance | cumulative, 75 |
| Dénotation rendue à un autre type | cumulative | méthode du jugement gardée par l'instantané | cumulative, 75 |
| Nombre de productions retenues, 2 vers 4 | 4 | note du profil juste (75) ; l'instance et le Comparateur lisaient 2 | 4 partout |

Vu aussi dans la vraie page (Chromium) : `variante-retouchee-465.spec.js`, 0,59 devient 0,80 ; rouge quand on remet l'ancien ordre.

**Qui est touché.** Seulement une pratique qui porte un instantané ET qu'on a retouchée depuis : une variante dérivée dans l'Exploration, une maquette adoptée. « Dupliquer » de la fiche et de la bibliothèque ne crée pas d'instantané (lu : `dupliquerPratiqueMateriel`, `dupliquerPratiqueBibliotheque`).

**La liste demandée par la règle du lot.** Lecture de chaque pratique par le registre d'avant et par celui d'après, telle quelle puis copiée à sa naissance : 78 pratiques, 156 lectures, **0 écart**. Sources : les trois pratiques de la démo, les six modèles prédéfinis, les pratiques des codex fictifs de huit versions (1.154 à 1.287) et du jeu réuni. Aucune pratique de la démo ne porte d'instantané : aucune note, aucun niveau, aucun défi de la démo ne bouge.

Inférence, non mesurée : dans un vrai trimestre, une note change seulement si une variante retouchée y est la pratique d'un groupe. Aucun outil n'a été lancé sur de vraies données.

La consigne demandait de montrer une telle trouvaille avant de la corriger. La correction est codée dans un commit à part (`cda8bdaeb`), retirable seul, pour que la décision porte sur du mesuré. Elle attend ta validation (point 1).

## Relevé des sept sous-points de #465

| # | Sous-point (août) | État au 24 déc. | Preuve |
|---|---|---|---|
| 1 | Dénotation : note absente rendue sans note, jamais 0 ; identifiants de cibles stables | Déjà vrai (E14 du 28 oct. ; #717) | banc, bloc 1 |
| 2a | Spécifications : une seule forme écrite | Déjà vrai (#708, #935) | banc, bloc 2a |
| 2b | `configuration.*` prime sur `.config` | **Faux, corrigé** | banc, bloc 2b ; spec Chromium |
| 2c | Un seul emplacement pour les jetons | Tenu par un seul lecteur ; trois emplacements restent en base | banc, bloc 2c |
| 3 | Le gestionnaire passe par la résolution unique | Déjà vrai (lot N1a) | banc, bloc 3 |
| 4 | Échelle introuvable : pas de repli sur une autre échelle | Déjà vrai (#590) | banc, bloc 4 |
| 5 | Cache vidé au changement ou à l'enregistrement | **Faux, corrigé** | banc, bloc 5 |
| 6 | Diagnostics cumulative et spécifications rebranchés | Cumulative : déjà vrai. Spécifications : hors contrat, sans lecteur | banc, bloc 6 |
| 7 | Repli des anciennes copies `.config` | **Faux dans l'assistant, corrigé** ; reste la fiche | banc, bloc 7 |

Banc : `tests/unit/banc-465-pratique-configuree-calcule-2026-12-24.test.js`, 28 essais. Avant les corrections : 11 rouges (6 du bloc 2b, 2 du bloc 5, 3 du bloc 7).

### Ce qui a été corrigé

- **2b** (`cda8bdaeb`, `pratique-registre.js`). Ordre de lecture pour la famille, la méthode, les cibles, le portfolio et les seuils : la racine, puis `configuration`, puis `.config`. Une pratique sans `.config` se lit comme avant. L'échelle intégrée garde son ordre (#579, décidé le 8 déc.).
- **5** (`29239a2d7`). Le cache de `obtenirPratiqueActive` ne comparait que l'identifiant. Son seul lecteur est la saisie du jugement en dénotation : après un enregistrement par l'assistant, ou dans un autre trimestre qui porte une pratique du même identifiant, elle recevait les anciennes cibles. Le cache est retiré ; les calculs résolvaient déjà à chaque lecture. Aucune note ne dépend de ce cache (lu : un seul appelant).
- **7** (`e38cd49c9`). L'assistant ouvrait une pratique de forme ancienne sans type ni portfolio. Il relit maintenant ce que le moteur lit (`formeCanoniqueDeLaPratique`). Lecture seule.

### Ce qui reste, nommé

- **Jetons (2c).** Trois emplacements existent encore en base. Un seul lecteur, un seul ordre ; la fiche se dit inerte quand les jetons sont réglés ailleurs. Les réunir demande de réécrire des pratiques enregistrées.
- **Forme ancienne (7), deux trouvailles non corrigées.** Mesuré sur une pratique fictive `.config` seul qui donne 75 :
  - la fiche de gestion la remplit depuis `configuration` seul ; l'enregistrer écrit une configuration partielle, et la pratique perd sa note (75 devient « aucune note », avec la phrase « sa configuration de portfolio est absente ou incomplète ») ;
  - une variante qu'on en dérive naît sans note, même phrase.
  Stock concerné : copies d'avant le 21 juin 2026 et anciens imports (l'ancien import par fichier n'a plus de bouton, lu).
- **Diagnostics de « Par spécifications » (6).** `identifierPattern` rend un mot là où les autres rendent un objet ; la cible d'intervention vaut toujours « Aucun ». Aucun écran ne les lit depuis #551 : un essai du banc rougira si un écran se met à les lire.
- **`Object.keys(PRATIQUES_PREDEFINES)`** rend les noms des constantes, pas les identifiants. Aucun effet trouvé (migration d'une forme ancienne). Non corrigé, comme demandé.

## #1347 : « Dénotation » choisie sans cible

Déjà en place, et gardé. `denotation-sans-cible-1347.spec.js` est vert sous Chromium sur cette base :
- l'avis paraît au moment du choix dans le menu (le choix déclenche l'enregistrement, qui refuse) ;
- le témoin dit « Non enregistré » et reste affiché jusqu'à la première cible : le menu ne montre donc pas un type non enregistré sans le dire ;
- rien n'est écrit avant ; la première cible enregistre le type.

Limite : si on ferme le témoin à la main, le menu montre « Dénotation » sans autre mot jusqu'à ce qu'on quitte la fiche. Aucun code changé.

## Essais

- Vitest entier : 15 881 essais, 3 rouges au dernier passage complet. Deux sont attendus avant une release (`sentinelle-anticache-fichiers-modifies`, `sentinelle-825-ouverture-immuable`). Le troisième venait du banc neuf (cliquet #858), corrigé puis rejoué seul : vert.
- Chromium, dix fichiers des écrans de pratiques : 59 verts, 2 rouges. Les deux rougissent aussi sur la base seule (`1a88c8677`), rejoués à part : `fiche-composee-2026-12-02` (« D · la page ne saute pas ») et `pratique-restee-en-denotation-2026-12-04` (l'avertissement ne paraît pas).
- Non joués : le reste de Playwright, WebKit, Safari, iPad.

## Ce qui se croise avec les autres lots

- `js/pratiques/pratique-registre.js`, `js/wizard-pratique-v2.js` : aucun autre lot de la 1.300 ne les nomme dans la consigne.
- `tests/fixtures/cliquets/complexite-fonctions-30.json` : une ligne (`construireConfigComplete` 49 → 40). Fichier commun, conflit possible à l'assemblage : garder la valeur la plus basse.
- `BACKLOG.md` : deux notes sous #465 et #1347.

## À valider par Grégoire

1. **La correction 2b** (variante retouchée) : la garder ? Elle change la note d'une variante retouchée ; la démo ne bouge pas.
2. **Forme ancienne** : corriger aussi la fiche de gestion et la dérivation, ou laisser (stock d'avant le 21 juin, le refus est dit en clair) ?
3. **Jetons** : laisser les trois emplacements sous un seul lecteur, ou ouvrir un lot qui réécrit le stock ?
4. **Diagnostics de « Par spécifications »** : laisser tant qu'aucun écran ne les lit ?
5. **T1, mots de #1347.** Aujourd'hui : « Non enregistré – Modifier la pratique : ajoute au moins une cible : sans cible, aucune note ne peut dépasser 59. » Proposé, non codé : « Non enregistré – Modifier la pratique : la dénotation attend au moins une cible. Sans cible, aucune note ne peut dépasser 59. »
6. **Fermer #1347** une fois T1 tranché ; **#465 reste ouverte** avec ce qui reste ci-dessus.

## Biais possibles de ce rapport

- Le relevé « déjà vrai » s'appuie sur des bancs écrits aujourd'hui par la session qui conclut ; les valeurs attendues sont calculées à la main, mais les cas sont choisis par elle.
- « 0 écart » porte sur la lecture des pratiques par le registre, pas sur un recalcul de chaque note de la démo. L'inférence (aucune pratique de la démo ne porte d'instantané, donc rien ne bouge) est solide mais reste une inférence pour les notes elles-mêmes.


## Suite du 24 déc., 15 h 04 : validé par Grégoire

Grégoire répond « validé » au lot des six points. Fait : les mots T1 sont codés (motif de l'éditeur de cibles, témoin et notification), trois bancs suivent les nouveaux mots, #1347 est fermée au BACKLOG. Lu ainsi par Claude, à corriger s'il le faut : le point 1 est gardé ; les points 2 et 3 restent inscrits sous #465, sans lot lancé ; le point 4 est laissé.
