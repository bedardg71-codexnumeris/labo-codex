/**
 * SENTINELLE — « OBSERVER » DANS LES SERVICES, LOT 4 DE LA 1.280 (17 déc. 2026)
 *
 * Cadrage : plans de travail/CADRAGE-2026-12-17-lot-4-observer-dans-les-services.md (décision de Grégoire du 15 déc. ;
 * questions A, B, C tranchées le 17 déc.). Rapport : plans de travail/RAPPORT-2026-12-17-lot-4-observer-dans-les-services.md.
 *
 * VERROUILLÉ ICI, sur les modules RÉELS (magasin du service, modules de cibles, écran Observer, vue du service) :
 *   OS-QUI  qui défile : tous les dossiers ; sans calage, un dossier sans épisode en cours est sauté (A et C) ;
 *   OS-POR  la porte : au-dessus de la liste des dossiers ; sans processus ou sans personne, la vue le dit ;
 *   OS-ECR  l'écriture : par le magasin du service, sans séance, dans l'épisode en cours, à la date de la passe (B) ;
 *           jamais de niveau (S1) ; rien dans le trimestre ; l'origine « conversation » et les tampons rangés ;
 *   OS-REL  le dossier relit l'observation : « Conversation », les tampons, un critère non respecté (S2) ;
 *   OS-CAL  au centre d'aide : personne n'est sauté, l'écriture ouvre l'épisode du trimestre, les mots disent « besoin » ;
 *   OS-ANO  en anonymisation, l'écran ne dit aucun nom ;
 *   OS-MAG  sans magasin, le mode « service » ne s'ouvre pas (rien ne peut aller au trimestre).
 * La non-régression de « Par standards » (le même HTML qu'avant) : banc B-NR de
 * sentinelle-traces-lot-b-observer-criteres-1-277.test.js, qui tourne sur le même fichier.
 *
 * Données fictives seulement. BREAK-TESTS : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const COURS = 'COURS_service_fictif';
const ZOE = { da: '9000001', nom: 'Tremblay-Fictif', prenom: 'Zoé' };
const YAN = { da: '9000002', nom: 'Inventé', prenom: 'Yan' };
const LOU = { da: '9000003', nom: 'Imaginaire', prenom: 'Lou' };
const AUJOURDHUI = (() => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();
const TAMPONS = [
    { id: 'T_RELIT', nom: 'Relit à voix haute', categorieId: 'cat_obs', categorieNom: 'Mes gestes', critere: '', emoji: '' },
    { id: 'T_PLAN', nom: 'Fait un plan', categorieId: 'cat_obs', categorieNom: 'Mes gestes', critere: '', emoji: '' }];
const echapperHtml = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const attendre = () => new Promise(r => setTimeout(r, 0));

function monter({ store = {}, tampons = TAMPONS, centreAide = false, trimestreId = 'h2027' } = {}) {
    const dom = new JSDOM('<!doctype html><body><div id="hote"></div></body>');
    const doc = dom.window.document;
    const journal = [];
    const db = dbBanc(store, journal);
    const win = { estEnModeDemo: () => false, echapperHtml, scrollTo: () => {}, dateEnLettres: (d) => d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() };
    win.travauxOutils = { tamponsDObservation: () => tampons, imageDuTampon: () => null };
    const globaux = { document: doc, Event: dom.window.Event, MutationObserver: dom.window.MutationObserver, echapperHtml, db,
        cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), CSS: { escape: (s) => String(s).replace(/["\\]/g, '\\$&') },
        obtenirDonneesSelonMode: () => { throw new Error('un service ne lit pas les présences du trimestre'); },
        ...fonctionsDeLEchelle() };
    for (const f of ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js',
        'js/orthopedagogie/dossiers-service.js', 'js/equipes.js']) chargerScript(f, globaux, win);
    win.TableauNotation = { MOTS: {}, couleurSure: (c) => c, rafraichirSiAffiche() {} };
    chargerScript('js/tableau-cibles.js', globaux, win);
    chargerScript('js/observation-cibles.js', globaux, win);
    chargerScript('js/orthopedagogie/vue-orthopedagogie.js', globaux, win);
    let anonyme = false;
    const hote = doc.getElementById('hote');
    const service = () => Object.assign({ coursId: COURS, nom: 'Aide en français (fictif)', eleves: [ZOE, YAN, LOU] },
        centreAide ? { typeService: 'centre-aide', trimestreId, finDuTrimestre: () => '' } : {});
    const afficher = () => win.VueOrthopedagogie.afficherDans(hote, { service, anonyme: () => anonyme });
    const toucher = (el) => { if (!el) throw new Error('élément absent'); el.click(); };
    return { win, doc, hote, store, journal, DS: win.DossiersService, V: win.VueOrthopedagogie, OC: win.ObservationCibles, afficher, toucher,
        calage: centreAide ? { trimestreId, finDe: () => '' } : null,
        anonymiser: (v) => { anonyme = v; },
        q: (s) => hote.querySelector(s), fenetre: () => doc.querySelector('.oc-fenetre'),
        range: () => store.dossiersService.services[COURS] };
}

/** Trois dossiers et un processus à un critère. Les épisodes d'office commencent aujourd'hui. */
async function depart(m) {
    const dossiers = [];
    for (const e of [ZOE, YAN, LOU]) dossiers.push((await m.DS.ouvrirDossier(COURS, e, m.calage)).dossier);
    const reviser = (await m.DS.enregistrerProcessus(COURS, { etiquette: 'Réviser son texte', criteres: 'Relit à voix haute' })).processus;
    return { dossiers, reviser };
}

/** Ouvre la vue sur « Dossiers », touche « Observer », choisit le processus et commence. */
function ouvrirObserver(m) {
    m.afficher();
    m.V.aller('dossiers');
    m.V.observer(m.q('#ortho-btn-observer'));   // le répartiteur de main.js (`data-action`) n'est pas monté ici
    const f = m.fenetre();
    if (!f) throw new Error('Observer ne s\'est pas ouvert');
    return f;
}
function commencer(m) {
    const tuile = m.fenetre().querySelector('.oc-tuile[aria-pressed="false"]');
    if (tuile) m.toucher(tuile);
    m.toucher(m.fenetre().querySelector('[data-oc="commencer"]'));
}
const nomsDuCarrousel = (m) => Array.from(m.fenetre().querySelectorAll('.oc-pastille-nom')).map(x => x.textContent);

/* ================================================================ OS-QUI */
describe('OS-QUI · qui défile à « Observer » (questions A et C)', () => {
    it('sans calage : tous les dossiers qui ont un épisode en cours ; celui dont l\'épisode est fermé est sauté', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.fermerEpisode(COURS, s.dossiers[1].id, s.dossiers[1].episodes[0].id, AUJOURDHUI);
        const r = m.DS.dossiersAObserver(m.DS.lireService(COURS), null);
        expect(r.defilent.map(d => d.id)).toEqual([s.dossiers[0].id, s.dossiers[2].id]);
        expect(r.sautes).toBe(1);
    });

    it('rouvrir l\'épisode remet le dossier dans le défilé', async () => {
        const m = monter();
        const s = await depart(m);
        const ep = s.dossiers[1].episodes[0].id;
        await m.DS.fermerEpisode(COURS, s.dossiers[1].id, ep, AUJOURDHUI);
        await m.DS.rouvrirEpisode(COURS, s.dossiers[1].id, ep);
        expect(m.DS.dossiersAObserver(m.DS.lireService(COURS), null)).toMatchObject({ sautes: 0 });
        expect(m.DS.dossiersAObserver(m.DS.lireService(COURS), null).defilent).toHaveLength(3);
    });

    it('avec un calage (centre d\'aide) : personne n\'est sauté, même sans épisode ouvert', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.fermerEpisode(COURS, s.dossiers[0].id, s.dossiers[0].episodes[0].id, AUJOURDHUI);
        const r = m.DS.dossiersAObserver(m.DS.lireService(COURS), { trimestreId: 'h2027' });
        expect(r.defilent).toHaveLength(3);
        expect(r.sautes).toBe(0);
    });

    it('un service vide, un service absent : personne, sans erreur', () => {
        const m = monter();
        expect(m.DS.dossiersAObserver(null, null)).toEqual({ defilent: [], sautes: 0 });
        expect(m.DS.dossiersAObserver(m.DS.lireService(COURS), null)).toEqual({ defilent: [], sautes: 0 });
    });
});

/* ================================================================ OS-POR */
describe('OS-POR · la porte, au-dessus de la liste des dossiers', () => {
    it('sans dossier : aucune porte ; avec un dossier : le bouton « Observer » AVANT la liste, sans gestionnaire en ligne', async () => {
        const m = monter();
        m.afficher();
        m.V.aller('dossiers');
        expect(m.q('#ortho-btn-observer')).toBeNull();
        await depart(m);
        m.V.rendre();
        const bouton = m.q('#ortho-btn-observer');
        expect(bouton.textContent).toBe('Observer');
        expect(bouton.getAttribute('data-action')).toBe('VueOrthopedagogie.observer');
        expect(bouton.hasAttribute('onclick')).toBe(false);
        const liste = m.q('#ortho-dossiers-ouverts');
        expect(bouton.compareDocumentPosition(liste) & 4).toBe(4);   // 4 : la liste SUIT le bouton
    });

    it('sans processus : la vue le dit, rien ne s\'ouvre', async () => {
        const m = monter();
        await m.DS.ouvrirDossier(COURS, ZOE);
        m.afficher();
        m.V.aller('dossiers');
        expect(m.V.observer()).toBeNull();
        expect(m.fenetre()).toBeNull();
        expect(m.q('.ortho-erreur').textContent).toBe(m.V.MOTS.aucunProcessus);
    });

    it('aucun dossier n\'a d\'épisode en cours : la vue le dit, rien ne s\'ouvre', async () => {
        const m = monter();
        const s = await depart(m);
        for (const d of s.dossiers) await m.DS.fermerEpisode(COURS, d.id, d.episodes[0].id, AUJOURDHUI);
        m.afficher();
        m.V.aller('dossiers');
        expect(m.V.observer()).toBeNull();
        expect(m.fenetre()).toBeNull();
        expect(m.q('.ortho-erreur').textContent).toBe(m.V.MOTS.observerPersonne);
    });
});

/* ================================================================ OS-ECR */
describe('OS-ECR · l\'écran et l\'écriture (question B, supposition S1)', () => {
    it('l\'écran dit « processus » et « dossiers », compte les dossiers sautés, ne fait défiler que les autres, sans « absent »', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.fermerEpisode(COURS, s.dossiers[1].id, s.dossiers[1].episodes[0].id, AUJOURDHUI);
        const f = ouvrirObserver(m);
        const mots = m.V.MOTS.motsObserver;
        expect(f.textContent).toContain(mots.intro);
        expect(f.querySelector('#oc-cible-titre').textContent).toBe('Le processus');
        expect(f.querySelector('[data-oc="groupe-entier"]').textContent).toBe('Tous les dossiers ouverts (2)');
        expect(f.querySelector('[data-oc-sautes]').textContent).toBe(mots.sautes(1));
        expect(f.textContent).not.toContain('cible');
        commencer(m);
        expect(nomsDuCarrousel(m)).toEqual(['Zoé Tremblay-Fictif', 'Lou Imaginaire']);
        expect(m.fenetre().querySelector('.oc-marque--absent')).toBeNull();
        expect(m.fenetre().querySelector('[data-oc="changer"]').textContent).toBe('Changer de processus');
        expect(m.fenetre().querySelector('select')).toBeNull();   // S1 : aucun menu de niveau
    });

    it('« Inscrire » range l\'observation dans le service : dossier, épisode en cours, date du jour, sans séance, sans niveau ; RIEN dans le trimestre', async () => {
        const m = monter();
        const s = await depart(m);
        ouvrirObserver(m);
        commencer(m);
        const f = m.fenetre();
        m.toucher(f.querySelector('[data-oc="origine"][data-valeur="conversation"]'));
        expect(m.fenetre().textContent).toContain(m.V.MOTS.motsObserver.conversationAide);
        m.toucher(m.fenetre().querySelector('[data-oc="tampon"][data-tampon="T_RELIT"]'));
        m.toucher(m.fenetre().querySelector('.tc-critere .tc-coche[data-valeur="non"]'));
        m.fenetre().querySelector('.oc-note').value = 'Dit qu\'elle relit seule (fictif).';
        m.toucher(m.fenetre().querySelector('[data-oc="inscrire"]'));
        await attendre(); await attendre();
        const obs = m.range().observations;
        expect(obs).toHaveLength(1);
        expect(obs[0]).toMatchObject({ type: 'inscription', dossierId: s.dossiers[0].id, cibleId: s.reviser.id, ensembleId: m.range().ensemble.id,
            niveau: null, echelleId: null, date: AUJOURDHUI, seanceId: null, episodeId: s.dossiers[0].episodes[0].id,
            origine: 'conversation', productionId: null, noteBreve: 'Dit qu\'elle relit seule (fictif).' });
        expect('da' in obs[0]).toBe(false);
        expect(obs[0].tampons.map(t => t.id)).toEqual(['T_RELIT']);
        expect(obs[0].criteres.map(k => k.respecte)).toEqual([false]);
        // Rien dans le trimestre : ni la clé, ni une écriture au journal.
        expect(Object.keys(m.store).filter(k => /inscriptionsCibles/.test(k))).toEqual([]);
        expect(m.journal.filter(j => /inscriptionsCibles/.test(JSON.stringify(j)))).toEqual([]);
        // L'écran est passé au dossier suivant, et le premier porte « vu aujourd'hui ».
        expect(m.fenetre().querySelector('#oc-nom').textContent).toBe('Yan Inventé');
        expect(m.fenetre().querySelectorAll('.oc-pastille--vu')).toHaveLength(1);
    });

    it('une observation vide est refusée : rien ne s\'écrit', async () => {
        const m = monter();
        await depart(m);
        ouvrirObserver(m);
        commencer(m);
        m.toucher(m.fenetre().querySelector('[data-oc="inscrire"]'));
        await attendre(); await attendre();
        expect(m.range().observations).toHaveLength(0);
        expect(m.fenetre().querySelector('.tc-alerte').classList.contains('u-hide')).toBe(false);
    });

    it('un tampon seul suffit ; le dernier niveau inscrit du processus ne bouge pas', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossiers[0].id, cibleId: s.reviser.id, niveau: '2', date: '2026-12-01' });
        ouvrirObserver(m);
        commencer(m);
        m.toucher(m.fenetre().querySelector('[data-oc="tampon"][data-tampon="T_PLAN"]'));
        m.toucher(m.fenetre().querySelector('[data-oc="inscrire"]'));
        await attendre(); await attendre();
        expect(m.range().observations).toHaveLength(2);
        const lu = m.DS.relireDossier(m.DS.lireService(COURS), s.dossiers[0].id);
        expect(lu.processus[0].niveau.code).toBe('2');
        expect(lu.processus[0].dernier.date).toBe('2026-12-01');
    });

    it('à la fermeture après une écriture, la vue se redessine ; sans écriture, elle ne bouge pas', async () => {
        const m = monter();
        await depart(m);
        ouvrirObserver(m);
        const avant = m.q('.ortho-page');
        m.OC.fermer();
        expect(m.q('.ortho-page')).toBe(avant);
        m.V.observer(m.q('#ortho-btn-observer'));
        commencer(m);
        m.fenetre().querySelector('.oc-note').value = 'Vu (fictif).';
        m.toucher(m.fenetre().querySelector('[data-oc="inscrire"]'));
        await attendre(); await attendre();
        m.OC.fermer();
        expect(m.fenetre()).toBeNull();
        expect(m.q('.ortho-page')).not.toBe(avant);
    });
});

/* ================================================================ OS-REL */
describe('OS-REL · le dossier relit l\'observation (supposition S2)', () => {
    async function unePasse(m, origine) {
        const s = await depart(m);
        ouvrirObserver(m);
        commencer(m);
        if (origine === 'conversation') m.toucher(m.fenetre().querySelector('[data-oc="origine"][data-valeur="conversation"]'));
        m.toucher(m.fenetre().querySelector('[data-oc="tampon"][data-tampon="T_RELIT"]'));
        m.toucher(m.fenetre().querySelector('.tc-critere .tc-coche[data-valeur="non"]'));
        m.fenetre().querySelector('.oc-note').value = '<b>Note</b> fictive';
        m.toucher(m.fenetre().querySelector('[data-oc="inscrire"]'));
        await attendre(); await attendre();
        m.OC.fermer();
        m.V.relire(s.dossiers[0].id);
        return s;
    }

    it('une conversation : le mot « Conversation », les tampons, le critère non respecté, la note échappée, sous « sans séance »', async () => {
        const m = monter();
        await unePasse(m, 'conversation');
        const trace = m.q('[data-ortho-partie="observations"] .ortho-trace');
        expect(trace.querySelector('.ortho-trace-origine').textContent).toBe('Conversation');
        expect(trace.querySelector('.ortho-trace-tampons').textContent).toBe('Tampons : Relit à voix haute');
        expect(trace.querySelector('.ortho-trace-critere-non').textContent).toBe('Relit à voix haute (non respecté)');
        expect(trace.querySelector('.ortho-trace-texte').innerHTML).toBe('&lt;b&gt;Note&lt;/b&gt; fictive');
        expect(trace.querySelector('.ortho-niveau').textContent).toBe(m.V.MOTS.remarque);
    });

    it('une observation : aucun mot d\'origine (la règle d\'avant)', async () => {
        const m = monter();
        await unePasse(m, 'observation');
        const trace = m.q('[data-ortho-partie="observations"] .ortho-trace');
        expect(trace.querySelector('.ortho-trace-origine')).toBeNull();
        expect(trace.querySelector('.ortho-trace-tampons')).not.toBeNull();
    });

    it('une observation du formulaire du dossier, d\'avant le lot : rendue comme avant (ni origine, ni tampons, ni « non respecté »)', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.inscrireObservation(COURS, { dossierId: s.dossiers[0].id, cibleId: s.reviser.id, niveau: null, noteBreve: 'Remarque fictive.', date: AUJOURDHUI });
        m.afficher();
        m.V.relire(s.dossiers[0].id);
        const trace = m.q('[data-ortho-partie="observations"] .ortho-trace');
        expect(trace.querySelector('.ortho-trace-origine')).toBeNull();
        expect(trace.querySelector('.ortho-trace-tampons')).toBeNull();
        expect(trace.querySelector('.ortho-trace-critere-non')).toBeNull();
    });

    it('elle s\'annule comme une autre : une entrée de plus, l\'observation reste', async () => {
        const m = monter();
        await unePasse(m, 'conversation');
        const id = m.range().observations[0].id;
        expect((await m.DS.annulerObservation(COURS, id)).ok).toBe(true);
        expect(m.range().observations.map(o => o.type)).toEqual(['inscription', 'annulation']);
    });
});

/* ================================================================ OS-CAL */
describe('OS-CAL · au centre d\'aide', () => {
    it('les mots disent « besoin » et « étudiant·e » ; un dossier d\'un trimestre passé défile, et l\'écriture ouvre l\'épisode du trimestre', async () => {
        const avant = monter({ centreAide: true, trimestreId: 'a2026' });
        const s = await depart(avant);
        // Le trimestre change : rien n'est encore écrit en h2027.
        const m = monter({ store: avant.store, centreAide: true, trimestreId: 'h2027' });
        const f = ouvrirObserver(m);
        expect(f.querySelector('#oc-cible-titre').textContent).toBe('Le besoin');
        expect(f.querySelector('[data-oc="quelques"]').textContent).toBe('Quelques étudiant·es');
        expect(f.querySelector('[data-oc-sautes]')).toBeNull();
        commencer(m);
        expect(nomsDuCarrousel(m)).toHaveLength(3);
        m.fenetre().querySelector('.oc-note').value = 'Vu au centre (fictif).';
        m.toucher(m.fenetre().querySelector('[data-oc="inscrire"]'));
        await attendre(); await attendre();
        const dossier = m.range().dossiers.find(d => d.id === s.dossiers[0].id);
        expect(dossier.episodes.map(e => e.trimestreId)).toEqual(['a2026', 'h2027']);
        expect(dossier.episodes[0].fin).not.toBeNull();
        expect(m.range().observations[0].episodeId).toBe(dossier.episodes[1].id);
        // Les deux autres dossiers n'ont pas été touchés : aucun épisode ouvert d'avance.
        expect(m.range().dossiers.filter(d => d.id !== s.dossiers[0].id).every(d => d.episodes.length === 1)).toBe(true);
    });
});

/* ================================================================ OS-ANO */
describe('OS-ANO · en anonymisation', () => {
    it('l\'écran ne dit aucun nom : « Dossier n », au rang du dossier dans le service', async () => {
        const m = monter();
        const s = await depart(m);
        await m.DS.fermerEpisode(COURS, s.dossiers[0].id, s.dossiers[0].episodes[0].id, AUJOURDHUI);
        m.anonymiser(true);
        ouvrirObserver(m);
        m.toucher(m.fenetre().querySelector('[data-oc="quelques"]'));
        expect(Array.from(m.fenetre().querySelectorAll('.oc-nom-choix')).map(x => x.textContent)).toEqual(['Dossier 2', 'Dossier 3']);
        expect(m.fenetre().textContent).not.toMatch(/Zoé|Yan|Lou|Fictif|Inventé|Imaginaire/);
    });
});

/* ================================================================ OS-MAG */
describe('OS-MAG · le mode « service » sans magasin', () => {
    it('l\'écran ne s\'ouvre pas : aucune écriture ne peut aller au trimestre', async () => {
        const m = monter();
        const s = await depart(m);
        const ctx = { mode: 'service', ensemble: { id: 'E' }, cibles: [s.reviser], etudiants: [{ da: s.dossiers[0].id, nom: 'Dossier 1' }], inscriptions: [] };
        expect(m.OC.ouvrir(ctx, null)).toBeNull();
        expect(m.OC.ouvrir(Object.assign({}, ctx, { magasin: { lire: 1 } }), null)).toBeNull();
        expect(m.fenetre()).toBeNull();
    });
});

/*
 * JOURNAL DES BREAK-TESTS (17 déc. 2026) : chaque banc a été vu rouge sur le code cassé exprès, puis le code rétabli.
 * Voir le rapport du lot, § « Vérification adverse ».
 */
