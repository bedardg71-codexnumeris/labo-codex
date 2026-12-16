import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EMOJI, SYMBOLE_AMBIGU, chainesJs, lignesAffichees, releverEmoji, sourcesServies } from './_helpers/emoji-affiches.js';

// SENTINELLE — aucun emoji dans les textes affichés (16 décembre 2026).
// Grégoire, devant le « 📝 » en tête d'Évaluation › Préparer : « Il ne devrait y avoir d'emoji
// nulle part dans l'application. Nous utilisons nos propres icônes svg. »
// Le relevé du jour en comptait 107 (100 lignes, 45 fichiers) : chacun est remplacé par un dessin
// de icons/luciole/ (masque `.icone-inline`), par un mot, ou retiré.
//
// Ce que la sentinelle lit : index.html, departs.html, styles.css, css/, js/ et departs/ — les
// chaînes et les gabarits des scripts (échappements \uXXXX et entités &#x…; décodés), le texte
// des pages et des feuilles hors commentaires.
// Ce qu'elle ne lit PAS, et c'est voulu :
//   · les commentaires et les messages de console.*, que personne ne voit à l'écran ;
//   · les données de l'enseignant·e : l'emoji qu'on choisit soi-même pour un tampon
//     (personnalisationObservations) est une donnée, pas un texte de l'application ;
//   · les symboles à présentation TEXTE (⚠ ▶ ↔ ↕ ↗ ↘ ✔…), qui ne sont pas des emoji mais que
//     Safari de l'iPad peut dessiner avec la police emoji : ils sont comptés par
//     `SYMBOLE_AMBIGU`, sans être interdits ici. Leur sort revient à Grégoire.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// Une chaîne qui porte un emoji sans jamais l'afficher. Chaque entrée dit pourquoi.
const EXCEPTIONS = [
    // rapport-bug.js reconnaît, dans la console qu'il recopie, les messages du codex : leur
    // préfixe est un emoji écrit par console.log, pas un texte d'écran.
    { fichier: 'js/rapport-bug.js', code: "premier.indexOf('📂')" }
];

const estExcepte = (constat) => EXCEPTIONS.some((x) => {
    if (x.fichier !== constat.fichier) return false;
    const ligne = readFileSync(path.join(racine, constat.fichier), 'utf8').split('\n')[constat.ligne - 1] || '';
    return ligne.includes(x.code);
});

describe('aucun emoji dans les textes affichés', () => {
    it('le relevé lit bien toute l\'application', () => {
        const noms = sourcesServies(racine).map((f) => path.relative(racine, f));
        expect(noms).toContain('index.html');
        expect(noms).toContain('styles.css');
        expect(noms).toContain('js/travaux-ui.js');
        expect(noms.filter((n) => n.startsWith('js/')).length).toBeGreaterThan(200);
    });

    it('⮕ aucune page, feuille ni script n\'écrit d\'emoji à l\'écran', () => {
        const constats = releverEmoji(racine).filter((c) => !estExcepte(c))
            .map((c) => `${c.fichier}:${c.ligne} ${c.trouves.join(' ')} — ${c.texte.slice(0, 80)}`);
        expect(constats, 'Remplace chaque emoji par un dessin de icons/luciole/ (classe .icone-inline), par un mot, ou retire-le.').toEqual([]);
    });

    it('chaque exception sert encore', () => {
        const constats = releverEmoji(racine);
        for (const x of EXCEPTIONS) {
            expect(constats.filter((c) => c.fichier === x.fichier && estExcepte(c)).length, x.code).toBeGreaterThan(0);
        }
    });
});

// Le relevé doit pouvoir ÉCHOUER : chaque forme sous laquelle un emoji arrive à l'écran est vue,
// et ce que l'écran ne montre pas est ignoré.
describe('le relevé voit les emoji sous toutes leurs écritures', () => {
    const vus = (fichier, source) => lignesAffichees(fichier, source).filter((l) => EMOJI.test(l.texte)).map((l) => l.ligne);

    it('dans un script : en clair, échappé (\\uD83D\\uDCDD, \\u{1F4DD}), en entité, dans un gabarit', () => {
        expect(vus('x.js', "var a = '📝';")).toEqual([1]);
        expect(vus('x.js', "var a = '\\uD83D\\uDCDD';")).toEqual([1]);
        expect(vus('x.js', "var a = '\\u{1F4DD}';")).toEqual([1]);
        expect(vus('x.js', "var a = '<div>&#x1F4DD;</div>';")).toEqual([1]);
        expect(vus('x.js', "var a = '&#128221;';")).toEqual([1]);
        expect(vus('x.js', 'var a = `un\ndeux \\u{1F4DD}\ntrois ${b} ⭐`;')).toEqual([2, 3]);
        expect(vus('x.js', "var a = 'attention \\u26A0\\uFE0F';")).toEqual([1]);
    });

    it('dans un script : ni les commentaires, ni console.*, ni une expression rationnelle, ni un commentaire HTML de gabarit', () => {
        expect(vus('x.js', "// 📝 note\n/* ✅ fait */\nvar a = 1;")).toEqual([]);
        expect(vus('x.js', "console.log('✅ prêt', `📂 ${a}`);\nconsole.warn('⚠️');")).toEqual([]);
        expect(vus('x.js', 'var r = /^[📝⭐]/u;')).toEqual([]);
        expect(vus('x.js', 'var a = `<!-- 🆕 section -->\n<p>texte</p>`;')).toEqual([]);
    });

    it('dans une page et une feuille : le texte, les entités, les échappements CSS ; pas les commentaires', () => {
        expect(vus('x.html', '<p>ok</p>\n<span>&#x2139;&#xFE0F;</span>\n<!-- 📝 -->\n<b>⭐</b>')).toEqual([2, 4]);
        expect(vus('x.css', "/* 💡 */\n.a::before { content: '\\1F4A1 '; }\n.b::before { content: '⚠️ '; }")).toEqual([2, 3]);
    });

    it('un symbole à présentation texte n\'est pas un emoji, mais reste compté à part', () => {
        for (const s of ['⚠', '▶', '↔', '↕', '↗', '✔', '★', '◆', '✓', '→', '©']) expect(EMOJI.test(s), s).toBe(false);
        for (const s of ['⚠', '▶', '↔', '↗']) expect(SYMBOLE_AMBIGU.test(s), s).toBe(true);
        for (const s of ['★', '◆', '✓', '→', '©']) expect(SYMBOLE_AMBIGU.test(s), s).toBe(false);
        // Le même signe devient un emoji dès qu'on lui colle le sélecteur U+FE0F.
        expect(EMOJI.test('⚠\uFE0F')).toBe(true);
    });

    it('les chaînes d\'un fichier que l\'analyseur refuse sont lues quand même', () => {
        expect(chainesJs("function f() { export {}; }\nvar a = '📝';").some((c) => EMOJI.test(c.texte))).toBe(true);
    });
});
