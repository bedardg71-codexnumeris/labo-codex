# Rapport — « Observer » dans les services, lot 4 de la 1.280 (17 déc. 2026)

Fil « Coder Observer dans les services (1.280, lot 4) » (Fable). Parti de main `51a4fe6` (1.279.0). Branche
`lot/observer-dans-les-services-1.280`. PR en brouillon vers main ; ni fusion, ni release, ni mise en ligne.
Cadrage : `plans de travail/CADRAGE-2026-12-17-lot-4-observer-dans-les-services.md`.
Textes : `plans de travail/TEXTES-2026-12-17-observer-dans-les-services.md` (O1 à O30, VALIDÉS tels quels par Grégoire le 17 déc. 2026, 18 h 16 (Toronto)).

## 1. Ce qui est livré

- **La porte.** Sur l'écran « Dossiers » de la vue du service, au-dessus de la liste, dès qu'un dossier existe : le
  bouton « Observer » et sa phrase (`VueOrthopedagogie.observer`). Sans processus, ou sans personne à observer, la vue
  le dit et rien ne s'ouvre.
- **L'écran.** Celui de « Par standards », en un troisième mode (`ctx.mode = 'service'`, js/observation-cibles.js) : on
  choisit un processus, puis les dossiers défilent un à un. Origine observation / conversation, tampons d'observation,
  critères du processus (« Respecté » / « Non respecté »), texte bref. Aucun niveau (S1).
- **Qui défile (A et C).** Tous les dossiers du service (`DossiersService.dossiersAObserver`). Dans un service adapté, un
  dossier sans épisode en cours est sauté et l'écran dit combien le sont. Au centre d'aide, personne n'est sauté :
  l'épisode suit le trimestre et l'écriture l'ouvre (`calerSurTrimestre`, inchangé).
- **L'écriture (B).** Par le magasin du service (`magasinObservations`, sans séance) : l'observation va dans
  `dossiersService`, dans l'épisode en cours, à la date du jour. Rien ne s'écrit dans le trimestre. Sans magasin, l'écran
  refuse de s'ouvrir en mode « service ».
- **La relecture (S2).** Dans le dossier, une trace venue d'une conversation porte le mot « Conversation » ; les tampons
  se lisent par leur nom ; un critère « Non respecté » se lit avec sa mention. Une trace d'avant se rend comme avant.
- **Pas de présences.** Un service n'a pas de feuille de présences : « absent aujourd'hui » n'est jamais dit, et le mode
  « service » ne lit pas les présences du trimestre.

## 2. Le stock : source ou stock ?

Aucun champ neuf, aucune version neuve (`dossiersService` reste en version 2), rien de réécrit. Le lot remplit trois
champs existants de valeurs que le formulaire du dossier n'écrivait pas : `origine: 'conversation'`, `tampons` non vide,
`criteres[].respecte: false`. Schéma mis à jour : `docs/orthopedagogie/SCHEMA-dossiers-service.md`. Les observations déjà
écrites chez les gens ne changent pas et se lisent comme avant.

## 3. Ce que j'ai supposé

CONFIRMÉ tel quel par Grégoire le 17 déc. 2026, 18 h 18 (Toronto), S1 à S7 : « C'est surtout avec l'usage qu'en feront
les enseignants cet hiver que nous saurons si nous avons des ajustements à faire. Mais pour l'instant, c'est un très bon
point de départ. » À revoir donc à l'usage, cet hiver, pas avant.

- **S1 et S2 du cadrage**, codées telles quelles : aucun niveau à Observer ; « Conversation » dite en un mot.
- **S3. Un dossier sauté n'apparaît pas du tout** dans le carrousel ; l'écran du choix dit seulement combien le sont
  (O18). L'autre lecture possible : le montrer grisé, avec son nom.
- **S4. L'étiquette d'une trace sans niveau reste « Remarque »**, même faite de tampons seuls ou de coches seules. En
  « Par standards », la règle du 24 nov. réserve « remarque » à un texte écrit ; je ne l'ai pas portée ici pour ne pas
  changer ce que les dossiers affichent déjà.
- **S5. Au centre d'aide, tous les dossiers défilent**, y compris ceux d'étudiant·es qui ne sont pas revenu·es ce
  trimestre. Inscrire pour l'un d'eux ouvre son épisode du trimestre, comme toute écriture au centre d'aide.
- **S6. Les tampons sont ceux de l'enseignant·e** (les catégories d'observation de l'appareil), les mêmes qu'en classe :
  le service n'a pas de jeu à lui.
- **S7. Le bouton est sur « Dossiers » seulement**, pas sur l'accueil de la vue.

## 4. Trouvailles

- *Inscrit et continué* : les deux bilans à copier (js/orthopedagogie/bilan-individuel.js, bilan-centre-aide.js) ne disent
  ni l'origine ni les tampons d'une observation. Hors du lot.
- *Inscrit et continué* : quand le magasin refuse l'écriture (stock illisible), l'écran Observer ne dit rien : le bouton
  ne fait simplement pas avancer. C'est le comportement d'avant en « Par standards » ; le motif du service se perd dans
  `InscriptionsCibles._ajouterAuStock`. Hors du lot.
- *Commenté* : l'en-tête de js/observation-criteres.js disait la porte « non offerte dans un service (SUPPOSÉ) » ; corrigé.

## 5. Conflits probables avec la PR 166 (bibliothèque de tampons, lot 2)

Mesuré par une fusion d'essai (`git merge-tree`) de cette branche avec `lot/bibliotheque-tampons-montre-tout-1.280`
(5f6b877) : **aucun conflit de texte**. Un seul fichier en commun, `index.html`, sur des lignes différentes (jetons de
cache). La PR 166 ne touche ni `tamponsDObservation`, ni `imageDuTampon`, ni `ouvrirEditionRetroObservations`, les trois
fonctions que l'écran Observer lit.
À surveiller à l'assemblage, sans que je puisse le mesurer ici :
- un tampon « retrouvé » ou retiré (PR 166) entre-t-il dans `tamponsDObservation` ? Si oui, il s'offrirait à Observer
  dans un service comme en classe ; le banc `sentinelle-tampons-observation-lot-2-observer` le dira ;
- ce banc a une ligne retouchée ici (la liste des lecteurs de `lireTampons` gagne la vue du service) ; la PR 166 ne
  touche pas ce fichier ;
- jetons de cache : j'ai pris `20261217o` (cinq fichiers) ; la PR 166 a `20261217p` et `q`, la PR 165 les siens.

## 6. Essais

- Vitest, suite entière : 14 743 verts (1 096 fichiers), 0 rouge.
- Banc neuf `tests/unit/sentinelle-observer-dans-les-services-1-280.test.js` : 19 essais (OS-QUI, OS-POR, OS-ECR,
  OS-REL, OS-CAL, OS-ANO, OS-MAG).
- Banc neuf `tests/integration/ortho-observer-dans-les-services.spec.js` : le chemin entier à 1180 et 820 px, vert sur
  le Chromium du nuage. **WebKit non joué** (Mac, à l'assemblage). **iPad non vérifié.**
- Voisins rejoués sur Chromium, verts : tampons-observation-lot-2-observer (17), ortho-lot-1 (3), ortho-lot-2 (5),
  anonymisation-vue-ortho-bascule (1).
- Sentinelles retouchées : `sentinelle-tampons-observation-lot-2-observer` (la vue du service lit `lireTampons`).

### Vérification adverse (break-tests, 17 déc.)

Chaque casse a rougi le banc neuf, puis le code a été rétabli :
1. écriture sans magasin : 6 rouges ; 2. personne n'est sauté : 4 rouges ; 3. présences lues dans un service : 8 rouges
ou plus ; 4. origine tue dans le dossier : 1 rouge ; 5. calage oublié au magasin : 1 rouge ; 6. garde du magasin
retirée : 1 rouge ; 7. vrai nom en anonymisation : 3 rouges.

## 7. Pour l'assemblage

- Rejouer le banc d'intégration neuf sur WebKit ; essai iPad d'une main (cibles de 44 px mesurées sur Chromium seulement).
- O1 à O30 sont validés (17 déc., 18 h 16). Les suppositions du § 3 sont confirmées (18 h 18). Reste la ligne des Nouvelles, au bas du fichier des textes.
- Aucun rouge attendu de ce lot (aucun pack de démo touché).
