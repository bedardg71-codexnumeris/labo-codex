# Tri des classes muettes (#679, #870) — 25 décembre 2026, version 1.302, lot D

Une classe « muette » est posée par un script de `js/` sans qu'aucune feuille la définisse ni qu'aucun script la lise.
Mesure refaite sur la base de la 1.298 (`0befb87`) : **90** muettes, pas 103 (le plafond de la sentinelle n'avait pas suivi).

## Fait dans ce lot

| Tas | Classes | Geste |
|---|---|---|
| Règle écrite (8) | `u-mt-8`, `u-flex-gap-4`, `u-texte-secondaire`, `u-text-center-gris`, `u-text-center-erreur`, `profil-texte-petit-gris`, `echelle-texte-petit`, `travaux-badge-annote` | Le nom dit le style voulu ; la règle le tient par les variables de la palette (`styles.css`, bloc des utilitaires). |
| Retirée du script (6) | `statut-badge`, `seance-form-item`, `wizard-v2-row`, `pipeline-alerte-blobs`, `grille-section`, `production-section` | Étiquette sur un bloc entièrement stylé en ligne ; aucun script, aucun banc, aucune feuille ne la lit (supposition S3). |
| Crochet reconnu (6) | `actions-fiche-intervention`, `comparateur-editer-lien`, `import-category-toggle`, `item-carte-compact`, `palier-nom`, `pipeline-reglages-ligne` | Lue par un banc de `tests/integration/` : la sentinelle lit maintenant ces bancs aussi. |

Des six classes de #870 : `u-flex-between-mb15` et `-mb20` avaient déjà leur règle (12 oct.) ; `note-presence-editable` est un crochet (lu par `profil-etudiant-confidentiel.js`) ; les trois autres reçoivent leur règle ici. `.texte-muted` a sa règle dans le `<style>` d'`index.html`.

Plafond de la sentinelle : `MUETTES_MAX` 103 → **70**.

## Reste : 70 classes, tas proposé

Rien de ce qui suit n'a été touché : chaque geste change un écran ou demande la confirmation de S3.

### Règle à écrire, à juger à l'écran

| Classe | Fichiers | Ce que la règle changerait |
|---|---|---|
| `actions-item-vert` | travaux-ui.js | le bouton « Évaluer » en vert dans le menu d'actions |
| `alerte-info` | evaluation-sauvegarde.js, trimestre-v2-horaires.js | 42 emplois ; la règle vivante s'appelle `.alerte-information` : renommer donnerait un fond et un filet à 42 encadrés |
| `btn-lien` | equipes.js | bouton à l'allure d'un lien (Équipes) |
| `btn-lien-echeance-carte` | productions.js | bouton à l'allure d'un lien (Productions) |
| `echeance-simple-note` | productions.js | note sous l'échéance |
| `form-checkbox-label` | boite-outils.js | étiquette d'une case (boîte à outils) |
| `max-periodes` | saisie-presences.js | le maximum de périodes, à côté du champ |
| `modal-corps` | boite-outils.js | fenêtres de la boîte à outils |
| `modal-entete` | boite-outils.js | fenêtres de la boîte à outils |
| `modal-pied` | boite-outils.js | fenêtres de la boîte à outils |
| `niveau-palier` | cartouches.js | le palier dans une cartouche |
| `note-finale-grid-single` | profil-etudiant-sections-affichage.js | la note finale sur une seule colonne |
| `option-reference-introuvable` | productions.js | une référence introuvable dans un menu |
| `planif-badge-gris` | planification-carte.js | pastille grisée de la carte, posée et retirée par le script |
| `planif-note-hors-classe` | planification-carte.js | note « hors classe » d'un panneau de la carte |
| `table-bordures` | pratiques-gestion.js | tableau à filets (Pratiques) |
| `td-center` | liste-evaluations.js | centrer la cellule : 206 cellules et 11 en-têtes d'Évaluation › Liste et de Suivi › Liste bougeraient (412 sont déjà centrées par une autre règle) |
| `tirage-message` | boite-outils.js | message du tirage au sort |
| `tirage-placeholder` | boite-outils.js | invite du tirage au sort |
| `toggle-slider` | wizard-pratique-v2.js | le curseur d'un interrupteur, dans l'assistant de pratique |

### À retirer

| Classe | Fichiers | Motif |
|---|---|---|
| `btn-sm` | horaire.js, liste-evaluations.js, travaux-ui.js, trimestre-v2-horaires.js, trimestre-v2-init.js | 26 emplois ; « petit bouton » n'a plus de sens depuis les hauteurs de la 1.298 (44 ou 32 px selon la zone) |
| `pipeline-etapes-groupe` | travaux-ui.js | double l'identifiant du même nom, seul lu |
| `primo-popup-titre` | accompagnement.js | le script lit l'identifiant, pas la classe |
| `travaux-options-fleche` | travaux-outils.js | double l'identifiant du même nom, seul lu |

### Étiquettes de bloc ou de colonne sans intention de style (46)

Elles nomment un bloc pour le lecteur du code (colonnes de « Rythme de travail », blocs du Comparateur, de l'import, du pipeline). Aucune n'appelle un style. Selon S3 elles sortiraient du script ; à faire par module, quand le module est ouvert pour autre chose.

| Classe | Fichiers |
|---|---|
| `aide-action` | accompagnement.js |
| `apercu-pdf-pied` | export-pdf.js |
| `champ-perso-ancre` | productions.js |
| `codex-data-archive-item` | codex-data-ui.js |
| `comparateur-col-tete` | comparateur-pratiques.js |
| `comparateur-nonconstr` | comparateur-pratiques.js |
| `comparateur-profil-niveau` | comparateur-pratiques.js |
| `comparateur-source` | comparateur-pratiques.js |
| `comparateur-source-ctrl` | comparateur-pratiques.js |
| `comparateur-source-label` | comparateur-pratiques.js |
| `den-garde` | pratiques/denotation-saisie-ui.js |
| `den-justif` | pratiques/denotation-saisie-ui.js |
| `echeance-simple-checkbox` | productions.js |
| `editeur-cibles` | pratiques/editeur-cibles.js |
| `exploration-arbre-racine` | comparateur-pratiques.js |
| `export-perso-choisies` | planification-carte.js |
| `glossaire-fiche-guide` | accompagnement.js |
| `glossaire-lien-guide` | accompagnement.js |
| `import-item` | import-export.js |
| `mode-normal` | modes.js |
| `pipeline-etapes-contenu` | travaux-ui.js |
| `pipeline-jeton-sous-select` | travaux-ui.js |
| `pipeline-radio-label` | travaux-ui.js |
| `prep-palette-etendu` | travaux-preparation.js |
| `preview-quicklook-prec` | travaux-export-pdf.js, travaux-ui.js |
| `preview-quicklook-suiv` | travaux-export-pdf.js, travaux-ui.js |
| `reserve-ouvrir-versement-item` | reserve-ouvrir.js |
| `rythme-col-t1-max` | rythme.js |
| `rythme-col-t1-med` | rythme.js |
| `rythme-col-t1-min` | rythme.js |
| `rythme-col-t1-moy` | rythme.js |
| `rythme-col-t1-n` | rythme.js |
| `rythme-col-t1-periode` | rythme.js |
| `rythme-col-t1-prod` | rythme.js |
| `rythme-col-t1-tendance` | rythme.js |
| `rythme-col-t2-evaluees` | rythme.js |
| `rythme-col-t2-moy2` | rythme.js |
| `rythme-col-t2-remise` | rythme.js |
| `rythme-col-t2-restantes` | rythme.js |
| `rythme-col-t2-temps` | rythme.js |
| `sous-critere-observation-groupe` | grilles.js |
| `sous-critere-pli-titre` | grilles.js |
| `td-radio-corbeille` | travaux-doublons-ui.js |
| `td-radio-garder` | travaux-doublons-ui.js |
| `travaux-drop-zone-contenu` | travaux-ui.js |
| `travaux-tableau-select-prod` | travaux-ui.js |

Compte : 20 + 4 + 46 = 70.
