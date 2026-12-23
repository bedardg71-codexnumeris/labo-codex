import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';

// Sentinelle #1377 — les mots au Stylo (23 décembre 2026, visé 1.287).
// Décidé par Grégoire après essai au Pencil : les traits écrits de suite et proches forment un mot, que l'outil Sélection
// prend d'un toucher. Valeurs FIXES, sans réglage à l'écran : écart 50 % de la hauteur de référence, pause 1,5 s.
// Le comportement est jugé dans le navigateur par tests/integration/annotation-mots-au-stylo-1377.spec.js ; cette
// sentinelle tient la règle (fonction pure) et les branchements, sous Vitest (le seul banc du hook pre-push).
// Stock assumé : les traits posés avant ne portent pas `mot` et restent séparés. Aucune donnée n'est réécrite.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

/** La règle, isolée du module. */
function charger() {
    const source = lire('js/travaux-outils.js');
    const corps = (nom) => tranche(source, '    function ' + nom + '(', '\n    }\n') + '\n    }\n';
    const reglages = tranche(source, '    const MOT_AU_STYLO = {', '};') + '};';
    // eslint-disable-next-line no-new-func
    return new Function(reglages + corps('boiteDesPoints') + corps('unirBoites') + corps('traitRejointLeMot')
        + 'return { boiteDesPoints, unirBoites, traitRejointLeMot, MOT_AU_STYLO };')();
}

// Une page affichée de 1 000 × 1 000 px : une fraction de 0,001 vaut un pixel.
const W = 1000, H = 1000;
const boite = (x, y, l, h) => ({ x1: x / W, y1: y / H, x2: (x + l) / W, y2: (y + h) / H });
const mot = (b, finMs = 10000) => ({ boite: b, finMs });

describe('#1377 mots au Stylo · la règle', () => {
    it('les valeurs retenues par Grégoire sont fixes : 50 %, 80 % en vertical, 1,5 s, plancher de 36 px', () => {
        expect(charger().MOT_AU_STYLO).toEqual({ espace: 0.5, vertical: 0.8, pauseMs: 1500, hauteurMin: 36 });
    });
    it('la pause : 1,5 s au plus entre la fin d’un trait et le début du suivant', () => {
        const { traitRejointLeMot } = charger();
        const m = mot(boite(100, 100, 20, 40)), b = boite(125, 100, 20, 40);
        expect(traitRejointLeMot(m, b, 11500, W, H)).toBe(true);
        expect(traitRejointLeMot(m, b, 11501, W, H)).toBe(false);
    });
    it('l’écart horizontal : 50 % de la hauteur de référence (la plus grande entre le mot, le trait et 36 px)', () => {
        const { traitRejointLeMot } = charger();
        // Mot de 60 px de haut : 30 px permis.
        expect(traitRejointLeMot(mot(boite(100, 100, 20, 60)), boite(150, 100, 20, 20), 10100, W, H)).toBe(true);
        expect(traitRejointLeMot(mot(boite(100, 100, 20, 60)), boite(151, 100, 20, 20), 10100, W, H)).toBe(false);
        // C'est le trait qui est haut (un « l » après « a ») : même limite.
        expect(traitRejointLeMot(mot(boite(100, 140, 20, 20)), boite(150, 100, 5, 60), 10100, W, H)).toBe(true);
        // Petites lettres (« ou », 10 px) : le plancher de 36 px donne 18 px.
        expect(traitRejointLeMot(mot(boite(100, 100, 10, 10)), boite(127, 100, 10, 10), 10100, W, H)).toBe(true);
        expect(traitRejointLeMot(mot(boite(100, 100, 10, 10)), boite(129, 100, 10, 10), 10100, W, H)).toBe(false);
        // À gauche du mot aussi (un trait ajouté devant), et un trait qui chevauche le mot (la barre du « t »).
        expect(traitRejointLeMot(mot(boite(100, 100, 10, 10)), boite(73, 100, 10, 10), 10100, W, H)).toBe(true);
        expect(traitRejointLeMot(mot(boite(100, 100, 40, 40)), boite(95, 110, 50, 1), 10100, W, H)).toBe(true);
    });
    it('l’écart vertical : 80 % de la limite horizontale (le point du « i », l’accent)', () => {
        const { traitRejointLeMot } = charger();
        const m = mot(boite(100, 100, 40, 40));   // 40 px de haut : 20 px en x, 16 px en y
        expect(traitRejointLeMot(m, boite(110, 82, 2, 2), 10100, W, H)).toBe(true);    // 16 px au-dessus
        expect(traitRejointLeMot(m, boite(110, 81, 2, 2), 10100, W, H)).toBe(false);   // 17 px au-dessus
    });
    it('la mesure est en pixels d’écran : la même page affichée deux fois plus grande double les écarts', () => {
        const { traitRejointLeMot } = charger();
        const m = mot(boite(100, 100, 10, 10)), b = boite(125, 100, 10, 10);   // 15 px à 1 000, 30 px à 2 000
        expect(traitRejointLeMot(m, b, 10100, W, H)).toBe(true);
        expect(traitRejointLeMot(m, b, 10100, 2 * W, 2 * H)).toBe(false);
    });
    it('sans mot, sans boîte ou sans page mesurée : le trait ouvre un mot', () => {
        const { traitRejointLeMot, boiteDesPoints, unirBoites } = charger();
        expect(traitRejointLeMot(null, boite(0, 0, 1, 1), 0, W, H)).toBe(false);
        expect(traitRejointLeMot(mot(boite(0, 0, 1, 1)), null, 10000, W, H)).toBe(false);
        expect(traitRejointLeMot(mot(boite(0, 0, 1, 1)), boite(0, 0, 1, 1), 10000, 0, H)).toBe(false);
        expect(boiteDesPoints([])).toBeNull();
        expect(boiteDesPoints([{ x: 0.3, y: 0.2 }, { x: 0.1, y: 0.5 }])).toEqual({ x1: 0.1, y1: 0.2, x2: 0.3, y2: 0.5 });
        expect(unirBoites({ x1: 0.1, y1: 0.2, x2: 0.3, y2: 0.5 }, { x1: 0.2, y1: 0.1, x2: 0.6, y2: 0.4 })).toEqual({ x1: 0.1, y1: 0.1, x2: 0.6, y2: 0.5 });
    });
});

describe('#1377 mots au Stylo · les branchements', () => {
    const annotation = lire('js/travaux-annotation.js');
    it('l’identifiant du mot est écrit une fois, au lever du stylet, avant que le trait soit rangé', () => {
        const fin = tranche(annotation, '        // Trait termine', 'effacerTraitVif();');
        expect(fin).toMatch(/rattacherAuMot\(traitEnCours\);\s+donneesPage\.strokes\.push\(traitEnCours\);/);
        expect(annotation.match(/rattacherAuMot\(/g).length, 'un seul appelant : rien n’est recalculé au rendu').toBe(2);
    });
    it('toucher un trait prend son mot, Maj + toucher aussi, et l’annulation du déplacement garde tous les traits', () => {
        expect(annotation).toContain('selectionsMultiples = selectionDuMot(hit);');
        expect(annotation).toContain('basculerDansLaSelection(selectionDuMot(hit));');
        expect(annotation).toContain('donneesMultiplesAvantModif = selectionsMultiples.map(s => clonerDonneesAnnotation(s));\n                    donneesAvantModif');
    });
    it('changer d’outil ferme le mot ; dupliquer et coller donnent un nouveau mot aux copies ; Annuler suit le mot', () => {
        expect(annotation).toMatch(/function onOutilChange\(e\) \{\s+motEnCours = null;/);
        expect(annotation.match(/renommerMotDeLaCopie\(clone, motsDesCopies\)/g).length).toBe(2);
        expect(annotation.match(/suivreMotApresAnnulation\(donneesPage, action\.donnees, (true|false)\)/g).length).toBe(2);
    });
    it('aucun réglage à l’écran : les valeurs ne sont lues que dans la règle', () => {
        const outils = lire('js/travaux-outils.js');
        expect(outils.match(/MOT_AU_STYLO\.(espace|vertical|pauseMs|hauteurMin)/g).length).toBe(4);
        expect(annotation).not.toContain('MOT_AU_STYLO');
    });
});
