/**
 * BANC (3 déc. 2026) — ORTHOPÉDAGOGIE, LOT 2 : L'ÉPISODE DE SERVICE, L'INTERVENTION, LA BANQUE, LES RETOUCHES.
 *
 * Rapport : plans de travail/RAPPORT-2026-12-03-ortho-lot-2.md. Schéma : docs/orthopedagogie/SCHEMA-dossiers-service.md.
 *
 * Sur les modules RÉELS (`dossiers-service.js`, `vue-orthopedagogie.js`, les modules de cibles) :
 *   E0  le schéma est à la version 2 (amendement C) ; un stock de la version 1 se lit tel quel, LIRE n'écrit rien, et le
 *       premier geste ne réécrit aucune observation ancienne ;
 *   E1  fermer un épisode : une date de fin ; refus (date invalide, avant le début, avant une séance, déjà fermé) ;
 *   E2  rouvrir : la fin est retirée, rien d'autre ne change ; refusé quand un autre épisode est en cours ;
 *   E3  ouvrir un nouvel épisode : refusé s'il y en a un en cours ; la séance suivante s'y range ;
 *   E4  une séance inscrite sans épisode en cours en ouvre un d'office, et le DIT (`ouvertDOffice`) ;
 *   E5  l'intervention : un nom, le besoin, un début, une fin facultative ; ses refus ; dans l'épisode en cours ;
 *   E6  terminer une intervention, la reprendre : rien ne s'efface ;
 *   E7  la séance et l'intervention : rattachée à l'inscription, après coup, détachée ; jamais exigée ; une intervention
 *       d'un autre épisode est refusée ; rattacher ne change QUE `interventionId` de cette séance ;
 *   E8  la relecture par épisode et par intervention ; une observation sans séance n'est sous aucune intervention et se
 *       lit dans l'épisode qu'elle nomme ;
 *   E12 (amendement C, trouvé à l'essai de Grégoire le 2 déc.) une observation sans séance appartient à l'épisode en
 *       cours AU MOMENT où on l'inscrit et n'en change plus ; sans épisode en cours, à celui de sa date, fixé aussi ;
 *       une observation de la version 1 se lit par date, la date commune à deux épisodes allant au plus ancien ;
 *   E9  la banque : vide au départ, les noms déjà employés, une fois chacun, jamais un besoin ;
 *   E10 un DA provisoire se reconnaît à sa forme ;
 *   E11 la vue : le triangle de ce qui se replie ; le menu « Niveau » part sans choix et l'inscription en demande un ; le DA
 *       provisoire est dit, pas montré ; l'épisode fermé est replié et sans geste ; l'ouverture d'office est annoncée ;
 *       tout texte est échappé ; aucune note.
 *
 * Données fictives : Zoé Tremblay-Fictif ; interventions « Atelier de relecture guidée (fictif) », « Plan en trois temps
 * (fictif) » ; besoins inventés. BREAK-TEST : journal au rapport, § « Break-test ».
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const COURS = 'COURS_service_fictif';
const ZOE = { da: '9000001', nom: 'Tremblay-Fictif', prenom: 'Zoé' };
const AUJOURDHUI = (() => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();
const RELECTURE = { nom: 'Atelier de relecture guidée (fictif)', besoin: 'Relire son texte sans aide (besoin fictif).', debut: '2026-11-10', fin: '' };
const PLAN = { nom: 'Plan en trois temps (fictif)', besoin: 'Organiser ses idées avant d\'écrire (besoin fictif).', debut: '2026-11-17', fin: '' };

function monter({ store = {} } = {}) {
    const journal = [];
    const db = dbBanc(store, journal);
    const win = { estEnModeDemo: () => false };
    const globaux = { db, cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), ...fonctionsDeLEchelle() };
    for (const f of ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js', 'js/orthopedagogie/dossiers-service.js']) chargerScript(f, globaux, win);
    return { win, DS: win.DossiersService, store, journal, globaux };
}
const dossierRange = (m) => m.store.dossiersService.services[COURS].dossiers[0];

/** Un service avec le dossier de Zoé et un processus. L'épisode d'office commence aujourd'hui. */
async function depart(m) {
    const dossier = (await m.DS.ouvrirDossier(COURS, ZOE)).dossier;
    const reviser = (await m.DS.enregistrerProcessus(COURS, { etiquette: 'Réviser son texte', criteres: 'Relit à voix haute' })).processus;
    return { dossier, reviser, episodeId: dossier.episodes[0].id };
}

/* ================================================================ E0 */
describe('E0 · le schéma, sa version, et la lecture de la version 1', () => {
    it('après tous les gestes du lot 2, `version` vaut 2 ; le dossier, l\'épisode et la séance n\'ont aucun champ neuf', async () => {
        const m = monter();
        const s = await depart(m);
        const i = (await m.DS.ajouterIntervention(COURS, s.dossier.id, RELECTURE)).intervention;
        await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Séance.', interventionId: i.id });
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        const stock = m.store.dossiersService;
        expect(stock.version).toBe(2);   // ↻ 2 déc. 2026 (amendement C) : `episodeId` sur une observation sans séance
        expect(m.DS.VERSION).toBe(2);
        const d = dossierRange(m);
        expect(Object.keys(d).sort()).toEqual(['da', 'dateOuverture', 'episodes', 'id', 'nom', 'prenom']);
        expect(Object.keys(d.episodes[0]).sort()).toEqual(['debut', 'fin', 'id', 'interventions', 'seances']);
        expect(Object.keys(d.episodes[0].seances[0]).sort()).toEqual(['date', 'description', 'horodatage', 'id', 'interventionId']);
        expect(Object.keys(d.episodes[0].interventions[0]).sort()).toEqual(['besoin', 'debut', 'fin', 'horodatage', 'id', 'nom']);
        expect(Object.keys(stock.services[COURS]).sort()).toEqual(['coursId', 'dateCreation', 'dateModification', 'dossiers', 'echelleId', 'echelles', 'ensemble', 'observations']);
    });
    it('un stock tel que le lot 1 l\'écrivait (aucune intervention, `interventionId` vide) se relit par épisode, et rien n\'est écrit', () => {
        const lot1 = { format: 'dossiers-service', version: 1, services: { [COURS]: { coursId: COURS, echelleId: 'ECHS_1',
            echelles: [{ id: 'ECHS_1', nom: 'Échelle du service', niveaux: [{ code: '1', nom: 'Commence', min: 0, max: 49.99, valeurCalcul: 0 }, { code: '2', nom: 'Y arrive', min: 50, max: 100, valeurCalcul: 100 }] }],
            ensemble: { id: 'ENSS_1', coursId: COURS, cibles: [{ id: 'PROC_1', etiquette: 'Réviser son texte', enonce: '', criteres: [], poids: 1, terminale: false }] },
            dossiers: [{ id: 'DOS_1', da: '9000001', nom: 'Tremblay-Fictif', prenom: 'Zoé', dateOuverture: '2026-12-02',
                episodes: [{ id: 'EPI_1', debut: '2026-12-02', fin: null, interventions: [], seances: [{ id: 'SEA_1', date: '2026-12-02', description: 'Relecture.', interventionId: null, horodatage: '2026-12-02T15:00:00.000Z' }] }] }],
            observations: [{ id: 'INSC_1', type: 'inscription', dossierId: 'DOS_1', seanceId: 'SEA_1', ensembleId: 'ENSS_1', cibleId: 'PROC_1', niveau: '2', echelleId: 'ECHS_1',
                date: '2026-12-02', horodatage: '2026-12-02T15:01:00.000Z', productionId: null, origine: 'observation', noteBreve: '', criteres: [], tampons: [] }] } } };
        const m = monter({ store: { dossiersService: clone(lot1) } });
        const lu = m.DS.relireDossier(m.DS.lireService(COURS), 'DOS_1');
        expect(lu.episodes).toHaveLength(1);
        expect(lu.episodes[0].seancesSansIntervention[0].observations[0].inscription.niveau).toBe('2');
        expect(lu.processus[0].niveau.nom).toBe('Y arrive');
        expect(m.DS.banqueInterventions(m.DS.lireService(COURS))).toEqual([]);
        expect(m.journal).toEqual([]);
        expect(m.store.dossiersService).toEqual(lot1);
    });
    it('un stock de la version 1 : le premier geste lui donne le numéro 2, et ne réécrit AUCUNE observation ancienne', async () => {
        const v1 = { format: 'dossiers-service', version: 1, services: { [COURS]: { coursId: COURS, echelleId: 'ECHS_1',
            echelles: [{ id: 'ECHS_1', nom: 'Échelle du service', niveaux: [{ code: '1', nom: 'Commence', min: 0, max: 49.99, valeurCalcul: 0 }, { code: '2', nom: 'Y arrive', min: 50, max: 100, valeurCalcul: 100 }] }],
            ensemble: { id: 'ENSS_1', coursId: COURS, cibles: [{ id: 'PROC_1', etiquette: 'Réviser son texte', enonce: '', criteres: [], poids: 1, terminale: false }] },
            dossiers: [{ id: 'DOS_1', da: '9000001', nom: 'Tremblay-Fictif', prenom: 'Zoé', dateOuverture: '2026-12-02', episodes: [{ id: 'EPI_1', debut: '2026-12-02', fin: null, interventions: [], seances: [] }] }],
            observations: [{ id: 'INSC_1', type: 'inscription', dossierId: 'DOS_1', seanceId: null, ensembleId: 'ENSS_1', cibleId: 'PROC_1', niveau: '2', echelleId: 'ECHS_1',
                date: '2026-12-02', horodatage: '2026-12-02T15:01:00.000Z', productionId: null, origine: 'observation', noteBreve: '', criteres: [], tampons: [] }] } } };
        const m = monter({ store: { dossiersService: clone(v1) } });
        expect(m.DS.etatDuStock(v1)).toBe('lisible');
        await m.DS.inscrireObservation(COURS, { dossierId: 'DOS_1', cibleId: 'PROC_1', niveau: '1', date: '2026-12-02' });
        const apres = m.store.dossiersService;
        expect(apres.version).toBe(2);
        expect(apres.services[COURS].observations[0]).toEqual(v1.services[COURS].observations[0]);   // l'ancienne, à l'identique : sans `episodeId`
        expect(apres.services[COURS].observations[1].episodeId).toBe('EPI_1');
        expect(apres.services[COURS].dossiers).toEqual(v1.services[COURS].dossiers);
    });
});

/* ================================================================ E1, E2, E3, E4 */
describe('E1 · fermer un épisode de service', () => {
    it('pose la date de fin ; rien d\'autre ne change ; l\'épisode n\'est plus « en cours »', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Séance.' });
        const avant = clone(dossierRange(m));
        expect((await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI)).ok).toBe(true);
        avant.episodes[0].fin = AUJOURDHUI;
        expect(dossierRange(m)).toEqual(avant);
        expect(m.DS.episodeOuvert(dossierRange(m))).toBe(null);
        expect(m.DS.relireDossier(m.DS.lireService(COURS), s.dossier.id).episodes[0].enCours).toBe(false);
    });
    it('refus, sans rien écrire : date invalide, fin avant le début, fin avant une séance, déjà fermé, épisode inconnu', async () => {
        const m = monter();
        const s = await depart(m);
        const plusTard = '2099-01-15';
        await m.DS.inscrireSeance(COURS, s.dossier.id, { date: plusTard, description: 'Séance datée plus tard.' });
        const avant = clone(m.store.dossiersService.services[COURS].dossiers);
        const fermer = (fin, id = s.episodeId) => m.DS.fermerEpisode(COURS, s.dossier.id, id, fin, (d) => 'le ' + d);
        expect((await fermer('2026-02-30')).motif).toBe(m.DS.MOTIFS.DATE);
        expect((await fermer('2000-01-01')).motif).toBe(m.DS.MOTIFS.FIN_AVANT_DEBUT);
        expect((await fermer(AUJOURDHUI)).motif).toBe(m.DS.MOTIFS.FIN_AVANT_SEANCE('le ' + plusTard));
        expect((await fermer(AUJOURDHUI, 'EPI_inconnu')).motif).toBe(m.DS.MOTIFS.EPISODE_INTROUVABLE);
        expect(m.store.dossiersService.services[COURS].dossiers).toEqual(avant);
        expect((await fermer(plusTard)).ok).toBe(true);
        expect((await fermer(plusTard)).motif).toBe(m.DS.MOTIFS.EPISODE_DEJA_FERME);
    });
});

describe('E2 · rouvrir un épisode : une fermeture se défait', () => {
    it('la fin est retirée, et le dossier redevient exactement celui d\'avant la fermeture', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.ajouterIntervention(COURS, s.dossier.id, RELECTURE);
        await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Séance.' });
        const avant = clone(dossierRange(m));
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        expect((await m.DS.rouvrirEpisode(COURS, s.dossier.id, s.episodeId)).ok).toBe(true);
        expect(dossierRange(m)).toEqual(avant);
    });
    it('refusé quand l\'épisode n\'est pas fermé, ou quand un autre épisode est en cours', async () => {
        const m = monter();
        const s = await depart(m);
        expect((await m.DS.rouvrirEpisode(COURS, s.dossier.id, s.episodeId)).motif).toBe(m.DS.MOTIFS.EPISODE_PAS_FERME);
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        await m.DS.ouvrirEpisode(COURS, s.dossier.id, AUJOURDHUI);
        expect((await m.DS.rouvrirEpisode(COURS, s.dossier.id, s.episodeId)).motif).toBe(m.DS.MOTIFS.EPISODE_DEJA_EN_COURS);
        expect(dossierRange(m).episodes.map(e => e.fin)).toEqual([AUJOURDHUI, null]);
    });
});

describe('E3 · ouvrir un nouvel épisode', () => {
    it('refusé tant qu\'un épisode est en cours ; après la fermeture, il s\'ajoute, et la séance suivante s\'y range', async () => {
        const m = monter();
        const s = await depart(m);
        expect((await m.DS.ouvrirEpisode(COURS, s.dossier.id, AUJOURDHUI)).motif).toBe(m.DS.MOTIFS.EPISODE_DEJA_EN_COURS);
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        expect((await m.DS.ouvrirEpisode(COURS, s.dossier.id, '2026-13-01')).motif).toBe(m.DS.MOTIFS.DATE);
        const r = await m.DS.ouvrirEpisode(COURS, s.dossier.id, '2099-02-01');
        expect(r.ok).toBe(true);
        expect(r.episode).toMatchObject({ debut: '2099-02-01', fin: null, interventions: [], seances: [] });
        const seance = await m.DS.inscrireSeance(COURS, s.dossier.id, { date: '2099-02-02', description: 'Reprise.' });
        expect(seance.ouvertDOffice).toBe(false);
        const episodes = dossierRange(m).episodes;
        expect(episodes).toHaveLength(2);
        expect(episodes[0].seances).toEqual([]);
        expect(episodes[1].seances).toHaveLength(1);
    });
});

describe('E4 · une séance inscrite sans épisode en cours', () => {
    it('ouvre un épisode d\'office aujourd\'hui, et le dit à l\'appelant', async () => {
        const m = monter();
        const s = await depart(m);
        expect((await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Dans l\'épisode en cours.' })).ouvertDOffice).toBe(false);
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        const r = await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Sans épisode en cours.' });
        expect(r.ok).toBe(true);
        expect(r.ouvertDOffice).toBe(true);
        expect(dossierRange(m).episodes).toHaveLength(2);
        expect(dossierRange(m).episodes[1]).toMatchObject({ debut: AUJOURDHUI, fin: null });
    });
});

/* ================================================================ E5, E6, E7 */
describe('E5 · l\'intervention : la réponse à un besoin pendant un épisode', () => {
    it('quatre champs saisis : un nom, le besoin, un début, une fin facultative ; elle se range dans l\'épisode en cours', async () => {
        const m = monter();
        const s = await depart(m);
        const r = await m.DS.ajouterIntervention(COURS, s.dossier.id, Object.assign({}, RELECTURE, { nom: '  ' + RELECTURE.nom + '  ' }));
        expect(r.ok).toBe(true);
        expect(r.intervention.id).toMatch(/^INT_/);
        expect(r.intervention).toMatchObject({ nom: RELECTURE.nom, besoin: RELECTURE.besoin, debut: '2026-11-10', fin: null });
        const avecFin = await m.DS.ajouterIntervention(COURS, s.dossier.id, Object.assign({}, PLAN, { fin: '2026-11-28' }));
        expect(avecFin.intervention.fin).toBe('2026-11-28');
        expect(dossierRange(m).episodes[0].interventions.map(i => i.nom)).toEqual([RELECTURE.nom, PLAN.nom]);
    });
    it('refus, sans rien écrire : sans nom, sans besoin, début invalide, fin invalide, fin avant le début, aucun épisode en cours', async () => {
        const m = monter();
        const s = await depart(m);
        const ajouter = (extra) => m.DS.ajouterIntervention(COURS, s.dossier.id, Object.assign({}, RELECTURE, extra));
        expect((await ajouter({ nom: '  ' })).motif).toBe(m.DS.MOTIFS.INTERVENTION_SANS_NOM);
        expect((await ajouter({ besoin: '' })).motif).toBe(m.DS.MOTIFS.INTERVENTION_SANS_BESOIN);
        expect((await ajouter({ debut: '' })).motif).toBe(m.DS.MOTIFS.DATE);
        expect((await ajouter({ fin: '2026-02-31' })).motif).toBe(m.DS.MOTIFS.DATE);
        expect((await ajouter({ fin: '2026-11-09' })).motif).toBe(m.DS.MOTIFS.FIN_AVANT_DEBUT);
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        expect((await ajouter({})).motif).toBe(m.DS.MOTIFS.EPISODE_INTROUVABLE);
        expect(dossierRange(m).episodes[0].interventions).toEqual([]);
    });
});

describe('E6 · terminer une intervention, la reprendre', () => {
    it('terminer pose la fin ; reprendre la retire ; l\'intervention et ses séances restent', async () => {
        const m = monter();
        const s = await depart(m);
        const i = (await m.DS.ajouterIntervention(COURS, s.dossier.id, RELECTURE)).intervention;
        await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Séance.', interventionId: i.id });
        const avant = clone(dossierRange(m));
        expect((await m.DS.terminerIntervention(COURS, s.dossier.id, i.id, '2026-11-09')).motif).toBe(m.DS.MOTIFS.FIN_AVANT_DEBUT);
        expect((await m.DS.terminerIntervention(COURS, s.dossier.id, i.id, 'pas-une-date')).motif).toBe(m.DS.MOTIFS.DATE);
        expect((await m.DS.reprendreIntervention(COURS, s.dossier.id, i.id)).motif).toBe(m.DS.MOTIFS.INTERVENTION_PAS_TERMINEE);
        expect((await m.DS.terminerIntervention(COURS, s.dossier.id, i.id, '2026-11-28')).ok).toBe(true);
        expect(dossierRange(m).episodes[0].interventions[0].fin).toBe('2026-11-28');
        expect(dossierRange(m).episodes[0].seances[0].interventionId).toBe(i.id);
        expect((await m.DS.terminerIntervention(COURS, s.dossier.id, i.id, '2026-11-29')).motif).toBe(m.DS.MOTIFS.INTERVENTION_DEJA_TERMINEE);
        expect((await m.DS.reprendreIntervention(COURS, s.dossier.id, i.id)).ok).toBe(true);
        expect(dossierRange(m)).toEqual(avant);
        expect((await m.DS.terminerIntervention(COURS, s.dossier.id, 'INT_inconnue', '2026-11-28')).motif).toBe(m.DS.MOTIFS.INTERVENTION_INTROUVABLE);
    });
});

describe('E7 · la séance et l\'intervention : offert, jamais exigé', () => {
    it('une séance s\'inscrit sans intervention ; ou rattachée à une intervention de son épisode', async () => {
        const m = monter();
        const s = await depart(m);
        const i = (await m.DS.ajouterIntervention(COURS, s.dossier.id, RELECTURE)).intervention;
        const libre = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Sans intervention.', interventionId: '' })).seance;
        const liee = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Rattachée.', interventionId: i.id })).seance;
        expect(libre.interventionId).toBe(null);
        expect(liee.interventionId).toBe(i.id);
        expect((await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'x', interventionId: 'INT_inconnue' })).motif).toBe(m.DS.MOTIFS.INTERVENTION_AUTRE_EPISODE);
        expect(dossierRange(m).episodes[0].seances).toHaveLength(2);
    });
    it('rattacher après coup ne change QUE `interventionId` de cette séance ; détacher le vide', async () => {
        const m = monter();
        const s = await depart(m);
        const i = (await m.DS.ajouterIntervention(COURS, s.dossier.id, RELECTURE)).intervention;
        const a = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Séance A.' })).seance;
        const b = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Séance B.' })).seance;
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2', date: AUJOURDHUI, seanceId: a.id });
        const avant = clone(m.store.dossiersService.services[COURS]);
        expect((await m.DS.rattacherSeance(COURS, s.dossier.id, a.id, i.id)).ok).toBe(true);
        const apres = clone(m.store.dossiersService.services[COURS]);
        expect(apres.dossiers[0].episodes[0].seances.map(x => x.interventionId)).toEqual([i.id, null]);
        apres.dossiers[0].episodes[0].seances[0].interventionId = null;
        apres.dateModification = avant.dateModification;
        expect(apres).toEqual(avant);   // tout le reste, observations comprises, à l'identique
        expect((await m.DS.rattacherSeance(COURS, s.dossier.id, a.id, null)).ok).toBe(true);
        expect(dossierRange(m).episodes[0].seances[0].interventionId).toBe(null);
        expect((await m.DS.rattacherSeance(COURS, s.dossier.id, 'SEA_inconnue', i.id)).motif).toBe(m.DS.MOTIFS.SEANCE_INTROUVABLE);
        expect(b.interventionId).toBe(null);
    });
    it('une intervention d\'un AUTRE épisode est refusée', async () => {
        const m = monter();
        const s = await depart(m);
        const ancienne = (await m.DS.ajouterIntervention(COURS, s.dossier.id, RELECTURE)).intervention;
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        await m.DS.ouvrirEpisode(COURS, s.dossier.id, AUJOURDHUI);
        const seance = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Dans le nouvel épisode.' })).seance;
        expect((await m.DS.rattacherSeance(COURS, s.dossier.id, seance.id, ancienne.id)).motif).toBe(m.DS.MOTIFS.INTERVENTION_AUTRE_EPISODE);
        expect((await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'x', interventionId: ancienne.id })).motif).toBe(m.DS.MOTIFS.INTERVENTION_AUTRE_EPISODE);
        expect(dossierRange(m).episodes[1].seances.map(x => x.interventionId)).toEqual([null]);
    });
});

/* ================================================================ E8 */
describe('E8 · la relecture par épisode et par intervention', () => {
    /** Deux épisodes : le premier (fermé) avec une intervention, une séance rattachée, une séance libre ; le second en cours. */
    async function deuxEpisodes(m) {
        const s = await depart(m);
        m.store.dossiersService.services[COURS].dossiers[0].episodes[0].debut = '2026-09-01';   // un épisode commencé à l'automne (donnée du banc)
        const relecture = (await m.DS.ajouterIntervention(COURS, s.dossier.id, RELECTURE)).intervention;
        const plan = (await m.DS.ajouterIntervention(COURS, s.dossier.id, PLAN)).intervention;
        const liee = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: '2026-11-12', description: 'Relecture d\'un paragraphe.', interventionId: relecture.id })).seance;
        const libre = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: '2026-11-19', description: 'Séance sans intervention.' })).seance;
        const o = (extra) => m.DS.inscrireObservation(COURS, Object.assign({ dossierId: s.dossier.id, cibleId: s.reviser.id }, extra));
        await o({ niveau: '2', date: '2026-11-12', seanceId: liee.id });
        await o({ niveau: '1', date: '2026-11-19', seanceId: libre.id });
        await o({ niveau: null, noteBreve: 'Sans séance, pendant le premier épisode.', date: '2026-11-20' });
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, '2026-11-30');
        const second = (await m.DS.ouvrirEpisode(COURS, s.dossier.id, '2026-12-03')).episode;
        await o({ niveau: '3', date: '2026-12-04' });
        await o({ niveau: null, noteBreve: 'Datée d\'avant tout épisode, inscrite pendant le second.', date: '2026-08-15' });
        return { s, relecture, plan, liee, libre, second };
    }
    it('les épisodes vont du plus récent au plus ancien ; l\'épisode en cours d\'abord', async () => {
        const m = monter();
        const x = await deuxEpisodes(m);
        const lu = m.DS.relireDossier(m.DS.lireService(COURS), x.s.dossier.id);
        expect(lu.episodes.map(e => [e.episode.debut, e.enCours])).toEqual([['2026-12-03', true], ['2026-09-01', false]]);
    });
    it('par intervention : ses séances, et les observations de ces séances ; une intervention sans séance est là, vide', async () => {
        const m = monter();
        const x = await deuxEpisodes(m);
        const ferme = m.DS.relireDossier(m.DS.lireService(COURS), x.s.dossier.id).episodes[1];
        expect(ferme.interventions.map(i => i.intervention.nom)).toEqual([PLAN.nom, RELECTURE.nom]);   // la plus récente d'abord
        const relecture = ferme.interventions.find(i => i.intervention.id === x.relecture.id);
        expect(relecture.seances.map(z => z.seance.id)).toEqual([x.liee.id]);
        expect(relecture.seances[0].observations.map(z => z.inscription.niveau)).toEqual(['2']);
        expect(ferme.interventions.find(i => i.intervention.id === x.plan.id).seances).toEqual([]);
        expect(ferme.seancesSansIntervention.map(z => z.seance.id)).toEqual([x.libre.id]);
        expect(ferme.seancesSansIntervention[0].observations.map(z => z.inscription.niveau)).toEqual(['1']);
    });
    it('une observation SANS séance n\'est sous aucune intervention : elle se lit dans l\'épisode en cours à son inscription', async () => {
        const m = monter();
        const x = await deuxEpisodes(m);
        const lu = m.DS.relireDossier(m.DS.lireService(COURS), x.s.dossier.id);
        const [enCours, ferme] = lu.episodes;
        // ↻ 2 déc. 2026 (amendement C) : l'épisode est celui qui était EN COURS à l'inscription, quelle que soit la date. Celle du
        // 15 août, inscrite pendant le second épisode, lui appartient ; celle du 20 nov., inscrite pendant le premier, y reste.
        expect(enCours.observationsSansSeance.map(z => z.inscription.date)).toEqual(['2026-12-04', '2026-08-15']);
        expect(ferme.observationsSansSeance.map(z => z.inscription.date)).toEqual(['2026-11-20']);
        const sousIntervention = lu.episodes.flatMap(e => e.interventions.flatMap(i => i.seances.flatMap(z => z.observations)));
        expect(sousIntervention.every(z => z.inscription.seanceId)).toBe(true);
        // Chaque observation du dossier se lit une fois, et une seule.
        const toutes = lu.episodes.flatMap(e => e.observationsSansSeance.concat(e.seancesSansIntervention.flatMap(z => z.observations), e.interventions.flatMap(i => i.seances.flatMap(z => z.observations))));
        expect(toutes.map(z => z.inscription.id).sort()).toEqual(m.store.dossiersService.services[COURS].observations.map(z => z.id).sort());
        // Le dernier niveau traverse les épisodes.
        expect(lu.processus[0].dernier.date).toBe('2026-12-04');
    });
    it('`episodeDeLaDate` (une observation qui ne nomme pas son épisode) : celui qui contient la date, le PLUS ANCIEN s\'ils sont deux ; sinon le précédent ; sinon le plus ancien', () => {
        const { DS } = monter();
        const e = [{ id: 'A', debut: '2026-09-01', fin: '2026-12-02' }, { id: 'B', debut: '2026-12-02', fin: null }];
        expect(DS.episodeDeLaDate(e, '2026-12-02').id).toBe('A');   // la date commune aux deux : le plus ancien (décision de Grégoire)
        expect(DS.episodeDeLaDate(e.slice().reverse(), '2026-12-02').id).toBe('A');   // l'ordre du stock n'y fait rien
        expect(DS.episodeDeLaDate(e, '2026-12-03').id).toBe('B');
        expect(DS.episodeDeLaDate(e, '2026-10-15').id).toBe('A');
        expect(DS.episodeDeLaDate(e, '2026-01-01').id).toBe('A');   // avant tout épisode : le plus ancien
        const trou = [{ id: 'A', debut: '2026-09-01', fin: '2026-10-01' }, { id: 'B', debut: '2026-12-02', fin: '2026-12-10' }];
        expect(DS.episodeDeLaDate(trou, '2026-11-01').id).toBe('A');   // entre deux épisodes : le précédent
        expect(DS.episodeDeLaDate(trou, '2027-01-01').id).toBe('B');   // après le dernier : le dernier
        expect(DS.episodeDeLaDate([], '2026-12-03')).toBe(null);
    });
    it('une séance qui nomme une intervention disparue se lit parmi les séances sans intervention, jamais perdue', async () => {
        const m = monter();
        const s = await depart(m);
        const seance = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Séance.' })).seance;
        m.store.dossiersService.services[COURS].dossiers[0].episodes[0].seances[0].interventionId = 'INT_disparue';
        const e = m.DS.relireDossier(m.DS.lireService(COURS), s.dossier.id).episodes[0];
        expect(e.seancesSansIntervention.map(z => z.seance.id)).toEqual([seance.id]);
    });
});

/* ================================================================ E12 — l'amendement C */
describe('E12 · une observation sans séance appartient à l\'épisode en cours à son inscription, et n\'en change plus', () => {
    const sansSeance = (m, dossierId) => m.DS.relireDossier(m.DS.lireService(COURS), dossierId).episodes.map(e => [e.enCours, e.observationsSansSeance.map(z => z.inscription.noteBreve)]);
    it('LE CHEMIN DE GRÉGOIRE : une observation sans séance, fermer l\'épisode le même jour, en ouvrir un le même jour : le nouvel épisode est vide', async () => {
        const m = monter();
        const s = await depart(m);
        const r = await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: null, noteBreve: 'Inscrite dans le premier épisode.', date: AUJOURDHUI });
        expect(r.ok).toBe(true);
        expect(m.store.dossiersService.services[COURS].observations[0].episodeId).toBe(s.episodeId);
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        const second = (await m.DS.ouvrirEpisode(COURS, s.dossier.id, AUJOURDHUI)).episode;
        expect(sansSeance(m, s.dossier.id)).toEqual([[true, []], [false, ['Inscrite dans le premier épisode.']]]);
        // Une observation inscrite ensuite appartient au nouvel épisode ; la première n'a pas bougé.
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: null, noteBreve: 'Inscrite dans le second.', date: AUJOURDHUI });
        expect(m.store.dossiersService.services[COURS].observations.map(o => o.episodeId)).toEqual([s.episodeId, second.id]);
        expect(sansSeance(m, s.dossier.id)).toEqual([[true, ['Inscrite dans le second.']], [false, ['Inscrite dans le premier épisode.']]]);
        // Rouvrir le premier (après avoir fermé le second) ne déplace rien non plus.
        await m.DS.fermerEpisode(COURS, s.dossier.id, second.id, AUJOURDHUI);
        await m.DS.rouvrirEpisode(COURS, s.dossier.id, s.episodeId);
        expect(m.store.dossiersService.services[COURS].observations.map(o => o.episodeId)).toEqual([s.episodeId, second.id]);
    });
    it('la date ne décide plus : une observation datée d\'avant l\'épisode en cours, ou d\'après, lui appartient quand même', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        const second = (await m.DS.ouvrirEpisode(COURS, s.dossier.id, '2099-01-01')).episode;
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2', date: '2001-01-01' });
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '3', date: AUJOURDHUI });
        expect(m.store.dossiersService.services[COURS].observations.map(o => o.episodeId)).toEqual([second.id, second.id]);
    });
    it('AUCUN épisode en cours à l\'inscription : elle va à l\'épisode de sa date, fixé lui aussi ; ouvrir un épisode ensuite ne la déplace pas', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: null, noteBreve: 'Entre deux épisodes.', date: AUJOURDHUI });
        expect(m.store.dossiersService.services[COURS].observations[0].episodeId).toBe(s.episodeId);
        await m.DS.ouvrirEpisode(COURS, s.dossier.id, AUJOURDHUI);
        expect(sansSeance(m, s.dossier.id)).toEqual([[true, []], [false, ['Entre deux épisodes.']]]);
    });
    it('une observation DANS une séance ne porte pas `episodeId` : sa séance dit son épisode, et elle ne paraît pas dans le suivant', async () => {
        const m = monter();
        const s = await depart(m);
        const seance = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Séance du premier épisode.' })).seance;
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2', date: AUJOURDHUI, seanceId: seance.id });
        expect('episodeId' in m.store.dossiersService.services[COURS].observations[0]).toBe(false);
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        await m.DS.ouvrirEpisode(COURS, s.dossier.id, AUJOURDHUI);
        const [enCours, ferme] = m.DS.relireDossier(m.DS.lireService(COURS), s.dossier.id).episodes;
        expect([enCours.seancesSansIntervention.length, enCours.observationsSansSeance.length, enCours.interventions.length]).toEqual([0, 0, 0]);
        expect(ferme.seancesSansIntervention.map(z => z.seance.id)).toEqual([seance.id]);
        expect(ferme.seancesSansIntervention[0].observations).toHaveLength(1);
    });
    it('une observation de la VERSION 1 (sans `episodeId`), datée du jour commun à deux épisodes : elle se lit dans le plus ancien, et rien n\'est écrit', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: null, noteBreve: 'Écrite par la version 1.', date: AUJOURDHUI });
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        await m.DS.ouvrirEpisode(COURS, s.dossier.id, AUJOURDHUI);
        delete m.store.dossiersService.services[COURS].observations[0].episodeId;   // telle que la version 1 l'écrivait
        m.store.dossiersService.version = 1;
        const avant = clone(m.store.dossiersService);
        m.journal.length = 0;
        expect(sansSeance(m, s.dossier.id)).toEqual([[true, []], [false, ['Écrite par la version 1.']]]);
        expect(m.journal).toEqual([]);
        expect(m.store.dossiersService).toEqual(avant);
        // Un épisode nommé mais introuvable se lit de la même façon : jamais perdue.
        m.store.dossiersService.services[COURS].observations[0].episodeId = 'EPI_disparu';
        expect(sansSeance(m, s.dossier.id)).toEqual([[true, []], [false, ['Écrite par la version 1.']]]);
    });
});

/* ================================================================ E9, E10 */
describe('E9 · la banque d\'interventions du service', () => {
    it('part vide ; se remplit des noms employés, une fois chacun sans égard à la casse, tous dossiers confondus ; jamais un besoin', async () => {
        const m = monter();
        const s = await depart(m);
        expect(m.DS.banqueInterventions(m.DS.lireService(COURS))).toEqual([]);
        await m.DS.ajouterIntervention(COURS, s.dossier.id, PLAN);
        await m.DS.ajouterIntervention(COURS, s.dossier.id, RELECTURE);
        const yan = (await m.DS.ouvrirDossier(COURS, { da: '9000002', nom: 'Inventé', prenom: 'Yan' })).dossier;
        await m.DS.ajouterIntervention(COURS, yan.id, Object.assign({}, RELECTURE, { nom: RELECTURE.nom.toUpperCase(), besoin: 'Un autre besoin (fictif).' }));
        const banque = m.DS.banqueInterventions(m.DS.lireService(COURS));
        expect(banque).toEqual([RELECTURE.nom, PLAN.nom]);   // par ordre alphabétique, la première écriture gardée
        expect(JSON.stringify(banque)).not.toContain('besoin');
        expect(Object.keys(m.store.dossiersService.services[COURS])).not.toContain('banque');   // lue, jamais rangée
    });
    it('un service qui n\'a rien écrit a une banque vide', () => {
        const { DS } = monter();
        expect(DS.banqueInterventions(DS.lireService(COURS))).toEqual([]);
        expect(DS.banqueInterventions(null)).toEqual([]);
    });
});

describe('E10 · un DA provisoire se reconnaît à sa forme', () => {
    it('sept chiffres dont le premier est 9 ; rien d\'autre', () => {
        const { DS } = monter();
        for (const da of ['9000001', '9123456', ' 9000001 ', 9000001]) expect(DS.daProvisoire(da)).toBe(true);
        for (const da of ['2612345', '900000', '90000011', '9a00001', '', null, undefined]) expect(DS.daProvisoire(da)).toBe(false);
    });
});

/* ================================================================ E11 — la vue */
function monterVue(m, service) {
    const dom = new JSDOM('<body><div id="hote"></div></body>');
    const hote = dom.window.document.getElementById('hote');
    m.win.echapperHtml = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    m.win.dateEnLettres = (d) => d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
    m.win.scrollTo = () => {};
    chargerScript('js/orthopedagogie/vue-orthopedagogie.js', m.globaux, m.win);
    let anonyme = false;
    m.win.VueOrthopedagogie.afficherDans(hote, { service: () => service || { coursId: COURS, nom: 'Aide en français (fictif)', eleves: [ZOE] }, anonyme: () => anonyme });
    return { hote, V: m.win.VueOrthopedagogie, q: (sel) => hote.querySelector(sel), tous: (sel) => Array.from(hote.querySelectorAll(sel)), anonymiser: (v) => { anonyme = v; } };
}

describe('E11 · la vue du lot 2', () => {
    it('ce qui se replie porte le triangle « ▶ » devant son mot, dans un <summary> ; un repli ouvert le reste après un rendu', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2', date: AUJOURDHUI });
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        const v = monterVue(m);
        v.V.relire(s.dossier.id);
        const replis = v.tous('details.ortho-repli');
        expect(replis.map(r => r.getAttribute('data-repli')).sort()).toEqual(['episode-' + s.episodeId, 'traces-' + s.reviser.id].sort());
        for (const r of replis) {
            expect(r.open).toBe(false);
            const summary = r.querySelector(':scope > summary');
            expect(summary.firstElementChild.className).toBe('ortho-chevron');
            expect(summary.firstElementChild.textContent).toBe('▶');
            expect(summary.firstElementChild.getAttribute('aria-hidden')).toBe('true');
        }
        v.q('details[data-repli="traces-' + s.reviser.id + '"]').open = true;
        v.V.rendre();
        expect(v.q('details[data-repli="traces-' + s.reviser.id + '"]').open).toBe(true);
        expect(v.q('details[data-repli="episode-' + s.episodeId + '"]').open).toBe(false);
    });
    it('le menu « Niveau » part sans choix ; inscrire sans choisir est refusé et n\'écrit rien ; « Aucun niveau, une simple remarque » se choisit exprès', async () => {
        const m = monter();
        const s = await depart(m);
        const v = monterVue(m);
        v.V.relire(s.dossier.id);
        v.V.ouvrirObservation();
        const options = v.tous('#ortho-observation-niveau option').map(o => [o.value, o.textContent, o.selected]);
        expect(options[0]).toEqual(['', v.V.MOTS.choisirNiveau, true]);
        expect(options[options.length - 1]).toEqual([v.V.SANS_NIVEAU, v.V.MOTS.sansNiveau, false]);
        v.q('#ortho-observation-processus').value = s.reviser.id;
        v.q('#ortho-observation-remarque').value = 'Une remarque écrite, mais aucun choix au menu.';
        await v.V.inscrireObservation();
        expect(v.q('.ortho-erreur').textContent).toBe(v.V.MOTS.niveauRequis);
        expect(v.q('#ortho-observation-remarque').value).toBe('Une remarque écrite, mais aucun choix au menu.');   // ce qui est écrit reste
        expect(m.store.dossiersService.services[COURS].observations).toEqual([]);
        v.q('#ortho-observation-niveau').value = v.V.SANS_NIVEAU;
        await v.V.inscrireObservation();
        const obs = m.store.dossiersService.services[COURS].observations;
        expect(obs).toHaveLength(1);
        expect(obs[0].niveau).toBe(null);
        expect(JSON.stringify(obs)).not.toContain(v.V.SANS_NIVEAU);
        v.V.ouvrirObservation();
        v.q('#ortho-observation-processus').value = s.reviser.id;
        v.q('#ortho-observation-niveau').value = '3';
        await v.V.inscrireObservation();
        expect(m.store.dossiersService.services[COURS].observations[1].niveau).toBe('3');
    });
    it('un DA provisoire est DIT (« DA provisoire »), jamais montré comme un vrai ; un vrai DA se montre ; en anonymisation, ni l\'un ni l\'autre', async () => {
        const m = monter();
        const provisoire = (await m.DS.ouvrirDossier(COURS, ZOE)).dossier;
        const vrai = (await m.DS.ouvrirDossier(COURS, { da: '2612345', nom: 'Inventé', prenom: 'Yan' })).dossier;
        const v = monterVue(m);
        v.V.relire(provisoire.id);
        expect(v.q('#ortho-dossier-detail').textContent).toContain('DA provisoire');
        expect(v.hote.innerHTML).not.toContain(ZOE.da);
        v.V.relire(vrai.id);
        expect(v.q('#ortho-dossier-detail').textContent).toContain('DA 2612345');
        expect(v.q('#ortho-dossier-detail').textContent).not.toContain('provisoire');
        v.anonymiser(true);
        v.V.rendre();
        expect(v.q('#ortho-dossier-detail').textContent).not.toMatch(/DA/);
    });
    it('l\'épisode en cours dit sa date de début et offre ses gestes ; fermé, il est replié sous « Épisodes fermés », lisible, sans geste', async () => {
        const m = monter();
        const s = await depart(m);
        const i = (await m.DS.ajouterIntervention(COURS, s.dossier.id, RELECTURE)).intervention;
        const seance = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Relecture d\'un paragraphe.', interventionId: i.id })).seance;
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2', date: AUJOURDHUI, seanceId: seance.id });
        const v = monterVue(m);
        v.V.relire(s.dossier.id);
        expect(v.q('#ortho-t-episode').textContent).toBe(v.V.MOTS.titreEpisodeEnCours);
        expect(v.q('#ortho-episode-depuis').textContent).toMatch(/^Depuis le \d{4}\/\d+\/\d+\.$/);
        expect(v.tous('#ortho-gestes-dossier button').map(b => b.textContent)).toEqual([v.V.MOTS.inscrireSeance, v.V.MOTS.inscrireObservation, v.V.MOTS.releverCopie, v.V.MOTS.ajouterIntervention, v.V.MOTS.fermerEpisode]);   // ↻ 10 déc. 2026, ortho lot 4 : « Relever une copie »
        expect(v.q('#ortho-episode-en-cours .ortho-intervention-nom').textContent).toBe(RELECTURE.nom);
        expect(v.q('#ortho-episode-en-cours .ortho-besoin').textContent).toContain(RELECTURE.besoin);
        expect(v.q('#ortho-episode-en-cours .ortho-intervention .ortho-seance-description').textContent).toBe('Relecture d\'un paragraphe.');
        expect(v.q('#ortho-episode-en-cours .ortho-intervention .ortho-trace .ortho-niveau').textContent).toBe('Ça y est presque');
        expect(v.q('#ortho-episodes-fermes')).toBe(null);

        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        v.V.rendre();
        expect(v.q('#ortho-t-episode').textContent).toBe(v.V.MOTS.titreAucunEpisode);
        expect(v.tous('#ortho-gestes-dossier button').map(b => b.id)).toEqual(['ortho-btn-ouvrir-episode', 'ortho-btn-rouvrir', 'ortho-btn-seance', 'ortho-btn-observation', 'ortho-btn-releve']);   // ↻ 10 déc. 2026, ortho lot 4 : « Relever une copie »
        const ferme = v.q('#ortho-episodes-fermes details.ortho-episode-ferme');
        expect(ferme.open).toBe(false);
        expect(ferme.querySelector('summary').textContent).toContain('Épisode de service du ');
        expect(ferme.querySelector('.ortho-intervention-nom').textContent).toBe(RELECTURE.nom);
        expect(ferme.querySelector('.ortho-seance-description').textContent).toBe('Relecture d\'un paragraphe.');
        expect(ferme.querySelectorAll('button, select').length).toBe(0);
    });
    it('sans épisode en cours, le formulaire de séance annonce qu\'un épisode s\'ouvrira ; le mot de fin le redit', async () => {
        const m = monter();
        const s = await depart(m);
        const v = monterVue(m);
        v.V.relire(s.dossier.id);
        v.V.ouvrirSeance();
        expect(v.q('#ortho-seance-avis')).toBe(null);
        v.V.fermerFormulaire();
        await m.DS.fermerEpisode(COURS, s.dossier.id, s.episodeId, AUJOURDHUI);
        v.V.ouvrirSeance();
        expect(v.q('#ortho-seance-avis').textContent).toBe(v.V.MOTS.seanceOuvrira);
        v.q('#ortho-seance-description').value = 'Séance de reprise.';
        await v.V.inscrireSeance();
        expect(v.q('.ortho-succes').textContent).toBe(v.V.MOTS.faitSeanceEpisode);
        expect(dossierRange(m).episodes).toHaveLength(2);
    });
    it('le menu d\'intervention : « Aucune intervention » d\'office dans une séance neuve ; absent quand l\'épisode n\'a aucune intervention ; rattacher après coup', async () => {
        const m = monter();
        const s = await depart(m);
        const v = monterVue(m);
        v.V.relire(s.dossier.id);
        v.V.ouvrirSeance();
        expect(v.q('#ortho-seance-intervention')).toBe(null);
        v.q('#ortho-seance-description').value = 'Séance libre.';
        await v.V.inscrireSeance();
        const seance = dossierRange(m).episodes[0].seances[0];
        expect(seance.interventionId).toBe(null);
        expect(v.q('#ortho-rattacher-' + seance.id)).toBe(null);
        const i = (await m.DS.ajouterIntervention(COURS, s.dossier.id, RELECTURE)).intervention;
        v.V.ouvrirSeance();
        expect(v.tous('#ortho-seance-intervention option').map(o => [o.value, o.textContent, o.selected])).toEqual([['', v.V.MOTS.aucuneIntervention, true], [i.id, RELECTURE.nom, false]]);
        v.V.fermerFormulaire();
        const menu = v.q('#ortho-rattacher-' + seance.id);
        expect(menu.value).toBe('');
        menu.value = i.id;
        await v.V.rattacherSeance(seance.id, menu);
        expect(dossierRange(m).episodes[0].seances[0].interventionId).toBe(i.id);
        expect(v.q('.ortho-succes').textContent).toBe(v.V.MOTS.faitRattacher(RELECTURE.nom));
        expect(v.q('.ortho-intervention [data-seance="' + seance.id + '"]')).not.toBe(null);
    });
    it('la banque : aucune suggestion au départ ; ensuite, toucher un nom remplit le NOM, pas le besoin, et garde ce qui est écrit', async () => {
        const m = monter();
        const s = await depart(m);
        const v = monterVue(m);
        v.V.relire(s.dossier.id);
        v.V.ouvrirIntervention();
        expect(v.q('#ortho-banque')).toBe(null);
        v.q('#ortho-intervention-nom').value = RELECTURE.nom;
        v.q('#ortho-intervention-besoin').value = RELECTURE.besoin;
        await v.V.ajouterIntervention();
        expect(v.q('.ortho-succes').textContent).toBe(v.V.MOTS.faitIntervention);
        v.V.ouvrirIntervention();
        expect(v.tous('#ortho-banque .ortho-suggestion').map(b => b.textContent)).toEqual([RELECTURE.nom]);
        v.q('#ortho-intervention-besoin').value = 'Un besoin écrit avant de toucher la suggestion (fictif).';
        v.V.choisirSuggestion('b0');
        expect(v.q('#ortho-intervention-nom').value).toBe(RELECTURE.nom);
        expect(v.q('#ortho-intervention-besoin').value).toBe('Un besoin écrit avant de toucher la suggestion (fictif).');
    });
    it('tout texte du lot 2 est échappé (nom d\'intervention, besoin), et la vue ne dit aucune note', async () => {
        const PIEGE = '<img src=x onerror="alert(1)">';
        const m = monter();
        const s = await depart(m);
        const i = (await m.DS.ajouterIntervention(COURS, s.dossier.id, { nom: 'Nom ' + PIEGE, besoin: 'Besoin ' + PIEGE, debut: AUJOURDHUI, fin: '' })).intervention;
        const seance = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: AUJOURDHUI, description: 'Séance.', interventionId: i.id })).seance;
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '3', date: AUJOURDHUI, seanceId: seance.id });
        const v = monterVue(m);
        const ecrans = [() => v.V.relire(s.dossier.id), () => v.V.ouvrirSeance(), () => v.V.ouvrirIntervention(), () => v.V.ouvrirTerminer(i.id), () => v.V.ouvrirFermer(), () => v.V.fermerFormulaire()];
        for (const ecran of ecrans) {
            ecran();
            expect(v.tous('img, script, iframe')).toEqual([]);
            expect(v.tous('*').flatMap(el => Array.from(el.attributes).filter(a => /^on/i.test(a.name)))).toEqual([]);
        }
        expect(v.q('.ortho-intervention-nom').textContent).toBe('Nom ' + PIEGE);
        expect(v.hote.textContent).not.toMatch(/%|\/\s?100|\bnote\b|\b75\b/i);
    });
});
