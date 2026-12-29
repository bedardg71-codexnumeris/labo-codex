import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

// « TES DÉMARCHES (ÉTAPE PAR ÉTAPE) » À L'ACCUEIL (29 déc. 2026, accueil unique, lots A et B)
// plans de travail/CADRAGE-2026-12-29-accueil-unique.md
//  1. Ce qui est rangé : clé absente, abîmée, démarche inconnue ; rien ne s'écrit sans un geste.
//  2. La démarche ouverte, la ligne des dates, le repli.
//  3. Les mots d'un écran allégé, selon la vue où il se lit.
//  4. Où la clé vit.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lireSource = (f) => readFileSync(path.join(racine, f), 'utf8');
const echapperHtml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function charger({ range = null, faites = [], etat = '' } = {}) {
    const store = { demarchesAccueil: range };
    const ecritures = [];
    const visites = [];
    const window = {
        VueSimple: {
            MOTS: { sousTitreAccueil: 'Quatre étapes.', pratiqueSuite: 'Ouvrir le tableau' },
            etapes: () => ['classe', 'pratique', 'resultats', 'note'].map((id) => ({ id, titre: 'T-' + id, texte: 'x', etat: id === 'pratique' ? etat : '', faite: faites.includes(id), lien: 'L-' + id })),
            aller: (e) => visites.push(e),
            poserLesDates: () => visites.push('dates')
        },
        sauvegarderDonneesSelonMode: (k, v) => { ecritures.push([k, v]); store[k] = v; return true; },
        redessinerAccueilSiVisible: () => {}
    };
    const document = { querySelector: () => null };
    chargerScript('js/accueil-demarches.js', { db: { getSync: (k, d) => store[k] ?? d }, echapperHtml, document }, window);
    return { A: window.AccueilDemarches, ecritures, visites };
}
const CHOISIE = { version: 1, cartes: ['construire-une-note'] };
const compte = (html, motif) => (html.match(motif) || []).length;

describe('ce qui est rangé', () => {
    it('absente ou abîmée : aucune démarche, et l’accueil d’avant', () => {
        for (const range of [null, 'x', {}, { cartes: 'x' }, { cartes: [] }, { cartes: ['inconnue'] }]) expect(charger({ range }).A.generer(true)).toBeNull();
    });
    it('dessiner n’écrit rien, ni déplier ; ajouter puis retirer écrit la liste, et garde une démarche inconnue de cette version', () => {
        const { A, ecritures } = charger({ range: { version: 1, cartes: ['venue-de-plus-tard'] } });
        A.generer(false); A.banqueHTML(); A.plier('construire-une-note');
        expect(ecritures).toEqual([]);
        A.basculer('construire-une-note');
        A.basculer('construire-une-note');
        A.basculer('nexiste-pas');
        expect(ecritures).toEqual([
            ['demarchesAccueil', { version: 1, cartes: ['venue-de-plus-tard', 'construire-une-note'] }],
            ['demarchesAccueil', { version: 1, cartes: ['venue-de-plus-tard'] }]]);
    });
    it('la banque dit si elle est là', () => {
        expect(charger().A.banqueHTML()).toContain('aria-pressed="false"');
        expect(charger({ range: CHOISIE }).A.banqueHTML()).toContain('aria-pressed="true"');
    });
});

describe('la démarche à l’accueil', () => {
    const generer = (faites, dates, etat) => charger({ range: CHOISIE, faites, etat }).A.generer(dates);

    it('un seul bouton plein, celui de la première étape à faire ; un lien plein suit chaque étape faite', () => {
        const { html } = generer(['classe'], false);
        expect(compte(html, /btn-principal/g)).toBe(1);
        expect(html).toMatch(/btn-principal[^>]*data-param="construire-une-note\|pratique"/);
        expect(compte(html, /aud-etape--reliee/g)).toBe(1);
    });
    it.each([
        [[], false, false, false], [[], true, false, false],
        [['classe'], true, false, false], [['classe'], false, false, true], [['pratique'], false, false, false], [['pratique'], true, false, false],
        [['classe', 'pratique'], false, false, true],
        [['classe', 'pratique'], true, true, false],
        [['classe', 'pratique', 'resultats'], true, true, false]
    ])('faites %j, dates posées %s : repliée %s, ligne des dates %s', (faites, dates, repliee, ligne) => {
        const r = generer(faites, dates);
        expect(r.repliee).toBe(repliee);
        expect(r.html.includes('aud-demarche--repliee')).toBe(repliee);
        expect(r.html.includes('AccueilDemarches.poserLesDates')).toBe(ligne);
        expect(r.html.includes('AccueilDemarches.plier')).toBe(repliee);
    });
    it('dépliée à la main, elle reste sous la semaine', () => {
        const { A } = charger({ range: CHOISIE, faites: ['classe', 'pratique'] });
        A.plier('construire-une-note');
        const r = A.generer(true);
        expect(r.repliee).toBe(true);
        expect(compte(r.html, /<li class="aud-etape/g)).toBe(4);
    });
    it('le nom d’une pratique est échappé, ouverte ou repliée', () => {
        for (const dates of [true, false]) {
            const { html } = generer(['classe', 'pratique'], dates, '<img src=x>');
            expect(html).toContain('&lt;img');
            expect(html).not.toContain('<img');
        }
    });
    it('une étape ouvre son écran ; une démarche inconnue, rien', () => {
        const { A, visites } = charger({ range: CHOISIE });
        A.ouvrir('construire-une-note|resultats'); A.ouvrir('autre|note'); A.ouvrir(null);
        A.poserLesDates('construire-une-note'); A.poserLesDates('autre');
        expect(visites).toEqual(['resultats', 'dates']);
    });
});

describe('les mots d’un écran allégé', () => {
    const vueSimple = lireSource('js/vue-simple.js');
    const mots = tranche(vueSimple, 'const MOTS', 'Le seul point d\'écriture');
    const cibles = lireSource('js/tableau-cibles.js');
    const simple = tranche(cibles, 'simple: Object.freeze({', '})');
    const phrases = [...(mots + simple).split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n').matchAll(/(?:'|`)([^'`\n]*(?:vue étendue|vue simple)[^'`\n]*)(?:'|`)/g)].map((m) => m[1]);

    function motDuLieu(vue) {
        const document = { readyState: 'loading', addEventListener() {}, body: { classList: { toggle() {}, add() {} } }, getElementById: () => null };
        const window = { localStorage: { getItem: () => null, setItem() {} } };
        chargerScript('js/vue-simple-donnees.js', {}, window);
        chargerScript('js/vue-simple.js', { document, echapperHtml }, window);
        const bascule = () => { try { window.VueSimple.basculer(vue); } catch (e) { /* le rendu n'est pas jugé ici */ } };
        bascule();
        return window.VueSimple.motDuLieu;
    }
    it('dans la vue étendue, plus aucune phrase ne nomme une vue ; en vue simple, aucune ne change', () => {
        expect(phrases.length).toBeGreaterThan(12);
        const etendue = motDuLieu('etendue');
        const enSimple = motDuLieu('simple');
        phrases.forEach((p) => {
            expect(etendue(p)).not.toMatch(/vue étendue|vue simple/);
            expect(etendue(p)).not.toMatch(/de l’écran complet de|dans l’écran complet dans|(?:en|la|sa) écran/);
            expect(enSimple(p)).toBe(p);
        });
        expect(etendue('La règle de cette pratique se change en vue étendue.')).toBe('La règle de cette pratique se change dans l’écran complet.');
    });
});

describe('où la clé vit', () => {
    const liste = (source, nom) => tranche(source, nom + ' = [', '];');
    it('globale, gardée à la fusion de deux codex, au registre ; un seul écrivain', () => {
        expect(liste(lireSource('js/trimestres.js'), 'const CLES_GLOBALES')).toContain("'demarchesAccueil'");
        expect(liste(lireSource('js/codex.js'), 'var REGLAGES_DE_L_APPAREIL')).toContain("'demarchesAccueil'");
        expect(lireSource('docs/DATA-OWNERSHIP.md')).toContain('| `demarchesAccueil` | G | `accueil-demarches.js`');
        ['js/accueil-aujourdhui.js', 'js/accueil-outils.js', 'js/vue-simple.js'].forEach((f) => expect(lireSource(f).includes('demarchesAccueil'), f).toBe(false));
    });
});
