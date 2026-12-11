# Rapport : verdict WebKit de la 1.273.0 (rapport d'étape)

Mandat : `plans de travail/MANDAT-2026-12-11-assemblage-1.273.0.md`. Écrit le 11 déc. 2026 à 14 h (Toronto) par la session du Mac. **Rien n'est en ligne, `main` n'a pas bougé (7f465c1).**

## 1. Ouverture

- Node v24.18.0. `origin/main` = 7f465c1, sommet reçu = a0400ac4c, `main` ancêtre : conformes.
- 12 h 31 : Chrome ouvert et Mac sur batterie : arrêt, signalé. Vitest joué en attendant.
- 12 h 55 : Mac redémarré par Grégoire, secteur, Chrome, Teams et Drift fermés, mémoire libre 87 %. Charge retombée sous 6 à 12 h 58.
- Arbre à part `../labo-codex-1.273.0`, `npm ci` passé.

## 2. Vitest

1071 fichiers, 14 334 / 14 334 verts (49 s), les deux bancs d'équivalence compris.

## 3. Balayage large (règle 17) : 137 bancs joués sur 192, en cours

Liste : 191 bancs par le nom, plus les 17 bancs de la branche (18 fichiers au diff, dont un qui n'est pas un banc), 192 sans doublon. Joués un à un, gardes de charge et de mémoire avant chacun.

- `barre-outils-compacte` : 30 / 30 verts (« à 1180 pt, chronomètre affiché » compris) : la demande n° 119 ne le rougit pas.
- Rouges à la base, inchangés : `lot-a-anonymisation-enregistre` (R5), `palette-evaluation-compacte` (la bulle).
- Seconds essais (ne bloquent pas, #534) : carte-aide-materiel I4, critere-algorithmique-palette, evaluer-868, grilles-sous-criteres-condense (base), palette-evaluation-compacte, palette-evaluation-un-defilement-1214, palette-retroaction-compacte.

### Cas de délégation (règle 18, point 2 : retouche de banc seule, aucun fichier servi ne change)

1. **`centre-d-aide-bilan-collectif`** (banc neuf, demande n° 122), 2 rouges : `browserContext.newPage: Unknown permission: clipboard-write`. WebKit ne connaît pas cette permission de Playwright ; le banc avait été écrit hors WebKit. Remède : le presse-papiers est doublé, comme dans `retroaction-760-759-observations-et-copie` et `palette-retroaction-compacte`. Preuve : 2 verts ; le banc rougit quand le texte attendu change (« Séances 4 » au lieu de 3). Ce que le banc ne tient plus : la lecture du vrai presse-papiers. Commit 5b769b7f7.
2. **`ortho-lot-4-codes-sur-copie`**, 4 rouges : le banc cliquait la porte « Tu es orthopédagogue ? », renommée « Tu offres un service d’aide ? » par la demande n° 118, qui a mis à jour les bancs voisins mais pas celui-ci. Même remplacement que dans `ortho-lot-2-episodes-interventions`. 4 verts. Commit 64153eca1.
3. **`parcours-1-et-2`** (1 rouge) et **`menu-demo-2026-11-16`** (4 rouges, hors balayage, trouvé par recherche du même libellé) : la ligne du menu attendue « Vue d’orthopédagogie » s'appelle « Vue des services d’aide » sans service (demande n° 118). Même remplacement que dans `ortho-menu-vue-orthopedagogie`. Verts. Commit 9f742c633.

Les libellés neufs sont ceux que Grégoire a validés (Nouvelles 1.273, points 2) : les retouches alignent les bancs, elles ne changent aucun mot servi.

### Mémoire : arrêt à 13 h 52

`parcours-4-recevoir-et-rendre` : l'essai « voie sans fichier » a figé (coupé à 7 min), mémoire libre 82 % → 57 %, 63 % ensuite, compresseur à 1,9 M pages, sans redescente. Même gel que les 8 et 10 déc. (il suit la mémoire accumulée, pas un banc). La garde (60 %) n'a pas été forcée. Restent 55 bancs, puis le verdict : un redémarrage du Mac est demandé avant de reprendre.

## 4. Verdict

Pas commencé. Sommet à juger : celui de la branche après ce rapport.
