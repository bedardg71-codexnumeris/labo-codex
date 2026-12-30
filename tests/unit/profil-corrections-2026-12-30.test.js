/**
 * BANC (30 déc. 2026, #1419) — SEPT CORRECTIONS DU PROFIL : L'APPLICATION AFFIRMAIT DES CHOSES FAUSSES.
 *
 * Rapport : plans de travail/RAPPORT-2026-12-30-corrections-du-profil.md.
 *
 * Sur les modules RÉELS (`_helpers/bac-suivi.js`) : le registre, les trois moteurs, les indices, le profil, l'Aperçu.
 *   P1  « Non-participation » : pas quand un niveau est inscrit aux cibles ; les cas voisins qui, eux, y restent ;
 *   P2  une production jugée par ses cibles dit « Niveau inscrit », pas « Non remis » ;
 *   P3  la fiche Performance et la carte RàI montrent la note des cibles ; le classement RàI ne bouge pas ;
 *   P4  le rapport : ni « 0 % (0 / 0) », et une ligne par cible ;
 *   P5  « Calculée sur les N … » vient du calcul ;
 *   P6  un compte par sorte de jeton ;
 *   P7  poids et diviseur arrondis, à la virgule.
 *
 * Données fictives. BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase, clone } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const ALICE = '2000001', BOREAL = '2000002', CHLOE = '2000003';
const ENS = 'ENS1';
const ECHELLE = { id: 'ECH', nom: 'Échelle du banc', seuilSuffisance: '2', seuilMaitrise: '3', niveaux: [
    { code: '0', nom: 'Sans donnée', min: 0, max: 12.49, valeurCalcul: 0 }, { code: '1', nom: 'En apprentissage', min: 12.5, max: 37.49, valeurCalcul: 25 },
    { code: '2', nom: 'Presque', min: 37.5, max: 62.49, valeurCalcul: 50 }, { code: '3', nom: 'Acquis', min: 62.5, max: 87.49, valeurCalcul: 75 },
    { code: '4', nom: 'Avancé', min: 87.5, max: 100, valeurCalcul: 100 }] };
const CIBLES = [
    { id: 'cib-a', etiquette: 'La lecture analytique', enonce: 'Analyser un texte.', poids: 1, terminale: false, criteres: [] },
    { id: 'cib-b', etiquette: 'La structure', enonce: 'Organiser un propos.', poids: 1, terminale: false, criteres: [] }];
const prod = (i, extra) => Object.assign({ id: 'P' + i, titre: 'Travail ' + i, description: 'Travail ' + i, type: 'travail', ponderation: 10,
    dateEcheance: '2026-02-' + String(i).padStart(2, '0'), coursId: 'GC1' }, extra || {});
const copie = (da, i, note = 80, extra) => Object.assign({ id: 'E-' + da + '-' + i, etudiantDA: da, productionId: 'P' + i, noteFinale: note, niveauFinal: '3',
    echelleId: 'ECH', ponderationCouverte: 100, verrouillee: true, coursId: 'GC1', groupe: '01', dateEvaluation: `2026-03-${String(i).padStart(2, '0')}T12:00:00.000Z`,
    statutIntegrite: 'recevable', statutRemise: 'evalue', criteres: [] }, extra || {});
let n = 0;
const I = (da, cibleId, niveau, extra) => Object.assign({ id: 'I' + (++n), type: 'inscription', da, ensembleId: ENS, cibleId, niveau,
    echelleId: niveau === null ? null : 'ECH', date: '2026-03-01', horodatage: '2026-03-01T12:00:00.000Z', productionId: 'P1',
    noteBreve: niveau === null ? 'une remarque' : '', criteres: [] }, extra || {});
const annuler = (i) => ({ id: 'A' + (++n), type: 'annulation', inscriptionId: i.id, da: i.da, ensembleId: i.ensembleId, cibleId: i.cibleId,
    date: '2026-03-02', horodatage: '2026-03-02T13:00:00.000Z', raison: '' });

const PRATIQUES = {
    cibles: { type: 'cibles', ensembleCiblesId: ENS, echelleId: 'ECH', niveauSansDonnee: '0' },
    standards: { type: 'standards', approcheEvaluation: 'par-artefacts', echelleId: 'ECH', grilleId: 'G1', notesFinales: false,
        portfolio: { utiliser: true, nombreARetenir: 6, minimumCompletion: 1, methodeSelection: 'meilleurs', reglesConformite: { actif: false } } },
    sommative: { type: 'sommative', echelleId: 'ECH' }
};
const METHODES = { cibles: 'niveaux_par_cible', standards: 'conversion_niveaux', sommative: 'moyenne_ponderee' };

const AFFICHAGE = 'profil-etudiant-sections-affichage.js';
const MODULES = ['js/etudiants.js', 'js/interpretation-config.js', 'js/contexte-qualification.js', 'js/pratiques/ensembles-cibles.js',
    'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js', 'js/pratiques/pratique-configurable.js',
    'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-manager.js', 'js/pratiques/pratique-sommative.js',
    'js/pratiques/pratique-pan-standards.js', 'js/pratiques/pratique-pan-specifications.js', 'js/pratiques/denotation-jugements.js',
    'js/portfolio.js', 'js/indices.js', { chemin: 'js/saisie-presences.js', internes: [] }, 'js/profil-etudiant-actions.js',
    'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js', 'js/profil-cibles.js', 'js/profil-etudiant-rapport.js',
    { chemin: 'js/' + AFFICHAGE, internes: ['genererSectionMobilisationEngagement', 'genererSectionProductions', 'genererSectionAccompagnement',
        '_genererNoteSessionSommative', '_comptesDesJetons', '_genererBlocGestionJetons'] },
    { chemin: 'js/tableau-bord-apercu.js', internes: ['afficherAlerteNonParticipation'] }];
const OBJETS = ['PratiqueManager', 'denotationJugements', 'modalitesEvaluation', 'profilActuelDA', 'etudiantsListeCache', 'PRATIQUE_DEFAUT',
    'SEUILS_PAR_DEFAUT', '__audit', 'EnsemblesCibles', 'InscriptionsCibles', 'NoteCibles', 'ProfilCibles', 'ProductionDiagnostique'];

/** Un groupe de trois ; Alice est évaluée sur P1, sauf avis contraire : c'est ce qui permet de juger la non-participation. */
function banc(type, { inscriptions = [], copies = [copie(ALICE, 1)], productions = [prod(1), prod(2)], globaux = {}, configuration = {} } = {}) {
    const store = storeBase();
    store.test_groupesCours[0].pratiqueId = 'prat';
    store.test_pratiquesConfigurables = [{ id: 'prat', nom: 'Pratique du banc', type, calcul_note: { methode: METHODES[type] }, dansBibliotheque: true,
        configuration: Object.assign(clone(PRATIQUES[type]), configuration) }];
    store.test_echellesTemplates = [clone(ECHELLE)];
    store.test_ensemblesCibles = [{ id: ENS, coursId: null, cibles: clone(CIBLES) }];
    store.test_inscriptionsCibles = clone(inscriptions);
    store.test_productions = clone(productions);
    store.test_evaluationsSauvegardees = clone(copies);
    const insertions = [];
    let win = null;
    const classe = (nom) => function (config) { return new win[nom](config); };
    const modele = (type_, id) => clone((store['test_' + (type_ === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')] || []).find(m => m && m.id === id) || null);
    const b = monter(store, { modules: MODULES, objetsExportes: OBJETS, aujourdhui: '2026-05-15',
        elements: { 'carte-indicateurs-acpe': { querySelector: () => null, insertAdjacentHTML: (ou, html) => { insertions.push(html); } } },
        globaux: Object.assign({
            PratiqueConfigurable: classe('PratiqueConfigurable'), PratiqueSommative: classe('PratiqueSommative'), PratiquePANStandards: classe('PratiquePANStandards'),
            valeurNumeriqueDuNiveau: fonctionsDeLEchelle().valeurNumeriqueDuNiveau,
            obtenirEcheanceEffective: (p) => ({ date: p.dateEcheance || null, assignee: true }),
            resoudreModeleParId: modele, obtenirEchelleResolue: (id) => modele('echelle', id),
            obtenirInterventionsEtudiant: () => [], aDesInfosConfidentielles: () => false, obtenirStatutJetonsEtudiant: () => ({}),
            obtenirTermeProduction: (c, maj) => { const t = c === 'pluriel' ? 'artefacts' : 'artefact'; return maj ? t[0].toUpperCase() + t.slice(1) : t; },
            accordTermeProduction: (mot, nb) => ({ meilleur: nb > 1 ? 'meilleurs' : 'meilleur', recent: nb > 1 ? 'récents' : 'récent', tous: nb > 1 ? 'tous' : 'tout' }[mot] || mot)
        }, globaux) });
    win = b.win;
    win.calculerEtStockerIndicesCP();
    store.test_indicesAssiduite = { sommatif: { [ALICE]: 1, [BOREAL]: 1, [CHLOE]: 1 } };   // présent·es à tout : l'assiduité est connue
    return Object.assign(b, { store, insertions, indices: (da) => win.calculerTousLesIndices(da), interne: win.__audit[AFFICHAGE],
        alerte: (da) => { win.__audit['tableau-bord-apercu.js'].afficherAlerteNonParticipation([{ da, nom: 'Inventé', prenom: 'Prénom',
            sommatif: { assiduite: 1, completion: 0, performance: 0, nbEvaluations: 0 }, alternatif: { assiduite: 1, completion: 0, performance: 0 } }]); return insertions.length; } });
}
const texte = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/[\s\u00A0]+/g, ' ');

const NON_PARTICIPATION = { niveau: 3, label: 'Non-participation' };
const C1 = 'Des niveaux sont inscrits aux cibles. La RàI ne les lit pas encore.';
const C3 = 'Moyenne pondérée des niveaux retenus aux cibles';

describe('P1 · « Non-participation » : un niveau inscrit aux cibles l\'écarte, et lui seul', () => {
    const attend = (b, da) => {
        expect(b.win.determinerNiveauRaiPedagogique(da)).toMatchObject({ niveau: 0, label: 'En attente', description: C1 });
        expect(b.win.determinerCibleIntervention(da)).toMatchObject({ niveau: 0, cible: 'En attente' });
        expect(b.alerte(da)).toBe(0);
    };
    const nonParticipe = (b, da) => {
        expect(b.win.determinerNiveauRaiPedagogique(da)).toMatchObject(NON_PARTICIPATION);
        expect(b.win.determinerCibleIntervention(da)).toMatchObject({ niveau: 3, cible: 'Non-participation' });
        expect(b.alerte(da)).toBe(1);
    };
    it('un niveau inscrit par une production : « En attente » et le texte C1, sur la carte, la cible et l\'alerte', () => {
        attend(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '3')] }), BOREAL);
    });
    it('S1 : un niveau inscrit par une observation ou une conversation, sans production, l\'écarte aussi', () => {
        for (const origine of ['observation', 'conversation']) attend(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '1', { productionId: null, origine })] }), BOREAL);
    });
    it('un niveau inscrit par une production diagnostique : une trace, l\'élève n\'est pas en « Non-participation »', () => {
        const productions = [prod(1), prod(2), prod(3, { type: 'diagnostique', diagnostique: true })];
        attend(banc('cibles', { productions, inscriptions: [I(BOREAL, 'cib-a', '2', { productionId: 'P3' })] }), BOREAL);
    });
    it('aucune inscription : inchangé, « Non-participation »', () => {
        nonParticipe(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '3')] }), CHLOE);
    });
    it('la seule inscription est annulée ; une autre, non annulée, suffit', () => {
        const annulee = I(BOREAL, 'cib-a', '3');
        nonParticipe(banc('cibles', { inscriptions: [annulee, annuler(annulee)] }), BOREAL);
        attend(banc('cibles', { inscriptions: [annulee, annuler(annulee), I(BOREAL, 'cib-b', '2')] }), BOREAL);
    });
    it('une inscription dans un autre ensemble de cibles : « Non-participation »', () => {
        nonParticipe(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '3', { ensembleId: 'AUTRE' })] }), BOREAL);
    });
    it('une remarque sans niveau, ou le niveau « sans donnée » de la pratique : il n\'y a rien à lire, « Non-participation »', () => {
        nonParticipe(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', null)] }), BOREAL);
        nonParticipe(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '0')] }), BOREAL);
    });
    it('hors « Par standards », une inscription qui traîne ne change rien au classement', () => {
        for (const type of ['standards', 'sommative']) nonParticipe(banc(type, { inscriptions: [I(BOREAL, 'cib-a', '3')] }), BOREAL);
    });
});

describe('P2 · une production jugée par ses cibles', () => {
    const lignes = (b, da) => texte(b.interne.genererSectionProductions(da));
    it('« Niveau inscrit » pour P1, « Non remis » pour P2 qui n\'a rien ; le niveau n\'est pas répété (S2)', () => {
        const t = lignes(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '3'), I(BOREAL, 'cib-b', '2', { productionId: null })] }), BOREAL);
        expect(t).toMatch(/Travail 1 Travail 1 Niveau inscrit 2026/);
        expect(t).toMatch(/Travail 2 Travail 2 Non remis 2026/);
    });
    it('l\'inscription annulée, l\'inscription d\'une autre personne, une pratique hybride : « Non remis »', () => {
        const i = I(BOREAL, 'cib-a', '3');
        expect(lignes(banc('cibles', { inscriptions: [i, annuler(i)] }), BOREAL)).not.toContain('Niveau inscrit');
        expect(lignes(banc('cibles', { inscriptions: [i] }), CHLOE)).not.toContain('Niveau inscrit');
        expect(lignes(banc('standards', { inscriptions: [i] }), BOREAL)).not.toContain('Niveau inscrit');
    });
});

describe('P3 · la performance est la note des cibles', () => {
    const inscriptions = () => [I(BOREAL, 'cib-a', '3'), I(BOREAL, 'cib-b', '4')];
    it('« Engagement ACP » et « Accompagnement » : 87,5 % et la méthode ; aucune « meilleure production »', () => {
        const b = banc('cibles', { inscriptions: inscriptions() });
        const acp = texte(b.interne.genererSectionMobilisationEngagement(BOREAL));
        expect(acp).toContain(`Performance 87,5 % • ${C3}`);
        expect(acp).toContain(`Indice P = 87,5 % — ${C3}`);
        expect(acp).not.toMatch(/meilleur|portfolio/i);
        expect(texte(b.interne.genererSectionAccompagnement(BOREAL))).toContain(`Performance globale (P) : 87,5 % ${C3}`);
    });
    it('une cible en attente : aucun chiffre', () => {
        const b = banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '3')] });
        expect(texte(b.interne.genererSectionMobilisationEngagement(BOREAL))).toContain(`Performance — • ${C3}`);
        expect(texte(b.interne.genererSectionAccompagnement(BOREAL))).toMatch(/Performance globale \(P\) : —/);
    });
    it('affichage seulement : `noteDuCoursAffichee` ne répond toujours pas, aucun niveau RàI ne se calcule', () => {
        const b = banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '1'), I(BOREAL, 'cib-b', '1')] });
        expect(b.indices(BOREAL).P).toBe(25);
        expect(b.win.noteDuCoursAffichee(BOREAL, b.indices(BOREAL))).toBe(null);
        expect(b.win.determinerNiveauRaiPedagogique(BOREAL).niveau).toBe(0);
    });
    it('le second seuil plafonne : la méthode le dit', () => {
        const b = banc('cibles', { inscriptions: inscriptions() });
        const lire = b.win.NoteCibles.lireEleve;
        b.win.NoteCibles = Object.assign({}, b.win.NoteCibles, { lireEleve: (...a) => { const e = lire(...a); return Object.assign({}, e, { note: Object.assign({}, e.note, { plafonnement: { applique: true } }) }); } });
        expect(b.win.ProfilCibles.noteDuCours(BOREAL)).toEqual({ texte: '87,5\u00A0%', methode: `${C3}, plafonnée par le second seuil` });
    });
});

describe('P4 · le rapport de bilan', () => {
    const lignes = (b, da) => b.win.genererRapportAPI(da).split('\n');
    it('une ligne par cible, « en attente » sans niveau (S3) ; aucune production comptée : « Complétion : — »', () => {
        const l = lignes(banc('cibles', { copies: [], inscriptions: [I(BOREAL, 'cib-a', '3')] }), BOREAL);
        expect(l).toContain('Complétion : —');
        expect(l).toContain('La lecture analytique : 3 · Acquis');
        expect(l).toContain('La structure : en attente');
    });
    it('hors « Par standards » : aucune ligne de cible, et la fraction reste écrite quand il y a des productions', () => {
        const l = lignes(banc('standards', { inscriptions: [I(ALICE, 'cib-a', '3')] }), ALICE);
        expect(l.join('\n')).not.toContain('La lecture analytique');
        expect(l.find(x => x.startsWith('Complétion'))).toMatch(/^Complétion : 100\u00A0% \(1 remises \/ 1 productions\)$/);
    });
});

describe('P5 · « Calculée sur les N … » vient du calcul de la note', () => {
    const productions = Array.from({ length: 8 }, (_, i) => prod(i + 1, { type: 'artefact-portfolio' }));
    const phrase = (nb, portfolio) => {
        const b = banc('standards', { productions, copies: productions.slice(0, nb).map((p, i) => copie(ALICE, i + 1, 70 + i)),
            configuration: { portfolio: Object.assign({}, PRATIQUES.standards.portfolio, portfolio || {}) } });
        b.store.test_modalitesEvaluation = { nombreARetenir: 3, methodeSelectionArtefacts: 'recents' };   // l'ancien réglage du trimestre : plus lu
        return (texte(b.interne.genererSectionAccompagnement(ALICE)).match(/Calculée sur [^(]*?artefacts?/) || [null])[0];
    };
    it('la pratique en retient 6 : « les 6 meilleurs », et jamais plus que ce qui est évalué', () => {
        expect(phrase(8)).toBe('Calculée sur les 6 meilleurs artefacts');
        expect(phrase(4)).toBe('Calculée sur les 4 meilleurs artefacts');
        expect(phrase(1)).toMatch(/^Calculée sur l[ea] meilleur artefact$/);
    });
    it('la méthode est celle de la pratique', () => {
        expect(phrase(8, { methodeSelection: 'recents', nombreARetenir: 2 })).toBe('Calculée sur les 2 plus récents artefacts');
        expect(phrase(8, { methodeSelection: 'tous' })).toBe('Calculée sur tous les artefacts');
    });
});

describe('P6 · un compte par sorte de jeton', () => {
    const J = (nom, utilises, total) => ({ nom, utilises, total, restants: Math.max(0, total - utilises) });
    const comptes = (statut, declares) => banc('standards', { globaux: { jetonsDeclares: () => (declares ? { actif: true } : null) } }).interne._comptesDesJetons(statut);
    const insecable = (...l) => l.map(t => t.replace(/ /g, '\u00A0'));   // un compte ne se coupe pas d'une ligne à l'autre
    it('chaque sorte a son nombre et son maximum ; rien n\'est additionné', () => {
        expect(comptes({ d: J('Jeton de délai', 1, 2), r: J('Jeton de reprise', 0, 3), c: J('Jeton de reprise ciblée', 2, 2) }, true))
            .toEqual(insecable('Délai : 1 / 2', 'Reprise : 0 / 3', 'Reprise ciblée : 2 / 2'));
    });
    it('une sorte non offerte ne paraît pas, sauf si un jeton en est déjà appliqué ; sans maximum, le nombre seul', () => {
        expect(comptes({ d: J('Jeton de délai', 0, 2), r: J('Jeton de reprise', 0, 0) }, true)).toEqual(insecable('Délai : 0 / 2'));
        expect(comptes({ d: J('Jeton de délai', 1, 2), r: J('Jeton de reprise', 0, 2) }, false)).toEqual(insecable('Délai : 1'));
        expect(comptes({ d: J('Jeton de délai', 3, Infinity) }, true)).toEqual(insecable('Délai : 3'));
    });
    it('l\'encadré : les comptes séparés, ni barre ni « utilisés » ; absent quand il n\'y a rien à dire', () => {
        const b = banc('standards', { globaux: { jetonsDeclares: () => ({ actif: true }) } });
        const html = b.interne._genererBlocGestionJetons({ d: J('Jeton de délai', 0, 2), r: J('Jeton de reprise', 0, 2) }, [], [], ALICE);
        expect(texte(html)).toContain('Délai : 0 / 2 · Reprise : 0 / 2');
        expect(html).not.toContain('jetons-progression');
        expect(texte(html)).not.toContain('utilisés');
        expect(b.interne._genererBlocGestionJetons({}, [], [], ALICE)).toBe('');
    });
});

describe('P7 · la ligne du calcul en cumulative', () => {
    it('poids et diviseur arrondis, avec la virgule', () => {
        const poids = [6.67, 6.67, 6.67, 6.67, 6.67, 6.67, 6.67, 6.67, 40];
        expect(String(poids.reduce((t, p) => t + p, 0)).length).toBeGreaterThan(8);   // la somme flottante du constat
        const productions = poids.map((p, i) => prod(i + 1, { ponderation: p }));
        const b = banc('sommative', { productions, copies: productions.map((p, i) => copie(ALICE, i + 1, 80)) });
        const t = texte(b.interne._genererNoteSessionSommative(ALICE));
        expect(t).toMatch(/80(,0)? × 6,67 \+/);
        expect(t).toMatch(/÷ 93,36 =/);
        expect(t).not.toMatch(/\d\.\d/);
    });
});

/*
 * JOURNAL DE BREAK-TEST (30 déc. 2026) — dix-huit mutations du code, une à la fois, chacune rougit au moins un essai :
 *   P1 la garde de la carte (5), de la cible (4), le filtre de l'alerte (4), les annulées (2), l'ensemble (1), la remarque
 *   sans niveau (1), le « sans donnée » (1) · P2 la cellule (1) · P3 la fiche (2), la carte (1), le second seuil (1) ·
 *   P4 le tiret (1), les cibles (1) · P5 le nombre remis à 3 (2) · P6 le maximum fixe (1), la sorte non offerte (1) ·
 *   P7 le poids (1), le diviseur (1).
 */
