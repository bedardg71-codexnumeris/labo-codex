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

function charger({ range = null, faites = [], etat = '', reglage = false } = {}) {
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
        redessinerAccueilSiVisible: () => {},
        AccueilOutils: { enReglage: () => reglage, noterPourAnnuler: (f) => defaire.push(f), avis: (t) => avis.push(t) }
    };
    const defaire = [], avis = [];
    const document = { querySelector: () => null };
    chargerScript('js/accueil-demarches.js', { db: { getSync: (k, d) => store[k] ?? d }, echapperHtml, document }, window);
    return { A: window.AccueilDemarches, window, ecritures, visites, defaire, avis };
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
    it('retirée puis « Annuler » : la démarche reprend sa place, pas la fin de la liste ; absente, « − » n’écrit rien', () => {
        const { A, ecritures, defaire, avis } = charger({ range: { version: 1, cartes: ['construire-une-note', 'venue-de-plus-tard'] } });
        A.basculer('construire-une-note');
        expect(avis).toEqual(['Construire une note : retirée']);
        A.retirer('construire-une-note');
        expect(ecritures).toHaveLength(1);
        defaire.pop()();
        expect(ecritures.at(-1)[1].cartes).toEqual(['construire-une-note', 'venue-de-plus-tard']);
        expect(defaire).toEqual([]);
    });
    it('le « − » ne se montre que pendant qu’on personnalise', () => {
        expect(charger({ range: CHOISIE }).A.generer(false).html).not.toContain('aud--reglage');
        expect(charger({ range: CHOISIE, reglage: true }).A.generer(false).html).toContain('aud--reglage');
    });
    it('chaque démarche porte UN « − », ouverte (sur sa première carte) comme repliée, et la banque les offre toutes', () => {
        const { A } = charger();
        const etapes = (faite) => () => ['production', 'relecture', 'fin'].map((id) => ({ id, titre: id, texte: '', etat: '', faite, lien: id }));
        const module = (faite) => ({ MOTS: { phrase: 'x', enChantier: (n) => n, prete: (n) => n + ' est prête', autre: 'Une autre', etapes: [{}, {}, { lienFait: 'Voir' }] }, nomEnChantier: () => 'G', etapes: etapes(faite) });
        expect(compte(A.banqueHTML(), /class="aud-puce"/g)).toBe(A.DEMARCHES.length);
        for (const faite of [false, true]) {
            const une = charger({ range: { version: 1, cartes: A.DEMARCHES.map((d) => d.id) }, faites: faite ? ['classe', 'pratique'] : [], reglage: true });
            ['Grille', 'Echelle', 'Carte', 'Cartouche', 'Production', 'Recevoir', 'Classe'].forEach((n) => { une.window['Demarche' + n] = module(faite); });
            une.window.DemarcheDebuter = { MOTS: { phrase: 'x', prete: 'Ton accueil est prêt', fin: 'Retirer cette démarche' }, etapes: etapes(faite) };
            const html = une.A.generer(true).html;
            // « Débuter avec Luciole », finie, offre en plus de se retirer par un bouton en mots (31 déc. 2026).
            for (const d of A.DEMARCHES) expect(compte(html, new RegExp(`AccueilDemarches\\.retirer" data-param="${d.id}"`, 'g')), `${d.id}, ${faite ? 'repliée' : 'ouverte'}`).toBe(faite && d.fin ? 2 : 1);
            // 1.320 (tri des parcours) : « Automatiser tes commentaires » lit ses étapes dans les grilles et dans l'exemple, pas
            // dans un module de démarche : dans cet espace vide, elle reste ouverte.
            expect(compte(html, /aud-demarche--repliee/g)).toBe(faite ? A.DEMARCHES.length - 1 : 0);
            expect(compte(html, /<li class="aud-etape[^>]*><button type="button" class="auj-to-pastille"/g)).toBe(faite ? 1 : A.DEMARCHES.length);
        }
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
    it('les phrases disent « la vue détaillée », le mot du sélecteur (30 déc. 2026) ; ni « vue étendue » ni « vue simple »', () => {
        const mots = tranche(lireSource('js/vue-simple.js'), 'const MOTS', 'Le seul point d\'écriture');
        const simple = tranche(lireSource('js/tableau-cibles.js'), 'simple: Object.freeze({', '})');
        const lignes = (mots + simple).replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
        expect(lignes).not.toMatch(/vue étendue|vue simple|écran complet/i);
        expect((lignes.match(/vue détaillée/g) || []).length).toBeGreaterThan(12);
        expect(lignes).not.toMatch(/de la vue détaillée de|dans la vue détaillée dans|(?:le|un|l’)\s?vue/);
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
