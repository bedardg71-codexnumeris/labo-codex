# Audit duplication CSS — index.html ↔ styles.css

**Date** : 2026-06-16 (re-génération ÉTAPE 0 — plage inline corrigée 16-3825)
**Ticket** : BACKLOG #297
**Mode** : Audit lecture seule. Aucune modification de code.
**Script** : `Rapports/_outils/audit-duplication-css.py`

---

## 1. Méthode

- Bloc inline extrait : lignes 25–3600 d'`index.html`.
- Parser naïf (CSS vanilla sans nesting) qui distingue les contextes `@media` / `@supports` / `@keyframes` (un sélecteur dans un `@media`
  est considéré comme une clef distincte de la même règle hors `@media`).
- Comparaison sur **blocs de propriétés normalisés** : whitespace réduit, commentaires retirés. L'ordre des propriétés est préservé (deux blocs avec le même contenu mais ordonné différemment sont considérés comme divergents — ce qui est correct pour CSS où l'ordre peut affecter le cascade en cas de redéfinition de la même propriété).
- Catégories :
  - **Identiques** : même sélecteur, même bloc normalisé → duplication pure, candidate à retrait dans un des deux fichiers.
  - **Divergentes** : même sélecteur, bloc différent → l'un surcharge l'autre. Source de bugs silencieux (cas du `.contenu min-height` du 28 mai matin).
  - **Inline seulement** / **Externe seulement** : pas de doublon, OK en l'état.

---

## 2. Statistiques globales

| Indicateur | Valeur |
|---|---:|
| Règles dans le `<style>` inline d'index.html | 589 |
| Règles dans `styles.css` | 6225 |
| **Sélecteurs communs (mêmes selecteur + contexte)** | 23 |
| → dont **identiques** (mêmes propriétés) | 7 |
| → dont **divergentes** (overrides potentiels) | 16 |
| Sélecteurs inline seulement | 565 |
| Sélecteurs externe seulement | 6193 |

**Lecture** : 23 sélecteurs sur 589 du bloc inline (3.9%) existent aussi dans `styles.css`.

---

## 3. Règles DIVERGENTES — priorité haute

Ces sélecteurs ont des propriétés différentes entre les deux sources. Selon l'ordre de chargement (`<style>` inline avant styles.css externe), **c'est styles.css qui gagne** sur tout ce qu'il redéfinit, mais le inline est utilisé pour ce que styles.css ne réécrit pas. Source du bug `.contenu min-height: 500px` non retiré du 28 mai matin.

**Total : 16 sélecteurs divergents.**

### 3.1 Échantillon des 30 premières divergences

| # | Sélecteur (contexte) | Inline | Externe | Δ taille |
|---|---|---|---|---:|
| 1 | `@keyframes fadeIn // from` | index.html:1537 | styles.css:7092 | 24 |
| 2 | `@keyframes fadeIn // to` | index.html:1541 | styles.css:7096 | 17 |
| 3 | ` // .bandeau-anonymisation` | index.html:552 | styles.css:33171 | 212 |
| 4 | ` // .bandeau-archive` | index.html:298 | styles.css:33171 | 224 |
| 5 | ` // .bandeau-demo` | index.html:493 | styles.css:33171 | 226 |
| 6 | ` // .bandeau-labo-codex-data-fermer` | index.html:661 | styles.css:33044 | 161 |
| 7 | ` // .bandeau-mise-a-jour` | index.html:363 | styles.css:33154 | 327 |
| 8 | ` // .conteneur` | index.html:290 | styles.css:1085 | 32 |
| 9 | ` // .controle-form` | index.html:1449 | styles.css:4984 | 1 |
| 10 | ` // .controle-form:focus` | index.html:1470 | styles.css:4993 | 87 |
| 11 | ` // .section.active` | index.html:1423 | styles.css:2205 | 34 |
| 12 | ` // .sous-navigation` | index.html:1389 | styles.css:1411 | 181 |
| 13 | ` // :root` | index.html:26 | styles.css:5 | 3137 |
| 14 | ` // body` | index.html:278 | styles.css:1038 | 23 |
| 15 | ` // body.mode-clair` | index.html:230 | styles.css:1127 | 382 |
| 16 | ` // html` | index.html:267 | styles.css:1033 | 48 |

### 3.2 Diff détaillé des 10 divergences les plus volumineuses

Pour aider la triage : pour chaque divergence parmi les 10 plus volumineuses, on montre le bloc inline et le bloc externe côte à côte (propriétés normalisées). Permet d'identifier en un coup d'œil les **valeurs réellement divergentes** vs les ajouts purs.

#### 1. ` // :root`

- **Inline** (index.html:26) — 4622 octets

```css
color-scheme: dark; --bleu-principal: #1a4a5e; --bleu-fonce: #0c1a22; --bleu-moyen: #244858; --bleu-clair: #6aacb8; --bleu-leger: #4a8a94; --bleu-carte: #1a3a48; --bleu-pale: #1a3040; --bleu-tres-pale: #142428; --bleu-anonymisation: #0c1a22; --orange-accent: #c8a060; --vert-pale: #0e2a28; --vert-doux: #2a5a4a; --vert-leger: #3aaa8a; --vert-succes: #34c759; --texte-sur-vif: #10231a; --texte-sur-accent: #10231a; --texte-sur-bandeau: #ffffff; --texte-vert: #34c759; --texte-bleu: #6cb8ee; --texte-rouge: #ff8a80; --rai-1-texte: var(--bleu-clair); --rai-2-texte: #a5b0fb; --rai-3-texte: #b9a2f7; --zone-pourquoi-texte: #7fb0ff; --zone-quoi-texte: #fb923c; --zone-comment-texte: #4ade80; --zone-verifier-texte: #e879f9; --zone-structure-texte: #c084fc; --zone-explicite-texte: #22d3ee; --som-orange: #ff6f00; --std-bleu: #0277bd; --spe-vert: #22c55e; --den-violet: #8b5cf6; --gradient-entete: linear-gradient(135deg, #0a1820 0%, #1a3848 100%); --gradient-fond-page: linear-gradient(135deg, #0e1e28 0%, #0c1a22 100%); --shadow-subtil: 0 1px 4px rgba(10, 30, 40, 0.3); --shadow-normal: 0 2px 8px rgba(10, 30, 40, 0.4); --shadow-prononce: 0 4px 14px rgba(10, 30, 40, 0.5); --shadow-fort: 0 8px 24px rgba(10, 30, 40, 0.55); --shadow-inset: inset 0 1px 3px rgba(10, 30, 40, 0.15); --radius-petit: 5px; --radius-moyen: 6px; --radius-grand: 12px; --radius-pill: 20px; --taille-micro: 0.7rem; --taille-petit: 0.8rem; --taille-controle: 0.875rem; --taille-base: 1rem; --taille-titre-carte: 1.1rem; --taille-titre-ecran: 1.5rem; --padding-compact: 3px 8px; --padding-compact-pill: 3px 10px; --padding-moyen: 10px 15px; --padding-moyen-pill: 6px 15px; --padding-large: 15px; --table-hover: rgba(106, 172, 184, 0.12); --nav-bg: #122a34; --nav-normal: #8aa4b0; --nav-hover: #6aacb8; --nav-actif: #6aacb8; --nav-bordure-actif: var(--orange-accent); --nav-actif-normal: #6aacb8; --nav-actif-anonymisation: #5a7a88; --sous-nav-bg: #0e1e28; --sous-nav-normal: #8aa4b0; --sous-nav-hover: #6aacb8; --sous-nav-actif: #7ec8d4; --btn-principal: #1a4a5e; --btn-principal-hover: #246478; --btn-ajouter: #1e5a4a; --btn-ajouter-hover: #287a64; --btn-modifier: #3a5070; --btn-modifier-hover: #4a6888; --btn-confirmer: #1e5a4a; --btn-confirmer-hover: #287a64; --btn-annuler: #b8864a; --btn-annuler-hover: #9a7040; --btn-supprimer: #7a3a3a; --btn-supprimer-hover: #6a2a2a; --niveau-attention-nul: #6aacb8; --niveau-attention-minimal: #34c759; --niveau-attention-faible: #7ae8a0; --niveau-attention-modere: #ffc107; --niveau-attention-eleve: #fd7e14; --niveau-attention-tres-eleve: #e84057; --niveau-attention-critique: #a02030; --gris-tres-fonce: #d0e0e4; --gris-fonce: #b0c4cc; --gris-moyen: #8aa4b0; --gris-clair: #80a0b0; --gris-tres-clair: #2a4a54; --gris-tres-pale: #142428; --bordure-claire: rgba(106, 172, 184, 0.25); --bordure-moyenne: rgba(106, 172, 184, 0.35); --alerte-fond-attention: rgba(200, 160, 96, 0.12); --alerte-bordure-attention: #c8a060; --alerte-texte-attention: #d4b878; --alerte-fond-information: rgba(106, 172, 184, 0.12); --alerte-bordure-information: #6aacb8; --alerte-texte-information: #7ec8d4; --alerte-fond-succes: rgba(52, 199, 89, 0.12); --alerte-bordure-succes: #34c759; --alerte-texte-succes: #5ae080; --alerte-fond-erreur: rgba(232, 64, 87, 0.12); --alerte-bordure-erreur: #e84057; --alerte-texte-erreur: #f06878; --etat-erreur-fond: rgba(232, 64, 87, 0.1); --etat-erreur-bordure: #e84057; --etat-erreur-texte: #f06878; --etat-valide-fond: rgba(52, 199, 89, 0.1); --etat-valide-bordure: #34c759; --etat-valide-texte: #5ae080; --etat-verrouille-fond: rgba(106, 172, 184, 0.06); --etat-verrouille-bordure: #5a7a88; --etat-verrouille-texte: #8aa4b0; --badge-evalue-fond: rgba(52, 199, 89, 0.12); --badge-evalue-texte: #5ae080; --badge-evalue-bordure: rgba(52, 199, 89, 0.3); --badge-non-evalue-fond: rgba(106, 172, 184, 0.08); --badge-non-evalue-texte: #8aa4b0; --badge-non-evalue-bordure: rgba(106, 172, 184, 0.2); --espacement-petit: 10px; --espacement-moyen: 20px; --espacement-grand: 30px; --jour-cours-reel-bg: rgba(106, 172, 184, 0.25); --reprise-bg: rgba(200, 160, 96, 0.15); --conge-bg: rgba(232, 64, 87, 0.12); --planification-bg: rgba(139, 92, 246, 0.12); --examens-bg: rgba(232, 64, 87, 0.08); --weekend-bg: rgba(106, 172, 184, 0.05); --surface-page: #0c1a22; --surface-section: #142428; --surface-conteneur: #142428; --surface-carte: #1a3040; --surface-element: #244858; --surface-input: rgba(106, 172, 184, 0.08); --ocean-moyen: #1a3040; --texte-principal: #d0e0e4; --texte-secondaire: #8aa4b0; --texte-muted: #80a0b0; --accent-primaire: #6aacb8; --accent-secondaire: #c8a060; --succes: var(--vert-succes);
```

- **Externe** (styles.css:5) — 7759 octets

```css
color-scheme: dark; --bleu-principal: #1a4a5e; --bleu-fonce: #0c1a22; --bleu-moyen: #244858; --bleu-clair: #6aacb8; --bleu-leger: #4a8a94; --bleu-carte: #1a3a48; --bleu-pale: #1a3040; --bleu-tres-pale: #142428; --fond-page-sature: #0e1e28; --fond-page-clair: #0c1a22; --shadow-subtil: 0 1px 4px rgba(10, 30, 40, 0.3); --shadow-normal: 0 2px 8px rgba(10, 30, 40, 0.4); --shadow-prononce: 0 4px 14px rgba(10, 30, 40, 0.5); --shadow-fort: 0 8px 24px rgba(10, 30, 40, 0.55); --radius-petit: 5px; --radius-moyen: 6px; --radius-grand: 12px; --radius-pill: 20px; --taille-micro: 0.7rem; --taille-petit: 0.8rem; --taille-controle: 0.875rem; --taille-base: 1rem; --taille-titre-carte: 1.1rem; --taille-titre-ecran: 1.5rem; --padding-compact: 3px 8px; --padding-moyen: 10px 15px; --orange-accent: #c8a060; --vert-pale: #0e2a28; --vert-doux: #2a5a4a; --vert-leger: #3aaa8a; --vert-succes: #34c759; --rouge-erreur: #e84057; --rouge-danger: #dc3545; --texte-sur-vif: #10231a; --texte-sur-accent: #10231a; --texte-sur-bandeau: #ffffff; --texte-vert: #34c759; --texte-bleu: #6cb8ee; --texte-rouge: #ff8a80; --rai-1-texte: var(--bleu-clair); --rai-2-texte: #a5b0fb; --rai-3-texte: #b9a2f7; --zone-pourquoi-texte: #7fb0ff; --zone-quoi-texte: #fb923c; --zone-comment-texte: #4ade80; --zone-verifier-texte: #e879f9; --zone-structure-texte: #c084fc; --zone-explicite-texte: #22d3ee; --zone-bas-texte: #F07E33; --zone-bas-pastille-texte: #FF9A5C; --zone-bas-pastille-fond: rgba(204, 85, 0, 0.3); --zone-signale-texte: #facc15; --zone-signale-pastille-texte: #ffe082; --zone-signale-pastille-fond: rgba(220, 160, 20, 0.2); --sarcelle-principal: #1a4a5e; --sarcelle-fonce: #0c1a22; --sarcelle-moyen: #244858; --sarcelle-clair: #6aacb8; --sarcelle-leger: #4a8a94; --sarcelle-carte: #1a3a48; --sarcelle-pale: #122a34; --sarcelle-tres-pale: #0e1e28; --som-orange: #ff6f00; --std-bleu: #0277bd; --spe-vert: #22c55e; --den-violet: #8b5cf6; --sel-sarcelle: #0e9384; --hybride-violet: #9c27b0; --bleu-meta: #9fc5e8; --entete-icone-claire: #c4d0e4; --entete-texte-pale: #b8c8e0; --entete-bande-pale: rgba(106, 172, 184, 0.10); --biblio-id-texte: #9fc5e8; --biblio-id-fond: #142428; --biblio-id-bord: rgba(106, 172, 184, 0.35); --table-hover: rgba(106, 172, 184, 0.12); --btn-principal: #1a4a5e; --btn-principal-hover: #246478; --btn-ajouter: #1e5a4a; --btn-ajouter-hover: #287a64; --btn-modifier: #3a5070; --btn-modifier-hover: #4a6888; --btn-confirmer: #1e5a4a; --btn-confirmer-hover: #287a64; --btn-annuler: #b8864a; --btn-annuler-hover: #9a7040; --btn-supprimer: #7a3a3a; --btn-supprimer-hover: #6a2a2a; --rai-niveau-2: #818cf8; --rai-niveau-3: #a78bfa; --niveau-attention-nul: #6aacb8; --niveau-attention-minimal: #34c759; --niveau-attention-faible: #7ae8a0; --niveau-attention-modere: #ffc107; --niveau-attention-eleve: #fd7e14; --niveau-attention-tres-eleve: #e84057; --niveau-attention-critique: #a02030; --idme-etendu: #64B5F6; --idme-maitrise: #8BC34A; --idme-developpement: #FFEB3B; --idme-reussite: #FF9800; --idme-insuffisant: #F44336; --gris-fonce: #b0c4cc; --gris-moyen: #8aa4b0; --gris-clair: #80a0b0; --gris-tres-clair: #2a4a54; --gris-tres-pale: #142428; --bordure-claire: rgba(106, 172, 184, 0.25); --bordure-moyenne: rgba(106, 172, 184, 0.35); --alerte-fond-attention: rgba(200, 160, 96, 0.12); --alerte-bordure-attention: #c8a060; --alerte-texte-attention: #d4b878; --pastille-attention-fond: var(--alerte-bordure-attention); --pastille-attention-texte: #1a1a1a; --alerte-fond-information: rgba(106, 172, 184, 0.12); --alerte-bordure-information: #6aacb8; --alerte-texte-information: #7ec8d4; --alerte-fond-succes: rgba(52, 199, 89, 0.12); --alerte-bordure-succes: #34c759; --alerte-texte-succes: #5ae080; --alerte-fond-erreur: rgba(232, 64, 87, 0.12); --alerte-bordure-erreur: #e84057; --alerte-texte-erreur: #f06878; --etat-erreur-fond: rgba(232, 64, 87, 0.1); --etat-erreur-bordure: #e84057; --etat-erreur-texte: #f06878; --etat-valide-fond: rgba(52, 199, 89, 0.1); --etat-valide-bordure: #34c759; --etat-valide-texte: #5ae080; --etat-verrouille-fond: rgba(106, 172, 184, 0.06); --etat-verrouille-bordure: #5a7a88; --etat-verrouille-texte: #8aa4b0; --badge-evalue-fond: rgba(52, 199, 89, 0.12); --badge-evalue-texte: #5ae080; --badge-evalue-bordure: rgba(52, 199, 89, 0.3); --badge-non-evalue-fond: rgba(106, 172, 184, 0.08); --badge-non-evalue-texte: #8aa4b0; --badge-non-evalue-bordure: rgba(106, 172, 184, 0.2); --espacement-petit: 10px; --espacement-moyen: 20px; --espacement-grand: 30px; --jour-cours-reel-bg: rgba(106, 172, 184, 0.25); --reprise-bg: rgba(200, 160, 96, 0.15); --conge-bg: rgba(232, 64, 87, 0.12); --planification-bg: rgba(139, 92, 246, 0.12); --examens-bg: rgba(232, 64, 87, 0.08); --weekend-bg: rgba(106, 172, 184, 0.05); --carte-info-note-fond: #2a2818; --carte-info-note-bordure: #f5c842; --carte-info-note-titre: #d97706; --carte-info-conseil-fond: #0e2a28; --carte-info-conseil-bordure: #4ade80; --carte-info-conseil-titre: #34c759; --carte-info-pedagogique-fond: #2a1418; --carte-info-pedagogique-bordure: #f87171; --carte-info-pedagogique-titre: #f06878; --badge-pattern-critique-fond: rgba(79, 116, 243, 0.15); --badge-pattern-critique-texte: #94b0ff; --badge-pattern-emergent-fond: rgba(41, 148, 238, 0.15); --badge-pattern-emergent-texte: #5ab4ff; --badge-pattern-defi-fond: rgba(17, 174, 197, 0.15); --badge-pattern-defi-texte: #3cc8d8; --badge-pattern-stable-fond: rgba(27, 189, 126, 0.15); --badge-pattern-stable-texte: #4cd8a0; --jetons-reprise-fond: rgba(156, 39, 176, 0.12); --jetons-reprise-bordure: #9c27b0; --jetons-reprise-titre: #ce93d8; --jetons-delai-fond: rgba(255, 111, 0, 0.12); --jetons-delai-bordure: #ff6f00; --jetons-delai-titre: #ffab40; --calendrier-weekend-texte: #9aa59c; --calendrier-examens-bordure: #f06292; --calendrier-planification-bordure: #ba68c8; --calendrier-conge-texte: #f06878; --calendrier-conge-bordure: #ef5350; --calendrier-reprise-texte: #ffab40; --alerte-fond-violet: rgba(156, 39, 176, 0.12); --alerte-bordure-violet: #9c27b0; --gabarit-couleur: #a78bfa; --gabarit-fond: linear-gradient(135deg, rgba(139,92,246,0.08) 0%, #162c36 100%); --gris-bordure-dashed: #5a7a88; --gris-separateur: #5a7a88; --gris-encadre-jetons: #5a7a88; --gris-encadre-jetons-progression: #5a7a88; --surface-page: #0c1a22; --surface-section: #142428; --surface-conteneur: #142428; --surface-carte: #1a3040; --surface-element: #244858; --surface-input: rgba(106, 172, 184, 0.08); --texte-principal: #d0e0e4; --texte-secondaire: #8aa4b0; --texte-muted: #80a0b0; --accent-primaire: #6aacb8; --focus-ring-color: var(--accent-primaire); --focus-ring-width: 3px; --focus-ring-offset: 2px; --focus-ring: 0 0 0 var(--focus-ring-width) var(--focus-ring-color); --zone-blocs: #b79cff; --zone-blocs-fond: rgba(183, 156, 255, 0.06); --zone-blocs-fond-fort: rgba(183, 156, 255, 0.2); --zone-blocs-bord: rgba(183, 156, 255, 0.55); --acc-fond: #a9d46f; --acc-surface: #98c45e; --acc-surface-hover: #8ab851; --acc-bordure: #6f9a3a; --acc-bordure-active: #4f7a1a; --acc-texte: #14240a; --acc-texte-doux: #2a4012; --acc-texte-leger: #3e5a24; --acc-accent: #1e3410; --acc-accent-vif: #14240a; --acc-btn-prim: #14240a; --acc-btn-prim-hover: #1e3410; --acc-btn-prim-txt: #eef6e0; --acc-btn-sec-bord: #2a4012; --acc-btn-sec-txt: #14240a; --acc-conseil-fond: #bfe08a; --acc-conseil-bord: #4f7a1a; --acc-exemple-fond: #b4d97c; --acc-exemple-bord: #3a5a78; --acc-alerte-fond: #e07830; --acc-alerte-bord: #8a2e10; --acc-dot-inactif: #8ab851; --acc-dot-actif: #14240a; --acc-dot-vu: #3e5a24; --icone-aide-config: #a9d46f; --nav-actif: #a9d46f; --section-conception: #dac16c; --section-calendrier: #30b85d; --section-suivi: #56cadc; --section-evaluations: #6ec1e7; --section-labo: #d1aff4; --accent-coeur: #ff6f91; --bg-bandeau-mediane: #133248;
```

#### 2. ` // body.mode-clair`

- **Inline** (index.html:230) — 450 octets

```css
--bleu-carte: #e8f2fd; --table-hover: rgba(3, 46, 92, 0.06); --texte-sur-accent: #ffffff; --texte-sur-bandeau: #10231a; --texte-vert: #17702f; --texte-bleu: #0b5c8f; --texte-rouge: #b3261e; --rai-1-texte: #3d5f12; --rai-2-texte: #4338ca; --rai-3-texte: #5b33b8; --zone-pourquoi-texte: #1d4ed8; --zone-quoi-texte: #9a4a06; --zone-comment-texte: #166534; --zone-verifier-texte: #a21caf; --zone-structure-texte: #7e22ce; --zone-explicite-texte: #0e6377;
```

- **Externe** (styles.css:1127) — 68 octets

```css
--entete-menu-fond: var(--bleu-fonce); --entete-menu-texte: #e6edf5;
```

#### 3. ` // .bandeau-mise-a-jour`

- **Inline** (index.html:363) — 377 octets

```css
background: var(--acc-fond); color: var(--acc-texte); padding: 22px 24px; font-size: var(--taille-controle); position: fixed; top: 20px; right: 20px; z-index: 10000; border-radius: 14px; border: none; box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35); max-width: 340px; opacity: 0; transform: translateX(100%); transition: opacity 0.4s ease, transform 0.4s ease; pointer-events: none;
```

- **Externe** (styles.css:33154) — 50 octets

```css
--hauteur-controle: var(--hauteur-controle-dense);
```

#### 4. ` // body`

- **Inline** (index.html:278) — 290 octets

```css
font-family: 'Luciole', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background: var(--surface-page, #0c1a22); color: var(--texte-principal, #d0e0e4); min-height: 100vh; margin: 0; padding: 0; width: 100%; overflow-x: hidden; overflow-x: clip;
```

- **Externe** (styles.css:1038) — 313 octets

```css
font-family: 'Luciole', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; font-size: var(--taille-base); line-height: 1.6; color: var(--texte-principal, var(--texte-principal)); background: linear-gradient(135deg, var(--fond-page-sature) 0%, var(--fond-page-clair) 100%); min-height: 100vh; padding: 30px;
```

#### 5. ` // .bandeau-demo`

- **Inline** (index.html:493) — 250 octets

```css
background: var(--vert-doux, #2d6a4f); color: var(--texte-sur-bandeau); padding: 3px 16px; text-align: center; font-size: var(--taille-controle); position: fixed; bottom: 0; left: 0; right: 0; z-index: 9998; box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
```

- **Externe** (styles.css:33171) — 24 octets

```css
--hauteur-controle: 0px;
```

#### 6. ` // .bandeau-archive`

- **Inline** (index.html:298) — 248 octets

```css
background: var(--bleu-clair, #065dbb); color: white; padding: 10px; text-align: center; font-weight: bold; font-size: var(--taille-controle); position: fixed; bottom: 0; left: 0; right: 0; z-index: 9999; box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.1);
```

- **Externe** (styles.css:33171) — 24 octets

```css
--hauteur-controle: 0px;
```

#### 7. ` // .bandeau-labo-codex-data-fermer`

- **Inline** (index.html:661) — 245 octets

```css
background: rgba(255, 255, 255, 0.18); color: white; border: 1px solid rgba(255, 255, 255, 0.35); border-radius: var(--radius-petit); padding: 3px 6px; cursor: pointer; display: inline-flex; align-items: center; transition: background 0.2s ease;
```

- **Externe** (styles.css:33044) — 84 octets

```css
padding: 2px 8px; font-size: var(--taille-petit); font-weight: 600; cursor: pointer;
```

#### 8. ` // .bandeau-anonymisation`

- **Inline** (index.html:552) — 236 octets

```css
background: var(--bleu-principal, #1a4a5e); color: white; padding: 3px 16px; text-align: center; font-size: var(--taille-controle); position: fixed; bottom: 0; left: 0; right: 0; z-index: 9998; box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
```

- **Externe** (styles.css:33171) — 24 octets

```css
--hauteur-controle: 0px;
```

#### 9. ` // .sous-navigation`

- **Inline** (index.html:1389) — 35 octets

```css
background: transparent !important;
```

- **Externe** (styles.css:1411) — 216 octets

```css
flex: 0 1 auto; min-width: 0; display: flex; flex-wrap: nowrap; align-items: center; gap: 4px; height: 48px; padding: 0; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; -webkit-overflow-scrolling: touch;
```

#### 10. ` // .controle-form:focus`

- **Inline** (index.html:1470) — 127 octets

```css
outline: none; box-shadow: var(--focus-ring); border-color: var(--accent-primaire); box-shadow: 0 0 0 3px rgba(3, 46, 92, 0.1);
```

- **Externe** (styles.css:4993) — 214 octets

```css
outline: none; border-color: var(--bleu-clair); box-shadow: var(--focus-ring), 0 0 0 3px var(--accent-primaire); box-shadow: var(--focus-ring), 0 0 0 3px color-mix(in srgb, var(--accent-primaire) 20%, transparent);
```

---

## 4. Règles IDENTIQUES — duplication pure, candidates à retrait

Ces sélecteurs ont strictement les mêmes propriétés des deux côtés. Retirer ces règles de l'un des deux fichiers ne change aucun comportement de rendu (modulo l'ordre de chargement vs cascade). Le mécanisme « inline d'abord, externe ensuite » garantit que la version externe est toujours appliquée si elle est identique.

**Total : 7 sélecteurs identiques.**

### 4.1 Échantillon des 30 plus volumineuses

| # | Sélecteur (contexte) | Inline | Externe | Octets bloc |
|---|---|---|---|---:|
| 1 | ` // .sous-section.active` | index.html:1432 | styles.css:2215 | 48 |
| 2 | ` // *` | index.html:257 | styles.css:1023 | 46 |
| 3 | `@keyframes apparition // from` | index.html:1439 | styles.css:2231 | 40 |
| 4 | `@keyframes apparition // to` | index.html:1443 | styles.css:2235 | 37 |
| 5 | ` // .contenu` | index.html:1409 | styles.css:2181 | 33 |
| 6 | ` // .section` | index.html:1416 | styles.css:2197 | 14 |
| 7 | ` // .sous-section` | index.html:1428 | styles.css:2211 | 14 |

---

## 5. Recommandation par catégorie

### 5.1 Pour les règles IDENTIQUES

Trois options.

- **(a) Retirer de l'inline, garder dans styles.css** → réduit la taille du HTML envoyé, l'app reste rendue identique tant que styles.css est chargé. **Risque résiduel** : si styles.css est perdu (cache invalidé en pleine session, file://, etc.), ces règles disparaissent. Acceptable pour les règles non critiques (profondes dans l'arbre UI). À éviter pour les règles de bandeau, navigation principale, accueil — celles qui définissent le premier rendu visible.
- **(b) Retirer de styles.css, garder dans l'inline** → cohérent avec une stratégie « inline = source unique ». Mais alors styles.css perd l'historique de ces règles et il devient plus difficile de les auditer hors index.html. Non recommandé.
- **(c) Garder les deux et documenter** → la convention actuelle. Risque de divergence silencieuse confirmée par le bug du 28 mai. Acceptable si on ajoute une discipline (toute modification d'une règle dupliquée doit toucher les deux fichiers).

**Recommandation par défaut** : (a) pour les règles **profondes** (modales, sous-sections, composants non-above-the-fold), (c) pour les règles **critiques** (variables `:root`, `body`, `.bandeau-*`, navigation principale).

### 5.2 Pour les règles DIVERGENTES

Chacune est un **piège potentiel**. À traiter cas par cas :

- Lire les deux versions. Décider laquelle est correcte.
- Retirer celle qui est obsolète. Acquérir une source de vérité unique.
- Si les deux servent intentionnellement (override délibéré), ajouter un commentaire en BOUT de chaque définition (« cf. autre définition dans index.html:NNNN »).

### 5.3 Convention à inscrire en tête du bloc `<style>` inline

Une fois l'audit traité, ajouter en tête du bloc inline un encart explicite, ex. :

```html
<style>
/* ============================================================
   CSS critique inliné délibérément pour mitiger Safari file://
   (cache CSS externe non invalidé après bump build).

   Convention :
   - Variables :root → inline (chargement immédiat)
   - Mises en page initiales (bandeau, nav, accueil) → inline
   - Règles profondes (modales, panels) → styles.css UNIQUEMENT

   Toute règle dupliquée DOIT exister à l'identique des deux côtés.
   ============================================================ */
```

---

## 6. Annexe — Liste complète des divergences

| # | Sélecteur | Contexte | Inline | Externe |
|---|---|---|---|---|
| 1 | `from` | `@keyframes fadeIn` | index.html:1537 | styles.css:7092 |
| 2 | `to` | `@keyframes fadeIn` | index.html:1541 | styles.css:7096 |
| 3 | `.bandeau-anonymisation` | `_(global)_` | index.html:552 | styles.css:33171 |
| 4 | `.bandeau-archive` | `_(global)_` | index.html:298 | styles.css:33171 |
| 5 | `.bandeau-demo` | `_(global)_` | index.html:493 | styles.css:33171 |
| 6 | `.bandeau-labo-codex-data-fermer` | `_(global)_` | index.html:661 | styles.css:33044 |
| 7 | `.bandeau-mise-a-jour` | `_(global)_` | index.html:363 | styles.css:33154 |
| 8 | `.conteneur` | `_(global)_` | index.html:290 | styles.css:1085 |
| 9 | `.controle-form` | `_(global)_` | index.html:1449 | styles.css:4984 |
| 10 | `.controle-form:focus` | `_(global)_` | index.html:1470 | styles.css:4993 |
| 11 | `.section.active` | `_(global)_` | index.html:1423 | styles.css:2205 |
| 12 | `.sous-navigation` | `_(global)_` | index.html:1389 | styles.css:1411 |
| 13 | `:root` | `_(global)_` | index.html:26 | styles.css:5 |
| 14 | `body` | `_(global)_` | index.html:278 | styles.css:1038 |
| 15 | `body.mode-clair` | `_(global)_` | index.html:230 | styles.css:1127 |
| 16 | `html` | `_(global)_` | index.html:267 | styles.css:1033 |

---

_Rapport généré automatiquement par `Rapports/_outils/audit-duplication-css.py`._

---

## 7. Dispositions (1.302, lot B, 25 déc. 2026)

Écrites à la main après le traitement ; l'outil ne les régénère pas. Mesure d'avant : 48 sélecteurs communs
(12 identiques, 36 divergents). Mesure d'après, tableaux ci-dessus : 23 lignes, soit 19 sélecteurs et deux animations.

Méthode : pour chaque sélecteur, la copie du `<style>` a été neutralisée dans le navigateur (démo, 40 écrans, clair et
sombre, 1 180 et 820 px) et les styles calculés des éléments visés ont été comparés. Après le traitement, la même
comparaison entre l'avant et l'après, sur 8 912 éléments : aucun écart.

| # | Sélecteur | État d'avant | Sort | Disposition |
|---|---|---|---|---|
| 1 | `.badge-jeton` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 5 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 2 | `.badge-jeton-delai` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 1 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 3 | `.badge-jeton-reprise` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 1 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 4 | `.badge-statut` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 8 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 5 | `.badge-statut.non-evalue` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 2 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 6 | `.btn-groupe` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 3 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 7 | `.carte-metrique-verte` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 0 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 8 | `.carte-metrique-violette` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 0 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 9 | `.empty-state-center-30` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 3 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 10 | `.groupe-form` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 1 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 11 | `.groupe-form label` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 4 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 12 | `.mt-3` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 1 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 13 | `.section-accordeon` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 0 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 14 | `.sous-titre-section` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 4 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 15 | `.tableau` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 2 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 16 | `.tableau td` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 3 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 17 | `.tableau th` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 6 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 18 | `.tableau-blanc` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 3 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 19 | `.text-muted` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 2 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 20 | `.carte` | divergent | La version du `<style>` (celle qui s'affichait) est dans `styles.css`, en fin de feuille ; 8 déclaration(s) jamais appliquée(s) retirée(s) de l'ancienne règle. | *réglé* |
| 21 | `.carte h3` | identique | Copie du `<style>` retirée ; `styles.css` la porte seule. | *réglé* |
| 22 | `.tableau thead tr:first-child th:first-child` | identique | Copie du `<style>` retirée ; `styles.css` la porte seule. | *réglé* |
| 23 | `.tableau thead tr:first-child th:last-child` | identique | Copie du `<style>` retirée ; `styles.css` la porte seule. | *réglé* |
| 24 | `.mb-30` | identique | Copie du `<style>` retirée ; `styles.css` la porte seule. | *réglé* |
| 25 | `.texte-centre` | identique | Copie du `<style>` retirée ; `styles.css` la porte seule. | *réglé* |
| 26 | `:root` | divergent | Gardé aux deux endroits (premier affichage). Le `<style>` définit 20 variables que `styles.css` n'a pas ; l'écart est mesuré, pas corrigé. | *gardé, liste fermée de la sentinelle* |
| 27 | `*` | identique | Gardé (reset, premier affichage). | *gardé, liste fermée de la sentinelle* |
| 28 | `html` | divergent | Gardé ; le `<style>` fait foi. | *gardé, liste fermée de la sentinelle* |
| 29 | `body` | divergent | Gardé ; le `<style>` fait foi (fond, marges, police). | *gardé, liste fermée de la sentinelle* |
| 30 | `body.mode-clair` | divergent | Gardé ; les deux blocs posent des variables différentes, sans recouvrement. | *gardé, liste fermée de la sentinelle* |
| 31 | `.conteneur` | divergent | Gardé (premier affichage) ; aucun écart à l'écran. | *gardé, liste fermée de la sentinelle* |
| 32 | `.contenu` | identique | Gardé (premier affichage). | *gardé, liste fermée de la sentinelle* |
| 33 | `.section` | identique | Gardé : sans elle, toutes les sections s'affichent. | *gardé, liste fermée de la sentinelle* |
| 34 | `.section.active` | divergent | Gardé ; aucun écart à l'écran. | *gardé, liste fermée de la sentinelle* |
| 35 | `.sous-section` | identique | Gardé. | *gardé, liste fermée de la sentinelle* |
| 36 | `.sous-section.active` | identique | Gardé. | *gardé, liste fermée de la sentinelle* |
| 37 | `.sous-navigation` | divergent | Gardé (bande du haut) ; aucun écart à l'écran. | *gardé, liste fermée de la sentinelle* |
| 38 | `.bandeau-anonymisation` | divergent | Faux doublon : défini dans le `<style>`, nommé dans `styles.css` par le seul groupe des hauteurs (1.298). | *gardé, liste fermée de la sentinelle* |
| 39 | `.bandeau-archive` | divergent | Idem. | *gardé, liste fermée de la sentinelle* |
| 40 | `.bandeau-demo` | divergent | Idem. | *gardé, liste fermée de la sentinelle* |
| 41 | `.bandeau-mise-a-jour` | divergent | Idem. | *gardé, liste fermée de la sentinelle* |
| 42 | `.bandeau-labo-codex-data-fermer` | divergent | Idem. | *gardé, liste fermée de la sentinelle* |
| 43 | `.controle-form` | divergent | **#766, hors version** (Grégoire, 24 déc. 2026). Non touché. | *gardé, liste fermée de la sentinelle* |
| 44 | `.controle-form:focus` | divergent | #766, même décision. Non touché. | *gardé, liste fermée de la sentinelle* |
| 45 | `@keyframes apparition` | identique | Gardé avec `.section.active`. | *gardé, liste fermée de la sentinelle* |
| 46 | `@keyframes fadeIn` | divergent | Deux définitions différentes ; celle du `<style>` gagne. Non tranché. | *gardé, liste fermée de la sentinelle* |

Douze des sélecteurs réglés n'ont aucun élément dans la démo (`.badge-jeton-delai`, `.badge-jeton-reprise`,
`.badge-statut`, `.badge-statut.non-evalue`, `.carte-metrique-verte`, `.carte-metrique-violette`,
`.empty-state-center-30`, `.mt-3`, `.section-accordeon`, `.tableau-blanc`, `.mb-30`, `.texte-centre`) ou un seul :
leur rang dans la cascade est gardé par construction, leur rendu n'a pas été vu.
