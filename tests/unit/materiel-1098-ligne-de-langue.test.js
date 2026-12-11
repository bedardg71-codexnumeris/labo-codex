/**
 * #1098 — UNE LIGNE DE CALCUL DE LA LANGUE, PROPOSÉE COMME CRITÈRE ALGORITHMIQUE (décision de Grégoire, 9 déc. 2026,
 * 18 h 16) : « dans Conception › Mon matériel, une ligne de calcul de la langue collée (erreurs, mots, facteur) est
 * PROPOSÉE comme critère algorithmique, avec les nombres lus ; rien n'est créé sans le geste de l'utilisateur, qui peut
 * l'accepter ou la renvoyer à « À classer ». » « À classer » est parti avec l'ancien assistant (19 oct.) : son pendant
 * dans la dissection est « À ignorer », que toute autre étiquette remplace.
 *
 *   R — la RECONNAISSANCE : les deux lignes des grilles de référence de l'étape 5b (« Nombre d'erreurs : ___ ; nombre de
 *       mots : ___ », « Langue : erreurs ___ / mots ___ ») et une ligne chiffrée ; un descripteur (« moins de 5 erreurs
 *       par 100 mots ») n'en est pas une ; les nombres lus, rien d'inventé.
 *   P — la PROPOSITION : seulement pour une partie sans étiquette ; acceptée ou laissée de côté, elle n'est plus proposée.
 *   G — le GESTE : sans l'étiquette, aucun critère ; avec elle, un critère algorithmique (le calcul « penalite_normalisee »,
 *       le facteur lu, les noms « erreur » et « mot »), en points comme en niveaux ; « À ignorer » ne crée rien.
 *
 * Grilles FICTIVES.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';

const fenetreDom = new JSDOM('<!doctype html><html><body></body></html>').window;

let D, A, F;
beforeAll(() => {
    const w = chargerScript('js/materiel-lecture.js', { DOMParser: fenetreDom.DOMParser });
    chargerScript('js/materiel-assistant.js', {}, w);
    chargerScript('js/materiel-dissection-lecture.js', { DOMParser: fenetreDom.DOMParser }, w);
    chargerScript('js/bareme.js', {}, w);
    D = w.materielDissectionLecture; A = w.materielAssistant;
    F = chargerScript('js/evaluation-formules.js', {}).formulesAlgo;
});

let compteur = 0;
const ctx = () => ({ id: (pre) => pre + (++compteur), maintenant: '2026-12-10T05:00:00.000Z' });

const GRILLE = [
    ['Texte argumentatif (fictif)', 'titre'],
    ['Thèse', 'critere'], ['/ 20', 'ponderation'],
    ['Thèse claire', 'descripteur'], ['15-20', 'points'],
    ['Thèse floue', 'descripteur'], ['0-14', 'points'],
    ['Langue : (erreurs ÷ mots) × 100, sur 10', null],
    ['Total : / 30', 'total']
];

function doc(lignes) { return D.docDepuisPressePapiers({ texte: lignes.map((l) => l[0]).join('\n') }); }
function liensDe(d, lignes, surcharge) {
    const ordre = D.morceaux(d).ordre, l = {};
    ordre.forEach((id, i) => { const t = (surcharge && surcharge[i] !== undefined) ? surcharge[i] : lignes[i][1]; if (t) l[id] = t; });
    return l;
}
const idDeLaLangue = (d) => D.morceaux(d).ordre[7];

describe('#1098 · R — ce qui se lit comme une ligne de calcul de la langue', () => {
    it('R.a les deux lignes des grilles de référence (étape 5b), sans nombre : reconnues, rien d’inventé', () => {
        expect(D.ligneDeLangue('Nombre d’erreurs : ___ ; nombre de mots : ___')).toEqual({ facteur: null, ponderation: null });
        expect(D.ligneDeLangue('Langue : erreurs ___ / mots ___')).toEqual({ facteur: null, ponderation: null });
    });
    it('R.b une ligne chiffrée : le facteur après « × », la pondération après « sur » ou « / »', () => {
        expect(D.ligneDeLangue('Langue : (erreurs ÷ mots) × 100, sur 10')).toEqual({ facteur: 100, ponderation: 10 });
        expect(D.ligneDeLangue('Français / 15 : fautes / mots x 500')).toEqual({ facteur: 500, ponderation: 15 });
    });
    it('R.c un descripteur de langue, une phrase, une ligne sans mots : pas une ligne de calcul', () => {
        expect(D.ligneDeLangue('Moins de 5 erreurs par 100 mots')).toBeNull();
        expect(D.ligneDeLangue('Peu d’erreurs ; le choix des mots est juste')).toBeNull();
        expect(D.ligneDeLangue('Nombre d’erreurs : ___')).toBeNull();
        expect(D.ligneDeLangue('')).toBeNull();
    });
    it('R.d le nom du critère : ce qui précède le deux-points, sinon « Langue »', () => {
        expect(D.nomDeLangue('Langue : erreurs ___ / mots ___')).toBe('Langue');
        expect(D.nomDeLangue('Français écrit : erreurs ___ / mots ___')).toBe('Français écrit');
        expect(D.nomDeLangue('Nombre d’erreurs : ___ ; nombre de mots : ___')).toBe('Langue');
    });
});

describe('#1098 · P — la proposition', () => {
    it('P.a une partie sans étiquette est proposée, avec ses nombres', () => {
        const d = doc(GRILLE);
        const p = D.propositionsLangue(d, liensDe(d, GRILLE));
        expect(p).toEqual([{ id: idDeLaLangue(d), t: GRILLE[7][0], lu: { facteur: 100, ponderation: 10 } }]);
    });
    it('P.b acceptée, laissée de côté ou étiquetée autrement : elle n’est plus proposée', () => {
        const d = doc(GRILLE);
        ['langue', 'ignorer', 'description'].forEach((t) => {
            expect(D.propositionsLangue(d, liensDe(d, GRILLE, { 7: t }))).toEqual([]);
        });
    });
    it('P.c l’étiquette « Calcul de la langue » est dans la légende, groupe « Les critères »', () => {
        expect(D.TYPE.langue).toMatchObject({ nom: 'Calcul de la langue', groupe: 'Les critères' });
    });
});

describe('#1098 · G — rien sans le geste ; avec lui, un critère algorithmique', () => {
    it('G.a sans étiquette (proposée seulement), la grille n’a qu’un critère : rien n’est créé de la ligne', () => {
        const d = doc(GRILLE);
        const R = D.comprendre(d, liensDe(d, GRILLE));
        expect(R.criteres.map((c) => c.nom)).toEqual(['Thèse']);
    });
    it('G.b « À ignorer » : rien non plus', () => {
        const d = doc(GRILLE);
        expect(D.comprendre(d, liensDe(d, GRILLE, { 7: 'ignorer' })).criteres).toHaveLength(1);
    });
    it('G.c acceptée, en points : un critère algorithmique, son calcul, le facteur et la pondération lus, ses deux noms', () => {
        const d = doc(GRILLE);
        const R = D.comprendre(d, liensDe(d, GRILLE, { 7: 'langue' }));
        expect(R.criteres.map((c) => [c.nom, c.pond])).toEqual([['Thèse', 20], ['Langue', 10]]);
        expect(D.bilan(R).totalOk).toBe(true);
        const c = D.creation(R, {});
        expect(c.raisons).toEqual([]);
        const g = A.construire(c.modele, ctx()).grille;
        const [these, langue] = g.criteres;
        expect(these.type).toBe('analytique');
        expect(langue).toMatchObject({ nom: 'Langue', type: 'algorithmique', ponderation: 10, modeleFormule: 'penalite_normalisee',
            paramsFormule: { facteurNormalisation: 100 }, facteurNormalisation: 100,
            noms: { erreurs: { singulier: 'erreur', pluriel: 'erreurs' }, mots: { singulier: 'mot', pluriel: 'mots' } } });
        expect(langue.bareme).toBeUndefined();
        expect(langue.descripteurs).toBeUndefined();
        // Le registre lit ce que la ligne disait : 10 − 3 ÷ 300 × 100 = 9.
        const f = F.normaliser(langue);
        expect(f.modeleId).toBe('penalite_normalisee');
        expect(f.params.facteurNormalisation).toBe(100);
    });
    it('G.d sans facteur écrit, aucun n’est inventé : le calcul garde son départ', () => {
        const lignes = GRILLE.map((l, i) => (i === 7 ? ['Langue : erreurs ___ / mots ___', 'langue'] : l));
        const d = doc(lignes);
        const g = A.construire(D.creation(D.comprendre(d, liensDe(d, lignes)), {}).modele, ctx()).grille;
        expect(g.criteres[1].type).toBe('algorithmique');
        expect(g.criteres[1].paramsFormule).toBeUndefined();
        expect(g.criteres[1].ponderation).toBeNull();          // à compléter, comme tout critère sans pondération (lot 9)
        expect(g.criteres[1].ponderationACompleter).toBe(true);
    });
    it('G.e en niveaux (« les deux », choix « niveaux ») : le critère de la langue reste algorithmique', () => {
        const lignes = [['Grille fictive', 'titre'], ['Fort', 'niveau'], ['Faible', 'niveau'], ['Idées', 'critere'], ['/ 20', 'ponderation'],
            ['Riches', 'descripteur'], ['15-20', 'points'], ['Pauvres', 'descripteur'], ['0-14', 'points'], ['Langue : erreurs ___ / mots ___ × 100 / 10', 'langue']];
        const d = doc(lignes);
        const R = D.comprendre(d, liensDe(d, lignes));
        const valeurs = {};
        D.clesNiveaux(R).forEach((k, i) => { valeurs[k] = { min: i ? '0' : '60', max: i ? '59' : '100', note: i ? '30' : '80' }; });
        const c = D.creation(R, {}, undefined, { compte: 'niveaux', valeurs });
        expect(c.raisons).toEqual([]);
        const o = A.construire(c.modele, ctx());
        expect(o.echelle).not.toBeNull();
        expect(o.grille.criteres.map((x) => x.type)).toEqual(['holistique', 'algorithmique']);
        expect(o.grille.criteres[1]).toMatchObject({ ponderation: 10, paramsFormule: { facteurNormalisation: 100 } });
        expect(o.grille.criteres[1].descripteurs).toBeUndefined();
    });
});
