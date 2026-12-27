/**
 * Les notes changées par une correction de Luciole (consigne du 25 déc. 2026, js/notes-changees.js).
 *
 * Le VRAI `js/portfolio.js` (seul écrivain d'`indicesCP`) et le VRAI `js/notes-changees.js`, sur un faux magasin.
 * Les bancs déclarent une correction FICTIVE par `_pourEssai`, qui ne
 * part jamais dans `CORRECTIONS` (bloc « la liste publiée »). Les notes d'« après » sont celles que rend la pratique
 * du banc ; celles d'« avant » sont rangées dans `indicesCP`, sans marque, comme chez les gens aujourd'hui.
 *
 *   cd tests && npx vitest run unit/notes-changees-2026-12-25.test.js
 *
 * Break-tests (25 déc. 2026) : `suivi.ranger` appelé APRÈS `db.setSyncSiChange` rend « l'écart s'écrit avant l'indice »
 * rouge ; la marque jamais posée rend « la marque s'écrit même quand la note ne bouge pas » rouge ; la comparaison sans
 * regarder la pratique rend « pratique changée » rouge ; `_trimestreSuivi` qui rend toujours l'id rend le bloc « où l'on
 * ne suit pas » rouge ; un « avant » réécrit à la deuxième correction rend « la première ancienne note reste » rouge.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const clone = (x) => JSON.parse(JSON.stringify(x));

// Des noms manifestement fictifs (CLAUDE.md, règle 6).
const ELEVES = [
    { da: '2390001', prenom: 'Alix', nom: 'Alpaga' },
    { da: '2390002', prenom: 'Basile', nom: 'Baobab' },
    { da: '2390003', prenom: 'Cléo', nom: 'Cormoran' }
];
const FICTIVE = { version: '9.9.1', phrase: 'la moyenne fictive du banc compte maintenant la dernière production' };
const avant = (P, extra) => ({ actuel: Object.assign({ date: 'T0', pratique: 'p1', C: 100, P, noteConstructible: true, details: { calculViaPratique: true } }, extra || {}) });

/**
 * @param {Object} o - store ; notes ({ [da]: note sur 100 | null }) ; code (famille) ; pratiqueId ; etat ; corrections ;
 *                     demo, archive, service, anonyme ; trimestres ; refuserListe (la liste ne s'écrit pas)
 */
function monter(o) {
    const store = o.store || {};
    const ecritures = [];
    const db = {
        getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)),
        setSync: (k, v) => {
            if (o.refuserListe && k === 'a2026_notesChangees') return false;
            ecritures.push(k);
            store[k] = clone(v);
            return true;
        }
    };
    const fixees = [];
    const pratiqueId = 'pratiqueId' in o ? o.pratiqueId : 'p1';
    const pratique = pratiqueId === null ? null : {
        obtenirCode: () => o.code || 'SOM',
        calculerCompletion: () => 1,
        calculerPerformance: (da) => (o.notes[da] === null || o.notes[da] === undefined ? null : o.notes[da] / 100)
    };
    const globaux = {
        db,
        cle: (k) => 'a2026_' + k,
        obtenirDonneesSelonMode: (k) => (k === 'groupeEtudiants' ? clone(o.eleves || ELEVES) : []),
        resoudrePratiqueActive: () => ({ etat: o.etat || (pratique ? 'ok' : 'aucune'), id: pratiqueId, pratique }),
        estEnModeDemo: () => o.demo === true,
        estTrimestreArchive: () => o.archive === true,
        obtenirTrimestreId: () => 'a2026',
        obtenirTrimestres: () => o.trimestres || [{ id: 'h2026' }, { id: 'a2026', actif: true }],
        contexteActifEstService: () => o.service === true,
        estModeAnonymisation: () => o.anonyme === true,
        anonymiserNom: (da) => (o.anonyme ? 'Loyal Suricate ' + String(da).slice(-1) : null),
        NOTE_DE_PASSAGE: 0.6,
        NoteRetenue: {
            lire: (da) => (store.a2026_notesRetenues && store.a2026_notesRetenues[da]) || null,
            fixer: async (da, note, calculee) => { fixees.push([da, note, calculee]); store.a2026_notesRetenues = Object.assign({}, store.a2026_notesRetenues, { [da]: { note, calculeeAuMoment: calculee } }); return true; }
        }
    };
    const w = chargerScript('js/notes-changees.js', globaux);
    Object.assign(w, { estEnModeDemo: globaux.estEnModeDemo, estTrimestreArchive: globaux.estTrimestreArchive, obtenirTrimestreId: globaux.obtenirTrimestreId,
        obtenirTrimestres: globaux.obtenirTrimestres, contexteActifEstService: globaux.contexteActifEstService, estModeAnonymisation: globaux.estModeAnonymisation,
        anonymiserNom: globaux.anonymiserNom, NOTE_DE_PASSAGE: 0.6, NoteRetenue: globaux.NoteRetenue });
    chargerScript('js/portfolio.js', globaux, w);
    if (o.corrections !== null) w.NotesChangees._pourEssai({ corrections: o.corrections || [FICTIVE], demo: o.demoPermise === true });
    return { w, store, ecritures, fixees, NC: w.NotesChangees, calculer: () => w.calculerEtStockerIndicesCP() };
}

const STOCK = () => ({ a2026_indicesCP: { 2390001: avant(61.2), 2390002: avant(74.7), 2390003: avant(80), dateCalcul: 'T0' }, a2026_groupeEtudiants: clone(ELEVES) });
const NOTES = { 2390001: 58.4, 2390002: 75.1, 2390003: 80 };

describe('1 · une correction déclarée : l\'ancienne et la nouvelle note, pour chaque famille', () => {
    it.each(['SOM', 'STD', 'SPE', 'DEN', 'CIB'])('famille %s : la liste donne les deux notes', (code) => {
        const b = monter({ store: STOCK(), notes: NOTES, code });
        b.calculer();
        expect(b.store.a2026_notesChangees).toEqual({
            2390001: { avant: 61.2, maintenant: 58.4, pratique: 'p1', correction: '9.9.1', date: expect.any(String), vu: false },
            2390002: { avant: 74.7, maintenant: 75.1, pratique: 'p1', correction: '9.9.1', date: expect.any(String), vu: false }
        });
        expect(b.NC.aMontrer().map((l) => [l.nom, l.avant, l.maintenant, l.passage])).toEqual([
            ['Alix Alpaga', 61.2, 58.4, 'sous'],       // d'abord qui change de côté du seuil de réussite
            ['Basile Baobab', 74.7, 75.1, null]
        ]);
    });

    it('l\'écart s\'écrit AVANT l\'indice', () => {
        const b = monter({ store: STOCK(), notes: NOTES });
        b.calculer();
        expect(b.ecritures).toEqual(['a2026_notesChangees', 'a2026_indicesCP']);
    });

    it('la marque s\'écrit même quand la note ne bouge pas', () => {
        const b = monter({ store: STOCK(), notes: { 2390001: 61.2, 2390002: 74.7, 2390003: 80 } });
        b.calculer();
        expect(b.store.a2026_notesChangees).toBeUndefined();
        expect(b.ecritures).toEqual(['a2026_indicesCP']);
        ELEVES.forEach((e) => expect(b.store.a2026_indicesCP[e.da].actuel).toMatchObject({ correction: '9.9.1' }));
    });

    it('une fois marquée, une note qui bouge par une saisie n\'entre pas dans la liste', () => {
        const b = monter({ store: STOCK(), notes: { 2390001: 61.2, 2390002: 74.7, 2390003: 80 } });
        b.calculer();
        const b2 = monter({ store: b.store, notes: { 2390001: 40, 2390002: 74.7, 2390003: 80 } });
        b2.calculer();
        expect(b2.store.a2026_notesChangees).toBeUndefined();
        expect(b2.store.a2026_indicesCP['2390001'].actuel.P).toBe(40);
    });

    it('un écart de moins d\'un dixième n\'est pas un écart', () => {
        expect(monter({ notes: {} }).NC.differe(61.2, 61.2)).toBe(false);
        expect(monter({ notes: {} }).NC.differe(61.2, 61.3)).toBe(true);
        expect(monter({ notes: {} }).NC.differe(0.3, 0.2)).toBe(true);     // 0,1 en virgule flottante
        expect(monter({ notes: {} }).NC.differe(null, 0)).toBe(true);
        expect(monter({ notes: {} }).NC.differe(null, null)).toBe(false);
    });
});

describe('2 · une version sans correction déclarée, avec une note en retard : rien', () => {
    it('rien ne s\'affiche, rien de plus ne s\'écrit, aucune marque', () => {
        const b = monter({ store: STOCK(), notes: NOTES, corrections: [] });
        b.calculer();
        expect(b.store.a2026_notesChangees).toBeUndefined();
        expect(b.NC.aMontrer()).toEqual([]);
        expect(b.store.a2026_indicesCP['2390001'].actuel).not.toHaveProperty('correction');
        expect(b.store.a2026_indicesCP['2390001'].actuel.P).toBe(58.4);
    });

    it('une correction déclarée pour une AUTRE famille : la marque, pas de liste', () => {
        const b = monter({ store: STOCK(), notes: NOTES, code: 'SOM', corrections: [Object.assign({ familles: ['STD'] }, FICTIVE)] });
        b.calculer();
        expect(b.store.a2026_notesChangees).toBeUndefined();
        expect(b.store.a2026_indicesCP['2390001'].actuel.correction).toBe('9.9.1');
    });
});

describe('3 · les cas à tenir', () => {
    it('plusieurs groupes : un groupe non actif garde son ancienne note jusqu\'à son propre calcul', () => {
        const store = STOCK();
        store.a2026_indicesCP['2390009'] = avant(55);   // un élève d'un autre groupe
        store.a2026_groupeEtudiants.push({ da: '2390009', prenom: 'Dario', nom: 'Dromadaire' });
        const b = monter({ store, notes: NOTES });
        b.calculer();
        expect(b.store.a2026_indicesCP['2390009']).toEqual(avant(55));   // ni recalculée, ni marquée
        // Son groupe devient actif : son calcul la compare à son tour, et la liste s'allonge.
        const b2 = monter({ store: b.store, notes: { 2390009: 61 }, eleves: [{ da: '2390009', prenom: 'Dario', nom: 'Dromadaire' }] });
        b2.calculer();
        expect(Object.keys(b2.store.a2026_notesChangees).sort()).toEqual(['2390001', '2390002', '2390009']);
        expect(b2.NC.aMontrer().map((l) => [l.nom, l.passage])).toEqual([['Alix Alpaga', 'sous'], ['Dario Dromadaire', 'dessus'], ['Basile Baobab', null]]);
    });

    it('pratique changée par l\'enseignant·e : rien dans la liste', () => {
        const b = monter({ store: STOCK(), notes: NOTES, pratiqueId: 'p2' });
        b.calculer();
        expect(b.store.a2026_notesChangees).toBeUndefined();
        expect(b.store.a2026_indicesCP['2390001'].actuel).toMatchObject({ pratique: 'p2', P: 58.4, correction: '9.9.1' });
    });

    it('pratique retirée : rien dans la liste, et le zéro « non constructible » n\'est pas lu comme une note', () => {
        const b = monter({ store: STOCK(), notes: {}, pratiqueId: null });
        b.calculer();
        expect(b.store.a2026_notesChangees).toBeUndefined();
        expect(b.store.a2026_indicesCP['2390001'].actuel).toMatchObject({ pratique: null, noteConstructible: false, correction: '9.9.1' });
    });

    it('note retenue déjà fixée : l\'élève n\'est pas dans la liste', () => {
        const store = STOCK();
        store.a2026_notesRetenues = { 2390001: { note: 62, calculeeAuMoment: 61.2 } };
        const b = monter({ store, notes: NOTES });
        b.calculer();
        expect(Object.keys(b.store.a2026_notesChangees)).toEqual(['2390002']);
    });

    it.each([
        ['trimestre archivé (clos)', { archive: true }],
        ['trimestre qu\'un plus récent a remplacé', { trimestres: [{ id: 'a2026', actif: true }, { id: 'h2027' }] }],
        ['la démo', { demo: true }],
        ['un service d\'aide', { service: true }]
    ])('%s : jamais comparé, jamais marqué, jamais dans la liste', (_nom, options) => {
        const b = monter(Object.assign({ store: STOCK(), notes: NOTES }, options));
        b.calculer();
        expect(b.store.a2026_notesChangees).toBeUndefined();
        expect(b.store.a2026_indicesCP['2390001'].actuel).not.toHaveProperty('correction');
        expect(b.NC.aMontrer()).toEqual([]);
    });

    it('une liste déjà rangée ne se montre pas dans un trimestre clos', () => {
        const b = monter({ store: STOCK(), notes: NOTES });
        b.calculer();
        expect(b.NC.aMontrer().length).toBe(2);
        expect(monter({ store: b.store, notes: NOTES, archive: true }).NC.aMontrer()).toEqual([]);
        expect(monter({ store: b.store, notes: NOTES, demo: true }).NC.aMontrer()).toEqual([]);
    });

    it('codex d\'une version antérieure : ses entrées sans marque se comparent ; une marque inconnue ne conclut rien', () => {
        const store = STOCK();
        store.a2026_indicesCP['2390002'] = avant(74.7, { correction: '12.0.0' });   // rangée par une version plus récente que celle-ci
        const b = monter({ store, notes: NOTES });
        b.calculer();
        expect(Object.keys(b.store.a2026_notesChangees)).toEqual(['2390001']);
    });

    it('mode anonymisé : les noms de remplacement', () => {
        const b = monter({ store: STOCK(), notes: NOTES, anonyme: true });
        b.calculer();
        expect(b.NC.aMontrer().map((l) => l.nom)).toEqual(['Loyal Suricate 1', 'Loyal Suricate 2']);
    });

    it('note absente d\'un côté : la ligne existe, sans lire le zéro', () => {
        const store = STOCK();
        store.a2026_indicesCP['2390001'] = avant(0, { noteConstructible: false });
        const b = monter({ store, notes: { 2390001: 58.4, 2390002: null, 2390003: 80 } });
        b.calculer();
        expect(b.NC.aMontrer().map((l) => [l.nom, l.avant, l.maintenant, l.passage])).toEqual([
            ['Alix Alpaga', null, 58.4, null],
            ['Basile Baobab', 74.7, null, null]
        ]);
    });

    it('un·e élève retiré·e du trimestre n\'est plus montré·e', () => {
        const b = monter({ store: STOCK(), notes: NOTES });
        b.calculer();
        b.store.a2026_groupeEtudiants = ELEVES.slice(1);
        expect(b.NC.aMontrer().map((l) => l.nom)).toEqual(['Basile Baobab']);
    });
});

describe('4 · deux corrections, « J\'ai vu », « Garder l\'ancienne note »', () => {
    const DEUX = [FICTIVE, { version: '9.9.2', phrase: 'la seconde correction fictive du banc' }];

    it('deux corrections se suivent sans « J\'ai vu » : la PREMIÈRE ancienne note reste', () => {
        const b = monter({ store: STOCK(), notes: NOTES });
        b.calculer();
        const b2 = monter({ store: b.store, notes: { 2390001: 57, 2390002: 74.7, 2390003: 80 }, corrections: DEUX });
        b2.calculer();
        expect(b2.store.a2026_notesChangees).toEqual({
            2390001: { avant: 61.2, maintenant: 57, pratique: 'p1', correction: '9.9.2', date: expect.any(String), vu: false }
            // Basile : revenu à 74,7, sa note d'avant la première correction ; sa ligne part.
        });
    });

    it('tant que la ligne attend, « Maintenant » suit la note du jour', () => {
        const b = monter({ store: STOCK(), notes: NOTES });
        b.calculer();
        const b2 = monter({ store: b.store, notes: { 2390001: 59, 2390002: 75.1, 2390003: 80 } });
        b2.calculer();
        expect(b2.store.a2026_notesChangees['2390001']).toMatchObject({ avant: 61.2, maintenant: 59 });
    });

    it('« J\'ai vu » : la ligne ne revient plus ; une correction suivante repart de la note vue', async () => {
        const b = monter({ store: STOCK(), notes: NOTES });
        b.calculer();
        const liste = clone(b.store.a2026_notesChangees);
        Object.keys(liste).forEach((da) => { liste[da].vu = true; });
        b.store.a2026_notesChangees = liste;
        expect(b.NC.aMontrer()).toEqual([]);
        const b2 = monter({ store: b.store, notes: { 2390001: 57, 2390002: 75.1, 2390003: 80 }, corrections: DEUX });
        b2.calculer();
        expect(b2.NC.aMontrer().map((l) => [l.nom, l.avant, l.maintenant])).toEqual([['Alix Alpaga', 58.4, 57]]);
    });

    it('« Garder l\'ancienne note » : la Note retenue reçoit l\'ancienne et la nouvelle ; la ligne le retient', async () => {
        const b = monter({ store: STOCK(), notes: NOTES });
        b.calculer();
        expect(await b.NC.garderLAncienne('2390001')).toBe(true);
        expect(b.fixees).toEqual([['2390001', 61.2, 58.4]]);
        expect(b.store.a2026_notesChangees['2390001'].gardee).toBe(true);
        expect(b.NC.aMontrer().map((l) => [l.nom, l.gardee])).toEqual([['Alix Alpaga', true], ['Basile Baobab', false]]);
    });

    it('pas d\'ancienne note à garder quand elle n\'était pas constructible', async () => {
        const store = STOCK();
        store.a2026_indicesCP['2390001'] = avant(0, { noteConstructible: false });
        const b = monter({ store, notes: NOTES });
        b.calculer();
        expect(await b.NC.garderLAncienne('2390001')).toBe(false);
        expect(b.fixees).toEqual([]);
    });

    it('une note retenue fixée ailleurs depuis : la ligne n\'a plus lieu d\'être', () => {
        const b = monter({ store: STOCK(), notes: NOTES });
        b.calculer();
        b.store.a2026_notesRetenues = { 2390002: { note: 76, calculeeAuMoment: 75.1 } };
        expect(b.NC.aMontrer().map((l) => l.nom)).toEqual(['Alix Alpaga']);
    });
});

describe('5 · la liste qui ne s\'écrit pas', () => {
    it('l\'ancienne note reste dans indicesCP, sans marque : le prochain calcul la comparera', () => {
        const b = monter({ store: STOCK(), notes: NOTES, refuserListe: true });
        b.calculer();
        expect(b.store.a2026_notesChangees).toBeUndefined();
        expect(b.store.a2026_indicesCP['2390001']).toEqual(avant(61.2));
        expect(b.store.a2026_indicesCP['2390002']).toEqual(avant(74.7));
        expect(b.store.a2026_indicesCP['2390003'].actuel.correction).toBe('9.9.1');
        const b2 = monter({ store: b.store, notes: NOTES });
        b2.calculer();
        expect(Object.keys(b2.store.a2026_notesChangees)).toEqual(['2390001', '2390002']);
    });
});

describe('5 bis · une correction qui ne touche que certaines pratiques (`concerne`, 1.300.0)', () => {
    const avecPratique = (entree) => Object.assign(STOCK(), { a2026_pratiquesConfigurables: [Object.assign({ id: 'p1' }, entree)] });
    const CIBLEE = [Object.assign({ concerne: (e) => !!(e && e.config) }, FICTIVE)];

    it('la pratique touchée : l\'écart est rangé', () => {
        const b = monter({ store: avecPratique({ config: {} }), notes: NOTES, corrections: CIBLEE });
        b.calculer();
        expect(Object.keys(b.store.a2026_notesChangees)).toContain('2390001');
    });

    it('une autre pratique, dont la note était en retard : la marque, jamais la liste', () => {
        const b = monter({ store: avecPratique({}), notes: NOTES, corrections: CIBLEE });
        b.calculer();
        expect(b.store.a2026_notesChangees).toBeUndefined();
        expect(b.store.a2026_indicesCP['2390001'].actuel.correction).toBe('9.9.1');
    });
});

describe('6 · la liste publiée', () => {
    const source = readFileSync(path.join(racine, 'js', 'notes-changees.js'), 'utf8');

    it('aucune correction fictive ne part ; chaque correction déclarée a un numéro et une phrase sans point final', () => {
        const NC = monter({ notes: {}, corrections: null }).NC;
        expect(source).not.toMatch(/9\.9\.\d|fictive du banc/);
        NC.CORRECTIONS.forEach((c) => {
            expect(c.version).toMatch(/^\d+\.\d+\.\d+$/);
            expect(typeof c.phrase).toBe('string');
            expect(c.phrase.trim()).not.toMatch(/[.!?]$/);
            if (c.familles !== undefined) c.familles.forEach((f) => expect(['SOM', 'STD', 'SPE', 'DEN', 'CIB']).toContain(f));
        });
        expect(new Set(NC.CORRECTIONS.map((c) => c.version)).size).toBe(NC.CORRECTIONS.length);
    });

    it('le module n\'écrit que sa clé, jamais dans les évaluations', () => {
        expect(source).not.toMatch(/evaluationsSauvegardees/);
        const ecrites = [...source.matchAll(/db\.setSync\(cle\((\w+)\)/g)].map((m) => m[1]);
        expect(ecrites.length).toBeGreaterThan(0);
        expect(new Set(ecrites)).toEqual(new Set(['CLE']));
    });
});
