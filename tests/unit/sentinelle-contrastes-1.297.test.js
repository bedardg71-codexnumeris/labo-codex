import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE — 1.297, LOT 1 · LES TEXTES POSÉS SUR UNE COULEUR SE LISENT (règle 3 de Grégoire, 23 déc. 2026).
//
// La règle : sur un fond vif, le texte est foncé et le fond reste ; un texte coloré posé sur une surface prend la
// teinte « texte » de sa famille. Mesuré le 25 déc. 2026 par axe-core sur les 40 écrans de la démo : 269 éléments
// sous 4,5 pour 1 en clair, 168 en sombre ; après le lot, il reste des groupes inactifs et une animation.
//
// Ce que ce banc tient, sans navigateur :
//   A — chaque couple de variables retenu fait 4,5 pour 1 au moins dans les QUATRE palettes que l'écran peut porter
//       (sombre, clair, et les deux du mode anonymisé de css/palette-sous-bois.css) ;
//   B — les variables de rôle neuves existent dans `:root` et dans `.mode-clair` de styles.css, et le <style>
//       d'index.html en porte le double À L'IDENTIQUE (relais #297 : le premier affichage) ;
//   C — le blanc ne revient pas sur un aplat vif ou d'accent : aucune règle des feuilles ne pose `color: white`
//       sur un fond `var(--vert-succes)`, `var(--bleu-clair)`, `var(--accent-primaire)`, `var(--btn-annuler)`…
//       quand ce couple tombe sous 4,5 dans l'une des palettes.
//
// Ce qu'il ne voit pas : les couleurs posées par les scripts, les fonds en dégradé, les opacités, Safari. Le
// verdict d'un écran reste axe-core sur la démo, puis l'œil.
//
// BREAK-TESTS (25 déc. 2026) : `--texte-vert: #34c759` dans `.mode-clair` → A rougit (« clair », 2,2) ;
// `--texte-sur-accent` retiré du <style> d'index.html → B rougit ; `color: white` rendu à
// `.travaux-badge-pill.evalue` → C rougit en nommant la règle.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const STYLES = sansCommentaires(lire('styles.css'));
const SOUS_BOIS = sansCommentaires(lire('css/palette-sous-bois.css'));
const INDEX = lire('index.html');

/** Le corps du premier bloc portant ce sélecteur exact. */
function bloc(css, selecteur) {
    const m = new RegExp('(?:^|\\})\\s*' + selecteur.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}', 'm').exec(css);
    if (!m) throw new Error('bloc introuvable : ' + selecteur);
    return m[1];
}
function variables(corps) {
    const o = {};
    for (const m of corps.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) o[m[1]] = m[2].trim();
    return o;
}

const sombre = { ...variables(bloc(STYLES, ':root')), ...variables(bloc(SOUS_BOIS, ':root')) };
const clair = { ...sombre, ...variables(bloc(STYLES, '.mode-clair')), ...variables(bloc(SOUS_BOIS, 'body.mode-clair')) };
const PALETTES = {
    sombre,
    clair,
    'anonymisé sombre': { ...sombre, ...variables(bloc(SOUS_BOIS, 'body[data-mode="anonymisation"]:not(.mode-clair)')) },
    'anonymisé clair': { ...clair, ...variables(bloc(SOUS_BOIS, 'body.mode-clair[data-mode="anonymisation"]')) }
};

function resoudre(palette, valeur, profondeur = 0) {
    if (profondeur > 12) throw new Error('boucle : ' + valeur);
    const v = valeur.trim();
    const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(v);
    if (!m) return v;
    if (palette[m[1]] !== undefined) return resoudre(palette, palette[m[1]], profondeur + 1);
    if (m[2]) return resoudre(palette, m[2], profondeur + 1);
    throw new Error('variable indéfinie : ' + m[1]);
}
function rgba(couleur) {
    let c = couleur.trim();
    if (c === 'white') c = '#ffffff';
    if (c[0] === '#') {
        let h = c.slice(1);
        if (h.length === 3) h = [...h].map((x) => x + x).join('');
        return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(1);
    }
    const m = /^rgba?\(([^)]+)\)$/.exec(c);
    if (!m) throw new Error('couleur illisible : ' + couleur);
    const t = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return [t[0], t[1], t[2], t[3] ?? 1];
}
const poser = (haut, bas) => [0, 1, 2].map((i) => haut[i] * haut[3] + bas[i] * (1 - haut[3])).concat(1);
function luminance(c) {
    const [r, g, b] = c.slice(0, 3).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Le contraste d'un texte sur des fonds empilés (le premier est le plus proche du texte, le dernier est opaque). */
export function contraste(palette, texte, fonds) {
    let fond = [255, 255, 255, 1];
    for (const f of [...fonds].reverse()) fond = poser(rgba(resoudre(palette, f)), fond);
    const t = poser(rgba(resoudre(palette, texte)), fond);
    const [a, b] = [luminance(t), luminance(fond)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
}

const SURFACES = ['var(--surface-carte)', 'var(--surface-page)', 'var(--surface-element)'];
/** [texte, fonds empilés] : un texte sur une surface vaut pour les trois surfaces. */
const COUPLES = [
    // Sur un aplat vif, le texte foncé
    ['var(--texte-sur-vif)', ['var(--vert-succes)']],
    ['var(--texte-sur-vif)', ['var(--turquoise-500, #2da89e)']],
    ['var(--texte-sur-vif)', ['var(--btn-annuler)']],
    ['var(--texte-sur-accent)', ['var(--bleu-clair)']],
    ['var(--texte-sur-accent)', ['var(--accent-primaire)']],
    ['var(--texte-sur-accent)', ['var(--gris-moyen)']],
    ['var(--texte-sur-accent)', ['var(--gris-fonce)']],
    ['var(--texte-sur-bandeau)', ['var(--vert-doux)']],
    ['var(--pastille-attention-texte)', ['var(--pastille-attention-fond)']],   // #1162
    // Les badges de patron et de RàI, sur leur fond teinté posé sur une surface
    ...SURFACES.flatMap((s) => [
        ['var(--badge-pattern-stable-texte)', ['var(--badge-pattern-stable-fond)', s]],
        ['var(--badge-pattern-defi-texte)', ['var(--badge-pattern-defi-fond)', s]],
        ['var(--badge-pattern-emergent-texte)', ['var(--badge-pattern-emergent-fond)', s]],
        ['var(--badge-pattern-critique-texte)', ['var(--badge-pattern-critique-fond)', s]],
        ['var(--rai-2-texte)', ['rgba(99, 102, 241, 0.15)', s]],
        ['var(--rai-3-texte)', ['rgba(124, 58, 237, 0.15)', s]],
        ['var(--texte-rouge)', ['var(--conge-bg)', s]],
        // Un texte coloré sur une surface
        ['var(--texte-vert)', [s]],
        ['var(--texte-bleu)', [s]],
        ['var(--texte-rouge)', [s]],
        ['var(--zone-signale-texte)', [s]],   // foncé en clair : décision de Grégoire du 25 déc. 2026 (voir sentinelle-jaune-signale)
        ['var(--zone-bas-texte)', [s]],
        ['var(--alerte-texte-attention)', [s]],
        ['var(--badge-pattern-stable-texte)', [s]],
        ['var(--badge-pattern-defi-texte)', [s]],
        ['var(--badge-pattern-emergent-texte)', [s]],
        ['var(--badge-pattern-critique-texte)', [s]],
        ['var(--rai-1-texte)', [s]],
        // Les titres de zone de la palette de la carte d'alignement, sur leur voile à 6 %
        ['var(--zone-pourquoi-texte)', ['rgba(59, 130, 246, 0.06)', s]],
        ['var(--zone-quoi-texte)', ['rgba(249, 115, 22, 0.06)', s]],
        ['var(--zone-comment-texte)', ['rgba(22, 163, 74, 0.06)', s]],
        ['var(--zone-verifier-texte)', ['rgba(217, 70, 239, 0.06)', s]],
        ['var(--zone-structure-texte)', ['rgba(147, 51, 234, 0.06)', s]],
        ['var(--zone-explicite-texte)', ['rgba(6, 182, 212, 0.06)', s]]
    ]),
    ['var(--calendrier-weekend-texte)', ['var(--surface-carte)']]
];

const NEUVES = ['--texte-sur-vif', '--texte-sur-accent', '--texte-sur-bandeau', '--texte-vert', '--texte-bleu', '--texte-rouge',
    '--rai-1-texte', '--rai-2-texte', '--rai-3-texte',
    '--zone-pourquoi-texte', '--zone-quoi-texte', '--zone-comment-texte', '--zone-verifier-texte', '--zone-structure-texte', '--zone-explicite-texte'];

describe('1.297 lot 1 — les textes posés sur une couleur se lisent', () => {
    it('A — chaque couple retenu fait 4,5 pour 1 dans les quatre palettes', () => {
        const sousLeSeuil = [];
        for (const [nom, palette] of Object.entries(PALETTES)) {
            for (const [texte, fonds] of COUPLES) {
                const r = contraste(palette, texte, fonds);
                if (r < 4.5) sousLeSeuil.push(`${nom} : ${texte} sur ${fonds.join(' sur ')} = ${r.toFixed(2)}`);
            }
        }
        expect(sousLeSeuil).toEqual([]);
    });

    it('B — les variables de rôle existent dans styles.css et, à l\'identique, dans le <style> d\'index.html', () => {
        const style = sansCommentaires(/<style>([\s\S]*?)<\/style>/.exec(INDEX)[1]);
        const racineIndex = variables(bloc(style, ':root'));
        const clairIndex = variables(bloc(style, 'body.mode-clair'));
        const racine = variables(bloc(STYLES, ':root'));
        const modeClair = variables(bloc(STYLES, '.mode-clair'));
        const ecarts = [];
        for (const v of NEUVES) {
            if (racine[v] === undefined) ecarts.push(`${v} absente de :root (styles.css)`);
            if (racineIndex[v] !== racine[v]) ecarts.push(`${v} : :root d'index.html (${racineIndex[v]}) ≠ styles.css (${racine[v]})`);
            if (clairIndex[v] !== modeClair[v]) ecarts.push(`${v} : mode clair d'index.html (${clairIndex[v]}) ≠ styles.css (${modeClair[v]})`);
        }
        // `--texte-sur-vif` vaut dans les deux modes ; toutes les autres changent en clair.
        for (const v of NEUVES.filter((x) => x !== '--texte-sur-vif')) {
            if (modeClair[v] === undefined) ecarts.push(`${v} n'est pas redéfinie par .mode-clair`);
        }
        expect(ecarts).toEqual([]);
    });

    it('C — aucune règle ne repose du blanc sur un aplat vif ou d\'accent qui le rend illisible', () => {
        const APLAT = /^var\(--(vert-succes|turquoise-500|btn-annuler|orange-fond|vert-leger|bleu-clair|accent-primaire|planif-couleur-selection|gris-moyen)\b/;
        const feuilles = ['styles.css', ...readdirSync(path.join(RACINE, 'css')).filter((f) => f.endsWith('.css')).map((f) => 'css/' + f)];
        const fautives = [];
        for (const f of feuilles) {
            const css = sansCommentaires(lire(f));
            for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
                const selecteur = m[1].trim().replace(/\s+/g, ' ');
                const fonds = [...m[2].matchAll(/(?:^|;|\n)\s*background(?:-color)?\s*:\s*([^;]+)/g)].map((x) => x[1].trim().replace(/\s*!important/, ''));
                const couleur = /(?:^|;|\n)\s*color\s*:\s*(white|#fff|#ffffff)\s*(?:!important)?\s*(?:;|$)/i.exec(m[2]);
                if (!fonds.length || !couleur) continue;
                const fond = fonds[fonds.length - 1];
                if (!APLAT.test(fond)) continue;
                for (const [nom, palette] of Object.entries(PALETTES)) {
                    if (/mode-clair/.test(selecteur) && !/clair/.test(nom)) continue;
                    let r;
                    try { r = contraste(palette, '#ffffff', [fond, 'var(--surface-carte)']); } catch (e) { continue; }
                    if (r < 4.5) { fautives.push(`${f} · ${selecteur.slice(0, 80)} · blanc sur ${fond} = ${r.toFixed(2)} (${nom})`); break; }
                }
            }
        }
        expect(fautives).toEqual([]);
    });

    // Vu par Grégoire le 29 déc. 2026 : en sombre, les cinq titres du volet étaient en --bleu-fonce, à 1,14 pour 1.
    // BREAK-TEST : `--bleu-fonce` rendu à un titre → rougit en sombre ; la règle du texte d'exemple retirée → rougit.
    it('D — les textes du volet « Informations confidentielles » se lisent dans les quatre palettes', () => {
        const debut = INDEX.indexOf('<div id="modalConfidentiel"');
        const volet = INDEX.slice(debut, INDEX.indexOf('MODAL ARCHIVES', debut));
        const couleurs = [...volet.matchAll(/style="(?:[^"]*;)?\s*color:\s*([^;"]+)/g)].map((m) => m[1].trim());
        expect(couleurs.length).toBeGreaterThanOrEqual(6);
        const exemple = /#confidentiel-notes::placeholder\s*\{\s*color:\s*([^;}]+)/.exec(STYLES);
        expect(exemple).not.toBeNull();
        const fautifs = [];
        for (const [nom, palette] of Object.entries(PALETTES)) {
            for (const [c, fond] of [...couleurs.map((x) => [x, 'var(--surface-carte)']), [exemple[1].trim(), 'var(--surface-element)']]) {
                const r = contraste(palette, c, [fond]);
                if (r < 4.5) fautifs.push(`${c} sur ${fond} = ${r.toFixed(2)} (${nom})`);
            }
        }
        expect(fautifs).toEqual([]);
    });
});
