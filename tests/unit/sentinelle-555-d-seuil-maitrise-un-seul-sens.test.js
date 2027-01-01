import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE #555 (d) — « seuilMaitrise » N'A PLUS QU'UN SENS : LE CODE DE NIVEAU.
//
// CE QUI ÉTAIT LÀ (mesuré le 28 août 2026). Le même mot désignait quatre
// choses de types différents : le CODE de niveau posé sur l'échelle par le
// lot 1 (« M »), un SCORE 0-1 détecté par la matrice de consolidation, un
// SEUIL DE PRÉFÉRENCE 0-1 (`obtenirSeuil('idme.maitrise')`, défaut 0,85) et un
// POURCENTAGE 0-100 d'un mode de calcul retiré. Aucune collision d'exécution —
// mais un lecteur qui tombe sur `seuilMaitrise` ne peut pas savoir s'il lit
// une lettre ou un nombre, et c'est ainsi qu'un repli se recopie de travers.
//
// ⮕ DÉCISION DE GRÉGOIRE (28 août 2026, arbitrage A1, option A) : le CODE de
// niveau GARDE `seuilMaitrise` ; les autres sens deviennent explicites.
//   · profil-etudiant-*.js  → `seuilIdmeMaitrise` (avec ses deux voisins `seuilIdme*`)
//
// ⮕ CE BANC EST UN CLIQUET, PAS UNE PHOTO. Il compte, fichier par fichier et
// COMMENTAIRES RETIRÉS, les occurrences du mot dans le code exécutable, et les
// compare à une liste FERMÉE. Un fichier neuf qui emploie le mot, ou un compte
// qui monte, le fait rougir : le message dit alors quel nom explicite employer.
// Un compte qui DESCEND le fait rougir aussi — la liste doit suivre, c'est
// voulu (même doctrine que `DOUBLONS_CONNUS`, #557).

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');

/**
 * Le code exécutable seul : blocs `/* … *\/` et lignes `//` retirés. Une
 * assertion statique qui compte les commentaires mesure des mots, pas du code
 * (leçon de #551 et du lot 2 de #555).
 */
function sansCommentaires(source) {
    return source
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/(^|[;{}\s])\/\/[^\n]*/g, '$1');
}

function lire(relatif) {
    return sansCommentaires(readFileSync(path.join(racine, relatif), 'utf8'));
}

function compter(source, motif) {
    return (source.match(motif) || []).length;
}

/**
 * Les SEULS emplois restants du mot, et leur nombre. Chacun est le CODE de
 * niveau lu ou écrit sur une ÉCHELLE — sauf le dernier, une exception nommée.
 */
const EMPLOIS_CONNUS = {
    // Le libellé du repère, la copie dans `dupliquerEchelle`, le refus croisé,
    // et le `<select>` de l'éditeur : tous sur l'échelle.
    // #1149, lot 3b (24 oct. 2026) : +2, l'étape « Repères » de la chaîne lit le code posé (`e.seuilMaitrise`).
    // ↻ 27 nov. 2026 (fiche 5 du lot « Suivi ») : +1, l'échelle de départ semée porte son seuil de maîtrise (« M »).
    'js/echelles.js': 8,
    // 31 déc. 2026 : la démarche « Construire une échelle » choisit et range le CODE du niveau, comme la fiche.
    'js/demarche-echelle.js': 21,
    'js/echelles-par-etapes.js': 4,
    'js/pratique-resume.js': 1,   // compare le CODE du seuil du résumé à celui des échelles rangées
    // 1.293, lot C (23 déc. 2026) : la liste blanche du codex data anonymisé nomme le champ de l'échelle qui part
    // (`FICHE_ECHELLE`) : le CODE du niveau, transporté tel quel.
    'js/codex-data-anonyme.js': 1,
    // #291 (1.296, lot A) : le libellé de la ligne comparée (« Seuil de maîtrise ») dans la fenêtre « Comparer » :
    // le champ de l'échelle, donc le CODE de niveau.
    'js/comparer-exemplaires.js': 1,
    // Le transport à l'import : `SCHEMAS_IMPORT.echelle.seuilMaitrise`.
    'js/import-export.js': 1,
    // #579 (8 déc. 2026) : une évaluation `pratique-<id>` reçoit les repères (CODES de niveau) de l'échelle que la
    // pratique lit (`echelleLueDeLaPratique`) : transportés par `resoudreEchelleEvaluation` et le chargement.
    'js/evaluation-calcul.js': 2,
    'js/evaluation-chargement.js': 2,
    // Lot C des traces (1.278, 16 déc. 2026) : l'objet suivi situe un niveau devant le CODE du seuil de maîtrise de
    // l'échelle (la copie en mode « critères », la pratique en mode « cibles »).
    'js/pratiques/objet-suivi.js': 2,
    'js/pratiques/pratique-registre.js': 1,
    // Relecture d'une cohorte depuis un codex data (28 déc. 2026) : la note est située devant le CODE du seuil de maîtrise
    // de l'échelle du fichier (`ObjetSuivi.situer`), et la position rendue répète ce code.
    'js/pratiques/relecture-cohorte.js': 4,
    // 28 déc. 2026 : le résumé d'une cohorte relue lit le CODE du seuil de maîtrise de l'échelle (`seuilsDeLEchelle`) ;
    // les seuils que l'enseignant·e pose dans la comparaison (D9) sont des CODES de niveau, posés sur une copie en
    // mémoire de l'échelle (`avecSeuilsPoses`). 29 déc. : le parcours de préparation lit aussi ce CODE, pour offrir de
    // reprendre les seuils d'une échelle aux mêmes niveaux.
    'js/pratiques/resume-cohorte.js': 2,
    'js/comparateur-parcours.js': 1,
    // Portrait de fin de trimestre, lot 2 (24 déc. 2026) : le portrait écrit le NOM du niveau que ce CODE désigne
    // (« Seuil de maîtrise : Maîtrisé (M) »), lu dans l'échelle du fichier anonymisé.
    'js/portrait-trimestre.js': 1,
    // 22 déc. 2026 (bibliothèque IA) : le skill « construire-echelle-de-performance », texte de Grégoire octet pour octet,
    // nomme le champ du fichier JSON qu'il fait produire : le CODE du niveau, justement (« des codes, pas des nombres »).
    'js/skills/skills-fournis.js': 2,
    // #583 : le transport au PARTAGE (`SCHEMA_ENTITE.echelle.seuilMaitrise`), et le
    // libellé du repère orphelin retiré à la réception (`LIBELLES_REPERES`).
    'js/partage-schemas.js': 1,
    'js/partage-validation.js': 1,
    // 30 oct. 2026 : `reperesPerformance` lit le CODE posé sur l'échelle, et le transporte quand deux échelles
    // aux mêmes plages se fondent en une.
    // ↻ 27 nov. 2026 (fiche 5 du lot « Suivi ») : +2, l'échelle de départ sans seuils est lue à « M » pour
    // l'enseignant·e (le code prêté, et la garde « restée sans seuils »).
    'js/contexte-qualification.js': 6,
    // #584 (6 déc. 2026) : l'export recherche LIT le code posé sur l'échelle (`seuil_maitrise: ech.seuilMaitrise`).
    'js/trimestres.js': 1,
    // `rangDuCode(echelle.seuilMaitrise)` dans `zoneDuCodeDansNiveaux` ; ↻ 16 déc. 2026 (IPB par critère) : +1, le rang
    // du même CODE dans `_echellePourIPB` (`_rangDuCodeIPB(echelle.seuilMaitrise, niveaux)`).
    'js/profil-etudiant-calculs.js': 2,
    // #577 : l'assistant LIT le repère de l'échelle choisie (avertissement si
    // absent, récapitulatif) — trois lectures, toutes sur l'échelle.
    // ↻ 14 déc. 2026 (#1193) : 3 → 5, `seuilsDeDepartSpecifications` LIT le code de maîtrise de l'échelle de départ
    // (garde « sans seuils » + résolution du minimum) : le même sens, le code de niveau.
    'js/wizard-pratique-v2.js': 5,
    // #593 : le modèle de cartouche remis à l'assistant LIT le repère de
    // l'échelle (`echelle.seuilMaitrise`, deux fois : garde + résolution du
    // niveau) pour nommer le niveau « Maîtrisé à partir de » — sur l'échelle.
    'js/cartouches.js': 2,
    // 19 nov. 2026 (lot autoevaluation-consignes) : la grille d'autoévaluation du PDF des consignes LIT le repère
    // de l'échelle choisie (`reperesAutoevaluation`) pour retrouver le niveau de la maîtrise — sur l'échelle.
    // ↻ 20 nov. (retouche 2) : et `autoevaluationSansReperes`, qui dit dans l'aperçu que le repère manque.
    'js/export-pdf.js': 2,
    // 19 nov. 2026 (noms des seuils, point 2) : l'éditeur de grilles LIT le code du seuil de maîtrise de l'échelle
    // montrée pour poser l'étiquette « Seuil de maîtrise » sur sa case de niveau (`etiquettesSeuilsDuNiveau`).
    'js/grilles.js': 1,
    // 27 nov. 2026 (fiche 5 du lot « Suivi ») : « Mes niveaux » née d'une échelle de départ porte le code « M » ;
    // copiée au réglage, elle garde le code posé (la constante, la lecture de l'échelle copiée, la boucle des deux champs).
    'js/vue-simple-donnees.js': 3,
    // (L'exception `js/pratique-notation-v2.js`, code mort, est tombée avec lui : #469, 11 oct. 2026.)
};

const FICHIERS_EXCLUS = ['_archives', 'pack-demo'];

function fichiersJs(dossier) {
    const resultat = [];
    for (const entree of readdirSync(dossier, { withFileTypes: true })) {
        const chemin = path.join(dossier, entree.name);
        if (FICHIERS_EXCLUS.some((x) => chemin.includes(x))) continue;
        if (entree.isDirectory()) resultat.push(...fichiersJs(chemin));
        else if (entree.name.endsWith('.js')) resultat.push(chemin);
    }
    return resultat;
}

describe('#555 (d) · « seuilMaitrise » ne désigne plus que le code de niveau', () => {

    it('aucun fichier hors liste n\'emploie le mot, et aucun compte n\'a bougé', () => {
        const releve = {};
        for (const abs of fichiersJs(path.join(racine, 'js'))) {
            const rel = path.relative(racine, abs).split(path.sep).join('/');
            const n = compter(lire(rel), /\bseuilMaitrise\b/g);
            if (n > 0) releve[rel] = n;
        }
        expect(releve,
            'Un emploi de `seuilMaitrise` est apparu ou a bougé. S\'il désigne le CODE de '
            + 'niveau d\'une échelle, mettre la liste à jour ; sinon, employer le nom '
            + 'explicite du sens : `scoreMaitrise` (0-1 dérivé), `seuilIdmeMaitrise` '
            + '(préférence 0-1). Un compte qui DESCEND se reporte aussi ici.'
        ).toEqual(EMPLOIS_CONNUS);
    });


    it('la préférence IDME a disparu (30 oct. 2026) : plus aucune lecture de `idme.*`, l\'échelle fait foi', () => {
        for (const rel of ['js/profil-etudiant-helpers.js', 'js/profil-etudiant-calculs.js']) {
            const src = lire(rel);
            expect(src, rel).not.toMatch(/obtenirSeuil\('idme\./);
            expect(src, rel).not.toMatch(/\bseuilIdme(Maitrise|Developpement|Insuffisant)\b/);
            expect(src, rel).not.toMatch(/\bconst\s+seuil(Maitrise|Developpement|Insuffisant)\s*=/);
        }
    });
});
