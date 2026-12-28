/**
 * #1391 (lot B de janvier, 28 déc. 2026) — L'AVIS DES CRITÈRES VOISINS, sous « Grille de critères pour le dépistage ».
 *
 * Depuis la 1.300 (#1322), un critère d'une évaluation ne répond à la grille de dépistage qu'à l'égalité des noms.
 * Une évaluation qui note « Structure » quand la grille dit « Structure du texte » n'est plus lue pour ce critère, et
 * rien ne le disait. L'avis nomme ces critères et les deux gestes qui les réunissent. Lecture seule.
 *
 * Données fictives ; le vrai module. L'écran est joué au navigateur : tests/integration/avis-criteres-voisins-1391.spec.js.
 *
 *   cd tests && npx vitest run unit/sentinelle-1391-avis-criteres-voisins.test.js
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const clone = (x) => JSON.parse(JSON.stringify(x));
const echapperHtml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const GRILLE = { id: 'G1', nom: 'Dépistage', criteres: [
    { id: 'c1', nom: 'Structure du texte', ponderation: 30 },
    { id: 'c2', nom: 'Français', ponderation: 30 },
    { id: 'c3', nom: 'Nuance', ponderation: 40 },
    { id: 'c4', nom: 'Présentation', ponderation: 0, niveauSOLO: 'aucun' } ] };
const ev = (id, noms) => ({ id, etudiantDA: '2000001', productionId: 'P' + id, criteres: noms.map((nom, k) => ({ critereId: 'k' + k, critereNom: nom })) });

function monter({ evaluations = [], grille = GRILLE, correspondance = null } = {}) {
    const conteneur = { innerHTML: 'avant', cachee: false, classList: { toggle(c, v) { if (c === 'u-hide') conteneur.cachee = !!v; } } };
    const win = { echapperHtml,
        obtenirGrilleReferenceDepistage: () => clone(grille),
        obtenirDonneesSelonMode: (k) => (k === 'evaluationsSauvegardees' ? clone(evaluations) : []),
        estCritereSurveilleParDepistage: (c) => !!c && c.niveauSOLO !== 'aucun',
        correspondanceObjectifsDesCriteres: () => correspondance };
    const ecritures = [];
    const db = { getSync: () => null, setSync: (k) => { ecritures.push(k); } };
    chargerScript('js/depistage-criteres-voisins.js', { document: { getElementById: (id) => (id === 'v2-avis-criteres-voisins' ? conteneur : null) }, db, echapperHtml }, win);
    return { V: win.CriteresVoisinsDepistage, conteneur, ecritures };
}

describe('#1391 · la liste : même début de nom, sans égalité', () => {
    const { V } = monter();
    it('« Structure » et « Français écrit » sont voisins, dans les deux sens ; une évaluation compte une fois', () => {
        const evaluations = [ev(1, ['Structure', 'Français écrit', 'Nuance']), ev(2, ['Structure', 'Nuance']), ev(3, ['structure', 'STRUCTURE'])];
        expect(V.lister(evaluations, GRILLE)).toEqual([
            { critereEvalue: 'Structure', critereDeLaGrille: 'Structure du texte', evaluations: 3 },
            { critereEvalue: 'Français écrit', critereDeLaGrille: 'Français', evaluations: 1 }]);
    });
    it('un nom égal à un critère de la grille (majuscules, accents, espaces à part) n\'est voisin de rien', () => {
        expect(V.lister([ev(1, ['  STRUCTURE du  texte', 'francais', 'Nuance'])], GRILLE)).toEqual([]);
    });
    it('un nom sans rapport, un nom vide, une évaluation sans critères : rien', () => {
        expect(V.lister([ev(1, ['Originalité', '', null]), { id: 'x' }, null], GRILLE)).toEqual([]);
        expect(V.lister([ev(1, ['Structure'])], null)).toEqual([]);
        expect(V.lister(null, GRILLE)).toEqual([]);
    });
    it('un critère que le dépistage ne surveille pas ne reçoit pas de voisin', () => {
        const options = { estSurveille: (c) => c.niveauSOLO !== 'aucun' };
        expect(V.lister([ev(1, ['Présentation orale', 'Structure'])], GRILLE, options))
            .toEqual([{ critereEvalue: 'Structure', critereDeLaGrille: 'Structure du texte', evaluations: 1 }]);
        expect(V.lister([ev(1, ['Présentation orale'])], GRILLE).map((v) => v.critereDeLaGrille)).toEqual(['Présentation']);
    });
    it('un critère déjà relié à un objectif n\'est pas nommé : il est suivi par cet objectif', () => {
        const options = { suiviParObjectif: (e, c) => e.id === 1 && c.critereNom === 'Structure' };
        expect(V.lister([ev(1, ['Structure']), ev(2, ['Structure'])], GRILLE, options))
            .toEqual([{ critereEvalue: 'Structure', critereDeLaGrille: 'Structure du texte', evaluations: 1 }]);
    });
});

describe('#1391 · l\'avis à l\'écran', () => {
    it('des voisins : l\'avis paraît, nomme les deux critères, le nombre d\'évaluations et les deux gestes', () => {
        const b = monter({ evaluations: [ev(1, ['Structure', 'Français écrit']), ev(2, ['Structure'])] });
        b.V.rendre();
        expect(b.conteneur.cachee).toBe(false);
        const texte = b.conteneur.innerHTML.replace(/\u00a0/g, ' ');
        expect(texte).toContain(b.V.MOTS.intro.replace(/\u00a0/g, ' '));
        expect(texte).toContain('<li>« Structure » (2 évaluations) ressemble à « Structure du texte ».</li>');
        expect(texte).toContain('<li>« Français écrit » (1 évaluation) ressemble à « Français ».</li>');
        expect(texte).toContain('le même nom');
        expect(texte).toContain('« Évalue l’objectif »');
    });
    it('tout correspond, aucune grille ou aucune évaluation : rien ne paraît, et ce qui s\'y trouvait part', () => {
        for (const cas of [{ evaluations: [ev(1, ['Structure du texte', 'Nuance'])] }, { evaluations: [] },
            { evaluations: [ev(1, ['Structure'])], grille: null }, { evaluations: [ev(1, ['Structure'])], grille: { id: 'G', criteres: [] } }]) {
            const b = monter(cas);
            b.V.rendre();
            expect(b.conteneur.innerHTML).toBe('');
            expect(b.conteneur.cachee).toBe(true);
        }
    });
    it('la correspondance des objectifs du trimestre est lue : un critère relié sort de l\'avis', () => {
        const correspondance = { suivis: (e, c) => (c.critereNom === 'Structure' ? [{ objectif: { cle: 'OBJ:x' } }] : [{ objectif: null }]) };
        const b = monter({ evaluations: [ev(1, ['Structure', 'Français écrit'])], correspondance });
        expect(b.V.listerDuTrimestre().map((v) => v.critereEvalue)).toEqual(['Français écrit']);
    });
    it('un nom de critère est échappé', () => {
        const b = monter({ evaluations: [ev(1, ['Structure <img src=x onerror=1>'])], grille: { id: 'G', criteres: [{ id: 'c', nom: 'Structure' }] } });
        b.V.rendre();
        expect(b.conteneur.innerHTML).not.toContain('<img');
        expect(b.conteneur.innerHTML).toContain('&lt;img');
    });
    it('lecture seule : rien n\'est écrit', () => {
        const b = monter({ evaluations: [ev(1, ['Structure'])] });
        b.V.rendre();
        expect(b.ecritures).toEqual([]);
        expect(lire('js/depistage-criteres-voisins.js')).not.toMatch(/setSync|\.set\(|localStorage|sauvegarderDonneesSelonMode/);
    });
});

describe('#1391 · le branchement', () => {
    const html = lire('index.html');
    it('le conteneur est sous « Grille de critères pour le dépistage », caché au départ', () => {
        const bloc = tranche(html, 'id="v2-pref-grille-reference" class="controle-form"', '<div class="etiquettes-effet', { longueurMin: 200 });
        expect(bloc).toMatch(/<div id="v2-avis-criteres-voisins" class="alerte alerte-information avis-criteres-voisins u-hide" role="status" aria-live="polite"><\/div>/);
    });
    it('le module est chargé, après les lecteurs du profil', () => {
        expect(html.indexOf('<script src="js/depistage-criteres-voisins.js')).toBeGreaterThan(html.indexOf('<script src="js/profil-etudiant-calculs.js'));
    });
    it('les préférences le rendent à l\'ouverture et au changement de grille', () => {
        const prefs = lire('js/preferences-v2.js');
        expect(prefs.split('_rendreAvisCriteresVoisins();').length - 1).toBe(2);
        expect(prefs).toMatch(/resultats\.push\(_sauvegarderGrilleReferenceSiFiable\(\) !== false\);\s*_rendreAvisCriteresVoisins\(\);/);
    });
    it('l\'Aide le dit, dans l\'entrée de la grille de dépistage', () => {
        expect(tranche(html, '<strong>Des critères constants.</strong>', '</p>')).toContain('un avis le nomme sous le menu');
    });
    it('ses classes ont une règle', () => {
        const css = lire('styles.css');
        for (const c of ['avis-criteres-voisins', 'avis-criteres-voisins-intro', 'avis-criteres-voisins-liste']) expect(css).toMatch(new RegExp('\\.' + c + '[\\s,{]'));
    });
});
