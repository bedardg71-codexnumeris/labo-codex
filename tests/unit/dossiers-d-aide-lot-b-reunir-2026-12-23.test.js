/**
 * BANC (23 déc. 2026) — RÉUNIR ET NE PAS PERDRE, LOT B (1.290 ; BACKLOG #1343, pts 1 et 2).
 *
 * Consigne : /mnt/project-files/plan-1.290/CONSIGNE-2026-12-22-dossiers-d-aide.md. Avant : `dossiersService` est un objet,
 * la fusion de deux codex le prenait d'un bloc (« ici » ou « l'autre »), et le dossier ajouté sur l'autre appareil se
 * perdait ; un service sans groupe-cours se supprimait sans un mot.
 *
 * Sur les modules RÉELS (`dossiers-service.js`, `codex.js`, `cours-entite.js`, `rencontres.js` pour sa phrase) :
 *   F1  deux appareils partis du même stock ajoutent chacun un dossier, une séance et une observation : tout y est après,
 *       rien ne se perd, et la même fusion rejouée n'apporte plus rien (piège 5) ; les entrées ne sont pas modifiées ;
 *   F2  la même séance corrigée différemment des deux côtés : UNE différence, celle du dossier ; sans choix, ici ; avec
 *       le choix, l'autre ; les ajouts des deux côtés entrent dans les deux cas ; ses observations suivent sa date ;
 *   F3  un retrait de séance, l'annulation d'un relevé ou d'une rencontre d'un côté l'emportent, sans question ;
 *   F4  piège 1 : le service créé SÉPARÉMENT sur les deux appareils (deux ensembles, deux échelles, le même nom de
 *       processus) : l'observation venue se LIT dans le dossier, sous le processus d'ici ;
 *   F5  piège 2 : le même DA sous deux dossiers : réunis sous celui d'ici, et les deux épisodes en cours sont dits ; un
 *       DA provisoire ne réunit rien : les deux dossiers restent, et c'est dit ;
 *   F6  piège 3, centre d'aide : deux épisodes du même trimestre n'en font qu'un ;
 *   F7  un stock illisible ou d'une version plus récente, d'un côté ou de l'autre : aucun mélange, ici reste, avec son motif ;
 *   X1  dans `codex.js` : une rangée par dossier qui diffère, ce qui vient est compté, l'écriture se calcule sur la valeur
 *       LUE (piège 4 : un dossier ouvert pendant la fusion n'est pas écrasé), la clé du démo n'entre pas ;
 *   S1  un service qui a des dossiers ou des rencontres est compté ; O1 un service sans fiche est trouvé, dit, et sa fiche
 *       renaît au même identifiant, une seule fois.
 *
 * Élèves, besoins et interventions fictifs. BREAK-TEST : journal au rapport (/mnt/project-files/plan-1.290/RAPPORT-2026-12-23-dossiers-d-aide.md).
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerCodex } from './_helpers/charger-codex.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const COURS = 'COURS_service_fictif';
const iso = (d) => { const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const jour = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const AUJOURDHUI = jour(0);
const HIER = jour(-1);
const A26 = { trimestreId: 'a2026', finDe: () => '' };
const ZOE = { da: '2412345', nom: 'Tremblay-Fictif', prenom: 'Zoé' };
const LOUIS = { da: '2412346', nom: 'Gagnon-Fictif', prenom: 'Louis' };
const MAYA = { da: '2412347', nom: 'Roy-Fictif', prenom: 'Maya' };
const clone = (x) => JSON.parse(JSON.stringify(x));

/** Un appareil : son propre stockage, les modules réels. `stock` : ce qu'il porte au départ (le codex ouvert). */
function monter(stock) {
    const store = {};
    if (stock) store.dossiersService = clone(stock);
    const win = { estEnModeDemo: () => false };
    const globaux = { db: dbBanc(store, []), cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), ...fonctionsDeLEchelle() };
    for (const f of ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js',
        'js/orthopedagogie/dossiers-service.js']) chargerScript(f, globaux, win);
    return { win, DS: win.DossiersService, store, stock: () => store.dossiersService, service: () => win.DossiersService.lireService(COURS) };
}
const seances = (m, dossierId) => m.DS.seancesDuDossier(m.service().dossiers.find(d => d.id === dossierId)).map(x => x.seance);
const serviceDe = (valeur) => valeur.services[COURS];
const dossierDe = (valeur, id) => serviceDe(valeur).dossiers.find(d => d.id === id);
const toutesLesSeances = (dossier) => dossier.episodes.flatMap(e => e.seances || []);

/** Le stock de départ, commun aux deux appareils : le dossier de Zoé, un processus, une séance et son observation. */
async function depart(calage) {
    const m = monter();
    const dossier = (await m.DS.ouvrirDossier(COURS, ZOE, calage)).dossier;
    const p = (await m.DS.enregistrerProcessus(COURS, { etiquette: 'Réviser son texte (fictif)', criteres: '' })).processus;
    const s = (await m.DS.inscrireSeance(COURS, dossier.id, { date: HIER, description: 'Zoé relit son texte (fictif).' }, calage)).seance;
    const niveaux = m.DS.echelleDuService(m.service()).niveaux.map(n => n.code);
    await m.DS.inscrireObservation(COURS, { dossierId: dossier.id, cibleId: p.id, niveau: niveaux[0], noteBreve: '', reponses: {}, date: HIER, seanceId: s.id }, calage);
    return { stock: m.stock(), dossier, p, s, niveaux };
}

describe('F1 · chacun ajoute de son côté : rien ne se perd', () => {
    it('un dossier, une séance et une observation de chaque côté sont tous là après, et la fusion rejouée n\'apporte rien', async () => {
        const d = await depart();
        const ici = monter(d.stock);
        const labas = monter(d.stock);
        const louis = (await ici.DS.ouvrirDossier(COURS, LOUIS)).dossier;
        const sIci = (await ici.DS.inscrireSeance(COURS, d.dossier.id, { date: AUJOURDHUI, description: 'Sur le Mac (fictif).' })).seance;
        const maya = (await labas.DS.ouvrirDossier(COURS, MAYA)).dossier;
        const sLabas = (await labas.DS.inscrireSeance(COURS, d.dossier.id, { date: AUJOURDHUI, description: 'Sur l\'iPad (fictif).' })).seance;
        await labas.DS.inscrireObservation(COURS, { dossierId: d.dossier.id, cibleId: d.p.id, niveau: d.niveaux[1], noteBreve: '', reponses: {}, date: AUJOURDHUI, seanceId: sLabas.id });
        const figeIci = JSON.stringify(ici.stock());
        const figeLabas = JSON.stringify(labas.stock());

        const f = ici.DS.fusionner(ici.stock(), labas.stock());
        expect(f.etat).toBe('fusion');
        expect(f.change).toBe(true);
        expect(f.conflits).toEqual([]);
        expect(f.apport).toMatchObject({ services: 0, dossiers: 1, seances: 1, observations: 1 });
        expect(serviceDe(f.valeur).dossiers.map(x => x.id).sort()).toEqual([d.dossier.id, louis.id, maya.id].sort());
        expect(toutesLesSeances(dossierDe(f.valeur, d.dossier.id)).map(x => x.id).sort()).toEqual([d.s.id, sIci.id, sLabas.id].sort());
        expect(serviceDe(f.valeur).observations.filter(o => o.seanceId === sLabas.id).length).toBe(1);
        // Fonction pure : ni l'un ni l'autre n'a bougé.
        expect(JSON.stringify(ici.stock())).toBe(figeIci);
        expect(JSON.stringify(labas.stock())).toBe(figeLabas);
        // Piège 5 : rejouée sur son résultat, rien.
        const encore = ici.DS.fusionner(f.valeur, labas.stock());
        expect(encore.etat).toBe('identique');
        expect(encore.change).toBe(false);
        expect(encore.apport).toMatchObject({ dossiers: 0, seances: 0, observations: 0 });
    });

    it('un service qui n\'existe que là-bas vient en entier ; rien ici : tout vient', async () => {
        const d = await depart();
        const autre = clone(d.stock);
        autre.services.COURS_autre_service_fictif = Object.assign(clone(autre.services[COURS]), { coursId: 'COURS_autre_service_fictif' });
        const ici = monter(d.stock);
        const f = ici.DS.fusionner(ici.stock(), autre);
        expect(f.apport.services).toBe(1);
        expect(Object.keys(f.valeur.services).sort()).toEqual([COURS, 'COURS_autre_service_fictif'].sort());
        const vide = ici.DS.fusionner(null, d.stock);
        expect(vide.etat).toBe('vient');
        expect(vide.valeur).toEqual(d.stock);
        expect(vide.apport.dossiers).toBe(1);
        expect(ici.DS.fusionner(d.stock, undefined).etat).toBe('identique');
    });
});

describe('F2 · la même séance corrigée des deux côtés : une différence, celle du dossier', () => {
    async function deuxCorrections() {
        const d = await depart();
        const ici = monter(d.stock);
        const labas = monter(d.stock);
        await ici.DS.corrigerSeance(COURS, d.dossier.id, d.s.id, { date: HIER, description: 'Texte du Mac (fictif).' });
        await labas.DS.corrigerSeance(COURS, d.dossier.id, d.s.id, { date: AUJOURDHUI, description: 'Texte de l\'iPad (fictif).' });
        const ajoutIci = (await ici.DS.inscrireSeance(COURS, d.dossier.id, { date: AUJOURDHUI, description: 'Ajout du Mac (fictif).' })).seance;
        const ajoutLabas = (await labas.DS.inscrireSeance(COURS, d.dossier.id, { date: AUJOURDHUI, description: 'Ajout de l\'iPad (fictif).' })).seance;
        return { d, ici, labas, ajoutIci, ajoutLabas, id: 'D|' + COURS + '|' + d.dossier.id };
    }

    it('sans choix : la version d\'ici, les ajouts des deux côtés, et la différence est NOMMÉE', async () => {
        const c = await deuxCorrections();
        const f = c.ici.DS.fusionner(c.ici.stock(), c.labas.stock());
        expect(f.conflits.length).toBe(1);
        expect(f.conflits[0]).toMatchObject({ id: c.id, type: 'dossier', coursId: COURS, dossierId: c.d.dossier.id, prenom: 'Zoé' });
        expect(f.conflits[0].differences).toEqual([{ quoi: 'seance', date: HIER }]);
        const lesSeances = toutesLesSeances(dossierDe(f.valeur, c.d.dossier.id));
        expect(lesSeances.find(s => s.id === c.d.s.id).description).toBe('Texte du Mac (fictif).');
        expect(lesSeances.map(s => s.id)).toEqual(expect.arrayContaining([c.ajoutIci.id, c.ajoutLabas.id]));
        expect(serviceDe(f.valeur).observations.find(o => o.seanceId === c.d.s.id).date).toBe(HIER);
    });

    it('le choix de l\'autre codex : sa version de la séance, et l\'observation suit SA date', async () => {
        const c = await deuxCorrections();
        const f = c.ici.DS.fusionner(c.ici.stock(), c.labas.stock(), { [c.id]: 'externe' });
        const lesSeances = toutesLesSeances(dossierDe(f.valeur, c.d.dossier.id));
        const s = lesSeances.find(x => x.id === c.d.s.id);
        expect(s.description).toBe('Texte de l\'iPad (fictif).');
        expect(s.date).toBe(AUJOURDHUI);
        expect(lesSeances.map(x => x.id)).toEqual(expect.arrayContaining([c.ajoutIci.id, c.ajoutLabas.id]));
        expect(serviceDe(f.valeur).observations.find(o => o.seanceId === c.d.s.id).date).toBe(AUJOURDHUI);
        // La différence reste montrée tant que l'autre codex porte encore l'autre version : jamais tranchée en silence.
        expect(c.ici.DS.fusionner(f.valeur, c.labas.stock(), { [c.id]: 'externe' }).change).toBe(false);
    });
});

describe('F3 · un retrait ou une annulation d\'un côté l\'emporte', () => {
    it('la séance retirée là-bas est retirée après, sans question ; le relevé et la rencontre annulés aussi', async () => {
        const d = await depart(A26);
        const base = monter(d.stock);
        await base.DS.enregistrerCodes(COURS, [{ code: 'O', nom: 'Orthographe (fictif)' }]);
        const codeId = base.DS.codesDuService(base.service())[0].id;
        const releve = (await base.DS.releverCopie(COURS, { dossierId: d.dossier.id, seanceId: d.s.id, mots: 120, comptes: { [codeId]: 3 } }, A26)).releve;
        const rencontre = (await base.DS.inscrireRencontrePonctuelle(COURS, { date: AUJOURDHUI, nom: '', intervention: 'Dépannage (fictif)' }, A26)).rencontre;
        expect(releve && rencontre).toBeTruthy();
        const ici = monter(base.stock());
        const labas = monter(base.stock());
        await labas.DS.retirerSeance(COURS, d.dossier.id, d.s.id, A26);
        await labas.DS.annulerReleve(COURS, releve.id);
        await ici.DS.annulerRencontrePonctuelle(COURS, rencontre.id);

        const f = ici.DS.fusionner(ici.stock(), labas.stock());
        expect(f.conflits).toEqual([]);
        expect(toutesLesSeances(dossierDe(f.valeur, d.dossier.id)).find(s => s.id === d.s.id).retrait).toBeTruthy();
        expect(serviceDe(f.valeur).releves.find(r => r.id === releve.id).annulation).toBeTruthy();
        expect(serviceDe(f.valeur).rencontresPonctuelles.find(r => r.id === rencontre.id).annulation).toBeTruthy();
        // Dans l'autre sens aussi : ce qui est annulé ici le reste.
        const inverse = ici.DS.fusionner(labas.stock(), ici.stock());
        expect(serviceDe(inverse.valeur).rencontresPonctuelles.find(r => r.id === rencontre.id).annulation).toBeTruthy();
        expect(toutesLesSeances(dossierDe(inverse.valeur, d.dossier.id)).find(s => s.id === d.s.id).retrait).toBeTruthy();
    });
});

describe('F4 · piège 1 : le service créé séparément sur les deux appareils', () => {
    it('l\'observation venue se lit dans le dossier d\'ici, sous le processus du même nom', async () => {
        const a = await depart();
        const b = await depart();
        expect(serviceDe(a.stock).ensemble.id).not.toBe(serviceDe(b.stock).ensemble.id);
        expect(a.p.id).not.toBe(b.p.id);
        const ici = monter(a.stock);
        const f = ici.DS.fusionner(a.stock, b.stock);
        const service = serviceDe(f.valeur);
        expect(service.ensemble.id).toBe(serviceDe(a.stock).ensemble.id);
        expect(service.ensemble.cibles.length).toBe(1);                         // le même nom : un seul processus
        expect(service.observations.every(o => o.ensembleId === service.ensemble.id && o.cibleId === a.p.id)).toBe(true);
        expect(service.echelles.length).toBe(2);                                // l'échelle de chaque observation est gardée
        expect(service.observations.map(o => o.echelleId).sort()).toEqual([serviceDe(a.stock).echelleId, serviceDe(b.stock).echelleId].sort());
        // Le même DA : un seul dossier, et ses DEUX traces s'y lisent (sans rebranchement, celle venue serait invisible).
        expect(service.dossiers.length).toBe(1);
        const m = monter(f.valeur);
        const lu = m.DS.relireDossier(m.service(), a.dossier.id);
        expect(lu.processus.find(x => x.cible.id === a.p.id).traces.length).toBe(2);
    });
});

describe('F5 · piège 2 : le même élève sous deux dossiers', () => {
    it('le même DA : réunis sous le dossier d\'ici, et les deux épisodes en cours sont dits', async () => {
        const a = await depart();
        const b = await depart();
        const ici = monter(a.stock);
        const f = ici.DS.fusionner(a.stock, b.stock);
        expect(f.aDire).toEqual({ dossiersReunis: 1, deuxDossiers: 0, deuxEpisodesOuverts: 1, dossiersDetruits: 0 });
        const dossier = dossierDe(f.valeur, a.dossier.id);
        expect(dossier.episodes.length).toBe(2);
        expect(toutesLesSeances(dossier).map(s => s.id).sort()).toEqual([a.s.id, b.s.id].sort());
        expect(serviceDe(f.valeur).observations.every(o => o.dossierId === a.dossier.id)).toBe(true);
        expect(f.apport).toMatchObject({ dossiers: 0, seances: 1, observations: 1 });
        // Rejouée : rien de plus (le dossier de là-bas rejoint encore celui d'ici, sans rien doubler).
        expect(ici.DS.fusionner(f.valeur, b.stock).change).toBe(false);
    });

    it('un DA provisoire ne réunit rien : les deux dossiers restent, et c\'est dit', async () => {
        const provisoire = { da: '9000001', nom: 'Roy-Fictif', prenom: 'Maya' };
        const a = monter(); const b = monter();
        const dA = (await a.DS.ouvrirDossier(COURS, provisoire)).dossier;
        const dB = (await b.DS.ouvrirDossier(COURS, provisoire)).dossier;
        const f = a.DS.fusionner(a.stock(), b.stock());
        expect(serviceDe(f.valeur).dossiers.map(d => d.id).sort()).toEqual([dA.id, dB.id].sort());
        expect(f.aDire).toMatchObject({ dossiersReunis: 0, deuxDossiers: 1 });
        expect(f.conflits).toEqual([]);
    });
});

describe('F6 · piège 3 : au centre d\'aide, un seul épisode par trimestre', () => {
    it('deux épisodes du même trimestre n\'en font qu\'un, avec les séances des deux', async () => {
        const a = await depart(A26);
        const b = await depart(A26);
        const ici = monter(a.stock);
        const f = ici.DS.fusionner(a.stock, b.stock);
        const dossier = dossierDe(f.valeur, a.dossier.id);
        expect(dossier.episodes.length).toBe(1);
        expect(dossier.episodes[0].trimestreId).toBe('a2026');
        expect(dossier.episodes[0].seances.map(s => s.id).sort()).toEqual([a.s.id, b.s.id].sort());
        expect(f.aDire.deuxEpisodesOuverts).toBe(0);
        expect(ici.DS.fusionner(f.valeur, b.stock).change).toBe(false);
    });
});

describe('F7 · un stock qu\'on ne sait pas lire : aucun mélange', () => {
    it('illisible ou plus récent, d\'un côté ou de l\'autre : ici reste tel quel, avec son motif', async () => {
        const d = await depart();
        const m = monter(d.stock);
        const recent = Object.assign(clone(d.stock), { version: m.DS.VERSION + 1 });
        const illisible = { format: 'autre-chose', services: {} };
        const cas = [[d.stock, recent, 'AUTRE_PLUS_RECENT'], [d.stock, illisible, 'AUTRE_ILLISIBLE'], [recent, d.stock, 'ICI_PLUS_RECENT'], [illisible, d.stock, 'ICI_ILLISIBLE']];
        cas.forEach(([ici, autre, motif]) => {
            const f = m.DS.fusionner(ici, autre);
            expect(f).toMatchObject({ etat: 'garde', motif, change: false });
            expect(f.valeur).toBe(ici);
        });
    });
});

describe('X1 · dans la fusion de deux codex', () => {
    async function codexAvecDossiers() {
        const d = await depart();
        const ici = monter(d.stock);
        const labas = monter(d.stock);
        await ici.DS.corrigerSeance(COURS, d.dossier.id, d.s.id, { date: HIER, description: 'Texte du Mac (fictif).' });
        await labas.DS.corrigerSeance(COURS, d.dossier.id, d.s.id, { date: HIER, description: 'Texte de l\'iPad (fictif).' });
        const maya = (await labas.DS.ouvrirDossier(COURS, MAYA)).dossier;
        const Codex = chargerCodex();
        Codex.DossiersService = ici.DS;
        const local = { dossiersService: ici.stock(), cours: [{ id: COURS, nature: 'service', nomCours: 'Service fictif' }] };
        const externe = { dossiersService: labas.stock() };
        return { d, ici, labas, maya, C: Codex.Codex, local, externe, rangee: 'dossiersService\nD|' + COURS + '|' + d.dossier.id };
    }

    it('une rangée par dossier qui diffère, ce qui vient est compté, et la clé s\'écrit', async () => {
        const x = await codexAvecDossiers();
        const analyse = x.C._analyserFusion(x.local, x.externe);
        expect(analyse.conflits).toEqual([{ cle: 'dossiersService', id: 'D|' + COURS + '|' + x.d.dossier.id }]);
        const m = x.C._modeleDeLaFenetre(analyse, x.local, x.externe, {});
        expect(m.conflits[0]).toMatchObject({ cle: x.rangee, titre: 'Dossier d\'aide', qui: 'Zoé Tremblay-Fictif' });
        expect(m.conflits[0].ici.detail).toMatch(/^Diffère par : la séance du \d/);
        expect(m.phrases.fort).toContain('1 dossier d\'aide');
        expect(x.C._clesAEcrire(analyse, {})).toContain('dossiersService');
    });

    it('piège 4 : l\'écriture se calcule sur la valeur LUE ; un dossier ouvert pendant la fusion n\'est pas écrasé', async () => {
        const x = await codexAvecDossiers();
        const analyse = x.C._analyserFusion(x.local, x.externe);
        const louis = (await x.ici.DS.ouvrirDossier(COURS, LOUIS)).dossier;             // pendant que la fenêtre attend
        const sansChoix = x.C._valeurApresFusion('dossiersService', x.ici.stock(), x.externe, analyse, {});
        expect(serviceDe(sansChoix).dossiers.map(d => d.id).sort()).toEqual([x.d.dossier.id, louis.id, x.maya.id].sort());
        expect(toutesLesSeances(dossierDe(sansChoix, x.d.dossier.id))[0].description).toBe('Texte du Mac (fictif).');
        const pourLAutre = x.C._valeurApresFusion('dossiersService', x.ici.stock(), x.externe, analyse, { [x.rangee]: 'externe' });
        expect(toutesLesSeances(dossierDe(pourLAutre, x.d.dossier.id))[0].description).toBe('Texte de l\'iPad (fictif).');
        expect(serviceDe(pourLAutre).dossiers.some(d => d.id === louis.id)).toBe(true);
        // Rien à écrire quand l'autre n'apporte plus rien.
        expect(x.C._valeurApresFusion('dossiersService', sansChoix, x.externe, analyse, {})).toBeUndefined();
    });

    it('rien ici : la clé vient entière ; la clé de la démonstration n\'entre pas dans la fusion', async () => {
        const x = await codexAvecDossiers();
        const analyse = x.C._analyserFusion({}, x.externe);
        expect(analyse.importees).toContain('dossiersService');
        expect(x.C._valeurApresFusion('dossiersService', null, x.externe, analyse, {})).toEqual(x.externe.dossiersService);
        const demo = x.C._analyserFusion({ demo_dossiersService: x.local.dossiersService }, { demo_dossiersService: x.externe.dossiersService });
        expect(demo.conflits).toEqual([]);
        expect(demo.dossiers).toBe(null);
        expect(x.C._clesAEcrire(demo, {})).toEqual([]);
    });

    it('un stock plus récent dans l\'autre codex : rien n\'est mélangé, et la fenêtre le dit', async () => {
        const x = await codexAvecDossiers();
        const externe = { dossiersService: Object.assign(clone(x.externe.dossiersService), { version: 99 }) };
        const analyse = x.C._analyserFusion(x.local, externe);
        expect(analyse.conflits).toEqual([]);
        expect(x.C._clesAEcrire(analyse, {})).toEqual([]);
        expect(x.C._modeleDeLaFenetre(analyse, x.local, externe, {}).phrases.fin).toContain('version plus récente');
    });
});

describe('S1 et O1 · un service et ses dossiers', () => {
    it('ce qu\'un service porte est compté, sans toucher au stock', async () => {
        const d = await depart(A26);
        const m = monter(d.stock);
        await m.DS.inscrireRencontrePonctuelle(COURS, { date: AUJOURDHUI, nom: '', intervention: 'Dépannage (fictif)' }, A26);
        const fige = JSON.stringify(m.stock());
        expect(m.DS.compterDuService(m.stock(), COURS)).toEqual({ dossiers: 1, rencontres: 1 });
        expect(m.DS.compterDuService(m.stock(), 'COURS_inconnu')).toEqual({ dossiers: 0, rencontres: 0 });
        expect(m.DS.compterDuService(null, COURS)).toEqual({ dossiers: 0, rencontres: 0 });
        expect(JSON.stringify(m.stock())).toBe(fige);
    });

    it('un service sans fiche est trouvé avec son compte et son type deviné ; avec sa fiche, il ne l\'est plus', async () => {
        const centre = await depart(A26);
        const adapte = await depart();
        const m = monter(centre.stock);
        expect(m.DS.servicesSansFiche(centre.stock, [])).toEqual([{ coursId: COURS, centreAide: true, dossiers: 1, rencontres: 0 }]);
        expect(m.DS.servicesSansFiche(adapte.stock, ['COURS_autre'])).toEqual([{ coursId: COURS, centreAide: false, dossiers: 1, rencontres: 0 }]);
        expect(m.DS.servicesSansFiche(centre.stock, [COURS])).toEqual([]);
        // Un service rangé qui ne porte rien n'est pas une perte : il n'est pas montré.
        const vide = clone(adapte.stock); vide.services[COURS].dossiers = [];
        expect(m.DS.servicesSansFiche(vide, [])).toEqual([]);
    });

    it('la fiche renaît au MÊME identifiant, une seule fois, et seulement pour un service', async () => {
        const store = { cours: [{ id: 'COURS_present', nature: 'cours', codeCours: '601-FIC-01' }] };
        const win = {};
        const globaux = { db: dbBanc(store, []), genererIdUnique: (p) => p + 'neuf', trouverDoublonNaturel: () => null, cleNaturelleCours: () => null };
        chargerScript('js/entites/cours-entite.js', globaux, win);
        const fiche = await win.CoursEntite.creer({ nature: 'service', nomCours: 'Service retrouvé', typeService: 'centre-aide' }, { idRetrouve: COURS });
        expect(fiche).toMatchObject({ id: COURS, nature: 'service', nomCours: 'Service retrouvé', typeService: 'centre-aide' });
        expect(store.cours.map(c => c.id)).toEqual(['COURS_present', COURS]);
        expect(await win.CoursEntite.creer({ nature: 'service', nomCours: 'Encore' }, { idRetrouve: COURS })).toBe(null);
        expect(await win.CoursEntite.creer({ nature: 'cours', nomCours: 'Pas un service' }, { idRetrouve: 'COURS_x' })).toBe(null);
        expect(store.cours.length).toBe(2);
    });
});

describe('S2 · supprimer un service qui a des dossiers est refusé', () => {
    function monterCours(aide) {
        const store = { cours: [{ id: COURS, nature: 'service', nomCours: 'Service fictif' }] };
        const vus = [];
        const win = { DossiersService: { lire: () => ({}), compterDuService: () => aide } };
        chargerScript('js/cours.js', {
            db: { get: async (k, d) => (k in store ? store[k] : d), getSync: (k, d) => (k in store ? store[k] : d), set: async (k, v) => { store[k] = v; },
                setSync: (k, v) => { store[k] = v; }, keys: async () => Object.keys(store), remove: async () => {}, modifier: async () => undefined },
            localStorage: {}, echapperHtml: (x) => String(x), confirm: () => true,
            notifications: { succes() {}, erreur() {}, info() {}, warning() {} },
            uiDialogues: { informer: (o) => vus.push(o) }
        }, win);
        return { win, store, vus };
    }

    it('le recensement compte les dossiers et les rencontres, et la suppression est refusée avec leur compte', async () => {
        const m = monterCours({ dossiers: 3, rencontres: 2 });
        expect((await m.win.recenserDependancesCours(COURS)).dossiersAide).toEqual({ dossiers: 3, rencontres: 2 });
        expect(await m.win.supprimerFicheCoursAvecGarde(COURS)).toBe(false);
        expect(m.store.cours.length).toBe(1);
        expect(m.vus.length).toBe(1);
        expect(m.vus[0].message).toContain('dossiers d\'aide : 3');
        expect(m.vus[0].message).toContain('rencontres ponctuelles : 2');
    });

    it('témoin : un service qui ne porte rien se supprime comme avant', async () => {
        const m = monterCours({ dossiers: 0, rencontres: 0 });
        expect(await m.win.supprimerFicheCoursAvecGarde(COURS)).toBe(true);
        expect(m.store.cours).toEqual([]);
    });
});

describe('O2 · la ligne des dossiers d\'un service supprimé', () => {
    it('dit le compte, au singulier et au pluriel', () => {
        const win = {};
        chargerScript('js/rencontres.js', { db: { getSync: () => [] }, echapperHtml: (x) => String(x) }, win);
        expect(win.direServiceSansFiche({ dossiers: 3, rencontres: 0 })).toBe('3 dossiers d’un service supprimé');
        expect(win.direServiceSansFiche({ dossiers: 1, rencontres: 2 })).toBe('1 dossier et 2 rencontres ponctuelles d’un service supprimé');
        expect(win.direServiceSansFiche({ dossiers: 0, rencontres: 1 })).toBe('1 rencontre ponctuelle d’un service supprimé');
    });
});
