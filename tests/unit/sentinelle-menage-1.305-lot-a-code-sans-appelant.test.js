import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// SENTINELLE — 1.305, LOT A DU MÉNAGE : LE CODE SANS APPELANT NE REVIENT PAS (#469, #1128, #1368).
// Consigne : CONSIGNE-2026-12-27-menage-du-code.md, lot A. Rapport : plans de travail/RAPPORT-2026-12-27-menage-du-code.md.
//
// Ce que le lot retire, après recherche de chaque nom dans js/, les pages HTML, les `data-action`, les chaînes et
// `window.` : une fonction d'export PDF (#1128), des fonctions des grilles, des cartouches, des productions, de
// l'import et l'ancien formulaire de séances de l'horaire (#469), puis trois méthodes du contrat des pratiques et
// les aides qui ne servaient qu'à elles (#1368). Rien de tout cela n'était atteint par un écran.
//
// Ce que cette sentinelle tient : (1) aucun de ces noms ne revient, ni défini, ni appelé, ni en chaîne, ni au
// registre des noms protégés ; (2) le contrat allégé accepte une pratique à six méthodes et refuse toujours celle
// à qui il en manque une.
//
// BREAK-TEST (27 déc. 2026) : jouée sur la 1.304.0 (9edeb4e), les deux premiers essais rougissent (les noms y sont) et
// le troisième aussi (le registre y exige encore `detecterDefis`).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sansCommentaires = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*(\/\/|<!--)/.test(l)).map((l) => l.replace(/\s\/\/ .*$/, '')).join('\n');
function listerJs(dossier) {
    return readdirSync(dossier, { withFileTypes: true }).flatMap((e) => e.isDirectory()
        ? (e.name === 'libs' ? [] : listerJs(path.join(dossier, e.name)))
        : (e.name.endsWith('.js') ? [path.join(dossier, e.name)] : []));
}
const SOURCES = [...listerJs(path.join(racine, 'js')), path.join(racine, 'index.html')]
    .map((f) => ({ fichier: path.relative(racine, f), code: sansCommentaires(readFileSync(f, 'utf8')) }));

const RETIRES = [
    // #1128
    'exporterToutesEchellesPDF', 'exporterToutesEchelles',
    // #469
    'supprimerGrilleDepuisSidebar',
    'obtenirCartouchesGrille', 'lireLigneCommentaire', 'ajouterCartoucheAGrille', 'exporterCartoucheActive', 'parserMarkdownCartouche',
    'synchroniserGrilles', 'gererPortfolio', 'chargerArtefactsDisponibles',
    'previsualiserConfigComplete',
    'afficherFormulaireSeancesDynamique', 'genererFormulaireSeance', 'rafraichirFormulairesSeances', 'ajouterFormulaireSeance',
    'supprimerFormulaireSeance', 'annulerAjoutSeance', 'confirmerSeances', 'genererOptionsGroupes', 'genererOptionsHeureDebut',
    'genererOptionsHeureFin', 'genererOptionsDuree', 'calculerHeureFinPeriodes', 'seancesEnCours',
    // #1368
    'detecterDefis', 'genererCibleIntervention', 'obtenirDonneesProfil', 'calculerNiveauRai',
    '_calculerTendance', '_calculerStatistiques', '_calculerMoyennesCriteresRecents', '_diagnostiquerForcesChallenges',
    '_calculerIndicesTroisDerniersArtefacts', '_identifierPatternActuel', '_determinerCibleIntervention',
    '_lireArtefactsPortfolio', '_obtenirInterventionConfiguree', '_obtenirTableConversionNiveaux', '_convertirNiveauEnScore',
    '_obtenirSeuil', '_obtenirGrilleReference', '_obtenirDescriptionPalier'
];

describe('1.305, lot A · le code sans appelant ne revient pas', () => {

    it('1. aucun des noms retirés ne survit dans js/ ni dans index.html : ni défini, ni appelé, ni en chaîne', () => {
        const survivants = [];
        for (const { fichier, code } of SOURCES) {
            for (const nom of RETIRES) {
                if (new RegExp('(^|[^A-Za-z0-9_$])' + nom.replace(/\$/g, '\\$') + '($|[^A-Za-z0-9_$])').test(code)) survivants.push(`${fichier} : ${nom}`);
            }
            // `identifierPattern` et `interpreterNiveau` : les méthodes des pratiques, pas `identifierPatternActuel` ni
            // `interpreterNiveauAtteint`, qui sont le chemin vivant.
            if (/(^|[^A-Za-z0-9_$])(identifierPattern|interpreterNiveau)\s*\(/.test(code)) survivants.push(`${fichier} : identifierPattern( ou interpreterNiveau(`);
        }
        expect(survivants, 'un nom retiré est revenu').toEqual([]);
        // Témoins : le chemin vivant, lui, est là (la recherche ci-dessus ne passe pas parce que tout serait vide).
        const calculs = SOURCES.find((s) => s.fichier === 'js/profil-etudiant-calculs.js').code;
        expect(calculs).toMatch(/^function identifierPatternActuel\(/m);
        expect(calculs).toMatch(/^function determinerCibleIntervention\(/m);
        expect(SOURCES.find((s) => s.fichier === 'js/cartouches.js').code).toMatch(/^function lireCommentairesTexte\(/m);
        expect(SOURCES.find((s) => s.fichier === 'js/horaire.js').code).toMatch(/^function afficherSeancesExistantes\(/m);
    });

    it('2. `gererPortfolio` et `chargerArtefactsDisponibles` sont sortis du registre des noms protégés (accord de Grégoire, 27 déc.)', () => {
        const registre = JSON.parse(readFileSync(path.join(racine, 'noms_stables.json'), 'utf8'));
        const noms = registre.identifiants['js/productions.js'].noms.map((n) => n.nom);
        expect(noms).not.toContain('gererPortfolio');
        expect(noms).not.toContain('chargerArtefactsDisponibles');
        // Témoin : les autres noms protégés des productions y sont toujours, et leur fonction existe.
        // ↻ 1.306 : le témoin était `afficherTableauProductions`, sortie du registre à son tour (accord de Grégoire).
        expect(noms).toContain('sauvegarderProduction');
        const productions = readFileSync(path.join(racine, 'js', 'productions.js'), 'utf8');
        for (const nom of noms) expect(productions, nom).toMatch(new RegExp('function ' + nom + '\\('));
    });

    it('3. le contrat allégé : une pratique à six méthodes s\'enregistre ; s\'il en manque une, le registre refuse toujours', () => {
        const win = chargerScript('js/pratiques/pratique-registre.js', {
            db: { getSync: (k, d) => (d !== undefined ? d : null), setSync() {}, get: async () => null }, cle: (k) => k
        });
        const pratique = () => ({
            obtenirNom: () => 'Fictive', obtenirId: () => 'fictive', obtenirDescription: () => '',
            calculerPerformance: () => null, calculerCompletion: () => null, calculerDetailsCompletion: () => ({ remis: 0, total: 0 })
        });
        expect(() => win.enregistrerPratique('fictive', pratique())).not.toThrow();
        const incomplete = pratique();
        delete incomplete.calculerDetailsCompletion;
        expect(() => win.enregistrerPratique('fictive-2', incomplete)).toThrow(/calculerDetailsCompletion/);
    });
});
