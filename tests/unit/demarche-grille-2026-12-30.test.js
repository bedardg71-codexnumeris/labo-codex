import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

// « CONSTRUIRE UNE GRILLE » (30 déc. 2026, js/demarche-grille.js) : les fonctions pures, la place de la démarche à
// l'accueil et l'endroit où sa clé vit. L'interface a son banc Playwright (integration/demarche-grille-2026-12-30.spec.js).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const echapperHtml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const fenetre = { addEventListener() {} };
chargerScript('js/demarche-cadre.js', { echapperHtml, document: { readyState: 'complete', getElementById: () => null } }, fenetre);
chargerScript('js/demarche-grille.js', { echapperHtml, formaterPourcentage: (n) => n + '\u00a0%', document: { readyState: 'complete', getElementById: () => null } }, fenetre);
const { pur } = fenetre.DemarcheGrille;

describe('ce qui est rangé', () => {
    it.each([null, 'x', [], {}, { grilleId: 3, depart: 'collage' }])('absent ou abîmé (%j) : aucune grille, aucun départ', (v) => {
        expect(pur.nettoyer(v)).toEqual({ version: 1, grilleId: '', echelleId: '', depart: '' });
    });
});

describe('le fichier qui revient', () => {
    const g = { nom: 'G', criteres: [{ nom: 'Un' }] };
    it.each([['du skill', { grilles: [g] }], ['une grille seule', g], ['exporté par Luciole', { metadata: {}, contenu: { grilles: [g] } }], ['exporté seul', { contenu: g }]])('%s : lu', (_, f) => {
        expect(pur.grilleDuFichier(JSON.stringify(f))).toEqual({ grille: g });
    });
    it('un fichier marqué d’un BOM se lit', () => expect(pur.grilleDuFichier('\uFEFF' + JSON.stringify(g)).grille).toEqual(g));
    it.each([['pas du JSON', 'lecture'], ['null', 'lecture'], ['{}', 'lecture'], ['{"grilles":[]}', 'lecture'], ['{"criteres":"x"}', 'lecture'], ['{"criteres":[]}', 'criteres'], ['{"criteres":[null,{"nom":" "}]}', 'criteres'],
        [JSON.stringify({ grilles: [g, g] }), 'plusieurs']])('%s : refusé (%s)', (texte, refus) => expect(pur.grilleDuFichier(texte)).toEqual({ refus }));
});

it('les niveaux décrits que l’échelle n’a pas, une fois chacun', () => {
    const c = (...codes) => ({ descripteurs: { parNiveau: Object.fromEntries(codes.map((x) => [x, 't'])) } });
    expect(pur.niveauxAbsents([c('I', 'Z'), c('Z', 'M'), {}], { niveaux: [{ code: 'I' }, { code: 'M' }] })).toEqual(['Z']);
});

it('l’échelle en texte porte ses codes, ses noms et ses plages', () => {
    expect(pur.echelleEnTexte({ nom: 'E', niveaux: [{ code: 'I', nom: 'Incomplet', min: 0, max: 59 }] })).toBe('Mon échelle de performance : E\n- I : Incomplet (0 à 59\u00a0%)');
});

describe('à l’accueil', () => {
    function charger({ faites = [], nom = '', cartes = ['construire-une-grille'] } = {}) {
        const gestes = [];
        const w = {
            VueSimple: { MOTS: { sousTitreAccueil: 'q', pratiqueSuite: 's' }, etapes: () => ['classe', 'pratique', 'resultats', 'note'].map((id) => ({ id, titre: id, texte: '', etat: '', faite: id === 'classe' || id === 'pratique', lien: 'L' })) },
            DemarcheGrille: { MOTS: fenetre.DemarcheGrille.MOTS, nomEnChantier: () => nom, recommencer: () => gestes.push('recommencer'), etapes: () => ['criteres', 'ponderation', 'production'].map((id) => ({ id, titre: id, texte: '', etat: '', faite: faites.includes(id), lien: 'L' })) },
            redessinerAccueilSiVisible() {}
        };
        chargerScript('js/accueil-demarches.js', { db: { getSync: () => ({ version: 1, cartes }) }, echapperHtml, document: { querySelector: () => null } }, w);
        return { A: w.AccueilDemarches, gestes };
    }
    const TOUT = ['criteres', 'ponderation', 'production'];
    it('au départ : trois étapes, l’agenda devant, aucune autre grille offerte', () => {
        const r = charger().A.generer(true);
        expect(r.repliee).toBe(true);
        expect(r.html).toContain('aud-etapes--trois');
        expect(r.html).not.toContain('AccueilDemarches.recommencer');
    });
    it('en chantier : nommée, échappée, et une autre peut commencer', () => {
        const { A, gestes } = charger({ faites: ['criteres'], nom: '<b>G</b>' });
        const { html } = A.generer(false);
        expect(html).toContain('En chantier : &lt;b&gt;G&lt;/b&gt;');
        expect(html).toContain('AccueilDemarches.recommencer');
        A.recommencer('construire-une-grille');
        A.recommencer('construire-une-note');
        expect(gestes).toEqual(['recommencer']);
    });
    it.each([true, false])('prête : repliée, dates posées ou non (%s)', (dates) => {
        const { html } = charger({ faites: TOUT, nom: 'G' }).A.generer(dates);
        expect(html).toContain('aud-demarche--repliee');
        expect(html).toContain('G est prête');
    });
    it('à côté d’une note en route, une grille en chantier ne repousse pas l’agenda', () => {
        expect(charger({ cartes: ['construire-une-note', 'construire-une-grille'] }).A.generer(true).repliee).toBe(true);
    });
});

it('la clé : par trimestre, un seul écrivain, hors de l’archive d’un groupe', () => {
    expect(tranche(lire('js/trimestres.js'), 'const CLES_NAMESPACEES = [', '];')).toContain("'grilleEnChantier'");
    expect(tranche(lire('js/reserve.js'), 'var CLES_EXCLUES_ARCHIVE = [', '];')).toContain("'grilleEnChantier'");
    expect(lire('docs/DATA-OWNERSHIP.md')).toContain('| `<trim>_grilleEnChantier` | NS (30 déc. 2026) | `demarche-grille.js`');
});

describe('une réponse d’IA recopiée dans un fichier texte (1.318)', () => {
    const g = '{"grilles":[{"nom":"G","criteres":[{"nom":"Un « x »"},]}]}';
    const attendu = { grille: { nom: 'G', criteres: [{ nom: 'Un « x »' }] } };
    it.each([['une phrase et un bloc de code autour, une virgule finale', 'Voici ta grille :\n```json\n' + g + '\n```\nBonne suite.'],
        ['les guillemets courbes de TextEdit', g.replace(/"([^"]*)"/g, '“$1”')]])('%s : lue', (_, texte) => expect(pur.grilleDuFichier(texte)).toEqual(attendu));
    it('un texte enrichi reste refusé', () => expect(pur.grilleDuFichier('{\\rtf1 {\\b G}}')).toEqual({ refus: 'lecture' }));
});
