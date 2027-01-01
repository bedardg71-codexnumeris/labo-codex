import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// =====================================================================
// #616 — LES BANCS QUI BORNENT LA SOURCE « À N CARACTÈRES » (11 oct. 2026)
// =====================================================================
// Un `[\s\S]{0,400}` entre deux appels juge une DISTANCE, pas une SÉQUENCE : un commentaire
// ajouté le fait rougir sans que rien ne change, un retrait ailleurs le fait verdir sur un code
// cassé. La bonne forme : découper le corps (`tranche()`), retirer les commentaires, comparer des
// positions. CLIQUET : le compte du jour par fichier de banc qui lit la source (85 lignes dans
// 44 fichiers ; 31 fichiers le 30 août) ne peut que descendre, et aucun fichier neuf n'en porte.
// Lot 23 (12 oct. 2026) : 43 lignes de 21 bancs rebornées par `suitDansLaFonction` (tranche.js :
// l'ordre des marqueurs dans la fonction qui les contient, commentaires ôtés). Restent, au
// compte figé : les bornes sur du HTML ou du YAML, les expressions à plusieurs lignes, les
// `.not.toMatch` et les captures — à reborner un à un.
// 1er janv. 2027 : les 30 lignes restantes de 20 bancs rebornées (dont trois bornes qui ne
// vivaient plus que dans le message d'une assertion déjà corrigée). Outils neufs de tranche.js :
// `blocsEquilibres` / `blocEquilibre` (le bloc ou l'appel, fermants équilibrés), `blocEnglobant`,
// `instruction`, `elementsHtml` / `elementHtml` (l'élément HTML entier), `blocYaml`. LA LISTE
// FIGÉE EST VIDE : le cliquet devient une interdiction — plus aucun banc qui lit la source ne
// borne « à N caractères ».

const ici = path.dirname(fileURLToPath(import.meta.url));
const MOI = path.basename(fileURLToPath(import.meta.url));

const FIGE = JSON.parse(readFileSync(path.join(ici, '..', 'fixtures', 'cliquets', 'bornes-en-caracteres-616.json'), 'utf8'));

function mesurer() {
    const comptes = {};
    for (const f of readdirSync(ici).filter((x) => x.endsWith('.test.js') && x !== MOI)) {
        const s = readFileSync(path.join(ici, f), 'utf8');
        if (!s.includes('readFileSync')) continue;
        // Lot 23 (12 oct. 2026) : seules les bornes « tout caractère » ([\s\S]{0,N}) jugent une
        // distance dans une source ; `{0,3}` d'une expression sur du texte, `[^\n]{0,40}` sur une
        // ligne, ou une borne citée en commentaire n'en sont pas.
        const n = s.split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l) && /\[\\{1,2}s\\{1,2}S\]\{0,\d+\}/.test(l)).length;
        if (n) comptes[f] = n;
    }
    return comptes;
}

describe('#616 · cliquet des bornes en caractères', () => {
    const mesure = mesurer();
    it('aucun banc n\'en gagne (découpe par tranche() et compare des positions)', () => {
        expect(Object.keys(mesure).filter((f) => mesure[f] > (FIGE[f] || 0)).map((f) => `${f} : ${FIGE[f] || 0} → ${mesure[f]}`)).toEqual([]);
    });
    it('un compte qui baisse est reporté dans la liste figée', () => {
        expect(Object.keys(FIGE).filter((f) => (mesure[f] || 0) < FIGE[f]).map((f) => `${f} : ${FIGE[f]} → ${mesure[f] || 0}`)).toEqual([]);
    });
});

describe('#616 · TÉMOIN — suitDansLaFonction juge un ordre, pas une distance', () => {
    it('un long commentaire entre A et B ne change rien ; B dans une autre fonction, ou avant A, rend faux', async () => {
        const { suitDansLaFonction } = await import('./_helpers/tranche.js');
        const long = '    // ' + 'commentaire '.repeat(100) + '\n';
        const src = 'function a() {\n    x();\n' + long + '    if (z) { w(); }\n    y();\n}\nfunction b() { v(); }';
        expect(suitDansLaFonction(src, 'x()', 'y()')).toBe(true);
        expect(suitDansLaFonction(src, /w\(\)/, 'y()')).toBe(true);
        expect(suitDansLaFonction(src, 'y()', 'x()')).toBe(false);
        expect(suitDansLaFonction(src, 'x()', 'v()')).toBe(false);
        expect(suitDansLaFonction('function a() {\n    // y();\n    x();\n}', 'x()', 'y()')).toBe(false);
    });
});

describe('#616 · TÉMOINS — les découpes du 1er janv. 2027 suivent la structure, pas une distance', () => {
    const long = '    // ' + 'commentaire '.repeat(100) + '\n';

    it('blocsEquilibres : le bloc entier, quel que soit ce qu\'on y ajoute ; rien de ce qui le suit', async () => {
        const { blocsEquilibres, blocEquilibre } = await import('./_helpers/tranche.js');
        const src = 'function a() {\n    if (p) {\n' + long + '        if (q) { r(); }\n        ecrire();\n    }\n    dehors();\n}\nappel({ x: 1, y: f(2) }, z);\napres();';
        const bloc = blocEquilibre(src, 'if (p)');
        expect(bloc).toContain('ecrire();');        // au-delà de la première accolade fermante, et du long commentaire
        expect(bloc).not.toContain('dehors();');    // mais pas au-delà du bloc
        expect(bloc).not.toContain('commentaire');  // commentaires blanchis
        expect(blocEquilibre(src, 'appel(', '(')).toBe('appel({ x: 1, y: f(2) }, z)');
        expect(blocsEquilibres(src, /if \(\w\)/).length).toBe(2);
        expect(() => blocEquilibre(src, 'absent(')).toThrow(/introuvable/);
        // Le marqueur ne vit que dans un commentaire : introuvable, pas « trouvé ».
        expect(() => blocEquilibre('// if (p) { x(); }\ny();', 'if (p)')).toThrow(/introuvable/);
    });

    it('blocEnglobant et instruction : l\'objet qui porte la propriété ; l\'instruction jusqu\'à SON point-virgule', async () => {
        const { blocEnglobant, instruction } = await import('./_helpers/tranche.js');
        const src = 'const L = [\n    { cle: \'a\', aide: 1 },\n    {\n        cle: \'b\',\n' + long + '        sous: { n: 1 },\n        tooltip: \'t\'\n    }\n];\nvar d = Object.keys(C).filter(function(id) {\n    return g.indexOf(id) === -1; });\nd.sort();';
        const objet = blocEnglobant(src, "cle: 'b'");
        expect(objet).toContain("tooltip: 't'");   // au-delà de l'accolade du sous-objet
        expect(objet).not.toContain('aide:');       // pas le voisin
        const ins = instruction(src, 'var d = Object.keys(C)');
        expect(ins.endsWith('});')).toBe(true);     // pas arrêtée au `;` du `return`
        expect(ins).not.toContain('.sort(');        // ni étirée jusqu'à l'instruction suivante
        expect(() => blocEnglobant(src, 'absent')).toThrow(/introuvable/);
    });

    it('elementsHtml : l\'élément entier, enfants compris ; l\'ancêtre d\'une balise vide ; pas le voisin', async () => {
        const { elementHtml, elementsHtml, texteHtml } = await import('./_helpers/tranche.js');
        const html = '<div id="a" class="z"><!-- ' + 'x'.repeat(900) + ' --><span>un</span><div><b>deux</b></div></div>'
            + '<div id="b"><label><input type="checkbox" id="c" disabled><span>(trois)</span></label><p>quatre</div>'
            + '<script>var s = "<div id=\\"faux\\">";</script><button data-o="e"><span class="n">cinq</span></button>';
        expect(texteHtml(elementHtml(html, 'id="a"'))).toBe('un deux');           // à plus de 900 caractères de la balise
        expect(elementHtml(html, 'id="a"')).not.toContain('trois');                // le voisin n'y est pas
        expect(elementHtml(html, 'id="c"')).toBe('<input type="checkbox" id="c" disabled>');
        expect(texteHtml(elementHtml(html, 'id="c"', { ancetre: 1 }))).toBe('(trois)');
        expect(texteHtml(elementHtml(html, 'id="b"'))).toBe('(trois) quatre');     // <p> jamais refermé
        expect(elementsHtml(html, /^<span\b/).length).toBe(3);
        expect(() => elementHtml(html, 'id="faux"')).toThrow(/introuvable/);       // le contenu d'un <script> n'est pas du balisage
        expect(() => elementHtml(html, 'id="absent"')).toThrow(/introuvable/);
    });

    it('blocYaml : ce qui est SOUS la clé, commentaires compris, et rien de la clé suivante', async () => {
        const { blocYaml } = await import('./_helpers/tranche.js');
        const yaml = 'on:\n  push:\n    paths-ignore: &doc\n      - a\n  pull_request:\n' + '    # note\n'.repeat(40) + '    branches: [main]\n    paths-ignore: *doc\n  workflow_dispatch:\njobs:\n  x: 1\n';
        expect(blocYaml(yaml, 'pull_request')).toMatch(/^\s*paths-ignore: \*doc\s*$/m);
        expect(blocYaml(yaml, 'pull_request')).not.toContain('workflow_dispatch');
        expect(blocYaml(yaml, 'push')).not.toContain('*doc');
        expect(() => blocYaml(yaml, 'absente')).toThrow(/introuvable/);
    });
});
