import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';

// SENTINELLE #529 — Lot 3 : les blocs du profil se dessinent d'après la GRILLE
// de l'utilisateur, plus d'après une liste écrite dans le code.
//
// CE QUI EXISTAIT : le tableau `['structure','rigueur','plausibilite','nuance',
// 'francais']` en QUATRE exemplaires — deux dans `profil-etudiant-sections-
// affichage.js`, deux dans `profil-etudiant-diagnostics.js`. Il décrivait la
// grille de Grégoire. Pour toute autre grille, les barres cherchaient des clés
// que le calcul n'avait pas produites : blocs vides, sans explication.
//
// Et un défaut latent que la liste littérale masquait : le nom affiché venait
// d'une cascade de ternaires finissant par `: 'Français'` SANS condition. Tout
// critère non reconnu se serait affiché « Français ».

const RACINE = join(process.cwd(), '..');
const lire = (f) => readFileSync(join(RACINE, f), 'utf8');

let win;
let grilleRef = null;

beforeAll(() => {
    const stubs = {
        // La grille passe par la CHAÎNE RÉELLE : `obtenirGrilleReferenceDepistage`
        // est définie dans ce module même, donc un stub du même nom serait
        // masqué. On alimente ce qu'elle lit vraiment.
        db: {
            get: async () => null,
            getSync: (k, d) => {
                if (k === 'test_grillesTemplates') return grilleRef ? [grilleRef] : [];
                return d !== undefined ? d : null;
            },
            set: async () => {}, setSync: () => {}
        },
        cle: (k) => 'test_' + k,
        echapperHtml: (s) => String(s == null ? '' : s),
        obtenirDonneesSelonMode: () => [],
        obtenirPreference: (k) => (k === 'grilleReferenceDepistage' && grilleRef) ? grilleRef.id : null,
        obtenirEtudiantsCoursActif: () => [],
        afficherNotificationCopiee: () => {},
        afficherSection: () => {},
        afficherSousSection: () => {},
        calculerTousLesIndices: () => ({ A: 0, C: 0, P: 0, M: 0, E: 0 }),
        obtenirSeuil: () => 0.7,
        chargerSeuilsInterpretation: () => ({}),
        estEtudiantExclu: () => false,
        filtrerEtudiantsParMode: (arr) => arr,
        estModeeLectureSeule: () => false,
        genererSeancesCompletes: () => {},
        calculerEtSauvegarderIndicesAssiduite: () => {},
        calculerEtStockerIndicesCP: () => {}
    };
    win = chargerScript('js/profil-etudiant-helpers.js', stubs);
});

describe('#529 Lot 3 · les critères affichés viennent de la grille', () => {

    // ↻ 1.278 (lot C des traces, 16 déc. 2026) : trois cas lisaient `criteresDeLaGrillePourAffichage`, la liste des barres
    // de « Forces et défis ». Les barres sont parties, la fonction avec elles : l'onglet liste TOUS les critères du cours
    // par leur nom (`CriteresDuCours.lister`, QC4), sans passer par la grille de référence. Ce que ces cas tenaient
    // (les critères de l'utilisateur, dans son ordre, aucun inventé, aucun nom vide) est tenu sur le nouveau lecteur par
    // sentinelle-traces-lot-c-objet-suivi-1-278. Ici reste le constat du retrait, et l'ancre.
    it('la liste des barres est partie avec les barres : ni la fonction, ni son export', () => {
        expect(typeof win.criteresDeLaGrillePourAffichage).toBe('undefined');
        expect(lire('js/profil-etudiant-helpers.js')).not.toMatch(/function criteresDeLaGrillePourAffichage/);
        expect(typeof win.obtenirGrilleReferenceDepistage, 'le module est bien chargé').toBe('function');
    });

    it('ANCRE — la liste SRPNF littérale ne revient dans AUCUN des quatre blocs', () => {
        // Ancre sur le source : c'est la seule façon d'empêcher qu'un futur
        // « correctif rapide » réintroduise le tableau là où il était.
        const fichiers = [
            'js/profil-etudiant-sections-affichage.js',
            'js/profil-etudiant-diagnostics.js',
            'js/profil-etudiant-calculs.js',
            'js/profil-forces-defis.js',
            'js/pratiques/objet-suivi.js'
        ];
        for (const f of fichiers) {
            const source = lire(f);
            // Hors commentaires : on ne veut pas faire rougir la mémoire écrite
            // dans les blocs `//` qui expliquent précisément ce retrait.
            const codeSeul = source
                .split('\n')
                .filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l))
                .join('\n');
            expect(codeSeul, `${f} réintroduit la liste SRPNF littérale`)
                .not.toMatch(/\[\s*'structure'\s*,\s*'rigueur'/);
            expect(codeSeul, `${f} réintroduit les accumulateurs SRPNF littéraux`)
                .not.toMatch(/plausibilite\s*:\s*\[\s*\]/);
        }
    });
});
