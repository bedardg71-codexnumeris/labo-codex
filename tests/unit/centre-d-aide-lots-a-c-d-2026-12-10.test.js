/**
 * BANC (10 déc. 2026) — LE CENTRE D'AIDE, LOTS A, C ET D.
 *
 * Plan : plans de travail/PLAN-2026-12-10-centre-d-aide.md. Rapport : plans de travail/RAPPORT-2026-12-10-centre-d-aide.md.
 *
 * Sur les modules RÉELS (`modes.js` par tranche, `mots-nature.js`, `cours-entite.js`, `dossiers-service.js`,
 * `vue-orthopedagogie.js`) :
 *   A1  le type d'un service : absent = services adaptés ; seul 'centre-aide' s'écrit ; un cours n'a pas de type ;
 *   A2  l'entité cours ne pose `typeService` que sur un service de centre d'aide, et le retire quand on en sort ;
 *   A3  les mots suivent le type : accompagnateur·rice au centre d'aide, rien ne change pour l'orthopédagogie ;
 *   C1  sans calage (services adaptés), aucun champ neuf n'est écrit : le stock reste celui du lot 2 ;
 *   C2  avec un calage, le premier épisode porte le trimestre ; au plus un épisode par trimestre et par dossier ;
 *   C3  changer de trimestre : l'épisode quitté se ferme (fin du trimestre si connue et passée, jamais avant sa
 *       dernière séance), un neuf s'ouvre ; revenir à un trimestre visité rouvre SON épisode ;
 *   C4  un épisode ouvert sans trimestre (service devenu centre d'aide) prend le trimestre de la première écriture ;
 *   C5  un refus n'écrit rien, même quand l'écriture aurait calé le dossier ;
 *   C6  la liste des cours des élèves : ajouter, renommer, refus (sans nom, doublon, introuvable) ;
 *   C7  le cours de l'élève se pose sur l'épisode du trimestre, se change, se retire ; demande un calage ;
 *   C8  la relecture avec un trimestre : `enCours` suit le trimestre, pas la date de fin ;
 *   D1  une intervention se rattache à un ou plusieurs processus du service ; le texte devient facultatif ; ni l'un
 *       ni l'autre : refus ; un processus d'ailleurs : refus ; vaut SANS calage aussi (les deux types) ;
 *   V1  la vue au centre d'aide : ses mots, l'écran « Cours », pas de geste d'épisode, le menu du cours de l'élève,
 *       les cases des besoins, tout texte échappé ; la vue des services adaptés n'a ni menu de cours ni écran « Cours ».
 *
 * Données fictives : Zoé Tremblay-Fictif ; cours « Écriture et littérature (fictif) ». BREAK-TEST : au rapport.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const COURS = 'COURS_centre_fictif';
const ZOE = { da: '9000001', nom: 'Tremblay-Fictif', prenom: 'Zoé' };
const AUJOURDHUI = (() => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();
const A26 = { trimestreId: 'a2026', finDe: () => '' };
const H27 = { trimestreId: 'h2027', finDe: () => '' };

function monter({ store = {} } = {}) {
    const journal = [];
    const db = dbBanc(store, journal);
    const win = { estEnModeDemo: () => false };
    const globaux = { db, cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), ...fonctionsDeLEchelle() };
    for (const f of ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js', 'js/orthopedagogie/dossiers-service.js']) chargerScript(f, globaux, win);
    return { win, DS: win.DossiersService, store, journal, globaux };
}
const service = (m) => m.store.dossiersService.services[COURS];
const dossierRange = (m) => service(m).dossiers[0];
const figer = (m) => JSON.stringify(m.store.dossiersService);

/* ================================================================ A */
describe('A1 · le type d\'un service (modes.js)', () => {
    const src = lire('js/modes.js');
    const debut = src.indexOf('function typeServiceDe(cours) {');
    const typeServiceDe = new Function('estCoursService', src.slice(debut, src.indexOf('\n}', debut) + 2) + '\nreturn typeServiceDe;')((c) => !!c && c.nature === 'service');
    it('absent = services adaptés ; \'centre-aide\' ; toute autre valeur = services adaptés ; un cours ou rien : null', () => {
        expect(typeServiceDe({ nature: 'service' })).toBe('services-adaptes');
        expect(typeServiceDe({ nature: 'service', typeService: 'centre-aide' })).toBe('centre-aide');
        expect(typeServiceDe({ nature: 'service', typeService: 'autre' })).toBe('services-adaptes');
        expect(typeServiceDe({ nature: 'cours', typeService: 'centre-aide' })).toBe(null);
        expect(typeServiceDe(null)).toBe(null);
    });
    it('les deux lecteurs sont exportés', () => {
        expect(src).toMatch(/window\.typeServiceDe = typeServiceDe;/);
        expect(src).toMatch(/window\.typeServiceContexteActif = typeServiceContexteActif;/);
    });
});

describe('A2 · l\'entité cours', () => {
    function monterEntite() {
        let cours = [];
        let n = 0;
        const w = chargerScript('js/entites/cours-entite.js', { db: { get: async () => JSON.parse(JSON.stringify(cours)), set: async (k, v) => { cours = JSON.parse(JSON.stringify(v)); } },
            genererIdUnique: () => 'COURS_' + (++n), trouverDoublonNaturel: () => null, cleNaturelleCours: () => '' });
        return { E: w.CoursEntite, lu: () => cours };
    }
    it('`typeService` n\'est posé à la création que sur un service de centre d\'aide', async () => {
        const { E } = monterEntite();
        const centre = await E.creer({ codeCours: 'SRV-1', nomCours: 'Centre fictif', nature: 'service', typeService: 'centre-aide' }, { doublonAssume: true });
        const ortho = await E.creer({ codeCours: 'SRV-2', nomCours: 'Ortho fictive', nature: 'service', typeService: 'services-adaptes' }, { doublonAssume: true });
        const cours = await E.creer({ codeCours: '601-101-MQ', nomCours: 'Cours fictif', typeService: 'centre-aide' }, { doublonAssume: true });
        expect(centre.typeService).toBe('centre-aide');
        expect(ortho).not.toHaveProperty('typeService');
        expect(cours).not.toHaveProperty('typeService');
    });
    it('à la mise à jour : il se pose, se retire, et tombe quand le service redevient un cours', async () => {
        const { E, lu } = monterEntite();
        const s = await E.creer({ codeCours: 'SRV-1', nomCours: 'Service fictif', nature: 'service' }, { doublonAssume: true });
        await E.mettreAJour(s.id, { typeService: 'centre-aide' });
        expect(lu()[0].typeService).toBe('centre-aide');
        await E.mettreAJour(s.id, { nomCours: 'Renommé (fictif)' });
        expect(lu()[0].typeService).toBe('centre-aide');   // une modification qui ne le nomme pas ne le touche pas
        await E.mettreAJour(s.id, { typeService: '' });
        expect(lu()[0]).not.toHaveProperty('typeService');
        await E.mettreAJour(s.id, { typeService: 'centre-aide' });
        await E.mettreAJour(s.id, { nature: 'cours' });
        expect(lu()[0]).not.toHaveProperty('typeService');
    });
});

describe('A3 · les mots suivent le type (mots-nature.js)', () => {
    const monterMots = (type) => chargerScript('js/mots-nature.js', type === undefined ? {} : { typeServiceContexteActif: () => type, contexteActifEstService: () => type !== null }, { addEventListener() {} });
    it('un objet service de centre d\'aide : « Centre d’aide », accompagnateur·rice ; l\'orthopédagogie ne change pas', () => {
        const w = monterMots();
        const centre = { nature: 'service', typeService: 'centre-aide' };
        expect(w.motNature(centre)).toBe('Centre d’aide');
        expect(w.motsNature(centre).personne).toBe('accompagnateur·rice');
        expect(w.motsNature(centre).nomVue).toBe('Espace centre d’aide');
        expect(w.motNature({ nature: 'service' })).toBe('Orthopédagogie');
        expect(w.motsNature({ nature: 'service' }).Personne).toBe('Orthopédagogue');
        expect(w.motsNature('service').nomVue).toBe('Espace orthopédagogie');
        expect(w.motsNature({ nature: 'cours', typeService: 'centre-aide' }).Personne).toBe('Enseignant·e');
    });
    it('les deux groupes de mots d\'un service ont les mêmes clés', () => {
        const w = monterMots();
        expect(Object.keys(w.motsNature({ nature: 'service', typeService: 'centre-aide' })).sort()).toEqual(Object.keys(w.motsNature('service')).sort());
    });
    it('le contexte actif : un centre d\'aide donne ses mots', () => {
        expect(monterMots('centre-aide').motsNatureContexteActif().personne).toBe('accompagnateur·rice');
        expect(monterMots('services-adaptes').motsNatureContexteActif().personne).toBe('orthopédagogue');
    });
});

/* ================================================================ C */
describe('C1 · sans calage, rien de neuf dans le stock', () => {
    it('un service adapté n\'écrit ni `trimestreId`, ni `coursEleves`, ni `besoinsIds`', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE)).dossier;
        await m.DS.ajouterIntervention(COURS, d.id, { nom: 'Atelier (fictif)', besoin: 'Besoin fictif.', debut: AUJOURDHUI, fin: '' });
        await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Séance.' });
        const brut = figer(m);
        expect(brut).not.toMatch(/trimestreId|coursEleves|coursEleveId|besoinsIds/);
        expect(m.store.dossiersService.version).toBe(2);
        expect(Object.keys(dossierRange(m).episodes[0]).sort()).toEqual(['debut', 'fin', 'id', 'interventions', 'seances']);
    });
    it('un calage sans trimestre ne vaut pas un calage', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, ZOE, { trimestreId: '', finDe: () => '' });
        expect(figer(m)).not.toMatch(/trimestreId/);
    });
});

describe('C2 · un épisode par trimestre', () => {
    it('le premier épisode porte le trimestre ; les écritures du même trimestre s\'y rangent sans en ouvrir d\'autre', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        expect(d.episodes).toHaveLength(1);
        expect(d.episodes[0].trimestreId).toBe('a2026');
        await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Première rencontre.' }, A26);
        await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Deuxième rencontre.' }, A26);
        expect(dossierRange(m).episodes).toHaveLength(1);
        expect(dossierRange(m).episodes[0].seances).toHaveLength(2);
        expect(dossierRange(m).episodes[0].fin).toBe(null);
    });
});

describe('C3 · changer de trimestre', () => {
    it('l\'épisode quitté se ferme aujourd\'hui (fin du trimestre inconnue), un épisode neuf s\'ouvre pour le trimestre', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Automne.' }, A26);
        await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Hiver.' }, H27);
        const e = dossierRange(m).episodes;
        expect(e.map(x => x.trimestreId)).toEqual(['a2026', 'h2027']);
        expect(e[0].fin).toBe(AUJOURDHUI);
        expect(e[1].fin).toBe(null);
        expect(e[0].seances.map(s => s.description)).toEqual(['Automne.']);
        expect(e[1].seances.map(s => s.description)).toEqual(['Hiver.']);
    });
    it('`finCalee` : la fin du trimestre si elle est connue et passée ; pas une fin à venir ; jamais avant la dernière séance', () => {
        const { DS } = monter();
        const ep = (seances) => ({ debut: '2026-08-24', fin: null, trimestreId: 'a2026', interventions: [], seances: seances.map((date, i) => ({ id: 'S' + i, date })) });
        expect(DS.finCalee(ep(['2026-09-10']), () => '2026-12-22', '2027-01-25')).toBe('2026-12-22');
        expect(DS.finCalee(ep(['2026-09-10']), () => '2026-12-22', '2026-12-10')).toBe('2026-12-10');
        expect(DS.finCalee(ep(['2027-01-05']), () => '2026-12-22', '2027-01-25')).toBe('2027-01-05');
        expect(DS.finCalee(ep([]), null, '2027-01-25')).toBe('2027-01-25');
        expect(DS.finCalee(ep([]), (tid) => (tid === 'a2026' ? '2026-12-22' : ''), '2027-01-25')).toBe('2026-12-22');   // reçoit le trimestre de l'épisode
    });
    it('revenir à un trimestre déjà visité rouvre SON épisode au lieu d\'en créer un troisième', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Hiver.' }, H27);
        await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Retour à l\'automne.' }, A26);
        const e = dossierRange(m).episodes;
        expect(e).toHaveLength(2);
        expect(e[0].trimestreId).toBe('a2026');
        expect(e[0].fin).toBe(null);
        expect(e[1].fin).toBe(AUJOURDHUI);
        expect(e[0].seances.map(s => s.description)).toEqual(['Retour à l\'automne.']);
        expect(e.filter(x => !x.fin)).toHaveLength(1);   // un seul épisode ouvert
    });
});

describe('C4 · un service devenu centre d\'aide', () => {
    it('l\'épisode ouvert sans trimestre prend celui de la première écriture, sans se fermer ; lire ne l\'écrit pas', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE)).dossier;
        const avant = figer(m);
        expect(m.DS.episodeCourant(dossierRange(m), 'a2026').id).toBe(d.episodes[0].id);
        m.DS.relireDossier(service(m), d.id, 'a2026');
        expect(figer(m)).toBe(avant);
        await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Rencontre.' }, A26);
        expect(dossierRange(m).episodes).toHaveLength(1);
        expect(dossierRange(m).episodes[0].trimestreId).toBe('a2026');
        expect(dossierRange(m).episodes[0].fin).toBe(null);
    });
});

describe('C5 · un refus n\'écrit rien', () => {
    it('une séance refusée dans un autre trimestre ne ferme pas l\'épisode et n\'en ouvre aucun', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        const avant = figer(m);
        const r = await m.DS.inscrireSeance(COURS, d.id, { date: '', description: '' }, H27);
        expect(r.ok).toBe(false);
        const r2 = await m.DS.ajouterIntervention(COURS, d.id, { nom: '', besoin: '', debut: AUJOURDHUI, fin: '' }, H27);
        expect(r2.ok).toBe(false);
        const r3 = await m.DS.poserCoursEleve(COURS, d.id, 'CRSE_inconnu', H27);
        expect(r3.ok).toBe(false);
        expect(figer(m)).toBe(avant);
    });
});

describe('C6 · la liste des cours des élèves', () => {
    it('ajouter, renommer : l\'identité reste ; refus sans nom, en double (sans égard à la casse), introuvable', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, ZOE, A26);
        const a = await m.DS.enregistrerCoursEleve(COURS, { nom: '  Écriture et littérature (fictif)  ' });
        expect(a.ok).toBe(true);
        expect(a.cours.id).toMatch(/^CRSE_/);
        expect(a.cours.nom).toBe('Écriture et littérature (fictif)');
        expect((await m.DS.enregistrerCoursEleve(COURS, { nom: '   ' })).motif).toBe(m.DS.MOTIFS.COURS_ELEVE_SANS_NOM);
        expect((await m.DS.enregistrerCoursEleve(COURS, { nom: 'écriture et LITTÉRATURE (fictif)' })).motif).toBe(m.DS.MOTIFS.COURS_ELEVE_DOUBLE);
        expect((await m.DS.enregistrerCoursEleve(COURS, { id: 'CRSE_inconnu', nom: 'Autre (fictif)' })).motif).toBe(m.DS.MOTIFS.COURS_ELEVE_INTROUVABLE);
        expect(service(m).coursEleves).toHaveLength(1);
        const r = await m.DS.enregistrerCoursEleve(COURS, { id: a.cours.id, nom: 'Littérature et imaginaire (fictif)' });
        expect(r.ok).toBe(true);
        expect(service(m).coursEleves).toEqual([{ id: a.cours.id, nom: 'Littérature et imaginaire (fictif)' }]);
        expect((await m.DS.enregistrerCoursEleve(COURS, { id: a.cours.id, nom: 'Littérature et imaginaire (fictif)' })).ok).toBe(true);   // se renommer en soi-même n'est pas un doublon
        expect(m.DS.nomDuCoursEleve(service(m), a.cours.id)).toBe('Littérature et imaginaire (fictif)');
        expect(m.DS.nomDuCoursEleve(service(m), 'CRSE_inconnu')).toBe('');
        expect(m.DS.coursElevesDe({})).toEqual([]);
    });
    it('un nom trop long est coupé à la longueur permise', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, ZOE, A26);
        const a = await m.DS.enregistrerCoursEleve(COURS, { nom: 'x'.repeat(200) });
        expect(a.cours.nom).toHaveLength(m.DS.LONGUEUR_COURS_ELEVE);
    });
});

describe('C7 · le cours de l\'élève ce trimestre-là', () => {
    it('se pose sur l\'épisode du trimestre, se change, se retire ; un cours par épisode ; chaque trimestre le sien', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        const c101 = (await m.DS.enregistrerCoursEleve(COURS, { nom: '101 (fictif)' })).cours;
        const c102 = (await m.DS.enregistrerCoursEleve(COURS, { nom: '102 (fictif)' })).cours;
        expect((await m.DS.poserCoursEleve(COURS, d.id, c101.id, A26)).ok).toBe(true);
        expect(dossierRange(m).episodes[0].coursEleveId).toBe(c101.id);
        await m.DS.poserCoursEleve(COURS, d.id, c102.id, A26);
        expect(dossierRange(m).episodes[0].coursEleveId).toBe(c102.id);
        await m.DS.poserCoursEleve(COURS, d.id, c101.id, H27);
        expect(dossierRange(m).episodes.map(e => [e.trimestreId, e.coursEleveId])).toEqual([['a2026', c102.id], ['h2027', c101.id]]);
        await m.DS.poserCoursEleve(COURS, d.id, null, H27);
        expect(dossierRange(m).episodes[1]).not.toHaveProperty('coursEleveId');
    });
    it('sans calage, le geste est refusé et n\'écrit rien ; un cours hors de la liste aussi', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        const avant = figer(m);
        expect((await m.DS.poserCoursEleve(COURS, d.id, 'CRSE_x', null)).motif).toBe(m.DS.MOTIFS.SANS_TRIMESTRE);
        expect((await m.DS.poserCoursEleve(COURS, d.id, 'CRSE_x', A26)).motif).toBe(m.DS.MOTIFS.COURS_ELEVE_INTROUVABLE);
        expect(figer(m)).toBe(avant);
    });
});

describe('C8 · la relecture par trimestre', () => {
    it('`enCours` désigne l\'épisode du trimestre lu, même quand un autre est encore ouvert en base', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        await m.DS.inscrireSeance(COURS, d.id, { date: AUJOURDHUI, description: 'Automne.' }, A26);
        // Lu depuis l'hiver, avant toute écriture : l'épisode d'automne est encore ouvert en base, mais n'est plus « en cours ».
        const hiver = m.DS.relireDossier(service(m), d.id, 'h2027');
        expect(hiver.episodes.map(e => e.enCours)).toEqual([false]);
        const automne = m.DS.relireDossier(service(m), d.id, 'a2026');
        expect(automne.episodes.map(e => e.enCours)).toEqual([true]);
        // Sans trimestre (services adaptés) : la règle du lot 2, l'épisode sans fin.
        expect(m.DS.relireDossier(service(m), d.id).episodes.map(e => e.enCours)).toEqual([true]);
        expect(m.DS.episodeCourant(dossierRange(m), 'h2027')).toBe(null);
        expect(m.DS.episodeDuTrimestre(dossierRange(m), 'a2026').id).toBe(d.episodes[0].id);
        expect(m.DS.episodeDuTrimestre(dossierRange(m), '')).toBe(null);
    });
});

/* ================================================================ D */
describe('D1 · l\'intervention et les besoins du service', () => {
    async function avecProcessus(m, calage) {
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, calage)).dossier;
        const p1 = (await m.DS.enregistrerProcessus(COURS, { etiquette: 'Comprendre le texte (fictif)', criteres: 'Reformule' })).processus;
        const p2 = (await m.DS.enregistrerProcessus(COURS, { etiquette: 'Organiser ses idées (fictif)', criteres: 'Fait un plan' })).processus;
        return { d, p1, p2 };
    }
    it('rattachée à un ou plusieurs processus, sans texte ; une fois chacun ; relue dans l\'ordre du service', async () => {
        const m = monter();
        const s = await avecProcessus(m, A26);
        const r = await m.DS.ajouterIntervention(COURS, s.d.id, { nom: 'Lecture guidée (fictif)', besoin: '', besoinsIds: [s.p2.id, s.p1.id, s.p2.id, ' '], debut: AUJOURDHUI, fin: '' }, A26);
        expect(r.ok).toBe(true);
        const i = dossierRange(m).episodes[0].interventions[0];
        expect(i.besoinsIds).toEqual([s.p2.id, s.p1.id]);
        expect(i.besoin).toBe('');
        expect(m.DS.besoinsDeLIntervention(service(m), i).map(c => c.id)).toEqual([s.p1.id, s.p2.id]);
    });
    it('vaut pour les services adaptés aussi (sans calage), et le texte seul suffit toujours', async () => {
        const m = monter();
        const s = await avecProcessus(m);
        expect((await m.DS.ajouterIntervention(COURS, s.d.id, { nom: 'A (fictif)', besoin: '', besoinsIds: [s.p1.id], debut: AUJOURDHUI, fin: '' })).ok).toBe(true);
        expect((await m.DS.ajouterIntervention(COURS, s.d.id, { nom: 'B (fictif)', besoin: 'Texte seul.', debut: AUJOURDHUI, fin: '' })).ok).toBe(true);
        const [a, b] = dossierRange(m).episodes[0].interventions;
        expect(a.besoinsIds).toEqual([s.p1.id]);
        expect(b).not.toHaveProperty('besoinsIds');
        expect(m.DS.besoinsDeLIntervention(service(m), b)).toEqual([]);
        expect(figer(m)).not.toMatch(/trimestreId/);
    });
    it('ni texte ni processus : refus ; un processus qui n\'est pas du service : refus ; rien n\'est écrit', async () => {
        const m = monter();
        const s = await avecProcessus(m, A26);
        const avant = figer(m);
        expect((await m.DS.ajouterIntervention(COURS, s.d.id, { nom: 'C (fictif)', besoin: '  ', besoinsIds: [], debut: AUJOURDHUI, fin: '' }, A26)).motif).toBe(m.DS.MOTIFS.INTERVENTION_SANS_BESOIN);
        expect((await m.DS.ajouterIntervention(COURS, s.d.id, { nom: 'C (fictif)', besoin: 'Texte.', besoinsIds: ['PROC_ailleurs'], debut: AUJOURDHUI, fin: '' }, A26)).motif).toBe(m.DS.MOTIFS.BESOIN_INTROUVABLE);
        expect(figer(m)).toBe(avant);
    });
});

/* ================================================================ V */
function monterVue(m, typeService, trimestreId) {
    const dom = new JSDOM('<body><div id="hote"></div></body>');
    const hote = dom.window.document.getElementById('hote');
    m.win.echapperHtml = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    m.win.dateEnLettres = (d) => d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate();
    m.win.scrollTo = () => {};
    chargerScript('js/orthopedagogie/vue-orthopedagogie.js', m.globaux, m.win);
    const etat = { typeService, trimestreId };
    m.win.VueOrthopedagogie.afficherDans(hote, { service: () => ({ coursId: COURS, nom: 'Aide en français (fictif)', eleves: [ZOE], typeService: etat.typeService, trimestreId: etat.trimestreId, finDuTrimestre: () => '' }), anonyme: () => false });
    return { hote, etat, V: m.win.VueOrthopedagogie, q: (sel) => hote.querySelector(sel), tous: (sel) => Array.from(hote.querySelectorAll(sel)) };
}

describe('V1 · la vue au centre d\'aide', () => {
    it('le dossier : pas de geste d\'épisode, le menu du cours de l\'élève, qui écrit sur l\'épisode du trimestre', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        const c = (await m.DS.enregistrerCoursEleve(COURS, { nom: '<b>101</b> (fictif)' })).cours;
        const v = monterVue(m, 'centre-aide', 'a2026');
        v.V.relire(d.id);
        expect(v.hote.innerHTML).not.toMatch(/VueOrthopedagogie\.(fermerEpisode|ouvrirFermer|ouvrirEpisode|rouvrirEpisode)/);
        const menu = v.q('#ortho-cours-eleve');
        expect(menu).not.toBe(null);
        expect(menu.getAttribute('data-on-change')).toBe('VueOrthopedagogie.poserCoursEleve');
        expect(v.tous('#ortho-cours-eleve option').map(o => o.value)).toEqual(['', c.id]);
        expect(v.q('#ortho-cours-eleve option[value="' + c.id + '"]').textContent).toBe('<b>101</b> (fictif)');   // échappé : du texte, pas une balise
        expect(v.q('#ortho-cours-eleve b')).toBe(null);
        menu.value = c.id;
        await v.V.poserCoursEleve(menu);
        expect(dossierRange(m).episodes[0].coursEleveId).toBe(c.id);
        expect(v.q('#ortho-cours-eleve').value).toBe(c.id);
    });
    it('sans liste de cours, le dossier le dit au lieu d\'offrir un menu vide', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        const v = monterVue(m, 'centre-aide', 'a2026');
        v.V.relire(d.id);
        expect(v.q('#ortho-cours-eleve')).toBe(null);
        expect(v.q('#ortho-cours-eleve-aide').textContent).toBe(v.V.MOTS_CENTRE_AIDE.sansListeCours);
    });
    it('l\'écran « Cours » : ajouter un cours, refus dit dans les mots de la vue', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, ZOE, A26);
        const v = monterVue(m, 'centre-aide', 'a2026');
        expect(v.V.ECRANS_REGLAGES_CENTRE_AIDE).toContain('cours');
        v.V.aller('cours');
        v.V.ouvrirCours();
        v.q('#ortho-cours-nom').value = 'Écriture et littérature (fictif)';
        await v.V.enregistrerCours();
        expect(service(m).coursEleves.map(c => c.nom)).toEqual(['Écriture et littérature (fictif)']);
        v.V.ouvrirCours();
        v.q('#ortho-cours-nom').value = '';
        await v.V.enregistrerCours();
        expect(v.q('.ortho-erreur')).not.toBe(null);
        expect(service(m).coursEleves).toHaveLength(1);
    });
    it('l\'intervention : une case par processus du service ; cocher sans texte suffit', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        const p = (await m.DS.enregistrerProcessus(COURS, { etiquette: 'Comprendre <i>le texte</i> (fictif)', criteres: 'Reformule' })).processus;
        const v = monterVue(m, 'centre-aide', 'a2026');
        v.V.relire(d.id);
        v.V.ouvrirIntervention();
        const cases = v.tous('[data-ortho-besoin]');
        expect(cases.map(c => c.getAttribute('data-ortho-besoin'))).toEqual([p.id]);
        expect(v.q('#ortho-intervention-besoins i')).toBe(null);
        v.q('#ortho-intervention-nom').value = 'Lecture guidée (fictif)';
        cases[0].checked = true;
        await v.V.ajouterIntervention();
        expect(dossierRange(m).episodes[0].interventions.map(i => [i.nom, i.besoinsIds, i.besoin])).toEqual([['Lecture guidée (fictif)', [p.id], '']]);
        expect(v.hote.textContent).toContain('Comprendre <i>le texte</i> (fictif)');
    });
    it('une séance inscrite depuis un autre trimestre ferme l\'épisode quitté et s\'inscrit dans le neuf', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        const v = monterVue(m, 'centre-aide', 'h2027');
        v.V.relire(d.id);
        v.V.ouvrirSeance();
        v.q('#ortho-seance-date').value = AUJOURDHUI;
        v.q('#ortho-seance-description').value = 'Rencontre d\'hiver (fictive).';
        await v.V.inscrireSeance();
        expect(dossierRange(m).episodes.map(e => [e.trimestreId, e.fin, e.seances.length])).toEqual([['a2026', AUJOURDHUI, 0], ['h2027', null, 1]]);
    });
    it('les services adaptés : ni menu de cours, ni écran « Cours », les mots de l\'orthopédagogie ; aucun trimestre écrit', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE)).dossier;
        await m.DS.enregistrerCoursEleve(COURS, { nom: '101 (fictif)' });
        const v = monterVue(m, undefined, 'a2026');
        v.V.relire(d.id);
        expect(v.q('#ortho-cours-eleve')).toBe(null);
        expect(v.q('#ortho-cours-eleve-aide')).toBe(null);
        expect(v.V.ECRANS_REGLAGES).not.toContain('cours');
        v.V.aller('cours');
        expect(v.q('#ortho-btn-cours')).toBe(null);
        v.V.relire(d.id);
        v.V.ouvrirSeance();
        v.q('#ortho-seance-date').value = AUJOURDHUI;
        v.q('#ortho-seance-description').value = 'Séance (fictive).';
        await v.V.inscrireSeance();
        expect(dossierRange(m).episodes[0].seances).toHaveLength(1);
        expect(JSON.stringify(dossierRange(m))).not.toMatch(/trimestreId/);
    });
    it('les mots du centre d\'aide couvrent tous ceux de l\'orthopédagogie (aucun « undefined » à l\'écran)', async () => {
        const m = monter();
        const d = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        const v = monterVue(m, 'centre-aide', 'a2026');
        for (const k of Object.keys(v.V.MOTS)) expect(v.V.MOTS_CENTRE_AIDE[k], k).toBeDefined();
        v.V.relire(d.id);
        expect(v.hote.innerHTML).not.toMatch(/undefined/);
        for (const e of v.V.ECRANS_REGLAGES_CENTRE_AIDE) { v.V.aller(e); expect(v.hote.innerHTML, e).not.toMatch(/undefined/); }
        v.V.aller('accueil');
        expect(v.hote.innerHTML).not.toMatch(/undefined/);
    });
});
