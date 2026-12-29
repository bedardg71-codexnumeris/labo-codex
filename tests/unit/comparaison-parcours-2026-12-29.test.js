/**
 * LE PARCOURS ASSISTÉ DE LA COMPARAISON (29 déc. 2026) — js/comparaison-parcours.js et les fonctions du 29 déc. de
 * js/pratiques/resume-cohorte.js, les modules RÉELS. Consigne : CONSIGNE-2026-12-29-comparaison-parcours-assiste.md.
 * Données fictives seulement.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const R = chargerScript('js/pratiques/resume-cohorte.js').ResumeCohorte;
const fenetre = chargerScript('js/comparaison-parcours.js');
fenetre.echapperHtml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const P = fenetre.ComparaisonParcours;

const niveaux = (haut) => [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 59 }, { code: 'D', nom: 'Développement', min: 60, max: haut - 1 }, { code: 'M', nom: 'Maîtrisé', min: haut, max: 100 }
];
const echelle = (id, haut, plus) => Object.assign({ id, nom: 'Échelle ' + id, niveaux: niveaux(haut) }, plus || {});
const evals = (id, n) => Array.from({ length: n }, () => ({ echelleId: id }));

describe('les échelles que les évaluations emploient', () => {
    const biblio = [echelle('a', 75), echelle('b', 75, { idOriginal: 'vieux-b' }), echelle('c', 75, { seuilSuffisance: 'D', seuilMaitrise: 'M' }), echelle('libre', 80)];
    const lues = R.echellesEmployees([].concat(evals('a', 2), evals('vieux-b', 5), evals('c', 1), evals('partie', 3), evals('pratique-p1', 1)), biblio);
    it('chacune avec son compte et son état, la plus employée d’abord ; celle qui ne sert pas est absente', () => {
        expect(lues.map((e) => [e.id, e.compte, e.etat])).toEqual([
            ['b', 5, 'sans-seuils'], ['partie', 3, 'introuvable'], ['a', 2, 'sans-seuils'], ['c', 1, 'avec-seuils'], ['pratique-p1', 1, 'pratique']
        ]);
    });
    it('sans échelle nommée : la seule du trimestre ; introuvable s’il y en a plusieurs', () => {
        expect(R.echellesEmployees([{}], [echelle('a', 75)])[0]).toMatchObject({ id: 'a', etat: 'sans-seuils' });
        expect(R.echellesEmployees([{}], biblio)[0]).toMatchObject({ id: '', etat: 'introuvable' });
    });
});

describe('une réponse par empreinte (niveaux et plages)', () => {
    const lots = (...l) => R.grouperParEmpreinte(l.map((e) => ({ id: e.id, echelle: e }))).map((x) => x.echelles.map((e) => e.id));
    it('mêmes niveaux et mêmes plages : un seul lot, même saisis dans un autre ordre ou en texte', () => {
        const autre = echelle('b', 75);
        autre.niveaux = autre.niveaux.slice().reverse().map((n) => Object.assign({}, n, { min: String(n.min) }));
        expect(lots(echelle('a', 75), autre)).toEqual([['a', 'b']]);
    });
    it('une plage différente : deux lots', () => { expect(lots(echelle('a', 75), echelle('b', 80))).toEqual([['a'], ['b']]); });
    it('un nom de niveau différent : deux lots', () => {
        const autre = echelle('b', 75);
        autre.niveaux[2].nom = 'Expert';
        expect(lots(echelle('a', 75), autre)).toEqual([['a'], ['b']]);
    });
    it('une plage vide n’est pas une plage à 0', () => {
        const autre = echelle('b', 75);
        autre.niveaux[0].min = '';
        expect(lots(echelle('a', 75), autre)).toEqual([['a'], ['b']]);
    });
});

describe('les raisons d’un « sans repère », comptées par objet', () => {
    const eleve = (objets) => ({ objetsSuivis: { mode: 'criteres', objets }, note: {} });
    const o = (etat, raison) => ({ id: 's', nom: 'Structure', etat, raison });
    it('la somme des raisons est le compte « sans repère »', () => {
        const r = R.resumer([{ eleves: [eleve([o('force', null)]), eleve([o('sansRepere', 'echelle-sans-reperes')]), eleve([o('sansRepere', 'echelle-introuvable')]), eleve([o('sansRepere', 'echelle-sans-reperes')]), eleve([])] }]);
        expect(r.objets[0].raisons).toEqual({ 'echelle-sans-reperes': 2, 'echelle-introuvable': 1, 'aucun-niveau': 1 });
        expect(r.objets[0].comptes.sansRepere).toBe(4);
    });
    it('le lien vers les seuils ne paraît que pour une échelle sans seuils', () => {
        expect(P.raisons({ 'echelle-sans-reperes': 2 }, true)).toContain('data-ct-action="aller-aux-seuils"');
        expect(P.raisons({ 'echelle-introuvable': 1, 'aucun-niveau': 3 }, true)).not.toContain('aller-aux-seuils');
        expect(P.raisons({ 'echelle-introuvable': 1 }, true)).toContain('1\u00a0élève\u00a0: échelle introuvable dans ce trimestre');
        expect(P.raisons({}, true)).toBe('');
    });
});

describe('où en est le parcours', () => {
    const etat = (plus) => P.etapes(Object.assign({ ouverte: 'comparer', pretes: 2, modes: ['criteres', 'criteres'], seuilsAPoser: 0, notesSansEchelle: 0, pairesAVoir: 0 }, plus || {}));
    const reglees = (e) => e.filter((x) => x.reglee).map((x) => x.id);
    it('rien ne manque : tout est fait, et « Continuer » mène au résultat', () => {
        expect(reglees(etat())).toEqual(['comparer', 'seuils', 'objets', 'resultat']);
        expect(P.suivante(etat(), 'comparer')).toBe('resultat');
    });
    it('« Continuer » s’arrête à la première étape où il manque quelque chose', () => {
        expect(P.suivante(etat({ seuilsAPoser: 2, pairesAVoir: 1 }), 'comparer')).toBe('seuils');
        expect(P.suivante(etat({ seuilsAPoser: 2, pairesAVoir: 1 }), 'seuils')).toBe('objets');
        expect(reglees(etat({ seuilsAPoser: 2 }))).toEqual(['comparer', 'objets']);
        expect(reglees(etat({ notesSansEchelle: 1 }))).toEqual(['comparer', 'objets']);
    });
    it('aucune colonne lue : aucune étape n’est faite', () => { expect(reglees(etat({ pretes: 0, modes: [] }))).toEqual([]); });
    it('le nom de l’étape 3 suit les pratiques comparées', () => {
        expect([['criteres'], ['cibles'], ['criteres', 'cibles']].map(P.nomDesObjets)).toEqual(['Critères', 'Cibles', 'Critères et cibles']);
    });
});

describe('le HTML échappe ce qui vient des données', () => {
    const mal = '<img src=x>';
    it('noms d’échelle, de trimestre, de niveau et de critère', () => {
        const e = { nom: mal, sourceNom: mal, compte: 1, roles: [], cle: mal };
        const h = P.seuils({ lots: [{ echelles: [e], niveaux: [{ code: mal, nom: mal }], choix: {}, refus: null }], notes: [{ titre: mal, menu: '' }], reglees: [Object.assign({ suffisance: mal, maitrise: mal, apresCoup: mal }, e)], nonReglables: [Object.assign({ etat: 'introuvable' }, e)] })
            + P.objets({ modes: ['criteres'], confirmees: 0, paires: [{ cle: mal, nom: mal, cochee: true, a: { col: 0 }, b: { col: 1 }, signaux: {} }] })
            + P.comparer({ facon: 'trimestres', cartes: [], ordre: [{ i: 0, titre: mal }, { i: 1, titre: mal }], pretes: 2 });
        expect(h).not.toContain('<img');
        expect(h).toContain('&lt;img');
    });
});
