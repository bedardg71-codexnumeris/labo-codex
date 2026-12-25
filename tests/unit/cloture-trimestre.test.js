import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// =====================================================================
// 1.293, lot D — LE GESTE DE CLÔTURE EN TROIS ÉTAPES (23 déc. 2026)
// =====================================================================
//
// `js/cloture-trimestre.js` : garder un codex data anonymisé, effacer les services adaptés et la mesure
// d'aide, clore. Ce banc juge la LOGIQUE (sans écran) sur deux trimestres FICTIFS aux élèves différents :
// a2031 (celui qu'on clôt, QUITTÉ) et h2032 (l'actif). Le piège de la consigne : tout calcul et `cle()`
// lisent le trimestre actif ; un fichier fait à la clôture prendrait donc les élèves de h2032.
// La fenêtre elle-même est jugée dans le navigateur (tests/integration/cloture-trimestre-1293.spec.js).
//
// Tous les noms sont inventés. Les VRAIS modules tournent : reserve.js (la lecture par `<id>_…`),
// codex-data-anonyme.js (le moteur), cloture-trimestre.js. Seuls la base et `archiverTrimestre` sont des doubles.
//
// TÉMOINS : chaque garde a sa contre-épreuve par mutation de la source EN MÉMOIRE (`avecMutation`) ; une
// mutation qui ne remplace rien est refusée (« Témoin inerte »).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SOURCE = readFileSync(path.join(racine, 'js/cloture-trimestre.js'), 'utf8');

const CLOS = 'a2031';
const ACTIF = 'h2032';
const PSEUDO = 'Harfang du Nord';

const ELEVES_CLOS = [
    { id: 1, da: '2031001', prenom: 'Rose', nom: 'Latulipe', groupe: '00001', sa: 'Oui', caf: '' },
    { id: 2, da: '2031002', prenom: 'Éloïse', nom: 'Tremblay', groupe: '00001', sa: '', caf: 'Oui' },
    { id: 3, da: '2031003', prenom: 'Marc-Antoine', nom: 'Roy', groupe: '00002', sa: '', caf: '' }
];
const ELEVES_ACTIFS = [
    { id: 11, da: '2032011', prenom: 'Florence', nom: 'Gauthier', groupe: '00001', sa: 'Oui', caf: 'Oui' },
    { id: 12, da: '2032012', prenom: 'Xavier', nom: 'Pelletier', groupe: '00001', sa: '', caf: '' }
];

function baseDeDeuxTrimestres() {
    return {
        trimestres: [
            { id: CLOS, nom: 'Automne 2031', actif: false, archive: false },
            { id: ACTIF, nom: 'Hiver 2032', actif: true, archive: false }
        ],
        cours: [{ id: 'C1', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature' }],
        profilEnseignant: { prenom: 'Camille', nom: 'Bergeron', institution: 'Cégep des Érables' },
        [CLOS + '_groupesCours']: [
            { id: 'GC_A1', coursId: 'C1', groupeNum: '00001', nom: 'A2031-601-101-MQ-00001' },
            { id: 'GC_A2', coursId: 'C1', groupeNum: '00002', nom: 'A2031-601-101-MQ-00002' }
        ],
        [CLOS + '_groupeEtudiants']: ELEVES_CLOS,
        [CLOS + '_productions']: [{ id: 'P1', titre: 'Analyse', type: 'sommative', ponderation: 20 }],
        [CLOS + '_evaluationsSauvegardees']: [
            { id: 'EV1', etudiantDA: '2031001', etudiantNom: 'Rose Latulipe', productionId: 'P1', noteFinale: 71, niveauFinal: 'D', criteres: [], retroactionFinale: 'Rose, la rose de Ronsard est bien lue.' },
            { id: 'EV2', etudiantDA: '2031003', etudiantNom: 'Marc-Antoine Roy', productionId: 'P1', noteFinale: 88, niveauFinal: 'M', criteres: [], retroactionFinale: 'Très bien.' }
        ],
        [CLOS + '_indicesCP']: { '2031001': { actuel: { C: 80, P: 71 } }, '2031003': { actuel: { C: 100, P: 88 } } },
        [ACTIF + '_groupesCours']: [{ id: 'GC_H1', coursId: 'C1', groupeNum: '00001', nom: 'H2032-601-101-MQ-00001' }],
        [ACTIF + '_groupeEtudiants']: ELEVES_ACTIFS,
        [ACTIF + '_productions']: [{ id: 'P9', titre: 'Dissertation', type: 'sommative', ponderation: 30 }],
        [ACTIF + '_evaluationsSauvegardees']: [
            { id: 'EV9', etudiantDA: '2032011', etudiantNom: 'Florence Gauthier', productionId: 'P9', noteFinale: 93, niveauFinal: 'E', criteres: [], retroactionFinale: 'TEMOIN_DE_L_ACTIF' }
        ],
        [ACTIF + '_indicesCP']: { '2032011': { actuel: { C: 100, P: 93 } } }
    };
}

function fauxDb(store) {
    const copie = (v) => (v === undefined || v === null ? v : JSON.parse(JSON.stringify(v)));
    return {
        ecritures: [],
        getSync: (k, d) => (k in store ? copie(store[k]) : d),
        setSync(k, v) { this.ecritures.push(k); store[k] = copie(v); return true; },
        removeSync(k) { this.ecritures.push(k); delete store[k]; return true; },
        get: async (k, d) => (k in store ? copie(store[k]) : d),
        keys: async () => Object.keys(store)
    };
}

/** L'application réduite à ce que le geste touche. `source` : une mutation de cloture-trimestre.js, pour un témoin. */
function monter(options) {
    options = options || {};
    const store = options.store || baseDeDeuxTrimestres();
    const db = fauxDb(store);
    // Le piège : `cle()` et `obtenirTrimestreId()` rendent le trimestre ACTIF, comme dans l'application.
    const commun = { db, cle: (k) => ACTIF + '_' + k, obtenirTrimestreId: () => ACTIF, notifications: { erreur() {}, succes() {}, info() {} }, requestAnimationFrame: (f) => setTimeout(f, 0) };
    const reserve = chargerScript('js/reserve.js', commun, { addEventListener() {}, obtenirTrimestreId: () => ACTIF });   // reserve.js s'inscrit au chargement de la page
    const moteur = chargerScript('js/codex-data-anonyme.js', {}, {
        evaluationNonRecevable: (e) => !!e && (e.statutIntegrite === 'plagiat' || e.statutIntegrite === 'ia'),
        ProductionDiagnostique: { estDiagnostique: (p) => !!(p && p.diagnostique) }
    });
    // Le module lit ses voisins par `window.…` au moment du geste : une fenêtre nue suffit, et la source peut être mutée.
    const win = {};
    new Function('window', 'document', 'console', options.source || SOURCE)(win, {}, console);
    const archivages = [];
    Object.assign(win, {
        db,
        Reserve: reserve.Reserve,
        CodexDataAnonyme: moteur.CodexDataAnonyme,
        obtenirTrimestres: () => db.getSync('trimestres', []),
        archiverTrimestre: options.archiverTrimestre || ((id) => {
            archivages.push({ id, fiches: db.getSync(id + '_groupeEtudiants', []) });
            const liste = db.getSync('trimestres', []);
            const t = liste.find((x) => x.id === id);
            if (!t) return { success: false, error: 'Trimestre non trouvé' };
            if (t.actif) return { success: false, error: 'Impossible de clore le trimestre actif. Change de trimestre d\'abord.' };
            t.archive = true;
            db.setSync('trimestres', liste);
            return { success: true, trimestre: t };
        })
    });
    return { win, db, store, archivages, C: win.ClotureTrimestre };
}

function muter(avant, apres) {
    if (!SOURCE.includes(avant)) throw new Error('Témoin inerte : « ' + avant + ' » absent de la source');
    return SOURCE.replace(avant, apres);
}

const texteDe = (doc) => JSON.stringify(doc);

describe('1.293 lot D — le fichier de la clôture vient du trimestre qu\'on clôt, jamais de l\'actif', () => {
    it('le harnais charge une mutation de la source (sinon les témoins ne prouvent rien)', () => {
        const { C } = monter({ source: muter("var CLE_PSEUDONYME = 'pseudonymeCodexData';", "var CLE_PSEUDONYME = 'TEMOIN';") });
        expect(C.CLE_PSEUDONYME).toBe('TEMOIN');
    });

    it('⭐ deux trimestres aux élèves différents : le fichier porte les trois élèves du trimestre clos, aucun de l\'actif', async () => {
        const { C } = monter();
        const session = await C.preparerFichier(CLOS, PSEUDO);
        const doc = session.document;

        expect(session.rapport.comptes.eleves).toBe(3);
        expect(session.rapport.comptes.groupes).toBe(2);
        expect(Object.keys(doc.groupes).every((d) => d.indexOf(CLOS + '-') === 0)).toBe(true);
        const fiches = Object.values(doc.groupes).flatMap((g) => g[CLOS + '_groupeEtudiants'] || []);
        expect(fiches).toHaveLength(3);
        // Rien de l'actif : ni ses clés, ni ses textes, ni ses DA, ni ses noms.
        const texte = texteDe(doc);
        expect(texte).not.toContain(ACTIF + '_');
        expect(texte).not.toContain('TEMOIN_DE_L_ACTIF');
        ELEVES_ACTIFS.forEach((e) => { expect(texte).not.toContain(e.da); expect(texte).not.toContain(e.nom); });
        // Rien de nominatif du trimestre clos non plus.
        ELEVES_CLOS.forEach((e) => { expect(texte).not.toContain(e.da); expect(texte).not.toContain(e.nom); });
        expect(doc.metadata.anonymise).toBe(true);
        expect(doc.metadata.auteur).toBe(PSEUDO);
    });

    it('le fichier porte les indices ENREGISTRÉS du trimestre clos (aucun recalcul), pas ceux de l\'actif', async () => {
        const { C } = monter();
        const session = await C.preparerFichier(CLOS, PSEUDO);
        const indices = Object.values(session.document.groupes).map((g) => g[CLOS + '_indicesCP'] || {});
        const notes = indices.flatMap((i) => Object.values(i)).map((v) => v && v.actuel && v.actuel.P).filter((p) => typeof p === 'number').sort();
        expect(notes).toEqual([71, 88]);
        expect(texteDe(session.document)).not.toContain('"P":93');
        // Aucun calcul de note n'est appelé par le module.
        const code = SOURCE.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
        expect(code.length).toBeGreaterThan(5000);
        expect(code).not.toMatch(/simulerIndices\(|calculerDetailsNoteFinale\(|calculerNoteDuCours\(|\bcle\(|obtenirDonneesSelonMode\(/);
    });

    it('le fichier garde les services adaptés et la mesure d\'aide (il se fait AVANT l\'effacement)', async () => {
        const { C } = monter();
        const session = await C.preparerFichier(CLOS, PSEUDO);
        const fiches = Object.values(session.document.groupes).flatMap((g) => g[CLOS + '_groupeEtudiants'] || []);
        expect(fiches.filter((f) => f.sa === 'Oui')).toHaveLength(1);
        expect(fiches.filter((f) => f.caf === 'Oui')).toHaveLength(1);
    });

    it('préparer le fichier n\'écrit RIEN en base', async () => {
        const { C, db } = monter();
        await C.preparerFichier(CLOS, PSEUDO);
        expect(db.ecritures).toEqual([]);
    });

    it('un passage douteux est remis à la relecture (« Rose » le prénom, « rose » la fleur)', async () => {
        const { C } = monter();
        const session = await C.preparerFichier(CLOS, PSEUDO);
        const mots = session.rapport.passages.map((p) => p.mot);
        expect(mots).toContain('rose');
        expect(mots).toContain('Rose');
    });

    it('les refus se disent par un code : pseudonyme absent, pseudonyme qui porte un nom, trimestre sans élève', async () => {
        const { C } = monter();
        await expect(C.preparerFichier(CLOS, ' ')).rejects.toMatchObject({ code: 'pseudonyme-manquant' });
        await expect(C.preparerFichier(CLOS, 'Camille B.')).rejects.toMatchObject({ code: 'pseudonyme-identifiant' });
        const vide = baseDeDeuxTrimestres();
        vide[CLOS + '_groupeEtudiants'] = [];
        await expect(monter({ store: vide }).C.preparerFichier(CLOS, PSEUDO)).rejects.toMatchObject({ code: 'aucun-eleve' });
    });

    it('le nom du fichier porte le trimestre et le jour, rien d\'autre', async () => {
        const { C } = monter();
        const session = await C.preparerFichier(CLOS, PSEUDO);
        expect(C.nomDuFichier(CLOS, session)).toMatch(/^codex-data-anonyme-a2031-\d{4}-\d{2}-\d{2}\.json$/);
    });
});

describe('1.293 lot D — effacer puis clore, sans rien laisser à moitié', () => {
    it('⭐ `sa` et `caf` vidés dans les fiches du trimestre clos SEULEMENT, puis le trimestre est clos', () => {
        const { C, db, archivages } = monter();
        const r = C.clore(CLOS, { effacer: true });

        expect(r.success).toBe(true);
        expect(r.effaces).toBe(2);
        const fiches = db.getSync(CLOS + '_groupeEtudiants');
        expect(fiches.map((f) => [f.sa, f.caf])).toEqual([['', ''], ['', ''], ['', '']]);
        // Le reste de chaque fiche est intact.
        expect(fiches.map((f) => f.da + f.prenom + f.nom + f.groupe)).toEqual(ELEVES_CLOS.map((f) => f.da + f.prenom + f.nom + f.groupe));
        // L'actif n'est pas touché.
        expect(db.getSync(ACTIF + '_groupeEtudiants')).toEqual(ELEVES_ACTIFS);
        expect(db.getSync('trimestres').find((t) => t.id === CLOS).archive).toBe(true);
        // L'effacement précède la clôture : à l'appel d'`archiverTrimestre`, les fiches sont déjà vidées.
        expect(archivages[0].fiches.every((f) => f.sa === '' && f.caf === '')).toBe(true);
    });

    it('⭐ 24 déc. — D\'OFFICE : sans aucune option, `sa` et `caf` sont vidés quand même (la case est retirée)', () => {
        const { C, db } = monter();
        const r = C.clore(CLOS);
        expect(r.success).toBe(true);
        expect(r.effaces).toBe(2);
        expect(db.getSync(CLOS + '_groupeEtudiants').every((f) => f.sa === '' && f.caf === '')).toBe(true);
        // `effacer: false`, l'ancienne façon de garder les deux renseignements, n'a plus aucun effet.
        const autre = monter();
        expect(autre.C.clore(CLOS, { effacer: false }).effaces).toBe(2);
    });

    it('24 déc. — le fichier enregistré à « Clore » est noté au registre (son nom, sa date), rien d\'autre', () => {
        const { C, db } = monter();
        C.clore(CLOS, { fichier: 'codex-data-anonyme-a2031-2031-12-20.json' });
        const t = db.getSync('trimestres').find((x) => x.id === CLOS);
        expect(t.codexDataAnonyme.nom).toBe('codex-data-anonyme-a2031-2031-12-20.json');
        expect(t.codexDataAnonyme.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(Object.keys(t.codexDataAnonyme).sort()).toEqual(['date', 'nom']);
        // Sans fichier : aucun champ.
        const sans = monter();
        sans.C.clore(CLOS);
        expect(sans.db.getSync('trimestres').find((x) => x.id === CLOS).codexDataAnonyme).toBeUndefined();
    });

    it('⭐ clôture REFUSÉE après l\'effacement : les fiches sont remises comme elles étaient', () => {
        const refus = { success: false, refus: 'cartouches-non-migrees', message: 'Clôture refusée.' };
        const { C, db } = monter({ archiverTrimestre: () => refus });
        const r = C.clore(CLOS, { effacer: true });
        expect(r.success).toBe(false);
        expect(r.message).toBe('Clôture refusée.');
        expect(r.effaces).toBe(0);
        expect(db.getSync(CLOS + '_groupeEtudiants')).toEqual(ELEVES_CLOS);
    });

    it('une clôture qui LÈVE une erreur remet aussi les fiches', () => {
        const { C, db } = monter({ archiverTrimestre: () => { throw new Error('panne'); } });
        const r = C.clore(CLOS, { effacer: true });
        expect(r).toMatchObject({ success: false, error: 'panne', effaces: 0 });
        expect(db.getSync(CLOS + '_groupeEtudiants')).toEqual(ELEVES_CLOS);
    });

    it('le trimestre ACTIF, un trimestre déjà clos ou inconnu : refusés AVANT de toucher aux fiches', () => {
        const { C, db } = monter();
        expect(C.clore(ACTIF, { effacer: true }).success).toBe(false);
        expect(C.clore('x9999', { effacer: true }).success).toBe(false);
        expect(db.ecritures).toEqual([]);
        expect(db.getSync(ACTIF + '_groupeEtudiants')).toEqual(ELEVES_ACTIFS);
    });

    it('le pseudonyme gardé se relit ; une valeur qui n\'est pas un texte rend le champ vide', () => {
        const { C, store } = monter();
        expect(C.pseudonymeGarde()).toBe('');
        store.pseudonymeCodexData = PSEUDO;
        expect(C.pseudonymeGarde()).toBe(PSEUDO);
        store.pseudonymeCodexData = { piege: true };
        expect(C.pseudonymeGarde()).toBe('');
    });
});

describe('24 déc. 2026 — les réglages de la pratique sont lus par les lecteurs de l\'application et passés au moteur', () => {
    function avecLecteurs(win) {
        win.travauxOutils = {
            obtenirAutocollants: () => [{ id: 'T1' }, { id: 'jeton-delai' }, { id: 'T2' }],
            // Comme le vrai : un jeton n'a pas d'entrée ; le reste rend ce que le tampon est maintenant.
            figerTamponsDeLaCopie: (annotation) => {
                const ids = annotation.pages[0].stickers.map((k) => k.autocollantId).filter((id) => id !== 'jeton-delai');
                const tampons = {};
                ids.forEach((id) => { tampons[id] = { nom: 'Nom de ' + id, phrase: 'Phrase de ' + id, categorie: 'cat', nomCategorie: 'Catégorie de ' + id, image: 'DESSIN' }; });
                return { date: 'x', tampons };
            }
        };
        win.codesAnnotation = { listeCodes: (grille) => (grille === null ? [{ id: 'errfr_1', numero: '1', nom: 'Syntaxe', retroaction: 'Revois.', couleur: '#f00', poids: 1 }] : []) };
        win.chargerSeuilsInterpretation = () => ({ interpretation: { bon: 0.8 } });
    }

    it('⭐ la palette au complet (sans les jetons), les codes hors grille et les seuils', () => {
        const { C, win } = monter();
        avecLecteurs(win);
        expect(C.reglagesDeLaPratique()).toEqual({
            tampons: [
                { id: 'T1', nom: 'Nom de T1', phrase: 'Phrase de T1', categorie: 'Catégorie de T1' },
                { id: 'T2', nom: 'Nom de T2', phrase: 'Phrase de T2', categorie: 'Catégorie de T2' }
            ],
            codes: [{ id: 'errfr_1', numero: '1', nom: 'Syntaxe', retroaction: 'Revois.' }],
            seuilsInterpretation: { interpretation: { bon: 0.8 } }
        });
    });

    it('⭐ le fichier de la clôture les porte', async () => {
        const { C, win } = monter();
        avecLecteurs(win);
        const session = await C.preparerFichier(CLOS, PSEUDO);
        const b = session.document.bibliotheques;
        expect(b.tampons.map((t) => t.id)).toEqual(['T1', 'T2']);
        expect(b.codes[0].nom).toBe('Syntaxe');
        expect(b.seuilsInterpretation.interpretation.bon).toBe(0.8);
        expect(b.cours.map((c) => c.codeCours)).toEqual(['601-101-MQ']);
    });

    it('un lecteur absent laisse sa part de côté, sans rien casser', () => {
        const { C } = monter();
        expect(C.reglagesDeLaPratique()).toEqual({});
    });

    it('TÉMOIN — si les réglages n\'étaient pas passés au moteur, le fichier ne porterait aucun tampon', async () => {
        const source = muter('{ pseudonyme: p, reglages: reglagesDeLaPratique() }', '{ pseudonyme: p }');
        const { C, win } = monter({ source });
        avecLecteurs(win);
        const session = await C.preparerFichier(CLOS, PSEUDO);
        expect(session.document.bibliotheques.tampons).toBeUndefined();
    });
});

describe('24 déc. 2026 — les notes livrées dans Léa : la liste de « Clore »', () => {
    // La vraie note retenue (`js/note-retenue.js`), avec un témoin réduit à l'écriture.
    function avecNoteRetenue(win, db, options) {
        const o = options || {};
        const charge = chargerScript('js/note-retenue.js', {
            db, cle: (k) => ACTIF + '_' + k,
            modifierEtAnnoncer: async (nomCle, mutateur, defaut) => {
                if (o.refus) throw new Error('refus');
                const v = mutateur(db.getSync(nomCle, defaut));
                db.setSync(nomCle, v);
                return v;
            }
        }, {});
        win.NoteRetenue = charge.NoteRetenue;
    }
    const avecRetenue = () => {
        const store = baseDeDeuxTrimestres();
        store[CLOS + '_notesRetenues'] = { '2031003': { note: 90, calculeeAuMoment: 88, date: '2031-12-18T10:00:00.000Z' } };
        return store;
    };

    it('⭐ la liste part de la note calculée GARDÉE et de la note retenue, par groupe, sans rien calculer', async () => {
        const { C } = monter({ store: avecRetenue() });
        const liste = await C.listeDesNotes(CLOS);
        expect(liste).toHaveLength(2);
        const tous = liste.flatMap((g) => g.eleves);
        expect(tous.map((e) => [e.da, e.calculee, e.retenue])).toEqual([['2031001', 71, null], ['2031002', null, null], ['2031003', 88, 90]]);
        expect(tous[0].nom).toBe('Rose Latulipe');
        // Aucun élève du trimestre ouvert.
        expect(JSON.stringify(liste)).not.toContain('2032011');
    });

    it('une note « non constructible » gardée ne se propose pas comme une note', async () => {
        const store = baseDeDeuxTrimestres();
        store[CLOS + '_indicesCP']['2031001'] = { actuel: { C: 80, P: 0, noteConstructible: false } };
        const { C } = monter({ store });
        const liste = await C.listeDesNotes(CLOS);
        expect(liste[0].eleves.find((e) => e.da === '2031001').calculee).toBeNull();
    });

    it('⭐ pure : confirmée telle quelle, corrigée, vidée, ramenée à la calculée', async () => {
        const { C } = monter({ store: avecRetenue() });
        const liste = await C.listeDesNotes(CLOS);
        // Rose confirmée (71), Éloïse sans note, Marc-Antoine : la retenue 90 laissée telle quelle.
        let r = C.notesLivreesDe(liste, { '2031001': 71, '2031002': null, '2031003': 90 });
        expect(r.livrees).toEqual({ '2031001': { note: 71, retenue: false }, '2031002': { note: null, retenue: false }, '2031003': { note: 90, retenue: true } });
        expect(r.changements).toEqual({});
        expect(r.compte).toEqual({ eleves: 3, fixees: 1, vides: 1 });
        // Rose corrigée à 72,5 ; Éloïse reçoit 60 sans note calculée ; Marc-Antoine ramené à sa calculée : la retenue s'en va.
        r = C.notesLivreesDe(liste, { '2031001': 72.5, '2031002': 60, '2031003': 88 });
        expect(r.livrees['2031001']).toEqual({ note: 72.5, retenue: true });
        expect(r.livrees['2031003']).toEqual({ note: 88, retenue: false });
        expect(r.changements).toEqual({
            '2031001': { note: 72.5, calculee: 71 }, '2031002': { note: 60, calculee: null }, '2031003': { note: null, calculee: 88 }
        });
        // Un champ vidé retire la note retenue qui existait.
        r = C.notesLivreesDe(liste, { '2031001': 71, '2031002': null, '2031003': null });
        expect(r.changements).toEqual({ '2031003': { note: null, calculee: 88 } });
    });

    it('⭐ confirmer écrit les notes corrigées dans la note retenue DU TRIMESTRE QU\'ON CLÔT, et pas la liste', async () => {
        const { C, win, db, store } = monter({ store: avecRetenue() });
        avecNoteRetenue(win, db);
        const liste = await C.listeDesNotes(CLOS);
        const r = await C.confirmerNotes(CLOS, liste, { '2031001': 72.5, '2031002': null, '2031003': 88 });
        const retenues = store[CLOS + '_notesRetenues'];
        expect(Object.keys(retenues)).toEqual(['2031001']);
        expect(retenues['2031001']).toMatchObject({ note: 72.5, calculeeAuMoment: 71 });
        expect(store[ACTIF + '_notesRetenues']).toBeUndefined();   // jamais par `cle()`
        expect(store[CLOS + '_notesLivrees']).toBeUndefined();     // la liste ne s'écrit qu'à « Clore »
        expect(r.compte).toEqual({ eleves: 3, fixees: 1, vides: 1 });
    });

    it('rien à corriger : aucune écriture', async () => {
        const { C, win, db } = monter();
        avecNoteRetenue(win, db);
        const liste = await C.listeDesNotes(CLOS);
        db.ecritures.length = 0;
        await C.confirmerNotes(CLOS, liste, { '2031001': 71, '2031002': null, '2031003': 88 });
        expect(db.ecritures).toEqual([]);
    });

    it('un refus d\'écriture se dit : la confirmation échoue', async () => {
        const { C, win, db } = monter();
        avecNoteRetenue(win, db, { refus: true });
        const liste = await C.listeDesNotes(CLOS);
        await expect(C.confirmerNotes(CLOS, liste, { '2031001': 50, '2031002': null, '2031003': 88 })).rejects.toMatchObject({ code: 'notes-refusees' });
    });

    it('⭐ « Clore » range la liste dans <trimestre>_notesLivrees ; un refus de clôture la retire', () => {
        const notes = { '2031001': { note: 72.5, retenue: true }, '2031002': { note: null, retenue: false } };
        const { C, store } = monter();
        expect(C.clore(CLOS, { notes }).success).toBe(true);
        expect(store[CLOS + '_notesLivrees']).toEqual(notes);
        const refuse = monter({ archiverTrimestre: () => ({ success: false, message: 'non' }) });
        expect(refuse.C.clore(CLOS, { notes }).success).toBe(false);
        expect(CLOS + '_notesLivrees' in refuse.store).toBe(false);
    });

    it('⭐ le fichier sans nom porte les notes livrées, par élève du groupe, sans DA', async () => {
        const { C } = monter();
        const notes = { '2031001': { note: 72.5, retenue: true }, '2031002': { note: null, retenue: false }, '2031003': { note: 88, retenue: false } };
        const session = await C.preparerFichier(CLOS, PSEUDO, notes);
        const parGroupe = Object.values(session.document.groupes).map((g) => g[CLOS + '_notesLivrees']);
        expect(parGroupe.map((n) => Object.keys(n).length).sort()).toEqual([1, 2]);
        const toutes = parGroupe.flatMap((n) => Object.values(n));
        expect(toutes).toEqual(expect.arrayContaining([{ note: 72.5, retenue: true }, { note: null, retenue: false }, { note: 88, retenue: false }]));
        expect(texteDe(session.document)).not.toMatch(/2031001|2031002|2031003/);
    });

    it('TÉMOIN — si la liste lisait par le trimestre ouvert, elle montrerait ses élèves', async () => {
        const source = muter("var indices = d[id + '_indicesCP'] || {};", "var indices = d['" + ACTIF + "_indicesCP'] || {};");
        const { C } = monter({ source });
        const liste = await C.listeDesNotes(CLOS);
        expect(liste.flatMap((g) => g.eleves).every((e) => e.calculee === null)).toBe(true);
    });

    it('TÉMOIN — si une note corrigée n\'était pas dite « retenue », la liste la donnerait pour calculée', async () => {
        const source = muter('return { livree: { note: saisie, retenue: true }, changement: meme ?', 'return { livree: { note: saisie, retenue: false }, changement: meme ?');
        const { C } = monter({ source });
        const liste = await C.listeDesNotes(CLOS);
        expect(C.notesLivreesDe(liste, { '2031001': 72.5 }).livrees['2031001'].retenue).toBe(false);
    });

    it('TÉMOIN — si « Clore » ne rangeait pas les notes, la clé resterait absente', () => {
        const source = muter('var notes = _rangerLesNotes(id, o.notes);', 'var notes = _rangerLesNotes(id, null);');
        const { C, store } = monter({ source });
        C.clore(CLOS, { notes: { '2031001': { note: 71, retenue: false } } });
        expect(CLOS + '_notesLivrees' in store).toBe(false);
    });
});

describe('1.293 lot D — contre-épreuves (chaque garde peut rougir)', () => {
    it('TÉMOIN — sans la remise des fiches, un refus de clôture laisse l\'effacement fait', () => {
        const source = muter('if (mesures.avant) window.db.setSync(mesures.cle, mesures.avant);', '');
        const { C, db } = monter({ source, archiverTrimestre: () => ({ success: false, message: 'refus' }) });
        C.clore(CLOS, { effacer: true });
        expect(db.getSync(CLOS + '_groupeEtudiants')).not.toEqual(ELEVES_CLOS);
    });

    it('TÉMOIN — sans la lecture d\'avance des refus, clore l\'actif écrit dans ses fiches (puis les remet)', () => {
        const source = muter('if (!t || t.archive || t.actif) return window.archiverTrimestre(id);', '');
        const { C, db } = monter({ source });
        C.clore(ACTIF, { effacer: true });
        expect(db.ecritures).toEqual([ACTIF + '_groupeEtudiants', ACTIF + '_groupeEtudiants']);
    });

    it('TÉMOIN — un effacement qui oublie `caf` est vu', () => {
        const source = muter("return Object.assign({}, f, { sa: '', caf: '' });", "return Object.assign({}, f, { sa: '' });");
        const { C, db } = monter({ source });
        C.clore(CLOS, { effacer: true });
        expect(db.getSync(CLOS + '_groupeEtudiants').some((f) => f.caf === 'Oui')).toBe(true);
    });

    it('TÉMOIN — une lecture par le trimestre ACTIF met ses élèves dans le fichier (le piège de la consigne)', async () => {
        const source = muter('window.Reserve.listerGroupesVersables(id)', 'window.Reserve.listerGroupesVersables()')
            .replace('window.Reserve.lireGroupeCoursEnBase(id, groupes[i].id)', "window.Reserve.lireGroupeCoursEnBase(window.obtenirTrimestreId(), groupes[i].id)");
        const { C, win } = monter({ source });
        win.obtenirTrimestreId = () => ACTIF;
        const session = await C.preparerFichier(CLOS, PSEUDO);
        expect(session.rapport.comptes.eleves).toBe(2);   // ceux de l'actif : l'essai ⭐ plus haut attend 3
        expect(Object.keys(session.document.groupes).every((d) => d.indexOf(ACTIF + '-') === 0)).toBe(true);
    });
});

// 24 déc. 2026 — « Clore définitivement » d'un trimestre clos AVANT que « Clore » inscrive les notes : la liste se fait là.
describe('Clore définitivement — la liste des notes d\'un trimestre déjà clos', () => {
    const dejaClos = () => {
        const store = baseDeDeuxTrimestres();
        store.trimestres[0].archive = true;
        store[CLOS + '_notesRetenues'] = { '2031003': { note: 90, calculeeAuMoment: 88, date: '2031-12-18T10:00:00.000Z' } };
        return store;
    };

    it('⭐ la liste est rangée tout de suite, et la note retenue du trimestre clos n\'est PAS écrite', async () => {
        const { C, win, db, store } = monter({ store: dejaClos() });
        win.NoteRetenue = { fixerPlusieurs: () => { throw new Error('un trimestre clos ne s\'écrit pas'); } };
        expect(C.notesInscrites(CLOS)).toBe(false);
        const liste = await C.listeDesNotes(CLOS);
        db.ecritures.length = 0;
        const r = await C.confirmerNotes(CLOS, liste, { '2031001': 73, '2031002': null, '2031003': 90 }, { clos: true });
        expect(db.ecritures).toEqual([CLOS + '_notesLivrees']);
        expect(store[CLOS + '_notesLivrees']).toEqual({
            '2031001': { note: 73, retenue: true }, '2031002': { note: null, retenue: false }, '2031003': { note: 90, retenue: true }
        });
        expect(store[CLOS + '_notesRetenues']).toEqual(dejaClos()[CLOS + '_notesRetenues']);
        expect(r.compte).toEqual({ eleves: 3, fixees: 2, vides: 1 });
        expect(C.notesInscrites(CLOS)).toBe(true);
        // Relue, la liste dit ce qui a été inscrit.
        const relue = await C.listeDesNotes(CLOS);
        expect(relue.flatMap((g) => g.eleves).map((e) => e.livree)).toEqual([73, null, 90]);
    });

    it('TÉMOIN — sans la voie du trimestre clos, la confirmation passerait par la note retenue et serait refusée', async () => {
        const source = muter('if (options && options.clos) {', 'if (false) {');
        const { C, win } = monter({ store: dejaClos(), source });
        win.NoteRetenue = { fixerPlusieurs: async () => false };
        const liste = await C.listeDesNotes(CLOS);
        await expect(C.confirmerNotes(CLOS, liste, { '2031001': 73 }, { clos: true })).rejects.toMatchObject({ code: 'notes-refusees' });
    });
});

// =====================================================================
// 1.303 (25 déc. 2026) — L'AIDE DIT LA CLÔTURE TELLE QU'ELLE EST
// =====================================================================
describe('1.303 : l\'Aide décrit « Clore », « Clore définitivement » et ce que Luciole fait des noms', () => {
    const fs = require('node:fs');
    const chemin = require('node:path');
    const racine = chemin.resolve(__dirname, '..', '..');
    const index = fs.readFileSync(chemin.join(racine, 'index.html'), 'utf8');
    const texteDe = (id) => {
        const i = index.indexOf('id="accordeon-aide-' + id + '"');
        const j = index.indexOf('<!-- Carte', i);
        const fin = index.indexOf('SOUS-SECTION', i);
        return index.substring(i, j === -1 || (fin !== -1 && fin < j) ? fin : j)
            .replace(/<!--[\s\S]*?-->/g, ' ').replace(/<\/?(?:strong|em)>/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
    };

    it('« Qu\'est-ce que clore un trimestre ? » ne parle plus d\'une case à décocher, et nomme « Clore définitivement »', () => {
        const t = texteDe('archivage');
        expect(t).not.toContain('tu peux la décocher');
        expect(t).not.toContain('trois étapes');
        expect(t).toContain('Les notes finales.');
        expect(t).toContain('Les services adaptés et la mesure d\'aide sont effacés des fiches des élèves de ce trimestre.');
        expect(t).toContain('⋮ › « Clore définitivement… »');
    });

    // Le texte validé est figé dans tests/fixtures/aide/ (copie de `plans de travail/TEXTE-2026-12-24-…`, que la CI ignore).
    it('la carte des noms porte le texte validé, mot pour mot, lu dans le fichier TEXTE', () => {
        const t = texteDe('noms-des-eleves');
        const md = fs.readFileSync(chemin.join(racine, 'tests', 'fixtures', 'aide', 'TEXTE-ce-que-luciole-fait-des-noms.md'), 'utf8');
        const corps = md.split('\n---\n')[1];
        const phrases = corps.split('\n')
            .filter((l) => l.trim() !== '' && !l.startsWith('|') && !l.startsWith('#'))
            .map((l) => l.replace(/^- /, '').replace(/\*/g, '').replace(/\s+/g, ' ').trim());
        expect(phrases.length).toBeGreaterThan(15);
        phrases.forEach((p) => expect(t).toContain(p));
        // Les cases des tableaux, elles aussi.
        const cases = corps.split('\n').filter((l) => l.startsWith('|') && !/^\|[-| ]+\|$/.test(l))
            .flatMap((l) => l.replace(/^\||\|$/g, '').split('|'))
            .map((c) => c.replace(/\*/g, '').replace(' (1.303)', '').replace(/\s+/g, ' ').trim()).filter((c) => c !== '');
        expect(cases.length).toBeGreaterThan(40);
        cases.forEach((c) => expect(t).toContain(c));
        expect(t).not.toContain('(1.303)');
    });

    it('« Avant une suppression » dit qu\'un trimestre clos se clôt définitivement, sans codex à part', () => {
        const i = index.indexOf('<strong>Un trimestre clos ne se supprime pas ainsi.</strong>');
        expect(i).toBeGreaterThan(index.indexOf('<strong>Avant une suppression.</strong>'));
    });
});
