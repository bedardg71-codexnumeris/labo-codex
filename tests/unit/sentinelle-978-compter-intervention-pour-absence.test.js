/**
 * #978 (LOT R DE LA 1.279, 17 déc. 2026) — COMPTER UNE INTERVENTION POUR UNE ABSENCE, AU CHOIX DE L'UTILISATEUR
 *
 * Décisions de Grégoire (17 déc., 3 h 45 et 3 h 57) : au passage d'une intervention à « Terminée », pour chaque
 * participant·e qui a manqué une séance saisie du cours, une question offre les séances manquées et « Non ». Une séance
 * choisie : UNE présence facultative écrite À LA DATE DE CETTE SÉANCE. « Non » : rien.
 *
 * Ce que ce banc verrouille, sur les modules RÉELS (`js/indices.js`, `js/saisie-presences.js`, `js/interventions.js`,
 * `js/modes.js`) :
 *   1. la liste offerte : séances saisies, manquées en tout ou en partie, d'avant ou du jour de l'intervention, la plus
 *      récente d'abord ;
 *   2. la compensation fait monter A ; elle ne dépasse jamais les périodes de la séance (plafond à 100 %) ;
 *   3. le passage à « Terminée » pose la question aux seul·es absent·es ; la fiche écrite porte `interventionId` ;
 *      « Non » et « Pas maintenant » n'écrivent rien ; hors du passage, aucune question ;
 *   4. LE PIÈGE : réenregistrer la séance garde la compensation, et la fiche régulière ne devient pas facultative ;
 *   5. date corrigée après « Terminée » : la compensation déjà écrite reste, et n'est pas redemandée ;
 *   6. participant·e ajouté·e après « Terminée » : la question pour lui ou elle seulement ;
 *   7. le stock d'avant le 23 nov. 2026 (facultative SANS `interventionId`) est lu et réécrit comme avant ;
 *   8. pas de doublon ; « Retirer » ne retire que la fiche visée ; sur un service, aucune question ;
 *   9. supprimer l'intervention emporte ses compensations, et elles seules (décision de Grégoire, 17 déc. 2026, 8 h 01) ;
 *  10. le profil : l'absence compensée reste dans la liste et porte « compensée » (Grégoire, 17 déc., 9 h 41).
 *
 * Contre-épreuve : sur `main` (a1e4b9de), `seancesManqueesCompensables`, `ecrireCompensationAbsence` et
 * `proposerCompensations` n'existent pas (1 à 3, 5, 6, 8 rouges) ; le bloc 4 y est rouge par le piège lui-même
 * (la compensation disparaît, la fiche régulière sort `facultatif`). Noms fictifs.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase, elementDom } from './_helpers/bac-suivi.js';
import { chargerScript } from './_helpers/charger-script.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

const S1 = '2026-09-01', S2 = '2026-09-03', S3 = '2026-09-08';
const ALICE = '2000001', BOREAL = '2000002', CHLOE = '2000003';
const NON = '__non__';

const fiche = (da, date, periodes, extra) => Object.assign({ date, da, periodesPresentes: periodes, notes: '', coursId: 'GC1' }, extra);

/** Trois séances de 2 périodes, saisies ; Boréal absent à S1 et à S2 (1 sur 2), Chloé absente à S2. */
function storeCours(extraPresences = []) {
    const store = storeBase();
    const seance = (id, date, jour) => [{ id, date, nombrePeriodes: 2, numeroSemaine: 2, jour }];
    store.test_calendrierComplet = { [S1]: { statut: 'cours', numeroSemaine: 2, jourSemaine: 'Mardi' }, [S2]: { statut: 'cours', numeroSemaine: 2, jourSemaine: 'Jeudi' }, [S3]: { statut: 'cours', numeroSemaine: 3, jourSemaine: 'Mardi' } };
    store.test_seancesCompletes = { [S1]: seance('S1', S1, 'Mardi'), [S2]: seance('S2', S2, 'Jeudi'), [S3]: seance('S3', S3, 'Mardi') };
    store.test_horaire = [{ jour: 'Mardi', nombrePeriodes: 2, heureDebut: '08:00', heureFin: '09:40' }, { jour: 'Jeudi', nombrePeriodes: 2, heureDebut: '08:00', heureFin: '09:40' }];
    store.test_presences = [
        fiche(ALICE, S1, 2), fiche(BOREAL, S1, 0), fiche(CHLOE, S1, 2),
        fiche(ALICE, S2, 2), fiche(BOREAL, S2, 1), fiche(CHLOE, S2, 0),
        ...extraPresences
    ];
    return store;
}

const intervention = (extra) => Object.assign({ id: 'I1', titre: 'Rattrapage', date: '2026-09-04', heure: '', duree: 2, type: 'groupe', niveauRai: 2,
    contexte: 'hors-classe', description: '', etudiants: [ALICE, BOREAL], analyse: null, observations: '', notesIndividuelles: {}, criteresCibles: [],
    objectifVise: '', bilan: null, statut: 'en-cours', groupeCoursId: 'GC1' }, extra);

/**
 * Le banc : la fiche de l'intervention (ses champs, ses cases) et le tableau d'une séance (ses champs de périodes).
 * `reponses` : ce que l'utilisateur répond à chaque question, dans l'ordre (une date, « non », ou null = « Pas maintenant »).
 */
function banc({ store = storeCours(), interventions = [intervention()], statut = 'completee', coches = [ALICE, BOREAL], date = '2026-09-04',
    duree = '2', reponses = [], dateSeance = S1, valeurs = {} } = {}) {
    store.test_interventions = interventions;
    const questions = [];
    const elements = { interventionNiveau: elementDom({ value: '2' }), interventionContexte: elementDom({ value: 'hors-classe' }),
        interventionTitre: elementDom({ value: 'Rattrapage' }), interventionDate: elementDom({ value: date }), interventionHeure: elementDom({ value: '' }),
        interventionDuree: elementDom({ value: duree }), interventionDescription: elementDom({ value: '' }),
        observationsIntervention: elementDom({ value: '' }), objectifVise: elementDom({ value: '' }),
        conteneurPrincipal: elementDom(), conteneurRencontres: elementDom(), listeInterventions: elementDom(), listeRencontres: elementDom(),
        'date-cours': elementDom({ value: dateSeance }), selectGroupePresences: elementDom({ value: '' }), selectTriPresences: elementDom({ value: 'nom' }) };
    const periodes = [], notes = [];
    for (const da of [ALICE, BOREAL, CHLOE]) {
        elements['periodes_' + da] = elementDom({ id: 'periodes_' + da, value: String(da in valeurs ? valeurs[da] : 2), dataset: { da, dateStr: dateSeance, nbPeriodes: '2' } });
        elements['notes_' + da] = elementDom({ id: 'notes_' + da, value: '', dataset: { da, dateStr: dateSeance } });
        periodes.push(elements['periodes_' + da]); notes.push(elements['notes_' + da]);
    }
    const cases = [ALICE, BOREAL, CHLOE].map((da) => elementDom({ value: da, checked: coches.includes(da) }));
    const selecteurs = {
        '#listeEtudiantsIntervention input[type="checkbox"]': cases,
        '#listeEtudiantsIntervention input[type="checkbox"]:checked': cases.filter((c) => c.checked),
        '#listeEtudiantsIntervention textarea': [],
        'input[name="interventionStatut"]:checked': elementDom({ name: 'interventionStatut', value: statut, checked: true }),
        '#criteresCiblesContainer .critere-cible-cb:checked': [],
        '[data-fiche-intervention="I1"]': elementDom(),
        '.input-periodes': periodes, '.input-notes': notes
    };
    const uiDialogues = {
        declarerFicheEnCreation() {}, quitterCreationSiConfirme: async () => true,
        confirmerAction: async (o) => { questions.push(o); return reponses.length ? reponses.shift() : false; },
        demanderChoix: async (o) => { questions.push(o); return reponses.length ? reponses.shift() : null; }
    };
    const b = monter(store, { modules: ['js/note-pourcentage.js', 'js/indices.js', 'js/saisie-presences.js', 'js/interventions.js'], elements, selecteurs,
        globaux: { determinerNiveauRaiPedagogique: () => ({ niveau: 2 }), calculerMoyennesCriteres: () => ({}),
            obtenirGrilleReferenceDepistage: () => null, libelleNiveauSOLO: () => '',
            obtenirInfosJour: (d) => (store.test_calendrierComplet[d] || null), obtenirSeancesJour: (d) => (store.test_seancesCompletes[d] || []),
            obtenirRangSeanceDansSemaine: () => 1, pluriel: (n, s) => s, genererCalendrierComplet() {}, cleSeancesCompletes: () => 'test_seancesCompletes', DUREE_PERIODE_DEFAUT: 50,
            uiDialogues } });
    b.win.uiDialogues = uiDialogues;
    b.win.definirVocabulaireInterventions('interventions');
    b.temoin = { nonEnregistre() {}, enregistre() {} };
    b.win.temoinEnregistrement = b.temoin;
    b.winModes.temoinEnregistrement = b.temoin;
    b.win.raisonPourTemoin = (r) => String(r);
    b.questions = questions;
    b.cocher = (das) => { cases.forEach((c) => { c.checked = das.includes(c.value); }); b.selecteurs['#listeEtudiantsIntervention input[type="checkbox"]:checked'] = cases.filter((c) => c.checked); };
    /** Un changement dans la fiche, puis la fin des questions qu'il a ouvertes. */
    b.changer = async () => {
        const p = b.win.surChangementFicheIntervention('I1'); b.avancer(1);
        const ecrit = await p;
        await b.win.propositionCompensationsEnCours();
        return ecrit;
    };
    /** Un geste sur la ligne d'un·e élève dans la saisie de la séance, puis l'enregistrement automatique (1,5 s). */
    b.reenregistrer = (da, dateStr) => { b.win.notePresenceModifiee({ dataset: { da, dateStr } }); b.avancer(2000); };
    b.compensations = () => store.test_presences.filter((p) => p.interventionId);
    b.A = (da) => b.win.calculerAssiduite(da, '2026-09-30');
    return b;
}

describe('#978 · 1. les séances offertes', () => {
    it('absences totales et partielles des séances saisies, d\'avant ou du jour de l\'intervention, la plus récente d\'abord', () => {
        const b = banc();
        expect(b.win.seancesManqueesCompensables(BOREAL, '2026-09-04')).toEqual([
            { date: S2, periodesSeance: 2, periodesPresentes: 1 },
            { date: S1, periodesSeance: 2, periodesPresentes: 0 }
        ]);
        expect(b.win.seancesManqueesCompensables(ALICE, '2026-09-04'), 'présente partout').toEqual([]);
        expect(b.win.seancesManqueesCompensables(BOREAL, S1), 'le jour même compte ; une séance d\'après, non').toEqual([{ date: S1, periodesSeance: 2, periodesPresentes: 0 }]);
        expect(b.win.seancesManqueesCompensables(BOREAL, '2026-08-31'), 'avant toute séance').toEqual([]);
    });

    it('une séance non saisie n\'est pas offerte ; une séance déjà compensée en entier non plus', () => {
        const b = banc({ store: storeCours([fiche(BOREAL, S1, 2, { facultatif: true, interventionId: 'I0' })]) });
        const offertes = b.win.seancesManqueesCompensables(BOREAL, '2026-09-30').map((m) => m.date);
        expect(offertes, 'S3 n\'est pas saisie ; S1 est compensée').toEqual([S2]);
    });
});

describe('#978 · 2. la compensation fait monter A, jamais au-delà de la séance', () => {
    it('Boréal : 1 période sur 4, puis 3 sur 4 une fois S1 compensée (2 périodes)', () => {
        const b = banc();
        expect(b.A(BOREAL)).toMatchObject({ periodesPresentes: 1, periodesOffertes: 4 });
        expect(b.win.ecrireCompensationAbsence({ da: BOREAL, dateSeance: S1, periodes: 2, interventionId: 'I1' })).toBe(true);
        expect(b.A(BOREAL)).toMatchObject({ periodesPresentes: 3, periodesOffertes: 4, nombreSeances: 2 });
    });

    it('plafond : une intervention de 4 périodes sur une séance de 2, déjà suivie à moitié, ne compte que la séance', () => {
        const b = banc();
        b.win.ecrireCompensationAbsence({ da: BOREAL, dateSeance: S2, periodes: 4, interventionId: 'I1' });
        const a = b.A(BOREAL);
        expect(a).toMatchObject({ periodesPresentes: 2, periodesOffertes: 4 });
        expect(a.indice).toBeLessThanOrEqual(1);
    });
});

describe('#978 · 3. le passage à « Terminée »', () => {
    it('la question va aux seul·es absent·es ; la séance choisie écrit UNE fiche facultative à SA date, marquée de l\'intervention', async () => {
        const b = banc({ reponses: [S1] });
        expect(await b.changer()).toBe(true);
        expect(b.store.test_interventions[0].statut).toBe('completee');
        expect(b.questions, 'Alice n\'a rien manqué : une seule question').toHaveLength(1);
        const q = b.questions[0];
        expect(q.titre).toBe('Compter cette intervention pour une absence ?');
        expect(q.message).toContain('Boréal Absent');
        expect(q.choix.map((c) => c.valeur), 'les séances manquées, puis « Non »').toEqual([S2, S1, NON]);
        expect(q.choix.map((c) => c.libelle)).toEqual(['Absence du ' + S2 + ' (1 période sur 2)', 'Absence du ' + S1 + ' (0 période sur 2)', 'Non']);
        expect(q.texteAnnuler).toBe('Pas maintenant');
        expect(b.compensations()).toEqual([{ date: S1, da: BOREAL, periodesPresentes: 2, facultatif: true, coursId: 'GC1', interventionId: 'I1' }]);
        expect(b.A(BOREAL)).toMatchObject({ periodesPresentes: 3, periodesOffertes: 4 });
    });

    it('« Non » n\'écrit rien', async () => {
        const b = banc({ reponses: [NON] });
        const avant = JSON.stringify(b.store.test_presences);
        await b.changer();
        expect(b.questions).toHaveLength(1);
        expect(JSON.stringify(b.store.test_presences)).toBe(avant);
        expect(b.journal.filter((j) => j.k === 'test_presences')).toHaveLength(0);
    });

    it('« Pas maintenant » (ou Échap) n\'écrit rien', async () => {
        const b = banc({ reponses: [null] });
        const avant = JSON.stringify(b.store.test_presences);
        await b.changer();
        expect(JSON.stringify(b.store.test_presences)).toBe(avant);
    });

    it('sans absence, aucune question ; en préparation, aucune question', async () => {
        const seule = banc({ interventions: [intervention({ etudiants: [ALICE] })], coches: [ALICE] });
        await seule.changer();
        expect(seule.questions).toEqual([]);
        const enPreparation = banc({ statut: 'en-cours' });
        await enPreparation.changer();
        expect(enPreparation.questions).toEqual([]);
    });

    it('une intervention déjà terminée, modifiée sans toucher ni sa date ni ses participant·es : aucune question', async () => {
        const b = banc({ interventions: [intervention({ statut: 'completee' })] });
        b.champ = b.document.getElementById('observationsIntervention');
        b.champ.value = 'Bonne séance';
        await b.changer();
        expect(b.store.test_interventions[0].observations).toBe('Bonne séance');
        expect(b.questions).toEqual([]);
    });

    it('sur un service, aucune question', async () => {
        const store = storeCours();
        store.cours = [{ id: 'GC1', nom: 'Service du banc', nature: 'service' }];
        const b = banc({ store, reponses: [S1] });
        await b.changer();
        expect(b.questions).toEqual([]);
        expect(b.compensations()).toEqual([]);
    });
});

describe('#978 · 4. le piège : réenregistrer la séance', () => {
    it('la compensation reste, la fiche régulière est réécrite SANS devenir facultative', () => {
        const compensation = fiche(BOREAL, S1, 2, { facultatif: true, interventionId: 'I1' });
        delete compensation.notes;
        const b = banc({ store: storeCours([compensation]), valeurs: { [BOREAL]: 0 } });
        b.reenregistrer(BOREAL, S1);
        const duJour = b.store.test_presences.filter((p) => p.date === S1 && p.da === BOREAL);
        expect(duJour, 'deux fiches : la régulière et la compensation').toHaveLength(2);
        expect(duJour.find((p) => p.interventionId)).toEqual(compensation);
        const reguliere = duJour.find((p) => !p.interventionId);
        expect(reguliere.periodesPresentes).toBe(0);
        expect(reguliere.facultatif, 'la fiche de l\'appel n\'est pas une présence facultative').toBeUndefined();
        expect(b.A(BOREAL)).toMatchObject({ periodesPresentes: 3, periodesOffertes: 4 });
    });

    it('la compensation seule (aucune fiche régulière) ne fait pas croire la ligne saisie : l\'enregistrement écrit la fiche régulière à côté', () => {
        const store = storeCours([fiche(BOREAL, S3, 2, { facultatif: true, interventionId: 'I1' })]);
        const b = banc({ store, dateSeance: S3 });
        b.win.confirmerSeancePresences();
        const duJour = store.test_presences.filter((p) => p.date === S3 && p.da === BOREAL);
        expect(duJour.map((p) => !!p.interventionId).sort()).toEqual([false, true]);
    });
});

describe('#978 · 5 et 6. après « Terminée »', () => {
    const terminee = (extra) => [intervention(Object.assign({ statut: 'completee' }, extra))];
    const dejaCompensee = () => storeCours([fiche(BOREAL, S1, 2, { facultatif: true, interventionId: 'I1' })]);

    it('date corrigée : la compensation écrite reste telle quelle, Boréal n\'est pas redemandé', async () => {
        const b = banc({ store: dejaCompensee(), interventions: terminee(), date: '2026-09-05', reponses: [S2] });
        const avant = JSON.stringify(b.compensations());
        await b.changer();
        expect(b.store.test_interventions[0].date).toBe('2026-09-05');
        expect(b.questions).toEqual([]);
        expect(JSON.stringify(b.compensations())).toBe(avant);
    });

    it('date corrigée : qui n\'a pas de compensation reçoit la question, avec les séances d\'avant la NOUVELLE date', async () => {
        const b = banc({ interventions: terminee(), date: '2026-09-02', reponses: [S1] });
        await b.changer();
        expect(b.questions).toHaveLength(1);
        expect(b.questions[0].choix.map((c) => c.valeur), 'S2 (3 sept.) vient après le 2 sept.').toEqual([S1, NON]);
        expect(b.compensations().map((p) => p.date)).toEqual([S1]);
    });

    it('participante ajoutée : la question pour elle seulement', async () => {
        const b = banc({ store: storeCours(), interventions: terminee(), coches: [ALICE, BOREAL, CHLOE], reponses: [S2] });
        await b.changer();
        expect(b.store.test_interventions[0].etudiants).toEqual([ALICE, BOREAL, CHLOE]);
        expect(b.questions, 'Boréal, déjà participant, n\'est pas redemandé').toHaveLength(1);
        expect(b.questions[0].message).toContain('Chloé Silence');
        expect(b.compensations()).toEqual([{ date: S2, da: CHLOE, periodesPresentes: 2, facultatif: true, coursId: 'GC1', interventionId: 'I1' }]);
    });
});

describe('#978 · 7. le stock d\'avant le 23 nov. 2026 (facultative sans `interventionId`)', () => {
    const ancienne = () => ({ date: S3, da: BOREAL, heures: 2, facultatif: true, coursId: 'GC1', notes: 'Intervention RàI : Rattrapage' });

    it('n\'est pas une compensation : ni listée, ni retirable par « Retirer »', () => {
        const b = banc({ store: storeCours([ancienne()]) });
        expect(b.win.estCompensationIntervention(ancienne())).toBe(false);
        expect(b.win.compensationsDeLIntervention('I1')).toEqual([]);
        expect(b.win.retirerCompensationAbsence('I1', BOREAL)).toBe(null);
        expect(b.store.test_presences).toContainEqual(ancienne());
    });

    it('la saisie la lit et la réécrit comme avant : une seule fiche, qui garde sa marque', () => {
        const store = storeCours([ancienne()]);
        const b = banc({ store, dateSeance: S3, valeurs: { [BOREAL]: 0 } });
        b.reenregistrer(BOREAL, S3);
        const duJour = store.test_presences.filter((p) => p.date === S3 && p.da === BOREAL);
        expect(duJour).toHaveLength(1);
        expect(duJour[0]).toMatchObject({ periodesPresentes: 0, facultatif: true });
    });
});

describe('#978 · 8. doublon, retrait', () => {
    it('une intervention ne compense qu\'une séance par élève : la seconde demande n\'écrit rien', () => {
        const b = banc();
        expect(b.win.ecrireCompensationAbsence({ da: BOREAL, dateSeance: S1, periodes: 2, interventionId: 'I1' })).toBe(true);
        expect(b.win.ecrireCompensationAbsence({ da: BOREAL, dateSeance: S2, periodes: 2, interventionId: 'I1' })).toBe(null);
        expect(b.compensations()).toHaveLength(1);
        expect(b.win.ecrireCompensationAbsence({ da: BOREAL, dateSeance: S2, periodes: 2, interventionId: 'I2' }), 'une autre intervention, oui').toBe(true);
    });

    it('des périodes nulles ou une séance absente : rien', () => {
        const b = banc();
        expect(b.win.ecrireCompensationAbsence({ da: BOREAL, dateSeance: S1, periodes: 0, interventionId: 'I1' })).toBe(null);
        expect(b.win.ecrireCompensationAbsence({ da: BOREAL, dateSeance: '', periodes: 2, interventionId: 'I1' })).toBe(null);
        expect(b.compensations()).toEqual([]);
    });

    it('« Retirer » demande, puis ne retire que la fiche visée ; A redescend', async () => {
        const store = storeCours([fiche(BOREAL, S1, 2, { facultatif: true, interventionId: 'I1' }), fiche(CHLOE, S2, 2, { facultatif: true, interventionId: 'I1' })]);
        const refus = banc({ store, interventions: [intervention({ statut: 'completee' })], reponses: [false] });
        expect(await refus.win.retirerCompensationIntervention('I1', BOREAL)).toBe(false);
        expect(refus.compensations()).toHaveLength(2);

        const b = banc({ store, interventions: [intervention({ statut: 'completee' })], reponses: [true] });
        expect(await b.win.retirerCompensationIntervention('I1', BOREAL)).toBe(true);
        expect(b.questions[0].titre).toBe('Retirer cette compensation ?');
        expect(b.compensations().map((p) => p.da)).toEqual([CHLOE]);
        expect(store.test_presences.filter((p) => !p.interventionId), 'les fiches de l\'appel sont intactes').toHaveLength(6);
        expect(b.A(BOREAL)).toMatchObject({ periodesPresentes: 1, periodesOffertes: 4 });
    });

    it('supprimer l\'intervention emporte SES compensations, et elles seules (Grégoire, 17 déc. 2026)', () => {
        const ancienne = { date: S3, da: BOREAL, heures: 2, facultatif: true, coursId: 'GC1', notes: 'Intervention RàI : une ancienne' };
        const store = storeCours([fiche(BOREAL, S1, 2, { facultatif: true, interventionId: 'I1' }), fiche(CHLOE, S2, 2, { facultatif: true, interventionId: 'I1' }),
            fiche(BOREAL, S2, 1, { facultatif: true, interventionId: 'I2' }), ancienne]);
        const b = banc({ store, interventions: [intervention({ statut: 'completee' }), intervention({ id: 'I2', statut: 'completee' })] });
        expect(b.A(BOREAL)).toMatchObject({ periodesPresentes: 4, periodesOffertes: 4 });
        expect(b.win.supprimerIntervention('I1')).toBe(true);
        expect(store.test_interventions.map((i) => i.id)).toEqual(['I2']);
        expect(b.compensations().map((p) => p.interventionId), 'celles d\'une autre intervention restent').toEqual(['I2']);
        expect(store.test_presences, 'le stock d\'avant le 23 nov. reste').toContainEqual(ancienne);
        expect(store.test_presences.filter((p) => !p.facultatif), 'les fiches d\'appel sont intactes').toHaveLength(6);
        expect(b.A(BOREAL)).toMatchObject({ periodesPresentes: 2, periodesOffertes: 4 });
    });

    it('supprimer une intervention sans compensation n\'écrit aucune présence', () => {
        const b = banc({ interventions: [intervention({ statut: 'completee' })] });
        expect(b.win.supprimerIntervention('I1')).toBe(true);
        expect(b.journal.filter((j) => j.k === 'test_presences')).toHaveLength(0);
    });

    it('la fiche d\'une intervention terminée liste ses compensations, chacune avec « Retirer »', () => {
        const store = storeCours([fiche(BOREAL, S1, 2, { facultatif: true, interventionId: 'I1' })]);
        const b = banc({ store, interventions: [intervention({ statut: 'completee' })] });
        b.win.ouvrirIntervention('I1');
        const html = b.document.getElementById('conteneurPrincipal').innerHTML;
        expect(html).toContain('Absences compensées');
        expect(html).toContain('Boréal Absent : absence du ' + S1);
        expect(html).toContain('data-action="retirerCompensationIntervention"');
    });
});

describe('#978 · 10. le profil dit l\'absence « compensée »', () => {
    const win = {};
    chargerScript('js/profil-etudiant-sections-affichage.js', { db: { getSync: () => null }, cle: (k) => k, obtenirDonneesSelonMode: () => [], echapperHtml: (t) => String(t) }, win);

    it('les périodes compensées par date : les seules fiches de compensation de l\'élève', () => {
        const presences = [
            fiche(BOREAL, S1, 0), fiche(BOREAL, S1, 2, { facultatif: true, interventionId: 'I1' }),
            fiche(BOREAL, S2, 1), fiche(BOREAL, S2, 0.5, { facultatif: true, interventionId: 'I1' }), fiche(BOREAL, S2, 0.5, { facultatif: true, interventionId: 'I2' }),
            { date: S3, da: BOREAL, heures: 2, facultatif: true, coursId: 'GC1' },                 // le stock d'avant le 23 nov.
            fiche(CHLOE, S3, 2, { facultatif: true, interventionId: 'I1' })                        // une autre élève
        ];
        expect(win.periodesCompenseesParDate(presences, BOREAL)).toEqual({ [S1]: 2, [S2]: 1 });
        expect(win.periodesCompenseesParDate(null, BOREAL)).toEqual({});
    });

    it('le mot : rien, « compensée », « compensée en partie »', () => {
        expect(win.mentionCompensation({ periodesManquees: 2, periodesCompensees: 0 })).toBe('');
        expect(win.mentionCompensation({ periodesManquees: 2 })).toBe('');
        expect(win.mentionCompensation({ periodesManquees: 2, periodesCompensees: 2 })).toBe('compensée');
        expect(win.mentionCompensation({ periodesManquees: 2, periodesCompensees: 1 })).toBe('compensée en partie');
    });

    it('le lecteur du profil pose `periodesCompensees` sur chaque absence, plafonnées aux périodes manquées, et la carte l\'écrit', () => {
        const src = readFileSync(path.join(RACINE, 'js/profil-etudiant-sections-affichage.js'), 'utf8');
        const debut = src.indexOf('function obtenirDetailsAssiduite(da)');
        const corps = src.slice(debut, src.indexOf('\nfunction ', debut + 10));
        expect(corps.length).toBeGreaterThan(500);
        expect(corps).toContain('abs.periodesCompensees = Math.min(compensees[abs.date] || 0, abs.periodesManquees)');
        expect(src).toContain('<span class="badge-absence-compensee">${echapperHtml(mentionCompensation(abs))}</span>');
        expect(readFileSync(path.join(RACINE, 'styles.css'), 'utf8')).toContain('.badge-absence-compensee,');
    });
});
