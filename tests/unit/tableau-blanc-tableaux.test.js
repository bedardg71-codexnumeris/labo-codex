// Tableau blanc, lot B1 (28 déc. 2026) — le tableau vide : son contenu (js/tableau-blanc-contenu.js), le rangement des
// tableaux d'un trimestre (js/tableau-blanc-tableaux.js), et les trois endroits où la fiche d'un tableau et son contenu
// doivent voyager ENSEMBLE : la réunion de deux codex (js/codex.js), l'archive d'un groupe (jugée dans
// sentinelle-1021) et le fichier anonymisé (jugé dans codex-data-anonyme.test.js).
//
// Un tableau, c'est DEUX clés : sa fiche dans la liste `<trimestre>_tableauxBlancs`, son contenu dans
// `<trimestre>_tableauBlanc_<id>`. Le défaut que ces bancs gardent : l'une sans l'autre (un tableau qui s'ouvre vide,
// ou un contenu que plus rien ne montre).
//
// Le geste entier, sur la vraie page et la vraie base : tests/integration/tableau-blanc-tableau-vide.spec.js.
// Break-tests joués le 28 déc. 2026, chacun nommé à son essai.

import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerCodex } from './_helpers/charger-codex.js';

let cles;
let win;
let C;
let T;
let pannes;

function monter(donnees = {}) {
    pannes = {};
    cles = new Map(Object.entries(JSON.parse(JSON.stringify(donnees))));
    // Comme js/db.js : le contenu d'un tableau (clé à la demande) n'est PAS vu par `getSync` ; il se lit par `get`.
    const aLaDemande = (k) => /(^|_)tableauBlanc_./.test(k);
    const db = {
        getSync: (k, def = null) => (cles.has(k) && !aLaDemande(k) ? cles.get(k) : def),
        get: async (k, def = null) => {
            if (pannes.lecture) { const e = new Error('base fermée (banc)'); e.name = 'InvalidStateError'; throw e; }
            return cles.has(k) ? cles.get(k) : def;
        },
        setSync: (k, v) => { cles.set(k, JSON.parse(JSON.stringify(v))); },
        removeSync: (k) => { cles.delete(k); },
        set: async (k, v) => {
            if (pannes.ecriture) { const e = new Error('plus de place (banc)'); e.name = 'QuotaExceededError'; throw e; }
            cles.set(k, JSON.parse(JSON.stringify(v)));
        }
    };
    win = chargerScript('js/date-en-lettres.js', { db });
    chargerScript('js/tableau-blanc-rangement.js', { db }, win);
    chargerScript('js/tableau-blanc-contenu.js', { db }, win);
    chargerScript('js/tableau-blanc-tableaux.js', { db }, win);
    win.db = db;
    C = win.TableauBlancContenu;
    T = win.TableauBlancTableaux;
}

beforeEach(() => monter());

const TRIM = 'h2031';
const GROUPE_A = { id: 'GC_A', coursId: 'C1', groupeNum: '00001' };
const GROUPE_B = { id: 'GC_B', coursId: 'C1', groupeNum: '00002' };
const trait = (id, points = [0, 0, 0, 10, 10, 0]) => ({ id, k: 'trait', o: 'stylo', c: '#111111', e: 2, p: points });

describe('tableau blanc · le contenu d\'un tableau', () => {
    it('un contenu neuf est vide, à la version du lot', () => {
        expect(C.vide()).toEqual({ version: 1, objets: [] });
    });

    it('un contenu lu de la base est une copie : le manier ne change pas la valeur lue', () => {
        const lue = { version: 1, objets: [trait('a')] };
        const copie = C.normaliser(lue);
        copie.objets.push(trait('b'));
        copie.objets[0].p.push(1, 1, 0);
        expect(lue.objets.length).toBe(1);
        expect(lue.objets[0].p.length).toBe(6);
    });

    it('une valeur absente ou abîmée donne un contenu vide, jamais une erreur', () => {
        for (const v of [null, undefined, 'texte', 12, [], { objets: 'x' }]) expect(C.normaliser(v).objets).toEqual([]);
    });

    it('⭐ un objet d\'un type que ce lot ne connaît pas est GARDÉ (un lot suivant l\'a écrit), et n\'est pas pris pour un trait', () => {
        const futur = { id: 'f1', k: 'photo', x: 4, y: 5, source: 'IMG_1' };
        const n = C.normaliser({ version: 3, objets: [trait('a'), futur], calques: ['x'] });
        expect(n.objets[1]).toEqual(futur);
        expect(n.version).toBe(3);
        expect(n.calques).toEqual(['x']);
        expect(C.estTrait(n.objets[1])).toBe(false);
        expect(C.estTrait(n.objets[0])).toBe(true);
    });

    it('un trait range ses points par trois (x, y, pression), arrondis au dixième', () => {
        const t = C.nouveauTrait({ id: 't1', outil: 'stylo', couleur: '#123456', epaisseur: 3 });
        C.ajouterPoint(t, 10.123, 20.987, 0.5);
        C.ajouterPoint(t, 30, 40, 0);
        expect(t.p).toEqual([10.1, 21, 50, 30, 40, 0]);
        expect(C.boite(t)).toEqual([10.1, 21, 30, 40]);
    });

    it('l\'étendue de plusieurs traits couvre tout, épaisseur comprise (2 ici) ; rien d\'écrit : aucune étendue', () => {
        expect(C.etendue([])).toBeNull();
        expect(C.etendue([trait('a', [0, 0, 0, 10, 10, 0]), trait('b', [-50, 5, 0, 3, 200, 0])])).toEqual([-52, -2, 12, 202]);
    });
});

describe('tableau blanc · annuler et rétablir', () => {
    it('un trait ajouté s\'annule et se rétablit', () => {
        const liste = [];
        const h = C.creerHistorique();
        const t = trait('a');
        liste.push(t);
        h.noter({ type: 'ajout', objets: [t] });
        expect(h.annuler(liste)).toBe(true);
        expect(liste).toEqual([]);
        expect(h.retablir(liste)).toBe(true);
        expect(liste).toEqual([t]);
    });

    it('⭐ la gomme retire des traits du milieu ; annulée, chacun reprend SON rang dans l\'empilement', () => {
        const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((id) => trait(id));
        const liste = [a, b, c, d];
        const h = C.creerHistorique();
        h.noter(C.retirer(liste, [d, b]));
        expect(liste.map((o) => o.id)).toEqual(['a', 'c']);
        h.annuler(liste);
        expect(liste.map((o) => o.id)).toEqual(['a', 'b', 'c', 'd']);
        h.retablir(liste);
        expect(liste.map((o) => o.id)).toEqual(['a', 'c']);
    });

    it('« Effacer le tableau » s\'annule : tout revient, dans l\'ordre', () => {
        const liste = [trait('a'), trait('b')];
        const h = C.creerHistorique();
        h.noter(C.toutEffacer(liste));
        expect(liste).toEqual([]);
        h.annuler(liste);
        expect(liste.map((o) => o.id)).toEqual(['a', 'b']);
    });

    it('effacer un tableau déjà vide, ou gommer dans le vide, ne laisse rien à annuler', () => {
        const h = C.creerHistorique();
        h.noter(C.toutEffacer([]));
        h.noter(C.retirer([trait('a')], [trait('ailleurs')]));
        expect(h.peutAnnuler()).toBe(false);
    });

    it('un geste neuf vide ce qui pouvait se rétablir', () => {
        const liste = [];
        const h = C.creerHistorique();
        const a = trait('a');
        liste.push(a); h.noter({ type: 'ajout', objets: [a] });
        h.annuler(liste);
        expect(h.peutRetablir()).toBe(true);
        const b = trait('b');
        liste.push(b); h.noter({ type: 'ajout', objets: [b] });
        expect(h.peutRetablir()).toBe(false);
    });
});

describe('tableau blanc · les noms et le fond d\'un tableau neuf', () => {
    it('« Tableau du 28 décembre », puis « (2) », « (3) » si le nom est pris dans le trimestre', () => {
        const jour = new Date(2026, 11, 28, 9, 0);
        expect(T.nomPropose([], jour)).toBe('Tableau du 28 décembre');
        expect(T.nomPropose([{ id: 'x', nom: 'Tableau du 28 décembre' }], jour)).toBe('Tableau du 28 décembre (2)');
        expect(T.nomPropose([{ id: 'x', nom: 'Tableau du 28 décembre' }, { id: 'y', nom: 'Tableau du 28 décembre (2)' }], jour)).toBe('Tableau du 28 décembre (3)');
    });

    it('le premier du mois s\'écrit comme partout dans Luciole', () => {
        expect(T.nomPropose([], new Date(2027, 1, 1, 9, 0))).toBe('Tableau du 1er février');
    });

    it('le nom d\'une copie : « (copie) », puis « (copie 2) » ; la copie d\'une copie ne s\'allonge pas', () => {
        expect(T.nomDeLaCopie([], 'Schéma')).toBe('Schéma (copie)');
        expect(T.nomDeLaCopie([{ id: 'x', nom: 'Schéma (copie)' }], 'Schéma')).toBe('Schéma (copie 2)');
        expect(T.nomDeLaCopie([{ id: 'x', nom: 'Schéma (copie)' }], 'Schéma (copie)')).toBe('Schéma (copie 2)');
    });

    it('S3 : un tableau neuf prend le fond du dernier tableau CRÉÉ ; pointillé la première fois (28 déc.) ; vierge pour un fond inconnu', () => {
        expect(T.fondInitial([])).toBe('pointille');
        expect(T.fondInitial([{ id: 'a', fond: 'vierge', dateCreation: '2031-01-01T10:00:00Z' }]), 'un vierge choisi est repris').toBe('vierge');
        expect(T.fondInitial([
            { id: 'a', fond: 'ligne', dateCreation: '2031-01-01T10:00:00Z' },
            { id: 'b', fond: 'pointille', dateCreation: '2031-02-01T10:00:00Z' }
        ])).toBe('pointille');
        expect(T.fondInitial([{ id: 'a', fond: 'hexagones', dateCreation: '2031-01-01T10:00:00Z' }])).toBe('vierge');
    });
});

describe('tableau blanc · le rangement : une liste et une clé par tableau', () => {
    it('créer écrit le contenu ET la fiche, sous le trimestre donné ; S2 : le tableau est au groupe affiché', () => {
        const fiche = T.creer(TRIM, { groupeActif: GROUPE_A, jour: new Date(2031, 0, 15, 10, 0) });
        expect(fiche.groupeCoursId).toBe('GC_A');
        expect(cles.get(TRIM + '_tableauxBlancs').map((f) => f.id)).toEqual([fiche.id]);
        expect(cles.get(TRIM + '_tableauBlanc_' + fiche.id)).toEqual({ version: 1, objets: [] });
        expect(Array.from(cles.keys()).every((k) => k.indexOf(TRIM + '_') === 0)).toBe(true);
    });

    it('S2 : sans groupe affiché, le tableau est commun (aucun groupe sur sa fiche)', () => {
        const fiche = T.creer(TRIM, { groupeActif: null });
        expect(Object.prototype.hasOwnProperty.call(fiche, 'groupeCoursId')).toBe(false);
    });

    it('sans trimestre, rien n\'est créé ni écrit', () => {
        expect(T.creer(null, { groupeActif: GROUPE_A })).toBeNull();
        expect(cles.size).toBe(0);
    });

    it('un groupe voit ses tableaux et les communs, pas ceux d\'un autre groupe ; le plus récent d\'abord', () => {
        const a = T.creer(TRIM, { groupeActif: GROUPE_A, jour: new Date(2031, 0, 10) });
        const b = T.creer(TRIM, { groupeActif: GROUPE_B, jour: new Date(2031, 0, 11) });
        const commun = T.creer(TRIM, { groupeActif: null, jour: new Date(2031, 0, 12) });
        const vus = (g) => T.tableauxAffiches(T.lireListe(TRIM), { groupeActif: g, groupes: [GROUPE_A, GROUPE_B] }).map((f) => f.id);
        expect(vus(GROUPE_A)).toEqual([commun.id, a.id]);
        expect(vus(GROUPE_B)).toEqual([commun.id, b.id]);
    });

    it('⭐ deux trimestres ne se mêlent pas : même geste, clés distinctes', () => {
        const hiver = T.creer('h2031', { groupeActif: GROUPE_A });
        const automne = T.creer('a2031', { groupeActif: GROUPE_A });
        expect(T.lireListe('h2031').map((f) => f.id)).toEqual([hiver.id]);
        expect(T.lireListe('a2031').map((f) => f.id)).toEqual([automne.id]);
        expect(cles.has('a2031_tableauBlanc_' + hiver.id)).toBe(false);
    });

    it('dupliquer copie le contenu ENREGISTRÉ sous un id neuf ; écrire sur la copie ne touche pas l\'original', async () => {
        const source = T.creer(TRIM, { groupeActif: GROUPE_A, nom: 'Schéma' });
        await T.enregistrerContenu(TRIM, source.id, { version: 1, objets: [trait('a')] });
        const copie = await T.dupliquer(TRIM, source.id, { groupeActif: GROUPE_A });
        expect(copie.id).not.toBe(source.id);
        expect(copie.nom).toBe('Schéma (copie)');
        await T.enregistrerContenu(TRIM, copie.id, { version: 1, objets: [trait('a'), trait('b')] });
        expect((await T.lireContenu(TRIM, source.id)).objets.length).toBe(1);
        expect((await T.lireContenu(TRIM, copie.id)).objets.length).toBe(2);
    });

    it('⭐ le contenu se lit À LA DEMANDE (`get`), jamais par `getSync` ; une lecture qui échoue REJETTE (pas de tableau vide à la place)', async () => {
        const fiche = T.creer(TRIM, { groupeActif: GROUPE_A });
        await T.enregistrerContenu(TRIM, fiche.id, { version: 1, objets: [trait('a'), trait('b')] });
        expect(win.db.getSync(T.cleContenu(TRIM, fiche.id), null)).toBe(null);
        expect((await T.lireContenu(TRIM, fiche.id)).objets.length).toBe(2);
        pannes.lecture = true;
        await expect(T.lireContenu(TRIM, fiche.id)).rejects.toThrow();
        await expect(T.dupliquer(TRIM, fiche.id, { groupeActif: GROUPE_A })).rejects.toThrow();
        expect(T.lireListe(TRIM).length).toBe(1);
    });

    it('⭐ supprimer retire la fiche ET le contenu : aucune clé du tableau ne reste', () => {
        const garde = T.creer(TRIM, { groupeActif: GROUPE_A });
        const parti = T.creer(TRIM, { groupeActif: GROUPE_A });
        T.supprimer(TRIM, parti.id);
        expect(T.lireListe(TRIM).map((f) => f.id)).toEqual([garde.id]);
        expect(Array.from(cles.keys()).filter((k) => k.includes(parti.id))).toEqual([]);
        expect(cles.has(TRIM + '_tableauBlanc_' + garde.id)).toBe(true);
    });

    it('renommer : le nom est gardé tel que tapé, sans ses blancs du bout ; un nom vide ne change rien', () => {
        const f = T.creer(TRIM, { groupeActif: GROUPE_A, nom: 'Avant' });
        expect(T.renommer(TRIM, f.id, '   ')).toBeNull();
        expect(T.lireListe(TRIM)[0].nom).toBe('Avant');
        T.renommer(TRIM, f.id, '  Le plan <b>du</b> cours  ');
        expect(T.lireListe(TRIM)[0].nom).toBe('Le plan <b>du</b> cours');
    });
});

describe('tableau blanc · enregistrer le contenu', () => {
    it('écrit le contenu et date la fiche', async () => {
        const f = T.creer(TRIM, { groupeActif: GROUPE_A, jour: new Date(2020, 0, 1) });
        expect(await T.enregistrerContenu(TRIM, f.id, { version: 1, objets: [trait('a')] })).toBe(true);
        expect(cles.get(TRIM + '_tableauBlanc_' + f.id).objets.length).toBe(1);
        expect(T.lireListe(TRIM)[0].dateModification > f.dateModification).toBe(true);
    });

    it('⭐ l\'écriture échoue (plus de place) : l\'échec est RENDU, le contenu d\'avant reste, la fiche n\'est pas datée', async () => {
        const f = T.creer(TRIM, { groupeActif: GROUPE_A, jour: new Date(2031, 0, 1) });
        await T.enregistrerContenu(TRIM, f.id, { version: 1, objets: [trait('a')] });
        const dateAvant = T.lireListe(TRIM)[0].dateModification;
        pannes.ecriture = true;
        expect(await T.enregistrerContenu(TRIM, f.id, { version: 1, objets: [trait('a'), trait('b')] })).toBe(false);
        expect(cles.get(TRIM + '_tableauBlanc_' + f.id).objets.length).toBe(1);
        expect(T.lireListe(TRIM)[0].dateModification).toBe(dateAvant);
    });

    it('⭐ un tableau supprimé entre-temps n\'est pas réécrit : pas de contenu sans fiche', async () => {
        const f = T.creer(TRIM, { groupeActif: GROUPE_A });
        T.supprimer(TRIM, f.id);
        expect(await T.enregistrerContenu(TRIM, f.id, { version: 1, objets: [trait('a')] })).toBeNull();
        expect(cles.has(TRIM + '_tableauBlanc_' + f.id)).toBe(false);
    });
});

// =====================================================================
// LA RÉUNION DE DEUX CODEX : la fiche décide, le contenu suit
// =====================================================================
describe('tableau blanc · réunir deux codex : la fiche d\'un tableau et son contenu viennent ENSEMBLE', () => {
    const Codex = chargerCodex().Codex;
    const LISTE = TRIM + '_tableauxBlancs';
    const contenuDe = (id) => TRIM + '_tableauBlanc_' + id;
    const fiche = (id, plus = {}) => Object.assign({ id, nom: 'Tableau ' + id, fond: 'vierge', dateCreation: '2031-01-10T10:00:00Z', dateModification: '2031-01-10T10:00:00Z', groupeCoursId: 'GC_A' }, plus);
    const contenu = (...ids) => ({ version: 1, objets: ids.map((id) => trait(id)) });

    /** Ce qu'il y a ici après la réunion, pour les clés que la fusion écrit. */
    function reunir(local, externe, choix = {}) {
        const analyse = Codex._analyserFusion(local, externe, {});
        const apres = JSON.parse(JSON.stringify(local));
        const ecrites = Codex._clesAEcrire(analyse, choix);
        ecrites.forEach((k) => {
            const v = Codex._valeurApresFusion(k, local[k] === undefined ? null : local[k], externe, analyse, choix, {});
            if (v !== undefined) apres[k] = v;
        });
        return { analyse, apres, ecrites };
    }
    /** Aucune fiche sans contenu, aucun contenu sans fiche. */
    function coherent(donnees) {
        const ids = (donnees[LISTE] || []).map((f) => f.id).sort();
        const contenus = Object.keys(donnees).filter((k) => k.indexOf(TRIM + '_tableauBlanc_') === 0).map((k) => k.slice((TRIM + '_tableauBlanc_').length)).sort();
        return JSON.stringify(ids) === JSON.stringify(contenus);
    }

    it('⭐ un tableau seulement dans l\'autre codex vient avec son contenu, sans question ; celui d\'ici reste', () => {
        const local = { [LISTE]: [fiche('ICI')], [contenuDe('ICI')]: contenu('a') };
        const externe = { [LISTE]: [fiche('LABAS')], [contenuDe('LABAS')]: contenu('b', 'c') };
        const { analyse, apres, ecrites } = reunir(local, externe);
        expect(analyse.conflits).toEqual([]);
        expect(apres[LISTE].map((f) => f.id)).toEqual(['ICI', 'LABAS']);
        expect(apres[contenuDe('LABAS')]).toEqual(contenu('b', 'c'));
        expect(apres[contenuDe('ICI')]).toEqual(contenu('a'));
        expect(coherent(apres)).toBe(true);
        // Le contenu s'écrit AVANT la liste : une écriture interrompue ne laisse pas une fiche sans contenu.
        expect(ecrites.indexOf(contenuDe('LABAS'))).toBeLessThan(ecrites.indexOf(LISTE));
    });

    it('rien ici, tout là-bas (un appareil neuf) : les tableaux viennent entiers', () => {
        const externe = { [LISTE]: [fiche('L1'), fiche('L2')], [contenuDe('L1')]: contenu('a'), [contenuDe('L2')]: contenu('b') };
        const { apres } = reunir({}, externe);
        expect(apres[LISTE].map((f) => f.id)).toEqual(['L1', 'L2']);
        expect(coherent(apres)).toBe(true);
    });

    it('⭐ le même tableau écrit des deux côtés : UNE rangée ; « garder ici » ne change rien, « prendre l\'autre » prend la fiche ET le contenu', () => {
        const local = { [LISTE]: [fiche('T1', { dateModification: '2031-01-11T10:00:00Z' })], [contenuDe('T1')]: contenu('ici') };
        const externe = { [LISTE]: [fiche('T1', { dateModification: '2031-01-12T10:00:00Z', nom: 'Renommé là-bas' })], [contenuDe('T1')]: contenu('labas1', 'labas2') };
        const garde = reunir(local, externe, {});
        expect(garde.analyse.conflits).toEqual([{ cle: LISTE, id: 'T1' }]);
        expect(garde.apres).toEqual(local);
        const pris = reunir(local, externe, { [LISTE + '\nT1']: 'externe' });
        expect(pris.apres[LISTE][0].nom).toBe('Renommé là-bas');
        expect(pris.apres[contenuDe('T1')]).toEqual(contenu('labas1', 'labas2'));
        expect(coherent(pris.apres)).toBe(true);
    });

    it('⭐ deux fiches IDENTIQUES, deux contenus différents : la différence est montrée, pas tranchée en silence', () => {
        const local = { [LISTE]: [fiche('T1')], [contenuDe('T1')]: contenu('ici') };
        const externe = { [LISTE]: [fiche('T1')], [contenuDe('T1')]: contenu('labas') };
        const { analyse, apres } = reunir(local, externe, {});
        expect(analyse.conflits).toEqual([{ cle: LISTE, id: 'T1' }]);
        expect(apres[contenuDe('T1')]).toEqual(contenu('ici'));
        expect(reunir(local, externe, { [LISTE + '\nT1']: 'externe' }).apres[contenuDe('T1')]).toEqual(contenu('labas'));
    });

    it('le même tableau, identique des deux côtés : rien à dire, rien à écrire', () => {
        const d = { [LISTE]: [fiche('T1')], [contenuDe('T1')]: contenu('a') };
        const { analyse, ecrites } = reunir(d, JSON.parse(JSON.stringify(d)));
        expect(analyse.conflits).toEqual([]);
        expect(ecrites).toEqual([]);
    });

    it('⭐ l\'autre codex a une fiche sans son contenu : la fiche ne vient pas (elle s\'ouvrirait vide)', () => {
        const local = { [LISTE]: [fiche('ICI')], [contenuDe('ICI')]: contenu('a') };
        const externe = { [LISTE]: [fiche('ORPHELINE'), fiche('ENTIERE')], [contenuDe('ENTIERE')]: contenu('b') };
        const { apres } = reunir(local, externe);
        expect(apres[LISTE].map((f) => f.id)).toEqual(['ICI', 'ENTIERE']);
        expect(coherent(apres)).toBe(true);
    });

    it('⭐ l\'autre codex a un contenu sans fiche : il n\'entre pas', () => {
        const local = { [LISTE]: [fiche('ICI')], [contenuDe('ICI')]: contenu('a') };
        const externe = { [LISTE]: [fiche('ICI')], [contenuDe('ICI')]: contenu('a'), [contenuDe('FANTOME')]: contenu('z') };
        const { apres, ecrites } = reunir(local, externe);
        expect(ecrites).toEqual([]);
        expect(Object.prototype.hasOwnProperty.call(apres, contenuDe('FANTOME'))).toBe(false);
    });

    it('un tableau supprimé là-bas et gardé ici reste ici, entier (la réunion n\'efface rien)', () => {
        const local = { [LISTE]: [fiche('T1'), fiche('T2')], [contenuDe('T1')]: contenu('a'), [contenuDe('T2')]: contenu('b') };
        const externe = { [LISTE]: [fiche('T1')], [contenuDe('T1')]: contenu('a') };
        const { apres } = reunir(local, externe);
        expect(apres).toEqual(local);
    });

    it('le compte rendu nomme ce qui vient : « tableau du tableau blanc »', () => {
        const externe = { [LISTE]: [fiche('L1'), fiche('L2')], [contenuDe('L1')]: contenu('a'), [contenuDe('L2')]: contenu('b') };
        const analyse = Codex._analyserFusion({}, externe, {});
        expect(Codex._direCeQuiEntre(analyse, externe, {}).venues).toBe('2 tableaux du tableau blanc');
    });
});
