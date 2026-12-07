# Rapport — assemblage 1.268.0 (7 décembre 2026)

**Dernier relais (7 déc., 17 h 25) : ARRÊT au balayage large, rien n'est parti.** Un rouge hors base, défaut réel de la demande n° 92 (règle 18, cas 3) : pendant le parcours de l'orthopédagogie, la bulle recouvre le menu de l'en-tête ouvert, dont la ligne « Vue étendue » ne se clique plus. Le verdict complet n'a pas été lancé. `main` inchangé (`f13567d70`). Reprise : corriger dans le lot de la demande n° 92, puis nouvelle réunion, balayage et verdict sur le nouveau sommet.

## 1. Ouverture

Première session (16 h 25) : arrêtée avant de jouer quoi que ce soit, le Mac n'étant pas redémarré (mémoire libre 51 %, Chrome, Teams et l'application Claude ouverts). Elle avait créé l'arbre à part.

Seconde session (16 h 34), celle de ce rapport :

- `origin/main` = `f13567d70` ; sommet de `origin/assemblage/1.268.0-2026-12-07` = `4f8cd7ce2` ; base commune `f13567d70` (avance rapide possible). Conformes au mandat.
- Arbre `../labo-codex-assemblage-1.268.0`, branche locale `assemblage/1.268.0-2026-12-07`, à `4f8cd7ce2`, à jour avec origin. **Écart unique avec le mandat : l'arbre existait déjà** (première session) ; il n'a pas été recréé.
- `version.json` : 1.268.0, build `1207-1622`.
- Mac redémarré à 16 h 33 min 14 s ; secteur (batterie 82 %) ; mémoire libre 89 %, « Pages stored in compressor » : 0.
- Applications ouvertes : OneDrive, Little Snitch (agent). Chrome, Teams, Drift, l'application Claude : absents.
- Charge de 124 au sortir du redémarrage ; premier passage lancé à 16 h 38, charge 5,5.

## 2. Vitest

- Suite entière, depuis `tests/` : **1 025 fichiers, 13 894 / 13 894**, 56 s (16 h 38). Même compte que dans le nuage.
- Bancs d'équivalence, au chiffre près : cumulative **96 cas** (10 élèves), hybride **213 cas** (8 élèves) ; 330 essais verts. La branche ne modifie ni l'un ni l'autre.

## 3. Balayage large (règle 17)

**98 bancs** de `tests/integration` (sur 463), joués un à un sous WebKit, sous `caffeinate -i`, gardes de charge (6) et de mémoire (60 %) avant chacun : les noms contenant l'un des 21 mots du mandat, plus les 16 bancs ajoutés ou modifiés par la branche. De 16 h 44 à 17 h 23 ; 37 min de jeu. Mémoire libre de 87 % à 69 %.

Essais : 533 verts, 8 verts au second essai, 15 sautés, **7 rouges, sur 5 bancs**.

| Banc | Essais rouges | À la base ? |
|---|---|---|
| `aide-lot-2c-bis-1152` | 1 | connu |
| `carte-aide-materiel-2026-11-13` | 1 (I1, 1180 × 820) | connu |
| `demo-deja-ouverte-troisieme-groupe-2026-11-23` | 2 | connus |
| `je-regarde-lire-ta-classe-2026-11-22` | 2 (B, les deux formats) | connus |
| `ortho-parcours-ouvrir-ton-service` | 1 (« un service déjà créé ») | **hors base** |

Verts au second essai, non examinés (ils ne sont pas rouges) : `carte-aide-materiel` I4 820 × 1180 ; `en-tete-epure-2026-11-07` (la rangée d'onglets qui déborde) ; `entree-demo-2026-11-30` (4 essais) ; `palette-retroaction-compacte` (décocher « Contexte ») ; `parcours-1-et-2-2026-11-08` (le panneau). Aucun de ces bancs n'a d'entrée à la base, sauf `carte-aide-materiel`. Le verdict complet, quand il sera joué, dira s'ils se répètent.

### Le rouge hors base

`ortho-parcours-ouvrir-ton-service.spec.js`, « un service déjà créé › lancé du menu de la vue… », à 1366 × 768. Rouge aux deux essais (délai de 120 s), à la ligne 434 : `#menu-ortho-etendue` ne reçoit pas le clic, la bulle du parcours « intercepts pointer events ». Cette ligne du banc est la même que sur `main`.

Mesures, à l'étape 8 du parcours (« Une observation »), le menu ouvert :

| | Bulle (gauche, haut, droite, bas) | Menu ouvert | Essai |
|---|---|---|---|
| `main` (`f13567d70`) | 978, 92, 1358, 400 | 580 à 790 en x ; « Vue étendue » à 587, 122, 783, 174 | vert (8 s) |
| Branche (`4f8cd7ce2`) | 978, 92, 1358, 400 | 1129 à 1325 en x, 78 à 319 en y ; « Vue étendue » à 1129, 267, 1325, 319 | rouge, 2 fois |

- **Fait** : la bulle est au même endroit des deux côtés ; c'est le menu qui a changé de place. Sur la branche, le bouton du menu est à droite (x 1286 à 1332) et son panneau s'ouvre entièrement sous la bulle, qui passe devant lui et prend les clics. Les z-index calculés disent pourtant menu 10 000, bulle 9 002 : l'en-tête forme sans doute son propre contexte d'empilement (inférence, non vérifiée dans le CSS).
- **Fait** : la capture le montre – du menu ouvert, on ne voit qu'un liseré au-dessus de la bulle. Aucune de ses lignes (Assistance, Aide, Signaler, Soutenir, Vue étendue) n'est atteignable tant que la bulle est là.
- **Inférence** : c'est l'effet de la demande n° 92 (la navigation et le menu de la vue d'orthopédagogie déplacés dans l'en-tête). Le rapport du lot dit que ce banc a été joué sous Chromium seulement, à 1180 et à 820 px ; cet essai est à 1366 px.
- Portée : mesuré à 1366 × 768 seulement, à l'étape 8. Les autres étapes et les autres largeurs n'ont pas été mesurées.

## 4. Verdict WebKit — non joué

Le balayage a rendu un rouge qui arrête (§ 6). Aucun demi-morceau n'a été lancé ; l'état de l'outil du verdict est resté celui de la 1.267.0.

## 5. Issue

**Rien n'est parti.** `main` = `f13567d70`, `version.json` en ligne inchangé, aucun push sur `main`, aucun déploiement. Les demandes n° 90 à 93 restent ouvertes. `RELAIS.md` n'a pas été touché (il vit sur `main`).

## 6. Cas de délégation (règle 18)

- **Cas 1 (rouge aussi rouge sur `main`)** : aucun cas neuf. Les six essais rouges des quatre premiers bancs sont déjà des rouges connus de la base ; rien n'y a été ajouté.
- **Cas 2 (retouche de banc seule)** : aucun.
- **Cas 3 (tout autre rouge arrête)** : `ortho-parcours-ouvrir-ton-service`. Vert sur `main`, rouge deux fois sur la branche, dans un banc et sur des fichiers servis de la demande n° 92, avec un effet visible à l'écran. Ni le cas 1 ni le cas 2 ne s'appliquent.

### Recommandation

Corriger dans le lot de la demande n° 92, pas dans le banc : le banc dit vrai. Deux remèdes possibles, à choisir par la session du lot :

1. le menu de l'en-tête passe devant la bulle du parcours quand il est ouvert (empilement) ;
2. la bulle s'écarte, ou se replie, à l'ouverture du menu.

Le premier est le plus étroit (mon avis, à faire relire). Dans les deux cas, ajouter au banc un essai qui ouvre le menu pendant une bulle aux largeurs du parcours, et le jouer **sous WebKit** avant la réunion suivante. Le sommet changera : la release 1.268.0 (build `1207-1622`) sera à reprendre selon la procédure, et le balayage et le verdict repartent de zéro.

## 7. Traces

Hors dépôt, dans `~/Library/Caches/labo-codex-verdict/assemblage-1.268.0/` : `balayage.txt` (les 98 bancs), `balayage.tsv` (code, heure, durée, mémoire, résultat de chacun), `out-<banc>.log`, `vitest.log`, `equivalence.log`, `classer.mjs` (comparaison des rouges à la base), `balayage.sh`, `bulle-couvre-menu-1366x768.png` (la capture).

Deux copies temporaires du banc (`zz-mesure-tmp.spec.js`) ont servi aux mesures du § 3, dans l'arbre d'assemblage et dans celui de la 1.267.0 (à `f13567d70`) ; retirées aussitôt, les deux arbres sont propres.
