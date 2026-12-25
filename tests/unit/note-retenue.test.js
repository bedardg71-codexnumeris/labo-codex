/**
 * La note retenue (Grégoire, 8 déc. 2026, 17 h 12 à 17 h 16) — la note finale fixée par l'enseignant·e.
 *   1. rangée à part (`<trim>_notesRetenues`), elle n'écrase jamais la note calculée ;
 *   2. le profil la montre en gras avec « fixée par toi », la calculée à côté ;
 *   3. le calcul qui change ensuite ne la touche pas ; une alerte le dit ;
 *   4. un champ vidé rend sa place à la calculée ;
 *   5. le tableau et l'export la prennent, marquée, la calculée à côté ;
 *   6. la rétroaction de l'élève la montre à la place de la calculée, sans la calculée ni la marque.
 *
 *   cd tests && npx vitest run unit/note-retenue.test.js
 *
 * Break-tests (8 déc. 2026) : `appliquer` qui rend la calculée rend (a) rouge ; l'alerte jamais levée rend (a) rouge ;
 * `fixer(null)` qui n'efface pas rend (b) rouge ; l'export qui garde la calculée en « Note finale » rend (c) rouge ; le
 * PDF qui garde la ligne de calcul rend (d) rouge.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
function monter(store, calcule) {
    const db = { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync: (k, v) => { store[k] = clone(v); } };
    const modifierEtAnnoncer = async (k, mut, defaut) => { const v = await mut(k in store ? clone(store[k]) : defaut); if (v !== undefined) store[k] = clone(v); };
    return chargerScript('js/note-retenue.js', { db, cle: (k) => 'a2026_' + k, modifierEtAnnoncer,
        obtenirIdPratiqueActive: () => 'p1', simulerIndices: (da) => (calcule && da in calcule ? { noteConstructible: true, P: calcule[da] } : null) });
}

describe('la note retenue', () => {
    it('(a) lire, appliquer, alerte quand le calcul change ; lecture des saisies', async () => {
        const store = {};
        const w = monter(store, { '1': 59.6 });
        const NR = w.NoteRetenue;
        expect(NR.pour('1', 59.6)).toEqual({ note: 59.6, retenue: false, calculee: 59.6, calculAChange: false });
        await NR.fixer('1', 60, NR.noteCalculee('1'));
        expect(store.a2026_notesRetenues['1']).toMatchObject({ note: 60, calculeeAuMoment: 59.6 });
        expect(NR.pour('1', 59.6)).toEqual({ note: 60, retenue: true, calculee: 59.6, calculAChange: false });
        expect(NR.pour('1', 61.2)).toEqual({ note: 60, retenue: true, calculee: 61.2, calculAChange: true });
        expect(['59,5', '60', ' 72.3 % ', '', '101', 'abc', '-3', '72,25'].map(NR.lireSaisie)).toEqual([59.5, 60, 72.3, null, undefined, undefined, undefined, undefined]);
    });

    it('(b) vider rend sa place à la calculée ; les autres élèves ne bougent pas', async () => {
        const store = { a2026_notesRetenues: { '2': { note: 80, calculeeAuMoment: 78 } } };
        const w = monter(store, {});
        await w.NoteRetenue.fixer('1', 61, 59.7);
        await w.NoteRetenue.fixer('1', null, 59.7);
        expect(store.a2026_notesRetenues).toEqual({ '2': { note: 80, calculeeAuMoment: 78 } });
        expect(w.NoteRetenue.pour('1', 59.7).retenue).toBe(false);
    });

    it('(c) l\'export : « Note finale » prend la note retenue, marquée, la calculée à côté', () => {
        const w = chargerScript('js/export-resultats-finaux.js', { db: { getSync: () => ({}) }, cle: (k) => k });
        const construire = w._exportResultats.construireLignesSynthese;
        const lignes = construire([{ da: '1', nom: 'A', prenom: 'B' }, { da: '2', nom: 'C', prenom: 'D' }],
            { notesRetenues: { '1': { note: 60 } } }, (da) => ({ P: da === '1' ? 59.6 : 81, noteConstructible: true }));
        expect(lignes[0].slice(8)).toEqual([60, 'provisoire', '', 'oui', 59.6]);
        expect(lignes[1].slice(8)).toEqual([81, 'provisoire', '', '', 81]);
        // Grégoire (8 déc., 21 h 33) : sans note calculée, le Statut dit « fixée par toi » (plus « non constructible »).
        const nc = construire([{ da: '3', nom: 'E', prenom: 'F' }], { notesRetenues: { '3': { note: 61 } } },
            () => ({ P: 0, noteConstructible: false, causeNonConstructible: 'aucune copie' }));
        // ↻ #1086, A.36 (23 déc. 2026) : ce contexte n'a pas de pratique assignée ; la note calculée absente s'écrit d'un tiret.
        expect(nc[0].slice(8)).toEqual([61, 'fixée par toi', '', 'oui', '—']);
        const ncSans = construire([{ da: '3', nom: 'E', prenom: 'F' }], {}, () => ({ P: 0, noteConstructible: false, causeNonConstructible: 'aucune copie' }));
        expect(ncSans[0][9]).toBe('non constructible – aucune copie');
    });
});

describe('la note retenue dans la rétroaction de l\'élève', () => {
    const PRODUCTIONS = [{ id: 'A1', titre: 'Artefact 1', type: 'artefact-portfolio', categorie: 'selection' }];
    function bilan(retenue) {
        const g = { db: { getSync: (k, d) => (d !== undefined ? d : null), setSync: () => {}, get: async () => null, set: async () => {} }, cle: (k) => 'test_' + k };
        const w = chargerScript('js/synthese-retroaction-data.js', Object.assign({}, g, {
            NoteRetenue: { lire: (da) => (retenue && da === '111' ? { note: retenue } : null) },
            designerPratiqueActive: () => ({ donnees: { configuration: {} } }), affichageNoteDeLaPratique: () => 'complet',
            obtenirConfigPratiqueActive: () => ({}),
            obtenirDonneesSelonMode: (k) => (k === 'productions' ? PRODUCTIONS : k === 'evaluationsSauvegardees' ? [{ id: 'E1', etudiantDA: '111', productionId: 'A1', niveauFinal: 'D', noteFinale: 59.6 }] : []),
            obtenirTrimestreActif: () => ({ id: 'T1', nom: 'A2026' }), obtenirPreference: () => null, obtenirEchelleResolue: () => null,
            evaluationNonRemise: () => false, evaluationTravailEnCours: () => false, obtenirEtudiantsCoursActif: () => [], obtenirGroupesCours: () => [],
            travauxStockage: { obtenirAnnotationFichier: () => null }, travauxOutils: { AUTOCOLLANTS: [] },
            calculerDetailsNoteFinale: () => ({ portfolio: { methodeSelection: 'hybride', moyenne: 59.6, nombreEvalues: 1,
                artefactsRetenus: [{ productionId: 'A1', niveau: 'D', note: 59.6, bloc: 'selection' }],
                blocs: { selection: { poids: 100, moyenne: 59.6, repartition: 'egales', termes: [{ note: 59.6, poids: 1 }], diviseur: 1, contribution: 59.6 } } } })
        }));
        const r = chargerScript('js/synthese-retroaction-rendu.js', { db: g.db, cle: g.cle, echapperHtml: (s) => String(s) });
        const ev = { id: 'E1', etudiantDA: '111', productionId: 'A1', grilleId: 'G1', echelleId: 'ECH', niveauFinal: 'D', noteFinale: 59.6,
            criteres: [{ critereId: 'c1', critereNom: 'Structure', niveauSelectionne: 'D', ponderation: 100 }] };
        const fb = w.syntheseRetroactionData.construireFeedback(ev, { id: 'F1' }, null);
        const html = r.syntheseRetroactionRendu.rendreSyntheseHTML(fb);
        return tranche(html, 'Note provisoire').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
    }

    it('(d) l\'élève lit la note retenue à la place de la calculée, sans la ligne du calcul ni la marque', () => {
        const sans = bilan(null);
        expect(sans).toMatch(/59,6/);
        // Le résultat de la production reste le sien (« Artefact 1 (D, 59,6 %) ») ; après lui, plus aucune trace du calcul.
        const apres = (t) => t.split('Artefact 1 (D, 59,6')[1];
        expect(apres(sans)).toMatch(/59,6/);
        const avec = bilan(60);
        expect(apres(avec)).toMatch(/\b60(,0)?[\s\u00A0]%/);
        expect(apres(avec)).not.toMatch(/59,6|Pondérations|=/);
        expect(avec).not.toMatch(/fixée par toi|calculée/);
    });
});
