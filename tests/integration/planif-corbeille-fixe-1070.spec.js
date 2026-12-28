import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1070 (3 nov. 2026) — UN BLOC LÂCHÉ SUR LA CORBEILLE DE LA CARTE D'ALIGNEMENT EST SUPPRIMÉ.
// Observé : le bloc relâché sur la corbeille était déplacé. `pointSurCorbeille` sortait dès que
// `offsetParent === null` (« palette masquée ») ; or un élément en `position: fixed` n'a JAMAIS
// d'offsetParent — et la corbeille l'est depuis #444. Le banc Vitest #433 sert un faux
// `offsetParent: {}` : seul un vrai navigateur voit le défaut.

async function ouvrirCarte(page) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.waitForTimeout(800);
    await page.evaluate(async () => { await window.activerModeDemo(); });
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
        document.querySelectorAll('.section.active, .sous-section.active')
            .forEach(el => el.classList.remove('active'));
        document.getElementById('section-conception')?.classList.add('active');
        document.getElementById('conception-carte')?.classList.add('active');
    });
    await page.evaluate(() => window.planificationCarte.initialiser());
    await page.waitForTimeout(400);
}

// La garde « carte masquée » et celle du toucher sans mouvement sont prouvées par le banc Vitest
// #433. Ici, le vrai geste : souris enfoncée sur un bloc, glissée jusqu'à la corbeille, relâchée.
test('#1070 — glissé jusqu\'à la corbeille et relâché, le bloc est supprimé', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push('pageerror: ' + e.message));
    await ouvrirCarte(page);

    // ↻ Assemblage de la 1.276.0 (#1239) : la bande du haut, les onglets et la bande du groupe collent (84 à 188 px) ;
    // le haut de la zone va sous eux, sinon le bloc visé est couvert et le geste ne le saisit pas. Puis on laisse la
    // bande décider de se resserrer (150 ms après un défilement que la page fait elle-même) avant de mesurer.
    await page.evaluate(() => {
        const zone = document.getElementById('planif-zone-travail');
        window.scrollBy(0, zone.getBoundingClientRect().top - (window.EnteteCompacte ? window.EnteteCompacte.basDuHaut() : 0));
    });
    await page.waitForFunction(() => !window.EnteteCompacte || !window.EnteteCompacte.enAttente());
    // Et l'entrée de la section finie : tant que son `transform` glisse, la corbeille `fixed` se place sur la section, pas
    // sur la fenêtre (mesuré : 0,17 px de translation restante, corbeille à 762 px dans une fenêtre de 720).
    await page.waitForFunction(() => ['section-conception', 'conception-carte']
        .every((id) => getComputedStyle(document.getElementById(id)).transform === 'none'));
    await page.evaluate(() => new Promise((fin) => requestAnimationFrame(() => requestAnimationFrame(fin))));
    const depart = await page.evaluate(() => {
        const api = window.planificationCarte;
        const corb = document.getElementById('planif-corbeille').getBoundingClientRect();
        const hautDeLaZone = document.getElementById('planif-zone-travail').getBoundingClientRect().top;
        // Un bloc sans parent, visible, loin de la corbeille, et que rien ne recouvre.
        for (const [id, nd] of api.etat.noeuds) {
            if (nd.parent) continue;
            const el = document.getElementById(id);
            if (!el) continue;
            const r = el.getBoundingClientRect();
            // Assemblage de la 1.309.0 (#425 D) : le constat sous la chaîne prend 57 px à la zone de travail, et le haut du bloc
            // passe 14 px au-dessus d'elle. On saisit le bloc à 12 px sous le haut de sa partie VISIBLE, pas de sa boîte.
            const x = r.left + Math.min(20, r.width / 2), y = Math.max(r.top, hautDeLaZone) + Math.min(12, r.height / 2);
            if (y > r.bottom) continue;
            if (r.width === 0 || y > corb.top - 80 || y < 0 || x < 0 || x > innerWidth) continue;
            const dessus = document.elementFromPoint(x, y);
            if (!dessus || !el.contains(dessus)) continue;
            return { id, x, y, cx: corb.left + corb.width / 2, cy: corb.top + corb.height / 2,
                fixe: getComputedStyle(document.getElementById('planif-corbeille')).position,
                avant: api.etat.noeuds.size };
        }
        return null;
    });
    expect(depart, 'un bloc libre et visible sur la carte de démo').not.toBeNull();
    expect(depart.fixe, 'la corbeille est en position fixe : c\'est la condition du défaut').toBe('fixed');

    await page.mouse.move(depart.x, depart.y);
    await page.mouse.down();
    await page.mouse.move((depart.x + depart.cx) / 2, (depart.y + depart.cy) / 2, { steps: 6 });
    await page.mouse.move(depart.cx, depart.cy, { steps: 6 });
    const rouge = await page.evaluate(() => document.getElementById('planif-corbeille').classList.contains('planif-corbeille-survol'));
    await page.mouse.up();

    const r = await page.evaluate((id) => ({ encore: window.planificationCarte.etat.noeuds.has(id),
        apres: window.planificationCarte.etat.noeuds.size }), depart.id);
    expect(rouge, 'la corbeille vire au rouge sous le bloc glissé').toBe(true);
    expect(r.encore, 'relâché sur la corbeille, le bloc est supprimé').toBe(false);
    expect(r.apres).toBeLessThan(depart.avant);
    expect(erreurs, erreurs.join(' | ')).toEqual([]);
});
