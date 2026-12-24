/**
 * #378 (LOT A DE LA 1.299, 24 déc. 2026) — CE QU'UN NOUVEAU CALENDRIER CHANGE, SIGNALÉ SANS RIEN DÉPLACER
 *
 * Décision de Grégoire (4 août et 15 oct. 2026, `plans de travail/DECISIONS-2026-10-15-groupe-3.md`, question 3) :
 * aucun automatisme. Les remises et les présences déjà saisies restent à leur date ; l'application signale ce qui
 * change de semaine ou tombe sur un jour devenu congé.
 *
 * Ce que ce banc verrouille, sur les modules RÉELS (`js/trimestre.js`, `js/horaire.js`, `js/indices.js`,
 * `js/saisie-presences.js`, `js/trimestre-v2-init.js`, `js/calendrier-changements.js`, `js/modes.js`) :
 *   1. LA MESURE : les présences d'un jour devenu congé ne sont pas effacées ; le taux retire ce jour du numérateur
 *      comme du dénominateur ; le jour redevenu jour de cours retrouve ses présences ;
 *   2. LE CORRECTIF : après le geste, les séances et les taux GARDÉS (`indicesAssiduite`) suivent tout de suite, pour
 *      les trois gestes (journée sans cours, dates du trimestre, semaines spéciales) ;
 *   3. la comparaison, sur le vrai générateur de calendrier : congé ajouté, congé retiré, fin des cours reculée,
 *      reprise un samedi, deux groupes aux échéances différentes, remise déjà passée (SA1) ;
 *   4. la liste à l'écran : après le geste, avec un lien par production ; rien à signaler, rien ne s'affiche ;
 *      plus tard, seules les remises sur un congé ; le chargement de la section ne compare jamais ;
 *   5. rien n'est écrit dans les productions ni dans les présences.
 *
 * Contre-épreuve (journal en fin de fichier). Noms et dates fictifs.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase, elementDom, clone } from './_helpers/bac-suivi.js';

const A = '2000001', B = '2000002', C = '2000003';
const MAR1 = '2026-08-25', JEU1 = '2026-08-27', MAR2 = '2026-09-01', JEU2 = '2026-09-03', MAR3 = '2026-09-08', JEU3 = '2026-09-10';
const AUJOURDHUI = '2026-09-04';   // un vendredi : quatre séances passées, deux à venir
const fiche = (da, date, p) => ({ date, da, periodesPresentes: p, notes: '', coursId: 'GC1' });
const CONGE = (date, extra) => Object.assign({ id: 'E_' + date, dateEvenement: date, description: 'Congé fictif', categorie: 'institutionnel', horaireReprise: '', dateReprise: '' }, extra);

/** Trois semaines de cours, mardi et jeudi, 2 périodes ; quatre séances saisies ; Boréal absent le mardi 1er sept. */
function depart({ productions = [], journees = [] } = {}) {
    const store = storeBase();
    store.trimestreActif = 'test';
    store.trimestres = [{ id: 'test', session: 'automne', annee: '2026', actif: true }];
    store.test_cadreCalendrier = { dateDebut: '2026-08-24', finCours: '2026-09-11', finTrimestre: '2026-09-18' };
    store.test_journeesSansCours = journees;
    store.test_horaires = [{ id: 'H1', nom: 'Mar / Jeu', periodesParSeance: 2, seances: [
        { id: 'S1', lettre: 'A', jour: 'Mardi', heureDebut: '08:00', heureFin: '09:40' },
        { id: 'S2', lettre: 'B', jour: 'Jeudi', heureDebut: '08:00', heureFin: '09:40' }] }];
    store.test_groupesCours[0].horaireId = 'H1';
    store.test_groupesCours[1].horaireId = 'H1';
    store.groupeCoursActif.horaireId = 'H1';
    store.test_presences = [];
    for (const d of [MAR1, JEU1, MAR2, JEU2]) {
        store.test_presences.push(fiche(A, d, 2), fiche(B, d, d === MAR2 ? 0 : 2), fiche(C, d, d === JEU1 ? 0 : 2));
    }
    store.test_productions = productions;
    return store;
}

const CHAMPS_CADRE = { 'v2-debutTrimestre': 'dateDebut', 'v2-finCours': 'finCours', 'v2-finTrimestre': 'finTrimestre', 'v2-remiseNotes': 'remiseNotes',
    'v2-semainePlanificationDebut': 'semainePlanificationDebut', 'v2-semainePlanificationFin': 'semainePlanificationFin',
    'v2-semaineExamensDebut': 'semaineExamensDebut', 'v2-semaineExamensFin': 'semaineExamensFin' };

function banc(store, opts = {}) {
    const ref = {};
    const f = (n) => (...a) => ref.win[n](...a);
    const elements = { 'v2-changementsCalendrier': elementDom({ id: 'v2-changementsCalendrier' }) };
    elements['v2-changementsCalendrier'].classList.add('u-hide');
    for (const id of Object.keys(CHAMPS_CADRE)) elements[id] = elementDom({ id, value: (store.test_cadreCalendrier || {})[CHAMPS_CADRE[id]] || '' });
    const navigations = [], ouvertes = [];
    const b = monter(store, { aujourdhui: opts.aujourdhui || AUJOURDHUI, elements, confirmer: true, globaux: {
        obtenirSeancesCompletes: f('obtenirSeancesCompletes'), obtenirSeancesHoraire: f('obtenirSeancesHoraire'),
        obtenirCalendrierComplet: f('obtenirCalendrierComplet'), genererSeancesCompletes: f('genererSeancesCompletes'),
        obtenirInfosJour: f('obtenirInfosJour'), obtenirDureePeriode: () => 50,
        setValue: (id, v) => { b.document.getElementById(id).value = v; },
        afficherCalendrierScolaire() {}, naviguerVers: (s, ss) => { navigations.push(s + '-' + ss); return true; } },
        modules: ['js/date-en-lettres.js', 'js/horaire-fusion.js', 'js/trimestre.js', 'js/horaire.js', 'js/saisie-presences.js', 'js/indices.js',
            'js/calendrier-changements.js', 'js/trimestre-v2-init.js'] });
    ref.win = b.win;
    b.win.afficherStatistiquesTrimestreV2 = () => {};
    b.win.modifierProduction = async (id) => { ouvertes.push(id); };
    b.win.genererCalendrierComplet();
    b.win.genererSeancesCompletes();
    b.win.calculerEtSauvegarderIndicesAssiduite();
    const zone = elements['v2-changementsCalendrier'];
    return Object.assign(b, { zone, navigations, ouvertes,
        cal: () => store.test_calendrierComplet || {},
        /** Le geste « + Ajouter » une journée sans cours, par le formulaire. */
        ajouterJournee(date, extra) {
            b.win.afficherFormEvenementV2();
            const e = Object.assign({ description: 'Congé fictif', categorie: 'institutionnel', horaireReprise: '', dateReprise: '' }, extra);
            b.document.getElementById('v2-dateEvenement').value = date;
            b.document.getElementById('v2-descriptionEvenement').value = e.description;
            b.document.getElementById('v2-categorieEvenement').value = e.categorie;
            b.document.getElementById('v2-horaireReprise').value = e.horaireReprise;
            b.document.getElementById('v2-dateReprise').value = e.dateReprise;
            b.win.confirmerEvenementV2();
        },
        /** Le geste « changer une date du trimestre » : le champ, puis l'enregistrement au changement. */
        changerDate(idChamp, valeur) { b.document.getElementById(idChamp).value = valeur; return b.win.sauvegarderCadreCalendrierV2(); },
        taux(da) { const r = b.win.calculerAssiduite(da, null); return r.periodesPresentes + '/' + r.periodesOffertes; },
        tauxGarde(da) { const r = store.test_indicesAssiduite.sommatif[da]; return r.periodesPresentes + '/' + r.periodesOffertes; },
        texte() { return zone.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); },
        visible() { return !zone.classList.contains('u-hide'); }
    });
}

const PROD = (id, titre, extra) => Object.assign({ id, titre }, extra);
const CC = (b) => b.win.ChangementsCalendrier;
/** Le calendrier que le VRAI générateur écrit pour ce cadre et ces journées. */
function calendrier(journees, cadre) {
    const store = depart({ journees });
    if (cadre) Object.assign(store.test_cadreCalendrier, cadre);
    const b = banc(store);
    const cal = clone(b.cal());
    b.restaurerHorloge();
    return cal;
}

describe('#378 — 1. la mesure : les présences d\'un jour devenu congé', () => {
    it('ne sont pas effacées ; le jour sort du numérateur comme du dénominateur ; redevenu jour de cours, il les retrouve', () => {
        const store = depart();
        const b = banc(store);
        expect([b.taux(A), b.taux(B), b.taux(C)]).toEqual(['8/8', '6/8', '6/8']);
        const presencesAvant = JSON.stringify(store.test_presences);

        b.ajouterJournee(MAR2);
        expect(store.test_calendrierComplet[MAR2].statut).toBe('conge');
        expect(JSON.stringify(store.test_presences)).toBe(presencesAvant);
        expect(Object.keys(store.seancesCompletes_gc_GC1)).not.toContain(MAR2);
        // Boréal était absent ce mardi : son absence ne compte plus, ni les 2 périodes offertes.
        expect([b.taux(A), b.taux(B), b.taux(C)]).toEqual(['6/6', '6/6', '4/6']);

        b.win.confirm = () => true;
        b.win.supprimerEvenementV2(store.test_journeesSansCours[0].id);
        expect(store.test_calendrierComplet[MAR2].statut).toBe('cours');
        expect(JSON.stringify(store.test_presences)).toBe(presencesAvant);
        expect([b.taux(A), b.taux(B), b.taux(C)]).toEqual(['8/8', '6/8', '6/8']);
        b.restaurerHorloge();
    });
});

describe('#378 — 2. le correctif : séances et taux gardés suivent le geste, sans attendre un rechargement', () => {
    it('une journée sans cours ajoutée : le taux gardé de Boréal passe de 6/8 à 6/6', () => {
        const store = depart();
        const b = banc(store);
        expect(b.tauxGarde(B)).toBe('6/8');
        b.ajouterJournee(MAR2);
        expect(b.tauxGarde(B)).toBe('6/6');
        b.restaurerHorloge();
    });

    it('une semaine spéciale posée sur des séances saisies : les séances et le taux gardé suivent', () => {
        const store = depart();
        const b = banc(store);
        b.changerDate('v2-semainePlanificationDebut', '2026-08-31');
        b.changerDate('v2-semainePlanificationFin', '2026-09-04');
        expect(Object.keys(store.seancesCompletes_gc_GC1)).not.toContain(MAR2);
        expect(Object.keys(store.seancesCompletes_gc_GC1)).not.toContain(JEU2);
        expect(b.tauxGarde(B)).toBe('4/4');
        expect(b.tauxGarde(C)).toBe('2/4');
        b.restaurerHorloge();
    });

    it('la fin des cours avancée avant une séance saisie : même chose', () => {
        const store = depart();
        const b = banc(store);
        b.changerDate('v2-finCours', '2026-09-02');
        expect(Object.keys(store.seancesCompletes_gc_GC1)).toEqual([MAR1, JEU1, MAR2]);
        expect(b.tauxGarde(A)).toBe('6/6');
        b.restaurerHorloge();
    });
});

describe('#378 — 3. la comparaison de deux calendriers (fonction pure, sur le vrai générateur)', () => {
    const avant = calendrier([]);

    it('sans calendrier d\'avant, rien à comparer', () => {
        const b = banc(depart());
        expect(CC(b).comparer(null, avant, { remises: [{ productionId: 'P1', titre: 'Artefact 1', date: MAR3, groupes: [] }], datesPresences: [MAR1] })).toEqual([]);
        expect(CC(b).comparer({}, avant, { remises: [{ productionId: 'P1', titre: 'Artefact 1', date: MAR3, groupes: [] }] })).toEqual([]);
        b.restaurerHorloge();
    });

    it('congé ajouté : la remise de ce jour, la semaine des remises qui suivent, les présences de ce jour', () => {
        const b = banc(depart());
        // Un congé institutionnel le lundi 31 août : chaque jour qui suit recule d'un rang ; le lundi 7 sept. passe de
        // la semaine 3 à la semaine 2, le vendredi 11 reste en semaine 3.
        const apres = calendrier([CONGE('2026-08-31')]);
        expect(avant['2026-09-07'].numeroSemaine).toBe(3);
        expect(apres['2026-09-07'].numeroSemaine).toBe(2);
        const remises = [
            { productionId: 'P1', titre: 'Artefact 1', date: '2026-08-31', groupes: [] },
            { productionId: 'P2', titre: 'Artefact 2', date: '2026-09-07', groupes: [] },
            { productionId: 'P3', titre: 'Artefact 3', date: '2026-09-11', groupes: [] }];
        const lignes = CC(b).comparer(avant, apres, { remises, datesPresences: [MAR1, '2026-08-31'], aujourdhui: '2026-08-26' });
        expect(lignes.map(CC(b).phrase)).toEqual([
            'Artefact 1, remise du 31 août : ce jour est maintenant un congé.',
            'Artefact 2, remise du 7 septembre : passe de la semaine 3 à la semaine 2.',
            'Présences du 31 août : ce jour est maintenant un congé. Elles sont conservées.']);
        b.restaurerHorloge();
    });

    it('congé retiré : la remise de ce jour n\'est plus signalée, les semaines qui changent le sont', () => {
        const b = banc(depart());
        const avecConge = calendrier([CONGE('2026-08-31')]);
        const remises = [{ productionId: 'P1', titre: 'Artefact 1', date: '2026-08-31', groupes: [] }, { productionId: 'P2', titre: 'Artefact 2', date: '2026-09-07', groupes: [] }];
        const lignes = CC(b).comparer(avecConge, avant, { remises, datesPresences: ['2026-08-31'], aujourdhui: '2026-08-26' });
        expect(lignes.map(CC(b).phrase)).toEqual(['Artefact 2, remise du 7 septembre : passe de la semaine 2 à la semaine 3.']);
        b.restaurerHorloge();
    });

    it('fin des cours reculée : rien ne change pour ce qui était déjà au calendrier', () => {
        const b = banc(depart());
        const apres = calendrier([], { finCours: '2026-09-18', finTrimestre: '2026-09-25' });
        const remises = [{ productionId: 'P1', titre: 'Artefact 1', date: JEU3, groupes: [] }, { productionId: 'P2', titre: 'Artefact 2', date: '2026-09-15', groupes: [] }];
        expect(CC(b).comparer(avant, apres, { remises, datesPresences: [MAR1, JEU2], aujourdhui: AUJOURDHUI })).toEqual([]);
        b.restaurerHorloge();
    });

    it('fin des cours avancée : la remise à venir et les présences de ce jour ne sont plus sur un jour de cours', () => {
        const b = banc(depart());
        const apres = calendrier([], { finCours: '2026-09-02' });
        const lignes = CC(b).comparer(avant, apres, { remises: [{ productionId: 'P1', titre: 'Artefact 1', date: JEU3, groupes: [] }], datesPresences: [MAR2, JEU2], aujourdhui: AUJOURDHUI });
        expect(lignes.map(CC(b).phrase)).toEqual([
            'Artefact 1, remise du 10 septembre : ce jour n\'est plus un jour de cours.',
            'Présences du 3 septembre : ce jour n\'est plus un jour de cours. Elles sont conservées.']);
        b.restaurerHorloge();
    });

    it('reprise un samedi : le samedi devient un jour de cours, rien n\'y est signalé ; le jour repris est un congé', () => {
        const b = banc(depart());
        const apres = calendrier([CONGE(MAR3, { horaireReprise: 'Horaire du mardi', dateReprise: '2026-09-12' })]);
        expect(apres['2026-09-12'].statut).toBe('reprise');
        const remises = [{ productionId: 'P1', titre: 'Artefact 1', date: MAR3, groupes: [] }, { productionId: 'P2', titre: 'Artefact 2', date: '2026-09-12', groupes: [] }];
        const lignes = CC(b).comparer(avant, apres, { remises, datesPresences: [], aujourdhui: AUJOURDHUI });
        expect(lignes.map((l) => l.productionId + ':' + l.nature)).toEqual(['P1:conge']);
        // Et la reprise retirée : la remise posée ce samedi n'est plus sur un jour de cours.
        const retour = CC(b).comparer(apres, avant, { remises, datesPresences: ['2026-09-12'], aujourdhui: AUJOURDHUI });
        expect(retour.map(CC(b).phrase)).toEqual([
            'Artefact 2, remise du 12 septembre : ce jour n\'est plus un jour de cours.',
            'Présences du 12 septembre : ce jour n\'est plus un jour de cours. Elles sont conservées.']);
        b.restaurerHorloge();
    });

    it('SA1 : une remise déjà passée n\'est signalée que si elle tombe sur un congé', () => {
        const b = banc(depart());
        const apres = calendrier([CONGE('2026-08-24'), CONGE(JEU1)]);
        // Mardi 25 août : sa semaine ne change pas ; mardi 1er sept. : de la semaine 2 à la semaine 1 (deux jours perdus).
        expect(avant[MAR2].numeroSemaine).not.toBe(apres[MAR2].numeroSemaine);
        const remises = [{ productionId: 'P1', titre: 'Artefact 1', date: JEU1, groupes: [] }, { productionId: 'P2', titre: 'Artefact 2', date: MAR2, groupes: [] }];
        const passees = CC(b).comparer(avant, apres, { remises, datesPresences: [], aujourdhui: AUJOURDHUI });
        expect(passees.map((l) => l.productionId + ':' + l.nature)).toEqual(['P1:conge']);
        const aVenir = CC(b).comparer(avant, apres, { remises, datesPresences: [], aujourdhui: '2026-08-24' });
        expect(aVenir.map((l) => l.productionId + ':' + l.nature)).toEqual(['P1:conge', 'P2:semaine']);
        b.restaurerHorloge();
    });

    it('deux groupes aux échéances différentes : une ligne par date, le groupe nommé ; une case décochée n\'est pas une remise', () => {
        const b = banc(depart());
        const productions = [
            PROD('P1', 'Artefact 1', { dateEcheance: '2026-01-01', echeancesParGroupe: { GC1: { date: MAR3, assignee: true }, GC2: { date: JEU3, assignee: true } } }),
            PROD('P2', 'Artefact 2', { echeancesParGroupe: { GC1: { date: MAR3, assignee: true }, GC2: { date: MAR3, assignee: true } } }),
            PROD('P3', 'Artefact 3', { echeancesParGroupe: { GC1: { date: MAR3, assignee: false }, GC_DISPARU: { date: MAR3, assignee: true } } }),
            PROD('P4', 'Artefact 4', { dateEcheance: MAR3 }),
            PROD('P5', 'Artefact 5', {})];
        const remises = CC(b).remisesAssignees(productions, [{ id: 'GC1', groupeNum: '01' }, { id: 'GC2', groupeNum: '02' }]);
        expect(remises).toEqual([
            { productionId: 'P1', titre: 'Artefact 1', date: MAR3, groupes: ['01'] },
            { productionId: 'P1', titre: 'Artefact 1', date: JEU3, groupes: ['02'] },
            { productionId: 'P2', titre: 'Artefact 2', date: MAR3, groupes: [] },
            { productionId: 'P4', titre: 'Artefact 4', date: MAR3, groupes: [] }]);
        const lignes = CC(b).comparer(avant, calendrier([CONGE(MAR3)]), { remises, datesPresences: [], aujourdhui: AUJOURDHUI });
        expect(lignes.map(CC(b).phrase)).toEqual([
            'Artefact 1 (gr. 01), remise du 8 septembre : ce jour est maintenant un congé.',
            'Artefact 2, remise du 8 septembre : ce jour est maintenant un congé.',
            'Artefact 4, remise du 8 septembre : ce jour est maintenant un congé.']);
        b.restaurerHorloge();
    });

    it('une présence d\'intervention n\'est pas l\'appel du cours ; le 1er du mois s\'écrit « 1er »', () => {
        const b = banc(depart());
        expect(CC(b).datesAvecPresences([fiche(A, MAR1, 2), Object.assign(fiche(A, JEU1, 1), { facultatif: true }), fiche(B, MAR1, 0)])).toEqual([MAR1]);
        const lignes = CC(b).comparer(avant, calendrier([CONGE(MAR2)]), { remises: [], datesPresences: [MAR2], aujourdhui: AUJOURDHUI });
        expect(lignes.map(CC(b).phrase)).toEqual(['Présences du 1er septembre : ce jour est maintenant un congé. Elles sont conservées.']);
        b.restaurerHorloge();
    });
});

describe('#378 — 4. la liste de Cadre › Trimestre', () => {
    const productions = () => [
        PROD('P1', 'Artefact <1>', { dateEcheance: JEU2 }),
        PROD('P2', 'Artefact 2', { dateEcheance: '2026-09-07' })];
    // Le jeudi 3 sept. devenu congé : chaque jour qui suit recule d'un rang ; le lundi 7 passe de la semaine 3 à la 2.

    it('rien à signaler : rien ne s\'affiche', () => {
        const store = depart({ productions: productions() });
        const b = banc(store);
        b.win.chargerCadreCalendrierV2();
        expect(b.visible()).toBe(false);
        b.ajouterJournee('2026-09-16');   // après la fin des cours : aucune remise, aucune présence, aucune semaine touchée
        expect(b.visible()).toBe(false);
        expect(b.zone.innerHTML).toBe('');
        b.restaurerHorloge();
    });

    it('après le geste : le titre, l\'introduction, une ligne par remise et par date de présences, un lien par production', () => {
        const store = depart({ productions: productions() });
        const b = banc(store);
        b.win.chargerCadreCalendrierV2();
        b.ajouterJournee(JEU2);
        expect(b.visible()).toBe(true);
        expect(b.texte()).toBe('Ce que le nouveau calendrier change '
            + 'Luciole n\'a déplacé aucune remise ni aucune présence. Voici celles que le nouveau calendrier touche. '
            + 'Artefact &lt;1&gt; , remise du 3 septembre : ce jour est maintenant un congé. '
            + 'Artefact 2 , remise du 7 septembre : passe de la semaine 3 à la semaine 2. '
            + 'Présences du 3 septembre : ce jour est maintenant un congé. Elles sont conservées.');
        expect(b.zone.innerHTML).toContain('data-action="ChangementsCalendrier.ouvrirProduction" data-param="P1"');
        expect(b.zone.innerHTML).toContain('data-action="ChangementsCalendrier.ouvrirProduction" data-param="P2"');
        expect(b.zone.innerHTML).not.toContain('<1>');   // un titre est une saisie : échappé
        expect(b.zone.innerHTML).not.toMatch(/onclick=/);
        b.restaurerHorloge();
    });

    it('un jour de présences devenu congé y est dit, et les présences sont conservées', () => {
        const store = depart();
        const b = banc(store);
        b.win.chargerCadreCalendrierV2();
        const presencesAvant = JSON.stringify(store.test_presences);
        b.ajouterJournee(MAR2);
        expect(b.texte()).toContain('Présences du 1er septembre : ce jour est maintenant un congé. Elles sont conservées.');
        expect(JSON.stringify(store.test_presences)).toBe(presencesAvant);
        b.restaurerHorloge();
    });

    it('deux gestes de suite se comparent au même point de départ ; le geste annulé vide la liste', () => {
        const store = depart({ productions: productions() });
        const b = banc(store);
        b.win.chargerCadreCalendrierV2();
        b.ajouterJournee(JEU2);
        b.changerDate('v2-finTrimestre', '2026-09-25');   // un autre geste, qui ne touche rien
        expect(b.texte()).toContain('Artefact 2 , remise du 7 septembre : passe de la semaine 3 à la semaine 2.');
        b.win.supprimerEvenementV2(store.test_journeesSansCours[0].id);
        expect(b.visible()).toBe(false);
        b.restaurerHorloge();
    });

    it('plus tard (la section rechargée) : seules les remises sur un congé restent, sous un autre titre ; déplacée, la remise quitte la liste', () => {
        const store = depart({ productions: productions() });
        let b = banc(store);
        b.win.chargerCadreCalendrierV2();
        b.ajouterJournee(JEU2);
        b.restaurerHorloge();
        b = banc(store);   // rechargement : un window neuf sur le même stockage
        b.win.chargerCadreCalendrierV2();
        expect(b.visible()).toBe(true);
        expect(b.texte()).toBe('Remises qui tombent sur un congé Artefact &lt;1&gt; , remise du 3 septembre : ce jour est un congé.');
        // L'enseignant·e déplace la remise (son geste, ailleurs) : au retour dans la section, la liste est vide.
        store.test_productions[0].dateEcheance = JEU3;
        b.win.chargerCadreCalendrierV2();
        expect(b.visible()).toBe(false);
        b.restaurerHorloge();
    });

    it('la régénération au chargement ne compare jamais : un calendrier refait au démarrage n\'ouvre pas la liste', () => {
        const store = depart({ productions: productions() });
        const b = banc(store);
        // Un calendrier périmé en base (d'avant un congé écrit par une restauration, par exemple) : le chargement le refait.
        store.test_journeesSansCours = [CONGE('2026-08-31')];
        delete store.test_calendrierComplet['2026-08-24'];   // la condition de régénération de chargerCadreCalendrierV2
        b.win.chargerCadreCalendrierV2();
        expect(store.test_calendrierComplet['2026-08-31'].statut).toBe('conge');
        expect(b.visible()).toBe(false);   // la remise du 7 sept. a changé de semaine, et rien n'est dit
        b.restaurerHorloge();
    });

    it('le lien ouvre la fiche de la production, dans la sous-section des productions', async () => {
        const store = depart({ productions: productions() });
        const b = banc(store);
        await CC(b).ouvrirProduction('P2');
        expect(b.navigations).toEqual(['conception-productions']);
        expect(b.ouvertes).toEqual(['P2']);
        await CC(b).ouvrirProduction('P_ABSENTE');
        expect(b.ouvertes).toEqual(['P2']);
        b.restaurerHorloge();
    });
});

describe('#378 — 5. rien n\'est déplacé, rien de neuf n\'est écrit', () => {
    it('les trois gestes n\'écrivent ni les productions ni les présences, et aucune clé nouvelle', () => {
        const store = depart({ productions: [PROD('P1', 'Artefact 1', { dateEcheance: MAR3 })] });
        const b = banc(store);
        b.win.chargerCadreCalendrierV2();
        const clesAvant = Object.keys(store).sort();
        const debut = b.journal.length;
        b.ajouterJournee(MAR3);
        b.changerDate('v2-semaineExamensDebut', '2026-09-14');
        b.changerDate('v2-semaineExamensFin', '2026-09-18');
        b.win.reinitialiserSemainesSpecialesV2();
        const ecrites = [...new Set(b.journal.slice(debut).map((e) => e.k))];
        expect(ecrites).not.toContain('test_productions');
        expect(ecrites).not.toContain('test_presences');
        expect(Object.keys(store).sort()).toEqual(clesAvant);
        expect(store.test_productions).toEqual([PROD('P1', 'Artefact 1', { dateEcheance: MAR3 })]);
        b.restaurerHorloge();
    });
});

/*
 * CONTRE-ÉPREUVE (24 déc. 2026, cinq sabotages, chacun rétabli) :
 *   A. `_apresNouveauCalendrier` sans `genererSeancesCompletes` ni `calculerEtSauvegarderIndicesAssiduite`
 *      → 1 et les trois essais de 2 rouges (c'est l'état d'avant le lot : le taux gardé reste à 6/8) ;
 *   B. `chargerCadreCalendrierV2` qui signale après sa régénération → « ne compare jamais » rouge ;
 *   C. sans la ligne SA1 de `comparer` → « SA1 » rouge ;
 *   D. le titre de la production écrit sans `echapperHtml` → deux essais de 4 rouges ;
 *   E. la référence oubliée à chaque geste → « deux gestes de suite » rouge.
 */
