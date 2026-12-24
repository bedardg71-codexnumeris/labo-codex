# Dossiers d'aide, lot D (1.290) : le mois des séances, les textes (23 déc. 2026)

**Textes VALIDÉS par Grégoire le 23 déc. 2026, à 18 h 06 (Toronto), en un seul lot (« Validé », en réponse au rapport, § 1), avec les suppositions du lot.** Seul·e l'intervenant·e les lit. Ils valent pour les
deux types de service. Consigne : `/mnt/project-files/plan-1.290/CONSIGNE-2026-12-22-dossiers-d-aide.md`, lot D.

## L'Accueil de la vue (js/orthopedagogie/mois-seances.js)

- D1. Les deux boutons du choix, au-dessus de l'agenda : « Semaine » et « Mois »
- D2. Le nom du groupe de boutons, pour le lecteur d'écran : « Affichage de l'agenda »
- D3. Le titre du mois : « Décembre 2026 · 3 élèves suivi·es » (le compte est celui de la semaine, inchangé)
- D4. Les flèches, pour le lecteur d'écran : « Mois précédent » et « Mois suivant »
- D5. Les colonnes : « dim. », « lun. », « mar. », « mer. », « jeu. », « ven. », « sam. »
- D6. Dans la case d'aujourd'hui, après le numéro : « · aujourd'hui » (le mot de la semaine ; caché à 820 px, où le
  trait du haut le dit)
- D7. Quand une case déborde (plus de deux noms) : « et 1 autre » / « et 2 autres »
- D8. Sous le mois, le titre du jour touché : « Mercredi 2 décembre » ; chaque ligne porte le nom de l'élève, la
  description de la séance (sinon « Séance inscrite », déjà en ligne) et le bouton « Voir le dossier » (déjà en ligne)
- D9. Centre d'aide, une rencontre ponctuelle dans la liste du jour : « Rencontre ponctuelle · [intervention] », sous le
  nom (ou « Sans nom », déjà en ligne) ; sans bouton, puisqu'elle n'a pas de dossier
  (js/orthopedagogie/vue-orthopedagogie.js)
