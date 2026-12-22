# Rapport : « Effacer Luciole de cet appareil » (lot de la 1.284)

22 déc. 2026, codé dans le nuage (Fable). Consigne : `CONSIGNE-2026-12-22-effacer-luciole-de-cet-appareil.md` (dossier du projet, pas dans le dépôt). Geste et mots validés par Grégoire le 20 déc.
Branche `lot/effacer-luciole-de-cet-appareil`, partie de `lot/copie-devient-production` (PR 194, b07f904). PR en brouillon contre cette base. Ni fusion, ni release, ni ligne dans `js/changelog-data.js`.

« Mesuré » = joué sous Chromium dans le nuage, sur des données fictives, dans un contexte de navigateur neuf par essai. Rien n'a été vu sous WebKit ni sur un appareil.

## 1. Ce qui est livré

- **Réglages › Données › Maintenance** : un bloc « Effacer Luciole de cet appareil », sous « Réinitialisation complète » et avant « Informations techniques ». `reinitialiserDonnees` n'est pas touchée (une empreinte la fige dans la sentinelle).
- **`js/effacer-appareil.js`** (dans l'application) : les deux fenêtres (`uiDialogues`), la sonde du serveur, le jeton, le départ par `location.replace`, l'écoute du canal entre onglets.
- **`effacer.html` + `js/effacer-appareil-page.js`** : la page à part, qui efface. Elle ne charge aucun script de l'application. Elle tient la seule liste des bases (`BASES_A_EFFACER`).
- **`.github/workflows/tests.yml`** : `effacer.html` ajoutée à la liste `OBSERVABLE`, pour qu'un changement de la page déclenche Playwright (le cliquet `sentinelle-ci-paths-ignore` l'exige des chemins que les specs lisent).
- **Les trois invites « Quitter la page ? »** (`codex.js`, `db.js`, `ui-dialogues.js`) se taisent pendant le départ d'un effacement confirmé, et seulement là (drapeau `window.effacementConfirmeEnCours`, qui retombe après 10 s si la page n'est pas partie).
- **`Codex.actionEnregistrerSous`** rend maintenant le résultat de l'écriture (`true` seulement si le fichier est écrit).
- **`js/reserve.js`** : chaque lecture ou écriture de la base `reserve_fsapi` ferme sa connexion (`_avecStoreHandles`). C'était la cause de la suppression bloquée mesurée dans la consigne.
- **Publication** : `effacer.html` dans `FICHIERS_RACINE` et dans la liste du banc de la publication.
- **`docs/DATA-OWNERSHIP.md`** : `reserve_fsapi` ajoutée aux bases annexes, avec le renvoi vers la liste du geste.

Le montage de la consigne (§ 3) est suivi tel quel. Aucun autre montage n'a été préféré.

### Déroulement de la page à part

Lire et retirer le jeton ; prévenir les autres onglets (`BroadcastChannel`), attendre 500 ms ; vider `localStorage` et `sessionStorage` ; supprimer les quatre bases par leur nom, en parallèle, 5 s de garde chacune ; caches et service worker s'ils existent ; vider les deux stockages une seconde fois ; vérifier ; s'il reste quelque chose, attendre 1 s et refaire une passe ; afficher l'étape 3 ou l'échec. Le succès ne s'affiche qu'après la vérification.

Ajout à la consigne : le **second vidage des stockages** après les suppressions. Les suppressions attendent la fermeture des autres onglets, dont les dernières écritures (`pagehide`) peuvent remettre des clés dans `localStorage` entre le premier vidage et la fin.

### Ordre de chargement (voisinage avec « machines modestes »)

`js/effacer-appareil.js` ne lit rien au chargement : `uiDialogues`, `Codex` et `estModeClair` sont lus au clic. Sa place dans `index.html` est libre, avec ou sans `defer`. L'écoute du canal commence dès qu'il est exécuté : un onglet dont les scripts ne sont pas encore exécutés au moment du message ne l'entend pas (il ne tient alors aucune connexion ouverte ; s'il écrit ensuite, la vérification de la page à part ne le verra pas, voir § 6).
Jetons `?v=` montés : `db.js`, `ui-dialogues.js`, `reserve.js`, `codex.js`, `accompagnement-contenu-hover.js` (20261222a), plus les deux fichiers neufs.

## 2. Tranché par Grégoire

**Le mot de l'étape 2 à la place de « tes copies »** : « les productions reçues » (proposition A), choisi le 22 déc. 2026 à 4 h 20 (Toronto). C'est le mot codé, dans la constante `MOT_DES_PRODUCTIONS` de `js/effacer-appareil.js`.

## 3. Textes

**Tous validés par Grégoire le 22 déc. 2026 à 4 h 22 (Toronto)**, E1 à E13, tels que codés.

Validés le 20 déc., en place mot pour mot : étape 1, étape 2 (son mot choisi le 22 déc.), étape 3, les boutons « Télécharger mon codex » et « Je l'ai déjà ».

Proposés par la consigne (E1 à E10), codés tels quels :

| Code | Où | Texte |
|---|---|---|
| E1 | sous le titre, dans Maintenance | « Pour un appareil que tu quittes, prêtes ou donnes. Pour repartir à neuf sur le même appareil, utilise plutôt « Réinitialiser toutes les données ». » |
| E2 | boutons de l'étape 2 | « Annuler » / « Effacer Luciole » |
| E3 | pendant l'effacement | « Effacement en cours… » |
| E4 | titre de l'écran final | « Luciole est effacée de ce navigateur » |
| E5 | sous l'étape 3 | « Tu peux fermer cet onglet. » |
| E6 | échec | « Luciole n'a pas pu tout effacer. » puis « Ferme ses autres onglets, puis réessaie. » Bouton « Réessayer » |
| E7 | serveur muet | « Rien n'a été effacé : Luciole a besoin d'une connexion pour ce geste. Réessaie quand tu seras en ligne. » |
| E8 | page ouverte sans jeton | « Rien n'a été effacé ici. » Lien « Ouvrir Luciole » |
| E9 | autre onglet | « Luciole a été effacée depuis un autre onglet. » puis « Tu peux fermer celui-ci. » |
| E10 | bulle `donnees-effacer-appareil` | « Efface de ce navigateur tout ce que Luciole y garde, sans écrire de codex d'abord. Les fichiers téléchargés restent. Irréversible. » |

Ajoutés en codant :

| Code | Où | Texte | Pourquoi |
|---|---|---|---|
| E11 | titre des deux fenêtres et de la fenêtre E7 | « Effacer Luciole de cet appareil » | une fenêtre de `uiDialogues` porte un titre ; le nom du geste |
| E12 | troisième bouton de l'étape 1 | « Annuler » | le geste validé ne nomme que deux boutons, mais le banc 3 exige un « Annuler » à chaque étape ; sans lui, seuls Échap et le clic dehors sortaient |
| E13 | titre de l'onglet de la page à part | « Effacer Luciole de cet appareil » | |

E6 et E9 sont coupés en un titre et une phrase (la page affiche un titre par état) ; les mots sont ceux de la consigne.

Captures (1180 px, clair et sombre) : `/mnt/project-files/confidentialite/captures-effacer-luciole/` (carte Maintenance, étapes 1, 2 et 3).

## 4. Suppositions

**S1 à S10 validées par Grégoire le 22 déc. 2026 à 4 h 22 (Toronto).**

De la consigne, tenues :
- **S1.** L'étape 3 est l'écran final, après l'effacement.
- **S2.** Pas de mot « EFFACER » à taper. Deux fenêtres ; à l'étape 2, le focus est sur « Annuler » et Entrée annule.
- **S3.** « Je l'ai déjà » n'est pas vérifié.
- **S4.** Le geste vaut aussi pendant la démo (banc 9).

Prises en codant :
- **S5.** Le jeton vaut 60 s. Passé ce délai, la page n'efface rien (E8).
- **S6.** La sonde du serveur vise `effacer.html` elle-même (et non `version.json` comme `rechargement-sur.js`) : c'est la page dont on a besoin.
- **S7.** La page à part prend le thème de l'application (porté par le jeton) ; ouverte sans jeton, elle prend celui de l'appareil.
- **S8.** Un onglet prévenu par le canal vide son propre `sessionStorage` en arrivant sur la page (ce stockage est propre à chaque onglet : la page qui efface ne peut pas l'atteindre). Il ne touche à rien d'autre.
- **S9.** « Réessayer » (E6) n'existe que dans la page qui a reçu le jeton. Rechargée, elle affiche E8 et n'efface plus : il faut relancer le geste depuis Luciole.
- **S10.** En cas d'échec, l'effacement est **partiel** : les deux stockages sont déjà vidés et les bases non bloquées sont parties. E6 le dit (« n'a pas pu tout effacer »), sans détailler.

## 5. Bancs

**Vitest** : `tests/unit/sentinelle-effacer-appareil-2026-12-22.test.js`, 20 essais.
- La liste des bases : tout `indexedDB.open(` de `js/` ouvre une base de `BASES_A_EFFACER`. Rougi exprès (une base ajoutée dans un fichier de `js/`), puis remis.
- Les textes validés et proposés, mot pour mot ; l'emplacement du bloc.
- `reinitialiserDonnees` : empreinte du corps de la fonction, celle de la 1.283. L'essai de `sentinelle-audit-aide-15-oct-…` reste vert sans retouche.
- La page à part : un seul script, le sien, aucun script en ligne ; la publication la contient ; mêmes noms de jeton et de canal des deux côtés.
- Les trois invites, le drapeau, « Enregistrer sous », les connexions de `reserve.js`.

Bancs existants retouchés : `sentinelle-publication-liste-blanche` (la racine publiée), `sentinelle-scripts-atteints-et-parsables` (les `<script src>` de `effacer.html` comptent comme ceux de `index.html`, dans les deux sens), liste blanche de `sentinelle-copie-devient-production` (« seule copie de ton travail », « aucune copie avant d'effacer » : rubrique `garde`, duplicatas).

Suite Vitest complète : 1 110 fichiers, 15 022 essais, tous verts (lancée depuis `tests/`).

**Playwright, Chromium** : `tests/integration/effacer-luciole-de-cet-appareil.spec.js`, 19 essais : les bancs 1 à 6 et 8 à 10 en `http` (serveur local lancé par le banc) et en `file://`, le banc 7 en `http` seulement (en `file://`, aucun serveur ne peut manquer). Les 19 sont verts.
- Le « toujours rien 3 s plus tard » est une observation continue (un relevé toutes les 200 ms pendant 3 s), pas une pause suivie d'un regard : le plafond des pauses des specs ne monte pas.
- Bancs 4 et 5 rougis exprès (garde de `codex.js` retirée : l'invite native revient ; écoute du canal coupée : le second onglet ne part pas), puis remis.
- Banc 2 : le cas « annulé » est joué (fenêtre de choix refermée). Le cas « échoué » passe par la même valeur de retour (`false`) et n'est pas joué à part.
- Bancs voisins rejoués sous Chromium : `1007-*` (« Réinitialiser » et le codex à part), `1028-archiver-copies`, `archivage-*`, `codex-1011`, `codex-temoin-dit-vrai-lot-f`, `lot-f-*`, `lot-a2-verifier-archive`, `e1-archiver-trimestre`, `presences-lot-d-enregistrement`, `reserve-*`, `lot-g-*` : verts, sauf trois essais déjà rouges sous Chromium avant ce lot (liste du verdict Chromium du 19 déc. : `1028-archiver-copies:245`, une taille à l'octet ; `e1-archiver-trimestre:141` ; `reserve-1025:159`). Joués avec `LANG=C.UTF-8` (sans lui, quatre essais de `codex-1011` rougissent dans le conteneur : chemin accentué refusé par Chromium, artefact connu).

**Pas mesuré** : WebKit (Safari sur Mac et sur iPad), Firefox. À l'assemblage, essai à la main sur l'aperçu Netlify de la PR, jamais sur l'adresse réelle. Points à regarder sous Safari : `BroadcastChannel` (présent depuis Safari 15.4), `indexedDB.databases()` (Safari 14), le départ par `location.replace` sans invite, et le retour par « Précédent ».

## 6. Limites

De la consigne :
- Seule l'adresse où le geste est lancé est effacée. L'ancienne adresse relève de la purge prévue ailleurs.
- Seul ce navigateur est effacé, dans ce profil. Une icône Luciole sur l'écran d'accueil de l'iPad pourrait avoir son propre stockage (inférence, à essayer).
- Les fichiers de l'application (code, images) peuvent rester dans le cache du navigateur : aucune donnée de l'enseignant·e.
- La session Cloudflare Access n'appartient pas à Luciole et n'est pas fermée : la personne suivante pourrait ouvrir une Luciole vide.
- Le navigateur efface ses propres copies internes à son rythme ; Luciole ne peut ni le voir ni le garantir.

Vues en codant :
- **Un onglet resté sur une version d'avant la 1.284** n'écoute pas le canal. S'il tient une connexion, la suppression est bloquée et la page dit l'échec (E6, « Ferme ses autres onglets »). S'il n'en tient pas et écrit plus tard, il recrée des données après un succès affiché. Même chose pour un onglet de Luciole ouvert APRÈS l'effacement : c'est une Luciole vide, mais ce qui s'y écrit est neuf.
- **Sans `BroadcastChannel`** (très vieux navigateurs), les autres onglets ne sont pas prévenus : même comportement que ci-dessus.
- Le dossier `Monitorage_Travaux` et le dossier d'archives sur le disque ne sont pas touchés : seuls les LIENS vers eux, gardés dans le navigateur, sont effacés. L'étape 3 parle des fichiers téléchargés ; elle ne nomme pas ces dossiers.

## 7. Source et stock

- `reserve.js` : la source est tarie (les connexions se ferment). Rien dans le stock : aucune donnée n'était mal écrite, seule une connexion restait ouverte le temps de la page.
- Le geste lui-même n'écrit rien chez personne tant qu'on ne le lance pas.

## 8. Propositions de la consigne, tranchées

Les trois ont été présentées à Grégoire une à la fois le 22 déc. et validées ; la ligne des Nouvelles reste à écrire à l'assemblage.

- **Aide, encadré Loi 25** (index.html ~11376, approuvé mot pour mot, #862), après la phrase sur « Réinitialiser » : « « Effacer Luciole de cet appareil » efface aussi ta clé de signature, sans écrire de codex : c'est le geste à faire avant de céder un appareil. » **AJOUTÉE telle quelle le 22 déc. 2026, validée par Grégoire à 4 h 23 (Toronto)** ; la sentinelle la tient.
- **`CONFIDENTIALITE.md` (l. 139) et `CONFIDENTIALITE-POUR-LE-BLOG.md`** disent de « Réinitialiser » : « Tout part : élèves, notes, travaux, configurations. » C'est inexact : un codex à part est écrit d'abord, et la clé de signature ainsi que le lien vers le dossier d'archives restent. Proposition : « L'application écrit d'abord un codex à part, demande deux confirmations, puis vous fait écrire « EFFACER » en toutes lettres. Vos données partent : élèves, notes, travaux, configurations. Pour ne rien laisser dans le navigateur d'un appareil que vous cédez, utilisez plutôt *Effacer Luciole de cet appareil*. » **CORRIGÉ dans les deux fichiers du dépôt le 22 déc. 2026, validé par Grégoire à 4 h 27 (Toronto).** La page du blogue elle-même n'est pas touchée : Grégoire la republie.
- **Ligne des Nouvelles, VALIDÉE par Grégoire le 22 déc. 2026 à 4 h 30 (Toronto), à écrire à l'assemblage** : « Réglages › Données : « Effacer Luciole de cet appareil » retire de ton navigateur tout ce que Luciole y garde, pour un appareil que tu quittes ou que tu donnes. »

## 9. Trouvailles, par issue

- `js/signature.js` ouvre `labo-codex-identite` : non vérifié si ses connexions se ferment. Sans conséquence pour le geste (la page à part attend la fermeture des onglets, et le banc 1 est vert avec cette base présente). **Commenté ici, pas inscrit.**
- `reinitialiserDonnees` emploie encore `confirm`/`prompt` natifs. Hors lot (« Réinitialiser » reste telle quelle). **Pas inscrit** : aucun symptôme vécu.
