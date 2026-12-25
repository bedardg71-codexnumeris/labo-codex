/**
 * #1080 (3.114) et #1081 (4.45), 1.289 lot A · LES NOTES D'UNE ÉCHELLE CORRIGÉE
 * (js/notes-echelle-corrigee.js, `noteDuCalculActuel` et `noteDepuisPortee` de js/evaluation-calcul.js).
 *
 * Les essais de la consigne (A5) : la valeur d'un niveau changée, le compte est juste ; aucune note ne bouge
 * avant le geste ; une seule cochée, une seule change et reste verrouillée ; le journal porte l'avant et
 * l'après ; un écart sous la précision affichée n'est pas listé ; un code renommé est listé sans case ; le
 * plafond d'une reprise tient ; un trimestre clos refuse. Données fictives.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const { valeurNumeriqueDuNiveau } = chargerScript('js/echelles.js');

const GRILLE = { id: 'G1', nom: 'Grille témoin', criteres: [
    { id: 'c1', nom: 'Contenu', ponderation: 50 },
    { id: 'c2', nom: 'Organisation', ponderation: 30 },
    { id: 'c3', nom: 'Langue', ponderation: 20 }
] };
const GRILLE_POINTS = { id: 'GP', nom: 'En points', criteres: [{ id: 'p1', nom: 'Réponses', type: 'analytique', ponderation: 40 }] };
const echelle = () => ({ id: 'E1', nom: 'IDME témoin', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 59, valeurCalcul: 40 },
    { code: 'D', nom: 'En développement', min: 60, max: 74, valeurCalcul: 65 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 89, valeurCalcul: 80 },
    { code: 'E', nom: 'Étendu', min: 90, max: 100, valeurCalcul: 95 }
] });

let n = 0;
function evaluation(niveaux, plus) {
    n++;
    return Object.assign({
        id: 'EVAL_' + n, etudiantDA: 'DA' + n, etudiantNom: 'Élève Fictif ' + n, productionId: 'P1', productionNom: 'Analyse',
        grilleId: 'G1', echelleId: 'E1', verrouillee: true,
        criteres: Object.keys(niveaux).map((id) => ({ critereId: id, critereNom: GRILLE.criteres.find((c) => c.id === id).nom, niveauSelectionne: niveaux[id] }))
    }, plus || {});
}

function monter({ evaluations, ech = echelle(), pratiques = [], trimestre = 'a2026', clos = false, codex = true }) {
    const base = { evaluationsSauvegardees: evaluations, grillesTemplates: [GRILLE, GRILLE_POINTS], echellesTemplates: [ech], pratiquesConfigurables: pratiques };
    const ecritures = [];
    const db = {
        getSync: (k, d) => (k in base ? base[k] : d),
        modifier: async (k, mutateur) => {
            const r = await mutateur(JSON.parse(JSON.stringify(base[k])));
            if (r !== undefined) { base[k] = r; ecritures.push(k); }
            return r;
        }
    };
    const refus = [];
    const avis = [];
    const win = {
        addEventListener() {}, removeEventListener() {},
        obtenirTrimestreId: () => trimestre,
        refuserSiTrimestreClos: (k, geste, discret) => { if (clos && !discret) refus.push(geste); return clos; },
        notifications: { succes: (m) => avis.push(['succes', m]), warning: (m) => avis.push(['warning', m]) },
        grilleEntierementEnPoints: (g) => !!g && (g.criteres || []).length > 0 && g.criteres.every((c) => c.type === 'analytique')
    };
    const document = { getElementById: () => null, body: { classList: { contains: () => false } }, addEventListener() {}, removeEventListener() {} };
    const demandes = [];
    const globaux = {
        db, cle: (k) => k, document, valeurNumeriqueDuNiveau,
        grilleEntierementEnPoints: win.grilleEntierementEnPoints,
        Codex: { proposerAvantSuppression: async (g) => { demandes.push(g); return codex; } }
    };
    chargerScript('js/note-pourcentage.js', {}, win);
    chargerScript('js/evaluation-calcul.js', globaux, win);
    chargerScript('js/journal.js', Object.assign({ echapperHtml: (t) => String(t), formaterNotePourcentage: win.formaterNotePourcentage }, globaux), win);
    chargerScript('js/notes-echelle-corrigee.js', globaux, win);
    return { win, base, ecritures, refus, avis, demandes, api: win.NotesEchelleCorrigee };
}

describe('#1080 (3.114) · le calcul sans écran', () => {
    it('noteDuCalculActuel redonne la note d\'une évaluation dont rien n\'a changé', () => {
        const e = evaluation({ c1: 'M', c2: 'M', c3: 'D' }, { noteFinale: 77 });
        const { win } = monter({ evaluations: [e] });
        const r = win.noteDuCalculActuel(e, GRILLE, echelle());
        expect(r).toMatchObject({ calculable: true, raison: null, niveauGlobal: 'M' });
        expect(r.pourcentage).toBeCloseTo(77, 9);
        expect(r.portee.ponderationCouverte).toBe(100);
    });

    it('le plafond d\'une reprise ciblée tient', () => {
        const e = evaluation({ c1: 'E', c2: 'E', c3: 'E' }, { noteFinale: 74, plafondNoteCiblee: 'D' });
        const { win } = monter({ evaluations: [e] });
        const r = win.noteDuCalculActuel(e, GRILLE, echelle());
        expect(r.pourcentage).toBe(74);      // 95 plafonné au maximum de « D »
        expect(r.niveauGlobal).toBe('D');
    });

    it('un critère algorithmique compte par son pourcentage enregistré, sauf si son niveau a été choisi à la main', () => {
        const algo = evaluation({ c1: 'M', c2: 'M', c3: 'I' }, { donneesAlgorithmiques: { c3: { pourcentage: 55, niveau: 'I' } } });
        const main = evaluation({ c1: 'M', c2: 'M', c3: 'D' }, { donneesAlgorithmiques: { c3: { pourcentage: 55, niveau: 'I' } } });
        const { win } = monter({ evaluations: [algo, main] });
        expect(win.noteDuCalculActuel(algo, GRILLE, echelle()).pourcentage).toBeCloseTo(0.8 * 80 + 0.2 * 55, 9);
        expect(win.noteDuCalculActuel(main, GRILLE, echelle()).pourcentage).toBeCloseTo(0.8 * 80 + 0.2 * 65, 9);
    });

    it('sans grille, sans échelle, sans critère compté ou avec un code disparu : pas de note, et la raison', () => {
        const e = evaluation({ c1: 'M', c2: 'M', c3: 'X' }, { noteFinale: 77 });
        const { win } = monter({ evaluations: [e] });
        expect(win.noteDuCalculActuel(e, null, echelle()).raison).toBe('grille');
        expect(win.noteDuCalculActuel(e, GRILLE, null).raison).toBe('echelle');
        expect(win.noteDuCalculActuel(e, GRILLE, echelle())).toMatchObject({ calculable: false, raison: 'incomplete', pourcentage: null });
        expect(win.noteDuCalculActuel(evaluation({}), GRILLE, echelle()).raison).toBe('vide');
    });

    it('la portée est relue, pas reprise de l\'évaluation', () => {
        const e = evaluation({ c1: 'M', c2: 'M', c3: 'D' }, { noteFinale: 77, ponderationCouverte: 80 });
        const { win } = monter({ evaluations: [e] });
        expect(win.noteDuCalculActuel(e, GRILLE, echelle()).portee.ponderationCouverte).toBe(100);
    });
});

describe('#1080 (3.114) · les évaluations touchées par une échelle corrigée', () => {
    function lot() {
        return [
            evaluation({ c1: 'M', c2: 'M', c3: 'D' }, { noteFinale: 77, niveauFinal: 'M' }),               // M partout sauf c3
            evaluation({ c1: 'M', c2: 'D', c3: 'D' }, { noteFinale: 72.5, niveauFinal: 'D' }),
            evaluation({ c1: 'D', c2: 'D', c3: 'D' }, { noteFinale: 65, niveauFinal: 'D' }),               // sans « M » : inchangée
            evaluation({ c1: 'M', c2: 'M', c3: 'M' }, { noteFinale: 80, niveauFinal: 'M', verrouillee: false }),   // SA2
            evaluation({ c1: 'M', c2: 'M', c3: 'M' }, { noteFinale: 80, niveauFinal: 'M', remplaceeParId: 'EVAL_X' }),
            evaluation({ c1: 'M', c2: 'M', c3: 'M' }, { noteFinale: 80, niveauFinal: 'M', travailEnCours: true }),
            evaluation({}, { noteFinale: 80, niveauFinal: 'M', sansGrille: true, grilleId: null }),
            evaluation({ c1: 'M', c2: 'M', c3: 'M' }, { noteFinale: 80, niveauFinal: 'M', echelleId: 'AUTRE' }),
            evaluation({}, { noteFinale: 75, grilleId: 'GP', pointsAnalytiques: { p1: 30 } })              // grille entièrement en points
        ];
    }
    const corrigee = () => { const e = echelle(); e.niveaux[2].valeurCalcul = 82; return e; };   // « M » : 80 → 82

    it('avant la correction, rien n\'est listé', () => {
        const { api } = monter({ evaluations: lot() });
        expect(api.inventaire('E1')).toEqual({ ecarts: [], sansCalcul: [] });
        expect(api.phraseDuCompte(0)).toBe('');
    });

    it('la valeur d\'un niveau changée : le compte est juste, et aucune note n\'a bougé', () => {
        const evaluations = lot();
        const avant = JSON.stringify(evaluations);
        const { api, ecritures } = monter({ evaluations, ech: corrigee() });
        const inv = api.inventaire('E1');
        expect(inv.ecarts.map((l) => [l.id, l.remise, Math.round(l.recalculee * 100) / 100, l.niveauRecalcule])).toEqual([
            [evaluations[0].id, 77, 78.6, 'M'],
            [evaluations[1].id, 72.5, 73.5, 'D']
        ]);
        expect(inv.sansCalcul).toEqual([]);
        expect(api.phraseDuCompte(2)).toBe('2 évaluations verrouillées gardent une note différente de celle du calcul actuel.');
        expect(api.phraseDuCompte(1)).toBe('1 évaluation verrouillée garde une note différente de celle du calcul actuel.');
        expect(JSON.stringify(evaluations)).toBe(avant);
        expect(ecritures).toEqual([]);
    });

    it('un écart sous la précision affichée n\'est pas listé', () => {
        const ech = echelle(); ech.niveaux[2].valeurCalcul = 80.04;   // 77 → 77,032 : s'affiche « 77 % »
        const { api } = monter({ evaluations: lot(), ech });
        expect(api.inventaire('E1').ecarts).toEqual([]);
    });

    it('un code renommé : listé à part, sans note recalculée, avec la raison', () => {
        const ech = echelle(); ech.niveaux[2].code = 'A';
        const evaluations = lot();
        const { api } = monter({ evaluations, ech });
        const inv = api.inventaire('E1');
        expect(inv.ecarts).toEqual([]);
        expect(inv.sansCalcul.map((l) => l.id)).toEqual([evaluations[0].id, evaluations[1].id]);
        expect(inv.sansCalcul[0].raison).toBe('Le niveau « M » n\'a plus de valeur dans l\'échelle.');
        expect(inv.sansCalcul[0].recalculee).toBeUndefined();
        // Une copie dont TOUS les niveaux ont disparu : la même raison, pas « aucun critère ».
        const ech2 = echelle(); ech2.niveaux[1].code = 'P';
        expect(monter({ evaluations: [evaluation({ c1: 'D', c2: 'D', c3: 'D' }, { noteFinale: 65 })], ech: ech2 }).api.inventaire('E1').sansCalcul[0].raison)
            .toBe('Le niveau « D » n\'a plus de valeur dans l\'échelle.');
    });

    it('A2025 et H2026 : rien n\'est compté, rien n\'est signalé', () => {
        expect(monter({ evaluations: lot(), ech: corrigee(), trimestre: 'h2026' }).api.inventaire('E1')).toEqual({ ecarts: [], sansCalcul: [] });
        expect(monter({ evaluations: lot(), ech: corrigee(), trimestre: 'A2025' }).api.inventaire('E1')).toEqual({ ecarts: [], sansCalcul: [] });
    });

    it('4.45 : une évaluation qui nomme l\'échelle par sa pratique (`pratique-<id>`) est du lot', () => {
        const ech = corrigee();
        const pratique = { id: 'PR1', config: { echelle: { echelle_id: 'E1', niveaux: ech.niveaux } } };
        const e = evaluation({ c1: 'M', c2: 'M', c3: 'D' }, { noteFinale: 77, niveauFinal: 'M', echelleId: 'pratique-PR1' });
        const autre = evaluation({ c1: 'M', c2: 'M', c3: 'D' }, { noteFinale: 77, niveauFinal: 'M', echelleId: 'pratique-ABSENTE' });
        const { api } = monter({ evaluations: [e, autre], ech, pratiques: [pratique] });
        expect(api.inventaire('E1').ecarts.map((l) => l.id)).toEqual([e.id]);
    });

    it('une seule cochée, une seule change, elle reste verrouillée, et le journal porte l\'avant et l\'après', async () => {
        const evaluations = lot();
        const { api, base, ecritures, avis, demandes, win } = monter({ evaluations, ech: corrigee() });
        const inv = api.inventaire('E1');
        const fait = await api.recalculer([inv.ecarts[0]]);
        expect(fait).toBe(true);
        expect(demandes).toEqual(['recalculNotes']);
        expect(ecritures).toEqual(['evaluationsSauvegardees']);   // une seule écriture
        const ecrites = base.evaluationsSauvegardees;
        const changee = ecrites[0];
        expect(changee.noteFinale).toBeCloseTo(78.6, 9);
        expect(changee.niveauFinal).toBe('M');
        expect(changee.ponderationCouverte).toBe(100);
        expect(changee.verrouillee).toBe(true);
        expect(changee.journal.length).toBe(1);
        expect(changee.journal[0].action).toBe('note_recalculee');
        expect(changee.journal[0].details.avant).toEqual({ noteFinale: 77, niveauFinal: 'M', ponderationCouverte: null });
        expect(changee.journal[0].details.apres.noteFinale).toBeCloseTo(78.6, 9);
        // Rien d'autre ne change : ni dans elle, ni dans les autres.
        const sansLesTrois = (e) => { const c = Object.assign({}, e); ['noteFinale', 'niveauFinal', 'ponderationCouverte', 'journal'].forEach((k) => delete c[k]); return c; };
        expect(sansLesTrois(changee)).toEqual(sansLesTrois(evaluations[0]));
        expect(JSON.stringify(ecrites.slice(1))).toBe(JSON.stringify(evaluations.slice(1)));
        expect(avis).toEqual([['succes', '1 note recalculée.']]);
        // Le journal sait la lire.
        const html = win.Journal.formaterEntreeJournal(changee.journal[0]);
        expect(html).toContain('Note recalculée');
        expect(html).toContain('77\u00A0% → 78,6\u00A0%');
    });

    it('une évaluation changée entre-temps est laissée et comptée dans le message', async () => {
        const evaluations = lot();
        const { api, base, avis } = monter({ evaluations, ech: corrigee() });
        const inv = api.inventaire('E1');
        base.evaluationsSauvegardees[0].verrouillee = false;   // déverrouillée depuis l'ouverture de la fenêtre
        base.evaluationsSauvegardees[1].noteFinale = 70;       // sa note a changé
        const fait = await api.recalculer(inv.ecarts);
        expect(fait).toBe(true);
        expect(base.evaluationsSauvegardees[0].noteFinale).toBe(77);
        expect(base.evaluationsSauvegardees[1].noteFinale).toBe(70);
        expect(avis).toEqual([['warning', 'Aucune note recalculée. 2 évaluations ont changé entre-temps : elles gardent leur note.']]);
    });

    it('un trimestre clos refuse, avant même de proposer le codex', async () => {
        const evaluations = lot();
        const { api, base, refus, demandes, ecritures } = monter({ evaluations, ech: corrigee(), clos: true });
        const fait = await api.recalculer(api.inventaire('E1').ecarts);
        expect(fait).toBe(false);
        expect(refus).toEqual(['Recalculer les notes']);
        expect(demandes).toEqual([]);
        expect(ecritures).toEqual([]);
        expect(base.evaluationsSauvegardees[0].noteFinale).toBe(77);
    });

    it('le codex refusé (Annuler) : rien ne s\'écrit', async () => {
        const { api, ecritures } = monter({ evaluations: lot(), ech: corrigee(), codex: false });
        expect(await api.recalculer(api.inventaire('E1').ecarts)).toBe(false);
        expect(ecritures).toEqual([]);
    });
});
