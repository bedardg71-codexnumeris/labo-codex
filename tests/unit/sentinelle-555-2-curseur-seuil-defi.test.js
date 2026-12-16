import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const lire = (f) => readFileSync(path.join(racineProjet, f), 'utf8');

// Sentinelle #555·2 (30 août 2026) — LE CURSEUR « SEUIL DE DÉFI » DIT CE QU'IL
// NE RÈGLE PAS.
//
// Décision de Grégoire (29 août 2026, 8 h 18, option A de l'artefact
// « Arbitrages du 29 août ») : l'intention « demander à l'utilisateur dans
// Outils d'observation » est close — le repère « Maîtrisé à partir de » de
// l'échelle EST le réglage utilisateur, aucun second réglage n'est ajouté.
// Ce qui reste : lever la collision de noms. Le curseur « Seuil de défi
// spécifique » règle `defiSpecifique`, le seuil du DÉPISTAGE ; il ne règle PAS
// le seuil de maîtrise de la « Consolidation des apprentissages », qui vient
// des repères posés sur l'échelle. Deux réglages différents sous des noms
// voisins : sans cette phrase, l'intention de 2025 renaîtra (« ce bloc a
// disparu, on devrait y revenir ») chaque fois que quelqu'un cherchera le
// seuil de maîtrise à cet écran.
//
// ⚠⚠ RÉDUIT LE 10 SEPTEMBRE 2026 — LE MODULE « CONSOLIDATION » A ÉTÉ RETIRÉ.
// La collision de noms que ce banc prévenait n'a plus de second terme : il n'y
// a plus d'écran « Consolidation des apprentissages » où chercher un seuil de
// maîtrise. Les trois cas qui exigeaient de le NOMMER (B, C, l'ancien D) sont
// partis avec lui.
//
// ⚠ CE QUE CE BANC TIENT ENCORE : que l'aide à l'écran et l'infobulle du survol
// disent ce que le curseur règle — le DÉPISTAGE, et lui seul — et qu'aucun
// second réglage de maîtrise ne renaisse dans cet écran (cas E, la décision A
// du 29 août).

// ↻ 1.278 (lot C des traces ; décision de Grégoire du 16 déc. 2026, « voie 2 ») — LE CHAMP « SEUIL DE DÉFI SPÉCIFIQUE »
// EST RETIRÉ. Le seuil de défi (lu par l'IPB seul) est le seuil de maîtrise de l'échelle. Les cas A et D, qui tenaient
// le texte du champ et de son infobulle, sont partis avec eux (leur retrait est tenu par
// seuil-defi-suit-la-maitrise-2026-11-27.test.js, C). Reste E : la décision A du 29 août, aucun réglage de maîtrise
// dans cet écran, vaut toujours, et plus encore maintenant que le seuil de maîtrise de l'échelle est la seule source.

describe('#555·2 · aucun réglage de maîtrise dans « Paramètres d\'analyse »', () => {
    it('E. ni second réglage de maîtrise, ni champ de seuil de défi (option B écartée ; ↻ 1.278 : champ retiré)', () => {
        const html = lire('index.html');
        expect(html).not.toMatch(/id="v2-seuil-maitrise/);
        expect(html).not.toMatch(/id="v2-seuil-defi/);
    });
});
