import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE #297 (1.302, lot B, 25 déc. 2026) — UN SÉLECTEUR NE S'ÉCRIT PAS AUX DEUX ENDROITS.
//
// Le <style> d'index.html se charge après styles.css : à sélecteur égal il gagne, sans erreur et sans
// bruit. En décembre 2026, 48 sélecteurs vivaient aux deux endroits, 36 avec des valeurs différentes :
// la règle de styles.css ne s'appliquait pas, et qui la corrigeait ne voyait rien changer (cas vécu :
// `.contenu min-height`, 28 mai). Le lot B a porté dans styles.css la version qui s'affichait pour 20
// d'entre eux et retiré du <style> 5 copies identiques.
//
// Il en reste 19, plus deux animations, GARDÉS EXPRÈS. La liste est fermée : un sélecteur de plus aux
// deux endroits rougit ; un sélecteur qui n'y est plus doit en sortir (elle ne fait que descendre).
// L'outil qui les mesure en détail : Rapports/_outils/audit-duplication-css.py.

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(ici, '..', '..');

// Sélecteurs de premier niveau et noms d'animation d'un texte CSS (les règles sous @media ne comptent
// pas : aucune n'est en double, et leur condition fait partie de leur identité).
function selecteurs(css) {
    const s = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const sel = new Set(), anim = new Set();
    let i = 0, debut = 0;
    while (i < s.length) {
        if (s[i] === '{') {
            const tete = s.slice(debut, i).replace(/\s+/g, ' ').trim();
            let j = i + 1;
            if (tete.startsWith('@')) {
                const k = /^@(?:-webkit-)?keyframes\s+(\S+)/.exec(tete);
                if (k) anim.add(k[1]);
                let p = 1;
                while (j < s.length && p) { if (s[j] === '{') p++; else if (s[j] === '}') p--; j++; }
            } else {
                for (const x of tete.split(',')) if (x.trim()) sel.add(x.trim());
                j = s.indexOf('}', i) + 1;
            }
            i = j; debut = j;
        } else i++;
    }
    return { sel, anim };
}

function mesurer() {
    const html = readFileSync(path.join(racine, 'index.html'), 'utf8');
    const a = html.indexOf('<style>') + '<style>'.length, b = html.indexOf('</style>', a);
    const dedans = selecteurs(html.slice(a, b));
    const dehors = selecteurs(readFileSync(path.join(racine, 'styles.css'), 'utf8'));
    return {
        communs: [...dedans.sel].filter((x) => dehors.sel.has(x)).sort(),
        animations: [...dedans.anim].filter((x) => dehors.anim.has(x)).sort(),
        nbDedans: dedans.sel.size
    };
}

// Liste fermée : sélecteur → pourquoi il reste aux deux endroits.
const GARDES = {
    ':root': 'les variables de la palette, pour le premier affichage',
    '*': 'le reset, premier affichage',
    'html': 'premier affichage ; le <style> fait foi (overflow-x)',
    'body': 'premier affichage ; le <style> fait foi (fond, marges, police)',
    'body.mode-clair': 'variables du mode clair ; styles.css y pose d\'autres variables, sans recouvrement',
    '.conteneur': 'premier affichage',
    '.contenu': 'premier affichage',
    '.section': 'sans elle, toutes les sections s\'affichent à la fois',
    '.section.active': 'idem',
    '.sous-section': 'idem',
    '.sous-section.active': 'idem',
    '.sous-navigation': 'la bande du haut, premier affichage',
    '.bandeau-anonymisation': 'défini ici ; styles.css ne le nomme que dans le groupe des hauteurs (1.298)',
    '.bandeau-archive': 'idem',
    '.bandeau-demo': 'idem',
    '.bandeau-mise-a-jour': 'idem',
    '.bandeau-labo-codex-data-fermer': 'idem',
    '.controle-form': '#766 : laissé inscrit, pas de lot (Grégoire, 6 sept. et 24 déc. 2026)',
    '.controle-form:focus': '#766, même décision'
};
const ANIMATIONS_GARDEES = {
    'apparition': 'l\'entrée d\'une section, avec .section.active',
    'fadeIn': 'deux définitions différentes ; celle du <style> gagne partout (inscrit, non tranché)'
};

describe('#297 · un sélecteur ne s\'écrit pas dans le <style> d\'index.html ET dans styles.css', () => {
    const { communs, animations, nbDedans } = mesurer();
    it('aucun doublon NEUF (écris la règle à un seul endroit, ou dis ici pourquoi elle reste aux deux)', () => {
        expect(communs.filter((x) => !(x in GARDES))).toEqual([]);
        expect(animations.filter((x) => !(x in ANIMATIONS_GARDEES))).toEqual([]);
    });
    it('la liste descend avec le code (retirer ce qui n\'est plus en double)', () => {
        expect(Object.keys(GARDES).filter((x) => !communs.includes(x))).toEqual([]);
        expect(Object.keys(ANIMATIONS_GARDEES).filter((x) => !animations.includes(x))).toEqual([]);
    });
    it('TÉMOIN · le détecteur lit bien les deux feuilles', () => {
        expect(nbDedans).toBeGreaterThan(300);
        expect(communs).toContain(':root');
    });
    it('TÉMOIN POSITIF · sur deux textes fabriqués, le doublon est trouvé, la règle sous @media ne l\'est pas', () => {
        const a = selecteurs('.a, .b { color: red } @media (max-width: 9px) { .c { color: red } } @keyframes k { from { opacity: 0 } }');
        const b = selecteurs('/* .z {} */ .b{margin:0} .c{margin:0} @keyframes k { to { opacity: 1 } }');
        expect([...a.sel].filter((x) => b.sel.has(x))).toEqual(['.b']);
        expect([...a.anim].filter((x) => b.anim.has(x))).toEqual(['k']);
    });
});
