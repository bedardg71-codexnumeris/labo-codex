/**
 * SENTINELLE — LES TRACES D'APPRENTISSAGE, LOT C DE LA 1.278 (16 déc. 2026) : LE LECTEUR DE L'OBJET SUIVI (C1)
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-16-traces-lot-C-objet-suivi-1.278.md (§ 3, C1 ; § 6, B-OS).
 * Rapport : plans de travail/RAPPORT-2026-12-16-traces-lot-C.md.
 *
 * VERROUILLÉ ICI, sur le module RÉEL (js/pratiques/objet-suivi.js), avec les fonctions RÉELLES de l'ordre des niveaux
 * (`ordonnerNiveauxParPlage`), de la clé d'un nom (`cleCritere`), des critères du cours (`CriteresDuCours`) et du niveau
 * retenu de « Par standards » (`NoteCibles`) :
 *   B-OS  le niveau retenu d'un critère (le plus récent), chaque copie dans son échelle, les noms réunis, le critère en
 *         points, les quatre raisons de « sans repère », un seul seuil sur deux, les observations comptées sans peser,
 *         « Aucun » hors du dépistage, l'ordre dans un état, et « Par standards » (« meilleur » et « récent »).
 *   Les copies écartées (remplacée, non recevable, diagnostique) sont dans le banc du dépistage
 *   (sentinelle-traces-lot-c-depistage-1-278.test.js) : c'est l'appelant qui applique la règle des copies qui comptent.
 *
 * Données fictives seulement (Zoé Fictive). BREAK-TESTS : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { RACINE } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const clone = (x) => JSON.parse(JSON.stringify(x));

/** `cleCritere`, tirée du code RÉEL (profil-etudiant-helpers.js). */
const cleCritere = (() => {
    const source = lire('js/profil-etudiant-helpers.js');
    const i = source.indexOf('function cleCritere(nom) {');
    const j = source.indexOf('\n}\n', i);
    if (i === -1 || j === -1) throw new Error('cleCritere a bougé dans profil-etudiant-helpers.js');
    return new Function(source.substring(i, j + 2) + '\nreturn cleCritere;')();
})();

function monter() {
    const win = { cleCritere, ordonnerNiveauxParPlage: fonctionsDeLEchelle().ordonnerNiveauxParPlage, valeurNumeriqueDuNiveau: fonctionsDeLEchelle().valeurNumeriqueDuNiveau };
    const globaux = { ordonnerNiveauxParPlage: win.ordonnerNiveauxParPlage, valeurNumeriqueDuNiveau: win.valeurNumeriqueDuNiveau, cleCritere };
    chargerScript('js/pratiques/inscriptions-cibles.js', globaux, win);
    chargerScript('js/pratiques/criteres-du-cours.js', globaux, win);
    chargerScript('js/pratiques/note-cibles.js', globaux, win);
    chargerScript('js/pratiques/objet-suivi.js', globaux, win);
    return win;
}

const ZOE = '2300001';
const IDME = { id: 'E-IDME', seuilSuffisance: 'D', seuilMaitrise: 'M', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 64 }, { code: 'D', nom: 'En développement', min: 65, max: 74 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84 }, { code: 'E', nom: 'Étendu', min: 85, max: 100 }] };
// Une autre échelle, où « D » est le PLUS HAUT niveau : le même code n'y a pas le même sens.
const ABCD = { id: 'E-ABCD', seuilSuffisance: 'B', seuilMaitrise: 'D', niveaux: [
    { code: 'A', nom: 'Amorcé', min: 0, max: 49 }, { code: 'B', nom: 'Base', min: 50, max: 69 },
    { code: 'C', nom: 'Compétent', min: 70, max: 84 }, { code: 'D', nom: 'Distingué', min: 85, max: 100 }] };
const SANS_SEUILS = { id: 'E-NUE', niveaux: clone(IDME.niveaux) };
const MAITRISE_SEULE = { id: 'E-M', seuilMaitrise: 'M', niveaux: clone(IDME.niveaux) };
const SUFFISANCE_SEULE = { id: 'E-S', seuilSuffisance: 'D', niveaux: clone(IDME.niveaux) };
const ECHELLES = [IDME, ABCD, SANS_SEUILS, MAITRISE_SEULE, SUFFISANCE_SEULE];
const echelleDe = (id) => ECHELLES.find(e => e.id === id) || null;

const GRILLE = { id: 'G-A', criteres: [
    { nom: 'Structure', ponderation: 20 }, { nom: 'Rigueur', ponderation: 30, niveauSOLO: 'relationnel' },
    { nom: 'Français écrit', ponderation: 30 }, { nom: 'Présentation', ponderation: 5, niveauSOLO: 'aucun' }] };
const PRODUCTIONS = [{ id: 'P1', grilleId: 'G-A' }, { id: 'P2', grilleId: 'G-A' }, { id: 'P3', grilleId: 'G-A' }];
const copie = (id, productionId, date, criteres, echelleId = 'E-IDME') => ({ id, etudiantDA: ZOE, productionId, echelleId, dateEvaluation: date,
    criteres: Object.entries(criteres).map(([critereNom, v]) => (typeof v === 'object' ? Object.assign({ critereNom }, v) : { critereNom, niveauSelectionne: v })) });

function lireCriteres(win, evaluations, plus = {}) {
    const criteres = plus.criteres || win.CriteresDuCours.lister({ productions: PRODUCTIONS, grilles: [GRILLE], evaluations });
    return win.ObjetSuivi.lire(Object.assign({ da: ZOE, criteres, evaluations, productions: PRODUCTIONS, grilles: [GRILLE], echelleDe, estSurveille: SURVEILLE_SOLO_ACTIVE }, plus));
}
// Le prédicat du dépistage, dans ses deux réglages (la règle réelle vit dans helpers : `estCritereSurveilleParDepistage`).
const SURVEILLE_SOLO_ACTIVE = (c) => !!c && c.niveauSOLO !== 'aucun';
const SURVEILLE_SOLO_DESACTIVEE = (c) => !!c;
const objet = (lecture, nom) => lecture.objets.find(o => o.id === cleCritere(nom));

describe('B-OS · la règle nue des trois états (Q7) et du seuil unique (§ 3.2)', () => {
    const { situer, ETATS, RAISONS } = monter().ObjetSuivi;
    it('deux seuils : force au seuil de maîtrise ou plus, défi sous le seuil minimal, en progression entre les deux', () => {
        expect(situer(4, 3, 2).etat).toBe(ETATS.FORCE);
        expect(situer(3, 3, 2).etat).toBe(ETATS.FORCE);
        expect(situer(2, 3, 2).etat).toBe(ETATS.PROGRESSION);
        expect(situer(1, 3, 2).etat).toBe(ETATS.DEFI);
    });
    it('seuil de maîtrise seul : force au-dessus, sans repère en dessous (jamais un défi deviné)', () => {
        expect(situer(3, 3, null)).toEqual({ etat: ETATS.FORCE, raison: null });
        expect(situer(1, 3, null)).toEqual({ etat: ETATS.SANS_REPERE, raison: RAISONS.ECHELLE_SANS_REPERES });
    });
    it('seuil minimal seul : défi en dessous, sans repère au-dessus (jamais une force devinée)', () => {
        expect(situer(1, null, 2)).toEqual({ etat: ETATS.DEFI, raison: null });
        expect(situer(4, null, 2)).toEqual({ etat: ETATS.SANS_REPERE, raison: RAISONS.ECHELLE_SANS_REPERES });
    });
    it('aucun seuil : sans repère', () => {
        expect(situer(4, null, null)).toEqual({ etat: ETATS.SANS_REPERE, raison: RAISONS.ECHELLE_SANS_REPERES });
    });
});

describe('B-OS · mode « critères » : le niveau retenu d’un critère', () => {
    it('trois copies de niveaux différents : la plus récente est retenue, quel que soit l’ordre du stockage (QC1)', () => {
        const win = monter();
        const evaluations = [
            copie('C2', 'P2', '2026-10-15T10:00:00.000Z', { Structure: 'E' }),
            copie('C3', 'P3', '2026-11-20T10:00:00.000Z', { Structure: 'I' }),
            copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Structure: 'M' })];
        const o = objet(lireCriteres(win, evaluations), 'Structure');
        expect(o.retenu).toMatchObject({ code: 'I', nom: 'Insuffisant', date: '2026-11-20', source: 'copie', evaluationId: 'C3' });
        expect(o.etat).toBe('defi');
        expect(o.traces.copies).toBe(3);
        expect(o.derniere).toBe('2026-11-20');
    });

    it('deux copies, deux échelles : le même code « D » se lit dans l’échelle de SA copie', () => {
        const win = monter();
        const idme = [copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Structure: 'D' }, 'E-IDME')];
        expect(objet(lireCriteres(win, idme), 'Structure').etat).toBe('progression');
        const abcd = idme.concat([copie('C2', 'P2', '2026-10-10T10:00:00.000Z', { Structure: 'D' }, 'E-ABCD')]);
        const o = objet(lireCriteres(win, abcd), 'Structure');
        expect(o.retenu).toMatchObject({ code: 'D', nom: 'Distingué', echelleId: 'E-ABCD' });
        expect(o.etat).toBe('force');
    });

    it('« Structure » et « structure » sont un critère ; « Structure du texte » en est un autre', () => {
        const win = monter();
        const evaluations = [
            copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Structure: 'E', 'Structure du texte': 'I' }),
            copie('C2', 'P2', '2026-10-10T10:00:00.000Z', { ' structure ': 'D' })];
        const lecture = lireCriteres(win, evaluations);
        expect(objet(lecture, 'Structure').retenu.code).toBe('D');
        expect(objet(lecture, 'Structure').traces.copies).toBe(2);
        expect(objet(lecture, 'Structure du texte').retenu.code).toBe('I');
        expect(lecture.objets.filter(o => o.id === cleCritere('Structure'))).toHaveLength(1);
    });

    it('un critère en points se classe par le niveau que ses points ont donné', () => {
        const win = monter();
        const evaluations = [copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Rigueur: { points: 12, ponderation: 30, niveauSelectionne: 'I' } })];
        const o = objet(lireCriteres(win, evaluations), 'Rigueur');
        expect(o.etat).toBe('defi');
        expect(o.retenu.code).toBe('I');
    });

    it('en points SANS niveau déduit (aucune échelle) : sans repère, « aucun-niveau », et aucun repli sur le pourcentage', () => {
        const win = monter();
        const evaluations = [copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Rigueur: { points: 3, ponderation: 30 } }, '')];
        const o = objet(lireCriteres(win, evaluations), 'Rigueur');
        expect(o).toMatchObject({ etat: 'sansRepere', raison: 'aucun-niveau', retenu: null });
        expect(o.traces.copies).toBe(1);
    });

    it('les trois autres raisons : échelle introuvable, code étranger, échelle sans ses seuils', () => {
        const win = monter();
        const introuvable = objet(lireCriteres(win, [copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Structure: 'M' }, 'E-DISPARUE')]), 'Structure');
        expect(introuvable).toMatchObject({ etat: 'sansRepere', raison: 'echelle-introuvable', retenu: null });
        const etranger = objet(lireCriteres(win, [copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Structure: 'Z' })]), 'Structure');
        expect(etranger).toMatchObject({ etat: 'sansRepere', raison: 'code-hors-echelle', retenu: null });
        const nue = objet(lireCriteres(win, [copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Structure: 'I' }, 'E-NUE')]), 'Structure');
        expect(nue).toMatchObject({ etat: 'sansRepere', raison: 'echelle-sans-reperes' });
        expect(nue.retenu.code).toBe('I');   // le niveau se lit, c'est le classement qui manque
    });

    it('la copie la plus récente illisible ne cache pas la précédente : le dernier niveau LISIBLE est retenu', () => {
        const win = monter();
        const evaluations = [
            copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Structure: 'M' }),
            copie('C2', 'P2', '2026-10-10T10:00:00.000Z', { Structure: 'M' }, 'E-DISPARUE')];
        const o = objet(lireCriteres(win, evaluations), 'Structure');
        expect(o.retenu).toMatchObject({ evaluationId: 'C1', code: 'M' });
        expect(o.etat).toBe('force');
    });

    it('un seul seuil dans l’échelle de la production : lecture stricte (§ 3.2)', () => {
        const win = monter();
        const lit = (code, echelleId) => objet(lireCriteres(win, [copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Structure: code }, echelleId)]), 'Structure');
        expect(lit('E', 'E-M').etat).toBe('force');
        expect(lit('I', 'E-M')).toMatchObject({ etat: 'sansRepere', raison: 'echelle-sans-reperes' });
        expect(lit('I', 'E-S').etat).toBe('defi');
        expect(lit('E', 'E-S')).toMatchObject({ etat: 'sansRepere', raison: 'echelle-sans-reperes' });
    });

    it('les observations du lot B se comptent et datent la dernière trace, sans jamais changer le niveau retenu', () => {
        const win = monter();
        const evaluations = [copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Structure: 'I' })];
        const cle = cleCritere('Structure');
        const inscriptions = [
            { type: 'inscription', id: 'I1', da: ZOE, ensembleId: 'criteres:GC-A', cibleId: cle, niveau: null, date: '2026-11-02', origine: 'observation' },
            { type: 'inscription', id: 'I2', da: ZOE, ensembleId: 'criteres:GC-A', cibleId: cle, niveau: null, date: '2026-11-05', origine: 'conversation' },
            { type: 'inscription', id: 'I3', da: ZOE, ensembleId: 'criteres:GC-A', cibleId: cle, niveau: null, date: '2026-12-01', origine: 'observation' },
            { type: 'annulation', id: 'A1', inscriptionId: 'I3' },
            { type: 'inscription', id: 'I4', da: ZOE, ensembleId: 'criteres:GC-AUTRE', cibleId: cle, niveau: null, date: '2026-12-02', origine: 'observation' },
            { type: 'inscription', id: 'I5', da: '2300002', ensembleId: 'criteres:GC-A', cibleId: cle, niveau: null, date: '2026-12-03', origine: 'observation' }];
        const sans = objet(lireCriteres(win, evaluations), 'Structure');
        const avec = objet(lireCriteres(win, evaluations, { inscriptions, ensemblesCriteres: ['criteres:GC-A'] }), 'Structure');
        expect(avec.traces).toEqual({ copies: 1, observations: 1, conversations: 1 });
        expect(avec.derniere).toBe('2026-11-05');
        expect(avec.retenu).toEqual(sans.retenu);
        expect(avec.etat).toBe('defi');
        // Un critère observé sans aucune copie : il garde sa ligne, sans repère.
        const rigueur = objet(lireCriteres(win, evaluations, { ensemblesCriteres: ['criteres:GC-A'],
            inscriptions: [{ type: 'inscription', id: 'I9', da: ZOE, ensembleId: 'criteres:GC-A', cibleId: cleCritere('Rigueur'), niveau: null, date: '2026-11-09', origine: 'observation' }] }), 'Rigueur');
        expect(rigueur).toMatchObject({ etat: 'sansRepere', raison: 'aucun-niveau', derniere: '2026-11-09', traces: { copies: 0, observations: 1, conversations: 0 } });
    });

    it('tous les critères du cours ont leur ligne, même sans copie (QC4) ; le niveau SOLO et la pondération viennent de la grille', () => {
        const win = monter();
        const lecture = lireCriteres(win, [copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Rigueur: 'M' })]);
        expect(lecture.mode).toBe('criteres');
        expect(lecture.objets.map(o => o.nom)).toEqual(['Structure', 'Rigueur', 'Français écrit', 'Présentation']);
        expect(objet(lecture, 'Rigueur')).toMatchObject({ niveauSOLO: 'relationnel', ponderation: 30 });
        expect(objet(lecture, 'Structure')).toMatchObject({ niveauSOLO: 'multistructurel', etat: 'sansRepere', raison: 'aucun-niveau' });
    });

    it('#740 : un critère « Aucun » garde sa ligne et son état, mais le dépistage ne le lit pas ; observation SOLO désactivée, il est lu', () => {
        const win = monter();
        const evaluations = [copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { 'Présentation': 'I', Structure: 'I' })];
        const lecture = lireCriteres(win, evaluations);
        expect(objet(lecture, 'Présentation')).toMatchObject({ etat: 'defi', horsDepistage: true });
        expect(win.ObjetSuivi.classer(lecture.objets).defis.map(o => o.nom)).toEqual(['Structure', 'Présentation']);
        const depistage = win.ObjetSuivi.classer(lecture.objets, { pourDepistage: true });
        expect(depistage.defis.map(o => o.nom)).toEqual(['Structure']);
        expect(depistage.sansRepere.map(o => o.nom)).toContain('Présentation');
        const sansSOLO = lireCriteres(win, evaluations, { estSurveille: SURVEILLE_SOLO_DESACTIVEE });
        expect(objet(sansSOLO, 'Présentation').horsDepistage).toBe(false);
    });

    it('l’ordre dans un état (§ 3.3) : le rang le plus bas d’abord pour les défis, le plus haut pour les forces, puis la pondération, puis le nom', () => {
        const win = monter();
        const grille = { id: 'G-A', criteres: [{ nom: 'Alpha', ponderation: 10 }, { nom: 'Bêta', ponderation: 40 }, { nom: 'Gamma', ponderation: 40 }, { nom: 'Delta', ponderation: 10 }, { nom: 'Oméga', ponderation: 10 }] };
        const evaluations = [copie('C1', 'P1', '2026-09-10T10:00:00.000Z', { Alpha: 'I', 'Bêta': 'I', Gamma: 'I', Delta: 'M', 'Oméga': 'E' })];
        const criteres = win.CriteresDuCours.lister({ productions: PRODUCTIONS, grilles: [grille], evaluations });
        const lecture = win.ObjetSuivi.lire({ da: ZOE, criteres, evaluations, productions: PRODUCTIONS, grilles: [grille], echelleDe });
        const c = win.ObjetSuivi.classer(lecture.objets);
        expect(c.defis.map(o => o.nom)).toEqual(['Bêta', 'Gamma', 'Alpha']);
        expect(c.forces.map(o => o.nom)).toEqual(['Oméga', 'Delta']);
    });
});

describe('B-OS · mode « cibles » (« Par standards ») : le niveau retenu de la pratique, tel quel', () => {
    const ENSEMBLE = 'ENS-1';
    const CIBLES = [{ id: 'cb1', etiquette: 'Formuler une hypothèse' }, { id: 'cb2', etiquette: 'Citer ses sources' }, { id: 'cb3', etiquette: 'Conclure' }];
    const inscription = (id, cibleId, niveau, date, origine = 'observation') => ({ type: 'inscription', id, da: ZOE, ensembleId: ENSEMBLE, cibleId, niveau, date, horodatage: date + 'T10:00:00.000Z', origine });
    const LISTE = [
        inscription('I1', 'cb1', 'E', '2026-09-10'), inscription('I2', 'cb1', 'I', '2026-11-10', 'conversation'),
        inscription('I3', 'cb2', 'D', '2026-10-01'), inscription('I4', 'cb2', null, '2026-10-20')];

    function lireCibles(win, regle, echelle = IDME) {
        const retenue = win.NoteCibles.retenirParCible({ liste: LISTE, da: ZOE, ensembleId: ENSEMBLE, cibles: CIBLES, echelle, codeSansDonnee: '', regle });
        return win.ObjetSuivi.lire({ mode: 'cibles', lectureCibles: { retenue, echelle } });
    }
    const cible = (lecture, id) => lecture.objets.find(o => o.id === id);

    it('règle « meilleur » : la cible est une force par son meilleur niveau, même si le dernier est plus bas', () => {
        const win = monter();
        const lecture = lireCibles(win, 'meilleur');
        expect(lecture.mode).toBe('cibles');
        expect(cible(lecture, 'cb1')).toMatchObject({ nom: 'Formuler une hypothèse', etat: 'force', niveauSOLO: null });
        expect(cible(lecture, 'cb1').retenu).toMatchObject({ code: 'E', nom: 'Étendu', date: '2026-09-10' });
    });

    it('règle « récent » : la même cible est un défi par son dernier niveau', () => {
        const win = monter();
        const lecture = lireCibles(win, 'recent');
        expect(cible(lecture, 'cb1').etat).toBe('defi');
        expect(cible(lecture, 'cb1').retenu).toMatchObject({ code: 'I', source: 'conversation' });
    });

    it('une remarque sans niveau se compte sans peser ; une cible sans donnée est « sans repère »', () => {
        const win = monter();
        const lecture = lireCibles(win, 'meilleur');
        expect(cible(lecture, 'cb2')).toMatchObject({ etat: 'progression', derniere: '2026-10-20', traces: { copies: 0, observations: 2, conversations: 0 } });
        expect(cible(lecture, 'cb3')).toMatchObject({ etat: 'sansRepere', raison: 'aucun-niveau', retenu: null, derniere: null });
    });

    it('l’échelle de la pratique sans ses seuils : toutes les cibles lues sont « sans repère »', () => {
        const win = monter();
        const lecture = lireCibles(win, 'meilleur', SANS_SEUILS);
        expect(cible(lecture, 'cb1')).toMatchObject({ etat: 'sansRepere', raison: 'echelle-sans-reperes' });
        expect(win.ObjetSuivi.classer(lecture.objets).defis).toHaveLength(0);
    });
});

/*
 * JOURNAL DES BREAK-TESTS (16 déc. 2026) — chaque mutation est posée dans js/pratiques/objet-suivi.js, le banc rejoué, puis retirée.
 *   1. `situer` : « rang < rangSuffisance » devient « rang <= rangSuffisance » → rouge (« deux seuils », « deux copies, deux échelles »).
 *   2. `situer` : la dernière ligne rend « progression » au lieu de « sans repère » (la lecture de `zoneDuCodeDansNiveaux`) → rouge
 *      (« seuil unique », « un seul seuil dans l'échelle de la copie »).
 *   3. le tri des copies inversé (la plus ancienne d'abord) → rouge (« trois copies de niveaux différents »).
 *   4. `_observationsParCritere` : les annulées comptées → rouge (« les observations du lot B »).
 *   5. `horsDepistage` toujours faux → rouge (« #740 »).
 */
