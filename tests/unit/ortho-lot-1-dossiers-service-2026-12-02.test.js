/**
 * BANC (2 déc. 2026) — ORTHOPÉDAGOGIE, LOT 1 : LE MAGASIN D'UN SERVICE (`js/orthopedagogie/dossiers-service.js`).
 *
 * Rapport : plans de travail/RAPPORT-2026-12-02-ortho-lot-1.md. Schéma : docs/orthopedagogie/SCHEMA-dossiers-service.md.
 *
 * Sur les modules RÉELS (`dossiers-service.js`, `inscriptions-cibles.js`, `ensembles-cibles.js`, `note-cibles.js`,
 * `correction-da.js`, `trimestres.js` lu par son texte), l'ordre des niveaux tiré du code réel (`_helpers/moteur-cibles.js`) :
 *   M0  le magasin en paramètre : SANS magasin, les modules de cibles lisent et écrivent le trimestre, comme avant ;
 *       AVEC le magasin du service, rien ne s'écrit dans le trimestre ;
 *   M1  la clé est globale (inscrite à `CLES_GLOBALES`), et le stock porte son format et sa version ;
 *   M2  un service qui n'a rien écrit est PROPOSÉ : lire n'écrit rien ;
 *   M3  ouvrir un dossier : son identité est la sienne, un épisode s'ouvre d'office à la date du jour ; un second
 *       dossier pour le même DA est refusé ;
 *   M4  la séance : dans l'épisode ouvert, `interventionId` vide ; date invalide ou description vide refusées ;
 *   M5  l'observation : toujours une date ; rattachée à une séance ou non ; elle porte `dossierId`, jamais un DA ;
 *   M6  le DERNIER niveau inscrit, avec une échelle posée en deux champs (un code, un nom) ; une remarque n'y entre
 *       pas ; annuler la dernière fait revenir la précédente ;
 *   M7  la relecture : par séance, et les observations sans séance à leur date ;
 *   M8  l'échelle : le reste rempli d'office, l'ordre lisible ; un code déjà inscrit ne se retire pas ;
 *   M9  corriger un DA : seul l'attribut du dossier suit ; aucune observation n'est réécrite ;
 *   M10 un stock illisible ou d'une version plus récente refuse l'écriture, sans rien écraser ;
 *   M11 en démonstration, tout va à `demo_dossiersService` ;
 *   M12 la vue : elle échappe tout texte de l'intervenant·e, ne dit aucune note, tait les noms en anonymisation,
 *       rapporte sa requête à l'hôte ;
 *   M13 l'hôte : la vue se déduit du contexte, rien ne la mémorise.
 *
 * Données fictives (Zoé Tremblay-Fictif, Yan Inventé ; processus « Réviser son texte », « Planifier son écrit »).
 * BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc, RACINE } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';
import { tranche } from './_helpers/tranche.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const COURS = 'COURS_service_fictif';
const ZOE = { da: '9000001', nom: 'Tremblay-Fictif', prenom: 'Zoé' };
const YAN = { da: '9000002', nom: 'Inventé', prenom: 'Yan' };
const AUJOURDHUI = (() => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();

function monter({ store = {}, demo = false } = {}) {
    const journal = [];
    const db = dbBanc(store, journal);
    db.keysSync = () => Object.keys(store);
    const win = { estEnModeDemo: () => demo, obtenirTrimestreId: () => 'a2026' };
    const globaux = { db, cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), ...fonctionsDeLEchelle() };
    chargerScript('js/pratiques/ensembles-cibles.js', globaux, win);
    chargerScript('js/pratiques/inscriptions-cibles.js', globaux, win);
    chargerScript('js/pratiques/note-cibles.js', globaux, win);
    chargerScript('js/orthopedagogie/dossiers-service.js', globaux, win);
    return { win, DS: win.DossiersService, store, journal, globaux, clesEcrites: () => Array.from(new Set(journal.map(j => j.k))) };
}

/** Un service avec un dossier (Zoé) et deux processus. */
async function serviceAvecDossier(m) {
    const { DS } = m;
    const d = await DS.ouvrirDossier(COURS, ZOE);
    const p1 = await DS.enregistrerProcessus(COURS, { etiquette: 'Réviser son texte', criteres: 'Relit à voix haute\nRepère ses erreurs' });
    const p2 = await DS.enregistrerProcessus(COURS, { etiquette: 'Planifier son écrit', criteres: '' });
    return { dossier: d.dossier, reviser: p1.processus, planifier: p2.processus };
}

/* ================================================================ M0 */
describe('M0 · le magasin en paramètre : sans lui, le trimestre, comme avant', () => {
    it('sans magasin : `inscrire` et `enregistrer` écrivent les clés du trimestre, et `lireToutes` les relit', async () => {
        const m = monter();
        const { InscriptionsCibles: IC, EnsemblesCibles: EC } = m.win;
        expect(await EC.enregistrer({ id: 'ENS1', coursId: null, cibles: [{ id: 'c1', etiquette: 'Analyser', poids: 1 }] })).toBe(true);
        const r = await IC.inscrire([{ da: '2100001', ensembleId: 'ENS1', cibleId: 'c1', niveau: '2', echelleId: 'E', date: '2026-12-01' }]);
        expect(r.ok).toBe(true);
        expect(m.clesEcrites().sort()).toEqual(['a2026_ensemblesCibles', 'a2026_inscriptionsCibles']);
        expect(IC.lireToutes()).toHaveLength(1);
        expect(EC.lireParId('ENS1').cibles[0].etiquette).toBe('Analyser');
        // Un second argument qui n'est pas un magasin (un index de `.map`, un objet quelconque) ne détourne rien.
        expect(IC.lireToutes(0)).toHaveLength(1);
        expect(EC.lireParId('ENS1', 3).id).toBe('ENS1');
        expect(IC.estUnMagasin({ lire() {} })).toBe(false);
    });
    it('avec le magasin du service : RIEN ne s\'écrit dans le trimestre, et le trimestre ne lit rien du service', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        const r = await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2', date: '2026-12-02' });
        expect(r.ok).toBe(true);
        expect(m.clesEcrites()).toEqual(['dossiersService']);
        expect(m.win.InscriptionsCibles.lireToutes()).toEqual([]);
        expect(m.win.EnsemblesCibles.lireTous()).toEqual([]);
        expect(m.win.InscriptionsCibles.lireToutes(m.DS.magasinObservations(COURS))).toHaveLength(1);
    });
    it('`NoteCibles.lireEleve` lit le service quand on lui donne ses magasins, et le trimestre sinon', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '3', date: '2026-12-02' });
        const service = m.DS.lireService(COURS);
        const conf = { type: 'cibles', ensembleCiblesId: service.ensemble.id, echelleId: service.echelleId, niveauRetenu: 'recent' };
        const magasins = { ensembles: m.DS.magasinEnsembles(COURS), inscriptions: m.DS.magasinObservations(COURS), echelle: () => m.DS.echelleDuService(m.DS.lireService(COURS)) };
        const lu = m.win.NoteCibles.lireEleve(conf, s.dossier.id, undefined, magasins);
        expect(lu.retenue.lignes.find(l => l.cible.id === s.reviser.id).retenu.niveau).toBe('3');
        expect(m.win.NoteCibles.lireEleve(conf, s.dossier.id).ensemble).toBe(null);   // le trimestre ne connaît pas cet ensemble
    });
});

/* ================================================================ M1, M2 */
describe('M1 · la clé est globale ; le stock porte son format et sa version', () => {
    it('`dossiersService` est inscrite à CLES_GLOBALES et absente de CLES_NAMESPACEES', () => {
        const source = readFileSync(path.join(RACINE, 'js/trimestres.js'), 'utf8');
        const globales = tranche(source, 'const CLES_GLOBALES = [', '];');
        const namespacees = tranche(source, 'const CLES_NAMESPACEES = [', 'const CLES_GLOBALES = [');
        expect(globales).toMatch(/^\s*'dossiersService'\s*$/m);
        expect(namespacees).not.toMatch(/'dossiersService'/);
    });
    // ↻ 2 déc. 2026 (amendement C) : la version du schéma est 2 (`episodeId` sur une observation sans séance).
    it('le premier geste range { format, version, services: { [coursId]: … } }', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, ZOE);
        const stock = m.store.dossiersService;
        expect(stock.format).toBe('dossiers-service');
        expect(stock.version).toBe(2);
        expect(Object.keys(stock.services)).toEqual([COURS]);
        expect(Object.keys(stock.services[COURS]).sort()).toEqual(['coursId', 'dateCreation', 'dateModification', 'dossiers', 'echelleId', 'echelles', 'ensemble', 'observations']);
    });
});

describe('M2 · un service qui n\'a rien écrit est proposé : lire n\'écrit rien', () => {
    it('`lireService` rend l\'échelle de départ de « Par standards », et aucune clé n\'est écrite', () => {
        const m = monter();
        const service = m.DS.lireService(COURS);
        expect(service.propose).toBe(true);
        expect(m.DS.echelleDuService(service).niveaux.map(n => [n.code, n.nom])).toEqual(
            m.win.EnsemblesCibles.echelleDeDepart('x').niveaux.map(n => [n.code, n.nom]));
        expect(service.dossiers).toEqual([]);
        expect(m.journal).toEqual([]);
        expect(m.DS.lireService('')).toBe(null);
    });
});

/* ================================================================ M3, M4 */
describe('M3 · ouvrir un dossier', () => {
    it('le dossier a son identité ; le DA, le nom et le prénom sont des attributs ; un épisode s\'ouvre d\'office aujourd\'hui', async () => {
        const m = monter();
        const r = await m.DS.ouvrirDossier(COURS, ZOE);
        expect(r.ok).toBe(true);
        expect(r.dossier.id).toMatch(/^DOS_/);
        expect(r.dossier.id).not.toContain(ZOE.da);
        expect(r.dossier).toMatchObject({ da: ZOE.da, nom: ZOE.nom, prenom: ZOE.prenom, dateOuverture: AUJOURDHUI });
        expect(r.dossier.episodes).toHaveLength(1);
        expect(r.dossier.episodes[0]).toMatchObject({ debut: AUJOURDHUI, fin: null, interventions: [], seances: [] });
        expect(r.dossier.episodes[0].id).toMatch(/^EPI_/);
    });
    it('un second dossier pour le même DA est refusé ; un·e élève sans nom ni prénom aussi ; rien n\'est écrit', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, ZOE);
        const avant = clone(m.store.dossiersService);
        expect(await m.DS.ouvrirDossier(COURS, ZOE)).toEqual({ ok: false, motif: m.DS.MOTIFS.DOSSIER_DEJA_OUVERT });
        expect(await m.DS.ouvrirDossier(COURS, { da: '9000009' })).toEqual({ ok: false, motif: m.DS.MOTIFS.SANS_NOM });
        expect(m.store.dossiersService).toEqual(avant);
        expect((await m.DS.ouvrirDossier(COURS, YAN)).ok).toBe(true);
        expect(m.store.dossiersService.services[COURS].dossiers).toHaveLength(2);
    });
});

describe('M4 · la séance', () => {
    it('elle se range dans l\'épisode ouvert, avec sa date, sa description et un champ d\'intervention vide', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        const r = await m.DS.inscrireSeance(COURS, s.dossier.id, { date: '2026-12-02', description: '  Relecture d\'un paragraphe.  ' });
        expect(r.ok).toBe(true);
        const episode = m.store.dossiersService.services[COURS].dossiers[0].episodes[0];
        expect(episode.seances).toHaveLength(1);
        expect(episode.seances[0]).toMatchObject({ date: '2026-12-02', description: 'Relecture d\'un paragraphe.', interventionId: null });
        expect(episode.seances[0].id).toMatch(/^SEA_/);
    });
    it('refus : une date invalide, une description vide, un dossier inconnu', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        expect((await m.DS.inscrireSeance(COURS, s.dossier.id, { date: '2026-02-30', description: 'x' })).motif).toBe(m.DS.MOTIFS.DATE);
        expect((await m.DS.inscrireSeance(COURS, s.dossier.id, { date: '2026-12-02', description: '   ' })).motif).toBe(m.DS.MOTIFS.SEANCE_VIDE);
        expect((await m.DS.inscrireSeance(COURS, 'DOS_inconnu', { date: '2026-12-02', description: 'x' })).motif).toBe(m.DS.MOTIFS.DOSSIER_INTROUVABLE);
        expect(m.store.dossiersService.services[COURS].dossiers[0].episodes[0].seances).toEqual([]);
    });
    it('si tous les épisodes sont fermés, un épisode s\'ouvre d\'office pour la séance', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        m.store.dossiersService.services[COURS].dossiers[0].episodes[0].fin = '2026-11-30';
        await m.DS.inscrireSeance(COURS, s.dossier.id, { date: '2026-12-02', description: 'Reprise.' });
        const episodes = m.store.dossiersService.services[COURS].dossiers[0].episodes;
        expect(episodes).toHaveLength(2);
        expect(episodes[0].seances).toEqual([]);
        expect(episodes[1]).toMatchObject({ debut: AUJOURDHUI, fin: null });
        expect(episodes[1].seances).toHaveLength(1);
    });
});

/* ================================================================ M5, M6, M7 */
describe('M5 · l\'observation', () => {
    it('elle porte sa date et `dossierId`, jamais un DA ; rattachée à une séance, ou non', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        const seance = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: '2026-12-02', description: 'Séance.' })).seance;
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2', date: '2026-12-02', seanceId: seance.id,
            reponses: { [s.reviser.criteres[0].id]: true } });
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.planifier.id, niveau: null, noteBreve: 'A fait un plan seule.', date: '2026-11-28' });
        const obs = m.store.dossiersService.services[COURS].observations;
        expect(obs).toHaveLength(2);
        obs.forEach(o => { expect('da' in o).toBe(false); expect(o.dossierId).toBe(s.dossier.id); expect(o.date).toMatch(/^\d{4}-\d{2}-\d{2}$/); });
        expect(JSON.stringify(obs)).not.toContain(ZOE.da);
        expect(obs[0]).toMatchObject({ seanceId: seance.id, niveau: '2', origine: 'observation', productionId: null });
        expect(obs[0].echelleId).toBe(m.store.dossiersService.services[COURS].echelleId);
        expect(obs[0].criteres.map(k => k.respecte)).toEqual([true, null]);
        expect(obs[1]).toMatchObject({ seanceId: null, niveau: null, echelleId: null, noteBreve: 'A fait un plan seule.', date: '2026-11-28' });
    });
    it('refus : sans date valide, vide, un niveau hors de l\'échelle, un processus inconnu, une séance d\'un autre dossier', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        const yan = (await m.DS.ouvrirDossier(COURS, YAN)).dossier;
        const seanceYan = (await m.DS.inscrireSeance(COURS, yan.id, { date: '2026-12-02', description: 'Séance de Yan.' })).seance;
        const base = { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2', date: '2026-12-02' };
        const IC = m.win.InscriptionsCibles;
        expect((await m.DS.inscrireObservation(COURS, Object.assign({}, base, { date: '' }))).motif).toBe(IC.MOTIFS.DATE);
        expect((await m.DS.inscrireObservation(COURS, Object.assign({}, base, { niveau: null }))).motif).toBe(IC.MOTIFS.VIDE);
        expect((await m.DS.inscrireObservation(COURS, Object.assign({}, base, { niveau: 'Z' }))).motif).toBe(IC.MOTIFS.NIVEAU_HORS_ECHELLE);
        expect((await m.DS.inscrireObservation(COURS, Object.assign({}, base, { cibleId: 'PROC_x' }))).motif).toBe(m.DS.MOTIFS.SANS_PROCESSUS);
        expect((await m.DS.inscrireObservation(COURS, Object.assign({}, base, { seanceId: seanceYan.id }))).motif).toBe(m.DS.MOTIFS.SEANCE_INTROUVABLE);
        expect(m.store.dossiersService.services[COURS].observations).toEqual([]);
    });
});

describe('M6 · le DERNIER niveau inscrit, sur une échelle posée en deux champs', () => {
    it('une échelle neuve (un code et un nom par niveau) : le dernier niveau se lit, même plus bas que le précédent', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        expect((await m.DS.enregistrerEchelle(COURS, [{ code: 'D', nom: 'Débute' }, { code: 'P', nom: 'Progresse' }, { code: 'A', nom: 'Autonome' }])).ok).toBe(true);
        const o = (niveau, date, extra) => m.DS.inscrireObservation(COURS, Object.assign({ dossierId: s.dossier.id, cibleId: s.reviser.id, niveau, date }, extra || {}));
        await o('A', '2026-11-10');
        await o('P', '2026-11-20');
        await o(null, '2026-11-25', { noteBreve: 'Une remarque, sans niveau.' });
        const lu = m.DS.relireDossier(m.DS.lireService(COURS), s.dossier.id);
        const reviser = lu.processus.find(p => p.cible.id === s.reviser.id);
        expect(reviser.motif).toBe(null);
        expect(reviser.niveau.nom).toBe('Progresse');          // le dernier, pas le meilleur ; la remarque n'y entre pas
        expect(reviser.dernier.date).toBe('2026-11-20');
        expect(reviser.traces.map(t => t.inscription.date)).toEqual(['2026-11-25', '2026-11-20', '2026-11-10']);   // toutes les traces, datées
        expect(lu.processus.find(p => p.cible.id === s.planifier.id).niveau).toBe(null);   // rien d'inscrit : aucun niveau
    });
    it('annuler la dernière observation fait revenir la précédente ; la trace annulée reste', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        const o = (niveau, date) => m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau, date });
        await o('3', '2026-11-10');
        const derniere = await o('1', '2026-11-20');
        expect((await m.DS.annulerObservation(COURS, derniere.entrees[0].id)).ok).toBe(true);
        const lu = m.DS.relireDossier(m.DS.lireService(COURS), s.dossier.id).processus.find(p => p.cible.id === s.reviser.id);
        expect(lu.dernier.niveau).toBe('3');
        expect(lu.traces).toHaveLength(2);
        expect(lu.traces[0].annulation).not.toBe(null);
        const obs = m.store.dossiersService.services[COURS].observations;
        expect(obs.map(x => x.type)).toEqual(['inscription', 'inscription', 'annulation']);
        expect('da' in obs[2]).toBe(false);
        expect(obs[2].dossierId).toBe(s.dossier.id);
    });
    it('aucune note : `relireDossier` ne rend ni note, ni valeur, ni pourcentage', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2', date: '2026-12-02' });
        const lu = m.DS.relireDossier(m.DS.lireService(COURS), s.dossier.id);
        expect(Object.keys(lu).sort()).toEqual(['dossier', 'episodes', 'processus', 'seances']);   // ↻ 3 déc. 2026 (lot 2) : `journal` devient `episodes`
        lu.processus.forEach(p => expect(Object.keys(p).sort()).toEqual(['cible', 'dernier', 'echelle', 'motif', 'niveau', 'traces']));
    });
});

// ↻ 3 déc. 2026 (lot 2) : la relecture se fait par ÉPISODE (`episodes`), plus par un journal à plat. Ce que M7 tenait reste tenu,
// lu dans l'unique épisode du dossier ; la relecture par intervention est au banc du lot 2.
describe('M7 · la relecture : par séance, et les observations sans séance à leur date', () => {
    it('les séances vont de la plus récente à la plus ancienne ; chacune porte ses observations ; les autres sont à part, à leur date', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        const s1 = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: '2026-11-18', description: 'Première séance.' })).seance;
        const s2 = (await m.DS.inscrireSeance(COURS, s.dossier.id, { date: '2026-12-02', description: 'Deuxième séance.' })).seance;
        const o = (extra) => m.DS.inscrireObservation(COURS, Object.assign({ dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2' }, extra));
        await o({ date: '2026-11-18', seanceId: s1.id });
        await o({ date: '2026-12-02', seanceId: s2.id, niveau: '3' });
        await o({ date: '2026-11-25', niveau: null, noteBreve: 'Croisée au corridor : elle relit seule.' });
        const lu = m.DS.relireDossier(m.DS.lireService(COURS), s.dossier.id);
        expect(lu.episodes).toHaveLength(1);
        const e = lu.episodes[0];
        expect(e.enCours).toBe(true);
        expect(e.interventions).toEqual([]);
        expect(e.seancesSansIntervention.map(x => x.seance.date)).toEqual(['2026-12-02', '2026-11-18']);
        expect(e.seancesSansIntervention[0].observations.map(x => x.inscription.niveau)).toEqual(['3']);
        expect(e.seancesSansIntervention[1].observations).toHaveLength(1);
        expect(e.observationsSansSeance.map(x => [x.inscription.date, x.inscription.noteBreve])).toEqual([['2026-11-25', 'Croisée au corridor : elle relit seule.']]);
        expect(e.observationsSansSeance[0].cible.etiquette).toBe('Réviser son texte');
        expect(lu.seances).toBe(2);
        expect(lu.processus[0].traces.find(t => t.inscription.date === '2026-12-02').seance.id).toBe(s2.id);
        expect(m.DS.relireDossier(m.DS.lireService(COURS), 'DOS_inconnu')).toBe(null);
    });
    it('les observations d\'un autre dossier n\'y entrent pas', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        const yan = (await m.DS.ouvrirDossier(COURS, YAN)).dossier;
        await m.DS.inscrireObservation(COURS, { dossierId: yan.id, cibleId: s.reviser.id, niveau: '4', date: '2026-12-02' });
        const lu = m.DS.relireDossier(m.DS.lireService(COURS), s.dossier.id);
        expect(lu.episodes.map(e => [e.seancesSansIntervention.length, e.observationsSansSeance.length])).toEqual([[0, 0]]);
        expect(lu.processus.every(p => p.niveau === null && p.traces.length === 0)).toBe(true);
    });
});

/* ================================================================ M8 */
describe('M8 · l\'échelle du service', () => {
    it('le reste est rempli d\'office, et l\'ordre des niveaux se lit (du plus bas au plus haut, dans l\'ordre des lignes)', () => {
        const m = monter();
        const niveaux = m.DS.niveauxDOffice([{ code: 'D', nom: 'Débute' }, { code: 'P', nom: 'Progresse' }, { code: 'A', nom: 'Autonome' }, { code: '', nom: '' }]);
        expect(niveaux).toHaveLength(3);
        niveaux.forEach(n => expect(Object.keys(n).sort()).toEqual(['code', 'couleur', 'description', 'max', 'min', 'nom', 'valeurCalcul']));
        // Les bornes d'office : des parts égales de 0 à 100, qui se suivent sans se chevaucher ; la valeur ponctuelle va de 0 à 100.
        expect(niveaux.map(n => [n.min, n.max, n.valeurCalcul])).toEqual([[0, 33.32, 0], [33.33, 66.66, 50], [66.67, 100, 100]]);
        const ordre = m.win.NoteCibles.ordreDeLEchelle({ niveaux });
        expect(ordre.ok).toBe(true);
        expect(['D', 'P', 'A'].map(c => ordre.parCode.get(c).rang)).toEqual([1, 2, 3]);
        // de 2 à 9 niveaux, l'ordre reste lisible (aucune égalité de plage, aucune borne manquante)
        for (let n = 2; n <= 9; n++) {
            const k = m.DS.niveauxDOffice(Array.from({ length: n }, (_, i) => ({ code: 'N' + i, nom: 'Niveau ' + i })));
            expect(m.win.NoteCibles.ordreDeLEchelle({ niveaux: k }).ok).toBe(true);
            expect(k[n - 1].max).toBe(100);
        }
    });
    it('refus : moins de deux niveaux, un niveau incomplet, deux fois le même code (sans égard à la casse)', () => {
        const { DS } = monter();
        expect(DS.motifsRefusNiveaux([{ code: 'A', nom: 'Seul' }])).toEqual([DS.MOTIFS.ECHELLE_VIDE]);
        expect(DS.motifsRefusNiveaux([{ code: 'A', nom: '' }, { code: 'B', nom: 'Bien' }])).toEqual([DS.MOTIFS.NIVEAU_INCOMPLET]);
        expect(DS.motifsRefusNiveaux([{ code: 'a', nom: 'Un' }, { code: 'A', nom: 'Deux' }])).toEqual([DS.MOTIFS.CODE_DOUBLE('A')]);
        expect(DS.motifsRefusNiveaux([{ code: 'A', nom: 'Un' }, { code: 'B', nom: 'Deux' }])).toEqual([]);
    });
    it('un code déjà inscrit ne se retire pas ; son nom se change, et l\'identité de l\'échelle reste', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2', date: '2026-12-02' });
        const avant = clone(m.store.dossiersService.services[COURS].echelles);
        const r = await m.DS.enregistrerEchelle(COURS, [{ code: '0', nom: 'Zéro' }, { code: '1', nom: 'Un' }]);
        expect(r).toEqual({ ok: false, motif: m.DS.MOTIFS.CODE_INSCRIT('2') });
        expect(m.store.dossiersService.services[COURS].echelles).toEqual(avant);
        expect((await m.DS.enregistrerEchelle(COURS, [{ code: '1', nom: 'Commence' }, { code: '2', nom: 'Y arrive avec aide' }, { code: '3', nom: 'Y arrive seul·e' }])).ok).toBe(true);
        const service = m.DS.lireService(COURS);
        expect(service.echelles).toHaveLength(1);
        expect(service.echelles[0].id).toBe(avant[0].id);
        expect(m.DS.relireDossier(service, s.dossier.id).processus[0].niveau.nom).toBe('Y arrive avec aide');
    });
    it('une échelle par PROCESSUS, plus tard : un processus qui nomme la sienne la lit, sans que rien d\'autre change', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        const service = m.DS.lireService(COURS);
        const autre = { id: 'ECHS_autre', nom: 'Autre', niveaux: m.DS.niveauxDOffice([{ code: 'X', nom: 'Ixe' }, { code: 'Y', nom: 'Igrec' }]) };
        service.echelles.push(autre);
        const cible = Object.assign({}, s.planifier, { echelleId: 'ECHS_autre' });
        expect(m.DS.echelleDuProcessus(service, cible).id).toBe('ECHS_autre');
        expect(m.DS.echelleDuProcessus(service, s.reviser).id).toBe(service.echelleId);
    });
});

/* ================================================================ Les processus */
describe('Les processus : une cible de « Par standards », poids 1 d\'office', () => {
    it('ajouter, puis modifier : l\'identité du processus et celle d\'un critère inchangé restent', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        expect(s.reviser).toMatchObject({ etiquette: 'Réviser son texte', poids: 1, terminale: false });
        expect(s.reviser.id).toMatch(/^PROC_/);
        const r = await m.DS.enregistrerProcessus(COURS, { id: s.reviser.id, etiquette: 'Réviser son texte seul·e', criteres: 'Repère ses erreurs\nCorrige ses erreurs' });
        expect(r.processus.id).toBe(s.reviser.id);
        expect(r.processus.criteres[0].id).toBe(s.reviser.criteres[1].id);
        expect(r.processus.criteres[1].id).not.toBe(s.reviser.criteres[0].id);
        const rangees = m.store.dossiersService.services[COURS].ensemble.cibles;
        expect(rangees.map(c => c.etiquette)).toEqual(['Réviser son texte seul·e', 'Planifier son écrit']);
    });
    it('refus : sans nom, ou un nom déjà pris', async () => {
        const m = monter();
        await serviceAvecDossier(m);
        expect((await m.DS.enregistrerProcessus(COURS, { etiquette: '  ' })).motif).toBe(m.DS.MOTIFS.PROCESSUS_SANS_NOM);
        expect((await m.DS.enregistrerProcessus(COURS, { etiquette: 'planifier son écrit' })).motif).toBe(m.DS.MOTIFS.PROCESSUS_DOUBLE);
        expect(m.store.dossiersService.services[COURS].ensemble.cibles).toHaveLength(2);
    });
});

/* ================================================================ M9 */
describe('M9 · corriger un DA : seul l\'attribut du dossier suit', () => {
    it('`corrigerDA` change `da` du dossier, et rien d\'autre : mêmes identités, mêmes observations', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        await m.DS.ouvrirDossier(COURS, YAN);
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '2', date: '2026-12-02' });
        const stock = clone(m.store.dossiersService);
        const avant = clone(stock);
        expect(m.DS.corrigerDA(stock, ZOE.da, '2612345')).toBe(1);
        expect(stock.services[COURS].dossiers.map(d => d.da)).toEqual(['2612345', YAN.da]);
        stock.services[COURS].dossiers[0].da = ZOE.da;
        expect(stock).toEqual(avant);   // remis, tout le reste est identique à l'octet
        expect(m.DS.corrigerDA(stock, '0000000', '2612345')).toBe(0);
        expect(m.DS.corrigerDA({ format: 'autre' }, ZOE.da, '2612345')).toBe(0);
    });
    it('`CorrectionDA.FAMILLES` nomme la clé, globale, et passe par `DossiersService.corrigerDA`', async () => {
        const m = monter();
        await serviceAvecDossier(m);
        chargerScript('js/correction-da.js', Object.assign({}, m.globaux, { document: { getElementById: () => null, addEventListener() {} } }), m.win);
        const famille = m.win.CorrectionDA.FAMILLES.find(f => f.nom === 'dossiersService');
        expect(famille.globale).toBe(true);
        expect(famille.cleReelle()).toBe('dossiersService');
        const copie = clone(m.store.dossiersService);
        expect(famille.deplacer(copie, ZOE.da, '2612345')).toBe(1);
        expect(copie.services[COURS].dossiers[0].da).toBe('2612345');
    });
});

/* ================================================================ M10, M11 */
describe('M10 · un stock qu\'on ne sait pas lire n\'est jamais écrasé', () => {
    it('illisible : la lecture rend un service proposé, l\'écriture refuse, le stock reste', async () => {
        const abime = { format: 'autre-chose', services: [] };
        const m = monter({ store: { dossiersService: clone(abime) } });
        expect(m.DS.etatDuStock(m.store.dossiersService)).toBe('illisible');
        expect(m.DS.lireService(COURS).propose).toBe(true);
        expect(await m.DS.ouvrirDossier(COURS, ZOE)).toEqual({ ok: false, motif: m.DS.MOTIFS.STOCK_ILLISIBLE });
        expect(m.store.dossiersService).toEqual(abime);
    });
    it('d\'une version plus récente : l\'écriture refuse, le stock reste', async () => {
        const futur = { format: 'dossiers-service', version: 3, services: {} };
        const m = monter({ store: { dossiersService: clone(futur) } });
        expect(m.DS.etatDuStock(futur)).toBe('plus-recent');
        expect((await m.DS.inscrireSeance(COURS, 'DOS_x', { date: '2026-12-02', description: 'x' })).motif).toBe(m.DS.MOTIFS.STOCK_PLUS_RECENT);
        expect(m.store.dossiersService).toEqual(futur);
    });
});

describe('M11 · en démonstration, tout va à `demo_dossiersService`', () => {
    it('la clé réelle n\'est ni lue ni écrite', async () => {
        const m = monter({ demo: true });
        await m.DS.ouvrirDossier(COURS, ZOE);
        expect(m.clesEcrites()).toEqual(['demo_dossiersService']);
        expect('dossiersService' in m.store).toBe(false);
        expect(m.DS.lireService(COURS).dossiers).toHaveLength(1);
    });
});

/* ================================================================ La vue et son hôte */
/** La vue montée dans un faux hôte, sur le magasin du banc ; `requetes` : ce que l'hôte lui répond. */
function monterVue(m, requetes) {
    const hote = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
    m.win.echapperHtml = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    m.win.dateEnLettres = (d) => 'le-' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    m.win.scrollTo = () => {};
    chargerScript('js/orthopedagogie/vue-orthopedagogie.js', m.globaux, m.win);
    m.win.VueOrthopedagogie.afficherDans(hote, requetes);
    return { hote, V: m.win.VueOrthopedagogie };
}

describe('M12 · la vue : elle reçoit son hôte, échappe tout, et ne dit aucune note', () => {
    const PIEGE = '<img src=x onerror="alert(1)">';
    it('tout texte de l\'intervenant·e est échappé : le nom du service, d\'un·e élève, d\'un processus, d\'un niveau, une séance, une remarque, un critère', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, { da: '9000001', nom: PIEGE, prenom: 'Zoé' })).dossier;
        const p = (await m.DS.enregistrerProcessus(COURS, { etiquette: 'Réviser ' + PIEGE, criteres: 'Critère ' + PIEGE })).processus;
        await m.DS.enregistrerEchelle(COURS, [{ code: 'A', nom: 'Bas ' + PIEGE.slice(0, 20) }, { code: 'B', nom: 'Haut' }]);
        const seance = (await m.DS.inscrireSeance(COURS, d.id, { date: '2026-12-02', description: 'Séance ' + PIEGE })).seance;
        await m.DS.inscrireObservation(COURS, { dossierId: d.id, cibleId: p.id, niveau: 'A', noteBreve: 'Remarque ' + PIEGE, date: '2026-12-02', seanceId: seance.id,
            reponses: { [p.criteres[0].id]: true } });
        const service = { coursId: COURS, nom: 'Service ' + PIEGE, eleves: [{ da: '9000002', nom: PIEGE, prenom: 'Yan' }] };
        await m.DS.ajouterIntervention(COURS, d.id, { nom: 'Relecture ' + PIEGE, besoin: 'Besoin ' + PIEGE, debut: '2026-12-02' });
        const { hote, V } = monterVue(m, { service: () => service, anonyme: () => false });
        // Lot 3 (7 déc. 2026) : « Processus et échelle » devient trois écrans ; « Interventions » montre la banque et son formulaire.
        for (const ecran of [() => {}, () => V.relire(d.id), () => V.ouvrirObservation(seance.id), () => V.ouvrirSeance(), () => V.aller('processus'), () => V.ouvrirProcessus(p.id),
            () => V.aller('echelle'), () => V.aller('interventions'), () => V.ouvrirNom('n0')]) {
            ecran();
            expect(hote.innerHTML).toContain('ortho-page');
            // Le HTML rendu, LU COMME UN NAVIGATEUR le lit : aucun élément <img>, aucun attribut de gestionnaire (on…).
            const doc = new JSDOM('<body>' + hote.innerHTML + '</body>').window.document;
            expect(doc.querySelectorAll('img, script, iframe').length).toBe(0);
            const gestionnaires = Array.from(doc.querySelectorAll('*')).flatMap(el => Array.from(el.attributes).filter(x => /^on/i.test(x.name)).map(x => el.tagName + ' ' + x.name));
            expect(gestionnaires).toEqual([]);
        }
        V.relire(d.id);
        expect(hote.innerHTML).toContain('&lt;img src=x onerror=');
    });
    it('aucun gestionnaire en ligne dans le source de la vue ni de l\'hôte ; aucun `console.log`', () => {
        for (const f of ['js/orthopedagogie/vue-orthopedagogie.js', 'js/orthopedagogie/hote-orthopedagogie.js', 'js/orthopedagogie/dossiers-service.js']) {
            const source = readFileSync(path.join(RACINE, f), 'utf8');
            expect(source, f).not.toMatch(/\son(click|change|input|keyup|submit)\s*=/);
            expect(source, f).not.toMatch(/console\.log/);
        }
    });
    it('le dossier relu ne dit aucune note ; en anonymisation, ni nom ni DA', async () => {
        const m = monter();
        const s = await serviceAvecDossier(m);
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.reviser.id, niveau: '3', date: '2026-12-02' });
        let anonyme = false;
        const { hote, V } = monterVue(m, { service: () => ({ coursId: COURS, nom: 'Aide en français (fictif)', eleves: [ZOE, YAN] }), anonyme: () => anonyme });
        V.relire(s.dossier.id);
        const texte = hote.innerHTML.replace(/<[^>]+>/g, ' ');
        expect(texte).toContain('Zoé Tremblay-Fictif');
        expect(texte).toContain('Acquis');
        expect(texte).not.toMatch(/%|\/\s?100|\bnote\b|\b75\b/i);
        anonyme = true;
        V.rendre();
        expect(hote.innerHTML).toContain('Dossier 1');
        expect(hote.innerHTML).not.toContain('Tremblay-Fictif');
        expect(hote.innerHTML).not.toContain(ZOE.da);
        V.aller('dossiers');
        expect(hote.innerHTML).not.toContain('Inventé');
    });
    it('sans service, la vue ne montre rien d\'autre qu\'un mot, et ses deux rangées du bandeau restent vides (lot 3, 7 déc. 2026)', () => {
        const m = monter();
        const haut = { innerHTML: 'x', setAttribute() {} };
        const bas = { innerHTML: 'x', hidden: false, setAttribute() {} };
        let montrer = 0;
        const { hote, V } = monterVue(m, { service: () => null, barres: () => ({ haut, bas }), montrer: () => { montrer++; } });
        expect(hote.innerHTML).toContain(m.win.echapperHtml(V.MOTS.sansService));
        expect(haut.innerHTML).toBe('');
        expect(bas.innerHTML).toBe('');
        expect(bas.hidden).toBe(true);
        V.aller('processus');
        expect(montrer).toBe(1);   // un onglet touché redemande la section de la vue à l'hôte
        expect(m.journal).toEqual([]);   // afficher n'écrit rien
    });
});

describe('M13 · l\'hôte : la vue se déduit du contexte', () => {
    function hote(service) {
        const win = {};
        // Le nom de l'espace se lit au point unique (`nomVue`) ; l'hôte ne le compose pas.
        chargerScript('js/orthopedagogie/hote-orthopedagogie.js', { document: undefined, motNature: () => 'Orthopédagogie', contexteActifEstService: () => !!service, motsNatureContexteActif: () => ({ nature: 'Orthopédagogie', nomVue: 'Espace orthopédagogie' }),
            motsNature: () => ({ objetLong: 'service d’orthopédagogie', nature: 'Orthopédagogie', nomVue: 'Espace services d’aide' }) }, win);
        return win.HoteOrthopedagogie;
    }
    it('`vueDeduite` : sur un service, oui ; sur un cours, non ; vue étendue demandée pour CE service, non ; piloté par un banc, non', () => {
        const H = hote();
        expect(H.vueDeduite({ service: true, contexteId: 'GC1', etendueVoulue: null, pilote: false })).toBe(true);
        expect(H.vueDeduite({ service: false, contexteId: 'GC1', etendueVoulue: null, pilote: false })).toBe(false);
        expect(H.vueDeduite({ service: true, contexteId: 'GC1', etendueVoulue: 'GC1', pilote: false })).toBe(false);
        expect(H.vueDeduite({ service: true, contexteId: 'GC2', etendueVoulue: 'GC1', pilote: false })).toBe(true);   // un autre service : déduite de nouveau
        expect(H.vueDeduite({ service: true, contexteId: 'GC1', etendueVoulue: null, pilote: true })).toBe(false);
        expect(H.vueDeduite()).toBe(false);
    });
    it('rien ne mémorise la vue : le source de l\'hôte et de la vue ne nomme ni `localStorage`, ni une préférence, ni une écriture', () => {
        for (const f of ['js/orthopedagogie/hote-orthopedagogie.js', 'js/orthopedagogie/vue-orthopedagogie.js']) {
            const code = readFileSync(path.join(RACINE, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
            expect(code, f).not.toMatch(/localStorage|sessionStorage|definirPreference|db\.set|setSync|modifierEtAnnoncer/);
        }
    });
    it('les mots de l\'hôte viennent du point unique', () => {
        const m = hote().mots();
        expect(m.nomVue).toBe('Espace services d’aide');
        expect(m.porteBouton).toBe('Ouvrir l’espace services d’aide');
        const actif = hote(true).mots();   // un service actif : son espace, et celui de l'enseignement
        expect([actif.nomVue, actif.espaceEnseignement, actif.porteTitre, actif.porteBouton, actif.retourAide]).toEqual(['Espace orthopédagogie', 'Espace enseignement', 'Tes dossiers sont dans l’espace orthopédagogie.', 'Ouvrir l’espace orthopédagogie', 'Revenir à ton espace orthopédagogie']);
        expect(m.sousNomVueSansService).toBe('Crée ton service d’orthopédagogie');   // ↻ 2 déc. 2026 (amendement) : texte de Grégoire
    });
    // ↻ 2 déc. 2026 (amendement) : la ligne du menu est toujours offerte ; où elle mène dépend des services du trimestre.
    it('`destinationDuMenu` : un service actif, sa vue ; un seul service, on l\'active ; plusieurs, on choisit dans Suivi ; aucun, les trois questions', () => {
        const H = hote();
        expect(H.destinationDuMenu({ service: true, nombre: 1 })).toBe('vue');
        expect(H.destinationDuMenu({ service: true, nombre: 3 })).toBe('vue');
        expect(H.destinationDuMenu({ service: false, nombre: 1 })).toBe('activer');
        expect(H.destinationDuMenu({ service: false, nombre: 2 })).toBe('choisir');
        expect(H.destinationDuMenu({ service: false, nombre: 0 })).toBe('questions');
        expect(H.destinationDuMenu()).toBe('questions');
    });
});

/*
 * BREAK-TEST (2 déc. 2026) — chaque altération a été faite dans le code, le banc lancé, le rouge constaté, puis défaite.
 * Journal : plans de travail/RAPPORT-2026-12-02-ortho-lot-1.md, § « Break-test ».
 */
