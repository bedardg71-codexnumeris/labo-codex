/**
 * SENTINELLE — LES TRACES D'APPRENTISSAGE, LOT B DE LA 1.277 (15 déc. 2026) : OBSERVER HORS DE « PAR STANDARDS »
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-15-traces-lot-B-observer-criteres-1.277.md (Q6, QB1 à QB3 de Grégoire).
 * Rapport : plans de travail/RAPPORT-2026-12-15-traces-lot-B.md.
 *
 * VERROUILLÉ ICI, sur les modules RÉELS :
 *   B-CC  les critères du cours (fonction pure) : un critère par nom, l'ordre, le nom montré, le groupe sans grille ;
 *   B-OB  Observer en mode « critères » : la porte, les mots, aucune coche, l'écriture (`criteres:<groupe-cours>`, la clé
 *         du critère, jamais de niveau), observation et conversation, le refus de l'observation vide, sans critère ;
 *   B-NR  Observer en « Par standards » : le même HTML et les mêmes mots qu'avant le lot (empreintes prises sur le
 *         fichier de main 3aa94b7, avant toute retouche) ;
 *   B-NC  `NoteCibles` ignore les inscriptions d'un pseudo-ensemble : niveau retenu et note inchangés ;
 *   B-PR  le profil : le rangement par critère CHOISI, la note écrite comptée et lue avec sa date (QB3), l'annulée, le
 *         texte échappé, la section visible sans catégorie d'observation ;
 *   B-DA  la correction d'un DA emporte ces inscriptions ;  B-CX  la fusion du codex aussi.
 *   (B-EX, l'export 1.6, est dans sentinelle-traces-apprentissage-lot-a-1-275.test.js, sur son montage de l'export.)
 *
 * Données fictives seulement (Zoé Fictive, Yan Inventé…). BREAK-TESTS : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import JSZip from 'jszip';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc, RACINE } from './_helpers/bac-suivi.js';
import { monterFichierSortant } from './_helpers/monter-fichier-sortant.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const clone = (x) => JSON.parse(JSON.stringify(x));
const echapperHtml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const attendre = () => new Promise(r => setTimeout(r, 0));
const empreinte = (texte) => createHash('sha256').update(String(texte)).digest('hex').slice(0, 16);
const CLE = 'test_inscriptionsCibles';

/** `cleCritere`, tirée du code RÉEL (profil-etudiant-helpers.js) : un banc qui la recopierait pourrait en diverger. */
const cleCritere = (() => {
    const source = lire('js/profil-etudiant-helpers.js');
    const i = source.indexOf('function cleCritere(nom) {');
    const j = source.indexOf('\n}\n', i);
    if (i === -1 || j === -1) throw new Error('cleCritere a bougé dans profil-etudiant-helpers.js');
    return new Function(source.substring(i, j + 2) + '\nreturn cleCritere;')();
})();

const TROIS = [
    { da: '2300001', prenom: 'Zoé', nom: 'Fictive' }, { da: '2300002', prenom: 'Yan', nom: 'Inventé' },
    { da: '2300003', prenom: 'Lou', nom: 'Imaginaire' }];
const ZOE = '2300001', YAN = '2300002';
const GRILLE_A = { id: 'G-A', nom: 'Analyse', criteres: [{ id: 'c1', nom: 'Structure' }, { id: 'c2', nom: 'Rigueur' }, { id: 'c3', nom: 'Français écrit' }] };
const GRILLE_B = { id: 'G-B', nom: 'Oral', criteres: [{ id: 'c1', nom: 'Aisance' }, { id: 'c2', nom: 'rigueur ' }] };
const PRODUCTIONS = [{ id: 'P1', titre: 'Analyse 1', grilleId: 'G-A' }, { id: 'P2', titre: 'Exposé', grilleId: 'G-B' }, { id: 'P3', titre: 'Analyse 2', grilleId: 'G-A' }];
const TAMPONS = [
    { id: 'T_NUANCE', nom: 'Nuance', categorieId: 'cat_obs', categorieNom: 'Mes gestes', critere: '', emoji: '' },
    { id: 'T_SOURCE', nom: 'Cite sa source', categorieId: 'cat_obs', categorieNom: 'Mes gestes', critere: 'RIGUEUR', emoji: '' },
    { id: 'T_PLAN', nom: 'Annonce son plan', categorieId: 'cat_obs', categorieNom: 'Mes gestes', critere: 'structure', emoji: '' }];
const ENS = 'criteres:GC-A';

function monter({ store = {}, etudiants = TROIS, productions = PRODUCTIONS, grilles = [GRILLE_A, GRILLE_B], evaluations = [], tampons = TAMPONS,
    typePratique = 'sommative', service = false, fichiers = [], annotations = [] } = {}) {
    const dom = new JSDOM('<!doctype html><body><div class="oc-porte u-hide" id="eval-liste-porte-observer"></div><div id="hote"></div></body>');
    const doc = dom.window.document;
    const journal = [];
    const dits = [];
    const base = Object.assign({
        groupeCoursActif: { id: 'GC-A', coursId: 'COURS-1' },
        test_groupesCours: [{ id: 'GC-A', coursId: 'COURS-1', actif: true }, { id: 'GC-B', coursId: 'COURS-1' }, { id: 'GC-Z', coursId: 'COURS-9' }],
        test_grillesTemplates: clone(grilles),
        test_ensemblesCibles: [{ id: 'ENS1', coursId: 'COURS-1', cibles: [{ id: 'cib-lire', etiquette: 'Lire un texte', enonce: '', poids: 1, terminale: false, criteres: [] }] }]
    }, store);
    const db = dbBanc(base, journal);
    const win = { echapperHtml, cleCritere };
    const globaux = {
        document: doc, Event: dom.window.Event, MutationObserver: dom.window.MutationObserver, echapperHtml, db, cle: (k) => 'test_' + k,
        CSS: { escape: (s) => String(s).replace(/["\\]/g, '\\$&') },
        obtenirDonneesSelonMode: (k) => (k === 'productions' ? productions : (k === 'evaluationsSauvegardees' ? evaluations : [])),
        obtenirCoursActifId: () => 'COURS-1',
        ...fonctionsDeLEchelle()
    };
    let n = 0;
    win.obtenirDonneesSelonMode = globaux.obtenirDonneesSelonMode;
    win.obtenirCoursActifId = globaux.obtenirCoursActifId;
    win.obtenirEtudiantsCoursActif = () => etudiants;
    win.estEtudiantExclu = (e) => e.exclu === true;
    win.contexteActifEstService = () => service;
    win.designerPratiqueActive = () => ({ etat: 'ok', id: 'pratique-banc', donnees: { configuration: { type: typePratique } } });
    win.uiDialogues = { informer: (o) => { dits.push(o); return Promise.resolve(); } };
    win.travauxOutils = {
        tamponsDObservation: () => tampons, nomsCategoriesObservation: () => (tampons.length ? [{ id: 'cat_obs', nom: 'Mes gestes' }] : []),
        tamponSuivi: (id) => tampons.find(t => t.id === id) || null, imageDuTampon: () => null
    };
    win.travauxStockage = { obtenirFichiersGroupeActif: () => fichiers, obtenirAnnotations: () => annotations };
    chargerScript('js/pratiques/ensembles-cibles.js', globaux, win);
    chargerScript('js/pratiques/inscriptions-cibles.js', globaux, win);
    chargerScript('js/pratiques/criteres-du-cours.js', globaux, win);
    chargerScript('js/pratiques/note-cibles.js', globaux, win);
    chargerScript('js/equipes.js', globaux, win);
    win.genererIdUnique = (p) => p + 'LOTB' + (++n);
    const rendus = { n: 0 };
    win.TableauNotation = { MOTS: { reglages: 'Réglages de la pratique', aucunEleve: 'Aucun·e étudiant·e.', exporter: 'Exporter' },
        couleurSure: (c) => (c || 'var(--accent-primaire)'), rafraichirSiAffiche() { rendus.n++; } };
    win.obtenirPratiqueParId = () => ({ expliquerNoteNonConstructible: () => 'Pas encore de note.' });
    chargerScript('js/tableau-cibles.js', globaux, win);
    chargerScript('js/observation-cibles.js', globaux, win);
    chargerScript('js/observation-criteres.js', globaux, win);
    chargerScript('js/traces-apprentissage.js', globaux, win);
    return { win, doc, store: base, journal, dits, rendus, IC: win.InscriptionsCibles, OC: win.ObservationCibles, PORTE: win.ObserverCriteres,
        TA: win.TracesApprentissage, toucher: (el) => { if (!el) throw new Error('élément absent'); el.click(); } };
}

const fenetre = (e) => e.doc.querySelector('.oc-fenetre');
const stock = (e) => e.store[CLE] || [];
const porte = (e) => e.doc.getElementById('eval-liste-porte-observer');

/** Pose la porte, la touche, choisit un critère et commence. */
function ouvrirSurCritere(e, critereId) {
    e.PORTE.poserLaPorte();
    const ouverte = e.PORTE.ouvrir(porte(e).querySelector('button'));
    if (!ouverte) throw new Error('Observer ne s\'est pas ouvert');
    e.toucher(fenetre(e).querySelector(`.oc-tuile[data-cible="${critereId}"]`));
    e.toucher(fenetre(e).querySelector('[data-oc="commencer"]'));
}

/* ================================================================ B-CC */
describe('B-CC · les critères du cours : un critère par nom, quelle que soit la grille (Q6)', () => {
    const lister = (o) => monter().win.CriteresDuCours.lister(Object.assign({ cleDe: cleCritere }, o));

    it('casse, accents et espaces réunis ; « Structure » et « Structure du texte » restent deux', () => {
        const liste = lister({
            productions: [{ id: 'P1', grilleId: 'G1' }, { id: 'P2', grilleId: 'G2' }],
            grilles: [{ id: 'G1', criteres: [{ nom: 'Structure' }, { nom: 'Français' }] },
                { id: 'G2', criteres: [{ nom: 'STRUCTURE ' }, { nom: 'francais' }, { nom: 'Structure du texte' }] }]
        });
        expect(liste.map(c => c.id)).toEqual(['structure', 'francais', 'structuredutexte']);
        expect(liste.map(c => c.etiquette)).toEqual(['Structure', 'Français', 'Structure du texte']);
        expect(liste.every(c => Array.isArray(c.criteres) && c.criteres.length === 0), 'la forme d\'une cible sans sous-critère').toBe(true);
    });

    it('l\'ordre : la grille la plus employée d\'abord, dans son ordre ; les autres critères ensuite, par nom', () => {
        const liste = lister({ productions: PRODUCTIONS, grilles: [GRILLE_B, GRILLE_A] });
        expect(liste.map(c => c.etiquette)).toEqual(['Structure', 'Rigueur', 'Français écrit', 'Aisance']);
    });

    it('le nom montré : la grille l\'emporte sur une copie ; entre deux copies, la plus récente', () => {
        const evaluations = [
            { dateEvaluation: '2026-11-20T10:00:00.000Z', criteres: [{ critereNom: 'nuance' }, { critereNom: 'RIGUEUR' }] },
            { dateEvaluation: '2026-10-01T10:00:00.000Z', criteres: [{ critereNom: 'Nuancé' }] }];
        const liste = lister({ productions: PRODUCTIONS, grilles: [GRILLE_A, GRILLE_B], evaluations });
        const par = Object.fromEntries(liste.map(c => [c.id, c.etiquette]));
        expect(par.rigueur, 'la grille, pas la copie').toBe('Rigueur');
        expect(par.nuance, 'la copie du 20 nov., pas celle du 1er oct.').toBe('nuance');
        expect(liste[liste.length - 1].id, 'un critère connu des copies seules vient après ceux de la grille la plus employée').toMatch(/aisance|nuance/);
    });

    it('un groupe sans grille : liste vide ; une production qui désigne une grille disparue ne donne rien ; un critère sans nom n\'entre pas', () => {
        expect(lister({ productions: [{ id: 'P1' }, { id: 'P2', grilleId: '' }], grilles: [GRILLE_A] })).toEqual([]);
        expect(lister({ productions: [{ id: 'P1', grilleId: 'G-PARTIE' }], grilles: [GRILLE_A] })).toEqual([]);
        expect(lister({ productions: [{ id: 'P1', grilleId: 'G1' }], grilles: [{ id: 'G1', criteres: [{ nom: '  ' }, null, { nom: 'Rigueur' }] }] }).map(c => c.id)).toEqual(['rigueur']);
    });

    it('une copie évaluée avec une grille qui n\'est plus rattachée garde ses critères', () => {
        const liste = lister({ productions: [], grilles: [GRILLE_A], evaluations: [{ dateEvaluation: '2026-11-01', criteres: [{ critereNom: 'Plausibilité' }] }] });
        expect(liste).toEqual([{ id: 'plausibilite', etiquette: 'Plausibilité', criteres: [] }]);
    });
});

/* ================================================================ B-OB */
describe('B-OB · la porte dans Évaluation (QB1) : offerte hors de « Par standards », jamais dans un service', () => {
    it('cumulative : un bouton « Observer » dans l\'en-tête de la Liste', () => {
        const e = monter();
        e.PORTE.poserLaPorte();
        expect(porte(e).classList.contains('u-hide')).toBe(false);
        const bouton = porte(e).querySelector('button');
        expect(bouton.textContent).toBe('Observer');
        expect(bouton.dataset.action).toBe('ObserverCriteres.ouvrir');
        expect(porte(e).innerHTML).not.toMatch(/\son[a-z]+=/);
    });
    it('« Par standards » : rien (le bouton du tableau des cibles reste le seul) ; un service : rien', () => {
        for (const e of [monter({ typePratique: 'cibles' }), monter({ service: true })]) {
            e.PORTE.poserLaPorte();
            expect(porte(e).innerHTML).toBe('');
            expect(porte(e).classList.contains('u-hide')).toBe(true);
            expect(e.PORTE.ouvrir(null)).toBeNull();
            expect(e.doc.querySelector('.oc-overlay')).toBeNull();
        }
    });
    it('le Tableau de notation porte le même bouton, en vue étendue seulement ; la Liste le pose à chaque chargement', () => {
        const tableau = lire('js/tableau-notation.js');
        expect(tableau).toMatch(/return \(!p && window\.ObserverCriteres\) \? window\.ObserverCriteres\.boutonHTML\('btn-principal'\) : '';/);
        expect(tableau).toMatch(/const observer = _boutonObserverHTML\(p\);/);
        expect(tableau).toMatch(/<div class="tn-gestes">\$\{ajout\}\$\{observer\}/);
        expect(lire('js/liste-evaluations.js')).toMatch(/if \(window\.ObserverCriteres\) window\.ObserverCriteres\.poserLaPorte\(\);/);
        expect(lire('index.html')).toMatch(/<div class="oc-porte u-hide" id="eval-liste-porte-observer"><\/div>/);
    });
    it('sans critère (aucune grille) : la porte dit pourquoi et où créer une grille ; aucun écran ne s\'ouvre', () => {
        const e = monter({ productions: [{ id: 'P1', titre: 'Examen' }] });
        e.PORTE.poserLaPorte();
        expect(e.PORTE.ouvrir(porte(e).querySelector('button'))).toBeNull();
        expect(e.doc.querySelector('.oc-overlay')).toBeNull();
        expect(e.dits).toHaveLength(1);
        expect(e.dits[0].message).toBe(e.PORTE.MOTS.sansCritere);
        expect(e.dits[0].message).toContain('Conception › Grilles');
    });
    it('sans étudiant·e : la porte le dit, rien ne s\'ouvre', () => {
        const e = monter({ etudiants: [] });
        expect(e.PORTE.ouvrir(null)).toBeNull();
        expect(e.dits[0].message).toBe(e.PORTE.MOTS.sansEleve);
    });
});

describe('B-OB · l\'écran en mode « critères » : les mots, aucune coche, les tampons du critère d\'abord', () => {
    it('le choix : les critères du cours, par leur nom ; l\'écran dit « critère », jamais « cible »', () => {
        const e = monter();
        e.PORTE.poserLaPorte();
        e.PORTE.ouvrir(porte(e).querySelector('button'));
        const f = fenetre(e);
        expect([...f.querySelectorAll('.oc-tuile')].map(t => [t.dataset.cible, t.textContent])).toEqual([
            ['structure', 'Structure'], ['rigueur', 'Rigueur'], ['francaisecrit', 'Français écrit'], ['aisance', 'Aisance']]);
        expect(f.querySelector('#oc-cible-titre').textContent).toBe('Le critère');
        expect(f.textContent).not.toMatch(/cible/i);
        expect(f.querySelector('.oc-tuile-detail'), 'pas de « sans critère » sous le nom d\'un critère').toBeNull();
        e.toucher(f.querySelector('[data-oc="commencer"]'));
        expect(fenetre(e).querySelector('.tc-alerte').textContent).toBe('Choisis un critère.');
    });
    it('observer : ni « Respecté » ni « Non respecté », aucun niveau ; les tampons qui déclarent le critère viennent d\'abord', () => {
        const e = monter();
        ouvrirSurCritere(e, 'rigueur');
        const f = fenetre(e);
        expect(f.querySelector('.oc-cible').textContent).toBe('Rigueur');
        expect(f.querySelectorAll('.tc-coche, .tc-critere, .tc-niveau, select')).toHaveLength(0);
        expect(f.textContent).not.toMatch(/Respecté|cible/i);
        expect([...f.querySelectorAll('.oc-tampon')].map(t => t.dataset.tampon), '« RIGUEUR » déclaré = le critère « Rigueur »').toEqual(['T_SOURCE', 'T_NUANCE', 'T_PLAN']);
        expect(f.querySelector('.oc-tampons-suite').textContent).toBe('Autres tampons d’observation');
        expect(f.querySelector('.oc-aide-critere').textContent).toContain('Aucun niveau n’est posé');
        expect(f.querySelector('[data-oc="changer"]').textContent).toBe('Changer de critère');
    });
    it('sans tampon d\'observation : le texte seul, et l\'écran le dit', () => {
        const e = monter({ tampons: [] });
        ouvrirSurCritere(e, 'structure');
        expect(fenetre(e).querySelectorAll('.oc-tampon')).toHaveLength(0);
        expect(fenetre(e).querySelector('.oc-aide-critere').textContent).toBe(e.OC.MOTS.criteres.aideSansTampon);
        expect(fenetre(e).querySelector('#oc-note')).not.toBeNull();
    });
    it('un nom de critère piégé est échappé partout', () => {
        const piege = '<img src=x onerror=alert(1)>';
        const e = monter({ grilles: [{ id: 'G-A', criteres: [{ nom: piege }] }], productions: [{ id: 'P1', grilleId: 'G-A' }] });
        e.PORTE.ouvrir(null);
        expect(fenetre(e).innerHTML).not.toContain('<img src=x');
        e.toucher(fenetre(e).querySelector('.oc-tuile'));
        e.toucher(fenetre(e).querySelector('[data-oc="commencer"]'));
        expect(fenetre(e).innerHTML).not.toContain('<img src=x');
        expect(fenetre(e).innerHTML).toContain('&lt;img src=x');
    });
});

describe('B-OB · l\'écriture : même clé, pseudo-ensemble du groupe-cours, la clé du critère, jamais de niveau (QB2)', () => {
    it('un tampon puis « Inscrire » : une observation `criteres:GC-A` / `rigueur`, sans niveau ni production ; « vu aujourd\'hui »', async () => {
        const e = monter();
        ouvrirSurCritere(e, 'rigueur');
        e.toucher(fenetre(e).querySelector('.oc-tampon[data-tampon="T_SOURCE"]'));
        e.toucher(fenetre(e).querySelector('[data-oc="inscrire"]'));
        await attendre();
        expect(stock(e)).toHaveLength(1);
        const i = stock(e)[0];
        expect(i).toMatchObject({ type: 'inscription', da: ZOE, ensembleId: ENS, cibleId: 'rigueur', cibleNom: 'Rigueur', niveau: null, echelleId: null,
            productionId: null, origine: 'observation', noteBreve: '', criteres: [], date: e.IC.dateDuJour() });
        expect(i.tampons.map(t => t.id)).toEqual(['T_SOURCE']);
        expect(e.IC.estEnsembleDeCriteres(i.ensembleId)).toBe(true);
        expect(i.cibleId).toBe(cleCritere('Rigueur'));
        const pastilles = [...fenetre(e).querySelectorAll('.oc-pastille')];
        expect(pastilles[0].classList.contains('oc-pastille--vu')).toBe(true);
        expect(fenetre(e).querySelector('#oc-nom').textContent, 'passé au suivant (par nom : Fictive, Imaginaire, Inventé)').toBe('Lou Imaginaire');
    });
    it('une conversation faite d\'un texte seul s\'inscrit ; l\'origine est « conversation »', async () => {
        const e = monter();
        ouvrirSurCritere(e, 'structure');
        e.toucher(fenetre(e).querySelector('[data-oc="origine"][data-valeur="conversation"]'));
        fenetre(e).querySelector('#oc-note').value = 'M\'explique son plan au bureau.';
        e.toucher(fenetre(e).querySelector('[data-oc="inscrire"]'));
        await attendre();
        expect(stock(e)).toHaveLength(1);
        expect(stock(e)[0]).toMatchObject({ ensembleId: ENS, cibleId: 'structure', origine: 'conversation', noteBreve: 'M\'explique son plan au bureau.', niveau: null, tampons: [] });
    });
    it('vide (ni tampon ni texte) : refusée, en mots sans « renseigne un critère » ; rien n\'est écrit', async () => {
        const e = monter();
        ouvrirSurCritere(e, 'rigueur');
        fenetre(e).querySelector('#oc-note').value = '   ';
        e.toucher(fenetre(e).querySelector('[data-oc="inscrire"]'));
        await attendre();
        expect(stock(e)).toHaveLength(0);
        const alerte = fenetre(e).querySelector('.tc-alerte');
        expect(alerte.classList.contains('u-hide')).toBe(false);
        expect(alerte.textContent).toBe('Touche un tampon ou écris ce que tu as vu : une observation vide ne s’inscrit pas.');
        expect(e.OC.motifsObservation({ criteres: [], noteBreve: '', tampons: [] }, false, 'criteres')).toEqual(['Écris ce que tu as vu : une observation vide ne s’inscrit pas.']);
    });
    it('sans groupe-cours actif, le cours actif sert de repli ; les ensembles lus couvrent tous les groupes-cours du cours', () => {
        const e = monter({ store: { groupeCoursActif: null } });
        expect(e.PORTE.ensembleActif()).toBe('criteres:COURS-1');
        const f = monter();
        expect(f.PORTE.ensembleActif()).toBe(ENS);
        expect(f.PORTE.ensemblesDuCours()).toEqual(['criteres:GC-A', 'criteres:GC-B', 'criteres:COURS-1']);
        expect(f.IC.ensembleDesCriteres('')).toBe('');
        expect(f.IC.estEnsembleDeCriteres('criteres:')).toBe(false);
        expect(f.IC.estEnsembleDeCriteres('ENS1')).toBe(false);
    });
    it('fermer après une écriture ne redessine pas le tableau des cibles (il n\'y en a pas derrière)', async () => {
        const e = monter();
        ouvrirSurCritere(e, 'rigueur');
        fenetre(e).querySelector('#oc-note').value = 'Vu.';
        e.toucher(fenetre(e).querySelector('[data-oc="inscrire"]'));
        await attendre();
        const avant = e.rendus.n;
        e.OC.fermer();
        expect(e.rendus.n).toBe(avant);
        expect(e.doc.querySelector('.oc-overlay')).toBeNull();
    });
});

/* ================================================================ B-NR */
describe('B-NR · Observer en « Par standards » : le même HTML et les mêmes mots qu\'avant le lot', () => {
    /* Les empreintes ont été prises en jouant CE scénario sur js/observation-cibles.js de main 3aa94b7 (avant le lot B),
       puis sur le fichier du lot : identiques. Une retouche qui change un octet de l'écran « Par standards » les fait
       tomber ; si elle est voulue, reprendre les empreintes et le dire. */
    const CIBLE = { id: 'cib-lire', etiquette: 'Lire un texte', enonce: 'Dégager le sens.', poids: 1, terminale: false,
        criteres: [{ id: 'crit-a', texte: 'Repère les idées', essentiel: true }, { id: 'crit-b', texte: 'Rigueur', essentiel: false }] };
    const CIBLE_NUE = { id: 'cib-ecrire', etiquette: 'Rédiger une analyse', enonce: '', poids: 1, terminale: true, criteres: [] };
    function scenario(e) {
        const ctx = { ensemble: { id: 'ENS1' }, cibles: [clone(CIBLE), clone(CIBLE_NUE)], etudiants: TROIS, inscriptions: [] };
        const captures = [];
        e.OC.ouvrir(ctx, null);
        e.OC.dater('2026-11-22');
        captures.push(fenetre(e).innerHTML);                                         // le choix
        e.toucher(fenetre(e).querySelector('.oc-tuile[data-cible="cib-lire"]'));
        e.toucher(fenetre(e).querySelector('[data-oc="commencer"]'));
        captures.push(fenetre(e).innerHTML);                                         // observer, une cible à critères, des tampons
        e.toucher(fenetre(e).querySelector('[data-oc="inscrire"]'));
        captures.push(fenetre(e).innerHTML);                                         // le refus de l'observation vide
        e.toucher(fenetre(e).querySelector('[data-oc="changer"]'));
        e.toucher(fenetre(e).querySelector('.oc-tuile[data-cible="cib-ecrire"]'));
        e.toucher(fenetre(e).querySelector('[data-oc="commencer"]'));
        captures.push(fenetre(e).innerHTML);                                         // une cible sans critère
        e.toucher(fenetre(e).querySelector('[data-oc="aller"][data-index="2"]'));
        e.toucher(fenetre(e).querySelector('[data-oc="passer"]'));
        captures.push(fenetre(e).innerHTML);                                         // la fin de la liste
        e.OC.fermer();
        return captures;
    }
    // Un mot qui est une fonction se compare par son texte source : la moindre retouche le change.
    const motsCommuns = (MOTS) => Object.keys(MOTS).filter(k => k !== 'criteres').map(k => k + '=' + String(MOTS[k])).join('\n');

    it('cinq états de l\'écran, octet pour octet', () => {
        const captures = scenario(monter({ typePratique: 'cibles' }));
        expect(captures.map(empreinte)).toEqual(EMPREINTES_PAR_STANDARDS);
    });
    it('les mots communs n\'ont pas bougé ; les mots du mode « critères » vivent à part', () => {
        const { OC } = monter();
        expect(empreinte(motsCommuns(OC.MOTS))).toBe(EMPREINTE_DES_MOTS);
        expect(Object.keys(OC.MOTS.criteres).sort()).toEqual(['aide', 'aideSansTampon', 'autresTampons', 'changerCible', 'choisisCible', 'cible', 'fin', 'intro', 'vide', 'videTampons']);
    });
});
const EMPREINTES_PAR_STANDARDS = ['58bdb1fef9dcb83e', 'd203b019c3a662aa', '3296d51caf6bc4f8', 'c77e8c4939a42c9f', '1a78fee2615db990'];
const EMPREINTE_DES_MOTS = '63f2e00c0b0ea5b3';

/* ================================================================ B-NC */
describe('B-NC · `NoteCibles` ignore les inscriptions d\'un pseudo-ensemble', () => {
    const ECHELLE = { id: 'ECH-banc', nom: 'Échelle du banc', niveaux: [
        { code: '0', nom: 'Données insuffisantes', min: 0, max: 12.49, valeurCalcul: 0 }, { code: '1', nom: 'En apprentissage', min: 12.5, max: 37.49, valeurCalcul: 25 },
        { code: '2', nom: 'Ça y est presque', min: 37.5, max: 62.49, valeurCalcul: 50 }, { code: '3', nom: 'Acquis', min: 62.5, max: 87.49, valeurCalcul: 75 },
        { code: '4', nom: 'Avancé', min: 87.5, max: 100, valeurCalcul: 100 }] };
    const CIBLES = [{ id: 'rigueur', etiquette: 'Rigueur', enonce: '', poids: 1, terminale: false, criteres: [] },
        { id: 'cib-lire', etiquette: 'Lire', enonce: '', poids: 1, terminale: true, criteres: [] }];
    const I = (id, plus) => Object.assign({ id, type: 'inscription', da: ZOE, ensembleId: 'ENS1', cibleId: 'rigueur', niveau: '2', echelleId: 'ECH-banc',
        date: '2026-11-01', horodatage: '2026-11-01T12:00:00.000Z', productionId: null, origine: 'observation', noteBreve: '', criteres: [], tampons: [] }, plus);
    const VRAIES = [I('I1'), I('I2', { cibleId: 'cib-lire', niveau: '3', date: '2026-11-05' })];
    // Les intruses : un pseudo-ensemble, sur une clé de critère qui porte le MÊME identifiant qu'une cible ; l'une d'elles
    // porte même un niveau (l'écran n'en écrit jamais : le filtre par ensemble doit suffire).
    const INTRUSES = [
        I('C1', { ensembleId: ENS, niveau: null, noteBreve: 'Cite ses sources.', date: '2026-12-01' }),
        I('C2', { ensembleId: ENS, niveau: '4', date: '2026-12-02', origine: 'conversation' }),
        I('C3', { ensembleId: 'criteres:GC-B', cibleId: 'cib-lire', niveau: '4', date: '2026-12-03' })];

    function lireNote(win, liste) {
        const retenue = win.NoteCibles.retenirParCible({ liste, da: ZOE, ensembleId: 'ENS1', cibles: CIBLES, echelle: ECHELLE, codeSansDonnee: '0' });
        return { retenue: retenue.lignes.map(l => [l.cible.id, l.niveau && l.niveau.code, l.actives, l.remarques]), note: win.NoteCibles.calculerNote({ retenue, echelle: ECHELLE, cibles: CIBLES }) };
    }
    it('niveau retenu, comptes et note : les mêmes avec et sans elles', () => {
        const { win } = monter();
        const sans = lireNote(win, VRAIES);
        const avec = lireNote(win, VRAIES.concat(INTRUSES));
        expect(sans.retenue).toEqual([['rigueur', '2', 1, 0], ['cib-lire', '3', 1, 0]]);
        expect(avec.retenue).toEqual(sans.retenue);
        expect(JSON.stringify(avec.note)).toBe(JSON.stringify(sans.note));
    });
    it('les lecteurs par ensemble ne les voient pas : l\'historique d\'une case, les comptes par cible, « vu aujourd\'hui »', () => {
        const { IC } = monter();
        const liste = VRAIES.concat(INTRUSES);
        expect(IC.historiqueDeLaCase(liste, ZOE, 'ENS1', 'rigueur').map(h => h.inscription.id)).toEqual(['I1']);
        expect(Object.keys(IC.compterParCible(liste, 'ENS1')).sort()).toEqual(['cib-lire', 'rigueur']);
        expect(IC.compterParCible(liste, 'ENS1').rigueur.inscriptions).toBe(1);
        expect([...IC.vusALaDate(liste, 'ENS1', 'rigueur', '2026-12-01')]).toEqual([]);
        expect([...IC.vusALaDate(liste, ENS, 'rigueur', '2026-12-01')]).toEqual([ZOE]);
    });
});

/* ================================================================ B-PR */
describe('B-PR · le profil : sous le critère CHOISI, la note écrite comptée et lue avec sa date (QB3)', () => {
    const poses = (...ids) => ({ 0: { stickers: ids.map((id, i) => ({ id: 'S' + i, autocollantId: id })) } });
    const FICHIERS = [{ id: 'F1', etudiantDA: ZOE, productionId: 'P1', statut: 'actif' }];
    const ANNOTATIONS = [{ fichierId: 'F1', pages: poses('T_SOURCE', 'T_SOURCE', 'T_NUANCE') }];
    const I = (id, plus) => Object.assign({ id, type: 'inscription', da: ZOE, ensembleId: ENS, cibleId: 'structure', cibleNom: 'Structure', niveau: null, echelleId: null,
        date: '2026-12-01', horodatage: '2026-12-01T12:00:00.000Z', productionId: null, origine: 'observation', noteBreve: '', criteres: [], tampons: [] }, plus);
    const PIEGE = '<img src=x onerror=alert(1)>';
    const LISTE = [
        I('O1', { tampons: [TAMPONS[1]] }),                                             // « Cite sa source » (déclare RIGUEUR), observé sous STRUCTURE
        I('O2', { noteBreve: 'Hésite sur l\'ordre des idées.', date: '2026-12-03', horodatage: '2026-12-03T12:00:00.000Z' }),   // un texte seul
        I('O3', { origine: 'conversation', noteBreve: PIEGE, tampons: [TAMPONS[2]], date: '2026-12-02', horodatage: '2026-12-02T12:00:00.000Z' }),
        I('O4', { noteBreve: 'Annulée.', tampons: [TAMPONS[0]] }),
        { id: 'X4', type: 'annulation', inscriptionId: 'O4', da: ZOE, ensembleId: ENS, cibleId: 'structure', date: '2026-12-04' },
        I('O5', { da: YAN, noteBreve: 'À quelqu\'un d\'autre.' }),
        I('O6', { ensembleId: 'criteres:GC-Z', noteBreve: 'Dans un autre cours.' }),
        I('O7', { ensembleId: 'criteres:GC-B', cibleId: 'rigueur', cibleNom: 'Rigueur', noteBreve: 'Autre groupe du même cours.', date: '2026-11-20', horodatage: '2026-11-20T12:00:00.000Z' }),
        I('S1', { ensembleId: 'ENS1', cibleId: 'cib-lire', cibleNom: undefined, noteBreve: 'En Par standards.', tampons: [TAMPONS[1]], date: '2026-11-15', horodatage: '2026-11-15T12:00:00.000Z' }),
        I('S2', { ensembleId: 'ENS1', cibleId: 'cib-lire', cibleNom: undefined, origine: 'production', productionId: 'P1', noteBreve: 'Sur la copie.', tampons: [TAMPONS[1]] })
    ];
    const profil = (o) => monter(Object.assign({ store: { [CLE]: clone(LISTE) }, fichiers: FICHIERS, annotations: ANNOTATIONS }, o));

    it('le rangement : la copie sous le critère DÉCLARÉ par le tampon, l\'observation sous le critère CHOISI', () => {
        const t = profil().TA.tracesDe(ZOE);
        const par = Object.fromEntries(t.groupes.map(g => [g.cle, g]));
        expect(t.groupes.map(g => [g.cle, g.critere]), 'l\'ordre du cours, « sans critère » à la fin').toEqual([['structure', 'Structure'], ['rigueur', 'Rigueur'], ['', '']]);
        // Sous « Structure » : les deux tampons observés (dont « Cite sa source », qui déclare RIGUEUR), aucun de la copie.
        expect(par.structure.tampons.map(x => [x.id, x.copies, x.observation, x.conversation])).toEqual([['T_SOURCE', 0, 1, 0], ['T_PLAN', 0, 0, 1]]);
        // Sous « Rigueur » : les deux poses de la copie, et le tampon inscrit en « Par standards » (rangement du lot A).
        expect(par.rigueur.tampons.map(x => [x.id, x.copies, x.observation, x.conversation])).toEqual([['T_SOURCE', 2, 1, 0]]);
        expect(par[''].tampons.map(x => [x.id, x.copies])).toEqual([['T_NUANCE', 1]]);
        // Le compte global par tampon (lot A, l'export) ne change pas de règle.
        expect(Object.fromEntries(t.tampons.map(x => [x.id, x.total]))).toEqual({ T_NUANCE: 1, T_SOURCE: 4, T_PLAN: 1 });
    });
    it('QB3 : la note écrite compte sous son critère, même seule ; annulée, d\'un autre élève, d\'un autre cours : non', () => {
        const t = profil().TA.tracesDe(ZOE);
        const par = Object.fromEntries(t.groupes.map(g => [g.cle, g]));
        expect(par.structure.notes).toEqual({ observation: 1, conversation: 1 });
        expect(par.rigueur.notes, 'l\'autre groupe-cours du même cours est lu').toEqual({ observation: 1, conversation: 0 });
        expect(par[''].notes, 'la note « Par standards » : sans critère choisi').toEqual({ observation: 1, conversation: 0 });
        expect(t.totalNotes).toBe(4);
        expect(t.notes.map(n => [n.id, n.date, n.origine, n.critere, n.deCritere]), 'la plus récente d\'abord').toEqual([
            ['O2', '2026-12-03', 'observation', 'Structure', true], ['O3', '2026-12-02', 'conversation', 'Structure', true],
            ['O7', '2026-11-20', 'observation', 'Rigueur', true], ['S1', '2026-11-15', 'observation', '', false]]);
        expect(JSON.stringify(t.notes)).not.toMatch(/Annulée|autre cours|quelqu|Sur la copie/);
    });
    it('le nom d\'un critère retiré du cours : celui que l\'observation a gardé', () => {
        const t = profil({ productions: [], grilles: [] }).TA.tracesDe(ZOE);
        expect(t.groupes.find(g => g.cle === 'structure').critere).toBe('Structure');
        const sansNom = profil({ productions: [], grilles: [], store: { [CLE]: [I('O9', { cibleNom: undefined, noteBreve: 'x' })] }, fichiers: [], annotations: [] }).TA.tracesDe(ZOE);
        expect(sansNom.groupes[0].critere, 'sans nom gardé : la clé, plutôt que rien').toBe('structure');
    });
    it('le panneau : le critère choisi, « Notes écrites », « Ce que tu as écrit » avec la date ; le texte échappé', () => {
        const html = profil().TA.panneau(ZOE);
        const d = new JSDOM('<!doctype html><body>' + html + '</body>').window.document;
        expect([...d.querySelectorAll('.ta-critere')].map(x => x.textContent)).toEqual(['Critère : Structure', 'Critère : Rigueur', 'Sans critère']);
        expect(d.querySelectorAll('.ta-notes-compte')).toHaveLength(3);
        expect(d.querySelector('.ta-notes-compte').textContent).toContain('Notes écrites');
        // Repliable (Grégoire, 15 déc. 2026) : un <details> natif, déplié d'office, le nombre de notes au titre.
        const carte = d.querySelector('details.ta-notes-carte');
        expect(carte.hasAttribute('open')).toBe(true);
        expect(carte.querySelector('summary').textContent).toMatch(/^Ce que tu as écrit \(\d+\)$/);
        const titres = [...d.querySelectorAll('.ta-notes-critere')].map(x => x.textContent);
        expect(titres).toEqual(['Critère : Structure', 'Critère : Rigueur', 'Cible : Lire un texte']);
        const premiere = d.querySelector('.ta-note-ecrite');
        expect(premiere.querySelector('.ta-note-texte').textContent).toBe('Hésite sur l\'ordre des idées.');
        expect(premiere.querySelector('.ta-note-date').textContent).toMatch(/3 décembre 2026|2026-12-03/);
        expect(premiere.querySelector('.ta-note-origine').textContent).toBe('Observation');
        expect(html).not.toContain('<img src=x');
        expect(html).toContain('&lt;img src=x');
        expect(html).not.toMatch(/\son[a-z]+="/);
    });
    it('la section se montre sans catégorie d\'observation dès qu\'une observation existe sur un critère du cours ; sinon non', () => {
        const avec = profil({ tampons: [] });
        expect(avec.TA.estActive()).toBe(true);
        const html = avec.TA.panneau(ZOE);
        expect(html).toContain(avec.TA.MOTS.aideSansCategorie);
        expect(html).toContain('Hésite sur l&#39;ordre des idées.');
        expect(monter({ tampons: [] }).TA.estActive()).toBe(false);
        expect(monter({ tampons: [], store: { [CLE]: [I('O6', { ensembleId: 'criteres:GC-Z', noteBreve: 'Autre cours.' })] } }).TA.estActive(), 'un autre cours ne l\'allume pas').toBe(false);
        expect(monter({ tampons: [], store: { [CLE]: [LISTE[3], LISTE[4]] } }).TA.estActive(), 'une observation annulée ne l\'allume pas').toBe(false);
    });
    it('l\'export lit les critères observés : tampons par origine et NOMBRE de notes, jamais leur texte', () => {
        const { win } = profil();
        const t = win.TracesApprentissage.calculer({ da: ZOE, fichiers: [], annotations: [], inscriptions: clone(LISTE), inscrits: win.InscriptionsCibles,
            lireTampon: win.travauxOutils.tamponSuivi, categories: ['cat_obs'], ensemblesCriteres: true });
        expect(t.observations).toEqual([
            { critere: 'Structure', cle: 'structure', observation: { T_SOURCE: 1 }, conversation: { T_PLAN: 1 }, notes: { observation: 2, conversation: 1 } },
            { critere: 'Rigueur', cle: 'rigueur', observation: {}, conversation: {}, notes: { observation: 1, conversation: 0 } }]);
        expect(JSON.stringify(t.observations)).not.toContain('Hésite');
    });
});

/* ================================================================ B-DA, B-CX */
describe('B-DA, B-CX · la correction d\'un DA et la fusion du codex emportent ces inscriptions (même clé)', () => {
    const ENTREE = { id: 'C1', type: 'inscription', da: ZOE, ensembleId: ENS, cibleId: 'rigueur', cibleNom: 'Rigueur', niveau: null, echelleId: null, date: '2026-12-01',
        horodatage: '2026-12-01T12:00:00.000Z', productionId: null, origine: 'observation', noteBreve: 'Cite ses sources.', criteres: [], tampons: [] };
    const AUTRE = Object.assign({}, ENTREE, { id: 'C2', da: YAN });

    it('correction d\'un DA : l\'inscription sur un critère suit l\'étudiant·e, le reste à l\'identique', () => {
        const w = chargerScript('js/correction-da.js', { db: { getSync: () => null, keysSync: () => [] }, cle: (k) => k });
        const famille = w.CorrectionDA.FAMILLES.find(f => f.nom === 'inscriptionsCibles');
        const r = w.CorrectionDA.transformer(famille, [ENTREE, AUTRE], ZOE, '7654321');
        expect(r.n).toBe(1);
        expect(r.valeur).toEqual([Object.assign({}, ENTREE, { da: '7654321' }), AUTRE]);
    });

    it('fusion de deux codex : l\'union, sans conflit, `cibleNom` compris', () => {
        const consoleSandbox = { log() {}, warn() {}, info() {}, debug() {}, error: (...a) => console.error(...a) };
        const map = new Map();
        const db = { _map: map, ready: true, init: async () => {}, get: async (k, d = null) => (map.has(k) ? map.get(k) : d), set: async (k, v) => { map.set(k, v); },
            remove: async (k) => { map.delete(k); }, keys: async () => [...map.keys()], listBlobIds: async () => [], getSync: (k, d = null) => (map.has(k) ? map.get(k) : d),
            setSync: (k, v) => { map.set(k, v); }, syncToLocalStorageCache: async () => {}, flush: async () => {} };
        const win = { addEventListener() {}, removeEventListener() {}, afficherProgression() {}, majProgression() {}, masquerProgression() {}, trimestreActif: 'a2026' };
        const doc = { readyState: 'loading', addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
            createElement: () => ({ setAttribute() {}, appendChild() {}, addEventListener() {}, style: {}, classList: { add() {}, remove() {}, contains() { return false; } } }),
            body: { addEventListener() {}, appendChild() {} }, documentElement: { addEventListener() {} } };
        const stockage = () => ({ _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; }, clear() { this._d = {}; } });
        monterFichierSortant(win, { document: doc });
        class FauxFileReader { readAsArrayBuffer() {} }
        new Function('window', 'document', 'console', 'localStorage', 'sessionStorage', 'db', 'travauxStockage', 'JSZip', 'FileReader', 'requestAnimationFrame',
            'uiDialogues', 'validerZipSecurite', 'setTimeout', 'navigator', '"use strict";\n' + lire('js/codex.js'))(win, doc, consoleSandbox, stockage(), stockage(), db, undefined, JSZip,
            FauxFileReader, (cb) => setTimeout(cb, 0), { confirmerAction: async () => true, demanderSaisie: async () => null }, undefined, (cb) => setTimeout(cb, 0),
            { userAgent: 'BacASable/lot-b (Node; test)' });
        const Codex = win.Codex;
        expect(typeof Codex._analyserFusion).toBe('function');
        const PS = { id: 'I1', type: 'inscription', da: ZOE, ensembleId: 'ENS1', cibleId: 'c1', niveau: '2', date: '2026-11-01', criteres: [] };
        const analyse = Codex._analyserFusion({ a2026_inscriptionsCibles: [PS] }, { a2026_inscriptionsCibles: [PS, ENTREE] });
        expect(analyse.conflits).toEqual([]);
        expect(analyse.ajouts.a2026_inscriptionsCibles).toEqual([ENTREE]);
    });

    it('les registres portent la clé telle quelle : aucune clé neuve n\'a été ajoutée pour ce lot', () => {
        expect(lire('js/pratiques/inscriptions-cibles.js')).toMatch(/const ENSEMBLE_CRITERES = 'criteres:';/);
        for (const f of ['js/trimestres.js', 'js/reserve.js', 'js/vue-simple-donnees.js', 'js/demo-namespace.js', 'js/db.js', 'js/correction-da.js', 'js/codex.js']) {
            expect(lire(f), f).toContain('inscriptionsCibles');
        }
    });
});

/* ------------------------------------------------------------------------------------------------
 * BREAK-TESTS (15 déc. 2026) : chaque mutation a été appliquée au code réel, le banc joué, puis retirée.
 * Le journal est tenu au rapport du lot (plans de travail/RAPPORT-2026-12-15-traces-lot-B.md, § Break-tests).
 * ------------------------------------------------------------------------------------------------ */
