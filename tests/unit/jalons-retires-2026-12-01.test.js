import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';

// =======================================================================
// LES JALONS DE js/transitions.js SONT RETIRÉS, ET NE REVIENNENT PAS EN SILENCE (1er déc. 2026)
// =======================================================================
// Décision de Grégoire, 1er déc. 2026, 13 h 39 (second amendement de Cowork au lot du 30 nov.), après son essai sur
// l'iPad : sur l'accueil, hors de la démo et sans trimestre, le bandeau du bas disait « Tes premières évaluations sont
// enregistrées. Le tableau de bord commence à se remplir. […] » ; il n'avait rien enregistré. Ces trois jalons dataient
// d'avril 2026, d'avant les parcours assistés ; les parcours et le panneau « Assistance » disent maintenant où la
// personne en est, et ces bandeaux le redisaient par-dessus l'écran sans qu'elle l'ait demandé. Le module, sa balise,
// ses styles, l'appel du moteur des parcours et les six drapeaux de ses défauts sont retirés ; les valeurs déjà écrites
// chez les gens restent où elles sont (docs/DATA-OWNERSHIP.md, `preferencesUtilisateur`).
//
// Break-test (1er déc. 2026) : js/transitions.js et sa balise remis depuis le commit d'avant → ROUGE (le module, la
// balise, les quatre textes, `window.transitions`) ; la règle `.transition-bandeau` remise dans styles.css → ROUGE ;
// retirés → vert.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

// Les quatre textes que les bandeaux affichaient (les trois jalons, et la variante du premier dans la démo).
const TEXTES = [
    'Ton espace de travail est prêt',
    'Tes premières évaluations sont enregistrées',
    'Le tableau de bord montre des signaux qui méritent attention',
    'Cet espace de travail est une démo'
];

function fichiers(dossier, ext) {
    return readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
        const chemin = path.join(dossier, e.name);
        if (e.isDirectory()) return fichiers(chemin, ext);
        return e.name.endsWith(ext) ? [chemin] : [];
    });
}

const jetons = (source) => [...acorn.tokenizer(source, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, locations: true })];
const sansCommentairesCss = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const sansCommentairesHtml = (s) => s.replace(/<!--[\s\S]*?-->/g, '');

describe('Les bandeaux de jalon (js/transitions.js)', () => {
    it('le module n’existe plus, et index.html ne le charge plus', () => {
        expect(existsSync(path.join(racine, 'js/transitions.js')), 'js/transitions.js est revenu').toBe(false);
        expect(sansCommentairesHtml(lire('index.html'))).not.toMatch(/<script[^>]*\bsrc="js\/transitions\.js/);
    });

    it('⭐ aucun de leurs quatre textes n’est dans le code affiché (chaînes de js/, index.html hors commentaires)', () => {
        const trouves = [];
        for (const chemin of fichiers(path.join(racine, 'js'), '.js')) {
            for (const j of jetons(readFileSync(chemin, 'utf8'))) {
                if ((j.type.label === 'string' || j.type.label === 'template') && typeof j.value === 'string') {
                    TEXTES.filter((t) => j.value.includes(t)).forEach((t) => trouves.push(path.relative(racine, chemin) + ' : « ' + t + ' »'));
                }
            }
        }
        const index = sansCommentairesHtml(lire('index.html'));
        TEXTES.filter((t) => index.includes(t)).forEach((t) => trouves.push('index.html : « ' + t + ' »'));
        expect(trouves).toEqual([]);
    });

    it('rien n’appelle plus `window.transitions` ni ne pose le bandeau `#transition-bandeau`', () => {
        const trouves = [];
        for (const chemin of fichiers(path.join(racine, 'js'), '.js')) {
            const js = jetons(readFileSync(chemin, 'utf8'));
            js.forEach((j, k) => {
                const appel = j.type.label === 'name' && j.value === 'transitions' && k >= 2
                    && js[k - 1].type.label === '.' && js[k - 2].type.label === 'name' && js[k - 2].value === 'window';
                const bandeau = (j.type.label === 'string' || j.type.label === 'template') && /\btransition-bandeau\b/.test(String(j.value));
                if (appel || bandeau) trouves.push(path.relative(racine, chemin) + ':' + j.loc?.start?.line);
            });
        }
        expect(trouves).toEqual([]);
    });

    it('aucune feuille de style ne garde de règle `.transition-bandeau`', () => {
        const feuilles = [path.join(racine, 'styles.css'), ...fichiers(path.join(racine, 'css'), '.css')];
        const avecRegle = feuilles.filter((f) => /\.transition-bandeau\b/.test(sansCommentairesCss(readFileSync(f, 'utf8'))))
            .map((f) => path.relative(racine, f));
        expect(avecRegle).toEqual([]);
    });

    it('leurs six drapeaux ne sont plus des défauts de js/preferences.js (le stock déjà écrit, lui, reste)', () => {
        const defauts = jetons(lire('js/preferences.js')).filter((j) => j.type.label === 'name').map((j) => j.value);
        for (const cle of ['transition_num_crois_vue', 'transition_crois_obs_vue', 'transition_obs_comp_vue']) {
            expect(defauts, cle).not.toContain(cle);
            expect(defauts, cle + '_demo').not.toContain(cle + '_demo');
        }
    });
});
