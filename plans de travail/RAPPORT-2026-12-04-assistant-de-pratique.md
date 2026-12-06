# Rapport — l'assistant de pratique repensé (4 déc. 2026)

**Branche** : `lot/assistant-pratique-2026-12-04`, partie de `origin/main` (`d6bdb485d`). Rien dans `main`. Ni bump ni changelog.
**Inventaire** : `plans de travail/INVENTAIRE-2026-12-04-assistant-et-fiche.md`. L'arrêt prévu après l'inventaire n'a pas joué : chaque réponse du parcours a un champ que la fiche lit déjà.
**Fait** : les points A à H sont codés ; les six gestes et les huit mots sont validés par Grégoire (6 déc.) ; `origin/main` (`e874691c2`, la 1.266.1) est réuni dans la branche (section « Finition du 6 déc. », en fin de rapport). **Reste** : le verdict WebKit (Safari, iPad), à prendre sur le Mac à l'assemblage, et une décision de Grégoire sur le menu « Type de pratique » de la fiche (point 3 de la finition).

⚠ **Écart avec le mandat, à savoir** : le mandat demandait de partir de `lot/points-i-2026-12-02` si elle contenait `main`. Mesuré (`git merge-base --is-ancestor d6bdb485d origin/lot/points-i-2026-12-02`, code 1) : elle ne le contient pas. Le lot part donc de `origin/main`.

---

## Une note peut-elle changer ?

**Par ce lot : non pour toute autre pratique, et non pour une pratique rouverte dont aucune réponse n'est changée.** Une réserve, antérieure au lot, était dite plus bas : **elle est levée par la retouche du 4 déc. au soir** (section en fin de rapport).

Ce qui est mesuré, et comment :

1. **Créer ou modifier une pratique ne touche aucune autre pratique.** Essai unitaire (section E de `sentinelle-assistant-pratique-2026-12-04`) : une pratique témoin est comparée octet pour octet avant et après une création, puis avant et après une modification. Essai navigateur (`assistant-pratique-2026-12-04.spec.js`) : même comparaison dans l'application réelle, après une création par les vrais boutons.
2. **Une pratique rouverte et réenregistrée sans réponse changée garde son calcul.** Essai unitaire (section D) sur huit pratiques de banc : cumulative, hybride par règle, hybride par reprise, type qui sélectionne à règle « tous », règle « récents parmi les meilleurs », jetons actifs sans nombre, deux blocs, par spécifications. Sont comparés : `type`, `variante`, `configuration`, `calcul_note`, `reglesSpeciales`, `jetons`. Essai navigateur : même comparaison sur une hybride, par les vrais écrans.
3. **Une réponse changée change son champ et rien d'autre du calcul.** Deux essais unitaires : la règle d'une hybride, puis la règle du bloc « Sélection » d'une pratique à deux blocs.
4. **Le calcul lui-même n'est pas touché** : aucun fichier de `js/pratiques/` qui calcule n'est modifié (`pratique-registre.js` ne perd que dix mots d'affichage orphelins). Les 1014 fichiers Vitest sont verts, dont tous les essais de construction de la note.
5. **Aucune écriture d'office.** L'assistant n'écrit qu'à l'enregistrement, sur la pratique ouverte. Aucune migration, aucun passage sur les pratiques déjà enregistrées.

**La réserve (levée le 4 déc. au soir ; code d'avant le lot, même sortie mesurée sur `main`)** : quand on réenregistre par l'assistant une pratique **à deux blocs**, l'assistant reconstruit les poids des deux blocs depuis les modalités d'évaluation (65 et 35 par défaut) au lieu de garder ceux de la fiche. Si les poids réglés dans la fiche diffèrent de ceux des modalités, la note de cette pratique peut changer. Le lot ne l'introduit pas et ne l'aggrave pas ; il ne le corrige pas non plus. Issue : **inscrire et continuer** (trouvaille 1 ci-dessous). ⚠ Ce n'est pas mesuré sur des données réelles : c'est une lecture du code, confirmée sur une pratique de banc.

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
| 1 | Réenregistrer par l'assistant une pratique à deux blocs reconstruit les poids depuis les modalités (voir la réserve en tête) | **corrigé** par la retouche du 4 déc. au soir (décision de Cowork) |
| 2 | Une pratique du type qui sélectionne, à règle « tous », gagne un bloc `categories` éteint à l'enregistrement. Le calcul ne le lit pas | **corrigé** du même coup le 4 déc. au soir : le bloc n'est plus ajouté |
| 3 | Dans un espace vide, une hybride qui retient des résultats bute sur « Aucune échelle de performance n'a été créée » | inscrire et continuer ; les gestes ci-dessous l'évitent |
| 4 | « Suivant → » : 37 px de haut | **corrigé** le 6 déc. : 44 px (section « Finition du 6 déc. ») |
| 5 | Deux essais navigateur sont rouges sur `origin/main` aussi, sous Chromium : `pratiques-898-echelle-a-l-adoption` et `carte-aide-materiel-2026-11-13` (I1, 1180 × 820) | inscrire et continuer ; pas du lot |
| 6 | Le récapitulatif dit encore « souvent appelée sommative » et « tes élèves » | « tes élèves » → « tes étudiant·es » : **corrigé** le 4 déc. au soir. « souvent appelée sommative » reste : texte accepté par Grégoire |

Rien de cela n'est entré au backlog : aucun n'a de symptôme vécu par Grégoire à ce jour.

## Mots proposés (validés le 6 déc.)

**Les huit sont acceptés tels quels par Grégoire le 6 déc. 2026, à 2 h 24.** Chacun porte maintenant dans le code le commentaire « validé par Grégoire le 6 déc. 2026 » ; aucun texte affiché n'a changé.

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

## Retouche du 4 déc. au soir

Décision de Cowork, dite à Grégoire. Rien dans `main`, rien en ligne. La branche n'a réuni ni `main` ni un autre lot.

### Ce qui est corrigé

**1. La règle 0 est étendue à tout l'enregistrement.** En modification, aucun champ que l'assistant ne montre pas, ou dont la réponse n'a pas changé, n'est réécrit. Les poids des deux blocs restent ceux que la fiche a enregistrés ; ils ne sont plus relus des modalités d'évaluation.

Comment (`js/wizard-pratique-v2.js`, `_neChangerQueCeQuiAChange`) : l'assistant reconstruit toujours l'objet depuis ses réponses, mais il rejoue aussi la même construction « à sec » sur les réponses telles que lues à l'ouverture. Ce qui est identique dans les deux constructions n'a pas été changé par l'enseignant·e : la valeur enregistrée reste telle quelle, absente si elle était absente. Seul ce qui diffère est écrit. Ce n'est pas une liste de champs à entretenir : un champ reconstruit qu'on n'a pas vu est gardé lui aussi.

**2. « tes élèves » devient « tes étudiant·es »** dans le récapitulatif (description de la famille hybride). « souvent appelée sommative » n'est pas touché.

### La liste : ce que l'enregistrement reconstruisait

Mesuré sur un banc de six pratiques réglées dans la fiche, rouvertes et réenregistrées sans réponse changée, avant la retouche. Après la retouche, les six sont identiques champ pour champ, avec des modalités vides comme avec des modalités qui activent deux blocs.

| Champ | Avant la retouche | Peut changer une note ? |
|---|---|---|
| `categories.selection.ponderation`, `categories.obligatoires.ponderation` | 70 et 30 → 65 et 35 (relus des modalités) | **oui** — mesuré : la note d'au moins un·e étudiant·e du banc change |
| `categories.obligatoires.nombre` | 3 → 2 | non établi : je n'ai pas mesuré si le calcul le lit |
| `portfolio.reglesConformite` | effacées | **oui** (le plafonnement de conformité disparaît) |
| `categories`, sur une pratique SANS deux blocs | ajoutées, actives à 65 et 35, quand les modalités activent les catégories | **oui** : une pratique simple devenait une pratique à deux blocs |
| `categories` éteint, sur une règle « tous » | ajouté | non (le calcul ne le lit pas) |
| `portfolio.nombreARetenir`, à deux blocs | 6 → 2 | non (non lu à deux blocs, essai STD-H2 du 28 oct.) |
| `portfolio.methodeSelection` | « recents » → « derniers » | non (alias du même mode) |
| `seuilAcceptable` d'une ancienne pratique par spécifications | ajouté à côté de l'ancien nom | non (même valeur, le calcul lit les deux noms) |
| `calcul_note.methode` d'un modèle adopté | ajoutée | non (celle que le type désigne déjà) |
| `variante` | « classique » → « verrou », ou ajoutée | non (affichage) |
| `auteur`, `etablissement`, `description`, `discipline` | ajoutés vides | non |
| `dateCreation`, sur une pratique sans date | posée à l'heure de l'enregistrement | non |

Tous sont corrigés de la même façon, ceux qui ne changent pas une note compris : la règle ne distingue pas.

⚠ Ce que la colonne de droite vaut : la première ligne est mesurée dans le vrai calcul ; les règles de conformité et l'ajout de deux blocs sont des inférences fortes, lues dans le code et non rejouées dans le calcul. La répartition et la non-remise du bloc « Obligatoires » étaient déjà gardées avant la retouche (lot du 29 nov.).

### Tarir n'est pas réparer

La retouche tarit la source. **Le stock n'est pas touché** : une pratique à deux blocs déjà réenregistrée par l'assistant avant ce correctif garde les poids que l'assistant y a écrits (65 et 35, ou ceux des modalités). Rien ne permet de les retrouver d'office, et écrire dans les pratiques des gens remonte à Grégoire. Portée réelle inconnue : le chemin exige d'avoir réglé des poids dans la fiche PUIS réenregistré par l'assistant.

### Ce que la retouche change ailleurs, et qu'il faut savoir

Réenregistrer sans rien changer ne « normalise » plus un ancien objet : l'ancien nom d'un seuil reste, une méthode de calcul absente reste absente. Les notes ne bougent pas (essais existants, gardés). Trois essais de `audit-pratiques-notation-config-2026-09-16` attendaient ces ajouts : leurs attentes sont mises à jour, leurs vérifications de note sont inchangées.

### Les essais

- **Essai unitaire** (`sentinelle-assistant-pratique-2026-12-04`, section G, 16 essais neufs, 55 en tout) : les six pratiques du banc riche × deux jeux de modalités, objet identique champ pour champ ; **une pratique à deux blocs à 70 et 30 garde ses poids, sa configuration et sa note**, la note étant calculée par le vrai calcul (banc d'équivalence du 28 nov.), avec un témoin de sensibilité (à 65 et 35, la note change) ; une réponse changée n'écrit que son champ ; une pratique neuve s'écrit comme avant.
- **Break-test** : cinq mutations (la fusion retirée ; elle garde toujours le neuf ; elle garde toujours l'enregistré ; la date du témoin non alignée ; l'instantané d'ouverture non pris), les cinq rougissent.
- **Les huit pratiques de banc** du premier temps (section D) : rejouées, vertes. Une attente change : la pratique à règle « tous » ne gagne plus de bloc `categories`.
- **Essai navigateur** (`assistant-pratique-2026-12-04.spec.js`, 7 essais) : un essai neuf réenregistre par les vrais écrans une pratique à deux blocs à 70 et 30 ; break-test : la fusion retirée le rougit (65 et 35 à la place de 70 et 30).
- **Vitest entier** : 1014 fichiers, 13 655 essais, verts. Sept fichiers adaptés : trois attendaient des ajouts ou une structure que la retouche déplace, quatre lisaient le texte « tes élèves » (les fichiers de textes validés restent intacts).
- **Bancs navigateur qui traversent l'assistant (29 fichiers, Chromium)** : 123 passés, 2 sautés, 3 rouges. Deux sont ceux déjà rouges sur `origin/main` (`pratiques-898-echelle-a-l-adoption`, `carte-aide-materiel-2026-11-13` I1). Le troisième, `nous-faisons-evaluer-2026-11-20` (« Partir d'un modèle » à 820 × 1180), est tombé une fois pendant que Vitest tournait à côté ; rejoué seul trois fois, le fichier passe en entier (15 sur 15). Je le tiens pour un effet de charge, sans l'avoir prouvé autrement.
- **WebKit** : toujours non jugé ici.

### Ce que j'ai supposé

1. « Aucun champ non changé n'est réécrit » vaut aussi pour les champs qui ne changent aucune note (auteur vide, variante, date) : je n'ai pas fait deux régimes.
2. Si la construction à sec est refusée (une pratique enregistrée que l'assistant ne sait pas reconstruire), l'enregistrement se fait comme avant la retouche, plutôt que d'être bloqué.
3. Le banc d'équivalence du 28 nov. accepte maintenant une configuration donnée par l'essai (une ligne dans son harnais). Aucune de ses entrées ni de ses constantes ne change.

Pas de geste neuf pour Grégoire.

---

## Gestes pour Grégoire

Sur l'aperçu, Chrome sur iPad, espace vide. Chaque geste part de **Conception › Pratiques › « + Nouvelle pratique »**. Les six ont été rejoués sous Chromium de bout en bout, par de vrais clics, à 820 × 1180 et à 1180 × 820.

1. **Porte « Partir d'un modèle »** : choisis « Modèle cumulatif », « Suivant → », puis crée. → La pratique « Modèle cumulatif » s'ajoute, sans autre question.
2. **Porte « Je sais ce que je veux »** : touche « Choisir la cumulative », réponds « En points », « Aucune règle spéciale », remplis les informations de base et crée. → Tu passes de la carte aux réglages sans verdict.
3. **Porte « Décrire ma pratique », branche « Par cumul »** : réponds « Oui, l'étudiant·e peut la reprendre », puis « Tous les résultats ». → Le verdict dit « Ta pratique est hybride » et « Tu offres une possibilité de reprise. » ; poursuis (« En points », « Aucune règle spéciale ») et crée-la sous le nom « Essai hybride ».
4. **« Décrire ma pratique », branche « D'après des objectifs et des seuils »** : choisis « Une tâche respecte ses exigences, ou elle ne les respecte pas encore ». → Le verdict dit « Ta pratique est une pratique par spécifications » ; poursuis avec « Ensemble unique » et crée.
5. **« Décrire ma pratique », « Je ne suis pas certain·e »** : réponds « Combien de points cette production vaut », puis « Non, le résultat inscrit est définitif », puis « Tous les résultats ». → Le verdict dit « Ta pratique est cumulative ».
6. **La modification** : dans le menu « Aucune pratique ouverte », choisis « Essai hybride » (geste 3), puis touche l'étape « Méthode ». → L'assistant s'ouvre sur « Ta pratique est hybride » ; « Revenir aux questions » te ramène à la première question, tes réponses cochées.

---

## Finition du 6 déc.

Branche `lot/assistant-pratique-2026-12-04`, partie de `ebccdc07e`. Rien dans `main`, rien en ligne, ni bump ni changelog.

**Ce que Grégoire a validé le 6 déc.** (aperçu de la demande n° 85, Chrome sur l'iPad) : les six gestes ci-dessus, conformes, de 2 h 15 à 2 h 22 ; les huit mots proposés, acceptés tels quels à 2 h 24. Dans le code, leurs sept commentaires disent maintenant « validé par Grégoire le 6 déc. 2026 » (`js/wizard-pratique-v2.js`, `js/parcours-evaluer.js`). Aucun texte affiché ne change : le diff ne touche que des lignes de commentaire.

### 1. La réunion de `origin/main` (`e874691c2`, la 1.266.1)

Par fusion, sans rebase (`2f8d59b80`). Deux conflits, ceux que Cowork avait mesurés.

- **`tests/unit/sentinelle-familles-par-reglages-2026-11-28.test.js`** : les deux intentions tenaient ensemble, sans contradiction. Gardées toutes deux : « tes élèves » lu « tes étudiant·es » pour R11 et A1 (retouche du 4 déc. au soir), R13 et R14 partis avec le lot des « i » (2 déc.).
- **`index.html`, les jetons `?v=`**. Règle suivie : un fichier que seul `main` a changé garde le jeton de `main` ; un fichier dont le contenu réuni n'a jamais été servi reçoit un jeton neuf, celui que la garde anti-cache propose.

| Fichier | Jeton posé | Pourquoi |
|---|---|---|
| `styles.css` | `20261205b` | contenu du lot, plus le point 2 ; `20261204c` servait celui de `main` |
| `js/pratiques/pratique-registre.js` | `20261205c` | changé des deux côtés |
| `js/accompagnement-contenu-hover.js` | `20261205b` | changé des deux côtés |
| `js/wizard-pratique-v2.js`, `js/parcours-evaluer.js` | `20261205a` | les commentaires des huit mots |
| `js/pratiques/pratique-configurable.js`, `js/pratiques.js`, `js/accompagnement-contenu-popup.js`, `js/accompagnement-contenu-terme.js` | ceux de `main` | seul `main` les a changés, ou personne |
| `js/pratiques-gestion.js`, `js/donnees-v2.js`, `js/guides-pedagogiques.js` | `20261205a` | **hors du lot** : voir ci-dessous |

⚠ **Trois jetons renouvelés sur des fichiers que le lot ne touche pas.** La garde refusait le commit de fusion : le jeton `20261204b` de ces trois fichiers, celui de `main`, a aussi été posé avec un AUTRE contenu par des commits qui ne sont pas dans `main` (`f30a3e5c`, `7811dd96`, `957172fc`, vus parce que ce clone a toutes les branches). Leur contenu ici est celui de `main`, à l'octet ; seul le jeton change. Le mandat disait « la garde tranche » : j'ai suivi sa proposition plutôt que de la contourner. À savoir à l'assemblage : la collision est entre `main` et ces autres branches, pas avec ce lot.

**Fusionnés sans conflit, vérifiés quand même.** Pour `js/accompagnement-contenu-hover.js` et `js/pratiques/pratique-registre.js`, le fichier réuni comparé à `origin/main` rend exactement les retraits du lot (deux bulles ; dix mots du registre) et rien d'autre : les infobulles du lot des « i » et la cumulative de la 1.266.1 y sont entières. Aucun code venu de `main` ne lit une clé retirée (`grep` sur les deux bulles et les mots du registre : zéro).

**Zones protégées** (`js/config.js`, `js/navigation.js`, `noms_stables.json`) : diff vide avec `origin/main`.

### 2. « Suivant → » à 44 px

`styles.css` : `.wizard-v2-actions .btn { min-height: 44px; }` (`d708c40f1`). Mesuré sous Chromium, à 1180 × 820 et à 820 × 1180 : 37 px avant, 44 px après. Aucune couleur, aucun texte, aucune largeur ne change.

L'essai navigateur de l'assistant (`assistant-pratique-2026-12-04.spec.js`, 9 essais) : un essai neuf par taille mesure chaque bouton du pied sur trois écrans (les trois portes, la question 1, le récapitulatif) ; le plancher de la mesure commune `tient` passe de 36 à 44 px. **Break-test** : la règle retirée, six essais rougissent (« Received: 37 ») ; la règle limitée à « Suivant → », les deux essais neufs rougissent.

### 3. « Type de pratique : Cumulative » sous un verdict « hybride » — ARRÊT, rien n'est touché

**C'est un réglage qui écrit le type, pas un affichage.** Mesuré :

- `index.html`, ligne 5555 : « Type de pratique » est le libellé du menu `#mat-pratique-type`. Ses options portent les valeurs du type enregistré (`sommative` → « Cumulative », `standards` → « Hybride », etc.).
- À l'ouverture, la fiche y pose le type enregistré (`remplirFormulairePratique`, `js/pratiques-gestion.js`). Au changement, `changerTypePratiqueMat` enregistre la pratique avec le type choisi.
- Sur une pratique de banc de type `sommative` avec des reprises, rejouée sous Chromium : le menu dit « Cumulative », le type enregistré est `sommative`, **le badge de la même fiche dit « HYB »** (il lit la famille déduite depuis le 28 nov.), et l'assistant rouvert dit « Ta pratique est hybride ».

La fiche porte donc deux lectures côte à côte : le badge dit la famille, le menu dit le type sous un nom de famille. La bulle du menu (`cn-pratique-type`) décrit elle aussi des familles.

**Recommandation** : garder le menu et ce qu'il écrit ; changer ses MOTS pour qu'il nomme ce qu'il règle (comment la note se calcule : tous les résultats, ou une règle qui en retient) au lieu d'une famille, la famille restant dite par le badge. Aucun type enregistré ni aucune note ne bougerait. Les mots sont à Grégoire. ⚠ Je n'ai pas inventorié tout ce qui lit les mots de ce menu (`libelleDeLaMethode` les relit pour la chaîne d'étapes ; des essais les épinglent) : c'est un lot à part, pas une retouche.

### Preuves

- **Vitest entier, depuis `tests/`** : 1017 fichiers, 13 798 essais, verts (après la fusion et le point 2).
- **Bancs d'équivalence, au chiffre près** : cumulative (96 cas, 109 essais) et hybride (213 cas, 221 essais), verts. Aucune constante touchée.
- **Essai navigateur de l'assistant** : 9 sur 9 sous Chromium.
- **Bancs Chromium** : 58 fichiers, soit les 30 qui traversent l'assistant et ceux qui touchent les infobulles ou `accompagnement-contenu-hover` (dont les deux du lot des « i », `infobulle-au-toucher-2026-12-02` et `i-sans-infobulle-du-conteneur-2026-12-04`). 364 essais : 314 passés, 32 sautés, **18 rouges, dans 12 fichiers, tous rejoués sur le code de `origin/main` : les 18 y sont rouges aussi.** Aucun n'est dans l'assistant ni dans les deux fichiers du lot des « i ».
  - Rouges à chaque passage sur `main` (17) : `bareme-3-evaluer` (2), `bulles-au-doigt-540` (3), `carte-aide-materiel-2026-11-13` (1, déjà dit), `codex-1186-fenetre-de-fusion` (2), `en-tete-epure-2026-11-07` (3), `palette-evaluation-compacte` (1), `parcours-1-et-2-2026-11-08` (1), `parcours-2-ma-classe-2026-11-09` (1), `parcours-8-commentaires-2026-11-09` (1), `parcours-fleches-2026-11-10` (1), `pratiques-898-echelle-a-l-adoption` (1, déjà dit).
  - Vacillant sur `main` comme sur la branche (1) : `accueil-epure-2026-11-07`, « cible tactile » d'un lien de l'accueil mesurée à 43,99994 px pour 44. Sur `main` : rouge deux fois sur quatre. Un arrondi, sans lien avec le pied de l'assistant.
  - Issue : inscrire et continuer. ⚠ Ces bancs visent WebKit ; je n'ai pas cherché pourquoi Chromium sous Linux les rougit.
- **WebKit** : non jugé ici. À jouer sur le Mac, à l'assemblage.

### Ce que j'ai supposé

1. **Le plancher de 44 px est posé sur les quatre boutons du pied** (« Annuler », « ← Précédent », « Suivant → », « Créer la pratique »), pas sur « Suivant → » seul. Le mandat nommait « Suivant → » et demandait de ne rien changer d'autre : un seul bouton à 44 px à côté de voisins à 37 px aurait désaligné la rangée, ce qui change davantage l'écran. Si tu veux « Suivant → » seul, c'est une ligne.
2. Le pied gagne 7 px de haut. Les écrans de l'assistant tiennent toujours dans la fenêtre aux deux tailles (mesure `tient`, verte).
3. Les trois jetons hors du lot : dits plus haut.
4. Les commentaires des huit mots voyagent dans le commit de fusion, parce que la garde anti-cache exigeait leurs jetons au même moment.
5. « Aucune échelle de performance » (trouvaille 3), `pratiques-898`, `js/pack-demo-10.js` et les deux autres branches du 4 déc. : non touchés.

### Gestes pour Grégoire (deux)

Sur l'aperçu de la demande n° 85, Chrome sur l'iPad.

1. **Le pied de l'assistant, au doigt.** Conception › Pratiques › « + Nouvelle pratique ». Touche « Décrire ma pratique », puis « Suivant → », puis « ← Précédent », iPad à l'horizontale puis à la verticale. → Les boutons du bas sont plus hauts qu'avant, tous de la même hauteur, et rien d'autre n'a bougé à l'écran.
2. **Le menu « Type de pratique »** (pour décider, pas pour vérifier). Ouvre « Essai hybride », créée au geste 3 du 6 déc. → En tête de la fiche, le badge dit « HYB » ; plus bas, le menu « Type de pratique » dit « Cumulative ». Ne change pas le menu : dis seulement si ses mots doivent être revus (point 3).

