import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerCodex } from './_helpers/charger-codex.js';

/**
 * #1183 (20 déc. 2026) — à la fusion, la palette des tampons est un tout.
 *
 * Avant : ses réglages d'affichage restaient à l'appareil ; ses textes (`retroactionsObservations`) et ses retouches
 * (`personnalisationObservations`) étaient deux rangées, chacune prise ou gardée en entier. Mesuré le 20 déc. sur
 * main (1.280.1) : un tampon à soi de l'autre codex venait (liste à `id`), mais son texte et son dessin se perdaient
 * si l'on gardait les siens, et les siens se perdaient si l'on prenait ceux de l'autre.
 *
 * Ce banc juge les fonctions pures de `js/codex.js`. Le geste (la fenêtre, l'écriture en base) est jugé par
 * `tests/integration/codex-1183-palette-des-tampons.spec.js`. Noms fictifs.
 */

const Codex = chargerCodex().Codex;
const PALETTE = { cle: 'paletteDeTampons' };

// Deux appareils, deux palettes : chacun son tampon à soi (définition, texte, dessin), un texte de tampon fourni
// retouché des deux côtés, un ordre, des couleurs, et des tampons retirés de la palette là-bas seulement.
const ICI = {
    tamponsPersonnalises: [{ id: 'custom-1', nom: 'Nuance', categorie: 'cat-a', nomCategorie: 'Mes repères' }],
    retroactionsObservations: { 'custom-1': 'Texte de Nuance.', 'sig-a-reviser': 'Retouché ici.' },
    personnalisationObservations: { 'custom-1': { imageBase64: 'data:image/svg+xml;base64,AAA' } },
    ordreCategories: ['cat-a', 'observations'],
    couleursCategories: { 'cat-a': '#111111' },
    raccourcisAnnotation: { a: 'obs-1' }
};
const AUTRE = {
    tamponsPersonnalises: [{ id: 'custom-2', nom: 'Reprise', categorie: 'cat-b', nomCategorie: 'Autre famille' }],
    retroactionsObservations: { 'custom-2': 'Texte de Reprise.', 'sig-a-reviser': 'Retouché là-bas.' },
    personnalisationObservations: { 'custom-2': { imageBase64: 'data:image/svg+xml;base64,BBB' } },
    ordreCategories: ['observations', 'cat-b'],
    couleursCategories: { 'cat-b': '#222222' },
    categoriesMasquees: ['signalement'],
    elementsMasques: ['obs-2'],
    raccourcisAnnotation: { a: 'obs-1' }
};

/** L'espace après la fusion : chaque clé que la fusion écrit, calculée sur la valeur d'ici. */
function fusionner(local, externe, choix = {}) {
    const analyse = Codex._analyserFusion(local, externe);
    const apres = { ...local };
    Codex._clesAEcrire(analyse, choix).forEach((cle) => {
        const v = Codex._valeurApresFusion(cle, local[cle] === undefined ? null : local[cle], externe, analyse, choix, {});
        if (v !== undefined) apres[cle] = v;
    });
    return { analyse, apres, ecrites: Codex._clesAEcrire(analyse, choix) };
}

describe('#1183 · une seule rangée pour la palette', () => {
    it('deux palettes différentes : un seul conflit, celui de la palette ; ni les textes ni les retouches à part', () => {
        const analyse = Codex._analyserFusion(ICI, AUTRE);
        expect(analyse.conflits).toEqual([PALETTE]);
        expect(analyse.appareil, 'les réglages de la palette ne sont plus « de l\'appareil »').toEqual([]);
        expect(analyse.ajouts.tamponsPersonnalises.map((t) => t.id), 'la définition vient, tampon par tampon').toEqual(['custom-2']);
    });

    it('la rangée dit son titre, ce qu\'elle emporte, et ce par quoi les deux palettes diffèrent ; aucun mot technique', () => {
        const r = Codex._decrireLeConflit(PALETTE, ICI, AUTRE);
        expect(r.cle).toBe('paletteDeTampons');
        expect(r.titre).toBe('Ta palette de tampons');
        expect(r.qui).toBe('Les catégories et les tampons montrés, leur ordre, leurs couleurs, leurs raccourcis, leurs textes et leurs dessins : le tout ensemble.');
        expect(r.ici).toEqual({ texte: 'La palette de cet appareil',
            detail: 'Diffère par : les tampons montrés, l\'ordre des catégories, les couleurs, les textes' });
        // Les dessins ne diffèrent pas : chaque tampon à soi garde le sien, quel que soit le choix.
        expect(r.autre.texte).toBe('La palette de l\'autre codex');
        expect(r.autre.detail).toBe(r.ici.detail);
        expect(r.recente).toBe(null);
        expect(JSON.stringify(r)).not.toMatch(/Observations|Categories|elementsMasques|custom-/);
    });
});

describe('#1183 · garder la mienne', () => {
    const { apres, ecrites } = fusionner(ICI, AUTRE, { paletteDeTampons: 'local' });

    it('les réglages d\'affichage et mes textes ne bougent pas', () => {
        ['ordreCategories', 'couleursCategories', 'raccourcisAnnotation'].forEach((c) => expect(apres[c], c).toEqual(ICI[c]));
        expect(apres.categoriesMasquees).toBeUndefined();
        expect(apres.elementsMasques).toBeUndefined();
        expect(apres.retroactionsObservations['sig-a-reviser']).toBe('Retouché ici.');
        expect(ecrites.sort()).toEqual(['personnalisationObservations', 'retroactionsObservations', 'tamponsPersonnalises']);
    });

    it('le tampon à soi venu de l\'autre codex arrive avec son texte et son dessin', () => {
        expect(apres.tamponsPersonnalises.map((t) => t.id)).toEqual(['custom-1', 'custom-2']);
        expect(apres.retroactionsObservations).toEqual({ 'custom-1': 'Texte de Nuance.', 'sig-a-reviser': 'Retouché ici.', 'custom-2': 'Texte de Reprise.' });
        expect(apres.personnalisationObservations).toEqual({ 'custom-1': ICI.personnalisationObservations['custom-1'], 'custom-2': AUTRE.personnalisationObservations['custom-2'] });
    });

    it('sans choix, la palette d\'ici est gardée (comme toute rangée)', () => {
        expect(fusionner(ICI, AUTRE, {}).apres).toEqual(apres);
    });
});

describe('#1183 · prendre l\'autre', () => {
    const { apres } = fusionner(ICI, AUTRE, { paletteDeTampons: 'externe' });

    it('les réglages d\'affichage, les textes et les retouches viennent ensemble', () => {
        ['ordreCategories', 'couleursCategories', 'categoriesMasquees', 'elementsMasques'].forEach((c) => expect(apres[c], c).toEqual(AUTRE[c]));
        expect(apres.retroactionsObservations['sig-a-reviser']).toBe('Retouché là-bas.');
        expect(apres.retroactionsObservations['custom-2']).toBe('Texte de Reprise.');
        expect(apres.personnalisationObservations['custom-2']).toEqual(AUTRE.personnalisationObservations['custom-2']);
    });

    it('mon tampon à soi, que l\'autre codex ne connaît pas, garde son texte et son dessin', () => {
        expect(apres.tamponsPersonnalises.map((t) => t.id)).toEqual(['custom-1', 'custom-2']);
        expect(apres.retroactionsObservations['custom-1']).toBe('Texte de Nuance.');
        expect(apres.personnalisationObservations['custom-1']).toEqual(ICI.personnalisationObservations['custom-1']);
    });

    it('un réglage que l\'autre codex n\'a pas revient au défaut (null, comme le remet l\'application)', () => {
        const ici = { ...ICI, categoriesMasquees: ['revision'] };
        const autre = { ...AUTRE };
        delete autre.categoriesMasquees;
        expect(fusionner(ici, autre, { paletteDeTampons: 'externe' }).apres.categoriesMasquees).toBe(null);
    });

    it('un tampon à soi retouché des deux côtés : son dessin suit le choix, et la rangée le dit', () => {
        const autre = { ...AUTRE, tamponsPersonnalises: ICI.tamponsPersonnalises,
            personnalisationObservations: { 'custom-1': { imageBase64: 'data:image/svg+xml;base64,CCC' } } };
        expect(Codex._decrireLeConflit(PALETTE, ICI, autre).ici.detail).toContain('les noms et les dessins retouchés');
        expect(fusionner(ICI, autre, { paletteDeTampons: 'externe' }).apres.personnalisationObservations['custom-1'].imageBase64).toContain('CCC');
        expect(fusionner(ICI, autre, { paletteDeTampons: 'local' }).apres.personnalisationObservations['custom-1'].imageBase64).toContain('AAA');
    });

    it('la fin de la fusion la nomme parmi les versions retenues de l\'autre codex', () => {
        const analyse = Codex._analyserFusion(ICI, AUTRE);
        const fin = Codex._direLaFinDeLaFusion('Codex fictif', analyse, AUTRE, { paletteDeTampons: 'externe' }, { importes: 0, erreurs: [] }, false);
        expect(fin).toContain('Versions de l\'autre codex retenues : ta palette de tampons.');
        expect(fin).toContain('De l\'autre codex : tes tampons personnalisés (1).');
    });
});

describe('#1183 · sans question', () => {
    it('deux palettes pareilles, un tampon à soi de plus là-bas : aucune rangée, il vient avec son texte et son dessin', () => {
        const ici = { ...ICI };
        const autre = { ...ICI,
            tamponsPersonnalises: ICI.tamponsPersonnalises.concat(AUTRE.tamponsPersonnalises),
            retroactionsObservations: { ...ICI.retroactionsObservations, 'custom-2': 'Texte de Reprise.' },
            personnalisationObservations: { ...ICI.personnalisationObservations, ...AUTRE.personnalisationObservations } };
        const { analyse, apres } = fusionner(ici, autre);
        expect(analyse.conflits).toEqual([]);
        expect(apres.retroactionsObservations['custom-2']).toBe('Texte de Reprise.');
        expect(apres.personnalisationObservations['custom-2']).toEqual(AUTRE.personnalisationObservations['custom-2']);
    });

    it('rien de réglé dans l\'autre codex : ma palette est gardée, rien n\'est écrit', () => {
        const { analyse, ecrites } = fusionner(ICI, { preferencesRythme: { heuresJour: 6 } });
        expect(analyse.conflits).toEqual([]);
        expect(ecrites).toEqual(['preferencesRythme']);
    });

    it('rien de réglé ici : la palette de l\'autre codex vient entière, et elle est nommée', () => {
        const { analyse, apres } = fusionner({}, AUTRE);
        expect(analyse.conflits).toEqual([]);
        ['ordreCategories', 'couleursCategories', 'categoriesMasquees', 'elementsMasques', 'raccourcisAnnotation',
            'retroactionsObservations', 'personnalisationObservations'].forEach((c) => expect(apres[c], c).toEqual(AUTRE[c]));
        const fin = Codex._direLaFinDeLaFusion('Codex fictif', analyse, AUTRE, {}, { importes: 0, erreurs: [] }, false);
        expect(fin).toContain('De l\'autre codex : tes tampons personnalisés (1) et ta palette de tampons.');
    });

    it('deux palettes identiques : rien à fusionner, et les clés absentes des deux côtés ne comptent pas', () => {
        const analyse = Codex._analyserFusion({ ordreCategories: ['observations'] }, { ordreCategories: ['observations'] });
        expect(analyse.conflits).toEqual([]);
        expect(analyse.identiques).toBe(1);
        expect(Codex._clesAEcrire(analyse, {})).toEqual([]);
    });
});

describe('#1183 · le registre', () => {
    const source = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'js', 'codex.js'), 'utf8');
    const tranche = (debut, fin) => { const i = source.indexOf(debut); return source.slice(i, source.indexOf(fin, i)); };

    it('les six réglages de la palette ont quitté REGLAGES_DE_L_APPAREIL', () => {
        const appareil = tranche('var REGLAGES_DE_L_APPAREIL = [', '];');
        ['categoriesMasquees', 'elementsMasques', 'ordreCategories', 'couleursCategories', 'raccourcisAnnotation', 'categoriesTamponsRepliees']
            .forEach((c) => expect(appareil, c).not.toContain('\'' + c + '\''));
    });

    it('les textes et les retouches n\'ont plus de libellé de rangée à eux', () => {
        const libelles = tranche('var LIBELLES_DES_CLES = {', '\n};');
        expect(libelles).not.toMatch(/^\s*retroactionsObservations:/m);
        expect(libelles).not.toMatch(/^\s*personnalisationObservations:/m);
    });
});
