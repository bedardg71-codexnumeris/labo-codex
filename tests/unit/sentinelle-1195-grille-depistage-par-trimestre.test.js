import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';

// SENTINELLE #1195 (1.286, lot B) — LA GRILLE DE DÉPISTAGE EST PROPRE À CHAQUE TRIMESTRE.
// Décision de Grégoire (10 déc. 2026) : un réglage par trimestre ; dans un ancien trimestre sans grille désignée,
// l'écran propose d'en choisir une ; rien n'est réécrit sans geste.
// Consigne : plans de travail/CONSIGNE-2026-12-22-fin-de-trimestre.md (B1). Rapport :
// plans de travail/RAPPORT-2026-12-22-lot-B-ce-qui-reste.md.
//
// CE QUE CE FICHIER TIENT :
//   A. l'ordre de lecture (clé du trimestre, puis l'ancienne préférence si sa grille est d'ici, sinon rien) ;
//   B. l'écrivain n'écrit que la clé du trimestre, jamais l'ancienne préférence, et rien en démo ;
//   C. UN lecteur : les cinq sites d'avant ne lisent plus la préférence globale eux-mêmes ;
//   D. la clé est inscrite partout où une clé de trimestre doit l'être.
// Le geste dans la vraie page : tests/integration/1195-grille-depistage-par-trimestre.spec.js.

const racine = path.resolve(process.cwd(), '..');
const lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');
const sansCommentaires = (f) => lire(f).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');

const G_ICI = { id: 'G_ICI', nom: 'Grille d\'ici', criteres: [{ id: 'c1', nom: 'Structure' }] };
const G_AILLEURS = { id: 'G_AILLEURS', nom: 'Grille d\'un autre trimestre', criteres: [{ id: 'c1', nom: 'Contenu' }] };

/** Les vrais lecteur, écrivain et diagnostic, sur un magasin en mémoire ; `ailleurs` : les grilles des autres trimestres. */
function monter({ store = {}, ancienne = '', ailleurs = [], demo = false } = {}) {
    const prefs = { grilleReferenceDepistage: ancienne };
    const ecrituresPrefs = [];
    const win = chargerScript('js/profil-etudiant-helpers.js', {
        db: {
            getSync: (k, d) => (k in store ? store[k] : (d !== undefined ? d : null)),
            setSync: (k, v) => { store[k] = v; return true; }
        },
        cle: (k) => (demo ? 'demo_' : 'h2027_') + k,
        echapperHtml: (x) => String(x == null ? '' : x),
        obtenirPreference: (n) => prefs[n],
        definirPreference: (n, v) => { ecrituresPrefs.push([n, v]); prefs[n] = v; },
        estEnModeDemo: () => demo,
        obtenirDonneesSelonMode: () => [], obtenirSeuil: () => 0.7, chargerSeuilsInterpretation: () => ({})
    }, {
        addEventListener() {}, removeEventListener() {},
        // `resoudreModeleParId` (trimestres.js) : le trimestre actif d'abord, puis tous les autres.
        resoudreModeleParId: (type, id) => (store.h2027_grillesTemplates || []).concat(ailleurs).find((g) => g.id === id) || null
    });
    return { win, store, prefs, ecrituresPrefs };
}

describe('#1195 · A — l\'ordre de lecture', () => {
    it('la clé du trimestre l\'emporte sur l\'ancienne préférence', () => {
        const { win } = monter({ store: { h2027_grillesTemplates: [G_ICI, { id: 'G2', nom: 'Autre', criteres: [{ id: 'c' }] }], h2027_grilleDepistage: { grilleId: 'G2', nom: 'Autre' } }, ancienne: 'G_ICI' });
        expect(win.lireGrilleDepistageDuTrimestre()).toEqual({ id: 'G2', source: 'trimestre', ancienneAilleurs: false });
        expect(win.obtenirGrilleReferenceDepistage().id).toBe('G2');
    });

    it('sans clé, l\'ancienne préférence sert SI sa grille est dans ce trimestre, et rien n\'est écrit', () => {
        const { win, store, ecrituresPrefs } = monter({ store: { h2027_grillesTemplates: [G_ICI] }, ancienne: 'G_ICI' });
        expect(win.lireGrilleDepistageDuTrimestre()).toEqual({ id: 'G_ICI', source: 'ancienne', ancienneAilleurs: false });
        expect(win.diagnostiquerGrilleReferenceDepistage()).toMatchObject({ raison: null, grille: { id: 'G_ICI' } });
        expect('h2027_grilleDepistage' in store, 'une lecture a écrit la clé du trimestre').toBe(false);
        expect(ecrituresPrefs).toEqual([]);
    });

    it('l\'ancienne préférence désigne la grille d\'un AUTRE trimestre : rien n\'est choisi ici, et l\'écran propose de choisir', () => {
        const { win, store, ecrituresPrefs } = monter({ store: { h2027_grillesTemplates: [G_ICI] }, ancienne: 'G_AILLEURS', ailleurs: [G_AILLEURS] });
        expect(win.lireGrilleDepistageDuTrimestre()).toEqual({ id: '', source: null, ancienneAilleurs: true });
        const d = win.diagnostiquerGrilleReferenceDepistage();
        expect(d.grille).toBeNull();
        expect(d.raison).toBe('aucune-grille-dans-ce-trimestre');
        expect(d.message).toBe('Aucune grille n\'est choisie pour le dépistage dans ce trimestre. Choisis-en une dans Labo › Outils d\'observation.');
        expect(d.message, 'la grille vit ailleurs : elle n\'a pas été supprimée').not.toMatch(/supprim/);
        expect(win.lienChoisirGrilleDepistage(d)).toContain('data-action="ouvrirReferenceSoloAccompagnement"');
        expect(win.lienChoisirGrilleDepistage(d)).toContain('>Choisir une grille</button>');
        expect(Object.keys(store)).toEqual(['h2027_grillesTemplates']);
        expect(ecrituresPrefs, 'rien n\'est réécrit sans geste').toEqual([]);
    });

    it('le lien ne paraît que pour cette cause : les autres messages nomment déjà le chemin', () => {
        const { win } = monter({ store: { h2027_grillesTemplates: [G_ICI] }, ancienne: '' });
        const d = win.diagnostiquerGrilleReferenceDepistage();
        expect(d.raison).toBe('aucune-grille-designee');
        expect(win.lienChoisirGrilleDepistage(d)).toBe('');
        expect(win.lienChoisirGrilleDepistage(null)).toBe('');
    });

    it('« aucune » choisie exprès ne retombe pas sur l\'ancienne préférence', () => {
        const { win } = monter({ store: { h2027_grillesTemplates: [G_ICI], h2027_grilleDepistage: { grilleId: '', nom: 'Aucune grille' } }, ancienne: 'G_ICI' });
        expect(win.lireGrilleDepistageDuTrimestre()).toEqual({ id: '', source: 'trimestre', ancienneAilleurs: false });
        expect(win.diagnostiquerGrilleReferenceDepistage().raison).toBe('aucune-grille-designee');
    });

    it('#806 tient : liste de grilles vide (base pas hydratée), le choix est rendu et dit « conservé »', () => {
        const { win } = monter({ store: {}, ancienne: 'G_AILLEURS', ailleurs: [G_AILLEURS] });
        expect(win.lireGrilleDepistageDuTrimestre()).toMatchObject({ id: 'G_AILLEURS', source: 'ancienne' });
        const d = win.diagnostiquerGrilleReferenceDepistage();
        expect(d.raison).toBe('grilles-indisponibles');
        expect(d.message).toMatch(/conserv/);
    });

    it('#550 tient : une grille qui n\'existe plus nulle part est dite « supprimée », comme avant', () => {
        const { win } = monter({ store: { h2027_grillesTemplates: [G_ICI] }, ancienne: 'G_DISPARUE', ailleurs: [G_AILLEURS] });
        expect(win.lireGrilleDepistageDuTrimestre()).toMatchObject({ id: 'G_DISPARUE', source: 'ancienne', ancienneAilleurs: false });
        expect(win.diagnostiquerGrilleReferenceDepistage()).toMatchObject({ raison: 'grille-introuvable' });
    });

    it('une valeur mal formée sous la clé du trimestre ne compte pas pour un choix', () => {
        for (const mauvaise of ['G_ICI', 42, [], { id: 'G_ICI' }, { grilleId: null }]) {
            const { win } = monter({ store: { h2027_grillesTemplates: [G_ICI], h2027_grilleDepistage: mauvaise }, ancienne: 'G_ICI' });
            expect(win.lireGrilleDepistageDuTrimestre().source, JSON.stringify(mauvaise)).toBe('ancienne');
        }
    });
});

describe('#1195 · B — l\'écrivain', () => {
    it('écrit la clé du trimestre, avec le nom de la grille, et laisse l\'ancienne préférence', () => {
        const { win, store, prefs, ecrituresPrefs } = monter({ store: { h2027_grillesTemplates: [G_ICI] }, ancienne: 'G_AILLEURS', ailleurs: [G_AILLEURS] });
        expect(win.ecrireGrilleDepistageDuTrimestre('G_ICI')).toBe(true);
        expect(store.h2027_grilleDepistage).toEqual({ grilleId: 'G_ICI', nom: 'Grille d\'ici' });
        expect(prefs.grilleReferenceDepistage).toBe('G_AILLEURS');
        expect(ecrituresPrefs).toEqual([]);
        expect(win.lireGrilleDepistageDuTrimestre()).toEqual({ id: 'G_ICI', source: 'trimestre', ancienneAilleurs: false });
    });

    it('« aucune » s\'enregistre : grilleId vide', () => {
        const { win, store } = monter({ store: { h2027_grillesTemplates: [G_ICI] }, ancienne: 'G_ICI' });
        win.ecrireGrilleDepistageDuTrimestre('');
        expect(store.h2027_grilleDepistage).toEqual({ grilleId: '', nom: 'Aucune grille' });
    });

    it('#829 tient : en démo, rien n\'est écrit', () => {
        const { win, store, ecrituresPrefs } = monter({ store: { demo_grillesTemplates: [Object.assign({ isDemo: true }, G_ICI)] }, ancienne: 'G_AILLEURS', demo: true });
        expect(win.ecrireGrilleDepistageDuTrimestre('G_ICI')).toBeUndefined();
        expect(Object.keys(store)).toEqual(['demo_grillesTemplates']);
        expect(ecrituresPrefs).toEqual([]);
        // #749 tient : la démo résout sa grille à la lecture.
        expect(win.diagnostiquerGrilleReferenceDepistage().grille.id).toBe('G_ICI');
    });
});

describe('#1195 · C — un seul lecteur, un seul écrivain', () => {
    const LECTURE = /obtenirPreference\(\s*['"]grilleReferenceDepistage['"]\s*\)/g;
    const ECRITURE = /definirPreference\(\s*['"]grilleReferenceDepistage['"]/;
    const fichiersJs = () => {
        const sortie = [];
        (function parcourir(dossier) {
            for (const e of fs.readdirSync(path.join(racine, dossier), { withFileTypes: true })) {
                if (e.isDirectory()) parcourir(dossier + '/' + e.name);
                else if (e.name.endsWith('.js')) sortie.push(dossier + '/' + e.name);
            }
        })('js');
        return sortie;
    };

    it('l\'ancienne préférence n\'est lue que par le lecteur, et par le repli #358 de « Par standards », gardé et dit', () => {
        const lecteurs = {};
        for (const f of fichiersJs()) {
            const n = (sansCommentaires(f).match(LECTURE) || []).length;
            if (n) lecteurs[f] = n;
        }
        expect(lecteurs).toEqual({ 'js/profil-etudiant-helpers.js': 1, 'js/pratiques/pratique-pan-standards.js': 1 });
        // Le repli de « Par standards » ne joue que si ce trimestre n'a aucun choix à lui et que la grille vit ailleurs.
        expect(sansCommentaires('js/pratiques/pratique-pan-standards.js'))
            .toMatch(/choix\.id\s*\|\|\s*\(choix\.ancienneAilleurs \? obtenirPreference\('grilleReferenceDepistage'\) : ''\)/);
    });

    it('plus personne n\'écrit l\'ancienne préférence', () => {
        expect(fichiersJs().filter((f) => ECRITURE.test(sansCommentaires(f)))).toEqual([]);
    });

    it('les sites d\'avant passent par le lecteur ; la clé du trimestre n\'est touchée que dans son module', () => {
        for (const f of ['js/preferences-v2.js', 'js/grilles.js', 'js/trimestres.js', 'js/pratiques/pratique-pan-standards.js']) {
            expect(sansCommentaires(f), f).toMatch(/window\.lireGrilleDepistageDuTrimestre\(\)/);
        }
        expect(sansCommentaires('js/preferences-v2.js')).toMatch(/window\.ecrireGrilleDepistageDuTrimestre\(/);
        const touchent = fichiersJs().filter((f) => /cle\(\s*['"]grilleDepistage['"]\s*\)/.test(sansCommentaires(f)));
        expect(touchent).toEqual(['js/profil-etudiant-helpers.js']);
    });
});

describe('#1195 · D — la clé est inscrite', () => {
    it('au registre des clés de trimestre, à la Réserve, aux libellés de la fusion et à DATA-OWNERSHIP', () => {
        const registre = lire('js/trimestres.js').split('const CLES_NAMESPACEES = [')[1].split('];')[0];
        expect(registre).toMatch(/^\s*'grilleDepistage',$/m);
        expect(lire('js/reserve.js').split('var CLES_SANS_FILTRE = [')[1].split('];')[0]).toMatch(/^\s*'grilleDepistage',$/m);
        expect(lire('js/codex.js')).toMatch(/grilleDepistage: \{ nom: 'la grille choisie pour le dépistage'/);
        expect(lire('docs/DATA-OWNERSHIP.md')).toMatch(/^\| `<trim>_grilleDepistage` \|/m);
    });
});

/* ================================================================ JOURNAL DES BREAK-TESTS (22 déc. 2026)
 * Chaque mutation posée dans js/, ce fichier relancé, la mutation retirée (git diff vide sur le fichier après).
 * Rapport : plans de travail/RAPPORT-2026-12-22-lot-B-ce-qui-reste.md, § 5.
 *  B1. le lecteur ignore la clé du trimestre ........ 3 rouges ici, 2 dans la sentinelle #806
 *  B2. « ailleurs » jamais reconnu ................... 1 rouge ici
 *  B3. l'écrivain écrit en démo ...................... 1 rouge ici (#829)
 *  B4. le panneau réécrit sans geste ................. 1 rouge dans la sentinelle #806 (« 6 bis »)
 */
