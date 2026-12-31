# Les essais instables qui restent : reprise du 31 décembre (Fable)

31 décembre 2026. Branche `essais/instables-restants-fable-2026-12-31`, posée sur `assemblage/1.318.0-2026-12-31` (621472c9e). Rien n'est poussé sur l'assemblage ni sur la PR 410. Rien n'est fusionné.

Liste de départ : `LISTE-2026-12-31-restants-pour-fable.md` (dossier du projet, `plan-essais-instables/`).

**Mesuré où.** Le nuage (WebKit de Linux, Playwright 1.60.0 ; Chromium pour les constats) et les Mac de GitHub (macOS 26, WebKit de Playwright 1.60.0 et 1.66.1), sans reprise. Le Mac de Grégoire, Safari et l'iPad n'ont rien dit : rien n'y a été joué.

« Établi » = mesuré. « Inféré » = déduit, pas mesuré.

## 1. Un défaut de Luciole déjà réglé par la 1.318 : `demarche-grille:306`

**Établi.** Quand une donnée s'enregistre, la chaîne d'étapes remet le texte de chaque étape (`poserEtats`, `js/chaine-etapes.js`). Si cela tombe entre l'appui et le lever sur une étape, WebKit perd le clic. Le cadre des démarches retenait ce redessin pendant un appui, sauf quand l'appui commençait dans les 50 ms du précédent. Le correctif e591140db de la 1.318 ferme ce trou.

Sonde, WebKit du nuage, appui de 150 ms : clic perdu 3 fois sur 3 avec le `demarche-cadre.js` de la 1.317, compté 3 fois sur 3 avec celui de l'assemblage.

Essai neuf dans `demarche-grille-2026-12-30.spec.js` (« une étape touchée dans les 50 ms d'un autre appui ») : rouge 3 sur 3 sans e591140db, vert 5 sur 5 avec. Aucun code de l'application n'est à ajouter.

## 2. Un défaut mineur de Luciole, réparé : le témoin d'enregistrement

`temoin-enregistrement-lot-b:462`, ligne 489. **Établi** : ce n'est pas un bouton sous le témoin. C'est l'erreur de page « ResizeObserver loop completed with undelivered notifications ». Sous 780 px, le témoin « Non enregistré » est posé dans la page. Quand cette page se cache (Annoter en plein écran), son observateur le déplaçait pendant sa propre notification. Le navigateur lève alors cette erreur, que `rapport-bug.js` inscrit au rapport de bug. Aucun geste n'est perdu et rien ne se voit à l'écran.

Correctif : `js/temoin-enregistrement.js`, le témoin se replace à l'image suivante. Avant : 2 rouges sur 8 dans le nuage. Essai neuf (« le témoin posé dans une page qui se cache redevient flottant, sans erreur de page ») : rouge 3 sur 3 sans le correctif, puis 30 verts sur 30 avec l'essai du placement.

**Un fichier servi change** : le jeton anticache de `temoin-enregistrement.js` est à refaire à l'assemblage. La sentinelle `sentinelle-anticache-fichiers-modifies` est rouge d'ici là, pour cette seule raison.

## 3. Essais accordés, la cause mesurée

| Essai | Cause | Avant | Après |
|---|---|---|---|
| `tableau-blanc-objets:793` | L'essai agissait pendant l'animation d'entrée de la section (`apparition`, 0,3 s). La scène est alors 17 px plus bas pendant un instant, et l'appui tombe à côté de l'objet. Journal des Mac de GitHub : au moment de l'appui raté, la scène est à 313 px au lieu de 296, et l'animation finit 9 ms plus tard. L'essai attend la fin de l'animation. | 10 rouges sur 230, Playwright 1.66.1 seulement (0 sur 40 avec la 1.60.0) | voir § 6 |
| `constats-2026-12-30`, « au clavier » | L'essai tapait dans les 150 ms de l'arrivée dans Suivi. `navigation.js` redessine la liste 100 puis 150 ms après l'arrivée, sans rendre le curseur à la commande. L'essai attend que la liste soit posée. | 16 rouges sur 16, Chromium, nuage | 24 verts sur 24 |
| `reserve-hors-ligne-lot-b:336` | La page s'inscrit d'elle-même au service worker quelques secondes après son chargement (`inscrireAuRepos`). Si cela tombe après la publication de N+1, le navigateur tente l'installation une seconde fois : le journal porte deux échecs à une seconde d'écart (relevé sur un Mac de GitHub), et la réserve neuve se remplit de nouveau avant d'être jetée. L'essai juge la première tentative refusée et admet la reprise. | 1 sur 7 (nuage chargé, mandat de la 1.318), 1 sur 4 (Mac de GitHub, 1.66.1) | voir § 6 |

Pour le tableau blanc, **Luciole ne perd pas de geste** : il faudrait toucher un objet dans les 10 ms où l'animation finit, 0,3 s après l'ouverture de l'outil.

Pour la réserve, deux tentatives au lieu d'une ne sont pas un défaut : chaque vérification peut tenter l'installation, et chaque échec laisse l'ancienne version entière.

Pour les constats, la fragilité est réelle (un redessin tardif ne rend pas le curseur), mais hors d'atteinte d'une main. Inscrit ici, non corrigé.

## 4. Essais accordés sans reproduction

Ces essais lisaient une seule fois un état qui peut arriver un instant plus tard. Ils attendent maintenant la condition. Aucun n'a rougi ici, donc la preuve « rouge sans, vert avec » manque.

| Essai | Accord | Rejoué avant l'accord |
|---|---|---|
| `tableau-de-notation-1:588` | le titre de la colonne est attendu dans la bande ; la case active est vérifiée d'abord | 70 verts sur 70 (nuage), 12 sur 12 (Mac de GitHub) |
| `comparaison-parcours-guide:158` | les clés changées sont relues jusqu'à ne tenir que la clé du parcours ; l'échec nomme une clé en trop | 12 sur 12 (Mac de GitHub) |
| `palette-evaluation-un-defilement-1214:195` | la molette part quand le plein écran ne bouge plus | 30 sur 30 (Mac de GitHub, 1.66.1) |

## 5. Non revus, sans cause

Rejoués sur les Mac de GitHub avec Playwright 1.60.0, sans un seul rouge. Rien n'est changé.

| Essai | Passages verts |
|---|---|
| `parcours-8-commentaires:857` | 12 sur 12 |
| `nous-faisons-evaluer-2026-11-20:37` (bulle 6 et ligne 160) | 40 sur 40 |
| `bulle-fixe-2026-11-19:28` | 40 sur 40 |
| `parcours-5-monter-ton-cours`, « les sept étapes » | 20 sur 20 |
| `registre-longitudinal-915:231` | 20 sur 20 |

**Le démarrage qui ne finit pas en 30 s** est revenu une fois, dans un autre essai : `temoin-enregistrement-lot-b:401` (1 sur 228 passages du lot). C'est le symptôme relevé pour `registre-longitudinal-915:231`. Il ne tient donc pas à un essai en particulier. Cause non établie.

**Vu en passant, hors de la liste** : `tableau-blanc-objets:181` (« formes, lignes, symbole, code et texte ») rougit dans le nuage, 2 fois sur 3, à la comparaison de l'encre après rechargement. Rouge aussi sans mes retouches. Sur les Mac de GitHub : voir § 6. Non traité.

## 6. Vérification sur les Mac de GitHub, après les accords

Mac de GitHub, macOS 26, sans reprise. Rien n'a été joué sur le Mac de Grégoire, dans Safari ni sur l'iPad.

| Lot | Outil | Résultat | Passage |
|---|---|---|---|
| Les essais accordés et les deux essais neufs, répétés | Playwright 1.60.0 | 212 verts, 0 rouge (32 sautés par les fichiers eux-mêmes) | 53031390578 |
| Les mêmes | Playwright 1.66.1 | 127 verts, 1 rouge : `reserve-hors-ligne-lot-b:336`, avant son second accord (§ 3) | 53031390578 |
| `reserve-hors-ligne-lot-b:336`, après le second accord, 16 fois | 1.60.0 puis 1.66.1 | 16 verts sur 16, deux fois | 53033190309 |
| `tableau-blanc-objets:797` (l'ancien :793), 120 fois | 1.66.1 | 120 verts sur 120 (10 rouges sur 230 avant l'accord) | 53031932693 |
| `tableau-blanc-objets`, le fichier entier, 3 fois | 1.66.1 | 63 verts, 0 rouge (24 sautés) | 53031390578 |
| `palette-evaluation-un-defilement-1214`, le fichier, 8 fois | 1.66.1 | 32 verts sur 32 | 53031932693 |

Limite : pour les trois essais du § 4, ces passages verts ne prouvent rien de plus qu'avant, puisqu'ils n'avaient pas rougi avant l'accord non plus.

## 7. Ce qui reste

- Le Mac de Grégoire : rien n'y est joué. À faire au signal du coordinateur : les essais des § 1 à 4, puis la suite de la PR 369 (Playwright 1.66.1), où `pratique-std-voyage:337` reste à rejouer.
- Vitest : 17 714 verts ; seule la sentinelle du jeton anticache est rouge (§ 2).
- Branche jetable `mesure/instables-fable-2026-12-31` : à supprimer une fois la PR lue.

Passages GitHub : 53026218665 (avant), 53028069179 et 53029566753 (sondes du tableau blanc), 53031390578 (après).
