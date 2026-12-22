import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche, position } from './_helpers/tranche.js';

// SENTINELLE — 22 DÉC. 2026 · CALME AU REPOS (machines modestes, piste B).
//
// Mesuré le 20 déc. (Chromium, 10 s sans toucher) : la boucle des lucioles de l'en-tête se relançait sans condition
// (~64 images/s même ciel caché), et les 50 lucioles du suivi animaient `filter: blur()` et `z-index` (et
// `box-shadow` pour les prioritaires) : repeinture à chaque image, presque un cœur occupé.
//
// Deux invariants :
//   1. les images clés des lucioles du suivi ne touchent que `transform` et `opacity` (le navigateur déplace la
//      luciole sans la repeindre) ;
//   2. `animerLucioles` ne se relance pas quand il n'y a rien à dessiner, et quelque chose la réveille.
// La mesure au navigateur : tests/mesures/repos.mjs.
//
// BREAK-TESTS (22 déc. 2026) : `filter: blur(0.3px);` remis dans une image clé de float-vertical → ROUGE ;
// le `return` d'arrêt retiré d'animerLucioles (relance d'abord) → ROUGE. Remis.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const css = readFileSync(path.join(RACINE, 'styles.css'), 'utf8');
const main = readFileSync(path.join(RACINE, 'js', 'main.js'), 'utf8');

function imagesCles(nom) {
    const debut = position(css, '@keyframes ' + nom + ' {');
    let i = position(css, '{', debut) + 1, niveau = 1;
    const depart = i;
    while (niveau > 0 && i < css.length) { if (css[i] === '{') niveau++; else if (css[i] === '}') niveau--; i++; }
    return css.slice(depart, i - 1).replace(/\/\*[\s\S]*?\*\//g, '');
}

function proprietes(bloc) {
    const noms = new Set();
    for (const m of bloc.matchAll(/\{([^{}]*)\}/g)) {
        m[1].split(';').map((d) => d.split(':')[0].trim()).filter(Boolean).forEach((n) => noms.add(n));
    }
    return [...noms].sort();
}

describe('Calme au repos (machines modestes, piste B)', () => {
    it.each(['float-vertical', 'luciole-clignote'])('@keyframes %s n’anime que transform et opacity', (nom) => {
        const permises = ['animation-timing-function', 'opacity', 'transform'];
        const autres = proprietes(imagesCles(nom)).filter((p) => !permises.includes(p));
        expect(autres, 'propriété repeinte à chaque image').toEqual([]);
    });

    it('l’éclat de la luciole prioritaire est sur ::before, qui seul clignote', () => {
        expect(css).toMatch(/\.barre-etudiant\.prioritaire::before \{[^}]*animation: luciole-clignote/);
        const regle = /\n\.barre-etudiant\.prioritaire \{([^}]*)\}/.exec(css);
        expect(regle, 'règle .barre-etudiant.prioritaire introuvable').toBeTruthy();
        expect(regle[1]).not.toMatch(/luciole-clignote/);
    });

    it('animerLucioles s’arrête avant de se relancer quand il n’y a rien à dessiner', () => {
        const corps = tranche(main, 'function animerLucioles(maintenant) {', 'function reveillerLucioles()');
        // De l'arrêt jusqu'à la relance : `tranche` jette si la relance ne vient plus APRÈS l'arrêt.
        const avantLaRelance = tranche(corps, 'if (!cielADessiner())', 'requestAnimationFrame(animerLucioles)');
        expect(avantLaRelance, 'l’arrêt doit rendre la main').toMatch(/return;/);
    });

    // QB2 (22 déc. 2026) : tant que la boucle tourne, le suivi du groupe recalcule ses 50 lucioles à chaque image.
    // Sans geste depuis REPOS_LUCIOLES, elle rend la main ; un geste la relance. Mesure : tests/mesures/ciel-en-pause.mjs.
    // BREAK-TESTS (22 déc.) : le `return` du repos retiré → ROUGE ; 'pointermove' retiré des gestes → ROUGE ;
    // `animerCiel(ciel, dt, maintenant)` (horloge non décalée) → ROUGE. Remis.
    it('le ciel se fige après un temps sans geste, et un geste le relance d’où il était', () => {
        const corps = tranche(main, 'function animerLucioles(maintenant) {', 'function reveillerLucioles()');
        const repos = tranche(corps, 'if (maintenant - dernierGesteLucioles > REPOS_LUCIOLES)', 'requestAnimationFrame(animerLucioles)');
        expect(repos, 'le repos doit rendre la main avant la relance').toMatch(/return;/);
        expect(main).toMatch(/const REPOS_LUCIOLES = 60000;/);
        // Le temps figé est retranché de l'horloge du ciel : sinon les traits s'effacent d'un coup au réveil.
        expect(corps).toMatch(/decalageLucioles \+= maintenant - reposLucioles;/);
        expect(corps).toMatch(/animerCiel\(ciel, dt, horloge\)/);
        const gestes = tranche(main, 'function noterGesteLucioles() {', "document.addEventListener('visibilitychange', reveillerLucioles)");
        expect(gestes).toMatch(/if \(reposLucioles\) reveillerLucioles\(\);/);
        for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll']) {
            expect(gestes, 'geste écouté : ' + type).toContain("'" + type + "'");
        }
        expect(gestes).toMatch(/passive: true/);
    });

    it('quelque chose réveille la boucle : visibilité, redimensionnement, ciel qui revient à l’écran', () => {
        expect(main).toMatch(/addEventListener\('visibilitychange', reveillerLucioles\)/);
        expect(main).toMatch(/addEventListener\('resize', reveillerLucioles/);
        expect(main).toMatch(/new IntersectionObserver\(/);
        // Un seul endroit relance la boucle hors d'elle-même.
        expect((main.match(/requestAnimationFrame\(animerLucioles\)/g) || []).length).toBe(2);
    });
});
