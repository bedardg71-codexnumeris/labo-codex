import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerCodex } from './_helpers/charger-codex.js';

// =====================================================================
// « ANONYMISER ET FIGER » UN TRIMESTRE CLOS (1.325, 2 janv. 2027)
// =====================================================================
//
// Décisions de Grégoire (28 et 30 déc. 2026, 2 janv. 2027) : le geste détruit le nom et garde les données ; le
// trimestre reste dans Luciole, sous des surnoms, sans retour possible ; plus rien n'y change.
//
// Ce banc juge, sur un trimestre FICTIF (a2031, tous les noms inventés) :
//   1. le moteur sur place (`CodexDataAnonyme.construireSurPlace`) : aucun nom ni DA ne reste, les fiches gardent
//      leur forme, ce qui doit disparaître disparaît ;
//   2. le geste (`js/anonymiser-trimestre.js`) sur une base en mémoire : ses refus, l'écriture, la reprise ;
//   3. le codex (`js/codex.js`) : une fusion laisse le trimestre anonymisé intact, une ouverture avertit.
// Le parcours dans la fenêtre est jugé dans le navigateur : tests/integration/anonymiser-et-figer-2027-01-02.spec.js.
//
// TÉMOINS : les gardes ont leur contre-épreuve par mutation de la source EN MÉMOIRE ; une mutation qui ne remplace
// rien est refusée (« Témoin inerte »).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const MOTEUR = lire('js/codex-data-anonyme.js');
const GESTE = lire('js/anonymiser-trimestre.js');

const T = 'a2031';
const ROSE = '2031001';
const ELOISE = '2031002';
const GC = 'GC_1';
const INTERDITS = ['Rose', 'Latulipe', 'Éloïse', 'Tremblay', ROSE, ELOISE, '2031099'];

function muter(source, avant, apres) {
    if (!source.includes(avant)) throw new Error('Témoin inerte : « ' + avant + ' » introuvable');
    return source.replace(avant, apres);
}

function trimestre() {
    return {
        [T + '_groupeEtudiants']: [
            { id: 1, da: ROSE, prenom: 'Rose', nom: 'Latulipe', groupe: '00001', programme: '300.A0', sa: 'Oui', caf: 'Non', groupeCoursId: GC },
            { id: 2, da: ELOISE, prenom: 'Éloïse', nom: 'Tremblay', groupe: '00001', programme: '500.A1', sa: 'Non', caf: 'Oui', groupeCoursId: GC }
        ],
        [T + '_groupesCours']: [{ id: GC, coursId: 'C1', groupeNum: '00001', nom: 'A2031-601-101-MQ-00001', enseignantId: 'ENS1', horaireId: 'H1', pratiqueId: 'PR1' }],
        [T + '_productions']: [{ id: 'P1', titre: 'Analyse', type: 'sommative', ponderation: 20 }],
        [T + '_evaluationsSauvegardees']: [
            { id: 'EV_' + ROSE + '_P1', etudiantDA: ROSE, etudiantNom: 'Rose Latulipe', productionId: 'P1', groupeCoursId: GC, noteFinale: 82, niveauFinal: 'M',
                criteres: [{ critereId: 'CR1', niveauSelectionne: 'M', retroaction: 'Rose, ta structure est claire. Écris à rose.latulipe@exemple.test.' }],
                retroactionFinale: 'Bravo Rose Latulipe. Vois https://exemple.test/guide.' },
            { id: 'EV_' + ELOISE + '_P1', etudiantDA: ELOISE, etudiantNom: 'Éloïse Tremblay', productionId: 'P1', groupeCoursId: GC, noteFinale: 64, niveauFinal: 'D', criteres: [], retroactionFinale: 'À revoir.' }
        ],
        [T + '_presences']: [{ da: ROSE, date: '2031-09-01', statut: 'present', groupeCoursId: GC }],
        [T + '_fichiersTravaux']: [
            { id: 'F1', etudiantDA: ROSE, productionId: 'P1', nomFichier: 'Latulipe_Rose_' + ROSE + '.pdf', groupeCoursId: GC, dateImport: '2031-10-02T14:00:00.000Z', taille: 1234, type: 'application/pdf' },
            { id: 'F9', etudiantDA: ROSE, nomFichier: 'orpheline_Latulipe.pdf', groupeCoursId: GC }
        ],
        [T + '_annotationsTravaux']: [{ id: 'A1', fichierId: 'F1', etudiantDA: ROSE, productionId: 'P1', groupeCoursId: GC, dateModification: '2031-10-03T09:00:00.000Z', pages: { 1: {
            stickers: [{ id: 'STK_1949000000000_1', autocollantId: 'obs-attention', x: 10, y: 20 }],
            shapes: [{ id: 'S1', type: 'errfr_accord', x: 1, y: 2 }, { id: 'S2', type: 'trait', points: [1, 2, 3] }],
            textAnnotations: [{ text: 'Relis ta conclusion, Rose.', x: 5, y: 6 }]
        } } }],
        [T + '_corbeilleFichiers']: [{ id: 'F0', etudiantDA: ELOISE, nomFichier: 'Tremblay.pdf' }],
        [T + '_confidentielEtudiants']: { [ROSE]: { texte: 'CONFIDENTIEL_TEMOIN' } },
        [T + '_elevesDesinscrits']: [{ da: '2031099', date: '2031-09-03' }],
        [T + '_cleInconnue']: { note: 'Vu avec Rose Latulipe (' + ROSE + ').', garde: 'GARDE_TEMOIN' },
        [T + '_groupeEtudiants_backup_v3']: [{ da: ROSE, prenom: 'Rose', nom: 'Latulipe' }],
        ['seancesCompletes_gc_' + GC]: [{ date: '2031-09-01', titre: 'Séance 1' }]
    };
}

function chargerMoteur(source) {
    const w = {};
    new Function('window', 'console', source || MOTEUR)(w, console);
    return w.CodexDataAnonyme;
}
/** Un hasard reproductible (jamais dans l'application) : `source(n)` rend un entier de 0 à n - 1. */
const hasardFixe = () => { let g = 7; return (n) => { g = (g * 9301 + 49297) % 233280; return g % n; }; };

describe('le moteur sur place', () => {
    const A = chargerMoteur();
    const session = A.construireSurPlace({ trimestre: T, donnees: trimestre() }, { hasard: hasardFixe() });
    const texte = JSON.stringify(session.donnees);

    it('ne laisse aucun nom ni aucun DA dans ce qui sera écrit', () => {
        INTERDITS.forEach((mot) => { expect(texte, mot).not.toContain(mot); });
        expect(A.controler(session)).toMatchObject({ das: 0, noms: [] });
    });
    it('garde la forme des fiches : même clé, même nombre, un identifiant et un surnom à la place du DA et du nom', () => {
        const eleves = session.donnees[T + '_groupeEtudiants'];
        expect(eleves).toHaveLength(2);
        eleves.forEach((e) => {
            expect(e.da).toMatch(/^E-[A-Z0-9]{8}$/);
            expect(e.prenom).toBeTruthy();
            expect(e.nom).toBeTruthy();
            expect(e.groupe).toBe('00001');
        });
        // L'ordre de la liste est tiré au hasard : le rang dans la classe dirait qui est qui. L'élève aidée par les
        // services adaptés se retrouve par sa mesure, qui reste (décision de Grégoire, 28 déc. 2026).
        const rose = eleves.find((e) => e.sa === 'Oui');
        expect(rose.caf).toBe('Non');
        expect(eleves.find((e) => e.sa === 'Non').caf).toBe('Oui');
        expect(rose).not.toHaveProperty('programme');
        const ev = session.donnees[T + '_evaluationsSauvegardees'].find((e) => e.noteFinale === 82);
        expect(ev.etudiantDA).toBe(rose.da);
        expect(ev.id).toBe('EV_' + rose.da + '_P1');
        expect(ev.etudiantNom).toBe(rose.prenom + ' ' + rose.nom);
        expect(ev.groupeCoursId).toBe(GC);
        expect(ev.niveauFinal).toBe('M');
        expect(session.donnees[T + '_presences'][0].da).toBe(rose.da);
    });
    // 1.324 (demande n° 454) : à la réouverture, l'écart entre ces deux champs dit que le niveau a été choisi à la main.
    it('garde le niveau choisi à la main d\'un critère calculé, et ce que le calcul en disait', () => {
        const d = trimestre();
        Object.assign(d[T + '_evaluationsSauvegardees'][0], {
            criteres: [{ critereId: 'CR1', niveauSelectionne: 'M' }],
            donneesAlgorithmiques: { CR1: { erreurs: 12, mots: 800, pourcentage: 89, niveau: 'E' } }
        });
        const ev = A.construireSurPlace({ trimestre: T, donnees: d }, { hasard: hasardFixe() })
            .donnees[T + '_evaluationsSauvegardees'].find((e) => e.noteFinale === 82);
        expect(ev.criteres[0].niveauSelectionne).toBe('M');
        expect(ev.donneesAlgorithmiques).toEqual({ CR1: { erreurs: 12, mots: 800, pourcentage: 89, niveau: 'E' } });
    });
    it('laisse le groupe-cours entier : l\'horaire et la pratique servent au calcul des indices', () => {
        expect(session.donnees[T + '_groupesCours']).toEqual(trimestre()[T + '_groupesCours']);
        expect(session.donnees['seancesCompletes_gc_' + GC]).toEqual(trimestre()['seancesCompletes_gc_' + GC]);
    });
    it('masque un courriel, garde un lien', () => {
        expect(texte).not.toContain('@exemple.test');
        expect(texte).toContain('https://exemple.test/guide');
    });
    it('détruit la corbeille, le confidentiel, les élèves retirés, les copies de sécurité', () => {
        expect(session.aDetruire.slice().sort()).toEqual([
            T + '_confidentielEtudiants', T + '_corbeilleFichiers', T + '_elevesDesinscrits', T + '_groupeEtudiants_backup_v3'
        ]);
        session.aDetruire.forEach((k) => { expect(session.donnees).not.toHaveProperty(k); });
    });
    // Décision de Grégoire (2 janv. 2027, 8 h 57) : « tampons, codes et autres traces » restent visibles.
    it('réduit la fiche d\'une production déposée à ce qui relie : élève, production, groupe-cours, date ; le nom du fichier part', () => {
        const rose = session.donnees[T + '_groupeEtudiants'].find((e) => e.sa === 'Oui');
        expect(session.donnees[T + '_fichiersTravaux']).toEqual([
            { etudiantDA: rose.da, blobStatut: 'manquant', id: 'F1', productionId: 'P1', groupeCoursId: GC, dateImport: '2031-10-02T14:00:00.000Z' }
        ]);
    });
    it('garde de l\'annotation ce qui relie et ce qui se lit : la fiche, le tampon et le moment de sa pose, le code, le texte sans le nom', () => {
        const rose = session.donnees[T + '_groupeEtudiants'].find((e) => e.sa === 'Oui');
        const a = session.donnees[T + '_annotationsTravaux'];
        expect(a).toHaveLength(1);
        expect(a[0]).toMatchObject({ id: 'A1', fichierId: 'F1', etudiantDA: rose.da, productionId: 'P1', groupeCoursId: GC });
        expect(a[0].pages['1'].stickers).toEqual([{ id: 'STK_1949000000000_1', autocollantId: 'obs-attention' }]);
        expect(a[0].pages['1'].shapes).toEqual([{ type: 'errfr_accord' }]);
        expect(a[0].pages['1'].textAnnotations).toHaveLength(1);
        expect(a[0].pages['1'].textAnnotations[0].text).toContain('Relis ta conclusion');
    });
    it('TÉMOIN : sans la fiche réduite, la production déposée ne relierait plus rien', () => {
        const B = chargerMoteur(muter(MOTEUR, "if (nomCourt === 'fichiersTravaux') return _fichesReduitesSurPlace(valeur, ctx);", "if (nomCourt === 'fichiersTravaux') return ECARTE;"));
        const s = B.construireSurPlace({ trimestre: T, donnees: trimestre() }, { hasard: hasardFixe() });
        expect(s.donnees).not.toHaveProperty(T + '_fichiersTravaux');
    });
    it('garde une clé inconnue, nettoyée', () => {
        expect(session.donnees[T + '_cleInconnue'].garde).toBe('GARDE_TEMOIN');
        expect(session.rapport.clesInconnues).toContain('cleInconnue');
    });
    it('ne garde aucune table de correspondance : le lien entre le DA et l\'identifiant ne vit que dans la session, hors de ce qui s\'énumère', () => {
        expect(Object.keys(session)).toEqual(['surPlace', 'trimestre', 'donnees', 'aDetruire', 'rapport']);
        expect(JSON.stringify({ donnees: session.donnees, aDetruire: session.aDetruire, comptes: session.rapport.comptes })).not.toContain(ROSE);
    });
    it('fait relire un nom trouvé dans le matériel, au lieu de le remplacer sans le dire', () => {
        const s = A.construireSurPlace({ trimestre: T, donnees: Object.assign(trimestre(), { [T + '_productions']: [{ id: 'P1', titre: 'Analyse de « Rose Latulipe »' }] }) }, { hasard: hasardFixe() });
        expect(s.rapport.passages.filter((p) => p.motif === A.MOTIFS.materiel).length).toBeGreaterThan(0);
    });
    it('TÉMOIN : sans la destruction du confidentiel, le texte confidentiel resterait', () => {
        const B = chargerMoteur(muter(MOTEUR, "confidentielEtudiants: 'les informations confidentielles'", "confidentielEtudiantsX: ''"));
        const s = B.construireSurPlace({ trimestre: T, donnees: trimestre() }, { hasard: hasardFixe() });
        expect(s.aDetruire).not.toContain(T + '_confidentielEtudiants');
    });
});

// ---------------------------------------------------------------------
// LE GESTE
// ---------------------------------------------------------------------
function monter(options) {
    options = options || {};
    const store = Object.assign({
        trimestres: [
            { id: T, nom: 'Automne 2031', actif: false, archive: true, dateFin: '2031-12-20' },
            { id: 'e2032', nom: 'Été 2032', actif: false, archive: false },
            { id: 'h2032', nom: 'Hiver 2032', actif: true, archive: false }
        ],
        h2032_groupeEtudiants: [{ id: 11, da: '2032011', prenom: 'Florence', nom: 'Gauthier', groupe: '00001' }]
    }, trimestre(), options.store || {});
    const copie = (v) => (v === undefined || v === null ? v : JSON.parse(JSON.stringify(v)));
    const journal = [];
    let pannes = options.panneApres === undefined ? Infinity : options.panneApres;
    const db = {
        getSync: (k, d) => (k in store ? copie(store[k]) : d),
        setSync(k, v) { store[k] = copie(v); return true; },
        get: async (k, d) => (k in store ? copie(store[k]) : d),
        async set(k, v) {
            if (k !== '_anonymisationEnCours' && pannes-- <= 0) throw new Error('PANNE_TEMOIN');
            journal.push('ecrit:' + k); store[k] = copie(v);
        },
        async remove(k) { journal.push('retire:' + k); delete store[k]; },
        keys: async () => Object.keys(store),
        flush: async () => {}
    };
    const win = { db, auDbPret: () => {}, notifications: { info: (m) => journal.push('dit:' + m) } };
    win.obtenirTrimestres = () => db.getSync('trimestres', []);
    win.CodexDataAnonyme = chargerMoteur();
    win.FichiersRestes = {
        releverPourSuppression: async (cles) => { journal.push('releve:' + cles.filter((k) => /_fichiersTravaux$/.test(k)).length); return { aRetirer: ['F1', 'F0'], nonVerifie: false }; },
        retirerApresSuppression: async (ids) => { journal.push('fichiers:' + ids.join(',')); return { retires: ids.length, echecs: [] }; }
    };
    const silence = { error: () => {}, warn: () => {} };
    new Function('window', 'document', 'console', options.source || GESTE)(win, {}, silence);
    return { G: win.AnonymiserTrimestre, store, journal, relancer: () => { pannes = Infinity; } };
}
const aucunNomAuTrimestre = (store) => {
    const texte = JSON.stringify(Object.keys(store).filter((k) => k.startsWith(T + '_') || k.includes(GC)).map((k) => [k, store[k]]));
    INTERDITS.forEach((mot) => { expect(texte, mot).not.toContain(mot); });
};

describe('le geste : ses refus', () => {
    it('refuse un trimestre ouvert, un trimestre à l\'écran, un trimestre introuvable', () => {
        const { G } = monter();
        expect(G.refus('e2032')).toBe(G.MOTS.refus.nonClos);
        expect(G.refus('h2032')).toBe(G.MOTS.refus.nonClos);
        expect(G.refus('z9999')).toBe(G.MOTS.refus.introuvable);
        expect(G.refus(T)).toBeNull();
        const clos = monter({ store: { trimestres: [{ id: T, nom: 'Automne 2031', actif: true, archive: true }] } });
        expect(clos.G.refus(T)).toBe(clos.G.MOTS.refus.actif);
    });
    it('refuse d\'écrire sans session préparée pour ce trimestre', async () => {
        const { G, store } = monter();
        const r = await G.appliquer(T, { surPlace: true, trimestre: 'e2032' }, {});
        expect(r.success).toBe(false);
        expect(store[T + '_groupeEtudiants'][0].nom).toBe('Latulipe');
    });
    it('refuse d\'écrire quand un nom resterait, et n\'écrit rien', async () => {
        const { G, store, journal } = monter();
        const session = await G.preparer(T, { hasard: hasardFixe() });
        session.donnees[T + '_productions'][0].titre = 'Pour Rose Latulipe';
        const r = await G.appliquer(T, session, {});
        expect(r).toMatchObject({ success: false, code: 'fuite' });
        expect(journal.filter((l) => l.startsWith('ecrit:') || l.startsWith('retire:'))).toEqual([]);
        expect(store[T + '_groupeEtudiants'][0].nom).toBe('Latulipe');
    });
});

describe('le geste : l\'écriture', () => {
    // Ajouts de l'assemblage (2 janv. 2027) : quatre traces que le geste laissait, trouvées en relisant les écrivains de js/.
    const DEHORS = {
        ['tableCorrespondance_' + T]: { correspondances: { ab12: ROSE } },
        presencesSecoursFermeture: JSON.stringify({ cle: T + '_presences', paires: [{ apres: { da: ELOISE } }] }),
        etatTirage: { exclus: [ROSE], dejaTires: [] },
        mapping_anonymisation: { [ROSE]: { prenom: 'Rhinocéros', nom: 'Ludique' } },
        [T + '_mapping_anonymisation']: { [ROSE]: { prenom: 'Rhinocéros', nom: 'Ludique', format: 'scout2' } },
        tableCorrespondance_h2032: { correspondances: { cd34: '2032011' } }
    };
    it('retire les traces rangées hors du trimestre et les noms scouts (ils sont tirés des initiales du vrai nom)', async () => {
        const { G, store } = monter({ store: DEHORS });
        expect((await G.appliquer(T, await G.preparer(T, { hasard: hasardFixe() }), {})).success).toBe(true);
        ['tableCorrespondance_' + T, 'presencesSecoursFermeture', 'etatTirage', 'mapping_anonymisation', T + '_mapping_anonymisation'].forEach((k) => expect(store, k).not.toHaveProperty(k));
        expect(store.tableCorrespondance_h2032).toEqual(DEHORS.tableCorrespondance_h2032);
        INTERDITS.concat('Rhinocéros').forEach((mot) => expect(JSON.stringify(store), mot).not.toContain(mot));
    });
    it('laisse le tirage et le double des présences d\'un autre trimestre', async () => {
        const autres = { etatTirage: { exclus: ['2032011'] }, presencesSecoursFermeture: JSON.stringify({ cle: 'h2032_presences', paires: [] }) };
        const { G, store } = monter({ store: autres });
        await G.appliquer(T, await G.preparer(T, { hasard: hasardFixe() }), {});
        expect(store.etatTirage).toEqual(autres.etatTirage);
        expect(store.presencesSecoursFermeture).toBe(autres.presencesSecoursFermeture);
    });
    it('TÉMOIN : sans le relevé hors du trimestre, la table de correspondance resterait', async () => {
        const { G, store } = monter({ store: DEHORS, source: muter(GESTE, 'await _clesHorsDuTrimestre(id, fiches)', '[]') });
        await G.appliquer(T, await G.preparer(T, { hasard: hasardFixe() }), {});
        expect(JSON.stringify(store['tableCorrespondance_' + T])).toContain(ROSE);
    });
    it('réécrit le trimestre, détruit ce qui doit l\'être, retire les fichiers, marque le registre, ne touche à rien d\'autre', async () => {
        const { G, store, journal } = monter();
        const session = await G.preparer(T, { hasard: hasardFixe() });
        const r = await G.appliquer(T, session, {});
        expect(r).toMatchObject({ success: true, eleves: 2, fichiers: { retires: 2, echecs: 0 } });
        aucunNomAuTrimestre(store);
        // Les fiches des productions restent, réduites ; leurs fichiers sont relevés puis retirés.
        expect(store[T + '_fichiersTravaux']).toHaveLength(1);
        expect(store[T + '_fichiersTravaux'][0]).not.toHaveProperty('nomFichier');
        expect(journal).toContain('releve:1');
        expect(store).not.toHaveProperty(T + '_confidentielEtudiants');
        expect(store).not.toHaveProperty('_anonymisationEnCours');
        expect(journal).toContain('fichiers:F1,F0');
        const t = store.trimestres.find((x) => x.id === T);
        expect(t.anonymise.eleves).toBe(2);
        expect(t.archive).toBe(true);
        expect(G.estAnonymise(t)).toBe(true);
        expect(G.refus(T)).toBe(G.MOTS.refus.deja);
        expect(store.h2032_groupeEtudiants[0].nom).toBe('Gauthier');
        expect(store[T + '_evaluationsSauvegardees'].map((e) => e.noteFinale).sort()).toEqual([64, 82]);
    });
    it('un mot laissé tel quel à la relecture (le titre d\'un conte) reste, et le geste passe', async () => {
        const { G, store } = monter({ store: { [T + '_productions']: [{ id: 'P1', titre: 'Analyse de « Rose Latulipe »' }] } });
        const session = await G.preparer(T, { hasard: hasardFixe() });
        const duTitre = session.rapport.passages.filter((p) => p.chemin.indexOf('productions') === 0);
        expect(duTitre.length).toBeGreaterThan(0);
        const choix = {};
        duTitre.forEach((p) => { choix[p.id] = 'original'; });
        const r = await G.appliquer(T, session, choix);
        expect(r.success).toBe(true);
        expect(store[T + '_productions'][0].titre).toBe('Analyse de « Rose Latulipe »');
        expect(JSON.stringify(store[T + '_groupeEtudiants'])).not.toContain('Latulipe');
        // Sans ce choix, le même titre part sous un surnom.
        const defaut = monter({ store: { [T + '_productions']: [{ id: 'P1', titre: 'Analyse de « Rose Latulipe »' }] } });
        await defaut.G.appliquer(T, await defaut.G.preparer(T, { hasard: hasardFixe() }), {});
        expect(defaut.store[T + '_productions'][0].titre).not.toContain('Latulipe');
    });
    it('une panne au milieu : le plan reste, la reprise au démarrage finit le travail', async () => {
        const m = monter({ panneApres: 2 });
        const session = await m.G.preparer(T, { hasard: hasardFixe() });
        const r = await m.G.appliquer(T, session, {});
        expect(r).toMatchObject({ success: false, code: 'ecriture' });
        expect(m.store).toHaveProperty('_anonymisationEnCours');
        expect(m.store.trimestres.find((x) => x.id === T).anonymise).toBeUndefined();
        expect(JSON.stringify(m.store._anonymisationEnCours)).not.toContain('Latulipe');
        m.relancer();
        expect(await m.G.reprendre()).toBe('Automne 2031');
        aucunNomAuTrimestre(m.store);
        expect(m.store).not.toHaveProperty('_anonymisationEnCours');
        expect(m.store.trimestres.find((x) => x.id === T).anonymise.eleves).toBe(2);
        expect(await m.G.reprendre()).toBeNull();
    });
    it('TÉMOIN : sans le plan rangé d\'abord, la panne ne laisserait rien à reprendre', async () => {
        const m = monter({ panneApres: 2, source: muter(GESTE, 'await window.db.set(CLE_EN_COURS, plan);', '') });
        const session = await m.G.preparer(T, { hasard: hasardFixe() });
        await m.G.appliquer(T, session, {});
        m.relancer();
        expect(await m.G.reprendre()).toBeNull();
    });
});

// ---------------------------------------------------------------------
// LE CODEX
// ---------------------------------------------------------------------
describe('le codex : un trimestre anonymisé ne se fusionne pas, une ouverture avertit', () => {
    const Codex = chargerCodex().Codex;
    const ici = {
        trimestres: [{ id: T, nom: 'Automne 2031', archive: true, anonymise: { date: '2032-01-10', eleves: 2 } }, { id: 'h2032', nom: 'Hiver 2032', actif: true }],
        [T + '_groupeEtudiants']: [{ da: 'E-AAAAAAAA', prenom: 'Loutre', nom: 'Patiente 47' }],
        [T + '_groupesCours']: [{ id: GC }],
        h2032_groupeEtudiants: [{ da: '2032011', nom: 'Gauthier' }]
    };
    const autre = () => Object.assign({ trimestres: [{ id: T, nom: 'Automne 2031', archive: true }, { id: 'h2032', nom: 'Hiver 2032' }], h2032_groupeEtudiants: [{ da: '2032012', nom: 'Fortin' }], thumbnail_F1: 'IMAGE', thumbnail_AUTRE: 'IMAGE2', ['snapshot_' + T + '_ressources']: {} }, trimestre());

    it('retire de l\'autre codex tout ce qu\'il porte du trimestre, et rien d\'autre', () => {
        const r = Codex._sansLesTrimestresAnonymises(ici, autre());
        expect(r.ids).toEqual([T]);
        expect(Object.keys(r.donnees).sort()).toEqual(['h2032_groupeEtudiants', 'thumbnail_AUTRE', 'trimestres']);
        expect(r.donnees.trimestres[0]).toEqual(ici.trimestres[0]);
        INTERDITS.forEach((mot) => { expect(JSON.stringify(r.donnees), mot).not.toContain(mot); });
    });
    it('vaut aussi quand c\'est l\'autre codex qui est anonymisé : les noms d\'ici ne s\'y mêlent pas', () => {
        const la = { trimestres: [{ id: T, anonymise: { date: '2032-01-10', eleves: 2 } }], [T + '_groupeEtudiants']: [{ da: 'E-BBBBBBBB' }] };
        const r = Codex._sansLesTrimestresAnonymises({ trimestres: [{ id: T, nom: 'Automne 2031', archive: true }], [T + '_groupeEtudiants']: trimestre()[T + '_groupeEtudiants'] }, la);
        expect(r.ids).toEqual([T]);
        expect(r.donnees).not.toHaveProperty(T + '_groupeEtudiants');
        expect(r.donnees.trimestres[0].anonymise).toBeUndefined();
    });
    it('ne ramène pas les DA par la table de correspondance ni par le tirage de l\'autre codex', () => {
        const ext = Object.assign(autre(), { ['tableCorrespondance_' + T]: { correspondances: { ab12: ROSE } }, etatTirage: { exclus: [ROSE] } });
        const r = Codex._sansLesTrimestresAnonymises(ici, ext).donnees;
        expect(r).not.toHaveProperty('tableCorrespondance_' + T);
        expect(r).not.toHaveProperty('etatTirage');
        const actif = Object.assign(autre(), { etatTirage: { exclus: ['2032012'] } });
        expect(Codex._sansLesTrimestresAnonymises(ici, actif).donnees.etatTirage).toEqual({ exclus: ['2032012'] });
    });
    it('un trimestre anonymisé que cet appareil n\'a pas entre tel quel : rien ne peut s\'y mêler', () => {
        const la = { trimestres: [{ id: T, anonymise: { date: '2032-01-10', eleves: 2 } }], [T + '_groupeEtudiants']: [{ da: 'E-BBBBBBBB' }] };
        const r = Codex._sansLesTrimestresAnonymises({ trimestres: [{ id: 'h2032' }] }, la);
        expect(r.ids).toEqual([]);
        expect(r.donnees).toBe(la);
    });
    it('ne touche à rien quand aucun trimestre n\'est anonymisé', () => {
        const ext = autre();
        const r = Codex._sansLesTrimestresAnonymises({ trimestres: [{ id: T }] }, ext);
        expect(r.donnees).toBe(ext);
        expect(r.ids).toEqual([]);
    });
    it('l\'ouverture d\'un codex d\'avant le geste pose la question, même à jour ; pas celle d\'un codex d\'après', () => {
        const aJour = { actif: true, nom: 'Codex d\'ici', modificationsDepuis: null };
        const perte = Codex._ceQueLOuvertureFeraitPerdre(autre(), aJour, ici.trimestres);
        expect(perte).toEqual({ absents: [], nonEnregistre: false, sansCodex: false, nomCodex: 'Codex d\'ici', nomsReviennent: [T] });
        expect(Codex._ceQueLOuvertureFeraitPerdre(ici, aJour, ici.trimestres)).toBeNull();
        const m = Codex._fenetreAvantDeRemplacer(perte, 'ancien.zip', { cours: {}, trimestres: { [T]: 'Automne 2031' } }).message;
        expect(m).toContain('Automne 2031 est anonymisé ici, mais ce codex le porte encore avec les noms des élèves : les noms reviendront.');
    });
});
