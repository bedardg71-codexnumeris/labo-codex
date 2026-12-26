/**
 * BANC (23 déc. 2026) — DES DOSSIERS D'AIDE QU'ON PEUT CORRIGER, LOT A (1.290 ; BACKLOG #1343, pts 3, 6, 7 et 10).
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-22-dossiers-d-aide.md. Décision de Grégoire (22 déc. 2026, 21 h 53) : une
 * séance se corrige sur place ; retirée, elle reste au dossier, barrée, et peut être reprise. Textes : plans de travail/
 * TEXTES-2026-12-23-dossiers-d-aide.md.
 *
 * Sur les modules RÉELS (`dossiers-service.js`, `vue-orthopedagogie.js`, `accueil-ortho.js`, les deux bilans) :
 *   C1  corriger une séance : texte, date et intervention changent, `id` et `horodatage` restent, `modifieeLe` est posé ;
 *       ses observations et ses relevés suivent sa date dans la même écriture ; le dernier niveau peut changer ;
 *   C2  les refus : date hors de l'épisode (si elle change), épisode fermé, séance retirée, intervention d'un autre épisode ;
 *   R1  retirer puis reprendre : TOUS les comptes baissent puis reviennent à l'identique (liste, relecture, dernier niveau,
 *       relevés, fermeture, accueil, bilan individuel, bilan collectif) ; rien n'est réécrit des observations ;
 *   R2  `codesInscrits` voit encore le niveau d'une séance retirée ;
 *   B1  corriger le besoin d'une intervention ; P1 retirer un processus jamais employé, refuser celui qui sert, avec le compte ;
 *   M1  le masque des noms : pur, mots entiers, accents, les plus longs d'abord, rencontres nommées ; sans la fonction de
 *       remplacement, tout le texte est caché ;
 *   V1  la vue : corriger, retirer, reprendre à l'écran ; V2 en mode anonymisé, aucun vrai nom dans le HTML ni dans les
 *       bilans copiés, « Corriger » est fermé et RIEN d'anonymisé n'arrive dans la base ;
 *   T1  témoin : un stock d'avant se lit et se rend sans rien écrire, et aucun champ neuf n'y paraît ;
 *   D1  en démonstration, tout va à `demo_dossiersService`.
 *
 * Élèves, besoins et interventions fictifs. BREAK-TEST : journal au rapport (/mnt/project-files/plan-1.290/RAPPORT-2026-12-23-dossiers-d-aide.md, copié dans plans de travail/).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';
import { vraieRemplacerPrenomEntier } from './_helpers/remplacer-prenom.js';

// L'accueil du service montre la semaine de cours, du lundi au vendredi : une séance d'un samedi n'y a pas de pastille. Sans
// jour fixe, R1 rougissait chaque fin de semaine (vu le 26 déc. 2026). Seule la date est figée, un mercredi à midi.
const MERCREDI = new Date(2026, 11, 23, 12, 0, 0);
vi.useFakeTimers({ toFake: ['Date'], now: MERCREDI });
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: MERCREDI }); });
afterEach(() => { vi.useRealTimers(); });

const COURS = 'COURS_service_fictif';
const iso = (d) => { const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const jour = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const AUJOURDHUI = jour(0);
const A26 = { trimestreId: 'a2026', finDe: () => '' };
const ZOE = { da: '9000001', nom: 'Tremblay-Fictif', prenom: 'Zoé' };
const clone = (x) => JSON.parse(JSON.stringify(x));

function monter({ demo = false } = {}) {
    const store = {};
    const journal = [];
    const win = { estEnModeDemo: () => demo };
    const globaux = { db: dbBanc(store, journal), cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), ...fonctionsDeLEchelle() };
    for (const f of ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js', 'js/orthopedagogie/dossiers-service.js',
        'js/orthopedagogie/accueil-ortho.js', 'js/orthopedagogie/bilan-centre-aide.js', 'js/orthopedagogie/bilan-individuel.js']) chargerScript(f, globaux, win);
    return { win, DS: win.DossiersService, store, journal, globaux };
}
const range = (m) => m.DS.lireService(COURS);
const figer = (m) => JSON.stringify(m.store.dossiersService);
/** Le stock sans les dates de modification (seules à bouger quand un geste est défait). */
const sansDates = (m) => JSON.stringify(m.store.dossiersService, (k, v) => (k === 'dateModification' ? undefined : v));

/**
 * Le dossier de Zoé : un processus à un critère, une grille d'un code, deux séances (S1 aujourd'hui, avec un niveau « M » et
 * un relevé ; S0 hier, avec un niveau « D »), une intervention.
 */
async function depart(m, calage) {
    const { DS } = m;
    const dossier = (await DS.ouvrirDossier(COURS, ZOE, calage)).dossier;
    const p = (await DS.enregistrerProcessus(COURS, { etiquette: 'Réviser son texte (fictif)', criteres: 'Relit à voix haute' })).processus;
    const libre = (await DS.enregistrerProcessus(COURS, { etiquette: 'Jamais employé (fictif)', criteres: '' })).processus;
    const niveaux = DS.echelleDuService(range(m)).niveaux.map(n => n.code);
    const i = (await DS.ajouterIntervention(COURS, dossier.id, { nom: 'Atelier (fictif)', besoin: 'Relire seule (fictif).', debut: AUJOURDHUI, fin: '' }, calage)).intervention;
    const s0 = (await DS.inscrireSeance(COURS, dossier.id, { date: AUJOURDHUI, description: 'Hier, en fait (fictif).' }, calage)).seance;
    const s1 = (await DS.inscrireSeance(COURS, dossier.id, { date: AUJOURDHUI, description: 'Zoé relit son texte (fictif).', interventionId: i.id }, calage)).seance;
    const bas = niveaux[0], haut = niveaux[niveaux.length - 1];
    await DS.inscrireObservation(COURS, { dossierId: dossier.id, cibleId: p.id, niveau: bas, noteBreve: 'Zoé hésite (fictif).', reponses: {}, date: AUJOURDHUI, seanceId: s0.id }, calage);
    await DS.inscrireObservation(COURS, { dossierId: dossier.id, cibleId: p.id, niveau: haut, noteBreve: '', reponses: {}, date: AUJOURDHUI, seanceId: s1.id }, calage);
    // Deux observations du même jour se départagent par leur moment d'écriture : celle de S0 est vieillie (geste de banc, sur le
    // stock), pour que « la plus récente » ne dépende pas de la milliseconde.
    m.store[m.DS.cleStock()].services[COURS].observations.find(o => o.seanceId === s0.id).horodatage = '2026-01-01T00:00:00.000Z';
    return { dossier, p, libre, i, s0, s1, bas, haut };
}
const seanceRangee = (m, id) => m.DS.seancesDuDossier(m.store.dossiersService.services[COURS].dossiers[0]).find(x => x.seance.id === id).seance;
const observationsDe = (m, seanceId) => m.store.dossiersService.services[COURS].observations.filter(o => o.type === 'inscription' && o.seanceId === seanceId);
const niveauRetenu = (m, s) => { const l = m.DS.relireDossier(range(m), s.dossier.id).processus.find(x => x.cible.id === s.p.id); return l.niveau ? l.niveau.code : null; };

function monterVue(m, { typeService, trimestreId, anonyme, presse, eleves = [] } = {}) {
    const dom = new JSDOM('<body><div id="hote"></div></body>');
    const hote = dom.window.document.getElementById('hote');
    m.win.echapperHtml = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    m.win.dateEnLettres = Object.assign((d) => d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate(), { jourEnLettres: (n) => String(n) });
    m.win.scrollTo = () => {};
    m.win._remplacerPrenomEntier = vraieRemplacerPrenomEntier();
    chargerScript('js/orthopedagogie/vue-orthopedagogie.js', { ...m.globaux, navigator: presse === undefined ? {} : { clipboard: presse } }, m.win);
    const etat = { anonyme: !!anonyme };
    m.win.VueOrthopedagogie.afficherDans(hote, { service: () => ({ coursId: COURS, nom: 'Service (fictif)', eleves, typeService, trimestreId: trimestreId || null,
        nomDuTrimestre: trimestreId ? 'Automne 2026' : '', finDuTrimestre: () => '' }), anonyme: () => etat.anonyme });
    return { hote, etat, V: m.win.VueOrthopedagogie, q: (sel) => hote.querySelector(sel), tous: (sel) => Array.from(hote.querySelectorAll(sel)) };
}

/* ================================================================ C1 */
describe('C1 · corriger une séance sur place', () => {
    it('le texte, la date et l\'intervention changent ; `id` et `horodatage` restent ; `modifieeLe` est posé ; l\'ancien texte n\'est gardé nulle part', async () => {
        const m = monter();
        const s = await depart(m);
        const avant = clone(seanceRangee(m, s.s0.id));
        const r = await m.DS.corrigerSeance(COURS, s.dossier.id, s.s0.id, { date: AUJOURDHUI, description: '  Texte corrigé (fictif).  ', interventionId: s.i.id });
        expect(r.ok).toBe(true);
        expect(r.suivies).toBe(0);
        const apres = seanceRangee(m, s.s0.id);
        expect(apres.id).toBe(avant.id);
        expect(apres.horodatage).toBe(avant.horodatage);
        expect(apres.description).toBe('Texte corrigé (fictif).');
        expect(apres.interventionId).toBe(s.i.id);
        expect(typeof apres.modifieeLe).toBe('string');
        expect(Object.keys(apres).sort()).toEqual(['date', 'description', 'horodatage', 'id', 'interventionId', 'modifieeLe']);
        expect(figer(m)).not.toContain('Hier, en fait');
        expect(m.store.dossiersService.version).toBe(2);   // champs facultatifs : la version ne monte pas
    });
    it('la date change : les observations et les relevés de la séance la suivent dans la MÊME écriture, et le dernier niveau peut changer', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.enregistrerCodes(COURS, [{ code: 'O', nom: 'Orthographe (fictif)' }]);
        const codeId = m.DS.codesDuService(range(m))[0].id;
        await m.DS.releverCopie(COURS, { dossierId: s.dossier.id, seanceId: s.s0.id, mots: 120, comptes: { [codeId]: 3 } });
        // L'épisode commence aujourd'hui : on le fait commencer plus tôt pour avoir de la place (geste de banc, sur le stock).
        m.store.dossiersService.services[COURS].dossiers[0].episodes[0].debut = jour(-10);
        expect(niveauRetenu(m, s)).toBe(s.haut);   // même date : la plus récente inscrite l'emporte
        const n = m.journal.length;
        const r = await m.DS.corrigerSeance(COURS, s.dossier.id, s.s1.id, { date: jour(-3), description: 'Zoé relit son texte (fictif).', interventionId: s.i.id });
        expect(r).toMatchObject({ ok: true, suivies: 1 });
        expect(m.journal.length).toBe(n + 1);      // UNE écriture
        expect(observationsDe(m, s.s1.id).map(o => o.date)).toEqual([jour(-3)]);
        expect(observationsDe(m, s.s0.id).map(o => o.date)).toEqual([AUJOURDHUI]);   // l'autre séance n'est pas touchée
        expect(niveauRetenu(m, s)).toBe(s.bas);    // S1 est maintenant plus ancienne : le dernier niveau est celui de S0
        const r2 = await m.DS.corrigerSeance(COURS, s.dossier.id, s.s0.id, { date: jour(-5), description: 'Hier, en fait (fictif).' });
        expect(r2.suivies).toBe(2);                // son observation ET son relevé
        expect(m.DS.relevesDuService(range(m))[0].date).toBe(jour(-5));
        expect(seanceRangee(m, s.s0.id).interventionId).toBe(null);
    });
});

/* ================================================================ C2 */
describe('C2 · les refus d\'une correction', () => {
    it('une date hors de l\'épisode est refusée, et rien n\'est écrit ; une date inchangée ne l\'est jamais', async () => {
        const m = monter();
        const s = await depart(m);
        const fige = figer(m);
        const r = await m.DS.corrigerSeance(COURS, s.dossier.id, s.s0.id, { date: jour(-1), description: 'Hier.' }, null, (d) => 'le ' + d);
        expect(r.ok).toBe(false);
        expect(r.motif).toBe(m.DS.MOTIFS.SEANCE_AVANT_EPISODE('le ' + AUJOURDHUI));
        expect(figer(m)).toBe(fige);
        // Pure : après la fin d'un épisode fermé ; une séance déjà hors bornes garde sa date quand seul le texte change.
        const ep = { debut: '2026-09-01', fin: '2026-10-01' };
        expect(m.DS.motifsRefusCorrectionSeance(ep, { date: '2026-09-10' }, { date: '2026-10-02', description: 'x' })).toEqual([m.DS.MOTIFS.SEANCE_APRES_EPISODE('2026-10-01')]);
        expect(m.DS.motifsRefusCorrectionSeance(ep, { date: '2026-08-15' }, { date: '2026-08-15', description: 'x' })).toEqual([]);
        expect(m.DS.motifsRefusCorrectionSeance(ep, { date: '2026-09-10' }, { date: '2026-10-01', description: 'x' })).toEqual([]);
        expect(m.DS.motifsRefusCorrectionSeance(ep, { date: '2026-09-10' }, { date: '2026-09-11', description: ' ' })).toEqual([m.DS.MOTIFS.SEANCE_VIDE]);
        expect((await m.DS.corrigerSeance(COURS, s.dossier.id, s.s0.id, { date: 'demain', description: 'x' })).motif).toBe(m.DS.MOTIFS.DATE);
        expect((await m.DS.corrigerSeance(COURS, s.dossier.id, 'SEA_inconnue', { date: AUJOURDHUI, description: 'x' })).motif).toBe(m.DS.MOTIFS.SEANCE_INTROUVABLE);
        expect(figer(m)).toBe(fige);
    });
    it('un épisode fermé reste en lecture : corriger, retirer et reprendre y sont refusés ; rouvert, on corrige', async () => {
        const m = monter();
        const s = await depart(m);
        const episodeId = s.dossier.episodes[0].id;
        await m.DS.fermerEpisode(COURS, s.dossier.id, episodeId, AUJOURDHUI);
        const fige = figer(m);
        const saisie = { date: AUJOURDHUI, description: 'Corrigé (fictif).' };
        expect((await m.DS.corrigerSeance(COURS, s.dossier.id, s.s0.id, saisie)).motif).toBe(m.DS.MOTIFS.EPISODE_EN_LECTURE);
        expect((await m.DS.retirerSeance(COURS, s.dossier.id, s.s0.id)).motif).toBe(m.DS.MOTIFS.EPISODE_EN_LECTURE);
        expect(figer(m)).toBe(fige);
        await m.DS.rouvrirEpisode(COURS, s.dossier.id, episodeId);
        expect((await m.DS.corrigerSeance(COURS, s.dossier.id, s.s0.id, saisie)).ok).toBe(true);
    });
    it('une séance retirée ne se corrige ni ne se rattache : on la reprend d\'abord ; une intervention d\'un autre épisode est refusée', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.retirerSeance(COURS, s.dossier.id, s.s0.id);
        expect((await m.DS.corrigerSeance(COURS, s.dossier.id, s.s0.id, { date: AUJOURDHUI, description: 'x' })).motif).toBe(m.DS.MOTIFS.SEANCE_RETIREE);
        expect((await m.DS.rattacherSeance(COURS, s.dossier.id, s.s0.id, s.i.id)).motif).toBe(m.DS.MOTIFS.SEANCE_RETIREE);
        expect((await m.DS.retirerSeance(COURS, s.dossier.id, s.s0.id)).motif).toBe(m.DS.MOTIFS.SEANCE_DEJA_RETIREE);
        expect((await m.DS.reprendreSeance(COURS, s.dossier.id, s.s1.id)).motif).toBe(m.DS.MOTIFS.SEANCE_PAS_RETIREE);
        expect((await m.DS.corrigerSeance(COURS, s.dossier.id, s.s1.id, { date: AUJOURDHUI, description: 'x', interventionId: 'INT_ailleurs' })).motif).toBe(m.DS.MOTIFS.INTERVENTION_AUTRE_EPISODE);
        // On n'inscrit ni observation ni relevé dans une séance retirée.
        expect((await m.DS.inscrireObservation(COURS, { dossierId: s.dossier.id, cibleId: s.p.id, niveau: s.bas, reponses: {}, date: AUJOURDHUI, seanceId: s.s0.id })).motif).toBe(m.DS.MOTIFS.SEANCE_INTROUVABLE);
    });
});

/* ================================================================ R1, R2 */
describe('R1 · retirer puis reprendre : tout ce qui compte baisse, puis revient à l\'identique', () => {
    /** Tout ce qui se compte des séances, en un objet comparable. */
    function comptes(m, s, calage) {
        const { DS, win } = m;
        const service = range(m);
        const dossier = service.dossiers[0];
        const lu = DS.relireDossier(service, dossier.id, calage ? calage.trimestreId : null);
        const episode = lu.episodes[0];
        const bilan = win.BilanIndividuel.calculer(service, dossier.id, episode.episode.id, calage ? calage.trimestreId : null);
        const accueil = win.AccueilOrtho.construire({}, service, { esc: (t) => String(t), nom: () => 'ÉLÈVE', aujourdhui: new Date(), centreAide: !!calage, trimestreId: calage ? calage.trimestreId : null });
        return {
            actives: DS.seancesActives(dossier).length,
            relues: lu.seances,
            derniere: DS.derniereSeanceDe(dossier.episodes[0]),
            niveau: lu.processus.find(x => x.cible.id === s.p.id).niveau ? lu.processus.find(x => x.cible.id === s.p.id).niveau.code : null,
            relevesQuiComptent: DS.relevesDuDossier(service, dossier.id).filter(x => !x.annule && !x.retire).length,
            bilanSeances: bilan.seances.length,
            bilanNiveau: bilan.niveaux[0].niveau,
            bilanRemarques: bilan.remarques.length,
            bilanParIntervention: bilan.interventions[0].seances,
            collectif: calage ? win.BilanCentreAide.calculer(service, calage.trimestreId).seances : null,
            pastilles: (accueil.match(/auj-pill(?!--vide)[^"]*">ÉLÈVE/g) || []).length,
            aujourdhui: (accueil.match(/auj-ligne-titre">ÉLÈVE/g) || []).length
        };
    }
    for (const [nom, calage] of [['services adaptés', undefined], ['centre d\'aide', A26]]) {
        it(nom + ' : la séance retirée reste au dossier, marquée, mais ne compte plus nulle part ; reprise, tout revient', async () => {
            const m = monter();
            const s = await depart(m, calage);
            await m.DS.enregistrerCodes(COURS, [{ code: 'O', nom: 'Orthographe (fictif)' }]);
            await m.DS.releverCopie(COURS, { dossierId: s.dossier.id, seanceId: s.s1.id, mots: 100, comptes: { [m.DS.codesDuService(range(m))[0].id]: 2 } });
            const avant = comptes(m, s, calage);
            const stockAvant = sansDates(m);
            expect(avant).toMatchObject({ actives: 2, relues: 2, niveau: s.haut, relevesQuiComptent: 1, bilanSeances: 2, bilanParIntervention: 1, pastilles: 2 });
            const observationsAvant = JSON.stringify(m.store.dossiersService.services[COURS].observations);

            expect((await m.DS.retirerSeance(COURS, s.dossier.id, s.s1.id, calage)).ok).toBe(true);
            const pendant = comptes(m, s, calage);
            expect(pendant).toMatchObject({ actives: 1, relues: 1, niveau: s.bas, relevesQuiComptent: 0, bilanSeances: 1, bilanNiveau: m.DS.nomDuNiveau(m.DS.echelleDuService(range(m)), s.bas),
                bilanParIntervention: 0, pastilles: 1, aujourdhui: 1 });
            if (calage) expect(pendant.collectif).toBe(avant.collectif - 1);
            // Elle RESTE : dans le stock, avec son retrait ; dans la relecture, marquée, avec ses observations ; rien n'est réécrit d'elles.
            expect(seanceRangee(m, s.s1.id).retrait).toEqual({ horodatage: expect.any(String) });
            expect(JSON.stringify(m.store.dossiersService.services[COURS].observations)).toBe(observationsAvant);
            const lu = m.DS.relireDossier(range(m), s.dossier.id, calage ? calage.trimestreId : null);
            const lues = lu.episodes[0].interventions[0].seances.concat(lu.episodes[0].seancesSansIntervention);
            const retiree = lues.find(x => x.seance.id === s.s1.id);
            expect(retiree.retiree).toBe(true);
            expect(retiree.observations.length).toBe(1);
            expect(lues.find(x => x.seance.id === s.s0.id).retiree).toBeUndefined();
            const traces = lu.processus.find(x => x.cible.id === s.p.id).traces;
            expect(traces.length).toBe(2);                                   // les deux traces se lisent encore
            expect(traces.filter(t => t.retiree).map(t => t.inscription.seanceId)).toEqual([s.s1.id]);
            expect(m.DS.relevesDuDossier(range(m), s.dossier.id)[0].retire).toBe(true);

            expect((await m.DS.reprendreSeance(COURS, s.dossier.id, s.s1.id, calage)).ok).toBe(true);
            expect(comptes(m, s, calage)).toEqual(avant);
            expect(sansDates(m)).toBe(stockAvant);                           // le stock même : à l'identique
        });
    }
    it('une séance retirée ne retient plus la fermeture de son épisode', async () => {
        const m = monter();
        const s = await depart(m);
        m.store.dossiersService.services[COURS].dossiers[0].episodes[0].debut = jour(-10);
        await m.DS.corrigerSeance(COURS, s.dossier.id, s.s0.id, { date: jour(-4), description: 'Plus tôt (fictif).' });
        const episodeId = s.dossier.episodes[0].id;
        expect((await m.DS.fermerEpisode(COURS, s.dossier.id, episodeId, jour(-2))).ok).toBe(false);   // S1 est d'aujourd'hui
        await m.DS.retirerSeance(COURS, s.dossier.id, s.s1.id);
        expect((await m.DS.fermerEpisode(COURS, s.dossier.id, episodeId, jour(-2))).ok).toBe(true);
    });
    it('R2 · `codesInscrits` voit encore le niveau d\'une séance retirée : il ne peut pas disparaître de l\'échelle', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.retirerSeance(COURS, s.dossier.id, s.s1.id);
        expect(m.DS.codesInscrits(range(m)).has(String(s.haut).toUpperCase())).toBe(true);
        const sans = m.DS.echelleDuService(range(m)).niveaux.filter(n => n.code !== s.haut).map(n => ({ code: n.code, nom: n.nom }));
        expect((await m.DS.enregistrerEchelle(COURS, sans)).ok).toBe(false);
    });
});

/* ================================================================ B1, P1 */
describe('B1 · corriger le besoin d\'une intervention', () => {
    it('le texte et les processus rattachés changent, avec les refus de l\'ajout ; le nom, les dates et les séances ne changent pas', async () => {
        const m = monter();
        const s = await depart(m);
        const avant = clone(m.DS.interventionsDuDossier(range(m).dossiers[0])[0].intervention);
        expect((await m.DS.corrigerBesoinIntervention(COURS, s.dossier.id, s.i.id, { besoin: '  ', besoinsIds: [] })).motif).toBe(m.DS.MOTIFS.INTERVENTION_SANS_BESOIN);
        expect((await m.DS.corrigerBesoinIntervention(COURS, s.dossier.id, s.i.id, { besoin: 'x', besoinsIds: ['PROC_inconnu'] })).motif).toBe(m.DS.MOTIFS.BESOIN_INTROUVABLE);
        expect((await m.DS.corrigerBesoinIntervention(COURS, s.dossier.id, 'INT_inconnue', { besoin: 'x' })).motif).toBe(m.DS.MOTIFS.INTERVENTION_INTROUVABLE);
        const r = await m.DS.corrigerBesoinIntervention(COURS, s.dossier.id, s.i.id, { besoin: 'Se relire avec un guide (fictif).', besoinsIds: [s.p.id] });
        expect(r.ok).toBe(true);
        const apres = m.DS.interventionsDuDossier(range(m).dossiers[0])[0].intervention;
        expect(apres).toEqual(Object.assign({}, avant, { besoin: 'Se relire avec un guide (fictif).', besoinsIds: [s.p.id] }));
        // Les processus décochés : le champ disparaît (la règle de l'ajout), le texte seul suffit.
        await m.DS.corrigerBesoinIntervention(COURS, s.dossier.id, s.i.id, { besoin: 'Texte seul (fictif).', besoinsIds: [] });
        expect('besoinsIds' in m.DS.interventionsDuDossier(range(m).dossiers[0])[0].intervention).toBe(false);
        expect(seanceRangee(m, s.s1.id).interventionId).toBe(s.i.id);
    });
});

describe('P1 · retirer un processus', () => {
    it('jamais employé, il se retire ; employé (observation, intervention, rencontre), il est refusé avec son compte, et rien n\'est écrit', async () => {
        const m = monter();
        const s = await depart(m, A26);
        expect(m.DS.usageDuProcessus(range(m), s.libre.id)).toEqual({ observations: 0, interventions: 0, total: 0 });
        expect(m.DS.usageDuProcessus(range(m), s.p.id)).toEqual({ observations: 2, interventions: 0, total: 2 });
        const fige = figer(m);
        const refus = await m.DS.retirerProcessus(COURS, s.p.id);
        expect(refus.ok).toBe(false);
        expect(refus.usage).toEqual({ observations: 2, interventions: 0, total: 2 });
        expect(refus.motif).toBe(m.DS.MOTIFS.PROCESSUS_EMPLOYE(refus.usage));
        expect(refus.motif).toContain('2 observations');
        expect(figer(m)).toBe(fige);
        // Une intervention ou une rencontre ponctuelle qui le nomme suffit à le garder.
        await m.DS.corrigerBesoinIntervention(COURS, s.dossier.id, s.i.id, { besoin: '', besoinsIds: [s.libre.id] });
        expect(m.DS.usageDuProcessus(range(m), s.libre.id).interventions).toBe(1);
        expect((await m.DS.retirerProcessus(COURS, s.libre.id)).ok).toBe(false);
        await m.DS.corrigerBesoinIntervention(COURS, s.dossier.id, s.i.id, { besoin: 'Texte (fictif).', besoinsIds: [] });
        await m.DS.inscrireRencontrePonctuelle(COURS, { date: AUJOURDHUI, besoinsIds: [s.libre.id] }, A26);
        expect((await m.DS.retirerProcessus(COURS, s.libre.id)).usage).toMatchObject({ interventions: 1 });
        // Une observation ANNULÉE compte encore : une trace reste une trace.
        const autre = (await m.DS.enregistrerProcessus(COURS, { etiquette: 'Vraiment libre (fictif)', criteres: '' })).processus;
        expect((await m.DS.retirerProcessus(COURS, autre.id)).ok).toBe(true);
        expect(m.DS.processusDe(range(m)).map(c => c.id)).toEqual([s.p.id, s.libre.id]);
        expect((await m.DS.retirerProcessus(COURS, autre.id)).motif).toBe(m.DS.MOTIFS.PROCESSUS_INTROUVABLE);
        // Les observations du processus gardé se lisent toujours.
        expect(m.DS.relireDossier(range(m), s.dossier.id, 'a2026').processus.find(x => x.cible.id === s.p.id).traces.length).toBe(2);
    });
});

/* ================================================================ M1 */
describe('M1 · le masque des noms (pur)', () => {
    const service = { dossiers: [
        { id: 'D1', prenom: 'Marie', nom: 'Roy-Fictif' }, { id: 'D2', prenom: 'Marie-Ève', nom: 'Côté-Fictif' }, { id: 'D3', prenom: 'Éloïse', nom: 'B' }
    ], rencontresPonctuelles: [{ id: 'R1', nom: 'Iris Fictive' }, { id: 'R2', nom: '' }] };
    const o = { pseudonyme: (n) => `Dossier ${n}`, nomMasque: 'Nom masqué', remplacer: vraieRemplacerPrenomEntier() };
    it('prénom, nom et « prénom nom » de chaque dossier deviennent son pseudonyme : mots entiers, accents, sans égard à la casse, les plus longs d\'abord', () => {
        const m = monter();
        const masque = m.DS.masqueDesNoms(service, o);
        expect(masque('Marie-Ève a relu avec marie. MARIE ROY-FICTIF aussi.')).toBe('Dossier 2 a relu avec Dossier 1. Dossier 1 aussi.');
        expect(masque('Éloïse progresse ; Côté-Fictif, Marie-Ève aussi.')).toBe('Dossier 3 progresse ; Dossier 2 aussi.');
        expect(masque('Le mariage de Marielle.')).toBe('Le mariage de Marielle.');     // jamais au milieu d'un mot
        expect(masque('Un B majuscule.')).toBe('Un B majuscule.');                       // un nom d'une lettre n'est pas cherché
        expect(masque('Vu Iris Fictive au passage.')).toBe('Vu Nom masqué au passage.');
        expect(masque('')).toBe('');
        expect(masque(null)).toBe('');
        expect(masque('Son amie Flavie (fictive) l\'aide.')).toBe('Son amie Flavie (fictive) l\'aide.');   // LIMITE dite à l'écran : le nom d'un proche reste
    });
    it('sans la fonction de remplacement, le texte entier est caché : on ne montre pas ce qu\'on ne sait pas filtrer', () => {
        const m = monter();
        expect(m.DS.masqueDesNoms(service, { pseudonyme: o.pseudonyme, nomMasque: 'x' })('Marie a relu.')).toBe('…');
        expect(m.DS.masqueDesNoms({ dossiers: [] }, { pseudonyme: o.pseudonyme, nomMasque: 'x' })('Rien à masquer.')).toBe('Rien à masquer.');
    });
});

/* ================================================================ V1, V2 */
describe('V1 · la vue : corriger, retirer, reprendre', () => {
    it('« Corriger » ouvre le formulaire prérempli ; la correction s\'écrit ; « Retirer » demande un second geste ; la séance retirée est barrée et se reprend', async () => {
        const m = monter();
        const s = await depart(m);
        const v = monterVue(m);
        v.V.relire(s.dossier.id);
        expect(v.q(`[data-seance="${s.s0.id}"] #ortho-corriger-seance-${s.s0.id}`).disabled).toBe(false);
        v.V.ouvrirCorrectionSeance(s.s0.id);
        expect(v.q('#ortho-t-form').textContent).toBe(v.V.MOTS.titreCorrigerSeance);
        expect(v.q('#ortho-seance-description').value).toBe('Hier, en fait (fictif).');
        expect(v.q('#ortho-seance-date').value).toBe(AUJOURDHUI);
        expect(v.q('#ortho-seance-date-aide').textContent).toBe(v.V.MOTS.aideDateSuivie);   // elle a une observation
        expect(v.q('#ortho-seance-avis')).toBe(null);
        v.q('#ortho-seance-description').value = 'Corrigé <b>à l\'écran</b> (fictif).';
        v.q('#ortho-seance-intervention').value = s.i.id;
        await v.V.corrigerSeance();
        expect(v.q('.ortho-succes').textContent).toBe(v.V.MOTS.faitCorrectionSeance);
        expect(seanceRangee(m, s.s0.id)).toMatchObject({ description: 'Corrigé <b>à l\'écran</b> (fictif).', interventionId: s.i.id });
        expect(v.hote.innerHTML).not.toContain('<b>à');                                      // échappé
        // Retirer : un premier geste demande, le second retire.
        v.V.demanderAnnulation('seance-' + s.s0.id);
        expect(v.q(`#ortho-confirmer-seance-${s.s0.id}`).textContent).toBe(v.V.MOTS.retirer);
        expect(seanceRangee(m, s.s0.id).retrait).toBeUndefined();
        v.V.garder();
        expect(v.q(`#ortho-confirmer-seance-${s.s0.id}`)).toBe(null);
        await v.V.retirerSeance(s.s0.id);
        expect(v.q('.ortho-succes').textContent).toBe(v.V.MOTS.faitRetraitSeance);
        const li = v.q(`[data-seance="${s.s0.id}"]`);
        expect(li.className).toContain('ortho-seance-retiree');
        expect(li.querySelector('.ortho-etiquette-annulee').textContent).toBe(v.V.MOTS.retiree);
        expect(li.querySelector('[data-observation]').className).toContain('ortho-trace-annulee');
        expect(li.querySelectorAll('button').length).toBe(1);                                // « Reprendre la séance », rien d'autre
        expect(li.querySelector('button').textContent).toBe(v.V.MOTS.reprendreSeance);
        // La trace d'une séance retirée, dans la liste du processus : barrée, dite « Séance retirée ».
        const trace = v.tous('#ortho-processus [data-ortho-retiree="1"]');
        expect(trace.length).toBe(1);
        expect(trace[0].textContent).toContain(v.V.MOTS.seanceRetiree);
        // La liste des dossiers ne la compte plus.
        v.V.aller('dossiers');
        expect(v.q('#ortho-dossiers-ouverts .ortho-ligne-detail').textContent).toBe(v.V.MOTS.compteSeances(1));
        v.V.relire(s.dossier.id);
        await v.V.reprendreSeance(s.s0.id);
        expect(v.q(`[data-seance="${s.s0.id}"]`).className).not.toContain('ortho-seance-retiree');
        expect(v.q('.ortho-succes').textContent).toBe(v.V.MOTS.faitRepriseSeance);
    });
    it('« Corriger le besoin » et « Retirer » un processus, dans les mots de chaque type', async () => {
        const m = monter();
        const s = await depart(m, A26);
        const v = monterVue(m, { typeService: 'centre-aide', trimestreId: 'a2026' });
        v.V.relire(s.dossier.id);
        expect(v.q(`#ortho-corriger-besoin-${s.i.id}`).textContent).toBe(v.V.MOTS_CENTRE_AIDE.corrigerBesoin);
        v.V.ouvrirCorrectionBesoin(s.i.id);
        expect(v.q('#ortho-t-form').textContent).toBe(v.V.MOTS_CENTRE_AIDE.titreCorrigerBesoin('Atelier (fictif)'));
        expect(v.q('#ortho-intervention-besoin').value).toBe('Relire seule (fictif).');
        v.q(`[data-ortho-besoin="${s.p.id}"]`).checked = true;
        v.q('#ortho-intervention-besoin').value = '';
        await v.V.corrigerBesoin();
        expect(v.q('.ortho-succes').textContent).toBe(v.V.MOTS_CENTRE_AIDE.faitBesoin);
        expect(m.DS.interventionsDuDossier(range(m).dossiers[0])[0].intervention).toMatchObject({ besoin: '', besoinsIds: [s.p.id] });
        v.V.aller('processus');
        v.V.demanderAnnulation('processus-' + s.p.id);
        await v.V.retirerProcessus(s.p.id);
        expect(v.q('.ortho-erreur').textContent).toBe(v.V.MOTS_CENTRE_AIDE.processusEmploye({ observations: 2, interventions: 1 }));
        expect(v.q('.ortho-erreur').textContent).toContain('Ce besoin sert déjà (2 observations, 1 intervention)');
        await v.V.retirerProcessus(s.libre.id);
        expect(v.q('.ortho-succes').textContent).toBe(v.V.MOTS_CENTRE_AIDE.faitRetraitProcessus);
        expect(v.tous('#ortho-liste-processus [data-processus]').length).toBe(1);
    });
});

describe('V2 · le mode anonymisé : filtrer à l\'affichage, ne rien écrire de filtré', () => {
    async function peupler(m, calage) {
        const s = await depart(m, calage);
        await m.DS.corrigerBesoinIntervention(COURS, s.dossier.id, s.i.id, { besoin: 'Zoé doit se relire (fictif).' });
        await m.DS.corrigerNomIntervention(COURS, 'Atelier (fictif)', 'Atelier de Zoé (fictif)');
        return s;
    }
    it('aucun vrai nom dans le HTML du dossier, de l\'accueil, de la banque ni du bilan ; la limite est dite ; la liste du trimestre actif est VIDE', async () => {
        const m = monter();
        const s = await peupler(m, A26);
        await m.DS.inscrireRencontrePonctuelle(COURS, { date: AUJOURDHUI, nom: 'Iris Fictive', intervention: 'Plan avec Tremblay-Fictif' }, A26);
        const v = monterVue(m, { typeService: 'centre-aide', trimestreId: 'a2026', anonyme: true, eleves: [] });   // un dossier d'un autre trimestre : personne sur la liste
        for (const ecran of ['accueil', 'dossiers', 'interventions', 'bilan']) {
            v.V.aller(ecran);
            expect(v.hote.innerHTML, ecran).not.toMatch(/Zoé|Tremblay|Iris/);
            expect(v.q('#ortho-anonyme-limite').textContent, ecran).toBe(v.V.MOTS.anonymeLimite);
        }
        v.V.relire(s.dossier.id);
        v.tous('details').forEach(d => { d.open = true; });
        v.V.rendre();
        expect(v.hote.innerHTML).not.toMatch(/Zoé|Tremblay/);
        expect(v.hote.innerHTML).toContain('Dossier 1 relit son texte (fictif).');
        expect(v.hote.innerHTML).toContain('Dossier 1 hésite (fictif).');
        expect(v.hote.innerHTML).toContain('Atelier de Dossier 1 (fictif)');
        expect(v.hote.innerHTML).toContain('Dossier 1 doit se relire (fictif).');
        // Hors du mode : tout revient, rien n'a été perdu.
        v.etat.anonyme = false;
        v.V.rendre();
        expect(v.hote.innerHTML).toContain('Zoé relit son texte (fictif).');
        expect(v.q('#ortho-anonyme-limite')).toBe(null);
    });
    it('« Corriger » est fermé (séance, besoin, nom de la banque) et RIEN d\'anonymisé n\'arrive dans la base, même par un geste forcé', async () => {
        const m = monter();
        const s = await peupler(m);
        const v = monterVue(m, { anonyme: true });
        v.V.relire(s.dossier.id);
        expect(v.q(`#ortho-corriger-seance-${s.s1.id}`).disabled).toBe(true);
        expect(v.q(`#ortho-corriger-besoin-${s.i.id}`).disabled).toBe(true);
        const fige = figer(m);
        const n = m.journal.length;
        v.V.ouvrirCorrectionSeance(s.s1.id);                 // un geste arrivé autrement que par le bouton
        expect(v.q('#ortho-form-seance')).toBe(null);
        expect(v.q('.ortho-erreur').textContent).toBe(v.V.MOTS.anonymeSansCorrection);
        v.V.ouvrirCorrectionBesoin(s.i.id);
        expect(v.q('#ortho-form-besoin')).toBe(null);
        v.V.aller('interventions');
        expect(v.q('#ortho-corriger-0').disabled).toBe(true);
        v.V.ouvrirNom('n0');
        expect(v.q('#ortho-form-nom')).toBe(null);
        // Un formulaire ouvert AVANT de passer au mode anonymisé ne s'enregistre pas non plus.
        v.etat.anonyme = false;
        v.V.relire(s.dossier.id);
        v.V.ouvrirCorrectionSeance(s.s1.id);
        v.etat.anonyme = true;
        await v.V.corrigerSeance();
        expect(figer(m)).toBe(fige);
        expect(m.journal.length).toBe(n);
        expect(figer(m)).not.toContain('Dossier 1');
        // Retirer et reprendre n'écrivent aucun texte : ils restent offerts.
        await v.V.retirerSeance(s.s1.id);
        expect(seanceRangee(m, s.s1.id).retrait).toBeTruthy();
        expect(figer(m)).not.toContain('Dossier 1');
    });
    it('les bilans copiés sont filtrés ; une suggestion de la banque que le masque changerait n\'est pas offerte', async () => {
        const m = monter();
        const s = await peupler(m, A26);
        const recus = [];
        const v = monterVue(m, { typeService: 'centre-aide', trimestreId: 'a2026', anonyme: true, presse: { writeText: async (t) => { recus.push(t); } } });
        v.V.relire(s.dossier.id);
        await v.V.copierBilanIndividuel(s.dossier.episodes[0].id);
        await v.V.copierBilan();
        expect(recus.length).toBe(2);
        recus.forEach(t => expect(t).not.toMatch(/Zoé|Tremblay/));
        expect(recus[0]).toContain('Dossier 1 relit son texte (fictif).');
        expect(recus[1]).toContain('Atelier de Dossier 1 (fictif)');
        v.V.ouvrirIntervention();
        expect(v.tous('.ortho-suggestion').length).toBe(0);
        v.etat.anonyme = false;
        v.V.rendre();
        expect(v.tous('.ortho-suggestion').map(b => b.textContent)).toEqual(['Atelier de Zoé (fictif)']);
    });
});

/* ================================================================ T1, D1 */
describe('T1 · témoin : un stock d\'avant se lit et se rend pareil', () => {
    it('lire et rendre tous les écrans n\'écrit rien ; aucun champ neuf n\'y paraît ; aucune séance n\'est dite retirée', async () => {
        const m = monter();
        const s = await depart(m, A26);
        const fige = figer(m);
        const n = m.journal.length;
        expect(fige).not.toMatch(/retrait|modifieeLe/);
        const lu = m.DS.relireDossier(range(m), s.dossier.id, 'a2026');
        expect(JSON.stringify(lu)).not.toContain('retiree');
        expect(lu.seances).toBe(m.DS.seancesDuDossier(lu.dossier).length);
        expect(m.DS.seancesActives(lu.dossier)).toEqual(m.DS.seancesDuDossier(lu.dossier));
        const v = monterVue(m, { typeService: 'centre-aide', trimestreId: 'a2026' });
        for (const ecran of ['accueil', 'dossiers', 'processus', 'echelle', 'interventions', 'cours', 'bilan']) v.V.aller(ecran);
        v.V.relire(s.dossier.id);
        expect(v.hote.innerHTML).not.toMatch(/ortho-seance-retiree|data-ortho-retiree|ortho-anonyme-limite/);
        expect(figer(m)).toBe(fige);
        expect(m.journal.length).toBe(n);
    });
});

describe('D1 · en démonstration, tout va à `demo_dossiersService`', () => {
    it('corriger, retirer et reprendre n\'écrivent jamais la clé réelle', async () => {
        const m = monter({ demo: true });
        const s = await depart(m);
        await m.DS.corrigerSeance(COURS, s.dossier.id, s.s0.id, { date: AUJOURDHUI, description: 'Démo (fictif).' });
        await m.DS.retirerSeance(COURS, s.dossier.id, s.s0.id);
        await m.DS.retirerProcessus(COURS, s.libre.id);
        expect(m.store.dossiersService).toBeUndefined();
        expect(JSON.stringify(m.store.demo_dossiersService)).toContain('Démo (fictif).');
        expect(m.journal.every(e => JSON.stringify(e).includes('demo_dossiersService'))).toBe(true);
    });
});
