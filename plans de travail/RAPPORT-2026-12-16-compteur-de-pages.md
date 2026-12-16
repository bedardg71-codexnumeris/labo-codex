# Rapport : le compteur de pages (Plausible) et les textes de sécurité, pour la 1.278

16 déc. 2026, fil « Coder la mesure d'usage Plausible (1.278) » (Fable). Branche `lot/mesure-usage-plausible-1.278`, partie de `main` = d29f233 (1.277.0).
Cadrage : `CADRAGE-2026-12-16-mesure-usage-plausible.md` (lots M1, M2, M3). Textes de sécurité : `ANALYSE-2026-12-16-acces-tiers-aux-donnees-locales.md` §7.
Ni release ni entrée de Nouvelles : l'assemblage les pose.

## Ce qui est livré

- **`js/mesure-usage.js`** (neuf) : trois listes fermées (53 pages, 24 gestes, 10 parcours), envoi `POST text/plain` à `/lc/e` avec trois champs (`name`, `url`, `domain`), garde d'adresse (`app.luciole.education` seulement), case « Éteindre le compteur », interrupteur `MESURE_ACTIVE`. Aucun cookie, aucun `referrer`, rien d'écrit sur l'appareil par le compteur.
- **`netlify.toml`** : réécriture 200 de `/lc/e` vers `https://plausible.io/api/event`. CSP inchangée.
- **Gestes** : un appel d'une ligne à chaque point d'entrée, `window.mesurerGeste?.('Nom')` ou `window.mesurerGesteSi?.(condition, 'Nom')` : aucune branche de plus dans les fonctions touchées (cliquet de complexité inchangé).
- **Pages** : `noterEcran` (`js/rapport-bug.js`) passe l'écran lu par `ecranAffiche()` au module. `navigation.js` et `config.js` ne sont pas touchés.
- **Réglages › Préférences** : carte « Compteur de pages », case « Éteindre le compteur » (clé d'appareil `laboCodex.compteurEteint`, hors codex).
- **Textes** : la promesse corrigée aux six endroits, le texte complet du compteur dans l'Aide, les trois textes de sécurité (voir plus bas).
- **Bancs** : `mesure-usage-2026-12-16.test.js` (27), `sentinelle-mesure-usage-listes-fermees.test.js` (16), `mesure-usage-textes-2026-12-16.test.js` (12). Neuf break-tests joués, arbre restauré après chacun (liste en tête des deux premiers fichiers).

## Où chaque geste est compté

| Geste | Point d'appel |
|---|---|
| Assistance ouverte | `ouvrirPanneau` (`assistance.js`) |
| Parcours lancé, Parcours terminé | `definirEtat` et `definirEtatModele` (`assistance.js`), au passage d'état ; le parcours du service, qui ne tient pas d'état, dans `parcours-orthopedagogie.js` |
| Guide pédagogique ouvert | `ouvrirGuidePedagogique` (`guides-pedagogiques.js`) |
| Nouvelles ouvertes | `afficherModalNouveautes` (`init-inline.js`) |
| Signalement envoyé | `archiverRapportBug` (`rapport-bug.js`) : copie, fichier ou courriel |
| Production créée | `sauvegarderProduction` (`productions.js`), création seulement |
| Grille créée | `sauvegarderGrilleTemplate` (`grilles.js`), création seulement |
| Pratique configurée | `finaliserCreationPratique` (`wizard-pratique-v2.js`), création ou modification |
| Matériel apporté | `materielCreation.creer` (`materiel-creation.js`) |
| Copies importées | `importerTous` (`travaux-import.js`), une fois par lot |
| Évaluation enregistrée | la première écriture d'une évaluation par l'enregistrement automatique (`evaluation-chargement.js`) |
| Évaluation verrouillée | `_postSauvegardeSauv` (`evaluation-sauvegarde.js`) et `_postSauvegardeMod` (`evaluation.js`) |
| Copie annotée | `sauvegarderAnnotation` (`travaux-annotation.js`), une fois par copie et par ouverture de l'application |
| Rétroaction exportée en PDF | `_livrerLePdf` (`travaux-export-pdf.js`) : copie annotée, dossier complet, synthèse seule |
| Présences saisies | `ecrirePresencesSeance` (`saisie-presences.js`), une fois par séance et par ouverture de l'application |
| Observation notée | `_inscrire` (`observation-cibles.js`) ; `inscrireObservation` de la vue du service |
| Intervention ajoutée | création dans `interventions.js` (vocabulaire des interventions) ; `ajouterIntervention` de la vue du service |
| Rencontre de service notée | création dans `interventions.js` (vocabulaire des rencontres) ; `inscrireSeance` de la vue du service |
| Codex mis à jour | `_mettreAJourLeCodex` (`codex.js`) ; le codex à part d'avant une suppression n'est pas compté |
| Codex ouvert | `_ouvrirLeFichierChoisi` (`codex.js`) |
| Synthèse CSV exportée | `exporterSyntheseResultatsCSV` |
| Ressource partagée | `partage-export.js`, après le téléchargement du `.lcz` |
| Partage importé | `partage-import.js`, à l'acceptation |

## Ce que j'ai supposé (à corriger d'un mot)

1. **Les adresses suivent les mots des onglets**, pas les identifiants du code : `/etendue/cadre/trimestre`, `/etendue/evaluation/preparer`, `/etendue/suivi/services-d-aide`. Le cadrage donnait `/etendue/suivi/suivi-groupe` en exemple ; la forme lisible sert mieux la lecture du tableau de bord.
2. **« Je regarde » compte comme un parcours lancé**, au même titre que la pratique guidée. Il se joue dans la démonstration : son adresse est `/demo/parcours/<id>/lance`, celle de la pratique guidée `/parcours/<id>/lance`. Reprendre un parcours déjà en cours ne recompte pas.
3. **« Évaluation enregistrée » = la première écriture d'une évaluation** (l'enregistrement automatique écrit à chaque retouche ; le bouton d'enregistrement de l'application est le verrouillage).
4. **Un geste fait avant qu'une page connue soit comptée** part sous `/autre`.
5. **L'entrée « Qui est responsable des données de mes étudiant·es ? »** est rangée dans Aide › Codex et archives, après « Ce qui sort de l'application ».
6. **La carte des Préférences** s'intitule « Compteur de pages » et porte une phrase d'aide sous la case, non validée : « Luciole compte les pages ouvertes et quelques gestes, sans cookie et sans savoir qui tu es, pour voir quoi améliorer. Coche la case pour que cet appareil ne soit plus compté. »
7. **L'infobulle de Réglages › Données** : « Tes données restent sur ton appareil (stockage local) : elles ne sont envoyées nulle part. » (la phrase proposée, fondue dans la première pour ne pas dire deux fois « Tes données »).

## Les textes posés

- Accueil › À propos, colonne 4 : mot pour mot (6 h 44), avec « En savoir plus ».
- Aide › Codex et archives › « Ce qui sort de l'application » : première phrase « Tes données ne quittent pas ton appareil sans un geste de ta part. » ; intertitre « Le compteur de pages » et le texte complet (6 h 23, 6 h 33).
- Réglages › À propos : « Aucune donnée d'étudiant·e ne quitte ton appareil ».
- Aide › Commencer : « Seul un compteur de pages, sans cookie, fait exception. » avec « En savoir plus ».
- Réglages › Données : « Tes données ne sont envoyées nulle part » ; son infobulle (supposition 7).
- Encadré Loi 25 : « Luciole ne les envoie nulle part. Une extension ou un assistant IA que tu autorises dans ton navigateur peut toutefois les lire : travaille dans un navigateur sans extensions, ou en mode anonymisé. » (7 h 13).
- Entrée d'aide « Qui est responsable des données de mes étudiant·es ? » : quatre paragraphes, mot pour mot (7 h 21, 8 h 17).
- Fenêtre du codex à part : « Quand tu n'en as plus besoin, mets ce codex à la corbeille : garder toutes les copies encombre ton disque et multiplie les risques de fuite. » (8 h 17), sur une ligne à elle après la phrase du 15 oct.

## Vitest

Suite complète jouée le 16 déc. 2026 dans le nuage : 1 087 fichiers, 14 604 essais, tous verts. WebKit non joué (pas de Mac dans cette session).

## Trouvailles

- **Inscrit, à trancher par Grégoire avant la mise en ligne** : trois documents publics disent maintenant le contraire de ce que fait l'application. `CONFIDENTIALITE.md:57` et `CONFIDENTIALITE-POUR-LE-BLOG.md:15` (« Il n'y a ni traceur, ni statistique d'usage, ni service externe appelé pendant que vous travaillez. »), `PRIVACY.md:285` (« Aucune télémétrie, aucun pixel de suivi, aucune balise analytique. »), `README.md:28` (« aucune télémétrie »). Le cadrage (§6.1) les renvoyait à l'assemblage. Non touchés : ces mots engagent publiquement.
- **Inscrit, pour Grégoire** : l'encadré Loi 25 dit toujours que les données « demeurent sous la responsabilité de ton établissement », et l'entrée neuve, juste en dessous, répond « Toi » à « Qui est responsable ? ». Les deux textes sont validés chacun de leur côté ; lus à la suite, ils se contredisent en apparence.
- **Inscrit** : les sentinelles de l'Aide et de l'accueil qui tenaient les anciens mots sont mises à jour avec la date et l'heure de la validation (`sentinelle-862`, `sentinelle-aide-…-forme`, `-lot-2d`, `-lot-4`, `sentinelle-accueil-…-846`, `sentinelle-ton-codex-…`), ainsi que le banc WebKit `1007-codex-a-part-avant-suppression.spec.js`, non joué ici.

## À faire à l'assemblage et le premier jour

- Les jetons `?v=` des 26 fichiers `js/` touchés sont posés par ce lot ; la release les reposera.
- Ligne des Nouvelles proposée : « Luciole a maintenant un compteur de pages. Il relève le nom des pages ouvertes et de quelques gestes, sans cookie et sans savoir qui tu es, pour voir quoi améliorer. Tes données restent sur ton appareil. Tu peux l'éteindre dans Réglages › Préférences. »
- WebKit : rien ne part en `file://` ; aucun banc n'a de requête de plus. À jouer : `1007-codex-a-part-avant-suppression.spec.js` (texte de la fenêtre) et `aide-lot-4-1152.spec.js`.
- Premier jour en ligne : vérifier sur le tableau de bord de Plausible que les visiteurs ne se confondent pas en un seul et que le pays est plausible (l'IP du client derrière Cloudflare puis Netlify, cadrage §3.2). Repli écrit au cadrage.
- Sur le Mac ou l'iPad de Grégoire : cocher « Éteindre le compteur » sur chacun de ses appareils (la case vaut par appareil et par navigateur).
