import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE À CLIQUET — 1.298, LOT 3 · SIX TAILLES DE TEXTE, PAS UNE DE PLUS (règles 1 et 2 de Grégoire, 23 déc. 2026).
//
// L'échelle : --taille-micro 0,7 rem · --taille-petit 0,8 · --taille-controle 0,875 · --taille-base 1 ·
// --taille-titre-carte 1,1 · --taille-titre-ecran 1,5. Aucun texte sous 11,2 px. Mesuré le 23 déc. : 96 tailles
// déclarées, 38 réellement affichées, 15 déclarations sur 1 633 par variable.
//
// Ce que ce banc tient, sans navigateur :
//   A — les six variables existent dans `:root` de styles.css, à ces valeurs, et le <style> d'index.html en porte
//       le double À L'IDENTIQUE (relais #297) ;
//   B — LE CLIQUET : dans chaque groupe de fichiers, le nombre de `font-size` qui ne passent PAS par une variable
//       de l'échelle ne peut que descendre. Le plafond est le compte du jour ; qui convertit baisse le plafond,
//       qui ajoute une taille en dur rougit.
//
// Ce qui reste compté au plancher, et pourquoi : l'impression, les PDF et leurs aperçus (points, `facteurTaille`,
// documents autonomes sans la feuille : js/export-pdf.js, js/synthese-retroaction-rendu.js,
// js/securite-apercu-sandbox.js, js/travaux-archivage.js, les règles `.apercu-pdf…` et `.prep-pdf…`), `inherit`,
// `font-size: 0`, les tailles calculées (`${…}`), le logo et les grands chiffres au-dessus de 28,8 px.
//
// Ce qu'il ne voit pas : une taille posée par `element.style.fontSize`, les attributs SVG, ce que l'écran affiche
// vraiment (une valeur en `em` héritée). Le verdict d'un écran reste la mesure par getComputedStyle sur la démo.
//
// BREAK-TESTS (25 déc. 2026) : `--taille-controle: 0.9rem` dans le <style> d'index.html → A rougit ;
// un `font-size: 13px` ajouté à styles.css → B rougit.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');

const ECHELLE = {
    '--taille-micro': '0.7rem', '--taille-petit': '0.8rem', '--taille-controle': '0.875rem',
    '--taille-base': '1rem', '--taille-titre-carte': '1.1rem', '--taille-titre-ecran': '1.5rem',
};

function fichiersJs(dossier) {
    const sortie = [];
    for (const nom of readdirSync(path.join(RACINE, dossier))) {
        const rel = dossier + '/' + nom;
        if (statSync(path.join(RACINE, rel)).isDirectory()) sortie.push(...fichiersJs(rel));
        else if (nom.endsWith('.js')) sortie.push(rel);
    }
    return sortie;
}
const enDur = (texte) => (texte.replace(/\/\*[\s\S]*?\*\//g, '').match(/(?<![\w-])font-size\s*:(?!\s*var\(--taille-)/g) || []).length;

// LE PLAFOND DU JOUR. Il ne se relève pas : il se baisse, dans le même commit que la conversion.
const PLAFONDS = {
    'styles.css': 51,
    'css/': 1,
    'index.html': 3,
    'js/': 87,   // −2 (29 déc. 2026) : la zone de texte d'Annoter prend sa taille du texte · 83 au 25 déc. ; +6 à l'assemblage de la 1.301.0 (26 déc. 2026) : l'encadré de l'épreuve uniforme (#668, lot 6),
                 // dans js/synthese-retroaction-rendu.js, un document PDF à tailles fixes que l'échelle ne couvre pas (voir plus haut).
};

describe('1.298 lot 3 — l\'échelle des tailles de texte', () => {
    it('A — les six variables existent, à leur valeur, et le <style> d\'index.html en porte le double', () => {
        const feuille = lire('styles.css');
        const page = lire('index.html');
        for (const [nom, valeur] of Object.entries(ECHELLE)) {
            const re = new RegExp(nom + ':\\s*' + valeur.replace('.', '\\.') + ';');
            expect(re.test(feuille), nom + ' dans styles.css').toBe(true);
            expect(re.test(page), nom + ' dans index.html').toBe(true);
            expect((feuille.match(new RegExp(nom + ':', 'g')) || []).length, nom + ' déclarée une seule fois dans styles.css').toBe(1);
        }
    });

    it('B — le cliquet : les tailles en dur ne peuvent que descendre', () => {
        const comptes = {
            'styles.css': enDur(lire('styles.css')),
            'css/': readdirSync(path.join(RACINE, 'css')).filter(f => f.endsWith('.css')).reduce((n, f) => n + enDur(lire('css/' + f)), 0),
            'index.html': enDur(lire('index.html')),
            'js/': fichiersJs('js').reduce((n, f) => n + enDur(lire(f)), 0),
        };
        for (const [groupe, plafond] of Object.entries(PLAFONDS)) {
            expect(comptes[groupe], groupe + ' : ' + comptes[groupe] + ' tailles en dur, plafond ' + plafond).toBeLessThanOrEqual(plafond);
        }
        // Le plafond suit la descente : un plafond resté trop haut laisserait remonter sans rougir.
        for (const [groupe, plafond] of Object.entries(PLAFONDS)) {
            expect(plafond - comptes[groupe], groupe + ' : le plafond (' + plafond + ') doit descendre à ' + comptes[groupe]).toBe(0);
        }
    });
});
