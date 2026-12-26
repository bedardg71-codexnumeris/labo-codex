# Consigne de codage : dire quelles notes ont changé

Écrite le 25 déc. 2026 (Opus). Codage : Fable, règle du projet. Version à choisir, en janvier, et en ligne avant l'audit du printemps. **Feu vert de codage : 25 déc., 13 h 38, à lancer une fois la 1.302 codée.**
PR en BROUILLON ; ni fusion, ni release, ni ligne dans `js/changelog-data.js`. Skills à lire : `pratiques-notation`, `integrite-globaux`, `design-interface`.
« Lu » = lu sur `main` (73627a9, 1.292.0). Rien n'a été joué pour cette consigne ; relire sur la base du jour.

## Pourquoi

Engagement 3 de la 2.0 (`PLAN-2026-12-25-sortie-de-la-beta.md`) : si une correction peut changer une note, les Nouvelles le disent et Luciole nomme les élèves touchés, avec l'ancienne et la nouvelle.

## Ce que Grégoire a décidé (25 déc., 13 h 14 à 13 h 34)

1. L'annonce ET la liste, pas l'annonce seule.
2. La liste offre « Garder l'ancienne note », élève par élève, par la « Note retenue » existante.
3. La fenêtre, ses mots et son comportement, ci-dessous.

## La fenêtre (mots validés, 13 h 34)

> **Des notes ont changé**
> Cette version corrige un calcul : *[la correction, en une phrase]*. La note du cours a changé pour 2 étudiant·es.
>
> | Étudiant·e | Avant | Maintenant | |
> |---|---|---|---|
> | Loyal Suricate | 61,2 | 58,4 · sous le seuil de réussite | Garder l'ancienne note |
> | Bernache Fidèle | 74,7 | 75,1 | Garder l'ancienne note |
>
> Une différence peut aussi venir d'une saisie récente que l'ancienne note ne comptait pas encore.
>
> **Plus tard** · **J'ai vu**

- D'abord les élèves qui changent de côté du seuil de réussite.
- Sans geste, la nouvelle note s'applique.
- « Plus tard » : la fenêtre revient à la prochaine ouverture. « J'ai vu » : elle ne revient plus.
- Aucune note changée : rien ne s'affiche.

Tout autre mot (singulier « 1 étudiant·e », note qui passe au-dessus du seuil, note absente d'un côté, état après « Garder l'ancienne note ») se PROPOSE à Grégoire dans le rapport.

## Ce qui est lu

- `<trim>_indicesCP[da].actuel` garde `P` au dixième, `pratique`, `date` et `noteConstructible`. Il ne garde PAS la version qui a calculé.
- `_calculerEtStockerIndicesCPInterne` (`js/portfolio.js`) est le seul à écrire cette clé dans l'application. Il l'écrase à chaque recalcul : ouverture du Suivi, évaluation enregistrée, jeton, changement de pratique. C'est donc LÀ que l'ancienne note se perd.
- Il ne recalcule que les élèves lus pour le groupe-cours actif, avec la pratique de ce groupe.
- Non constructible : `P` vaut 0 et `noteConstructible` vaut `false`. Ne jamais lire ce 0 comme une note.
- `window.NoteRetenue.fixer(da, note, calculee)` écrit la note retenue par le témoin.

## Le montage proposé

1. **Déclarer.** Une constante tenue à la main liste les versions qui changent un calcul : numéro, phrase de la correction, familles de pratiques touchées. Une version ordinaire n'y ajoute rien et n'affiche donc rien. La phrase est la même que celle des Nouvelles, validée par Grégoire.
2. **Marquer.** Chaque entrée écrite dans `indicesCP` porte la version du calcul : le numéro de la dernière correction déclarée, pas celui de l'application. Sans marque, l'entrée date d'avant toutes les corrections déclarées. ⚠ `db.setSyncSiChange` ignore les horodatages : vérifier que la marque s'écrit même quand la note ne bouge pas.
3. **Comparer avant d'écraser.** Même élève, même pratique, marque plus ancienne, écart d'au moins un dixième : ranger l'ancienne et la nouvelle dans une clé à part, par trimestre. L'écriture de l'écart précède celle de l'indice. Si deux corrections se suivent sans « J'ai vu », garder la PREMIÈRE ancienne note.
4. **Montrer.** Au démarrage, une fois l'application prête, pas pendant un parcours assisté ni dans la démo.
5. **Garder l'ancienne.** `NoteRetenue.fixer(da, ancienne, nouvelle)`. Le bouton n'existe pas si l'ancienne note n'était pas constructible.

La nouvelle clé s'inscrit dans `docs/DATA-OWNERSHIP.md`. Décider et dire si elle voyage avec le codex : proposé, oui, sinon la liste se perd en passant du Mac à l'iPad.

## Les cas à tenir

| Cas | Attendu |
|---|---|
| Plusieurs groupes | Aucun écart perdu : un groupe non actif garde son ancienne note jusqu'à son propre calcul. À l'ouverture, montrer tous les groupes si le calcul peut se faire en lecture seule ; sinon, montrer chaque groupe quand il devient actif, et le dire au rapport |
| Un même DA dans deux cours | Une seule entrée pour les deux (lu). La comparaison exige la même pratique ; mesurer le reste, ne pas refondre la clé dans ce lot |
| Pratique changée ou retouchée par l'enseignant | Pas une correction de Luciole : rien dans la liste |
| Note retenue déjà fixée | L'élève n'est pas dans la liste, sa note ne change pas ; l'alerte existante suffit |
| Trimestre clos ou archivé | Jamais lu, jamais recalculé, jamais dans la liste. A2025 et H2026 ne se rouvrent pas |
| Codex d'une version antérieure | Même règle : ses entrées sans marque se comparent |
| Mode anonymisé | Les noms de remplacement, comme ailleurs |
| Service d'aide | Pas de note de cours : rien |

## Ce qui est refusé

- Garder l'ancien moteur de calcul pour rejouer l'ancienne note.
- Montrer un écart après une version qui ne déclare aucune correction.
- Écrire quoi que ce soit dans les évaluations.

## Bancs exigés

1. Pour chacune des quatre familles : ancienne note rangée, correction déclarée, nouvelle note ; la liste donne les deux. Le banc doit rougir si l'écriture de l'indice précède celle de l'écart.
2. Version sans correction déclarée, avec une note en retard : rien ne s'affiche.
3. Chaque ligne du tableau des cas.
4. « Garder l'ancienne note », puis rechargement : la note retenue tient, au profil, au tableau et à l'export.
5. « Plus tard », puis « J'ai vu », avec rechargement entre les deux.
6. Par l'écran, WebKit, à 1180 et 820 px, en clair et en sombre ; captures au rapport.

La première correction réelle n'existe pas encore : les bancs déclarent une correction fictive, qui ne part jamais dans la version publiée.

## Limites à écrire au rapport

- Une note rangée en retard sur les données donne un écart sans lien avec la correction. La fenêtre le dit.
- Les corrections de la 1.294 (#738) sortent avant ce lot : leurs écarts ne seront pas listés.
- La note d'une production n'est pas couverte, seulement la note du cours.
