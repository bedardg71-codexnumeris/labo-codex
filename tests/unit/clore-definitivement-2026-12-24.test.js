import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// =====================================================================
// « CLORE DÉFINITIVEMENT » — le second temps de la clôture (24 déc. 2026)
// =====================================================================
//
// Décisions de Grégoire (24 déc. 2026, 8 h 28 à 8 h 41) : après le délai de révision de notes, un trimestre
// clos est détruit dans Luciole ; le fichier anonymisé est offert, pas obligatoire ; il ne reste qu'une
// trace sans nom ; l'accueil rappelle un trimestre clos qui porte encore des noms.
//
// Ce banc juge la LOGIQUE de `js/cloture-trimestre.js` sur des trimestres FICTIFS (tous les noms sont
// inventés). `supprimerTrimestre` est un DOUBLE qui retire les clés portant l'id, comme le vrai : le vrai
// (js/trimestres.js) est jugé dans le navigateur par tests/integration/clore-definitivement-2026-12-24.spec.js.
//
// TÉMOINS : chaque garde a sa contre-épreuve par mutation de la source en mémoire ; une mutation qui ne
// remplace rien est refusée (« Témoin inerte »).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SOURCE = readFileSync(path.join(racine, 'js/cloture-trimestre.js'), 'utf8');

const CLOS = 'a2031';
const OUVERT = 'e2032';
const ACTIF = 'h2032';
const NOMS = ['Latulipe', 'Tremblay', 'Rose', 'Éloïse', '2031001', '2031002'];

function base() {
    return {
        trimestres: [
            { id: CLOS, nom: 'Automne 2031', actif: false, archive: true, dateFin: '2031-12-20', codexDataAnonyme: { nom: 'codex-data-anonyme-a2031-2031-12-20.json', date: '2031-12-20' } },
            { id: OUVERT, nom: 'Été 2032', actif: false, archive: false },
            { id: ACTIF, nom: 'Hiver 2032', actif: true, archive: false },
            { id: 'demo', nom: 'Démonstration', actif: false, archive: true, dateFin: '2031-01-01', isDemo: true }
        ],
        [CLOS + '_groupeEtudiants']: [
            { id: 1, da: '2031001', prenom: 'Rose', nom: 'Latulipe', groupe: '00001', sa: '', caf: '' },
            { id: 2, da: '2031002', prenom: 'Éloïse', nom: 'Tremblay', groupe: '00001', sa: '', caf: '' }
        ],
        [CLOS + '_evaluationsSauvegardees']: [{ id: 'EV1', etudiantDA: '2031001', etudiantNom: 'Rose Latulipe' }],
        [CLOS + '_corbeilleFichiers']: [{ id: 'F1', nom: 'Latulipe-analyse.pdf' }],
        ['snapshot_' + CLOS + '_ressources']: { cartouches: [] },
        [ACTIF + '_groupeEtudiants']: [{ id: 11, da: '2032011', prenom: 'Florence', nom: 'Gauthier', groupe: '00001' }],
        pseudonymeCodexData: 'Harfang du Nord'
    };
}

/** Le vrai formateur de dates de l'application (« 1er » au premier du mois). */
function lireFormateur() {
    const w = {};
    new Function('window', readFileSync(path.join(racine, 'js/date-en-lettres.js'), 'utf8'))(w);
    return w.dateEnLettres;
}

function monter(options) {
    options = options || {};
    const store = options.store || base();
    const copie = (v) => (v === undefined || v === null ? v : JSON.parse(JSON.stringify(v)));
    const journal = [];
    const db = {
        getSync: (k, d) => (k in store ? copie(store[k]) : d),
        setSync(k, v) { journal.push('ecrit:' + k); store[k] = copie(v); return true; },
        flush: async () => { journal.push('flush'); }
    };
    const win = {};
    new Function('window', 'document', 'console', options.source || SOURCE)(win, {}, console);
    Object.assign(win, {
        db,
        dateEnLettres: lireFormateur(),
        echapperHtml: (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
        obtenirTrimestres: () => db.getSync('trimestres', []),
        supprimerTrimestre: options.supprimerTrimestre || (async (id) => {
            journal.push('supprime:' + id);
            const t = db.getSync('trimestres', []).find((x) => x.id === id);
            if (t.actif) return { success: false, error: 'actif' };
            Object.keys(store).filter((k) => k !== 'trimestres' && k.includes(id)).forEach((k) => { delete store[k]; });
            store.trimestres = store.trimestres.filter((x) => x.id !== id);
            return { success: true, nbCles: 4, nom: t.nom, fichiers: { retires: 0, echecs: 0, nonVerifie: false } };
        })
    });
    return { win, db, store, journal, C: win.ClotureTrimestre };
}

function muter(avant, apres) {
    if (!SOURCE.includes(avant)) throw new Error('Témoin inerte : « ' + avant + ' » absent de la source');
    return SOURCE.replace(avant, apres);
}

describe('Clore définitivement — le trimestre clos est détruit, il ne reste qu\'une trace sans nom', () => {
    it('⭐ après le geste : plus une clé du trimestre, plus un nom d\'élève dans tout le stockage, les autres trimestres intacts', async () => {
        const { C, store } = monter();
        const r = await C.cloreDefinitivement(CLOS);

        expect(r.success).toBe(true);
        expect(Object.keys(store).filter((k) => k.includes(CLOS))).toEqual([]);
        expect(store.trimestres.map((t) => t.id)).toEqual([OUVERT, ACTIF, 'demo']);
        const tout = JSON.stringify(store);
        NOMS.forEach((n) => expect(tout).not.toContain(n));
        // Ce qui n'est pas ce trimestre reste.
        expect(store[ACTIF + '_groupeEtudiants'][0].nom).toBe('Gauthier');
        expect(store.pseudonymeCodexData).toBe('Harfang du Nord');
    });

    it('⭐ la trace : le trimestre, ses dates, un NOMBRE d\'élèves, le nom du fichier fait à « Clore » ; aucun autre champ', async () => {
        const { C, store } = monter();
        const r = await C.cloreDefinitivement(CLOS);
        const traces = store.trimestresClosDefinitivement;

        expect(traces).toHaveLength(1);
        expect(Object.keys(traces[0]).sort()).toEqual(['closDefinitivementLe', 'dateFin', 'eleves', 'fichier', 'id', 'nom']);
        expect(traces[0]).toMatchObject({ id: CLOS, nom: 'Automne 2031', dateFin: '2031-12-20', eleves: 2, fichier: 'codex-data-anonyme-a2031-2031-12-20.json' });
        expect(traces[0].closDefinitivementLe).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(r.trace).toEqual(traces[0]);
        expect(C.tracesGardees()).toEqual(traces);
    });

    it('le fichier enregistré pendant le geste prime sur celui de « Clore » ; sans aucun fichier, la trace dit `null`', async () => {
        const avec = monter();
        await avec.C.cloreDefinitivement(CLOS, { fichier: 'nouveau.json' });
        expect(avec.store.trimestresClosDefinitivement[0].fichier).toBe('nouveau.json');

        const store = base();
        delete store.trimestres[0].codexDataAnonyme;
        const sans = monter({ store });
        await sans.C.cloreDefinitivement(CLOS);
        expect(sans.store.trimestresClosDefinitivement[0].fichier).toBeNull();
    });

    it('la trace s\'écrit APRÈS la destruction, et une seconde clôture garde la première trace', async () => {
        const { C, store, journal } = monter();
        await C.cloreDefinitivement(CLOS);
        expect(journal).toEqual(['supprime:' + CLOS, 'ecrit:trimestresClosDefinitivement', 'flush']);

        store.trimestres.push({ id: 'a2030', nom: 'Automne 2030', actif: false, archive: true, dateFin: '2030-12-19' });
        await C.cloreDefinitivement('a2030');
        expect(store.trimestresClosDefinitivement.map((t) => t.id)).toEqual([CLOS, 'a2030']);
    });

    it('⭐ REFUSÉS sans rien toucher : un trimestre ouvert, le trimestre actif, un trimestre inconnu', async () => {
        const { C, store, journal } = monter();
        const avant = JSON.stringify(store);
        const M = C.MOTS;

        expect(await C.cloreDefinitivement(OUVERT)).toEqual({ success: false, error: M.definitif.nonClos });
        expect(await C.cloreDefinitivement(ACTIF)).toEqual({ success: false, error: M.definitif.nonClos });
        expect(await C.cloreDefinitivement('x9999')).toEqual({ success: false, error: M.erreurs.introuvable });
        expect(JSON.stringify(store)).toBe(avant);
        expect(journal).toEqual([]);
    });

    it('un trimestre clos mais CONSULTÉ (donc actif) est refusé avec ses mots', async () => {
        const store = base();
        store.trimestres[0].actif = true;
        const { C, journal } = monter({ store });
        expect(await C.cloreDefinitivement(CLOS)).toEqual({ success: false, error: C.MOTS.definitif.actif });
        expect(journal).toEqual([]);
    });

    it('⭐ une destruction REFUSÉE ne laisse aucune trace', async () => {
        const { C, store } = monter({ supprimerTrimestre: async () => ({ success: false, error: 'panne' }) });
        const r = await C.cloreDefinitivement(CLOS);
        expect(r).toMatchObject({ success: false, error: 'panne' });
        expect(store.trimestresClosDefinitivement).toBeUndefined();
        expect(store[CLOS + '_groupeEtudiants']).toHaveLength(2);
    });
});

describe('Clore définitivement — le rappel de l\'accueil', () => {
    it('⭐ rappelle les trimestres clos, jamais un ouvert, l\'actif ni la démo', () => {
        const { C } = monter();
        expect(C.trimestresARappeler().map((t) => t.id)).toEqual([CLOS]);
        const html = C.genererRappel();
        expect(html).toContain('Automne 2031');
        expect(html).toContain('20 décembre 2031');
        expect(html).toContain('data-action="confirmerClotureDefinitive" data-param="' + CLOS + '"');
        expect(html).not.toContain('Été 2032');
        expect(html).not.toContain('Démonstration');
    });

    it('après la clôture définitive, le rappel se tait', async () => {
        const { C } = monter();
        await C.cloreDefinitivement(CLOS);
        expect(C.genererRappel()).toBe('');
    });

    it('⭐ sécurité : un nom de trimestre qui porte du HTML est échappé dans le rappel', () => {
        const store = base();
        store.trimestres[0].nom = '<img src=x onerror=1>';
        const { C } = monter({ store });
        const html = C.genererRappel();
        expect(html).not.toContain('<img');
        expect(html).toContain('&lt;img');
    });

    it('`refusDefinitif` rend `null` pour un trimestre clos et quitté', () => {
        const { C } = monter();
        expect(C.refusDefinitif(CLOS)).toBeNull();
    });
});

describe('Clore définitivement — contre-épreuves (chaque garde peut rougir)', () => {
    it('TÉMOIN — sans la garde « clos », un trimestre OUVERT est détruit', async () => {
        const { C, store } = monter({ source: muter('if (!t.archive) return MOTS.definitif.nonClos;', '') });
        await C.cloreDefinitivement(OUVERT);
        expect(store.trimestres.map((t) => t.id)).not.toContain(OUVERT);
    });

    it('TÉMOIN — une trace écrite malgré le refus est vue', async () => {
        const source = muter("if (!resultat || !resultat.success) return Object.assign({ success: false }, resultat);", '');
        const { C, store } = monter({ source, supprimerTrimestre: async () => ({ success: false, error: 'panne' }) });
        await C.cloreDefinitivement(CLOS);
        expect(store.trimestresClosDefinitivement).toHaveLength(1);
    });

    it('TÉMOIN — une trace qui emporterait les fiches porterait les noms', async () => {
        const source = muter("eleves: Array.isArray(fiches) ? fiches.length : 0,", "eleves: fiches,");
        const { C, store } = monter({ source });
        await C.cloreDefinitivement(CLOS);
        expect(JSON.stringify(store)).toContain('Latulipe');
    });

    it('TÉMOIN — sans l\'exclusion de la démo, le rappel la nomme', () => {
        const { C } = monter({ source: muter('t.archive === true && !t.actif && !estLaDemo(t)', 't.archive === true && !t.actif') });
        expect(C.genererRappel()).toContain('Démonstration');
    });

    it('TÉMOIN — sans l\'échappement, le HTML d\'un nom de trimestre passe', () => {
        const store = base();
        store.trimestres[0].nom = '<img src=x onerror=1>';
        const { C } = monter({ store, source: muter('var e = window.echapperHtml;', 'var e = function(t) { return t; };') });
        expect(C.genererRappel()).toContain('<img');
    });
});
