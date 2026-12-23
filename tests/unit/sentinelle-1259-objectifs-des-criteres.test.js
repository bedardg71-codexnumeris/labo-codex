/**
 * #1259, lot A de la 1.287 (23 déc. 2026) — UN CRITÈRE DE GRILLE RELIÉ À UN OBJECTIF.
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-22-reperer-et-accompagner.md (A1 à A5).
 * Décisions de Grégoire : 10 déc. (carte ou devis ; un critère relié à deux objectifs compte dans chacun) ;
 * 22 déc., 21 h 39 (QE1 : dans une production, le niveau le plus bas).
 *
 *   cd tests && npx vitest run unit/sentinelle-1259-objectifs-des-criteres.test.js
 *
 * VERROUILLÉ ICI, sur les modules RÉELS :
 *   R — la règle « critère → ce qu'on suit » (js/pratiques/objectifs-des-criteres.js) ;
 *   O — l'objet suivi : un objet par objectif, QE1, deux échelles, SOLO, « Aucun », observations ;
 *   C — les calculs du profil : l'IPB (une série par clé suivie), les moyennes, les barres ;
 *   T — LE TÉMOIN : sans aucun lien, chaque lecteur rend ce qu'il rendait ;
 *   D — le devis : un identifiant par élément, qui suit l'élément ;
 *   P — le partage : seuls les liens vers un devis partent.
 *
 * JOURNAL DES BREAK-TESTS (23 déc. 2026) — chaque mutation est posée dans le code, le banc rougit, elle est retirée :
 *   BT1 objet-suivi.js : `lu.rang < plusBas.lu.rang` devenu `>` (le plus haut)            → O2, O3 rouges
 *   BT2 objectifs-des-criteres.js : `_critereDans` lit la première grille venue           → R4 et O8 rouges
 *   BT3 objectifs-des-criteres.js : `BLOCS_ADMIS.indexOf(noeud.type) !== -1` retiré       → R5 rouge
 *   BT4 profil-etudiant-calculs.js : `_lectureDuCritereIPB` sans le refus du critère relié → C1 et C2 rouges
 *   BT5 devis-lecture.js : `memeContenu` garde les ids                                    → D4 rouge
 *   BT6 partage-format.js : le filtre des liens retiré de `projeterEntite`                → P1 rouge
 * Le lien qui survit à une correction du devis (même jour) :
 *   BT7 devis-lecture.js : `ranger` sans `reprendreLesIds` (le code d'avant)              → D6 à D9 rouges
 *   BT8 devis-lecture.js : la passe `aUneCoquillePres` retirée                            → D6, D8, D9 rouges
 *   BT9 devis-lecture.js : les ids du devis remplacé redeviennent libres                  → D7 rouge
 *   BT10 devis-lecture.js : tout mot peut différer                                        → D7 rouge
 *   BT11 devis-lecture.js : deux candidats à une coquille près, pris dans l'ordre         → D7 rouge
 *   BT12 objectifs-des-criteres.js : pas de repli sur le libellé, puis pas de dédoublage  → R8 rouge (deux mutations)
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerPredicatsCopie } from './_helpers/predicats-copie.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const clone = (x) => JSON.parse(JSON.stringify(x));
const r3 = (x) => Math.round(x * 1000) / 1000;

/** `cleCritere`, tirée du code RÉEL (profil-etudiant-helpers.js). */
const cleCritere = (() => {
    const source = lire('js/profil-etudiant-helpers.js');
    const i = source.indexOf('function cleCritere(nom) {');
    const j = source.indexOf('\n}\n', i);
    if (i === -1 || j === -1) throw new Error('cleCritere a bougé dans profil-etudiant-helpers.js');
    return new Function(source.substring(i, j + 2) + '\nreturn cleCritere;')();
})();

const DA = '2300001';
const IDME = { id: 'E-IDME', nom: 'IDME', seuilSuffisance: 'D', seuilMaitrise: 'M', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 64, valeurCalcul: 40 }, { code: 'D', nom: 'En développement', min: 65, max: 74, valeurCalcul: 65 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 75 }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 100 }] };
// Une autre échelle, où « D » est le PLUS HAUT niveau.
const ABCD = { id: 'E-ABCD', nom: 'ABCD', seuilSuffisance: 'B', seuilMaitrise: 'C', niveaux: [
    { code: 'A', nom: 'Amorcé', min: 0, max: 49, valeurCalcul: 40 }, { code: 'B', nom: 'Base', min: 50, max: 69, valeurCalcul: 60 },
    { code: 'C', nom: 'Compétent', min: 70, max: 84, valeurCalcul: 80 }, { code: 'D', nom: 'Distingué', min: 85, max: 100, valeurCalcul: 95 }] };

// La carte d'alignement du trimestre et le devis rangé : les deux endroits où vit un objectif.
const CARTES = () => ({ carte_1: { noeuds: [
    { id: 'n_comp', type: 'competence', titre: 'Analyser un texte littéraire' },
    { id: 'n_idee', type: 'idee-maitresse', titre: 'Un texte se lit par ses procédés' },
    { id: 'n_lecon', type: 'lecon', titre: 'Leçon 3' }] } });
const DEVIS = () => ([{ code: '4EF0', elements: [
    { id: 'EL_a', texte: 'Formuler une interprétation', criteres: ['Pertinence de la thèse'] },
    { id: 'EL_b', texte: 'Rédiger et réviser', criteres: [] }] }]);
const VERS_COMP = { source: 'carte', carteId: 'carte_1', noeudId: 'n_comp', texte: 'Analyser un texte littéraire' };
const VERS_IDEE = { source: 'carte', carteId: 'carte_1', noeudId: 'n_idee', texte: 'Un texte se lit par ses procédés' };
const VERS_ELEMENT = { source: 'devis', codeDevis: '4EF0', elementId: 'EL_a', texte: 'Formuler une interprétation' };
const CLE_COMP = 'OBJ:carte:carte_1:n_comp';
const CLE_IDEE = 'OBJ:carte:carte_1:n_idee';
const CLE_ELEMENT = 'OBJ:devis:4EF0:EL_a';

/**
 * LE BANC PRINCIPAL DE LA CONSIGNE : deux grilles sans aucun nom commun. « Thèse » (première production) et
 * « Interprétation » (troisième) visent la même compétence ; « Plan » et « Organisation » ne sont reliés à rien.
 */
function grilles(relie = true) {
    const o = (liens) => (relie ? { objectifs: clone(liens) } : {});
    return [
        { id: 'G-1', nom: 'Analyse 1', criteres: [
            Object.assign({ id: 'c11', nom: 'Thèse', ponderation: 60, niveauSOLO: 'multistructurel' }, o([VERS_COMP])),
            { id: 'c12', nom: 'Plan', ponderation: 40, niveauSOLO: 'multistructurel' }] },
        { id: 'G-3', nom: 'Dissertation', criteres: [
            Object.assign({ id: 'c31', nom: 'Interprétation', ponderation: 70, niveauSOLO: 'multistructurel' }, o([VERS_COMP])),
            { id: 'c32', nom: 'Organisation', ponderation: 30, niveauSOLO: 'multistructurel' }] }
    ];
}
const PRODUCTIONS = [
    { id: 'P1', titre: 'Analyse 1', type: 'travail', ponderation: 30, grilleId: 'G-1', dateEcheance: '2026-09-15' },
    { id: 'P2', titre: 'Analyse 2', type: 'travail', ponderation: 30, grilleId: 'G-1', dateEcheance: '2026-10-15' },
    { id: 'P3', titre: 'Dissertation', type: 'travail', ponderation: 40, grilleId: 'G-3', dateEcheance: '2026-11-15' }];
const NOMS = { 'G-1': [['c11', 'Thèse'], ['c12', 'Plan']], 'G-3': [['c31', 'Interprétation'], ['c32', 'Organisation']] };
function copie(id, productionId, date, codes, plus) {
    const grilleId = PRODUCTIONS.find(p => p.id === productionId).grilleId;
    return Object.assign({ id, etudiantDA: DA, productionId, grilleId, echelleId: 'E-IDME', dateEvaluation: date, noteFinale: 70, niveauFinal: 'D',
        ponderationCouverte: 100, verrouillee: true, retroactionFinale: 'Rétroaction.',
        criteres: NOMS[grilleId].map(([critereId, critereNom], i) => ({ critereId, critereNom, niveauSelectionne: codes[i] })) }, plus || {});
}
const TROIS = (codes) => [
    copie('C1', 'P1', '2026-09-20T12:00:00.000Z', codes[0]),
    copie('C2', 'P2', '2026-10-20T12:00:00.000Z', codes[1]),
    copie('C3', 'P3', '2026-11-20T12:00:00.000Z', codes[2])];

/* ------------------------------------------------------------------ les modules purs */

function monterPurs() {
    const f = fonctionsDeLEchelle();
    const win = { cleCritere, ordonnerNiveauxParPlage: f.ordonnerNiveauxParPlage, valeurNumeriqueDuNiveau: f.valeurNumeriqueDuNiveau };
    const globaux = { ordonnerNiveauxParPlage: f.ordonnerNiveauxParPlage, valeurNumeriqueDuNiveau: f.valeurNumeriqueDuNiveau, cleCritere };
    chargerScript('js/pratiques/inscriptions-cibles.js', globaux, win);
    chargerScript('js/pratiques/criteres-du-cours.js', globaux, win);
    chargerScript('js/pratiques/note-cibles.js', globaux, win);
    chargerScript('js/pratiques/objectifs-des-criteres.js', globaux, win);
    chargerScript('js/pratiques/objet-suivi.js', globaux, win);
    return win;
}
const echelleDe = (id) => [IDME, ABCD].find(e => e.id === id) || null;
const SURVEILLE = (c) => !!c && c.niveauSOLO !== 'aucun';

function lireSuivi(win, lesGrilles, evaluations, plus = {}) {
    const productions = plus.productions || PRODUCTIONS;
    const correspondance = win.ObjectifsDesCriteres.creer({ grilles: lesGrilles, productions, cartes: plus.cartes || CARTES(), devis: plus.devis || DEVIS() });
    const duCours = win.CriteresDuCours.lister({ productions, grilles: lesGrilles, evaluations });
    const criteres = win.ObjectifsDesCriteres.listerSuivis({ criteres: duCours, correspondance, productions, grilles: lesGrilles, evaluations });
    return win.ObjetSuivi.lire(Object.assign({ da: DA, criteres, evaluations, productions, grilles: lesGrilles, echelleDe, estSurveille: SURVEILLE, correspondance }, plus.lecture || {}));
}
const ids = (lecture) => lecture.objets.map(o => o.id);
const objet = (lecture, id) => lecture.objets.find(o => o.id === id);

describe('R · la règle « critère d’une grille → ce qu’on suit »', () => {
    const { ObjectifsDesCriteres: O } = monterPurs();

    it('R1 la clé d’un objectif ne peut pas se confondre avec un nom de critère (préfixe réservé)', () => {
        expect(O.cleObjectif(VERS_COMP)).toBe(CLE_COMP);
        expect(O.cleObjectif(VERS_ELEMENT)).toBe(CLE_ELEMENT);
        // `cleCritere` ne rend que des minuscules : un critère nommé comme une clé d'objectif n'en est pas une.
        expect(cleCritere(CLE_COMP)).not.toBe(CLE_COMP);
        expect(O.estCleObjectif(cleCritere(CLE_COMP))).toBe(false);
        expect(O.estCleObjectif(CLE_ELEMENT)).toBe(true);
    });

    it('R2 un lien mal formé n’est pas un lien ; un doublon ne compte qu’une fois', () => {
        for (const mauvais of [null, 'x', [], {}, { source: 'carte', carteId: 'carte_1' }, { source: 'devis', elementId: 'EL_a' }, { source: 'ailleurs', carteId: 'a', noeudId: 'b' }]) {
            expect(O.lienSur(mauvais), JSON.stringify(mauvais)).toBeNull();
        }
        expect(O.liensDuCritere({ nom: 'Thèse', objectifs: [VERS_COMP, clone(VERS_COMP), null, VERS_ELEMENT] }).map(O.cleObjectif)).toEqual([CLE_COMP, CLE_ELEMENT]);
        expect(O.liensDuCritere({ nom: 'Thèse' })).toEqual([]);
    });

    it('R3 sans lien, le critère est suivi par son nom ; relié, par la clé de chaque objectif (deux objectifs : les deux)', () => {
        const g = grilles();
        g[0].criteres[0].objectifs.push(clone(VERS_ELEMENT));
        const corr = O.creer({ grilles: g, productions: PRODUCTIONS, cartes: CARTES(), devis: DEVIS(), cleDe: cleCritere });
        const c1 = copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['D', 'M']);
        expect(corr.suivis(c1, c1.criteres[0]).map(s => s.cle)).toEqual([CLE_COMP, CLE_ELEMENT]);
        expect(corr.suivis(c1, c1.criteres[0])[1].objectif).toMatchObject({ source: 'devis', etiquette: 'Formuler une interprétation' });
        expect(corr.suivis(c1, c1.criteres[1])).toEqual([{ cle: 'plan', objectif: null }]);
    });

    it('R4 le lien se lit dans la grille de la PRODUCTION ÉVALUÉE, par critereId puis par nom égal ; jamais dans une autre grille', () => {
        // « Thèse » est reliée dans G-1 seulement. Une copie de P3 (grille G-3) qui porte un critère « Thèse » n'en hérite pas.
        const g = grilles();
        g[1].criteres.push({ id: 'c33', nom: 'Thèse', ponderation: 0 });
        const corr = O.creer({ grilles: g, productions: PRODUCTIONS, cartes: CARTES(), devis: DEVIS(), cleDe: cleCritere });
        const c3 = copie('C3', 'P3', '2026-11-20T12:00:00.000Z', ['M', 'M']);
        expect(corr.suivis(c3, { critereId: 'c33', critereNom: 'Thèse', niveauSelectionne: 'D' })).toEqual([{ cle: 'these', objectif: null }]);
        // Par nom égal quand l'identifiant ne se retrouve pas (grille dupliquée : ses critères ont de nouveaux ids).
        const c1 = copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['D', 'M']);
        expect(corr.suivis(c1, { critereId: 'ancien-id', critereNom: 'THESE', niveauSelectionne: 'D' }).map(s => s.cle)).toEqual([CLE_COMP]);
        // L'identifiant prime sur le nom : un critère renommé dans la grille garde son lien pour ses copies.
        expect(corr.suivis(c1, { critereId: 'c11', critereNom: 'Ancien nom', niveauSelectionne: 'D' }).map(s => s.cle)).toEqual([CLE_COMP]);
        // Copie sans `grilleId` : la grille de sa production.
        const sansGrille = Object.assign(clone(c1), { grilleId: '' });
        expect(corr.suivis(sansGrille, sansGrille.criteres[0]).map(s => s.cle)).toEqual([CLE_COMP]);
    });

    it('R5 objectif introuvable : le critère redevient suivi par son nom, et le lien rompu se nomme', () => {
        const g = grilles();
        const cas = {
            'bloc supprimé de la carte': { cartes: { carte_1: { noeuds: [] } } },
            'carte supprimée': { cartes: {} },
            'bloc devenu une leçon (type non admis)': { cartes: { carte_1: { noeuds: [{ id: 'n_comp', type: 'lecon', titre: 'x' }] } } }
        };
        for (const [nom, pieces] of Object.entries(cas)) {
            const corr = O.creer({ grilles: g, productions: PRODUCTIONS, cartes: pieces.cartes, devis: DEVIS(), cleDe: cleCritere });
            const c1 = copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['D', 'M']);
            expect(corr.suivis(c1, c1.criteres[0]), nom).toEqual([{ cle: 'these', objectif: null }]);
            expect(corr.liensRompus(g[0].criteres[0]).map(l => l.texte), nom).toEqual(['Analyser un texte littéraire']);
        }
        // Le libellé montré est celui d'AUJOURD'HUI ; `texte` n'est que le secours.
        const renomme = CARTES(); renomme.carte_1.noeuds[0].titre = 'Analyser et interpréter';
        const corr = O.creer({ grilles: g, productions: PRODUCTIONS, cartes: renomme, devis: DEVIS(), cleDe: cleCritere });
        expect(corr.suivisDuCritere(g[0].criteres[0])[0].objectif.etiquette).toBe('Analyser et interpréter');
        expect(corr.liensRompus(g[0].criteres[0])).toEqual([]);
    });

    it('R6 devis : élément retiré ou devis absent, le lien est rompu ; jamais retrouvé par son rang', () => {
        const g = [{ id: 'G-1', criteres: [{ id: 'c11', nom: 'Thèse', objectifs: [clone(VERS_ELEMENT)] }] }];
        const c1 = copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['D', 'M']);
        const suivi = (devis) => O.creer({ grilles: g, productions: PRODUCTIONS, cartes: {}, devis, cleDe: cleCritere }).suivis(c1, c1.criteres[0]).map(s => s.cle);
        expect(suivi(DEVIS())).toEqual([CLE_ELEMENT]);
        const deplace = DEVIS(); deplace[0].elements.reverse();
        expect(suivi(deplace)).toEqual([CLE_ELEMENT]);                       // déplacé : l'identifiant le suit
        const retire = DEVIS(); retire[0].elements.shift();
        expect(suivi(retire)).toEqual(['these']);                            // retiré : suivi par son nom
        expect(suivi([])).toEqual(['these']);
        const autreTexte = DEVIS(); autreTexte[0].elements.forEach((el, i) => { delete el.id; el.texte = 'Autre élément ' + i; });
        expect(suivi(autreTexte)).toEqual(['these']);
    });

    it('R8 devis : sans son identifiant, l’élément se retrouve par le libellé du lien, s’il n’en désigne qu’un', () => {
        const critere = (...liens) => [{ id: 'G-1', criteres: [{ id: 'c11', nom: 'Thèse', objectifs: liens.map(clone) }] }];
        const c1 = copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['D', 'M']);
        const suivi = (devis, ...liens) => O.creer({ grilles: critere(...liens), productions: PRODUCTIONS, cartes: {}, devis, cleDe: cleCritere }).suivis(c1, c1.criteres[0]).map(s => s.cle);
        // Le devis d'un·e collègue, rangé avec un autre id ; accents, casse et point final ne comptent pas.
        const ailleurs = DEVIS(); ailleurs[0].elements[0].id = 'EL_z'; ailleurs[0].elements[0].texte = 'FORMULER une interpretation.';
        expect(suivi(ailleurs, VERS_ELEMENT)).toEqual(['OBJ:devis:4EF0:EL_z']);
        expect(suivi(ailleurs, VERS_ELEMENT, { ...VERS_ELEMENT, elementId: 'EL_z' })).toEqual(['OBJ:devis:4EF0:EL_z']);   // un seul objectif
        // Un devis d'avant, sans aucun id.
        const sansIds = DEVIS(); sansIds[0].elements.forEach(el => { delete el.id; });
        expect(suivi(sansIds, VERS_ELEMENT)).toEqual([CLE_ELEMENT]);
        // Deux éléments du même texte : on ne choisit pas. Un lien sans libellé non plus.
        const deux = clone(ailleurs); deux[0].elements.push({ id: 'EL_y', texte: 'Formuler une interprétation', criteres: [] });
        expect(suivi(deux, VERS_ELEMENT)).toEqual(['these']);
        expect(suivi(ailleurs, { ...VERS_ELEMENT, texte: '' })).toEqual(['these']);
        // L'identifiant prime sur le libellé.
        const croise = DEVIS(); croise[0].elements[0].texte = 'Interpréter'; croise[0].elements.push({ id: 'EL_y', texte: 'Formuler une interprétation', criteres: [] });
        expect(suivi(croise, VERS_ELEMENT)).toEqual([CLE_ELEMENT]);
    });

    it('R7 aucune grille reliée : la correspondance le dit, et la liste suivie est celle des critères, telle quelle', () => {
        const corr = O.creer({ grilles: grilles(false), productions: PRODUCTIONS, cartes: CARTES(), devis: DEVIS(), cleDe: cleCritere });
        expect(corr.aDesLiens).toBe(false);
        const criteres = [{ id: 'these', etiquette: 'Thèse', criteres: [] }];
        expect(O.listerSuivis({ criteres, correspondance: corr, productions: PRODUCTIONS, grilles: grilles(false), evaluations: [] })).toEqual(criteres);
        expect(O.listerSuivis({ criteres, correspondance: null })).toEqual(criteres);
    });
});

describe('O · l’objet suivi : un objet par objectif, plus un par critère sans lien', () => {
    it('O1 BANC PRINCIPAL — deux grilles sans nom commun. Avant : quatre critères séparés. Après : un objectif et deux critères', () => {
        const win = monterPurs();
        const evaluations = TROIS([['D', 'M'], ['D', 'M'], ['I', 'M']]);
        const avant = lireSuivi(win, grilles(false), evaluations);
        expect(ids(avant).sort()).toEqual(['interpretation', 'organisation', 'plan', 'these']);
        expect(objet(avant, 'interpretation').traces.copies).toBe(1);

        const apres = lireSuivi(win, grilles(true), evaluations);
        expect(ids(apres).sort()).toEqual([CLE_COMP, 'organisation', 'plan'].sort());
        const o = objet(apres, CLE_COMP);
        expect(o.nom).toBe('Analyser un texte littéraire');
        expect(o.traces.copies).toBe(3);                                    // les trois productions nourrissent l'objectif
        expect(o.retenu).toMatchObject({ code: 'I', productionId: 'P3', evaluationId: 'C3' });   // la plus récente
        expect(o.etat).toBe('defi');
        expect(o.objectif).toMatchObject({ cle: CLE_COMP, source: 'carte', type: 'competence' });
        // Les critères qui l'ont nourri, chacun à son dernier niveau lu ; celui de la production retenue est marqué.
        expect(o.criteres.map(c => [c.nom, c.niveau.code, c.etat, c.retenu])).toEqual([['Interprétation', 'I', 'defi', true], ['Thèse', 'D', 'progression', false]]);
        // Les critères sans lien ne changent pas : mêmes objets qu'avant.
        expect(objet(apres, 'plan')).toEqual(objet(avant, 'plan'));
        expect(objet(apres, 'organisation')).toEqual(objet(avant, 'organisation'));
    });

    it('O2 QE1 — deux critères d’une même production sur un même objectif, niveaux différents : le plus bas', () => {
        const win = monterPurs();
        const g = grilles();
        g[0].criteres[1].objectifs = [clone(VERS_COMP)];                     // « Plan » vise aussi la compétence
        const haut = lireSuivi(win, g, [copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['E', 'D'])]);
        expect(objet(haut, CLE_COMP).retenu.code).toBe('D');
        expect(objet(haut, CLE_COMP).etat).toBe('progression');
        const bas = lireSuivi(win, g, [copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['I', 'E'])]);
        expect(objet(bas, CLE_COMP).retenu.code).toBe('I');
        expect(objet(bas, CLE_COMP).etat).toBe('defi');                       // un seul critère faible met l'objectif en défi
        expect(ids(bas)).toEqual([CLE_COMP, 'organisation']);                 // ni « Thèse » ni « Plan » ne sont plus suivis par leur nom
        // Un critère sans niveau ne tire pas l'objectif vers le bas : il ne dit rien.
        const muet = lireSuivi(win, g, [copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['', 'M'])]);
        expect(objet(muet, CLE_COMP).retenu.code).toBe('M');
    });

    it('O3 deux échelles d’une production à l’autre : chaque niveau se compare par rang dans l’échelle de SA production', () => {
        const win = monterPurs();
        const g = grilles();
        g[0].criteres[1].objectifs = [clone(VERS_COMP)];
        g[1].criteres[1].objectifs = [clone(VERS_COMP)];
        // P1 en IDME : Thèse « D » (rang 2), Plan « M » (rang 3) → « D ». P3 en ABCD : « D » y est le PLUS HAUT, « B » le plus bas des deux.
        const evaluations = [
            copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['D', 'M']),
            copie('C3', 'P3', '2026-11-20T12:00:00.000Z', ['D', 'B'], { echelleId: 'E-ABCD' })];
        const o = objet(lireSuivi(win, g, evaluations), CLE_COMP);
        expect(o.retenu).toMatchObject({ code: 'B', nom: 'Base', echelleId: 'E-ABCD', productionId: 'P3' });
        expect(o.etat).toBe('progression');                                  // B : au seuil minimal d'ABCD, sous sa maîtrise (C)
        // Seule la première : « D » d'IDME, en développement.
        const seule = objet(lireSuivi(win, g, evaluations.slice(0, 1)), CLE_COMP);
        expect(seule.retenu).toMatchObject({ code: 'D', nom: 'En développement', echelleId: 'E-IDME' });
    });

    it('O4 un critère relié à deux objectifs compte en entier dans chacun', () => {
        const win = monterPurs();
        const g = grilles();
        g[0].criteres[0].objectifs = [clone(VERS_COMP), clone(VERS_IDEE)];
        const lecture = lireSuivi(win, g, [copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['I', 'M'])]);
        expect(objet(lecture, CLE_COMP).retenu.code).toBe('I');
        expect(objet(lecture, CLE_IDEE).retenu.code).toBe('I');
        expect(objet(lecture, CLE_IDEE).nom).toBe('Un texte se lit par ses procédés');
        expect(objet(lecture, 'these')).toBeUndefined();
    });

    it('O5 SOLO : l’objectif est une fondation dès qu’un de ses critères l’est ; sa pondération est la plus forte', () => {
        const win = monterPurs();
        const g = grilles();
        g[0].criteres[0].niveauSOLO = 'relationnel';
        g[1].criteres[0].niveauSOLO = 'relationnel';
        const evaluations = TROIS([['D', 'M'], ['D', 'M'], ['I', 'M']]);
        expect(objet(lireSuivi(win, g, evaluations), CLE_COMP)).toMatchObject({ niveauSOLO: 'relationnel', ponderation: 70 });
        g[0].criteres[0].niveauSOLO = 'multistructurel';
        expect(objet(lireSuivi(win, g, evaluations), CLE_COMP)).toMatchObject({ niveauSOLO: 'multistructurel', ponderation: 70 });
    });

    it('O6 #740 — un critère réglé « Aucun » ne nourrit pas le dépistage, même relié', () => {
        const win = monterPurs();
        const { classer } = win.ObjetSuivi;
        // Tous ses critères sont « Aucun » : l'objectif garde sa ligne au profil, le dépistage ne le classe pas.
        const tous = grilles();
        tous[0].criteres[0].niveauSOLO = 'aucun'; tous[1].criteres[0].niveauSOLO = 'aucun';
        const evaluations = TROIS([['D', 'M'], ['D', 'M'], ['I', 'M']]);
        const o = objet(lireSuivi(win, tous, evaluations), CLE_COMP);
        expect(o.horsDepistage).toBe(true);
        expect(classer([o]).defis.map(x => x.id)).toEqual([CLE_COMP]);
        expect(classer([o], { pourDepistage: true }).defis).toEqual([]);
        expect(classer([o], { pourDepistage: true }).sansRepere.map(x => x.id)).toEqual([CLE_COMP]);

        // Une partie seulement : « Interprétation » (P3, « I ») est « Aucun ». Le profil lit « I » ; le dépistage lit
        // l'objectif sans elle, donc « Thèse » à sa dernière production (P2, « D »).
        const partie = grilles();
        partie[1].criteres[0].niveauSOLO = 'aucun';
        const p = objet(lireSuivi(win, partie, evaluations), CLE_COMP);
        expect(p.horsDepistage).toBe(false);
        expect(p.retenu.code).toBe('I');
        expect(p.depistage.retenu).toMatchObject({ code: 'D', productionId: 'P2' });
        expect(classer([p]).defis).toHaveLength(1);
        const pour = classer([p], { pourDepistage: true });
        expect(pour.defis).toEqual([]);
        expect(pour.progression[0].retenu.code).toBe('D');
        expect(p.criteres.find(c => c.nom === 'Interprétation').horsDepistage).toBe(true);
    });

    it('O7 les observations restent rangées sous la clé du critère et se comptent avec l’objectif', () => {
        const win = monterPurs();
        const inscriptions = [
            { id: 'i1', type: 'inscription', da: DA, ensembleId: 'criteres:gc1', cibleId: 'these', date: '2026-12-01', origine: 'observation' },
            { id: 'i2', type: 'inscription', da: DA, ensembleId: 'criteres:gc1', cibleId: 'interpretation', date: '2026-12-05', origine: 'conversation' },
            { id: 'i3', type: 'inscription', da: DA, ensembleId: 'criteres:gc1', cibleId: 'plan', date: '2026-12-06', origine: 'observation' }];
        const lecture = lireSuivi(win, grilles(), TROIS([['D', 'M'], ['D', 'M'], ['I', 'M']]), { lecture: { inscriptions, ensemblesCriteres: ['criteres:gc1'] } });
        const o = objet(lecture, CLE_COMP);
        expect(o.traces).toEqual({ copies: 3, observations: 1, conversations: 1 });
        expect(o.derniere).toBe('2026-12-05');
        expect(o.retenu.code).toBe('I');                                      // une observation ne change jamais le niveau
        expect(objet(lecture, 'plan').traces.observations).toBe(1);
        expect(inscriptions.map(i => i.cibleId)).toEqual(['these', 'interpretation', 'plan']);   // rien n'est réécrit
    });

    it('O8 un critère relié dans une grille et pas dans l’autre garde sa ligne pour les copies de l’autre', () => {
        const win = monterPurs();
        const g = grilles();
        g[1].criteres[0] = { id: 'c31', nom: 'Thèse', ponderation: 70 };   // G-3 porte « Thèse » SANS lien
        const evaluations = [copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['I', 'M']),
            Object.assign(copie('C3', 'P3', '2026-11-20T12:00:00.000Z', ['M', 'M']), { criteres: [{ critereId: 'c31', critereNom: 'Thèse', niveauSelectionne: 'M' }, { critereId: 'c32', critereNom: 'Organisation', niveauSelectionne: 'M' }] })];
        const lecture = lireSuivi(win, g, evaluations);
        expect(objet(lecture, CLE_COMP).retenu).toMatchObject({ code: 'I', productionId: 'P1' });
        expect(objet(lecture, 'these').retenu).toMatchObject({ code: 'M', productionId: 'P3' });
        expect(objet(lecture, 'these').traces.copies).toBe(1);
    });
});

/* ------------------------------------------------------------------ les calculs du profil, sur les fichiers réels */

const MODULES = ['js/interpretation-config.js', 'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/profil-etudiant-sections-affichage.js'];
const EXPORTS = (() => { const n = new Set(); for (const f of MODULES) for (const m of lire(f).matchAll(/^\s*window\.([A-Za-z_$][\w$]*)\s*=/gm)) n.add(m[1]); return [...n]; })();

/** Le profil monté sur un espace de banc : `depistage` est l'id de la grille de dépistage (ou null). */
function monterProfil(evaluations, lesGrilles, { depistage = 'G-1', cartes = CARTES(), devis = DEVIS(), echelles = [IDME, ABCD], solo = true } = {}) {
    const store = { test_evaluationsSauvegardees: clone(evaluations), test_productions: clone(PRODUCTIONS), test_echellesTemplates: clone(echelles),
        test_grillesTemplates: clone(lesGrilles), test_groupeEtudiants: [{ da: DA, nom: 'Banc', prenom: 'Aurore' }], devisMinisteriels: clone(devis) };
    const db = { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync: (k, v) => { store[k] = clone(v); }, get: async () => null, set: async () => {} };
    const cle = (k) => (String(k).startsWith('test_') ? k : 'test_' + k);
    const win = { addEventListener() {}, removeEventListener() {}, obtenirTrimestreId: () => 'test', dateLocaleYMD: () => '2026-12-15',
        planificationDonnees: { lireCartes: () => clone(cartes) } };
    const fwd = (nom) => (...a) => win[nom](...a);
    const globaux = { db, cle, obtenirDonneesSelonMode: (k) => { const kb = String(k).replace(/^test_/, ''); return ('test_' + kb) in store ? clone(store['test_' + kb]) : []; },
        obtenirPreference: (n) => (n === 'grilleReferenceDepistage' ? depistage : n === 'afficherDescriptionsSOLO' ? solo : null), definirPreference() {},
        echapperHtml: (s) => String(s == null ? '' : s), obtenirTypePratiqueActive: () => 'sommative', estEtudiantExclu: () => false,
        filtrerEtudiantsParMode: (a) => a, estModeeLectureSeule: () => false, obtenirEtudiantsCoursActif: () => clone(store.test_groupeEtudiants),
        calculerTousLesIndices: () => ({ A: 100, C: 100, P: 69, M: 100 }),
        resoudreModeleParId: (type, id) => clone((store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []).find(m => m.id === id) || null) };
    for (const nom of EXPORTS) if (!(nom in globaux) && !/^[A-Z]/.test(nom) && nom !== 'SEUILS_PAR_DEFAUT') globaux[nom] = fwd(nom);
    chargerPredicatsCopie(win);
    chargerScript('js/devis-lecture.js', globaux, win);
    chargerScript('js/interpretation-config.js', globaux, win);
    chargerScript('js/profil-etudiant-calculs.js', globaux, win);
    chargerScript('js/profil-etudiant-helpers.js', globaux, win);
    chargerScript('js/profil-etudiant-sections-affichage.js', globaux, win);
    return win;
}

describe('C · les calculs du profil lisent la même correspondance', () => {
    const evaluations = TROIS([['D', 'M'], ['D', 'M'], ['I', 'M']]);

    it('C1 BANC PRINCIPAL, IPB — avant : « Thèse » seule, et rien pour « Interprétation », absente de la grille de dépistage. Après : UNE série', () => {
        const avant = monterProfil(evaluations, grilles(false)).calculerIPB(DA);
        expect(avant.series.map(s => [s.nom, s.serie, s.lectures])).toEqual([['Thèse', 2, 2], ['Plan', 0, 2]]);
        expect([avant.ipb, avant.critereBloque]).toEqual([2, 'Thèse']);

        const apres = monterProfil(evaluations, grilles(true)).calculerIPB(DA);
        expect(apres.series.map(s => [s.nom, s.serie, s.lectures])).toEqual([['Plan', 0, 2], ['Analyser un texte littéraire', 3, 3]]);
        expect([apres.ipb, apres.direction, apres.critereBloque, apres.cleBloquee]).toEqual([3, '↘', 'Analyser un texte littéraire', CLE_COMP]);
        expect(apres.series[1]).toMatchObject({ objectif: true, cle: CLE_COMP, dernierNiveau: 'I' });
        expect(apres.criteresMulti).toEqual(['plan', CLE_COMP]);
    });

    it('C2 IPB — dans une production, l’objectif prend le niveau le plus bas ; « Aucun » ne le nourrit pas ; sans fondation, pas de série', () => {
        const g = grilles();
        g[0].criteres[1].objectifs = [clone(VERS_COMP)];                     // Plan vise aussi la compétence
        const bas = monterProfil([copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['E', 'D'])], g).calculerIPB(DA);
        expect(bas.series).toEqual([{ nom: 'Analyser un texte littéraire', serie: 1, direction: '→', lectures: 1, dernierNiveau: 'D', objectif: true, cle: CLE_COMP }]);
        g[0].criteres[1].niveauSOLO = 'aucun';                                // Plan réglé « Aucun » : seule Thèse (« E ») nourrit
        const sansPlan = monterProfil([copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['E', 'D'])], g).calculerIPB(DA);
        expect(sansPlan.series[0]).toMatchObject({ serie: 0, dernierNiveau: 'E' });
        g[0].criteres[0].niveauSOLO = 'relationnel';                          // plus aucune fondation
        expect(monterProfil([copie('C1', 'P1', '2026-09-20T12:00:00.000Z', ['E', 'D'])], g).calculerIPB(DA)).toBeNull();
    });

    it('C3 IPB — sans grille de dépistage, les objectifs reliés à une fondation sont lus quand même', () => {
        expect(monterProfil(evaluations, grilles(false), { depistage: null }).calculerIPB(DA)).toBeNull();
        const ipb = monterProfil(evaluations, grilles(true), { depistage: null }).calculerIPB(DA);
        expect(ipb.series.map(s => [s.nom, s.serie])).toEqual([['Analyser un texte littéraire', 3]]);
    });

    it('C4 la cible d’intervention et « Forces et défis » nomment l’objectif', () => {
        const win = monterProfil(evaluations, grilles(true));
        const diag = win.diagnostiquerForcesChallenges(DA);
        expect(diag.defis.map(d => [d.cle, d.nom])).toEqual([[CLE_COMP, 'Analyser un texte littéraire']]);
        expect(diag.forces.map(d => d.cle).sort()).toEqual(['organisation', 'plan']);
        expect(win.diagnostiquerSuiviApprentissage(DA)).toMatchObject({ ipb: 3, critereBloque: 'Analyser un texte littéraire', cleBloquee: CLE_COMP });
    });

    it('C5 les moyennes : l’objectif a sa clé, à la valeur la plus basse de chaque production ; `parNom` rend la lecture d’avant', () => {
        const g = grilles();
        g[0].criteres[1].objectifs = [clone(VERS_COMP)];                     // P1 et P2 : Thèse ET Plan sur l'objectif
        const win = monterProfil(evaluations, g);
        const lecture = win.lireMoyennesSuivies(DA);
        // P1 : min(D 65, M 75) = 65 ; P2 : 65 ; P3 : Interprétation I = 40 → (65 + 65 + 40) / 3
        expect(r3(lecture.moyennes[CLE_COMP])).toBe(r3((0.65 + 0.65 + 0.40) / 3));
        expect(lecture.moyennes.these).toBeNull();
        expect(lecture.moyennes.plan).toBeNull();
        expect([...lecture.objectifs]).toEqual([[CLE_COMP, 'Analyser un texte littéraire']]);
        expect([...lecture.remplaces].sort()).toEqual(['plan', 'these']);
        expect(win.calculerMoyennesCriteres(DA)).toEqual(lecture.moyennes);
        // Par nom, comme avant ce lot : les « avant » des interventions sont rangés ainsi.
        const parNom = win.calculerMoyennesCriteres(DA, { parNom: true });
        expect(parNom).toEqual(monterProfil(evaluations, grilles(false)).calculerMoyennesCriteres(DA));
        expect(Object.keys(parNom)).toEqual(['these', 'plan']);
        // Les barres du profil : une ligne pour l'objectif, plus aucune pour les critères qu'il remplace.
        expect(win.obtenirCriteresAvecValeurs(DA).map(c => [c.nom, c.cleNormalisee, !!c.objectif])).toEqual([['Analyser un texte littéraire', CLE_COMP, true]]);
    });

    it('C6 les directions par critère suivent la même clé', () => {
        const quatre = evaluations.concat([copie('C4', 'P3', '2026-12-01T12:00:00.000Z', ['E', 'M'], { id: 'C4' })]);
        const d = monterProfil(quatre, grilles(true)).calculerDirectionsCriteres(DA);
        expect(Object.keys(d).sort()).toEqual([CLE_COMP, 'organisation', 'plan'].sort());
        expect(d[CLE_COMP].symbole).not.toBe('');
        expect(d.these).toBeUndefined();
    });

    it('C7 la carte et le devis ne sont lus que si une grille porte un lien', () => {
        let lectures = 0;
        const win = monterProfil(evaluations, grilles(false));
        win.planificationDonnees = { lireCartes: () => { lectures++; return CARTES(); } };
        expect(win.correspondanceObjectifsDesCriteres()).toBeNull();
        win.diagnostiquerForcesChallenges(DA); win.calculerIPB(DA); win.calculerMoyennesCriteres(DA);
        expect(lectures).toBe(0);
    });
});

describe('T · LE TÉMOIN — sans aucun lien, chaque lecteur rend ce qu’il rendait', () => {
    // Trois jeux : les grilles sans le champ ; avec un champ vide ; avec des liens qui ne mènent nulle part (rompus).
    const evaluations = TROIS([['D', 'M'], ['I', 'E'], ['M', 'D']]);
    const lectures = (win) => ({
        forcesDefis: win.diagnostiquerForcesChallenges(DA),
        objetSuivi: win.lireObjetSuivi(DA),
        ipb: win.calculerIPB(DA),
        suivi: win.diagnostiquerSuiviApprentissage(DA),
        moyennes: win.calculerMoyennesCriteres(DA),
        barres: win.obtenirCriteresAvecValeurs(DA),
        directions: win.calculerDirectionsCriteres(DA),
        defiSpecifique: win.identifierDefiSpecifique(DA)
    });
    const reference = lectures(monterProfil(evaluations, grilles(false)));

    it('T1 la référence dit quelque chose (un témoin vide ne prouverait rien)', () => {
        expect(reference.forcesDefis.forces.length + reference.forcesDefis.defis.length + reference.forcesDefis.progression.length).toBe(4);
        expect(reference.ipb.series).toHaveLength(2);
        expect(Object.keys(reference.moyennes)).toEqual(['these', 'plan']);
    });
    it('T2 un champ `objectifs` vide ne change rien', () => {
        const g = grilles(false);
        g.forEach(x => x.criteres.forEach(c => { c.objectifs = []; }));
        expect(lectures(monterProfil(evaluations, g))).toEqual(reference);
    });
    it('T3 des liens tous rompus (carte vidée, devis absent) : chaque critère est suivi par son nom, comme avant', () => {
        const g = grilles(true);
        g[0].criteres[1].objectifs = [clone(VERS_ELEMENT)];
        expect(lectures(monterProfil(evaluations, g, { cartes: {}, devis: [] }))).toEqual(reference);
    });
    it('T4 une grille de la bibliothèque, reliée mais employée par aucune production du cours, ne change rien', () => {
        const g = grilles(false).concat([{ id: 'G-BIB', nom: 'En réserve', criteres: [{ id: 'cb', nom: 'Thèse', objectifs: [clone(VERS_COMP)] }] }]);
        expect(lectures(monterProfil(evaluations, g))).toEqual(reference);
    });
});

/* ------------------------------------------------------------------ le devis */

describe('D · le devis : un identifiant par élément', () => {
    const D = chargerScript('js/devis-lecture.js', {}).devisLecture;
    const modele = () => ({ numero: '4EF0', enonce: 'Analyser des textes', contexte: ['En classe'], activites: {}, ecartees: [],
        elements: [{ texte: 'Formuler une interprétation', criteres: ['Pertinence'] }, { texte: 'Rédiger et réviser', criteres: [] }] });
    const opts = (n) => ({ idNeuf: 'DEVIS_' + n, maintenant: '2026-12-23T10:00:00.000Z' });
    const ranger = (m, reserve = [], o = opts(1)) => D.ranger(reserve, D.pourReserve(m), o);

    it('D1 ranger un devis donne un id à chaque élément ; le même devis rangé ailleurs reçoit les mêmes ids', () => {
        const a = ranger(modele())[0], b = ranger(modele(), [], opts(2))[0];
        expect(a.elements.map(el => el.id)).toHaveLength(2);
        expect(new Set(a.elements.map(el => el.id)).size).toBe(2);
        expect(a.elements.every(el => /^EL_[0-9a-z]+$/.test(el.id))).toBe(true);
        expect(b.elements.map(el => el.id)).toEqual(a.elements.map(el => el.id));
        // Deux éléments du même texte : le second porte un suffixe.
        const jumeaux = modele(); jumeaux.elements[1].texte = jumeaux.elements[0].texte;
        const j = ranger(jumeaux)[0].elements.map(el => el.id);
        expect(j[1]).toBe(j[0] + '_2');
    });

    it('D2 l’id suit l’élément : rouvert, monté, retouché, il le garde ; retiré, il part avec lui', () => {
        const reserve = ranger(modele());
        const [idA, idB] = reserve[0].elements.map(el => el.id);
        let m = D.depuisReserve(reserve[0]);
        expect(m.elements.map(el => el.id)).toEqual([idA, idB]);
        m = D.bougerElement(m, 0, 1);                                         // A descend
        m = D.retoucher(m, { zone: 'elementTexte', e: 1 }, 'Formuler et défendre une interprétation');
        m = D.ajouterElement(m);
        m = D.retoucher(m, { zone: 'elementTexte', e: 2 }, 'Présenter oralement');
        const apres = D.ranger(reserve, D.pourReserve(m), { idOuvert: 'DEVIS_1', idNeuf: 'x', maintenant: '2026-12-24T10:00:00.000Z' })[0];
        expect(apres.elements.map(el => [el.texte, el.id]).slice(0, 2)).toEqual([['Rédiger et réviser', idB], ['Formuler et défendre une interprétation', idA]]);
        expect(apres.elements[2].id).toMatch(/^EL_/);
        expect([idA, idB]).not.toContain(apres.elements[2].id);
        const sans = D.retirerElement(D.depuisReserve(apres), 1);             // A retiré
        const range = D.ranger(reserve, D.pourReserve(sans), { idOuvert: 'DEVIS_1', idNeuf: 'x', maintenant: '2026-12-25T10:00:00.000Z' })[0];
        expect(range.elements.map(el => el.id)).not.toContain(idA);
        expect(sans.ecartees).toContain('Formuler et défendre une interprétation');
    });

    it('D3 un devis d’avant n’a pas d’ids, et la LECTURE ne lui en donne pas ; le premier geste qui l’écrit les pose', () => {
        const avant = [{ id: 'DEVIS_0', code: '4EF0', enonce: 'Analyser', contexte: [], activites: {}, dateCreation: 'x', dateModification: 'x',
            elements: [{ texte: 'Formuler une interprétation', criteres: [] }, { texte: 'Rédiger et réviser', criteres: [] }] }];
        expect(D.reserveSure(avant)[0].elements.some(el => 'id' in el)).toBe(false);
        expect(D.depuisReserve(avant[0]).elements.some(el => 'id' in el)).toBe(false);
        const neuve = D.donnerLesIds(avant, '4ef0');
        expect(neuve[0].elements.map(el => el.id)).toEqual(ranger(modele())[0].elements.map(el => el.id));
        expect(neuve[0]).toMatchObject({ id: 'DEVIS_0', dateModification: 'x' });
        expect(avant[0].elements.some(el => 'id' in el)).toBe(false);          // la réserve reçue n'est pas touchée
        expect(D.donnerLesIds(neuve, '4EF0')).toBeNull();                      // déjà faits : rien à écrire
        expect(D.donnerLesIds(avant, 'ABSENT')).toBeNull();
        // Rouvert et rangé tel quel par l'écran du devis : les mêmes ids.
        const range = D.ranger(avant, D.pourReserve(D.depuisReserve(avant[0])), { idOuvert: 'DEVIS_0', idNeuf: 'x', maintenant: 'y' })[0];
        expect(range.elements.map(el => el.id)).toEqual(neuve[0].elements.map(el => el.id));
    });

    it('D4 `memeContenu` ignore les ids : un devis d’avant et le même devis rangé depuis restent « identiques » à l’import', () => {
        const avec = ranger(modele())[0];
        const sans = clone(avec); sans.elements.forEach(el => { delete el.id; });
        expect(D.memeContenu(avec, sans)).toBe(true);
        expect(D.confronter([sans], [avec])[0].etat).toBe('identique');
        const autre = clone(avec); autre.elements[0].texte = 'Autre chose';
        expect(D.memeContenu(avec, autre)).toBe(false);
    });

    /* Le lien survit à une correction du texte, par les trois chemins qui remplacent un devis rangé. */
    const devisDe = (...textes) => ({ numero: '4EF0', enonce: 'E', contexte: [], activites: {}, ecartees: [], elements: textes.map(texte => ({ texte, criteres: [] })) });
    const idsDe = (reserve) => reserve[0].elements.map(el => el.id);

    it('D6 un devis RECOLLÉ avec une coquille corrigée garde les ids, même dans un autre ordre', () => {
        const avant = ranger(devisDe('Reconnaitre le propo du texte', 'Formuler une interprétaton', 'Réviser'));
        const [a, b, c] = idsDe(avant);
        const apres = ranger(devisDe('Réviser.', 'Formuler une interprétation', 'Reconnaître les propos du texte'), avant, opts(2));
        expect(idsDe(apres)).toEqual([c, b, a]);
        // Corrigé sur la feuille, puis recollé corrigé : toujours le même.
        const surFeuille = D.ranger(avant, D.pourReserve(D.retoucher(D.depuisReserve(avant[0]), { zone: 'elementTexte', e: 0 }, 'Dégager le propos')), { ...opts(1), idOuvert: 'DEVIS_1' });
        expect(idsDe(surFeuille)[0]).toBe(a);
        expect(idsDe(ranger(devisDe('Dégager le propos', 'Formuler une interprétation', 'Réviser'), surFeuille, opts(3)))).toEqual([a, b, c]);
        // Le même texte deux fois : dans l'ordre.
        const jumeaux = ranger(devisDe('Réviser', 'Réviser'));
        expect(idsDe(ranger(devisDe('Réviser', 'Réviser'), jumeaux, opts(2)))).toEqual(idsDe(jumeaux));
    });

    it('D7 dans le doute, aucun id n’est repris : deux éléments voisins ne se confondent pas, et un id libéré ne sert pas à un autre', () => {
        const avant = ranger(devisDe('Saisir le sens d’un message oral.'));     // les deux textes sont du devis réel 000Z
        expect(idsDe(ranger(devisDe('Saisir le sens d’un message lu.'), avant, opts(2)))).not.toEqual(idsDe(avant));
        const niveau = ranger(devisDe('Résoudre un problème de niveau 1'));
        expect(idsDe(ranger(devisDe('Résoudre un problème de niveau 2'), niveau, opts(2)))).not.toEqual(idsDe(niveau));
        const seul = ranger(devisDe('Formuler une interprétaton'));
        expect(idsDe(ranger(devisDe('Formuler une interprétation', 'Formuler une interprétatoin'), seul, opts(2)))).not.toContain(idsDe(seul)[0]);
        const deux = ranger(devisDe('Formuler une interprétaton', 'Formuler une interprétatin'));   // chacun à une lettre des deux neufs
        const ids = idsDe(ranger(devisDe('Formuler une interprétation', 'Formuler une interprétatn'), deux, opts(2)));
        expect(ids.filter(id => idsDe(deux).includes(id))).toEqual([]);
        // L'élément réécrit porte l'empreinte de son ancien texte ; un élément neuf qui a ce texte-là ne la lui prend pas.
        const reecrit = D.ranger(seul, D.pourReserve(D.retoucher(D.depuisReserve(seul[0]), { zone: 'elementTexte', e: 0 }, 'Défendre une thèse')), { ...opts(1), idOuvert: 'DEVIS_1' });
        expect(idsDe(ranger(devisDe('Formuler une interprétaton'), reecrit, opts(2)))).not.toContain(idsDe(seul)[0]);
    });

    it('D8 un devis REÇU d’un·e collègue, choisi à la place du sien, garde les ids d’ici ; avec ou sans ids à lui', () => {
        const ici = ranger(devisDe('Formuler une interprétaton', 'Réviser'));
        const recu = ranger(devisDe('Formuler une interprétation', 'Réviser', 'Présenter'), [], opts(9));
        const sans = clone(recu); sans[0].elements.forEach(el => { delete el.id; });
        for (const fichier of [recu, sans]) {
            const [c] = D.confronter(ici, fichier);
            expect(c.etat).toBe('different');
            const ids = idsDe(D.ranger(ici, c.devis, opts(2)));
            expect(ids.slice(0, 2)).toEqual(idsDe(ici));
            expect(new Set(ids).size).toBe(3);
        }
    });

    it('D9 la feuille ouverte AVANT que le lien pose les ids ne les efface pas en rangeant', () => {
        const avant = [{ ...D.pourReserve(devisDe('Formuler une interprétaton', 'Réviser')), id: 'DEVIS_0' }];
        const feuille = D.retoucher(D.depuisReserve(avant[0]), { zone: 'elementTexte', e: 0 }, 'Formuler une interprétation');
        const lie = D.donnerLesIds(avant, '4EF0');
        expect(idsDe(D.ranger(lie, D.pourReserve(feuille), { ...opts(1), idOuvert: 'DEVIS_0' }))).toEqual(idsDe(lie));
    });

    it('D5 un fichier reçu n’apporte comme id qu’un texte', () => {
        const r = D.reserveSure([{ code: '4EF0', elements: [{ id: 7, texte: 'A', criteres: [] }, { id: { x: 1 }, texte: 'B', criteres: [] }, { id: 'EL_ok', texte: 'C', criteres: [] }] }]);
        expect(r[0].elements.map(el => el.id)).toEqual([undefined, undefined, 'EL_ok']);
    });
});

/* ------------------------------------------------------------------ le partage entre collègues */

describe('P · le partage : seuls les liens vers un devis partent', () => {
    function monterPartage() {
        const db = { getSync: (k, d = null) => d, setSync() {} };
        const w = chargerScript('js/partage-schemas.js', { db });
        chargerScript('js/partage-validation.js', { db }, w);
        chargerScript('js/partage-format.js', { db }, w);
        return w;
    }
    const grille = () => ({ id: 'GR', nom: 'Analyse fictive', criteres: [
        { id: 'C1', nom: 'Thèse', type: 'holistique', ponderation: 50, objectifs: [clone(VERS_COMP), clone(VERS_ELEMENT)] },
        { id: 'C2', nom: 'Plan', type: 'holistique', ponderation: 50, objectifs: [clone(VERS_IDEE)] },
        { id: 'C3', nom: 'Langue', type: 'holistique', ponderation: 0 }] });

    it('P1 à la projection : le lien vers le devis part entier, ceux vers la carte sont retirés ; la grille source garde tout', () => {
        const w = monterPartage();
        const source = grille();
        const partie = w.partageFormat.projeterEntite(source, 'grille');
        expect(partie.criteres[0].objectifs).toEqual([VERS_ELEMENT]);
        expect('objectifs' in partie.criteres[1]).toBe(false);
        expect('objectifs' in partie.criteres[2]).toBe(false);
        expect(JSON.stringify(partie)).not.toContain('carte_1');
        expect(source).toEqual(grille());
    });

    it('P2 le schéma fermé accepte un lien vers un devis, et refuse un lien vers une carte venu d’ailleurs', () => {
        const w = monterPartage();
        const schema = w.partageSchemas.SCHEMA_ENTITE.grille.champs.criteres.schema.objectifs;
        expect(schema.schema.source.valeurExacte).toBe('devis');
        expect(Object.keys(schema.schema).sort()).toEqual(['codeDevis', 'elementId', 'source', 'texte']);
    });
});
