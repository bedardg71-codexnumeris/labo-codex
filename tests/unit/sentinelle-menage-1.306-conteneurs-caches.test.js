import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';

// SENTINELLE — 1.306, LA SUITE DU MÉNAGE : LES CONTENEURS CACHÉS DES RÉTROACTIONS ET DES PRODUCTIONS
// NE REVIENNENT PAS (#628, seconde moitié). Rapport : plans de travail/RAPPORT-2026-12-27-suite-du-menage.md.
//
// Trois écrans de la Conception (grilles, cartouches, productions) ont été refaits autour d'un menu et d'une
// fiche. L'ancien écran restait dessous, dans des blocs cachés d'index.html que les scripts continuaient de
// remplir. La 1.305 a retiré celui des grilles. Ici :
//
//   · RÉTROACTIONS — la grille de la cartouche ouverte se lisait dans un `<select>` caché. L'état vit désormais
//     dans la cartouche (`cartoucheActuel.grilleId`) ; l'appelant le passe (`rouvrirCartoucheEnregistree`).
//   · PRODUCTIONS — l'ancien tableau et l'ancienne vue par type ne se dessinaient que dans le bloc caché. Leur
//     seule partie vivante, la zone « À vérifier », a sa fonction (`rafraichirAvertissementsProductions`).
//   · GRILLES — `afficherListeCriteres` et `supprimerCritere`, que plus rien n'atteignait depuis la 1.305.
//
// Douze de ces noms étaient au registre des noms protégés : deux accordés par Grégoire le 27 déc. 2026 à
// 12 h 03, cinq (productions) à 14 h 01, les cinq derniers à 15 h 51 et 15 h 53, dans le fil de la 1.306.
// Les commentaires ne comptent pas : l'histoire peut nommer ce qui est parti.
//
// BREAK-TEST (27 déc. 2026) : jouée sur le sommet de la 1.305 (38ff97bd0), les essais rougissent.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sansCommentaires = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '')
    .split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.replace(/\s\/\/ .*$/, '')).join('\n');
function listerJs(dossier) {
    return readdirSync(dossier, { withFileTypes: true }).flatMap((e) => e.isDirectory()
        ? (e.name === 'libs' ? [] : listerJs(path.join(dossier, e.name)))
        : (e.name.endsWith('.js') ? [path.join(dossier, e.name)] : []));
}
const SOURCES = [...listerJs(path.join(racine, 'js')), path.join(racine, 'index.html')]
    .map((f) => ({ fichier: path.relative(racine, f), code: sansCommentaires(readFileSync(f, 'utf8')) }));
const source = (fichier) => SOURCES.find((s) => s.fichier === fichier).code;

const FONCTIONS = {
    retroactions: ['chargerSelectGrillesRetroaction', 'chargerCartouchesRetroaction'],
    productions: ['afficherTableauProductions', 'afficherToutesLesProductionsParType', 'ajouterProductionAuType',
        'mettreAJourPonderationTotale', 'mettreAJourResumeTypes', 'monterEvaluation', 'descendreEvaluation'],
    grilles: ['afficherListeCriteres', 'supprimerCritere'],
    // Les cinq derniers noms que plus rien n'atteignait (accord de Grégoire, 27 déc. 2026, 15 h 51 et 15 h 53).
    derniers: ['supprimerProduction', 'afficherFormCritere', 'modifierCritere', 'calculerTotalPonderationCriteres', 'afficherChampFormule']
};
const CONTENEURS = {
    retroactions: ['selectGrilleRetroaction', 'selectCartouche', 'aucuneEvalRetroaction', 'listeCartouchesExistants'],
    productions: ['champsPortfolio', 'vueProductionsParType', 'tableauEvaluationsContainer', 'nombreEvaluations',
        'ponderationTotale', 'statutPonderation', 'typesEvaluations'],
    grilles: ['formAjoutCritere', 'totalPonderationCriteres', 'statutPonderationCriteres']
};
const PROTEGES_RETIRES = ['afficherListeCriteres', 'supprimerCritere', 'afficherTableauProductions',
    'mettreAJourPonderationTotale', 'mettreAJourResumeTypes', 'monterEvaluation', 'descendreEvaluation',
    ...FONCTIONS.derniers];

// Le nom entier : `afficherTableauProductionsV2` (donnees-v2.js) et `supprimerCritereGrille`, vivants, ne sont pas visés.
const nomPresent = (code, nom) => new RegExp('(^|[^A-Za-z0-9_$])' + nom + '($|[^A-Za-z0-9_$])').test(code);
// Un identifiant d'élément : posé dans la page (`id="x"`) ou visé par un script (chaîne `'x'`, `"x"`, sélecteur `#x`).
// Une propriété d'objet du même nom (`nombreEvaluations:` dans js/indices.js) n'est pas un élément de la page.
const idPresent = (code, id) => new RegExp('id="' + id + '"|[\'"`]#?' + id + '[\'"`]|#' + id + '($|[^A-Za-z0-9_-])').test(code);

function survivants(noms, present) {
    const trouves = [];
    for (const { fichier, code } of SOURCES) for (const nom of noms) if (present(code, nom)) trouves.push(`${fichier} : ${nom}`);
    return trouves;
}

describe('1.306 · les conteneurs cachés des rétroactions et des productions ne reviennent pas', () => {

    it('1. rétroactions : ni les deux fonctions de l\'ancien écran, ni ses quatre conteneurs cachés', () => {
        expect(SOURCES.length, 'le balayage voit les fichiers').toBeGreaterThan(100);
        expect(survivants(FONCTIONS.retroactions, nomPresent)).toEqual([]);
        expect(survivants(CONTENEURS.retroactions, idPresent)).toEqual([]);
        // Le chemin vivant garde ses points d'ancrage : la sentinelle ne passe pas sur une page vidée.
        for (const id of ['selectionCartouches', 'infoCartouche', 'matriceRetroaction', 'selectGrilleCartouche']) {
            expect(source('index.html'), id).toContain(`id="${id}"`);
        }
    });

    it('2. rétroactions : la grille vient de la cartouche, à l\'enregistrement comme à la suppression', () => {
        const cartouches = source('js/cartouches.js');
        // Après « Créer la cartouche » : la fiche rouvre la cartouche sous la grille de l'écriture.
        expect(cartouches).toMatch(/const grilleId = cartoucheActuel\.grilleId;[\s\S]*?await rouvrirCartoucheEnregistree\(cartoucheActuel\.id, grilleId\);/);
        // Après une suppression : une fiche neuve pour la grille de la cartouche supprimée (le paramètre du geste).
        const suppression = tranche(cartouches, 'async function supprimerCartoucheConfirm(cartoucheId, grilleId)', '\n}\n');
        expect(suppression).toMatch(/await initialiserNouveauCartouche\(grilleId\);/);
        // L'export en PDF lit la cartouche ouverte, sans repli sur un menu.
        const pdf = source('js/export-pdf.js');
        const exportPdf = tranche(pdf, 'async function exporterCartoucheSelectionneeEnPDF(', '\n}\n');
        expect(exportPdf).toContain('const cartouche = window.cartoucheActuel || null;');
    });

    it('3. productions : ni les sept fonctions de l\'ancien tableau, ni ses sept conteneurs cachés', () => {
        expect(survivants(FONCTIONS.productions, nomPresent)).toEqual([]);
        expect(survivants(CONTENEURS.productions, idPresent)).toEqual([]);
        for (const id of ['selectionProductions', 'formulaireProduction', 'zone-avertissements-productions']) {
            expect(source('index.html'), id).toContain(`id="${id}"`);
        }
    });

    it('4. productions : la zone « À vérifier » garde chacun de ses appelants', () => {
        const appels = (fichier) => (source(fichier).match(/rafraichirAvertissementsProductions\(\)/g) || []).length;
        // productions.js : la définition, puis l'arrivée sur la section, la création, la modification et
        // « Typer comme terminale ».
        expect(appels('js/productions.js')).toBe(5);
        expect(appels('js/productions-bibliotheque-ui.js'), 'ajout depuis la bibliothèque').toBe(1);
        expect(appels('js/productions-import-export.js'), 'assistant des catégories').toBe(1);
        expect(appels('js/main.js'), 'après la lecture de la base').toBe(1);
        expect(source('js/productions.js')).toMatch(/async function rafraichirAvertissementsProductions\(\) \{\s*const productions = await db\.get\(getCleProductions\(\)\) \|\| \[\];\s*afficherAvertissementsProductions\(productions\);\s*\}/);
    });

    it('5. grilles : la liste compacte de l\'ancien éditeur et son bouton « Supprimer » ne reviennent pas', () => {
        expect(survivants(FONCTIONS.grilles, nomPresent)).toEqual([]);
        // Le bouton vivant, lui, est là.
        expect(source('js/grilles.js')).toMatch(/^async function supprimerCritereGrille\(/m);
    });

    it('7. les cinq derniers noms sans bouton et le bloc caché des grilles ne reviennent pas', () => {
        expect(survivants(FONCTIONS.derniers, nomPresent)).toEqual([]);
        expect(survivants(CONTENEURS.grilles, idPresent)).toEqual([]);
        // Plus aucun bloc « Conteneurs cachés pour compatibilité » dans la page.
        expect(readFileSync(path.join(racine, 'index.html'), 'utf8')).not.toContain('Conteneurs cachés pour compatibilité');
        // Les gestes de l'écran, eux, sont là.
        expect(source('js/productions-liste.js')).toMatch(/async function supprimerProductionActive\(/);
        expect(source('js/grilles.js')).toMatch(/^async function ajouterCritereGrille\(|^function ajouterCritereGrille\(/m);
    });

    it('6. le registre des noms protégés ne les exige plus, et reste un JSON lisible', () => {
        const texte = readFileSync(path.join(racine, 'noms_stables.json'), 'utf8');
        expect(() => JSON.parse(texte)).not.toThrow();
        expect(PROTEGES_RETIRES.filter((nom) => nomPresent(texte, nom))).toEqual([]);
        expect(texte, 'le registre garde le chemin vivant').toMatch(/sauvegarderProduction/);
        expect(texte).toMatch(/sauvegarderGrilleTemplate/);
    });
});
