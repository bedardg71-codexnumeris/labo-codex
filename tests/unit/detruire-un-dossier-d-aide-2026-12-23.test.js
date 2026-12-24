/**
 * BANC (23 déc. 2026) — DÉTRUIRE UN DOSSIER D'AIDE (revue de la Loi 25, constat 2 ; décision de Grégoire, 23 déc., 21 h 13).
 *
 * Avant : un dossier d'aide ne se supprimait jamais (« on ne supprime rien »), même tous ses épisodes fermés depuis des années.
 *
 * Sur les modules RÉELS (`dossiers-service.js`, `codex.js` pour sa phrase, `vue-orthopedagogie.js` pour ses mots) :
 *   D1  un dossier qui a un épisode EN COURS ne se détruit pas (services adaptés : épisode sans fin ; centre d'aide :
 *       l'épisode du trimestre du calage), et rien ne bouge ;
 *   D2  tous les épisodes fermés : le dossier, ses observations, leurs annulations et ses relevés partent ; le dossier
 *       voisin, ses traces et les rencontres ponctuelles restent ; la trace ne porte NI nom NI DA ;
 *   D3  `ceQueLaDestructionEmporte` compte sans rien changer ;
 *   F1  la réunion avec un codex PLUS ANCIEN, qui porte encore le dossier, ne le ramène pas, dans les deux sens, et c'est
 *       compté (`aDire.dossiersDetruits`) ; rejouée, elle n'apporte plus rien ; les entrées ne sont pas modifiées ;
 *   F2  une séance ajoutée là-bas au dossier détruit ici ne le ressuscite pas ;
 *   X1  la fenêtre de la réunion le DIT ; la vue offre le geste par `data-action`, sous une saisie à écrire.
 *
 * Élèves fictifs. BREAK-TESTS (« RUPTURE ») : joués et vus rouges, journal dans la demande de fusion.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const RACINE = path.resolve(__dirname, '../..');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const COURS = 'COURS_service_fictif';
const iso = (d) => { const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const jour = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const AUJOURDHUI = jour(0);
const HIER = jour(-1);
const ZOE = { da: '2412345', nom: 'Tremblay-Fictif', prenom: 'Zoé' };
const LOUIS = { da: '2412346', nom: 'Gagnon-Fictif', prenom: 'Louis' };
const clone = (x) => JSON.parse(JSON.stringify(x));

function monter(stock) {
    const store = {};
    if (stock) store.dossiersService = clone(stock);
    const win = { estEnModeDemo: () => false };
    const globaux = { db: dbBanc(store, []), cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), ...fonctionsDeLEchelle() };
    for (const f of ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js',
        'js/orthopedagogie/dossiers-service.js']) chargerScript(f, globaux, win);
    return { win, DS: win.DossiersService, store, stock: () => store.dossiersService, service: () => win.DossiersService.lireService(COURS) };
}
const serviceDe = (valeur) => valeur.services[COURS];

/** Deux dossiers (Zoé, Louis), chacun une séance et une observation ; Zoé a en plus une observation ANNULÉE. */
async function depart() {
    const m = monter();
    const zoe = (await m.DS.ouvrirDossier(COURS, ZOE)).dossier;
    const louis = (await m.DS.ouvrirDossier(COURS, LOUIS)).dossier;
    const p = (await m.DS.enregistrerProcessus(COURS, { etiquette: 'Réviser son texte (fictif)', criteres: '' })).processus;
    const niveaux = m.DS.echelleDuService(m.service()).niveaux.map(n => n.code);
    const obs = async (dossier, seance) => m.DS.inscrireObservation(COURS, { dossierId: dossier.id, cibleId: p.id, niveau: niveaux[0], noteBreve: '', reponses: {}, date: HIER, seanceId: seance.id });
    const sZoe = (await m.DS.inscrireSeance(COURS, zoe.id, { date: HIER, description: 'Zoé relit son texte (fictif).' })).seance;
    const sLouis = (await m.DS.inscrireSeance(COURS, louis.id, { date: HIER, description: 'Louis planifie (fictif).' })).seance;
    await obs(zoe, sZoe); await obs(louis, sLouis);
    const aAnnuler = await obs(zoe, sZoe);
    const idAnnulee = (aAnnuler.observation || aAnnuler.inscription || m.service().observations.filter(o => o.dossierId === zoe.id).slice(-1)[0]).id;
    expect((await m.DS.annulerObservation(COURS, idAnnulee)).ok).toBe(true);
    return { m, zoe, louis, p, niveaux, sZoe };
}
const episodeEnCours = (m, dossierId) => m.DS.episodeOuvert(m.service().dossiers.find(d => d.id === dossierId));
const fermer = async (m, dossierId) => m.DS.fermerEpisode(COURS, dossierId, episodeEnCours(m, dossierId).id, AUJOURDHUI, (x) => x);

describe('D1 · un épisode en cours protège le dossier', () => {
    it('refusé, avec son motif, et rien ne bouge', async () => {
        const d = await depart();
        const avant = JSON.stringify(d.m.stock());
        expect(d.m.DS.motifsRefusDestruction(d.m.service(), d.zoe.id)).toEqual([d.m.DS.MOTIFS.DOSSIER_EN_COURS]);
        const r = await d.m.DS.detruireDossier(COURS, d.zoe.id);
        expect(r.ok).toBe(false);
        expect(r.motif).toBe(d.m.DS.MOTIFS.DOSSIER_EN_COURS);
        expect(JSON.stringify(d.m.stock())).toBe(avant);
        expect((await d.m.DS.detruireDossier(COURS, 'DOS_inconnu_fictif')).motif).toBe(d.m.DS.MOTIFS.DOSSIER_INTROUVABLE);
    });

    it('centre d\'aide : l\'épisode du trimestre du calage protège ; celui d\'un trimestre passé ne protège plus', async () => {
        const m = monter();
        const A26 = { trimestreId: 'a2026', finDe: () => '' };
        const zoe = (await m.DS.ouvrirDossier(COURS, ZOE, A26)).dossier;
        await m.DS.inscrireSeance(COURS, zoe.id, { date: HIER, description: 'Au centre d\'aide (fictif).' }, A26);
        expect(m.DS.motifsRefusDestruction(m.service(), zoe.id, A26)).toEqual([m.DS.MOTIFS.DOSSIER_EN_COURS]);
        expect(m.DS.motifsRefusDestruction(m.service(), zoe.id, { trimestreId: 'h2027', finDe: () => '' })).toEqual([]);
    });
});

describe('D2 · tous les épisodes fermés : tout le dossier part, et rien d\'autre', () => {
    it('le dossier, ses observations, leurs annulations et ses relevés partent ; Louis et les rencontres restent', async () => {
        const d = await depart();
        const stock = d.m.stock();
        // Un relevé et une rencontre ponctuelle, posés dans le stock (formes du schéma ; fictifs).
        serviceDe(stock).releves = [{ id: 'REL_zoe_fictif', dossierId: d.zoe.id, date: HIER }, { id: 'REL_louis_fictif', dossierId: d.louis.id, date: HIER }];
        serviceDe(stock).rencontresPonctuelles = [{ id: 'RP_fictive', date: HIER, nom: 'Passage sans dossier (fictif)' }];
        const m = monter(stock);
        expect((await fermer(m, d.zoe.id)).ok).toBe(true);
        const aZoe = m.service().observations.filter(o => o.dossierId === d.zoe.id || (o.inscriptionId && m.service().observations.some(x => x.id === o.inscriptionId && x.dossierId === d.zoe.id)));
        expect(aZoe.length).toBeGreaterThanOrEqual(3);   // deux observations et une annulation
        const r = await m.DS.detruireDossier(COURS, d.zoe.id);
        expect(r.ok).toBe(true);
        expect(r.parti).toMatchObject({ dossiers: 1, seances: 1, observations: 2, releves: 1 });
        const s = m.service();
        expect(s.dossiers.map(x => x.id)).toEqual([d.louis.id]);
        const idsPartis = new Set(aZoe.map(o => o.id));
        expect(s.observations.filter(o => idsPartis.has(o.id))).toEqual([]);
        expect(s.observations.filter(o => o.dossierId === d.louis.id).length).toBe(1);
        expect(s.releves.map(x => x.id)).toEqual(['REL_louis_fictif']);
        expect(s.rencontresPonctuelles.length).toBe(1);
        // RUPTURE : plus rien, nulle part dans le stock, ne porte le nom, le prénom ou le DA de Zoé.
        const brut = JSON.stringify(m.stock());
        expect(brut).not.toContain(ZOE.da);
        expect(brut).not.toContain(ZOE.nom);
        expect(brut).not.toContain('Zoé');
        // La trace : l'identifiant et la date, rien d'autre.
        const traces = m.DS.dossiersDetruitsDe(m.stock().services[COURS]);
        expect(traces.length).toBe(1);
        expect(Object.keys(traces[0]).sort()).toEqual(['horodatage', 'id']);
        expect(traces[0].id).toBe(d.zoe.id);
    });

    it('D3 · `ceQueLaDestructionEmporte` compte sans rien changer', async () => {
        const d = await depart();
        const avant = JSON.stringify(d.m.stock());
        expect(d.m.DS.ceQueLaDestructionEmporte(d.m.service(), d.zoe.id)).toMatchObject({ dossiers: 1, seances: 1, observations: 2, releves: 0 });
        expect(JSON.stringify(d.m.stock())).toBe(avant);
    });
});

describe('F · un codex plus ancien ne ramène pas un dossier détruit', () => {
    async function detruitIci() {
        const d = await depart();
        await fermer(d.m, d.zoe.id);
        const ancien = clone(d.m.stock());            // le codex enregistré AVANT la destruction
        const ici = monter(ancien);
        expect((await ici.DS.detruireDossier(COURS, d.zoe.id)).ok).toBe(true);
        return { d, ancien, ici };
    }

    it('F1 · dans les deux sens, la destruction l\'emporte, c\'est compté, et la réunion rejouée n\'apporte rien', async () => {
        const c = await detruitIci();
        const figeIci = JSON.stringify(c.ici.stock());
        const figeAncien = JSON.stringify(c.ancien);
        // Ici détruit, l'ancien arrive : rien ne revient.
        const f = c.ici.DS.fusionner(c.ici.stock(), c.ancien);
        expect(serviceDe(f.valeur).dossiers.map(x => x.id)).toEqual([c.d.louis.id]);
        expect(JSON.stringify(f.valeur)).not.toContain(ZOE.da);
        expect(f.apport).toMatchObject({ dossiers: 0, seances: 0, observations: 0 });
        expect(f.aDire.dossiersDetruits).toBe(0);     // rien d'ici n'est parti : rien à dire
        // L'ancien est ouvert, le codex d'ici arrive : le dossier encore présent part, et c'est DIT.
        const g = c.ici.DS.fusionner(c.ancien, c.ici.stock());
        expect(g.change).toBe(true);
        expect(serviceDe(g.valeur).dossiers.map(x => x.id)).toEqual([c.d.louis.id]);
        expect(JSON.stringify(g.valeur)).not.toContain(ZOE.da);
        expect(g.aDire.dossiersDetruits).toBe(1);
        expect(c.ici.DS.dossiersDetruitsDe(serviceDe(g.valeur)).map(t => t.id)).toEqual([c.d.zoe.id]);
        // Rejouée : plus rien.
        const encore = c.ici.DS.fusionner(g.valeur, c.ici.stock());
        expect(encore.change).toBe(false);
        expect(encore.aDire.dossiersDetruits).toBe(0);
        // Fonction pure.
        expect(JSON.stringify(c.ici.stock())).toBe(figeIci);
        expect(JSON.stringify(c.ancien)).toBe(figeAncien);
    });

    it('F2 · une séance ajoutée là-bas au dossier détruit ici ne le ressuscite pas', async () => {
        const c = await detruitIci();
        const labas = monter(c.ancien);
        const ep = labas.service().dossiers.find(x => x.id === c.d.zoe.id).episodes[0];
        expect((await labas.DS.rouvrirEpisode(COURS, c.d.zoe.id, ep.id)).ok).toBe(true);
        expect((await labas.DS.inscrireSeance(COURS, c.d.zoe.id, { date: AUJOURDHUI, description: 'Sur l\'iPad, après coup (fictif).' })).ok).toBe(true);
        const f = c.ici.DS.fusionner(c.ici.stock(), labas.stock());
        expect(serviceDe(f.valeur).dossiers.map(x => x.id)).toEqual([c.d.louis.id]);
        expect(JSON.stringify(f.valeur)).not.toContain('après coup');
    });
});

describe('X1 · le geste est offert, sous une saisie, et la réunion le dit', () => {
    const vue = lire('js/orthopedagogie/vue-orthopedagogie.js');
    it('la vue : un bouton par `data-action`, une saisie à écrire, puis le geste du module', () => {
        expect(vue).toMatch(/id="ortho-btn-detruire-dossier" data-action="VueOrthopedagogie\.detruireDossier"/);
        expect(vue).toMatch(/async function detruireDossier\(\) \{[\s\S]*?demanderSaisie\(\{[\s\S]*?valider:[\s\S]*?if \(saisie === null\) return;[\s\S]*?DS\(\)\.detruireDossier\(/);
        expect(vue).toMatch(/function _detruireHTML\(range, dossierId\) \{\s*if \(_formulaire \|\| DS\(\)\.motifsRefusDestruction\(/);
    });
    it('`codex.js` dit les dossiers que la réunion détruit', () => {
        expect(lire('js/codex.js')).toMatch(/a\.dossiersDetruits > 0\) lignes\.push\(/);
    });
});
