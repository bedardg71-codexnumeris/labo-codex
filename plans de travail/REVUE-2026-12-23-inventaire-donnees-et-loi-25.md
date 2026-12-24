# Revue de l'inventaire des données et de la Loi 25 (axe 5 de l'audit)

23 décembre 2026. Inspection seule : rien n'a été changé au code ni aux textes publiés. Ce document n'est pas un avis juridique.

## Portée et méthode

- **Code lu** : branche `essai/reunion-provisoire-1.288-1.290-parcours` (sommet 1101839d), plus les branches des PR 232 (service worker), 234 et 241 (archive anonymisée, clôture). Lecture de code seulement : aucune base réelle ouverte, aucune vraie donnée d'élève.
- **Textes lus** : `PRIVACY.md` (v1.3), `CONFIDENTIALITE.md`, `INCIDENTS.md`, `INFO-ELEVES.md`, les trois fichiers de `audit annuel/audit/05-security/`, les notes de décembre (accès tiers, résilience, Plausible, confidentialité).
- **Lois lues à la source** : Loi sur l'accès (A-2.1) et Loi sur le secteur privé (P-39.1) sur LégisQuébec, versions à jour au 15 octobre 2026. Politique de données de Plausible sur son site.
- **Critères** : (1) ce que l'application peut garder, où, combien de temps ; (2) ce que les textes publiés en disent ; (3) ce que la loi demande à l'organisme qui détient ces renseignements.
- **Trois étiquettes** : **Fait** (lu dans le code ou dans la loi), **Inférence** (ma lecture, non juridique), **À faire trancher** (juriste ou responsable de la protection des renseignements personnels du cégep, ci-dessous « responsable PRP »).

### Limites

- Les articles de loi ont été lus par un outil qui résume la page : le sens est vérifié, pas le mot à mot. Les articles 83 et 89 (accès et rectification par la personne concernée), les sanctions et le Règlement sur l'anonymisation n'ont pas pu être relus (page tronquée ou table des matières seulement).
- Les rapports 05-3 et 05-4 de mai ne sont pas au dépôt : je ne sais pas ce que l'inventaire de mai listait exactement.
- Rien n'a été vérifié en ligne : réglages de Cloudflare Access, tableau de bord de Plausible, état réel du site.
- Biais possible : un audit pousse à trouver des défauts. J'ai classé par gravité et gardé une section sur ce qui s'est amélioré pour le contrebalancer.

## 1. Le point le plus grave : des diagnostics médicaux par élève, nulle part déclarés

**Faits.**

- La fenêtre « Informations confidentielles » du profil d'un élève (`js/profil-etudiant-confidentiel.js`, bouton dans le profil) enregistre, par élève : une **catégorie de diagnostic** et une **sous-catégorie** choisie dans une liste (trouble du spectre de l'autisme, épilepsie, cancer, trouble de l'humeur, trouble psychotique, dyslexie, TDA/H, etc.), des « défis » (français langue seconde, intégration culturelle, socialisation), le parcours (échec, abandon, décrochage) et des notes libres.
- Ces renseignements vivent dans la clé `confidentielEtudiants`, par trimestre, en clair. Le codex (.zip, non chiffré) et la Réserve les emportent (`js/reserve.js:95`, `js/trimestres.js:185`).
- La clôture de la 1.293 (PR 241) efface `sa` et `caf` des fiches. Elle **ne touche pas** `confidentielEtudiants` : après la clôture, le diagnostic reste.
- L'archive anonymisée (PR 234) les exclut expressément. C'est le bon côté.
- Aucun texte publié n'en parle : ni le tableau des données de `PRIVACY.md` (§3.1), ni `INFO-ELEVES.md` (le modèle remis aux élèves), ni `CONFIDENTIALITE.md`. La mesure du 20 décembre (identifiants stockés) n'avait relevé que la case SA.
- La fenêtre date d'avant l'audit de mai (« Beta 96.1 »). Elle n'est donc pas neuve : c'est un trou de l'inventaire, pas une régression.

**Loi (faits).** A-2.1, art. 59, dernier alinéa : un renseignement est sensible notamment par sa nature médicale. Art. 64 : nul ne peut recueillir au nom d'un organisme public un renseignement qui n'est pas nécessaire à ses attributions. Art. 63.1 : les mesures de sécurité se règlent sur la sensibilité. Art. 65 : la personne est informée de ce qui est recueilli et pourquoi. Art. 73 : destruction ou anonymisation quand la fin est accomplie.

**Inférences.**

- Un enseignant reçoit d'ordinaire des services adaptés les mesures d'accommodement, pas le diagnostic. La nécessité de garder le diagnostic lui-même paraît difficile à défendre.
- La décision du 20 décembre (« chaque donnée sensible a une durée de vie liée à son usage ») s'applique ici plus encore qu'à la case SA, mais la clôture ne la met pas en œuvre pour ce stock.

**À faire trancher.** Un enseignant peut-il garder le diagnostic d'un élève, et si oui à quelles conditions ?

**Propositions.**

1. Décider du sort du bloc « Diagnostic » : le retirer (garder au plus les mesures d'accommodement), ou le garder en l'assumant dans les textes.
2. Ajouter `confidentielEtudiants` à l'effacement proposé à la clôture, avec le geste à part déjà noté pour les trimestres déjà clos.
3. L'inscrire à l'inventaire, à `PRIVACY.md` §3.1 et à `INFO-ELEVES.md`.

## 2. Les dossiers des services : aucune fin de vie

**Faits.**

- `dossiersService` (orthopédagogie, services adaptés, centre d'aide) est une clé globale, hors trimestre. L'en-tête du module le dit : « un dossier traverse les années », « on ne supprime rien ». Une séance se retire (elle reste, barrée) ; un dossier ne se supprime pas. Depuis la 1.290, un service qui a des dossiers ne se supprime pas non plus (`js/cours.js`). Il ne reste que « Réinitialiser » ou « Effacer Luciole », qui emportent tout.
- Un dossier porte des séances (texte libre, 2 000 caractères), des interventions, des besoins, des observations, des relevés de copie. Aux services adaptés, l'existence même du dossier révèle une situation de handicap.
- La clôture ne les atteint pas, la Réserve ne les emporte pas, le codex les emporte en clair. L'archive anonymisée les exclut.
- `registreLongitudinal` (suivi d'un élève d'un trimestre à l'autre : nom, prénom, DA, copies datées du dossier d'évaluation) est aussi global et sans fin de vie.
- Le bilan individuel sort en texte à copier-coller, descriptions de séances comprises.
- Depuis la 1.290, une séance et un besoin se corrigent : c'est un progrès pour la rectification.

**Loi (fait).** Art. 73 : destruction ou anonymisation quand la fin est accomplie, sous réserve de la Loi sur les archives.

**Inférences.**

- L'utilisateur d'un service n'est pas un enseignant mais un professionnel du cégep : ses dossiers sont plus nettement encore des documents de l'établissement, soumis à son calendrier de conservation.
- « On ne supprime rien » est un bon principe pour l'intégrité d'un dossier en cours. Il devient un défaut quand le service est terminé depuis des années.
- Coller un bilan dans un courriel ou un document partagé est une communication de renseignements personnels (art. 59) : l'application ne le dit pas au moment du geste.

**À faire trancher.** La durée de conservation d'un dossier d'aide au collégial, et qui la fixe (calendrier de conservation du cégep, non vérifié).

**Propositions.** Un geste « Détruire ce dossier » (dossier fermé, confirmation forte) ou une durée réglable par le service ; la même question pour le registre longitudinal ; une phrase au moment de copier un bilan.

## 3. Les textes publiés s'appuient sur la mauvaise loi et citent des articles faux

**Faits.**

- Les cégeps sont nommés à l'art. 6 de A-2.1. L'art. 52.2 rend l'organisme public responsable des renseignements qu'il détient, et l'art. 1 vise les documents détenus dans l'exercice de ses fonctions, même conservés par un tiers.
- `PRIVACY.md` raisonne presque entièrement sur P-39.1 (secteur privé) pour conclure que « la loi ne s'applique vraisemblablement pas ». Cela vaut au mieux pour l'auteur comme éditeur. Pour chaque utilisateur en cégep, c'est A-2.1 qui compte, et le texte ne le dit qu'en passant.
- `INCIDENTS.md` cite « l'article 63.5 de la Loi 25 » avec un texte entre guillemets sur « toute personne qui exploite une entreprise ». Dans A-2.1, 63.5 est l'évaluation des facteurs relatifs à la vie privée ; le registre des incidents est à 63.11, l'incident est défini à 63.9, l'avis à la Commission à 63.8. Dans P-39.1, le registre est à 3.8. La citation ne correspond à aucun des deux.
- `PRIVACY.md` §9 donne les droits avec des numéros de P-39.1 (27, 28, 28.1, 14). L'art. 28.1 porte sur la cessation de diffusion et la désindexation, pas sur un droit général à l'effacement.
- La liste de l'audit (`loi25-checklist.md`) cite « art. 3.3 LCCJTI », « art. 8 LCCJTI » et « art. 12.1 Loi 25 ». 3.3 et 12.1 sont des articles de P-39.1 ; leurs pendants publics sont 63.5 et 65.2. La LCCJTI est une autre loi.
- `INFO-ELEVES.md` renvoie les élèves au texte de P-39.1, alors que leurs droits envers un cégep viennent de A-2.1.
- La demande d'avis au responsable PRP est toujours « à compléter » dans `PRIVACY.md` (attendue « avant fin juin 2026 »).

**Inférence.** Il y a deux rôles à séparer nettement. Toi, comme éditeur : tu détiens des adresses courriel (Cloudflare Access), les signalements reçus par courriel et les statistiques de Plausible ; le régime est incertain. Chaque utilisateur, comme employé d'un cégep : A-2.1, et c'est l'établissement qui répond.

**À faire trancher.** Le régime de l'éditeur (aucune loi, ou P-39.1 si l'activité devient une entreprise : le webinaire, les dons, le forfait Plausible payant changent-ils quelque chose ?).

**Proposition.** Réécrire `PRIVACY.md` §1 et §9, `INCIDENTS.md` §1 et §2, la liste de l'audit et `INFO-ELEVES.md` autour de ces deux rôles, avec les bons numéros d'articles.

## 4. Plausible manque aux tableaux des transferts

**Faits.**

- Le compteur envoie trois champs (nom d'événement, adresse inventée, domaine) à `/lc/e`, que Netlify relaie à `plausible.io`. Listes fermées, éteignable, rien n'est écrit sur l'appareil.
- Selon la politique de Plausible, l'adresse IP est reçue, sert à calculer un identifiant du jour (haché avec un sel effacé après 24 heures) et une localisation approximative, puis n'est pas gardée. Les données sont hébergées dans l'Union européenne ; l'entité est estonienne.
- `PRIVACY.md` §10.4 parle encore de « deux services hébergés à l'étranger ». Le tableau « Hébergement et transferts hors Canada » de `CONFIDENTIALITE.md` ne nomme pas Plausible.
- `CONFIDENTIALITE.md` dit que le compteur « ne recueille aucune information personnelle ».

**Inférence.** L'IP est celle de l'enseignant, jamais d'un élève, et le risque est faible. Mais une IP est transmise hors Québec : « ne garde aucune information personnelle » serait plus exact que « ne recueille ».

**Proposition.** Ajouter la ligne Plausible aux deux tableaux et retoucher ce verbe.

## 5. Autres passages périmés (faits)

| Texte | Ce qu'il dit | Ce que le code fait aujourd'hui |
|---|---|---|
| `PRIVACY.md`, partout | `app.codexnumeris.org`, dépôt `Monitorage_v6`, code sous CC BY-NC-SA | `app.luciole.education`, dépôt `labo-codex`, code sous AGPL v3 |
| `PRIVACY.md` §3.1 | dix catégories de données | manquent : case SA, mesure d'aide, informations confidentielles, dossiers des services, traces et observations, registre longitudinal |
| `PRIVACY.md` §4 | aucun stockage hors IndexedDB et localStorage | la 1.292 ajoute une réserve du code de l'application (Cache Storage), sans donnée |
| `PRIVACY.md` §5.1 | `Étudiant-001`, clé `mapping_anonymisation` | noms scouts et noms d'insectes |
| `PRIVACY.md` §5.2 | un seul mécanisme, identifiants séquentiels, table de correspondance « en suspens » | deux mécanismes : l'export recherche (table gardée, téléchargeable) et l'archive anonymisée de la 1.293 (aucune table) |
| `PRIVACY.md` §8.1 | la Réserve n'est « jamais détruite » | clôture avec effacement, « Effacer Luciole de cet appareil » |
| `INFO-ELEVES.md` | `labo.codexnumeris.org`, « aucune transmission », « sur mon ordinateur personnel » | adresse changée, compteur de pages, appareil non précisé |
| `INCIDENTS.md` | « DRAFT du 22 mai 2026 » | jamais révisé |
| `CONFIDENTIALITE.md` | bloc « BROUILLON, NE PAS PUBLIER » en tête, point 7 ouvert | la page est en ligne sur le blogue |

## 6. Ce qui s'est amélioré depuis mai

- Effacement de `sa` et `caf` à la clôture (1.293), et principe de durée de vie liée à l'usage.
- Archive anonymisée en liste blanche, identifiants au hasard, sans table de correspondance.
- « Effacer Luciole de cet appareil » (1.284).
- Compteur de pages en listes fermées, relayé par la même origine, éteignable.
- Texte d'aide « Qui est responsable ? Toi », brouillage des courriels de Cloudflare désactivé.
- Séances et besoins corrigibles dans un dossier d'aide (1.290).

**Nuance sur le mot « anonymisé ».** L'art. 73 exige qu'il soit raisonnable de prévoir, en tout temps et de façon irréversible, qu'on ne puisse plus identifier la personne, selon les meilleures pratiques et un règlement. L'archive de la 1.293 garde les textes libres après une relecture humaine, pour de petits groupes. Qu'elle soit « anonymisée » au sens de la loi, plutôt que « dépersonnalisée » (art. 65.1), reste **à faire trancher**. Le règlement n'a pas été relu.

## 7. Inventaire mis à jour (ce qui manquait en mai ou a changé)

| Stock | Contenu | Sensibilité | Fin de vie aujourd'hui | Part dans |
|---|---|---|---|---|
| `confidentielEtudiants` | diagnostic, défis, parcours, notes libres | **sensible (médicale)** | aucune | codex, Réserve |
| `dossiersService` | dossiers d'aide, séances en texte libre | **sensible** | aucune | codex |
| `registreLongitudinal` | nom, prénom, DA, dossiers d'évaluation datés | nominative | aucune | codex |
| fiche élève `sa`, `caf` | inscrit aux services adaptés, mesure d'aide | sensible | effacement proposé à la clôture (1.293) | codex, Réserve |
| traces, observations (1.275 à 1.278) | niveaux et remarques par critère | nominative | celle du trimestre | codex, Réserve, archive anonymisée |
| photos de productions (caméra) | écriture, nom souvent visible | nominative | celle du trimestre | codex, Réserve |
| table de correspondance (export recherche) | lien identifiant et élève | nominative | aucune | téléchargeable à part |
| `pseudonymeCodexData` (1.293) | pseudonyme choisi par l'enseignant | faible | aucune | archive anonymisée |
| réserve du service worker (1.292) | code de l'application | aucune | remplacée à chaque version | rien |
| `laboCodex.compteurEteint` | choix d'éteindre le compteur | aucune | aucune | rien |
| Plausible (hors appareil) | pages et gestes ; IP reçue, non gardée | faible | selon Plausible | Union européenne |
| Cloudflare Access (hors appareil) | courriel, dernière connexion | nominative (utilisateur) | sans limite, retrait sur demande | États-Unis |

## 8. La liste de l'audit, point par point

| Exigence | Mai | Aujourd'hui | Pourquoi |
|---|---|---|---|
| 1. Responsable | jaune | jaune | avis du responsable PRP jamais reçu |
| 2. Politique | jaune | **rouge** | la politique omet des renseignements médicaux et cite la mauvaise loi |
| 3. Évaluation des facteurs (63.5) | à venir | jaune | toujours « en préparation » ; les services d'aide la rendent plus pressante |
| 4. Information aux élèves (65) | jaune | **rouge** | le modèle est périmé et incomplet |
| 5. Incidents (63.8 à 63.11) | jaune | jaune | registre présent, base légale fausse |
| 6. Droits des personnes | à vérifier | jaune | rectification mieux servie ; destruction d'un dossier d'aide impossible |
| 7. Décisions automatisées (65.2) | vert | vert | non relu en détail : l'application indique, l'enseignant décide |
| 8. Conservation (73) | jaune | **rouge** | trois stocks sensibles sans fin de vie |
| 9. Hors Québec (70.1) | jaune | jaune | Plausible à déclarer ; aucune donnée d'élève ne sort |
| 10. Transparence | vert | vert | inchangé |

Selon la règle de la liste (un rouge suffit), l'axe 5.4 passe au rouge et l'axe 5.3 revient au jaune.

## 9. Questions à porter au responsable PRP ou à un juriste

1. Un enseignant peut-il garder le diagnostic d'un élève inscrit aux services adaptés ?
2. Quelle durée de conservation pour un dossier d'aide, pour des notes de trimestre, pour des photos de productions ? Le calendrier de conservation du cégep les couvre-t-il ?
3. Un outil personnel choisi par l'employé exige-t-il une évaluation des facteurs relatifs à la vie privée par le cégep (art. 63.5) ?
4. L'archive de clôture est-elle « anonymisée » au sens de l'art. 73 et du règlement ?
5. Quel régime pour l'éditeur (adresses courriel, signalements, statistiques) ?
6. Un professionnel d'un service d'aide peut-il tenir ses dossiers dans un outil hors des systèmes du cégep ?

## 10. Ordre proposé

1. Trancher le sort du bloc « Diagnostic » (décision de Grégoire, puis code).
2. Étendre l'effacement de clôture à `confidentielEtudiants` (petit lot, avant que tu clores l'automne 2026).
3. Réécrire `INFO-ELEVES.md` (c'est le texte que les élèves reçoivent) puis `PRIVACY.md`, `INCIDENTS.md` et la liste de l'audit.
4. Donner une fin de vie aux dossiers d'aide et au registre longitudinal.
5. Relancer la demande au responsable PRP avec les six questions.

## Sources

- Loi sur l'accès aux documents des organismes publics et sur la protection des renseignements personnels (A-2.1), à jour au 15 octobre 2026 : https://www.legisquebec.gouv.qc.ca/fr/document/lc/a-2.1
- Loi sur la protection des renseignements personnels dans le secteur privé (P-39.1), à jour au 15 octobre 2026 : https://www.legisquebec.gouv.qc.ca/fr/document/lc/P-39.1
- Politique de données de Plausible : https://plausible.io/data-policy
- Règlement sur l'anonymisation (A-2.1, r. 0.1), table des matières seulement : https://www.legisquebec.gouv.qc.ca/fr/tdm/rc/A-2.1,%20r.%200.1/20240501
