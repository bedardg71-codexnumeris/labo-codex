/**
 * BANC (14 déc. 2026) — LE SERVICE D'ORTHOPÉDAGOGIE FICTIF DE LA DÉMO.
 *
 * Demande de Grégoire (14 déc. 2026) : un service d'orthopédagogie déjà rempli dans la démo, pour essayer le service,
 * ses codes et le relevé d'une copie, et suivre le développement de cette partie. Contenu validé : une échelle à quatre
 * niveaux, trois processus, six codes au seuil de 30 mots par erreur ; quatre élèves fictifs distincts du groupe
 * d'enseignement : un dossier riche, un dossier dont un épisode est fermé puis un nouveau ouvert, un dossier avec une
 * intervention terminée et une en cours, un dossier neuf.
 *
 * Modules RÉELS : pack-demo-10.js, demo-namespace.js, dossiers-service.js et les modules de cibles.
 *   S1  le pack : le cours du service est dans `listeCours` (nature « service ») ; ses élèves portent son id ; leurs DA
 *       ne croisent aucun autre DA de la démo ;
 *   S2  une démo neuve : le service arrive entier dans `demo_*` (groupe-cours, élèves, `demo_dossiersService`) ; rien
 *       ne s'écrit hors de `demo_*` ;
 *   S3  le stock se lit par le VRAI magasin, tel que l'écran le lit : les quatre dossiers et leur situation, le dernier
 *       niveau, les relevés et leur diagnostic ; un geste y écrit (le stock est lisible et à la bonne version) ;
 *   S4  une démo déjà installée sans le service le reçoit, sans rien réécrire ; un stock de dossiers déjà là garde ses
 *       services ; un second chargement n'écrit plus rien ; un stock illisible n'est pas touché.
 *
 * BREAK-TESTS (14 déc. 2026), chacun rouge puis remis à l'identique :
 *   BT1. l'appel `verserServiceOrthoSiAbsent` retiré d'`initialiserDemoNamespace` → S4 rouge (2 essais sur 3).
 *   BT2. `demo_dossiersService` non écrit par `peuplerNamespace` → S2 et S3 rouges.
 *   BT3. la garde « le service déjà dans le stock » retirée → S4 (le service retouché est réécrit) rouge.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const PACK = chargerScript('js/pack-demo-10.js').PACK_DEMARRAGE;
const BLOC = PACK.serviceOrthopedagogie;
const SVC = BLOC.groupeCours.coursId;

function magasin(initial, versionInstallee) {
    const store = clone(initial || {});
    const ecrites = [];
    const db = {
        getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)),
        setSync: (k, v) => { ecrites.push(k); store[k] = clone(v); },
        removeSync: (k) => { delete store[k]; },
        keys: async () => Object.keys(store)
    };
    const localStorage = { getItem: (k) => (k === 'demo-version-installee' ? versionInstallee : null), setItem: () => {} };
    return { store, ecrites, db, localStorage };
}

async function demoNeuve(pack = PACK) {
    const m = magasin({}, null);
    const win = chargerScript('js/demo-namespace.js', { db: m.db, PACK_DEMARRAGE: pack, localStorage: m.localStorage });
    await win.reinstallerDemoDuPack();
    return m;
}

/** Le pack d'avant le service : ni bloc, ni son cours. */
function packDAvant() {
    const p = clone(PACK);
    delete p.serviceOrthopedagogie;
    p.listeCours = p.listeCours.filter(c => c.id !== SVC);
    return p;
}

async function chargerLaDemo(storeInitial) {
    const m = magasin(storeInitial, PACK._metadata.version);
    const win = chargerScript('js/demo-namespace.js', { db: m.db, PACK_DEMARRAGE: PACK, localStorage: m.localStorage });
    await win.initialiserDemoNamespace();
    return m;
}

/** Le vrai magasin des dossiers, en mode démo, sur le stock donné. */
function dossiers(store) {
    const journal = [];
    const db = dbBanc(store, journal);
    const win = { estEnModeDemo: () => true };
    const globaux = { db, cle: (k) => 'demo_' + k, ...fonctionsDeLEchelle() };
    for (const f of ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js', 'js/orthopedagogie/dossiers-service.js']) chargerScript(f, globaux, win);
    return { DS: win.DossiersService, store, journal };
}

describe('S1 · le pack', () => {
    it('le cours du service est dans listeCours, de nature « service » ; ses élèves portent son id', () => {
        const cours = PACK.listeCours.find(c => c.id === SVC);
        expect(cours).toBeTruthy();
        expect(cours.nature).toBe('service');
        expect(cours.typeService).toBeUndefined();   // sans type : un service adapté, d'orthopédagogie
        expect(BLOC.groupeEtudiants).toHaveLength(4);
        expect(BLOC.groupeEtudiants.every(e => e.coursId === SVC && e.groupe === BLOC.groupeCours.groupeNum)).toBe(true);
    });
    it('les DA du service ne croisent aucun autre DA de la démo ; chaque dossier a son élève', () => {
        const autres = new Set(PACK.groupeEtudiants.concat(PACK.groupeParStandards.groupeEtudiants).map(e => String(e.da)));
        expect(BLOC.groupeEtudiants.some(e => autres.has(String(e.da)))).toBe(false);
        const das = BLOC.groupeEtudiants.map(e => e.da).sort();
        expect(BLOC.dossiersService.services[SVC].dossiers.map(d => d.da).sort()).toEqual(das);
    });
});

describe('S2 · une démo neuve reçoit le service entier', () => {
    it('groupe-cours, élèves et dossiers dans demo_* ; rien hors de demo_*', async () => {
        const m = await demoNeuve();
        expect(m.ecrites.every(k => k.indexOf('demo_') === 0)).toBe(true);
        const gc = m.store.demo_groupesCours.find(g => g.id === BLOC.groupeCours.id);
        expect(gc).toMatchObject({ coursId: SVC, trimestreId: 'demo', horaireId: null, isDemo: true });
        expect(m.store.demo_groupesCours.map(g => g.id)).toEqual(['GC_DEMO', 'GC_DEMO_STD', 'GC_DEMO_ORTHO']);
        expect(m.store.demo_listeCours.find(c => c.id === SVC)).toMatchObject({ nature: 'service', isDemo: true });
        expect(m.store.demo_groupeEtudiants.filter(e => e.coursId === SVC)).toHaveLength(4);
        expect(m.store.demo_dossiersService).toEqual(BLOC.dossiersService);
    });
});

describe('S3 · le stock se lit par le vrai magasin', () => {
    async function lu() {
        const m = await demoNeuve();
        const d = dossiers(m.store);
        const service = d.DS.lireService(SVC);
        const parPrenom = (p) => service.dossiers.find(x => x.prenom === p);
        return { ...d, service, parPrenom };
    }

    it('lisible, version 2 ; échelle à quatre niveaux, trois processus, six codes, seuil 30', async () => {
        const { DS, store, service } = await lu();
        expect(DS.etatDuStock(store.demo_dossiersService)).toBe('lisible');
        expect(store.demo_dossiersService.version).toBe(DS.VERSION);
        expect(DS.echelleDuService(service).niveaux.map(n => n.code)).toEqual(['1', '2', '3', '4']);
        expect(DS.motifsRefusNiveaux(DS.echelleDuService(service).niveaux, DS.codesInscrits(service))).toEqual([]);
        expect(DS.processusDe(service).map(c => c.etiquette)).toEqual(['Planifier son texte', 'Réviser son texte', 'Orthographe grammaticale']);
        expect(DS.codesDuService(service).map(c => c.code)).toEqual(['ACC', 'CONJ', 'SYN', 'USA', 'VOC', 'PON']);
        expect(DS.motifsRefusCodes(DS.codesDuService(service), service)).toEqual([]);
        expect(DS.seuilDuService(service)).toBe(30);
    });

    it('le dossier riche : six séances, le dernier niveau, deux relevés dont le rapport s\'améliore', async () => {
        const { DS, service, parPrenom } = await lu();
        const loutre = parPrenom('Loutre');
        const r = DS.relireDossier(service, loutre.id);
        expect(r.seances).toBe(6);
        const ogram = r.processus.find(p => p.cible.id === 'PROC_DEMO_OGRAM');
        expect(ogram.niveau.code).toBe('3');
        expect(ogram.traces).toHaveLength(3);
        expect(r.processus.every(p => p.motif === null)).toBe(true);
        const releves = DS.relevesDuDossier(service, loutre.id);
        expect(releves).toHaveLength(2);
        const [recent, ancien] = releves.map(x => x.diagnostic);
        expect(ancien.erreurs).toBe(19);
        expect(recent.erreurs).toBe(11);
        expect(recent.motsParErreur).toBeGreaterThan(ancien.motsParErreur);
    });

    it('un épisode fermé puis un nouveau ; une intervention terminée et une en cours ; un dossier neuf', async () => {
        const { DS, service, parPrenom } = await lu();
        const hibou = DS.relireDossier(service, parPrenom('Hibou').id);
        expect(hibou.episodes.map(e => e.enCours)).toEqual([true, false]);
        expect(hibou.episodes[1].episode.fin).toBe('2025-04-28');

        const renard = DS.relireDossier(service, parPrenom('Renard').id);
        const ints = renard.episodes[0].interventions.map(x => x.intervention);
        expect(ints.map(i => i.fin === null)).toEqual([true, false]);
        expect(renard.episodes[0].observationsSansSeance).toHaveLength(1);
        expect(DS.besoinsDeLIntervention(service, ints[0]).map(c => c.id)).toEqual(['PROC_DEMO_OGRAM']);

        const libellule = DS.relireDossier(service, parPrenom('Libellule').id);
        expect(libellule.seances).toBe(0);
        expect(libellule.episodes).toHaveLength(1);
        expect(libellule.episodes[0].enCours).toBe(true);
        expect(DS.banqueInterventions(service)).toHaveLength(4);
    });

    it('un geste y écrit : une séance au dossier neuf, puis un relevé ; le reste du stock ne change pas', async () => {
        const { DS, store, parPrenom } = await lu();
        const avant = clone(store.demo_dossiersService.services[SVC].dossiers.filter(d => d.prenom !== 'Libellule'));
        const id = parPrenom('Libellule').id;
        const s = await DS.inscrireSeance(SVC, id, { date: '2025-12-01', description: 'Première rencontre (essai du banc).' });
        expect(s.ok).toBe(true);
        const r = await DS.releverCopie(SVC, { dossierId: id, date: '2025-12-01', mots: 300, comptes: {} });
        expect(r.ok).toBe(true);
        expect(store.demo_dossiersService.services[SVC].dossiers.filter(d => d.prenom !== 'Libellule')).toEqual(avant);
        expect(store.dossiersService).toBeUndefined();   // jamais la clé réelle
    });
});

describe('S4 · une démo déjà installée sans le service', () => {
    it('le reçoit, sans rien réécrire de ce qui y est ; un second chargement n\'écrit rien', async () => {
        const d = await demoNeuve(packDAvant());
        const s = d.store;
        s.demo_groupeEtudiants[0].nom = 'Retouché dans la démo';
        s.demo_dossiersService = { format: 'dossiers-service', version: 2, services: { COURS_MONTE: { coursId: 'COURS_MONTE', dossiers: [{ id: 'DOS_X' }] } } };
        const avant = clone(s);

        const m = await chargerLaDemo(s);
        Object.keys(avant).forEach(k => {
            if (Array.isArray(avant[k])) avant[k].forEach(item => expect(m.store[k]).toContainEqual(item));
        });
        expect(m.ecrites.every(k => k.indexOf('demo_') === 0)).toBe(true);
        expect(m.store.demo_groupesCours.some(g => g.id === 'GC_DEMO_ORTHO')).toBe(true);
        expect(m.store.demo_listeCours.some(c => c.id === SVC)).toBe(true);
        expect(m.store.demo_groupeEtudiants.filter(e => e.coursId === SVC)).toHaveLength(4);
        expect(m.store.demo_dossiersService.services.COURS_MONTE).toEqual(avant.demo_dossiersService.services.COURS_MONTE);
        expect(m.store.demo_dossiersService.services[SVC]).toEqual(BLOC.dossiersService.services[SVC]);

        const encore = await chargerLaDemo(m.store);
        expect(encore.ecrites).toEqual([]);
    });

    it('le service déjà dans le stock (retouché) n\'est pas réécrit ; un stock illisible n\'est pas touché', async () => {
        const d = await demoNeuve(packDAvant());
        d.store.demo_dossiersService = { format: 'dossiers-service', version: 2, services: { [SVC]: { coursId: SVC, retouche: true } } };
        const m = await chargerLaDemo(d.store);
        expect(m.store.demo_dossiersService.services[SVC]).toEqual({ coursId: SVC, retouche: true });

        const d2 = await demoNeuve(packDAvant());
        d2.store.demo_dossiersService = 'illisible';
        const m2 = await chargerLaDemo(d2.store);
        expect(m2.store.demo_dossiersService).toBe('illisible');
        expect(m2.ecrites).not.toContain('demo_dossiersService');
    });

    it('une démo ouverte au chargement : le cours du service rejoint aussi `cours`', async () => {
        const d = await demoNeuve(packDAvant());
        d.store['demo-actif'] = 'true';
        d.store.cours = [{ id: 'COURS_REEL', nomCours: 'Un vrai cours' }];
        const m = await chargerLaDemo(d.store);
        expect(m.store.cours.map(c => c.id)).toEqual(['COURS_REEL', SVC]);
    });
});
