# Rapport — l'assistant de pratique repensé (4 déc. 2026)

**Branche** : `lot/assistant-pratique-2026-12-04`, partie de `origin/main` (`d6bdb485d`). Rien dans `main`. Ni bump ni changelog.
**Inventaire** : `plans de travail/INVENTAIRE-2026-12-04-assistant-et-fiche.md`. L'arrêt prévu après l'inventaire n'a pas joué : chaque réponse du parcours a un champ que la fiche lit déjà.
**Fait** : les points A à H sont codés. **Reste** : le verdict WebKit (Safari, iPad), que cette session ne peut pas prendre, et la relecture des huit mots proposés.

⚠ **Écart avec le mandat, à savoir** : le mandat demandait de partir de `lot/points-i-2026-12-02` si elle contenait `main`. Mesuré (`git merge-base --is-ancestor d6bdb485d origin/lot/points-i-2026-12-02`, code 1) : elle ne le contient pas. Le lot part donc de `origin/main`.

---

## Une note peut-elle changer ?

**Par ce lot : non pour toute autre pratique, et non pour une pratique rouverte dont aucune réponse n'est changée.** Une réserve, antérieure au lot, est dite plus bas.

Ce qui est mesuré, et comment :

1. **Créer ou modifier une pratique ne touche aucune autre pratique.** Essai unitaire (section E de `sentinelle-assistant-pratique-2026-12-04`) : une pratique témoin est comparée octet pour octet avant et après une création, puis avant et après une modification. Essai navigateur (`assistant-pratique-2026-12-04.spec.js`) : même comparaison dans l'application réelle, après une création par les vrais boutons.
2. **Une pratique rouverte et réenregistrée sans réponse changée garde son calcul.** Essai unitaire (section D) sur huit pratiques de banc : cumulative, hybride par règle, hybride par reprise, type qui sélectionne à règle « tous », règle « récents parmi les meilleurs », jetons actifs sans nombre, deux blocs, par spécifications. Sont comparés : `type`, `variante`, `configuration`, `calcul_note`, `reglesSpeciales`, `jetons`. Essai navigateur : même comparaison sur une hybride, par les vrais écrans.
3. **Une réponse changée change son champ et rien d'autre du calcul.** Deux essais unitaires : la règle d'une hybride, puis la règle du bloc « Sélection » d'une pratique à deux blocs.
4. **Le calcul lui-même n'est pas touché** : aucun fichier de `js/pratiques/` qui calcule n'est modifié (`pratique-registre.js` ne perd que dix mots d'affichage orphelins). Les 1014 fichiers Vitest sont verts, dont tous les essais de construction de la note.
5. **Aucune écriture d'office.** L'assistant n'écrit qu'à l'enregistrement, sur la pratique ouverte. Aucune migration, aucun passage sur les pratiques déjà enregistrées.

**La réserve (code d'avant le lot, même sortie mesurée sur `main`)** : quand on réenregistre par l'assistant une pratique **à deux blocs**, l'assistant reconstruit les poids des deux blocs depuis les modalités d'évaluation (65 et 35 par défaut) au lieu de garder ceux de la fiche. Si les poids réglés dans la fiche diffèrent de ceux des modalités, la note de cette pratique peut changer. Le lot ne l'introduit pas et ne l'aggrave pas ; il ne le corrige pas non plus. Issue : **inscrire et continuer** (trouvaille 1 ci-dessous). ⚠ Ce n'est pas mesuré sur des données réelles : c'est une lecture du code, confirmée sur une pratique de banc.

Ce qui n'est **pas** mesuré : le comportement sous WebKit, et toute donnée réelle (les bancs partent d'un espace vide).

---

## Ce qui est changé, et où

**`js/wizard-pratique-v2.js`** (l'assistant)

| Point | Ce que l'écran fait maintenant |
|---|---|
| A | L'entrée a trois portes : « Partir d'un modèle », « Je sais ce que je veux », « Décrire ma pratique », sous le titre « Comment veux-tu créer ta pratique de notation ? » |
| B | « Je sais ce que je veux » montre les trois cartes de famille, **lues dans les mots de la vue simple** (`VueSimple.MOTS.familles`), chacune avec son bouton. « Choisir l'alternative » mène à trois pratiques. « Choisir l'hybride » sans reprise ni règle qui retient est refusé avec la phrase de la vue simple |
| C | Question 1 : « Comment veux-tu construire la note de ton cours ? », trois réponses |
| D | Branche cumul : la reprise, puis les résultats qui comptent |
| E | Branche objectifs : « Comment décides-tu qu'un objectif est atteint ? », trois réponses |
| F | « Je ne suis pas certain·e » pose **une** question et renvoie dans D ou E. L'inférence comportementale est retirée |
| G | La modification s'ouvre sur le verdict, avec un bouton pour revenir aux questions. Les réponses sont relues de la pratique enregistrée |
| H | Aucun verdict ne mentionne 60 % (gardé par un essai sur chaque verdict) |

Les réglages (`reglages-cumul`) portent les libellés **de la fiche**, lus dans la fiche : l'inscription des résultats, le nombre de jetons, le nombre à retenir. Ils écrivent par les écrivains de la fiche (`VueSimpleDonnees.ecrireInscription`, `poserReprise`, la règle du niveau retenu avec sa confirmation).

**Règle 0** : en modification, une réponse restée telle qu'à l'ouverture n'écrit rien. C'est elle qui protège une règle que les trois réponses ne nomment pas (« récents parmi les meilleurs »), des jetons sans nombre, et les deux blocs.

**Autres fichiers**
- `styles.css` : les trois cartes de famille, resserrées pour tenir à 1180 × 820.
- `js/pratiques/pratique-registre.js` : dix mots d'affichage que plus rien ne lit, retirés.
- `js/accompagnement-contenu-hover.js` : deux bulles dont l'écran est parti, retirées. Les neuf autres bulles de l'assistant ont été relues : leur texte reste vrai.
- `js/parcours-evaluer.js` et `tests/integration/harness/nous-faisons-evaluer-de-banc.js` : deux textes du parcours assisté « Évaluer » qui décrivaient l'ancienne entrée (mots proposés 7 et 8). Même texte reporté dans `plans de travail/CONSIGNE-2026-11-20-essai-parcours.md`.
- `index.html` : cinq jetons de cache (`?v=`), sans changement de version.

Zones protégées : intouchées (`js/config.js`, `js/navigation.js`, `noms_stables.json`).

## Ce qui est retiré

Les écrans `voie-rapide`, `calcul-note-finale`, `sous-questions-guidees`, `departage-pratique`, `approche-evaluation`, `config-portfolio` ; l'action `wizardV2VoieRapide` et le champ `lien-action` ; l'inférence comportementale et son essai (`sentinelle-wizard-inference-comportementale.test.js`) ; dix mots du registre ; deux bulles.

## Comment chaque écran tient (mesuré sous Chromium)

| Écran | 1180 × 820 | 820 × 1180 |
|---|---|---|
| Les trois portes, les questions, les verdicts, les réglages | fenêtre de 600 px, 465 à 684 px de haut, **sans défilement** | identique, sans défilement |
| Les trois cartes de famille | côte à côte, 1080 × 738, **sans défilement** | l'une sous l'autre, **défilement vertical dans la fenêtre** (contenu 1206 px pour 1062) |
| Écrans longs d'avant le lot (cibles, dénotation, informations de base, récapitulatif) | défilent dans la fenêtre, comme avant | idem |

Aucun débordement horizontal, à aucune taille. L'essai navigateur vérifie, à chaque écran et aux deux tailles : la fenêtre dans l'écran, aucun défilement en largeur, le bouton du geste suivant atteignable.

⚠ « Suivant → » mesure **37 px de haut**, depuis avant le lot : sous les 44 px d'une cible tactile. Issue : inscrire et continuer (trouvaille 4).

## Les essais

- **Vitest, suite entière depuis `tests/`** : 1014 fichiers, 13 639 essais, verts.
- **Essai unitaire neuf** `tests/unit/sentinelle-assistant-pratique-2026-12-04.test.js`, 39 essais (routes, déduction et verdicts mot pour mot, écriture, modification, aucune autre pratique touchée, mots lus à la source). **Break-test** : onze mutations de l'assistant, les onze le rougissent.
- **Essai navigateur neuf** `tests/integration/assistant-pratique-2026-12-04.spec.js`, 6 essais, verts sous Chromium. **Break-test** : cinq mutations, les cinq le rougissent.
- **Essais adaptés** : quatorze fichiers Vitest, quatre fichiers Playwright et un harnais, parce qu'ils décrivaient les écrans retirés. Aucun essai n'est sauté ni désactivé.
- **Essais navigateur qui traversent l'assistant (29 fichiers, Chromium)** : 123 passés, 2 sautés, **2 rouges, tous deux rouges aussi sur `origin/main`** (rejoués sur le code de `main`, même erreur) : `pratiques-898-echelle-a-l-adoption` et `carte-aide-materiel-2026-11-13` (I1 à 1180 × 820, « le texte de la carte ne défile pas », 88 px). Ils ne viennent pas du lot.
- **WebKit : non jugé ici.** Cette session n'a que Chromium. Le verdict Safari et iPad reste à prendre sur le Mac.

## Ce que j'ai supposé

1. Pour une pratique **neuve**, « Tous les résultats » écrit le type cumulatif et une règle qui retient écrit le type qui sélectionne. En modification, le type enregistré est gardé.
2. « En niveaux » s'écrit comme la fiche l'écrit : la case « En points » décochée (champ absent).
3. Le **double verrou** reste dans l'assistant : c'est le seul endroit où cette règle se crée, la fiche ne la montre pas.
4. Le minimum d'évaluations et « Deux blocs » ne sont plus demandés par l'assistant (ils se règlent dans la fiche) ; en modification ils sont préservés.
5. « Quel résultat compte après une reprise ? » n'est pas repris dans l'assistant : la fiche le règle.
6. Après « Choisir l'hybride », la reprise et la règle se choisissent par les deux écrans de D, sans verdict.
7. Sous un verdict « hybride » obtenu par la reprise seule, le menu de la fiche affiche encore « Type de pratique : Cumulative ». La famille est déduite, le type enregistré reste cumulatif.
8. Le **motif** du verdict est tiré des deux réponses (reprise, règle) ; la **famille** vient de la règle du registre, sans seconde lecture.
9. Le lot part de `origin/main` (écart dit en tête).
10. « Suivre ton groupe par cibles » ne traverse pas l'assistant : laissé tel quel.

## Trouvailles hors du lot (code d'avant, non corrigé)

| N° | Constat | Issue |
|---|---|---|
| 1 | Réenregistrer par l'assistant une pratique à deux blocs reconstruit les poids depuis les modalités (voir la réserve en tête) | inscrire et continuer — **à arbitrer par Grégoire** : touche des pratiques déjà enregistrées |
| 2 | Une pratique du type qui sélectionne, à règle « tous », gagne un bloc `categories` éteint à l'enregistrement. Le calcul ne le lit pas | commenter et oublier (dit dans l'essai) |
| 3 | Dans un espace vide, une hybride qui retient des résultats bute sur « Aucune échelle de performance n'a été créée » | inscrire et continuer ; les gestes ci-dessous l'évitent |
| 4 | « Suivant → » : 37 px de haut | inscrire et continuer |
| 5 | Deux essais navigateur sont rouges sur `origin/main` aussi, sous Chromium : `pratiques-898-echelle-a-l-adoption` et `carte-aide-materiel-2026-11-13` (I1, 1180 × 820) | inscrire et continuer ; pas du lot |
| 6 | Le récapitulatif dit encore « souvent appelée sommative » et « tes élèves » | inscrire et continuer : mots lus par l'utilisateur, à décider par Grégoire |

Rien de cela n'est entré au backlog : aucun n'a de symptôme vécu par Grégoire à ce jour.

## Mots proposés (à relire)

Chacun est posé dans le code avec le commentaire « proposé par Claude Code (4 déc.), à relire ».

| N° | Écran | Mot proposé |
|---|---|---|
| 1 | Verdict, branche objectifs | « Ta pratique est une pratique par spécifications » |
| 2 | Verdict, branche objectifs | « Ta pratique est une pratique par standards » |
| 3 | Verdict, branche objectifs | « Ta pratique est une pratique de dénotation » |
| 4 | Verdict, en modification | bouton « Revenir aux questions » |
| 5 | Les trois pratiques de l'alternative | « La famille alternative offre ici trois pratiques. » |
| 6 | Les réglages | titre « Les réglages de ta pratique » |
| 7 | Parcours assisté « Évaluer », bulle de l'assistant ouvert | « « Je sais ce que je veux » : tu choisis toi-même ta famille de pratiques et tu passes aux réglages de ta pratique. » |
| 8 | Parcours assisté « Évaluer », geste de la voie « décrire » | « Réponds à chaque écran, puis touche « Suivant → » ou le bouton de ton choix » |

---

## Gestes pour Grégoire

Sur l'aperçu, Chrome sur iPad, espace vide. Chaque geste part de **Conception › Pratiques › « + Nouvelle pratique »**. Les six ont été rejoués sous Chromium de bout en bout, par de vrais clics, à 820 × 1180 et à 1180 × 820.

1. **Porte « Partir d'un modèle »** : choisis « Modèle cumulatif », « Suivant → », puis crée. → La pratique « Modèle cumulatif » s'ajoute, sans autre question.
2. **Porte « Je sais ce que je veux »** : touche « Choisir la cumulative », réponds « En points », « Aucune règle spéciale », remplis les informations de base et crée. → Tu passes de la carte aux réglages sans verdict.
3. **Porte « Décrire ma pratique », branche « Par cumul »** : réponds « Oui, l'étudiant·e peut la reprendre », puis « Tous les résultats ». → Le verdict dit « Ta pratique est hybride » et « Tu offres une possibilité de reprise. » ; poursuis (« En points », « Aucune règle spéciale ») et crée-la sous le nom « Essai hybride ».
4. **« Décrire ma pratique », branche « D'après des objectifs et des seuils »** : choisis « Une tâche respecte ses exigences, ou elle ne les respecte pas encore ». → Le verdict dit « Ta pratique est une pratique par spécifications » ; poursuis avec « Ensemble unique » et crée.
5. **« Décrire ma pratique », « Je ne suis pas certain·e »** : réponds « Combien de points cette production vaut », puis « Non, le résultat inscrit est définitif », puis « Tous les résultats ». → Le verdict dit « Ta pratique est cumulative ».
6. **La modification** : dans le menu « Aucune pratique ouverte », choisis « Essai hybride » (geste 3), puis touche l'étape « Méthode ». → L'assistant s'ouvre sur « Ta pratique est hybride » ; « Revenir aux questions » te ramène à la première question, tes réponses cochées.
