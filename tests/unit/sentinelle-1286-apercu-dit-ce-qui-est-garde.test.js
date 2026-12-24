import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const lire = (nom) => readFileSync(path.join(racineProjet, 'js', nom), 'utf-8');

// #1286 (23 déc. 2026) — l'Aperçu d'Évaluation › Préparer annonçait, pour une photo, des
// dimensions et un poids que l'import ne gardait pas.
//
// Vécu par Grégoire le 18 nov. 2026 : 2550 x 3300 et 2,4 Mo annoncés, 1082 x 1400 et 226 Ko
// en stock. L'Aperçu s'arrêtait à « Rés. max. » ; l'import plafonne ensuite une photo gardée
// SEULE à 1 400 px (pas une photo réunie à d'autres en PDF), et le poids valait 0,3 octet
// par pixel, le double du réel.
//
// Ce banc joue les deux fonctions pures (`dimensionsPhotoSeule`, `tailleGardee`) telles
// qu'elles sont écrites, et verrouille la source unique : l'import et l'Aperçu lisent le même
// plafond. L'égalité avec le fichier réellement stocké est jugée au navigateur
// (tests/integration/1286-apercu-dit-ce-qui-est-garde.spec.js).
//
// Break-tests faits le 23 déc. 2026 : `gardee = visee` dans `tailleGardee` (cas « seule ») ;
// le calcul recopié dans `compresserImageSiNecessaire` (cas « source unique »).

const importJs = lire('travaux-import.js');
const uiJs = lire('travaux-ui.js');
const sansCommentaires = (txt) => txt.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

const srcPhotoSeule = tranche(importJs, '    function dimensionsPhotoSeule(w, h) {', '\n    }\n');
const srcResMax = tranche(uiJs, '    function dimensionsResMax(w, h, dpi) {', '\n    }\n');
const srcGardee = tranche(uiJs, '    function tailleGardee(image, sort, parPixel) {', '\n    }\n');

const srcTaux = tranche(uiJs, '    const OCTETS_PAR_PIXEL = {', '\n    };\n') + '\n    };\n';
const srcIci = tranche(uiJs, '    function octetsParPixelIci() {', '\n    }\n') + '\n    }\n';
const TAUX = new Function(srcTaux + 'return OCTETS_PAR_PIXEL;')();
/** `octetsParPixelIci` dans un navigateur dont l'encodeur rend la petite image fixe en `octets` (null : aucun canevas). */
const tauxPour = (octets) => {
    let encodages = 0;
    const ctx = { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: () => {} };
    const document = { createElement: () => ({ getContext: () => (octets === null ? null : ctx),
        toDataURL: () => { encodages++; return 'x'.repeat(Math.round(octets / 0.75)); } }) };
    const lire = new Function('document', srcTaux + 'let _parPixelIci = null;\n' + srcIci + 'return octetsParPixelIci;')(document);
    const r = lire(); lire();
    return { taux: r, encodages };
};

const { dimensionsPhotoSeule, tailleGardee: _tailleGardee } = new Function(
    'const MAX_IMAGE_DIMENSION = 1400;\n' + srcPhotoSeule + '\n    }\n'
    + 'const travauxImport = { dimensionsPhotoSeule: dimensionsPhotoSeule, PLAFOND_PHOTO_SEULE: MAX_IMAGE_DIMENSION };\n'
    + srcResMax + '\n    }\n' + srcGardee + '\n    }\n'
    + 'return { dimensionsPhotoSeule, tailleGardee };'
)();

const tailleGardee = (image, sort, taux) => _tailleGardee(image, sort, taux || TAUX.libjpeg);
const sort = (s) => Object.assign({ dpi: 250, format11x17: false, reuni: false, balance: true }, s);

describe('#1286 — l\'Aperçu dit ce que l\'import garde', () => {

    it('le plafond de la photo seule vaut toujours 1 400 px (décision du 22 déc. 2026)', () => {
        expect(importJs).toMatch(/const MAX_IMAGE_DIMENSION = 1400;/);
    });

    it('dimensionsPhotoSeule : grand côté à 1 400, proportions gardées, petite photo intacte', () => {
        expect(dimensionsPhotoSeule(2550, 3300)).toEqual({ w: 1082, h: 1400 });
        expect(dimensionsPhotoSeule(3024, 4032)).toEqual({ w: 1050, h: 1400 });
        expect(dimensionsPhotoSeule(4032, 3024)).toEqual({ w: 1400, h: 1050 });
        expect(dimensionsPhotoSeule(1400, 1400)).toEqual({ w: 1400, h: 1400 });
        expect(dimensionsPhotoSeule(900, 1200)).toEqual({ w: 900, h: 1200 });
    });

    it('photo seule : les dimensions du plafond, pas celles de « Rés. max. », et un poids réaliste', () => {
        // Les deux photos de la fiche : 226 Ko et 214 Ko mesurés en stock le 18 nov. 2026.
        const a = tailleGardee({ w: 2550, h: 3300, octets: 1021070 }, sort({}));
        expect([a.w, a.h]).toEqual([1082, 1400]);
        expect(a.plafonnee).toBe(true);
        expect(a.estime).toBe(true);
        expect(a.octets).toBeGreaterThan(226000 * 0.8);
        expect(a.octets).toBeLessThan(226000 * 1.2);
        const b = tailleGardee({ w: 3024, h: 4032, octets: 1530506 }, sort({}));
        expect([b.w, b.h]).toEqual([1050, 1400]);
        expect(b.octets).toBeGreaterThan(214000 * 0.8);
        expect(b.octets).toBeLessThan(214000 * 1.2);
    });

    it('Safari : un encodeur plus lourd, ses propres taux (404 Ko gardés, 227 annoncés au verdict du 24 déc.)', () => {
        const alma = { w: 2550, h: 3300, octets: 1021070 }, tapir = { w: 3024, h: 4032, octets: 1530506 };
        // Octets relus en stock après le vrai import, WebKit du Mac, 250 ppp.
        const proche = (annonce, garde) => { expect(garde / annonce).toBeGreaterThan(0.85); expect(garde / annonce).toBeLessThan(1.15); };
        proche(tailleGardee(alma, sort({}), TAUX.apple).octets, 413713);
        proche(tailleGardee(tapir, sort({}), TAUX.apple).octets, 380094);
        proche(tailleGardee(alma, sort({ reuni: true }), TAUX.apple).octets + tailleGardee(tapir, sort({ reuni: true }), TAUX.apple).octets, 4014745);
    });

    it('l\'encodeur se reconnaît à ce qu\'il écrit, une seule fois ; sans canevas, libjpeg', () => {
        expect(tauxPour(3319)).toEqual({ taux: TAUX.libjpeg, encodages: 1 });
        expect(tauxPour(6967)).toEqual({ taux: TAUX.apple, encodages: 1 });
        expect(tauxPour(null).taux).toEqual(TAUX.libjpeg);
    });

    it('photo seule sans « Rés. max. » : toujours plafonnée', () => {
        const a = tailleGardee({ w: 3024, h: 4032, octets: 1530506 }, sort({ dpi: 0, balance: false }));
        expect([a.w, a.h, a.plafonnee]).toEqual([1050, 1400, true]);
    });

    it('photo réunie : les dimensions de « Rés. max. », au-dessus du plafond', () => {
        const a = tailleGardee({ w: 3024, h: 4032, octets: 1530506 }, sort({ reuni: true }));
        expect([a.w, a.h]).toEqual([2750, 3667]);
        expect(a.plafonnee).toBe(false);
        const b = tailleGardee({ w: 2000, h: 2400, octets: 800000 }, sort({ reuni: true, dpi: 200 }));
        expect([b.w, b.h]).toEqual([1700, 2040]);
    });

    it('une image que rien ne réencode garde son poids, sans estimation', () => {
        const seule = tailleGardee({ w: 900, h: 1200, octets: 123456 }, sort({ balance: false }));
        expect(seule).toEqual({ w: 900, h: 1200, octets: 123456, estime: false, plafonnee: false });
        const reunie = tailleGardee({ w: 3024, h: 4032, octets: 1530506 }, sort({ reuni: true, dpi: 0, balance: false }));
        expect(reunie).toEqual({ w: 3024, h: 4032, octets: 1530506, estime: false, plafonnee: false });
        // La balance des blancs réencode : le poids redevient une estimation.
        expect(tailleGardee({ w: 900, h: 1200, octets: 123456 }, sort({})).estime).toBe(true);
    });

    it('le format 11 x 17 échappe à « Rés. max. », pas au plafond de la photo seule', () => {
        const seule = tailleGardee({ w: 3400, h: 5200, octets: 3000000 }, sort({ format11x17: true }));
        expect([seule.w, seule.h]).toEqual([915, 1400]);
        const reunie = tailleGardee({ w: 3400, h: 5200, octets: 3000000 }, sort({ format11x17: true, reuni: true, balance: false }));
        expect([reunie.w, reunie.h, reunie.estime]).toEqual([3400, 5200, false]);
    });

    it('source unique : l\'import et l\'Aperçu lisent le même plafond', () => {
        const compresser = sansCommentaires(tranche(importJs, '    async function compresserImageSiNecessaire(blob, typeMIME) {', '    /* ==============================='));
        expect(compresser).toContain('dimensionsPhotoSeule(img.width, img.height)');
        // Le calcul n'est écrit qu'une fois : le plafond n'est lu que par sa fonction (et son export).
        expect(compresser).not.toContain('MAX_IMAGE_DIMENSION');
        expect(sansCommentaires(srcGardee)).toContain('travauxImport.dimensionsPhotoSeule(');
        expect(sansCommentaires(uiJs)).not.toMatch(/\b1400\b/);
    });

    it('l\'ancienne estimation (0,3 octet par pixel sur « Rés. max. ») est retirée', () => {
        const ui = sansCommentaires(uiJs);
        expect(ui).not.toContain('estimerTailleFichier');
        expect(ui).not.toContain('calculerDimensionsCibles');
        // Les trois sites de la colonne « Aperçu » passent par la même annonce.
        expect(ui.match(/annonceDeLApercu\(f\)/g).length).toBe(3);
    });
});
