/**
 * PORTRAIT DE FIN DE TRIMESTRE, LOT 3 — CE QU'UN TRIMESTRE CLOS LAISSE ENCORE ÉCRIRE (24 déc. 2026).
 *
 * Décision 5 du cadrage (Grégoire, 24 déc. 2026) : dans un trimestre clos, sans « Permission d'écriture », on peut
 * encore ajouter l'appréciation des élèves, l'auto-réflexion et « Ce que je retiens de ce groupe ». RIEN D'AUTRE.
 *
 * Ce banc charge `js/modes.js` et `js/bilan-reflexif-core.js` RÉELS (db, document et témoin en doublure ; trimestre
 * fictif `a2031`) et verrouille :
 *   A — la liste fermée tient en UN endroit et porte exactement trois noms ;
 *   B — ces trois clés s'écrivent dans un trimestre clos, par le refus commun (`refuserSiTrimestreClos`) et par
 *       `sauvegarderDonneesSelonMode` ;
 *   C — tout le reste est encore refusé, y compris un nom VOISIN (préfixe seul, nom allongé) ;
 *   D — le questionnaire et le parcours du bilan, qui écrivaient par `db.setSync` hors du refus, le demandent
 *       maintenant ; l'ouverture (écriture discrète) n'écrit rien et se tait ;
 *   E — l'import des réponses au questionnaire et la suppression des résultats demandent le refus AVANT d'écrire.
 *
 * CONTRE-ÉPREUVES : chaque garde est rejouée sur une source MUTÉE en mémoire (copie temporaire) et doit rougir ; une
 * mutation qui ne remplace rien est refusée (« Témoin inerte »).
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const T = 'a2031';
const dossier = mkdtempSync(path.join(os.tmpdir(), 'portrait-clos-'));
afterAll(() => rmSync(dossier, { recursive: true, force: true }));

/** Une copie mutée d'un fichier du projet, rendue par son chemin relatif à la racine (ce que `chargerScript` lit). */
function muter(fichier, avant, apres) {
    const source = lire(fichier);
    if (!source.includes(avant)) throw new Error('Témoin inerte : « ' + avant.slice(0, 60) + ' » absent de ' + fichier);
    const cible = path.join(dossier, Math.random().toString(36).slice(2) + '-' + path.basename(fichier));
    writeFileSync(cible, source.replace(avant, apres));
    return path.relative(racine, cible);
}

function monter({ archive = true, temp = false, modes = 'js/modes.js', core = 'js/bilan-reflexif-core.js' } = {}) {
    const appels = [];
    const ecrit = {};
    const db = {
        getSync: (k, d) => (k in ecrit ? ecrit[k] : (d === undefined ? null : d)),
        setSync: (k, v) => { ecrit[k] = v; return true; },
        removeSync: (k) => { delete ecrit[k]; },
        get: async () => null, set: async () => {},
        enregistrerGardeEcriture: () => {}, surEcriture: () => {},
        _ecritureAutorisee: () => true,
        async modifier(k, mutateur, defaut) {
            const valeur = await mutateur(k in ecrit ? ecrit[k] : defaut);
            if (valeur !== undefined) ecrit[k] = valeur;
            return valeur;
        }
    };
    const cle = (k) => T + '_' + k;
    const classes = new Set(temp ? ['mode-ecriture-temp'] : []);
    const document = {
        addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
        getElementById: () => null,
        body: { setAttribute() {}, getAttribute: () => null, addEventListener() {}, appendChild() {},
            classList: { contains: (c) => classes.has(c), add() {}, remove() {}, toggle() {} } }
    };
    const win = {
        addEventListener() {}, removeEventListener() {}, obtenirTrimestreId: () => T, cle,
        estTrimestreArchive: () => archive,
        temoinEnregistrement: {
            enregistre: (k) => appels.push(['enregistre', k]),
            nonEnregistre: (raison, geste, k) => appels.push(['nonEnregistre', raison, geste, k]),
            fermer: () => {}
        }
    };
    const notifications = { succes() {}, erreur() {}, warning() {}, info() {} };
    chargerScript(modes, { db, cle, document, notifications, obtenirPreference: () => null, definirPreference: () => {} }, win);
    chargerScript(core, { db, cle, document }, win);
    return { win, appels, ecrit, Core: win.BilanReflexifCore };
}

const OUVERTES = [T + '_appreciationEnseignement_gc_GC_A1', T + '_autoreflexionBilan', T + '_portraitGroupe_gc_GC_A1'];
const FERMEES = [
    T + '_resultatsBilan', T + '_questionnaireBilan', T + '_parcoursBilan', T + '_notesLivrees',
    T + '_evaluationsSauvegardees', T + '_groupeEtudiants',
    // Les VOISINS : le préfixe d'une famille sans groupe-cours, un nom allongé, un nom raccourci.
    T + '_appreciationEnseignement_gc_', T + '_portraitGroupe_gc_', T + '_appreciationEnseignement',
    T + '_autoreflexionBilan_gc_GC_A1', T + '_autoreflexionBilanCopie', T + '_portraitGroupe'
];

describe('Portrait, lot 3 — la liste fermée de ce qu\'un trimestre clos laisse écrire', () => {
    it('A1 — exactement trois noms, figés, exportés par modes.js', () => {
        const { win } = monter();
        expect(JSON.parse(JSON.stringify(win.CLES_OUVERTES_AU_TRIMESTRE_CLOS))).toEqual([
            { nom: 'appreciationEnseignement_gc_', parGroupeCours: true },
            { nom: 'autoreflexionBilan', parGroupeCours: false },
            { nom: 'portraitGroupe_gc_', parGroupeCours: true }
        ]);
        expect(Object.isFrozen(win.CLES_OUVERTES_AU_TRIMESTRE_CLOS)).toBe(true);
        expect(Object.isFrozen(win.CLES_OUVERTES_AU_TRIMESTRE_CLOS[0])).toBe(true);
    });

    it('A2 — la liste ne vit qu\'à un endroit : aucun autre fichier de js/ ne nomme l\'exception', () => {
        const source = lire('js/modes.js');
        expect(source.split('CLES_OUVERTES_AU_TRIMESTRE_CLOS = Object.freeze').length).toBe(2);
        // Le refus lui-même ne connaît aucun nom de clé : il demande à la liste.
        const refus = tranche(source, 'function _trimestreClosRefuse(', '\n}\n');
        expect(refus).toMatch(/_ouverteAuTrimestreClos\(/);
        expect(refus).not.toMatch(/appreciationEnseignement|autoreflexionBilan|portraitGroupe/);
    });

    it('B1 — les trois clés ne sont pas refusées dans un trimestre clos, et le témoin ne dit rien', () => {
        const b = monter();
        OUVERTES.forEach((k) => expect(b.win.refuserSiTrimestreClos(k, 'Geste'), k).toBe(false));
        expect(b.appels).toEqual([]);
    });

    it('B2 — l\'auto-réflexion s\'écrit par sauvegarderDonneesSelonMode dans un trimestre clos', () => {
        const b = monter();
        expect(b.win.sauvegarderDonneesSelonMode('autoreflexionBilan', { reponses: {} })).toBe(true);
        expect(b.ecrit[T + '_autoreflexionBilan']).toEqual({ reponses: {} });
    });

    it('C1 — tout le reste est refusé, voisins compris, et le témoin le dit', () => {
        const b = monter();
        FERMEES.forEach((k) => expect(b.win.refuserSiTrimestreClos(k, 'Geste'), k).toBe(true));
        expect(b.appels).toHaveLength(FERMEES.length);
        expect(b.appels.every((a) => a[0] === 'nonEnregistre')).toBe(true);
    });

    it('C2 — « Permission d\'écriture » ouvre encore tout ; un trimestre ouvert ne refuse rien', () => {
        const permis = monter({ temp: true });
        const ouvert = monter({ archive: false });
        FERMEES.concat(OUVERTES).forEach((k) => {
            expect(permis.win.refuserSiTrimestreClos(k, 'Geste'), k).toBe(false);
            expect(ouvert.win.refuserSiTrimestreClos(k, 'Geste'), k).toBe(false);
        });
    });

    it('Contre-épreuve B — sans l\'exception, les trois clés sont refusées', () => {
        const mute = muter('js/modes.js',
            "if (_ouverteAuTrimestreClos(String(cleEffective).slice(trimestreId.length + 1))) return false;", '');
        const b = monter({ modes: mute });
        OUVERTES.forEach((k) => expect(b.win.refuserSiTrimestreClos(k, 'Geste'), k).toBe(true));
    });

    it('Contre-épreuve C — une exception par simple préfixe ouvrirait les voisins', () => {
        const mute = muter('js/modes.js',
            "return e.parGroupeCours ? (nomCourt.indexOf(e.nom) === 0 && nomCourt.length > e.nom.length) : nomCourt === e.nom;",
            "return nomCourt.indexOf(e.nom) === 0;");
        const b = monter({ modes: mute });
        const passes = FERMEES.filter((k) => b.win.refuserSiTrimestreClos(k, 'Geste', true) === false);
        expect(passes.sort()).toEqual([
            T + '_appreciationEnseignement_gc_', T + '_autoreflexionBilanCopie', T + '_autoreflexionBilan_gc_GC_A1', T + '_portraitGroupe_gc_'
        ].sort());
    });
});

describe('Portrait, lot 3 — le questionnaire et le parcours d\'un trimestre clos ne changent plus', () => {
    it('D1 — sauvegarderQuestionnaire et sauvegarderParcours refusent, et le témoin le dit', () => {
        const b = monter();
        b.Core.etat.questionnaire = { blocs: [] };
        b.Core.etat.parcours = { etapes: [] };
        expect(b.Core.sauvegarderQuestionnaire()).toBe(false);
        expect(b.Core.sauvegarderParcours()).toBe(false);
        expect(b.ecrit).toEqual({});
        expect(b.appels.map((a) => [a[0], a[3]])).toEqual([
            ['nonEnregistre', T + '_questionnaireBilan'], ['nonEnregistre', T + '_parcoursBilan']
        ]);
    });

    it('D2 — l\'ouverture (écriture discrète) n\'écrit rien et se tait', () => {
        const b = monter();
        b.Core.etat.questionnaire = { blocs: [] };
        b.Core.etat.parcours = { etapes: [] };
        expect(b.Core.sauvegarderQuestionnaire({ discret: true })).toBe(false);
        expect(b.Core.sauvegarderParcours({ discret: true })).toBe(false);
        expect(b.ecrit).toEqual({});
        expect(b.appels).toEqual([]);
    });

    it('D3 — trimestre ouvert, ou « Permission d\'écriture » : les deux s\'écrivent comme avant', () => {
        [monter({ archive: false }), monter({ temp: true })].forEach((b) => {
            b.Core.etat.questionnaire = { blocs: ['Q'] };
            b.Core.etat.parcours = { etapes: ['P'] };
            expect(b.Core.sauvegarderQuestionnaire()).toBe(true);
            expect(b.Core.sauvegarderParcours()).toBe(true);
            expect(Object.keys(b.ecrit).sort()).toEqual([T + '_parcoursBilan', T + '_questionnaireBilan']);
        });
    });

    it('Contre-épreuve D — sans la demande de refus, le questionnaire d\'un trimestre clos s\'écrit', () => {
        const mute = muter('js/bilan-reflexif-core.js',
            "if (_refuseAuTrimestreClos(CLE_QUESTIONNAIRE(), 'Modifier le questionnaire', options)) return false;", '');
        const b = monter({ core: mute });
        b.Core.etat.questionnaire = { blocs: [] };
        b.Core.sauvegarderQuestionnaire();
        expect(Object.keys(b.ecrit)).toEqual([T + '_questionnaireBilan']);
    });

    it('D4 — l\'ouverture de Labo › Bilan n\'écrit pas d\'auto-réflexion vide dans un trimestre clos', () => {
        // La clé est de la liste ouverte : c'est l'initialisation elle-même qui doit s'abstenir (jugé aussi dans le
        // navigateur : tests/integration/portrait-trimestres-clos-2026-12-24.spec.js, clés avant et après).
        const source = lire('js/bilan-reflexif.js');
        const garde = source.split('\n').filter((l) => /estTrimestreArchive\(\)\)\) sauvegarderReflexion\(\);/.test(l));
        expect(garde).toHaveLength(1);
        // Aucun autre appel d'initialisation à sauvegarderReflexion dans ce fichier.
        expect(source.split('sauvegarderReflexion();').length - 1).toBe(1);
    });
});

describe('Portrait, lot 3 — les résultats du questionnaire d\'un trimestre clos ne changent plus', () => {
    it('E1 — importer, charger la démonstration et supprimer demandent le refus AVANT d\'écrire', () => {
        const csv = lire('js/bilan-reflexif-csv.js');
        const confirmer = tranche(csv, 'function confirmerImport()', '\n}\n');
        expect(confirmer.indexOf('_resultatsRefusesAuTrimestreClos(')).toBeGreaterThan(-1);
        expect(confirmer.indexOf('_resultatsRefusesAuTrimestreClos(')).toBeLessThan(confirmer.indexOf('db.setSync('));
        const demo = tranche(csv, 'function chargerResultatsDemo()', '\n}\n');
        expect(demo.indexOf('_resultatsRefusesAuTrimestreClos(')).toBeLessThan(demo.indexOf('db.setSync('));
        expect(demo.indexOf('_resultatsRefusesAuTrimestreClos(')).toBeGreaterThan(-1);
        const rapport = tranche(lire('js/bilan-reflexif-rapport.js'), 'async function supprimerResultats()', '\n}\n');
        expect(rapport.indexOf('refuserSiTrimestreClos(CLE_RESULTATS()')).toBeGreaterThan(-1);
        expect(rapport.indexOf('refuserSiTrimestreClos(CLE_RESULTATS()')).toBeLessThan(rapport.indexOf('db.removeSync('));
    });

    it('E2 — la zone de l\'appréciation, l\'auto-réflexion et le portrait portent la classe qui dégèle leurs champs', () => {
        expect(lire('js/bilan-reflexif-csv.js')).toMatch(/ID_ZONE \+ '" class="ouvert-au-trimestre-clos"/);
        const ecran = lire('js/bilan-reflexif.js');
        expect(ecran).toMatch(/id="bilan-vue-reflexion" class="bilan-vue ouvert-au-trimestre-clos"/);
        expect(ecran).toMatch(/id="portrait-zone" class="ouvert-au-trimestre-clos"/);
        // Et nulle part ailleurs dans js/ : la classe ne se pose que sur ces trois zones.
        const index = lire('index.html');
        expect(index.split(':not(.ouvert-au-trimestre-clos *)').length - 1).toBe(6);
    });
});
