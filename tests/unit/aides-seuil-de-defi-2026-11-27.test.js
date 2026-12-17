/**
 * Fiche 7 du lot « Suivi » (textes de Grégoire, 27 nov. 2026, 15 h 07) — CINQ AIDES QUI DISAIENT ENCORE « 70 % PAR DÉFAUT ».
 * Depuis la fiche 2, le seuil de défi part du seuil de maîtrise de l'échelle. Les quatre parenthèses d'index.html disent
 * « (au départ, le seuil de maîtrise de ton échelle) », leur suite gardée après une virgule ; l'aide « i » des paramètres
 * d'analyse dit « Défi : sous le seuil de défi, qui part du seuil de maîtrise de ton échelle. »
 *
 *   cd tests && npx vitest run unit/aides-seuil-de-defi-2026-11-27.test.js
 *
 * Break-test (27 nov. 2026) : sur le texte d'avant, l'essai est rouge.
 *
 * ↻ Lot « points i » (2 déc. 2026) : la cinquième aide, la fiche « i » `depistage-interpretation`, est partie du catalogue
 * (orpheline : plus rien ne l'ouvrait) ; son essai est parti avec elle. Restent les quatre parenthèses d'index.html.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RACINE } from './_helpers/bac-suivi.js';

const html = readFileSync(path.join(RACINE, 'index.html'), 'utf8').replace(/&nbsp;/g, '\u00a0');
const DEPART = '« Seuil de défi spécifique » (au départ, le seuil de maîtrise de ton échelle';

describe('fiche 7 · les aides du seuil de défi', () => {
    // ↻ 1.278 (lot C des traces, C-A3 et C-A4 validés par Grégoire le 16 déc. 2026) : le profil et la RàI ne nomment plus
    // le « Seuil de défi spécifique » (un critère est un défi quand son dernier niveau est sous le seuil minimal de
    // réussite). Restent deux parenthèses : l'IPB et la grille de dépistage, où le réglage est encore lu.
    // ↻ 1.278, même jour (« voie 2 », 13 h 09) : le réglage est retiré ; plus aucune parenthèse, l'IPB et la grille de
    // dépistage nomment le seuil de maîtrise de l'échelle.
    it('index.html : plus aucune parenthèse du seuil de défi ; l\'IPB et la grille nomment le seuil de maîtrise', () => {
        const nb = (s) => html.replace(/\u00a0/g, ' ').split(s).length - 1;
        expect(nb(DEPART)).toBe(0);
        expect(nb('Seuil de défi spécifique')).toBe(0);
        // ↻ 1.279 (IPB par critère, règle C choisie par Grégoire le 16 déc. 2026 ; texte PROPOSÉ, à valider) : l'IPB suit un
        // critère à la fois et compare son NIVEAU au seuil de maîtrise ; le réglage « Progression des artefacts » est retiré.
        expect(nb('où un même critère reste sous le seuil de maîtrise de ton échelle')).toBe(1);   // l'IPB
        expect(nb('il compare le niveau de chacun au seuil de maîtrise de ton échelle')).toBe(1);   // la grille de dépistage
        expect(nb(DEPART + ', réglable dans Labo → Observation)')).toBe(0);   // le profil : parti avec C-A3
        expect(nb('un critère est un défi quand son dernier niveau est sous le seuil minimal de réussite de l\'échelle')).toBe(1);   // la RàI (C-A4)
        expect(nb('classe chaque critère du cours par son dernier niveau')).toBe(1);   // le profil (C-A3)
        expect(html.replace(/\u00a0/g, ' ')).not.toMatch(/Seuil de défi spécifique » \(70 % par défaut/);
    });
});
