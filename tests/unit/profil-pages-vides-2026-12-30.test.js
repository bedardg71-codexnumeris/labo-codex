/**
 * LES PAGES VIDES DU PROFIL (30 déc. 2026 ; dépistage selon la pratique, lot 1) — « Critères » et « Forces et défis »
 * nomment ce qui les remplirait, au lieu d'un écran blanc, et ne prescrivent rien (Grégoire, 29 déc.).
 * Rapport : plans de travail/RAPPORT-2026-12-30-pages-vides-du-profil.md (textes V1 à V6).
 *
 *   cd tests && npx vitest run unit/profil-pages-vides-2026-12-30.test.js
 *
 * Les gestes dans l'app réelle : tests/integration/profil-pages-vides-2026-12-30.spec.js.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { monter, storeBase, RACINE } from './_helpers/bac-suivi.js';

const DA = '2000001';
const V1 = /par critère ou par cible d’apprentissage.*se lisent dans la note du cours/;
const V2 = /quand la pratique du groupe a des cibles et que des niveaux y sont inscrits/;
const V3 = /Les niveaux sont inscrits\. Avec un seuil minimal de réussite et un seuil de maîtrise dans l’échelle/;
const V6 = /Elle se remplit avec une première évaluation par critères/;
const P1 = /à partir de trois évaluations d’un même critère ou objectif/;
const TOUS = { V1, V2, V3, V6, P1 };
const lus = (html) => Object.keys(TOUS).filter((v) => TOUS[v].test(html));

const objet = (nom, etat, raison, retenu = true) => ({ id: nom, nom, etat, raison, retenu: retenu ? { code: 'N', nom: 'Niveau lu', rang: 2 } : null,
    traces: { copies: 1, observations: 0, conversations: 0 }, derniere: '2026-12-03', niveauSOLO: null, ponderation: 0, horsDepistage: false });
const sansSeuils = (nom) => objet(nom, 'sansRepere', 'echelle-sans-reperes');
const jamaisLu = (nom) => objet(nom, 'sansRepere', 'aucun-niveau', false);

function banc(lecture, evaluations = []) {
    const traces = [];
    const store = storeBase();
    store.test_productions = [{ id: 'P1', titre: 'P1' }];
    store.test_evaluationsSauvegardees = evaluations;
    const b = monter(store, {
        modules: ['js/entites/production-diagnostique.js', 'js/profil-etudiant-helpers.js', 'js/pratiques/objet-suivi.js', 'js/profil-forces-defis.js', { chemin: 'js/graphiques-progression.js', internes: [] },
            { chemin: 'js/profil-etudiant-sections-affichage.js', internes: ['_genererGraphiqueCriteresHTML'] }],
        globaux: { genererBandeauContexteProfil: () => '', scoreCritereEvaluation: () => 0.8, tableConversionPourEvaluation: () => null, obtenirEchelleResolue: () => null }
    });
    b.win.creerGraphiqueCriteres = (...a) => traces.push(a);
    b.win.lireNiveauxDesCibles = () => (lecture.mode === 'cibles' ? { cibles: lecture.objets.map((o) => ({ id: o.id, etiquette: o.nom })), niveaux: [], echelle: null } : null);
    b.win.lireObjetSuivi = () => lecture;
    const criteres = b.interne['profil-etudiant-sections-affichage.js']._genererGraphiqueCriteresHTML(DA);
    const forces = b.win.ProfilForcesDefis.html(DA);
    b.avancer(1000);
    if (b.restaurerHorloge) b.restaurerHorloge();
    return { criteres, forces, traces, avertissements: b.avertissements || [] };
}

describe('Profil · chaque page vide dit son cas, et lui seul', () => {
    it.each([
        ['ni critère ni cible', { mode: 'criteres', objets: [] }, ['V1'], ['V1']],
        ['« Par standards » sans cible', { mode: 'cibles', objets: [] }, ['V2'], ['V2']],
        ['des critères, aucune évaluation par critères', { mode: 'criteres', objets: [jamaisLu('Structure')] }, ['V6'], []]
    ])('%s', (_, lecture, critere, force) => {
        const r = banc(lecture);
        expect(lus(r.criteres)).toEqual(critere);
        expect(lus(r.forces)).toEqual(force);
        // Rien à tracer : ni canvas, ni appel du graphique.
        expect(r.criteres).not.toContain('<canvas');
        expect(r.traces).toEqual([]);
    });

    it('sans aucun objet, « Forces et défis » garde son titre mais ne dit plus la règle d\'un classement absent', () => {
        for (const mode of ['criteres', 'cibles']) {
            const { forces } = banc({ mode, objets: [] });
            expect(forces).toContain('Forces et défis parmi les');
            expect(forces).not.toMatch(/os-regle|os-liste|n’a encore aucun/);
        }
        expect(banc({ mode: 'criteres', objets: [jamaisLu('Structure')] }).forces).toContain('os-regle');
    });

    const copies = (n) => Array.from({ length: n }, (_, i) => ({ id: 'C' + i, etudiantDA: DA, productionId: 'P' + (i + 1),
        dateEvaluation: '2026-09-0' + (i + 1), echelleId: 'E', criteres: [{ critereNom: 'Structure', niveauSelectionne: 'M' }] }));
    it('deux évaluations par critères : la règle de trois et le compte, sans graphique (#1420)', () => {
        const r = banc({ mode: 'criteres', objets: [objet('Structure', 'force', null)] }, copies(2));
        expect(lus(r.criteres)).toEqual(['P1']);
        expect(r.criteres).toContain('Structure\u00a0: 2 sur 3');
        expect(r.criteres).not.toContain('<canvas');
        expect(r.traces).toEqual([]);
    });
    it('trois évaluations par critères : le graphique paraît et se trace, aucune page vide', () => {
        const r = banc({ mode: 'criteres', objets: [objet('Structure', 'force', null)] }, copies(3));
        expect(r.traces).toHaveLength(1);
        expect(r.criteres).toContain('<canvas');
        expect(lus(r.criteres + r.forces)).toEqual([]);
    });
});

describe('Profil › « Forces et défis » · V3, des niveaux que l\'échelle ne situe pas', () => {
    it.each([
        ['tous sans repère, faute des deux seuils', [sansSeuils('A'), sansSeuils('B')], true],
        ['et un critère jamais évalué à côté', [sansSeuils('A'), jamaisLu('B')], true],
        ['un niveau situé parmi eux', [sansSeuils('A'), objet('B', 'force', null)], false],
        ['un niveau sans repère pour une autre raison', [sansSeuils('A'), objet('B', 'sansRepere', 'code-hors-echelle')], false],
        ['aucun niveau', [jamaisLu('A')], false]
    ])('%s', (_, objets, voulu) => {
        const { forces } = banc({ mode: 'cibles', objets });
        expect(V3.test(forces)).toBe(voulu);
        if (voulu) expect(forces.search(V3)).toBeLessThan(forces.indexOf('os-liste'));
        expect(forces.includes('le classement viendra avec la première évaluation')).toBe(objets.every((o) => !o.retenu));
    });

    it('avec la vraie règle de situation : sans seuil, un seul, puis les deux', () => {
        const { win } = monter(storeBase(), { modules: ['js/pratiques/objet-suivi.js', 'js/profil-forces-defis.js'] });
        // Deux niveaux, aux rangs 2 et 4 ; les seuils aux rangs 3 (réussite) et 4 (maîtrise).
        const rendre = (reussite, maitrise) => win.ProfilForcesDefis.htmlDeLaLecture({ mode: 'criteres', objets: [2, 4].map((rang) => {
            const s = win.ObjetSuivi.situer(rang, maitrise, reussite);
            return objet('Rang ' + rang, s.etat, s.raison);
        }) });
        expect([rendre(null, null), rendre(3, null), rendre(null, 4), rendre(3, 4)].map((h) => V3.test(h))).toEqual([true, false, false, false]);
    });
});

describe('Les mots des pages vides', () => {
    it('ne prescrivent rien : ni impératif, ni bouton, ni alerte', () => {
        const { win } = monter(storeBase(), { modules: ['js/profil-forces-defis.js'] });
        const M = win.ProfilForcesDefis.MOTS;
        const textes = Object.values(M.vide).concat(M.echelleSansSeuils);
        expect(textes).toHaveLength(4);
        for (const t of textes) expect(t).not.toMatch(/\b(cr[ée]e|va|ajoute|choisis|clique|configure|attention|requis)\b|!|'|\p{Extended_Pictographic}/iu);
        const html = banc({ mode: 'criteres', objets: [] });
        expect(html.criteres + html.forces).not.toMatch(/<button|<a |data-action|alerte/);
    });

    it('V4 : la même phrase sous le choix d\'une grille et dans l\'éditeur, hors de la note du portfolio', () => {
        const index = readFileSync(path.join(RACINE, 'index.html'), 'utf8');
        const texte = (id) => (index.match(new RegExp('<p id="' + id + '"[^>]*>([^<]*)</p>')) || [])[1];
        expect(texte('noteCriteresRepris')).toBe('Des critères repris d\'une production à l\'autre, ou reliés à un même objectif, permettent de suivre leur évolution.');
        expect(texte('noteCriteresReprisGrille')).toBe(texte('noteCriteresRepris'));
    });
});
