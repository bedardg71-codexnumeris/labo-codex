/**
 * #425, direction D (28 déc. 2026, lot B de janvier) — CE QUE LA CARTE NE RELIE PAS.
 * Sous la chaîne des étapes de la carte d'alignement, un constat : les productions du cours qu'aucun bloc Évaluation ne
 * désigne, et les blocs Évaluation sans production. Maquette validée par Grégoire le 28 déc. 2026 (« Oui, sous la
 * chaîne des étapes »). Il lit, n'écrit rien, et ne paraît que s'il a quelque chose à dire.
 *
 * `ceQueLaCarteNeReliePas` et `constatCarteHTML` (planification-carte.js), fonctions pures ; puis la source : le constat
 * lit les cartes du cours par `idsCartesDuCours` (jamais la carte d'un autre cours) et se redessine avec la chaîne.
 * Break-test (28 déc. 2026) : le filtre `!designees[p.id]` retiré → cinq cas rougissent ; `echapperHtml` retiré des
 * titres → le cas de l'échappement rougit ; l'appel `rendreConstatCarte()` retiré de `rendreChaineCarte` → le cas de la
 * source rougit. Données fictives.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let carte;

function fauxElement() {
    return {
        style: {}, dataset: {}, classList: { add() {}, remove() {}, contains: () => false, toggle() {} },
        setAttribute() {}, getAttribute: () => null, appendChild() {}, remove() {},
        addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], closest: () => null
    };
}

beforeAll(() => {
    const win = chargerScript('js/planification-carte.js', {
        db: { getSync: (k, d) => d },
        cle: (k) => k,
        echapperHtml: (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
        document: {
            getElementById: () => null, querySelectorAll: () => [], querySelector: () => null,
            addEventListener: () => {}, createElement: fauxElement, createElementNS: fauxElement,
            body: { appendChild() {}, removeChild() {} }
        },
        navigator: {}
    });
    carte = win.planificationCarte;
});

const P = [
    { id: 'p1', titre: 'Analyse fictive 1', type: 'travail' },
    { id: 'p2', titre: 'Artefact fictif', type: 'artefact-portfolio' },
    { id: 'p3', titre: 'Portfolio fictif', type: 'portfolio' },
    { id: 'p4', titre: 'Évaluation terminale fictive', type: 'terminale' }
];
const BLOCS = [{ id: 'planif-7', titre: 'Rétroaction formative', lecon: 'Séance 1' }, { id: 'planif-9', titre: '', lecon: '' }];

describe('#425 D — le constat, fonction pure', () => {
    it('une production que désigne un bloc Évaluation n\'est pas nommée ; les autres le sont, dans leur ordre', () => {
        const c = carte.ceQueLaCarteNeReliePas(P, { p1: true }, []);
        expect(c.productions.map((p) => p.id)).toEqual(['p2', 'p4']);
    });
    it('le portfolio (conteneur) n\'est jamais compté ; ses artefacts le sont', () => {
        const c = carte.ceQueLaCarteNeReliePas(P, {}, []);
        expect(c.productions.map((p) => p.id)).toEqual(['p1', 'p2', 'p4']);
    });
    it('tout désigné, aucun bloc orphelin : rien à dire, et le HTML est vide', () => {
        const c = carte.ceQueLaCarteNeReliePas(P, { p1: true, p2: true, p4: true }, []);
        expect(c).toEqual({ productions: [], blocs: [] });
        expect(carte.constatCarteHTML(c, false)).toBe('');
        expect(carte.constatCarteHTML(c, true)).toBe('');
    });
    it('les blocs Évaluation sans production sont rendus tels quels', () => {
        expect(carte.ceQueLaCarteNeReliePas([], {}, BLOCS).blocs).toEqual(BLOCS);
    });
});

describe('#425 D — ce que la ligne dit', () => {
    const plat = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    it('repliée : les deux comptes, accordés, et « Voir »', () => {
        const html = carte.constatCarteHTML(carte.ceQueLaCarteNeReliePas(P, { p1: true }, BLOCS), false);
        expect(plat(html)).toBe('Ce que la carte ne relie pas : 2 productions sans bloc Évaluation 2 blocs Évaluation sans production Voir');
        expect(html).toContain('aria-expanded="false"');
        expect(html).not.toContain('class="planif-constat-detail"');
    });
    it('au singulier, et un compte nul ne s\'écrit pas', () => {
        const html = carte.constatCarteHTML(carte.ceQueLaCarteNeReliePas(P, { p1: true, p2: true }, []), false);
        expect(plat(html)).toBe('Ce que la carte ne relie pas : 1 production sans bloc Évaluation Voir');
        const b = carte.constatCarteHTML(carte.ceQueLaCarteNeReliePas([], {}, BLOCS.slice(0, 1)), false);
        expect(plat(b)).toBe('Ce que la carte ne relie pas : 1 bloc Évaluation sans production Voir');
    });
    it('dépliée : les deux listes, la séance du bloc, la note, « Masquer » ; une liste vide n\'a pas de titre', () => {
        const html = carte.constatCarteHTML(carte.ceQueLaCarteNeReliePas(P, { p1: true }, BLOCS), true);
        const t = plat(html);
        expect(t).toContain('Masquer');
        expect(t).toContain('Productions du cours qu’aucun bloc Évaluation ne désigne Artefact fictif Évaluation terminale fictive');
        expect(t).toContain('Blocs Évaluation sans production Rétroaction formative (Séance 1) Évaluation sans titre');
        expect(t).toContain('Un constat, pas une erreur : une production peut rester hors de la carte par choix. Pour relier un bloc, ouvre-le dans l’Inspecteur et choisis sa production.');
        expect(html).toContain('aria-expanded="true"');
        const sansBloc = carte.constatCarteHTML(carte.ceQueLaCarteNeReliePas(P, {}, []), true);
        expect(sansBloc).not.toContain(carte.MOTS_CONSTAT_CARTE.titreBlocs);
    });
    it('une séance dont le titre porte déjà une parenthèse suit une virgule, sans parenthèses doublées', () => {
        const html = carte.constatCarteHTML(carte.ceQueLaCarteNeReliePas([], {}, [{ id: 'planif-2', titre: 'Bilan', lecon: 'Séance 1 (2 périodes)' }]), true);
        expect(plat(html)).toContain('Bilan , Séance 1 (2 périodes)');
        expect(html).toContain('</button>, Séance 1 (2 périodes)</li>');
    });
    it('chaque bloc nommé est un bouton qui mène à lui, sans handler en ligne', () => {
        const html = carte.constatCarteHTML(carte.ceQueLaCarteNeReliePas([], {}, BLOCS), true);
        expect(html).toContain('data-action="planificationCarte.ouvrirBlocDuConstat" data-param="planif-7"');
        expect(html).toContain('data-action="planificationCarte.basculerConstat"');
        expect(html).not.toMatch(/\son[a-z]+=/);
    });
    it('les titres, texte libre, sont échappés', () => {
        const html = carte.constatCarteHTML(carte.ceQueLaCarteNeReliePas(
            [{ id: 'x', titre: '<img src=x onerror=1>', type: 'travail' }], {},
            [{ id: 'planif-1', titre: '<b>gras</b>', lecon: '<i>séance</i>' }]), true);
        expect(html).not.toContain('<img');
        expect(html).not.toContain('<b>gras');
        expect(html).not.toContain('<i>séance');
        expect(html).toContain('&lt;img src=x onerror=1&gt;');
    });
    it('aucun emoji dans les mots du constat', () => {
        expect(JSON.stringify(carte.MOTS_CONSTAT_CARTE)).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
    });
});

describe('#425 D — la source : où le constat lit et quand il se dessine', () => {
    const src = fs.readFileSync(path.join(RACINE, 'js/planification-carte.js'), 'utf8');
    const corps = (nom) => {
        const i = src.indexOf('function ' + nom + '(');
        expect(i, nom).toBeGreaterThan(-1);
        return src.slice(i, src.indexOf('\n}\n', i));
    };
    it('il lit les cartes du cours par `idsCartesDuCours`, jamais toutes les cartes de l\'index', () => {
        const f = corps('lireConstatCarte');
        expect(f).toContain('idsCartesDuCours(pd, coursId)');
        expect(f).not.toContain('index.cartes');
        expect(f, 'les productions d\'un autre cours ne comptent pas').toContain('!coursId || !p.coursId || p.coursId === coursId');
    });
    it('il n\'écrit rien : ni stockage ni sauvegarde', () => {
        const f = corps('lireConstatCarte') + corps('rendreConstatCarte') + corps('basculerConstat');
        expect(f).not.toMatch(/setSync|sauvegarder\(|sauvegarderCarte|localStorage/);
    });
    it('il se redessine avec la chaîne, à chaque écriture de la carte', () => {
        expect(corps('rendreChaineCarte')).toContain('rendreConstatCarte();');
    });
    it('son hôte est sous la chaîne, masqué au départ', () => {
        const html = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
        const i = html.indexOf('<nav id="planif-chaine"');
        const j = html.indexOf('<div id="planif-constat" class="planif-constat u-hide"');
        const k = html.indexOf('<div id="planif-zone-wrapper">');
        expect(i).toBeGreaterThan(-1);
        expect(j).toBeGreaterThan(i);
        expect(k).toBeGreaterThan(j);
    });
});
