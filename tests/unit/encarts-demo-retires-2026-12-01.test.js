import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';

// =======================================================================
// LES ENCARTS DE LA DÉMO (js/guidage-demo.js) SONT RETIRÉS, ET NE REVIENNENT PAS EN SILENCE (1er déc. 2026)
// =======================================================================
// Décision de Grégoire, 1er déc. 2026, 13 h 45 (troisième amendement de Cowork au lot du 30 nov.), après son essai sur
// l'iPad : l'encart bleu en tête de Suivi › Groupe lui paraissait désuet, à côté de la ligne d'introduction de la page et
// de ses deux « i ». Les 17 encarts dataient du 29 oct., d'avant les parcours ; la bulle d'entrée et la visite
// « Découvrir » présentent maintenant la démo, et chaque page garde son aide « i ». Retirés : le module, sa balise, son
// appel dans js/navigation.js (autorisé par Grégoire à 13 h 46, ces quatre lignes seules), son retrait à la sortie de
// la démo (js/demo-activation.js) et le masquage de l'encart « Groupe » pendant « Découvrir » (posé le 30 nov.).
// L'historique des textes : plans de travail/TEXTES-2026-10-28-guidage-demo.md, d'où ce banc lit les 17 textes.
//
// Break-test (1er déc. 2026) : js/guidage-demo.js et sa balise remis depuis le commit d'avant → ROUGE (le module, la
// balise, les textes) ; l'appel remis dans js/navigation.js → ROUGE (l'appel) ; retirés → vert.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

function fichiersJs(dossier) {
    return readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
        const chemin = path.join(dossier, e.name);
        if (e.isDirectory()) return fichiersJs(chemin);
        return e.name.endsWith('.js') ? [chemin] : [];
    });
}
const jetons = (source) => [...acorn.tokenizer(source, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, locations: true })];
const sansCommentairesHtml = (s) => s.replace(/<!--[\s\S]*?-->/g, '');
const normal = (s) => String(s).replace(/&nbsp;/g, ' ').replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Les textes des encarts, lus dans l'historique : la ligne « **APRÈS** — *Titre* : texte » de chaque bulle, ENTIÈRE. Pas
 * leur seul début : la section Aide reprend, à juste titre, la définition qui ouvrait l'encart « Cartouches » (« Une
 * cartouche porte un commentaire par critère et par niveau ; … ») et la poursuit autrement (mesuré le 1er déc.).
 */
function textesDesEncarts() {
    return [...lire('plans de travail/TEXTES-2026-10-28-guidage-demo.md').matchAll(/^\*\*APRÈS\*\* — \*(.+?)\* : (.+)$/gm)]
        .map((m) => normal(m[2]));
}

describe('Les encarts de la démo (js/guidage-demo.js)', () => {
    it('le module n’existe plus, et index.html ne le charge plus', () => {
        expect(existsSync(path.join(racine, 'js/guidage-demo.js')), 'js/guidage-demo.js est revenu').toBe(false);
        expect(sansCommentairesHtml(lire('index.html'))).not.toMatch(/<script[^>]*\bsrc="js\/guidage-demo\.js/);
    });

    it('js/navigation.js ne les appelle plus, ni personne dans js/', () => {
        expect(lire('js/navigation.js')).not.toMatch(/afficherGuidageDemo/);
        const trouves = [];
        for (const chemin of fichiersJs(path.join(racine, 'js'))) {
            for (const j of jetons(readFileSync(chemin, 'utf8'))) {
                const nom = j.type.label === 'name' && /^(afficherGuidageDemo|retirerGuidageDemo|GUIDAGE_TEXTES)$/.test(j.value);
                const id = (j.type.label === 'string' || j.type.label === 'template') && /guidage-demo-encart/.test(String(j.value));
                if (nom || id) trouves.push(path.relative(racine, chemin) + ':' + j.loc.start.line + ' ' + j.value);
            }
        }
        expect(trouves).toEqual([]);
    });

    it('⭐ aucun des 17 textes ne reparaît dans le code affiché (chaînes de js/, index.html hors commentaires)', () => {
        const textes = textesDesEncarts();
        expect(textes.length, 'l’historique ne rend plus ses textes : ce banc ne mesure plus rien').toBe(17);
        const trouves = [];
        for (const chemin of fichiersJs(path.join(racine, 'js'))) {
            for (const j of jetons(readFileSync(chemin, 'utf8'))) {
                if (j.type.label !== 'string' && j.type.label !== 'template') continue;
                const v = normal(j.value);
                textes.filter((t) => v.includes(t)).forEach((t) => trouves.push(path.relative(racine, chemin) + ' : « ' + t.slice(0, 60) + '… »'));
            }
        }
        const index = normal(sansCommentairesHtml(lire('index.html')));
        textes.filter((t) => index.includes(t)).forEach((t) => trouves.push('index.html : « ' + t.slice(0, 60) + '… »'));
        expect(trouves).toEqual([]);
    });
});
