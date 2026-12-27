import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE — 1.297, LOT 2 · CHAQUE MENU ET CHAQUE CHAMP PORTE UN NOM.
//
// Mesuré le 25 déc. 2026 par axe-core sur les 40 écrans de la démo : 148 menus sans nom (`select-name`), 31 champs
// sans étiquette (`label`), deux zones défilantes hors d'atteinte du clavier, un bouton dans un bouton. Après le
// lot : aucun des quatre. Le lot relie l'étiquette VISIBLE quand elle existe (`for`, `aria-labelledby`) et n'écrit
// un `aria-label` que là où l'écran ne montre aucun mot ; dans un tableau, ce nom dit la ligne, par le nom que la
// ligne affiche (donc l'anonymisé en mode anonymisé).
//
// Ce que ce banc tient, sans navigateur :
//   A — dans index.html, aucun champ visible n'est sans nom (les cinq qui restent vivent dans un bloc caché) ;
//   B — un `for` ou un `aria-labelledby` d'index.html vise un identifiant qui existe ;
//   C — les champs écrits par les scripts gardent leur nom, et ce nom passe par `echapperHtml` quand il porte
//       celui d'une personne.
//
// Ce qu'il ne voit pas : la case ou le bouton radio (hors du compte : leur mot les enveloppe), ce qu'un lecteur
// d'écran dit réellement, Safari. Le verdict d'un écran reste axe-core sur la démo.
//
// BREAK-TESTS (25 déc. 2026) : `aria-label` retiré de `#questions-filtre-categorie` → A rougit ;
// `etiquette-apercuPDF-cran` renommé sur le seul <span> → B rougit ; `aria-label` retiré du menu « Actions »
// de js/liste-evaluations.js → C rougit.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const html = lire('index.html').replace(/<!--[\s\S]*?-->/g, '');

// Les trois menus de service, dans un bloc caché (`u-hide`), que les scripts lisent et que personne ne voit.
// ↻ 1.306 (#628) : ils étaient cinq ; les deux des rétroactions sont retirés avec leur bloc.
const CACHES = ['selectGroupeEval', 'selectEtudiantEval', 'selectProduction1'];

describe('1.297 lot 2 — les noms des menus et des champs', () => {
    it('A — aucun champ visible d\'index.html n\'est sans nom', () => {
        const pour = new Set([...html.matchAll(/<label\b[^>]*\bfor="([^"]+)"/g)].map(m => m[1]));
        const sans = [];
        for (const m of html.matchAll(/<(select|textarea|input)\b([^>]*)>/g)) {
            const a = m[2];
            if (/type="(hidden|button|submit|checkbox|radio|file|range|color)"/.test(a)) continue;
            if (/aria-label(ledby)?="|title="|placeholder="/.test(a)) continue;
            const id = (a.match(/\bid="([^"]+)"/) || [])[1];
            if (id && pour.has(id)) continue;
            sans.push(id || a.trim().slice(0, 60));
        }
        expect(sans.sort()).toEqual([...CACHES].sort());
    });

    it('B — chaque `for` et chaque `aria-labelledby` vise un identifiant présent', () => {
        const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
        const orphelins = [];
        for (const m of html.matchAll(/<label\b[^>]*\bfor="([^"]+)"/g)) if (!ids.has(m[1])) orphelins.push('for=' + m[1]);
        for (const m of html.matchAll(/aria-labelledby="([^"]+)"/g)) {
            for (const id of m[1].split(/\s+/)) if (id && !ids.has(id)) orphelins.push('labelledby=' + id);
        }
        expect(orphelins).toEqual([]);
    });

    it('C — les champs écrits par les scripts gardent leur nom', () => {
        const attendus = [
            ['js/liste-evaluations.js', /class="eval-actions-select"[^>]*aria-label="\$\{echapperHtml\(nomDuMenu\)\}"/],
            ['js/trimestre-v2-etudiants.js', /actionEtudiantV2Handler"[^>]*aria-label="\$\{echapperHtml\(_libelleMenuEtudiantV2\(/],
            ['js/trimestre-v2-etudiants.js', /remarqueEtudiantV2Handler"[^>]*aria-label="\$\{echapperHtml\(_libelleMenuEtudiantV2\(/],
            ['js/saisie-presences.js', /id="periodes_\$\{etudiant\.da\}"\s+aria-label="\$\{echapperHtml\(/],
            ['js/trimestre-v2-horaires.js', /id="v2-hor-seance-\$\{i\}-jour" aria-label="/],
            ['js/trimestre-v2-horaires.js', /id="v2-hor-seance-\$\{i\}-debut" aria-label="/],
            ['js/trimestre-v2-horaires.js', /id="v2-hor-seance-\$\{i\}-fin" aria-label="/],
            ['js/bilan-reflexif-editeur.js', /id="bilan-perso-type" aria-label="/],
            ['js/travaux-ui.js', /<label for="travaux-archivage-production">/],
            ['js/travaux-ui.js', /<label for="travaux-archivage-lea-etudiant">/],
        ];
        const manquants = attendus.filter(([f, re]) => !re.test(lire(f))).map(([f, re]) => f + ' ' + re);
        expect(manquants).toEqual([]);
    });
});
