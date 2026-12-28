import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

// SENTINELLE — 1.305, LOT D DU MÉNAGE : UNE CARTE DUPLIQUÉE GARDE SES NOTES DE SÉANCE (#629, M7).
// Consigne : CONSIGNE-2026-12-27-menage-du-code.md, lot D. Rapport : plans de travail/RAPPORT-2026-12-27-menage-du-code.md.
//
// LE DÉFAUT. Les notes d'une leçon (Notes, activités de la séance) vivent hors de la carte, dans
// `planification_seances`, sous `<carte>::<leçon>`. Dupliquer une carte gardait les ids des leçons et donnait un id
// de carte neuf : la copie cherchait ses notes sous `<copie>::<leçon>`, où rien n'était écrit. Elle s'ouvrait avec
// des leçons vides. Les objectifs, eux, vivent dans la carte depuis le 6 août 2026 et suivaient déjà.
//
// Sentinelle COMPORTEMENTALE : les deux vrais modules, un faux stockage. Le nom se demande maintenant dans la
// fenêtre de l'application (`uiDialogues.demanderSaisie`), plus dans celle du navigateur.
//
// BREAK-TEST (27 déc. 2026) : jouée sur la 1.304.0 (9edeb4e), les cinq essais rougissent (le harnais n'y offre plus la
// fenêtre du navigateur) ; l'essai 1 y rougit d'abord sur les notes absentes de la copie.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CARTES = 'a2026_planification_mindmap', SEANCES = 'a2026_planification_seances';
const bloc = (n, type, extra) => Object.assign({ id: 'planif-noeud_' + n, type, titre: 'Bloc ' + n, description: '', x: n * 10, y: 0,
    parent: null, enfants: [], metadata: {}, cloneSourceId: null }, extra || {});
const NOTE_1 = { notes: 'Lire le chapitre 2 avant la séance.', activites: { act_1: { titre: 'Discussion', duree: 20, productionId: null } } };
const NOTE_3 = { notes: 'Retour sur la rédaction.', activites: {} };

function monter(options) {
    options = options || {};
    const store = {
        [CARTES]: {
            index: { active: 'carte_1', compteurCartes: 1, cartes: [{ id: 'carte_1', nom: 'Ma carte', dateCreation: '2026-11-01T00:00:00.000Z' }] },
            cartes: { carte_1: { compteur: 3, compteurLiens: 0, liens: [], noeuds: [
                bloc(1, 'lecon', { metadata: { objectifs: [{ id: 'obj_1', texte: 'Distinguer le thème du propos' }] } }),
                bloc(2, 'activite'),
                bloc(3, 'lecon')
            ] } }
        },
        [SEANCES]: { 'carte_1::planif-noeud_1': NOTE_1, 'carte_1::planif-noeud_3': NOTE_3, 'carte_9::planif-noeud_1': { notes: 'Une autre carte.' } }
    };
    const ecritures = [];
    const db = {
        getSync: (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : (d !== undefined ? d : null)),
        setSync: (k, v) => { ecritures.push(k); store[k] = JSON.parse(JSON.stringify(v)); }
    };
    const fauxElement = () => ({
        style: {}, dataset: {}, innerHTML: '', textContent: '', value: '',
        classList: { add() {}, remove() {}, contains: () => false, toggle() {} },
        setAttribute() {}, getAttribute: () => null, appendChild() {}, remove() {}, click() {}, focus() {},
        addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
        closest: () => null, contains: () => false, offsetWidth: 140, offsetHeight: 50
    });
    const questions = [];
    const globaux = {
        db, cle: (k) => 'a2026_' + k, cleSource: (k, t) => t + '_' + k,
        echapperHtml: (t) => String(t ?? ''),
        requestAnimationFrame: (fn) => { fn(); return 0; },
        prompt: () => { throw new Error('la fenêtre du navigateur ne doit plus être appelée'); },
        uiDialogues: { demanderSaisie: async (o) => { questions.push(o); return 'reponse' in options ? options.reponse : o.valeurInitiale; } },
        document: {
            getElementById: () => null, querySelectorAll: () => [], querySelector: () => null,
            addEventListener: () => {}, createElement: fauxElement, createElementNS: fauxElement,
            body: { appendChild() {}, removeChild() {} }
        }
    };
    const win = {};
    if (options.clos) win.refuserSiTrimestreClos = () => true;
    chargerScript('js/planification-donnees.js', globaux, win);
    chargerScript('js/planification-carte.js', globaux, win);
    win.planificationCarte.chargerCarte('carte_1');   // la carte est à l'écran, comme quand on ouvre le menu « ⋮ »
    ecritures.length = 0;
    return { win, store, ecritures, questions, carte: win.planificationCarte };
}

describe('1.305, lot D — une carte dupliquée garde ses notes de séance (#629, M7)', () => {
    it('la copie a les notes de chaque leçon et ses objectifs ; l\'original et les autres cartes ne bougent pas', async () => {
        const b = monter();
        b.carte.sauvegarder();   // la carte à l'écran s'enregistre dans sa forme d'aujourd'hui : c'est elle, l'original
        const avant = JSON.stringify([b.store[CARTES].cartes.carte_1, b.store[SEANCES]['carte_1::planif-noeud_1'], b.store[SEANCES]['carte_1::planif-noeud_3'], b.store[SEANCES]['carte_9::planif-noeud_1']]);
        const id = await b.carte.dupliquerCarte('carte_1');
        expect(id).toBe('carte_2');
        expect(b.store[SEANCES]['carte_2::planif-noeud_1']).toEqual(NOTE_1);
        expect(b.store[SEANCES]['carte_2::planif-noeud_3']).toEqual(NOTE_3);
        expect(Object.keys(b.store[SEANCES]).sort()).toEqual(['carte_1::planif-noeud_1', 'carte_1::planif-noeud_3', 'carte_2::planif-noeud_1', 'carte_2::planif-noeud_3', 'carte_9::planif-noeud_1']);
        const lecon = b.store[CARTES].cartes.carte_2.noeuds.find((n) => n.id === 'planif-noeud_1');
        expect(lecon.metadata.objectifs).toEqual([{ id: 'obj_1', texte: 'Distinguer le thème du propos' }]);
        expect(JSON.stringify([b.store[CARTES].cartes.carte_1, b.store[SEANCES]['carte_1::planif-noeud_1'], b.store[SEANCES]['carte_1::planif-noeud_3'], b.store[SEANCES]['carte_9::planif-noeud_1']])).toBe(avant);
    });

    it('modifier la note de la copie ne touche pas celle de l\'original (copie profonde, activités comprises)', async () => {
        const b = monter();
        await b.carte.dupliquerCarte('carte_1');
        const seances = JSON.parse(JSON.stringify(b.store[SEANCES]));
        seances['carte_2::planif-noeud_1'].notes = 'Réécrite dans la copie.';
        seances['carte_2::planif-noeud_1'].activites.act_1.duree = 45;
        b.store[SEANCES] = seances;
        expect(b.store[SEANCES]['carte_1::planif-noeud_1']).toEqual(NOTE_1);
        // Et l'inverse, par la porte du module : la clé d'une note de la copie n'est pas celle de l'original.
        expect(b.carte.cleNoteLecon('planif-noeud_1', 'carte_2')).not.toBe(b.carte.cleNoteLecon('planif-noeud_1', 'carte_1'));
    });

    it('le nom se demande dans la fenêtre de l\'application : mots, nom proposé, et le nom saisi est celui de la copie', async () => {
        const b = monter({ reponse: '  Séquence du récit, version B  ' });
        await b.carte.dupliquerCarte('carte_1');
        expect(b.questions).toEqual([{ titre: 'Dupliquer la carte', message: 'Nom de la copie', valeurInitiale: 'Ma carte (copie)', texteConfirmer: 'Dupliquer' }]);
        expect(b.store[CARTES].index.cartes.map((c) => c.nom)).toEqual(['Ma carte', 'Séquence du récit, version B']);
        const corps = tranche(readFileSync(path.join(racine, 'js/planification-carte.js'), 'utf8'), 'async function dupliquerCarte(', 'function changerCarte(');
        expect(corps).not.toMatch(/\bprompt\(/);
    });

    it('question annulée, ou trimestre clos : aucune carte, aucune note écrite', async () => {
        const annule = monter({ reponse: null });
        expect(await annule.carte.dupliquerCarte('carte_1')).toBe(null);
        expect(annule.store[CARTES].index.cartes).toHaveLength(1);
        expect(Object.keys(annule.store[SEANCES])).toHaveLength(3);

        const clos = monter({ clos: true });
        expect(await clos.carte.dupliquerCarte('carte_1')).toBe(null);
        expect(clos.ecritures).not.toContain(SEANCES);
        expect(Object.keys(clos.store[SEANCES])).toHaveLength(3);
        expect(clos.store[CARTES].cartes.carte_2).toBeUndefined();
    });

    it('dupliquer deux fois : chaque copie reçoit ses notes, sans écraser celles de la première', async () => {
        const b = monter();
        await b.carte.dupliquerCarte('carte_1');
        const s = JSON.parse(JSON.stringify(b.store[SEANCES])); s['carte_2::planif-noeud_1'].notes = 'Propre à la première copie.'; b.store[SEANCES] = s;
        expect(await b.carte.dupliquerCarte('carte_1')).toBe('carte_3');
        expect(b.store[SEANCES]['carte_3::planif-noeud_1']).toEqual(NOTE_1);
        expect(b.store[SEANCES]['carte_2::planif-noeud_1'].notes).toBe('Propre à la première copie.');
    });
});
