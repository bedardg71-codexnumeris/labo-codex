/**
 * #1140 — LES GESTES QUI ÉCRIVAIENT DANS UN TRIMESTRE CLOS (14 déc. 2026).
 *
 * Décision de Grégoire (10 déc. 2026, 7 h 19) : dans un trimestre clos, les écritures qui suivent un
 * geste de l'usager sont refusées à voix haute (le témoin dit « Non enregistré – ‹geste› : ce trimestre
 * est clos… », par `refuserSiTrimestreClos` de modes.js) ; les écritures sans geste sont relevées et
 * rapportées, pas fermées ; pas de garde générale dans `db` (#1028).
 * Source : `plans de travail/FICHE-2026-10-22-ecritures-directes-trimestre-clos.md`.
 *
 *   S — travaux-stockage.js RÉEL : un geste sur les copies, la corbeille ou les annotations est refusé
 *       AVANT tout blob effacé ; la machine (`discret`) et l'archivage (#1028) passent ; un trimestre
 *       ouvert ne change rien.
 *   J — denotation-jugements.js RÉEL : « Enregistrer le jugement » refusé rend `null`, rien d'écrit.
 *   G — chaque autre geste relevé par la fiche consulte le refus AVANT sa première écriture.
 *   R — modes.js RÉEL, avec un `cle` qui se conduit comme celui de l'application (une clé absente des registres
 *       n'est PAS namespacée) : le refus se déclenche. L'ancienne sonde `cle('§')` le rendait inerte hors des bancs
 *       (trouvé en Chromium le 14 déc. ; le banc de #1075 namespaçait tout, il ne pouvait pas le voir).
 *
 * Break-test (14 déc.) : `_refuseSiClos` rendant toujours false rougit S.a, S.b et S.c ; le refus retiré
 * d'`ecrireJugementDenotation` rougit J.a ; une garde retirée d'un geste rougit sa ligne de G ; l'ancienne sonde
 * `cle('§')` remise dans `_trimestreClosRefuse` rougit R.a.
 * Données FICTIVES.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (rel) => readFileSync(path.join(racine, rel), 'utf8');

/* ------------------------------------------------------------------ S — les copies */

function stockage({ clos = true, fichiers = [], corbeille = [], annotations = [] } = {}) {
    const store = {
        test_fichiersTravaux: JSON.parse(JSON.stringify(fichiers)),
        test_corbeilleFichiers: JSON.parse(JSON.stringify(corbeille)),
        test_annotationsTravaux: JSON.parse(JSON.stringify(annotations))
    };
    const ecritures = [];
    const blobsEffaces = [];
    const refus = [];
    const db = {
        getSync: (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : d),
        setSync: (k, v) => { ecritures.push(k); store[k] = JSON.parse(JSON.stringify(v)); return true; },
        deleteBlob: async (id) => { blobsEffaces.push(id); },
        remove: async () => {}
    };
    const win = {
        refuserSiTrimestreClos: (k, geste) => { if (!clos) return false; refus.push([k, geste]); return true; }
    };
    const w = chargerScript('js/travaux-stockage.js', {
        db, cle: (k) => 'test_' + k, Image: function () {}, genererIdUnique: (p) => p + Math.random().toString(36).slice(2),
        document: { createElement: () => ({ getContext: () => null }) }, navigator: { storage: null }
    }, win);
    return { S: w.travauxStockage, store, ecritures, blobsEffaces, refus };
}

const F1 = { id: 'F1', etudiantDA: '2000001', productionId: 'P1', nomFichier: 'a.pdf' };
const F2 = { id: 'F2', etudiantDA: '2000002', productionId: 'P1', nomFichier: 'b.pdf' };
const C1 = { id: 'C1', etudiantDA: '2000003', productionId: 'P1', dateSuppression: '2026-12-01T00:00:00.000Z' };

describe('#1140 · S — un geste sur les copies d\'un trimestre clos est refusé, avant tout blob', () => {
    it('S.a importer une copie : rien d\'ajouté, le refus nomme le geste', () => {
        const b = stockage();
        expect(b.S.ajouterFichierTravail({ etudiantDA: '2000001', productionId: 'P1' })).toBeNull();
        expect(b.ecritures).toEqual([]);
        expect(b.refus[0]).toEqual(['test_fichiersTravaux', 'Importer une production reçue']);
    });

    it('S.b corbeille : mettre, restaurer, supprimer définitivement, vider ; aucun blob effacé', async () => {
        const b = stockage({ fichiers: [F1], corbeille: [C1] });
        expect(b.S.deplacerEnCorbeilleLot(['F1'])).toBe(0);
        expect(b.S.restaurerDeCorbeille('C1')).toBe(false);
        expect(await b.S.supprimerDefinitivement('C1')).toBe(false);
        expect(await b.S.viderCorbeille([C1])).toBe(0);
        expect(b.ecritures).toEqual([]);
        expect(b.blobsEffaces).toEqual([]);
        expect(b.refus.map(r => r[1])).toEqual(['Mettre à la corbeille', 'Restaurer de la corbeille', 'Supprimer définitivement', 'Vider la corbeille']);
    });

    it('S.c supprimer, modifier, réassocier une copie : refusé, et l\'appelant le sait', async () => {
        const b = stockage({ fichiers: [F1, F2] });
        expect(await b.S.supprimerFichierTravail('F1')).toBe(false);
        expect(b.S.mettreAJourFichier('F1', { livrableAdditionnel: true })).toBe(false);
        expect(b.S.reassocierFichier('F1', { productionId: 'P2' })).toBe(false);
        expect(b.S.reassocierFichiersBatch({ F2: { productionId: 'P2' } })).toBe(0);
        expect(b.S.mettreAJourFichiersBatch({ F2: { livrableAdditionnel: true } })).toBe(0);
        expect(b.ecritures).toEqual([]);
        expect(b.blobsEffaces).toEqual([]);
        expect(b.store.test_fichiersTravaux).toEqual([F1, F2]);
    });

    it('S.d la machine (discret) et l\'archivage des copies (#1028) passent', async () => {
        const b = stockage({ fichiers: [F1, F2] });
        expect(b.S.mettreAJourFichiersBatch({ F2: { blobStatut: 'present' } }, { discret: true })).toBe(1);
        expect(await b.S.supprimerFichierTravail('F1', { archivage: true })).toBe(true);
        expect(b.blobsEffaces).toEqual(['F1']);
        expect(b.refus).toEqual([]);
        expect(b.store.test_fichiersTravaux.map(f => f.id)).toEqual(['F2']);
    });

    it('S.e trimestre ouvert : rien ne change', async () => {
        const b = stockage({ clos: false, fichiers: [F1], corbeille: [C1] });
        expect(b.S.ajouterFichierTravail({ etudiantDA: '2000009', productionId: 'P1' })).not.toBeNull();
        expect(b.S.deplacerEnCorbeilleLot(['F1'])).toBe(1);
        expect(await b.S.supprimerDefinitivement('C1')).toBe(true);
        expect(b.blobsEffaces).toEqual(['C1']);
    });
});

/* ------------------------------------------------------------------ J — le jugement */

describe('#1140 · J — « Enregistrer le jugement » dans un trimestre clos', () => {
    function jugements(clos) {
        const store = {};
        const db = { getSync: (k, d) => (k in store ? store[k] : d), setSync: (k, v) => { store[k] = v; return true; }, keys: () => Object.keys(store) };
        const win = {
            refuserSiTrimestreClos: () => clos,
            obtenirTrimestreId: () => 'h2026'
        };
        const w = chargerScript('js/pratiques/denotation-jugements.js', { db, cle: (k) => 'h2026_' + k }, win);
        return { J: w.denotationJugements, store };
    }

    it('J.a refusé : null, rien d\'écrit', () => {
        const b = jugements(true);
        expect(b.J.ecrireJugementDenotation('PR1', '2000001', { noteFinale: 80 })).toBeNull();
        expect(b.store).toEqual({});
    });

    it('J.b trimestre ouvert : écrit, vrai', () => {
        const b = jugements(false);
        expect(b.J.ecrireJugementDenotation('PR1', '2000001', { noteFinale: 80 })).toBe(true);
        expect(Object.keys(b.store)).toHaveLength(1);
    });
});

/* ------------------------------------------------------------------ G — les autres gestes */

/**
 * Chaque geste : [fichier, début de la fonction, sa première écriture (ou un repère qui la précède)].
 * Le refus doit paraître entre les deux : avant que le geste écrive quoi que ce soit.
 */
const GESTES = [
    ['js/import-export.js', 'async function executerImportConfigComplete()', 'Défense H'],
    ['js/import-export.js', 'async function executerImportSelectif()', '_ressourcesDesTrimestresSurLesClesNues'],
    ['js/reserve-ouvrir.js', 'async function appliquerReimport()', 'importerGrillesExternes'],
    ['js/travaux-import.js', 'async function importerTous(', 'importEnCours = true'],
    ['js/travaux-import.js', 'async function reimporterFichier(', 'stockerBlob'],
    ['js/modelisation.js', 'function ouvrirFichierLocal()', 'stockerBlob'],
    ['js/modelisation.js', 'async function supprimerFichierModelisation(', 'supprimerBlob'],
    ['js/travaux-doublons-ui.js', 'function appliquerActions()', '_persisterValidationsLot'],
    ['js/travaux-doublons-ui.js', 'function marquerLivrableAdditionnel(', '_persisterValidation('],
    ['js/planification-carte.js', 'function supprimerNoeud(', 'enregistrerPourUndo()'],
    ['js/planification-donnees.js', 'function setDonnees(', 'db.setSync'],
    ['js/planification-donnees.js', 'function importerCarteDepuisTrimestre(', 'importerDepuisBibliotheque'],
    ['js/rencontres.js', '// 1. Le trimestre, s\'il n\'en existe aucun.', 'CoursEntite.creer'],
    ['js/pratiques/modalites-evaluation.js', 'function _ecrire(', 'db.setSync'],
    ['js/pratiques/pratique-manager.js', 'async changerPratiqueActive(', 'db.setSync'],
    ['js/pratiques/pratique-manager.js', 'async sauvegarderPratique(', 'db.setSync'],
    ['js/pratiques/pratique-manager.js', 'async supprimerPratique(', 'db.setSync'],
    ['js/pratiques-gestion.js', 'async function appliquerPratiqueAuCours(', 'appliquerConfigurationPratique(pratiqueId)'],
    // Les trois que la règle CSS ne bloquait qu'à la souris (Tab + Entrée passaient)
    ['js/trimestre-v2-horaires.js', 'async function supprimerHoraireV2()', 'db.setSync'],
    ['js/profil-etudiant-rapport.js', 'function ecrireNotesRapportEnAttente()', 'db.setSync'],
    ['js/donnees-v2.js', 'async function confirmerSuppressionRessource()', 'supprimerPratiqueDefinitivement(id)'],
];

describe('#1140 · G — chaque geste relevé consulte le refus avant d\'écrire', () => {
    it.each(GESTES)('G %s · %s', (fichier, debut, premiereEcriture) => {
        expect(tranche(lire(fichier), debut, premiereEcriture)).toMatch(/refuserSiTrimestreClos|_refuseSiClos\(|_\w+RefuseeTrimestreClos\(|_\w+RefuseTrimestreClos\(/);
    });

    // Les petites fonctions de module qui portent le refus (le cliquet de complexité veut une ligne au geste).
    const PORTEURS = [
        ['js/import-export.js', 'function _importRefuseTrimestreClos('],
        ['js/reserve-ouvrir.js', 'function _reimportRefuseTrimestreClos('],
        ['js/planification-carte.js', 'function _suppressionRefuseeTrimestreClos('],
        ['js/rencontres.js', 'function _serviceRefuseTrimestreClos('],
        ['js/travaux-doublons-ui.js', 'function _refuseSiClos('],
        ['js/travaux-stockage.js', 'function _refuseSiClos(']
    ];
    it.each(PORTEURS)('G.p %s · %s appelle le refus commun', (fichier, debut) => {
        expect(tranche(lire(fichier), debut, '\n    }')).toContain('window.refuserSiTrimestreClos(');
    });

    it('G.x modes.js expose toujours le refus commun', () => {
        expect(lire('js/modes.js')).toMatch(/window\.refuserSiTrimestreClos = _refuserSiTrimestreClos;/);
    });

    it('G.y pas de garde générale dans db (#1028) : db.js ne consulte pas le trimestre clos', () => {
        const dbjs = lire('js/db.js');
        expect(dbjs).not.toMatch(/refuserSiTrimestreClos|estTrimestreArchive/);
    });
});

/* ------------------------------------------------------------------ R — le refus, avec le vrai `cle` */

describe('#1140 · R — le refus commun se déclenche avec un `cle` comme celui de l\'application', () => {
    function monter({ archive = true } = {}) {
        const temoins = [];
        const REGISTRE = ['notesRapport', 'horaires', 'pratiquesConfigurables'];
        const cle = (k) => (REGISTRE.includes(k) ? 'h2026_' + k : k);   // comme trimestres.js : l'inconnue reste nue
        const db = { getSync: () => null, setSync: () => true, enregistrerGardeEcriture() {}, surEcriture() {}, surEchecEcriture() {} };
        const document = {
            addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
            body: { setAttribute() {}, getAttribute: () => null, addEventListener() {}, appendChild() {},
                classList: { contains: () => false, add() {}, remove() {}, toggle() {} } }
        };
        const win = {
            addEventListener() {}, removeEventListener() {}, cle, obtenirTrimestreId: () => 'h2026',
            estTrimestreArchive: () => archive,
            temoinEnregistrement: { enregistre() {}, nonEnregistre: (raison, geste, k) => temoins.push([geste, k]), fermer() {} }
        };
        chargerScript('js/modes.js', { db, cle, document, notifications: { succes() {}, erreur() {}, warning() {}, info() {} },
            obtenirPreference: () => null, definirPreference: () => {} }, win);
        return { win, temoins };
    }

    it('R.a trimestre clos : une clé du trimestre est refusée, et le témoin nomme le geste', () => {
        const b = monter();
        expect(b.win.refuserSiTrimestreClos('h2026_notesRapport', 'Écrire dans « Mes notes »')).toBe(true);
        expect(b.temoins).toEqual([['Écrire dans « Mes notes »', 'h2026_notesRapport']]);
    });

    it('R.b une clé globale ou d\'un autre trimestre passe ; un trimestre ouvert ne refuse rien', () => {
        const b = monter();
        expect(b.win.refuserSiTrimestreClos('cours', 'X')).toBe(false);
        expect(b.win.refuserSiTrimestreClos('a2026_notesRapport', 'X')).toBe(false);
        expect(monter({ archive: false }).win.refuserSiTrimestreClos('h2026_notesRapport', 'X')).toBe(false);
    });
});
