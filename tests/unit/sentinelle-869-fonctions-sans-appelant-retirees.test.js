/**
 * SENTINELLE #869 — DES FONCTIONS SANS APPELANT, RETIRÉES ENSEMBLE.
 *
 * Mesuré le 10 déc. 2026 sur `3e79f2d5` (sommet de l'assemblage 1.270.0) par `git grep -w` sur
 * `js/`, `index.html`, les autres pages `*.html`, `tests/` et `noms_stables.json` : chaque nom n'avait
 * que sa définition, son exposition sur `window` et, pour quatre d'entre eux, une liste d'exports
 * attendus dans un banc (`refactor-profil-etudiant`, `audit-pratique-de-notation`), sans appel.
 *   · `js/profil-etudiant-helpers.js` : obtenirCouleurNiveauIDME, genererBadgePratiqueProfil,
 *     genererBadgePatternProfil ;
 *   · `js/profil-etudiant-rapport.js` : viderRapport (cherchait un bouton `btn-copier-rapport-<da>`
 *     que rien ne pose) ;
 *   · `js/profil-etudiant-sections-affichage.js` : genererSectionAssiduite, genererSectionAssiduiteLegacy
 *     (ni appel ni export) ;
 *   · `js/liste-evaluations.js` : calculerEtSauvegarderIndiceCompletion et ses deux calculs,
 *     calculerCompletionSommative et calculerCompletionAlternative. Leur objet n'était plus écrit
 *     depuis Tier 6.2 (3 avril 2026) et l'unique appelant, `initialiserListeEvaluations`, le jetait.
 *     Seul effet observable perdu : un `console.warn` « Aucune production configurée » à l'ouverture
 *     de la Liste d'un trimestre sans production.
 *
 * Aucun écran ne change : rien de ce qui est retiré n'écrivait dans le stockage ni dans le DOM d'un
 * chemin vivant. Aucun stock en cause.
 *
 * Les noms restent dans les commentaires de retrait (pour qu'un `grep` mène à la raison) : ce banc
 * cherche donc une DÉFINITION, un APPEL (`nom(`), une exposition `window.nom` ou une chaîne
 * `'nom'` / `"nom"` (un `data-action`), pas le mot nu.
 *
 * BREAK-TEST (10 déc. 2026) : remettre `window.viderRapport = viderRapport;` dans le rapport → A rouge ;
 * remettre l'appel `calculerEtSauvegarderIndiceCompletion();` dans la Liste → A rouge ;
 * retirer `window.copierRapport` → B rouge.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');
const JS = readdirSync(path.join(racine, 'js'), { recursive: true })
    .filter((f) => String(f).endsWith('.js') && !String(f).startsWith('_archives'))
    .map((f) => lire('js', String(f))).join('\n');
const INDEX = lire('index.html');

const RETIRES = [
    'obtenirCouleurNiveauIDME', 'genererBadgePratiqueProfil', 'genererBadgePatternProfil',
    'viderRapport', 'genererSectionAssiduite', 'genererSectionAssiduiteLegacy',
    'calculerEtSauvegarderIndiceCompletion', 'calculerCompletionSommative', 'calculerCompletionAlternative',
];
const vivant = (n, src) => new RegExp(
    '\\b' + n + '\\s*\\(|window\\.' + n + '\\b|[\'"]' + n + '[\'"]').test(src);

describe('#869 · les fonctions sans appelant ne reviennent pas', () => {
    it('A — aucun nom retiré n\'est défini, appelé, posé sur window ni nommé en data-action', () => {
        const revenus = RETIRES.filter((n) => vivant(n, JS) || vivant(n, INDEX));
        expect(revenus).toEqual([]);
    });

    it('B — leurs voisins vivants restent posés', () => {
        expect(lire('js', 'profil-etudiant-rapport.js')).toMatch(/window\.copierRapport\s*=\s*copierRapport;/);
        expect(lire('js', 'profil-etudiant-helpers.js')).toMatch(/window\.couleurDuNiveau\s*=\s*couleurDuNiveau;/);
        expect(lire('js', 'profil-etudiant-sections-affichage.js')).toMatch(/function obtenirDetailsAssiduite\s*\(/);
        expect(lire('js', 'liste-evaluations.js')).toMatch(/function initialiserListeEvaluations\s*\(/);
    });
});
