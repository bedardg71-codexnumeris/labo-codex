// =======================================================================
// LA GOMME D'ANNOTER (27 déc. 2026, visée 1.307)
// =======================================================================
// Demande de Grégoire, 27 déc. : « La gomme aurait sa place dans la page "annoter" maintenant que le trait au stylo est
// plus fluide. » Décidé le même jour : elle enlève le trait ENTIER du Stylo qu'elle touche, et rien d'autre (un code
// effacé par mégarde change le compte des erreurs) ; un passage = un seul « Annuler » ; Pencil et souris seulement ;
// rayon fixe de 12 px à l'écran, à tout zoom. Elle avait été retirée le 20 oct. (#1124) : elle n'effaçait plus que le
// surligneur.
// Jugé ici dans la vraie application, par des gestes de stylet fabriqués : un trait, plusieurs d'un passage, un geste
// rapide, le point du i, une lettre d'un mot ; un code, un tampon, un texte, une forme, un surlignage et un ancien
// trait de surligneur traversés ; Annuler (le rang des traits gardé) puis Rétablir ; un autre zoom ; le doigt ; le
// geste interrompu ; la palette détachée. La barre est jugée dans `deux-barres-annoter.spec.js`, la Modélisation dans
// `modelisation-jumelle-d-annoter.spec.js`.
// ⚠ Le Pencil réel et Safari ne sont jugés par aucun banc. ⛔ Élève et production fictifs.

import { test, expect } from '@playwright/test';
import { ouvrirCopie } from './harness/banc-copie-annotation.js';

test.use({ viewport: { width: 1180, height: 820 } });

/** La copie ouverte, les gestes du banc posés sur `window`. Les distances sont en PIXELS D'ÉCRAN depuis le coin de la page. */
async function ouvrir(page, options) {
    const suivi = await ouvrirCopie(page, undefined, options);
    await page.waitForFunction(() => window.travauxAnnotation.estActif() && document.getElementById('travaux-canvas-annotation')?.width > 100);
    await page.evaluate(() => {
        const canevas = () => document.getElementById('travaux-canvas-annotation');
        const ev = (type, x, y, plus) => {
            const r = canevas().getBoundingClientRect();
            const init = Object.assign({ bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true,
                pressure: type === 'pointerdown' || type === 'pointermove' ? 0.5 : 0, buttons: type === 'pointerdown' || type === 'pointermove' ? 1 : 0,
                clientX: r.left + x, clientY: r.top + y }, plus || {});
            // Un événement fabriqué n'a pas d'événements coalescés : le Stylo, qui ne lit qu'eux, en reçoit un. La gomme
            // est jouée sans (`plus.nu`) : c'est le cas d'un navigateur qui n'en fournit pas.
            if (type === 'pointermove' && !init.nu) init.coalescedEvents = [new PointerEvent(type, init)];
            canevas().dispatchEvent(new PointerEvent(type, init));
        };
        const vraie = Date.now.bind(Date); let avance = 0;
        Date.now = () => vraie() + avance;
        // Un trait au Stylo, de (x, y) à (x + l, y + h). Deux traits du banc n'ont jamais la même milliseconde (leur id en dépend).
        window.__trait = (x, y, l, h) => {
            window.travauxOutils.setOutilActif('stylo'); window.travauxOutils.setEpaisseurActive(2);
            avance += 5000;   // chaque trait du banc ouvre son mot, sauf demande contraire
            ev('pointerdown', x, y);
            for (let i = 1; i <= 4; i++) ev('pointermove', x + l * i / 4, y + h * i / 4);
            ev('pointerup', x + l, y + h);
        };
        // Un passage de gomme par les points donnés. `fin` : 'pointerup' (défaut) ou 'pointercancel' ; `type` : 'pen', 'touch', 'mouse'.
        window.__gomme = (points, options) => {
            const o = options || {};
            const plus = Object.assign({ nu: !!o.nu }, o.type ? { pointerType: o.type } : {});
            window.travauxOutils.setOutilActif('gomme');
            ev('pointerdown', points[0][0], points[0][1], plus);
            for (let i = 1; i < points.length; i++) ev('pointermove', points[i][0], points[i][1], plus);
            const dernier = points[points.length - 1];
            ev(o.fin || 'pointerup', dernier[0], dernier[1], plus);
        };
        window.__page = () => (window.travauxAnnotation.getAnnotationCourante().pages || {})[0] || { strokes: [], shapes: [], textAnnotations: [], stickers: [] };
        window.__ids = () => window.__page().strokes.map((t) => t.id);
        window.__annulable = () => !document.getElementById('travaux-btn-undo').disabled;
    });
    return suivi;
}

test('un trait touché part en entier ; à côté, rien ne part ; « Annuler » puis « Rétablir »', async ({ page }) => {
    const suivi = await ouvrir(page);
    const r = await page.evaluate(() => {
        window.__trait(100, 200, 80, 0);                         // un trait horizontal de 80 px
        const avant = window.__ids().length;
        window.__gomme([[140, 240], [140, 220]]);                // s'arrête à 20 px du trait : hors du rayon de 12 px
        const aCote = window.__ids().length;
        window.__gomme([[175, 190], [175, 210]]);                // le traverse près d'un bout : le trait entier part
        const touche = window.__ids().length;
        window.travauxAnnotation.annuler();
        const annule = window.__ids().length;
        window.travauxAnnotation.retablir();
        return { avant, aCote, touche, annule, retabli: window.__ids().length, outil: window.travauxOutils.getOutilActif().id };
    });
    expect(r).toEqual({ avant: 1, aCote: 1, touche: 0, annule: 1, retabli: 0, outil: 'gomme' });
    expect(suivi.erreurs).toEqual([]);
});

test('plusieurs traits d’un passage : un seul « Annuler » les ramène, chacun à son rang', async ({ page }) => {
    await ouvrir(page);
    const r = await page.evaluate(() => {
        [100, 130, 160, 190, 220].forEach((x) => window.__trait(x, 200, 0, 30));   // cinq barres verticales
        const avant = window.__ids();
        // Le passage touche la 2e, la 3e et la 4e (x = 130 à 190), pas la 1re ni la 5e.
        window.__gomme([[125, 215], [160, 215], [195, 215]]);
        const pendant = window.__ids();
        window.travauxAnnotation.annuler();
        const apresUnAnnuler = window.__ids();
        window.travauxAnnotation.annuler();                      // l'Annuler suivant retire le dernier trait écrit : le passage n'en comptait qu'un
        return { avant, pendant, apresUnAnnuler, ensuite: window.__ids().length };
    });
    expect(r.avant.length).toBe(5);
    expect(r.pendant).toEqual([r.avant[0], r.avant[4]]);
    expect(r.apresUnAnnuler, 'les traits reprennent leur rang, pas la fin de la liste').toEqual(r.avant);
    expect(r.ensuite).toBe(4);
});

test('un geste rapide ne saute pas un trait fin ; le point du i part d’un toucher ; une lettre part sans son mot', async ({ page }) => {
    await ouvrir(page);
    const r = await page.evaluate(() => {
        // Un trait fin, vertical ; la gomme passe de 150 px à gauche à 150 px à droite en UN mouvement.
        window.__trait(200, 100, 0, 60);
        window.__gomme([[50, 130], [350, 130]], { nu: true });
        const rapide = window.__ids().length;
        // Le point du i : un trait d'un seul point, posé sans bouger.
        window.travauxOutils.setOutilActif('stylo');
        const c = document.getElementById('travaux-canvas-annotation'), b = c.getBoundingClientRect();
        const un = (type) => c.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', isPrimary: true,
            pressure: type === 'pointerdown' ? 0.5 : 0, buttons: type === 'pointerdown' ? 1 : 0, clientX: b.left + 100, clientY: b.top + 300 }));
        un('pointerdown'); un('pointerup');
        const point = { pose: window.__ids().length, points: window.__page().strokes[0].points.length };
        window.__gomme([[106, 304]]);                             // un toucher, à 7 px du point
        point.reste = window.__ids().length;
        // Un mot de trois lettres (même identifiant `mot`) : la gomme n'enlève que la lettre touchée.
        const page0 = window.__page();
        [100, 120, 140].forEach((x, i) => page0.strokes.push({ id: 'S_mot' + i, tool: 'stylo', color: '#000000', lineWidth: 2, mot: 'M_banc', largeurAuTrace: b.width,
            points: [{ x: x / b.width, y: 400 / b.height, pressure: 0.5 }, { x: (x + 6) / b.width, y: 420 / b.height, pressure: 0.5 }] }));
        window.__gomme([[123, 395], [123, 425]]);
        return { rapide, point, lettres: window.__ids() };
    });
    expect(r.rapide, 'le trait fin sous un geste rapide').toBe(0);
    expect(r.point).toEqual({ pose: 1, points: 1, reste: 0 });
    expect(r.lettres).toEqual(['S_mot0', 'S_mot2']);
});

test('un code, un tampon, un texte, une forme, un surlignage et un ancien trait de surligneur restent, même traversés', async ({ page }) => {
    await ouvrir(page);
    const r = await page.evaluate(() => {
        const b = document.getElementById('travaux-canvas-annotation').getBoundingClientRect();
        const fx = (x) => x / b.width, fy = (y) => y / b.height;
        window.__trait(60, 200, 0, 30);                           // le seul trait du Stylo, sur le chemin de la gomme
        const p = window.__page();
        // Tout est posé sur la ligne y = 215, que la gomme parcourt d'un bout à l'autre de la page.
        p.strokes.push({ id: 'S_vieux_surl', tool: 'surligneur', color: '#ffff00', lineWidth: 20, opacity: 0.5, points: [{ x: fx(90), y: fy(215) }, { x: fx(120), y: fy(215) }] });
        p.strokes.push({ id: 'S_vieux_stylo', tool: 'stylo', color: '#000000', lineWidth: 2, points: [{ x: fx(130), y: fy(200) }, { x: fx(130), y: fy(230) }] });   // d'avant le 23 déc. : ni `mot` ni `largeurAuTrace`
        p.shapes.push({ id: 'SH_surl', type: 'surligneur', color: '#ffff00', lineWidth: 20, opacity: 0.5, x1: fx(150), y1: fy(215), x2: fx(190), y2: fy(215) });
        p.shapes.push({ id: 'SH_ligne', type: 'fleche', color: '#000000', lineWidth: 2, pointes: 'aucune', x1: fx(200), y1: fy(200), x2: fx(200), y2: fy(230) });
        p.shapes.push({ id: 'SH_code', type: 'errfr_1', color: '#cc0000', x1: fx(220), y1: fy(205), x2: fx(240), y2: fy(225) });
        p.textAnnotations.push({ id: 'T_1', text: 'Texte fictif', x: fx(250), y: fy(210), fontSize: 14, color: '#000000' });
        p.stickers.push({ id: 'ST_1', autocollantId: 'inexistant-du-banc', x: fx(320), y: fy(215), taille: 32 });
        const compte = () => ({ traits: window.__ids(), formes: p.shapes.length, textes: p.textAnnotations.length, tampons: p.stickers.length });
        const avant = compte();
        window.__gomme([[20, 215], [100, 215], [180, 215], [260, 215], [340, 215], [395, 215]]);
        const q = window.__page();
        return { avant, apres: { traits: window.__ids(), formes: q.shapes.length, textes: q.textAnnotations.length, tampons: q.stickers.length } };
    });
    expect(r.avant.traits.length).toBe(3);
    expect(r.avant).toMatchObject({ formes: 3, textes: 1, tampons: 1 });
    // Les deux traits du Stylo sont partis, l'ancien comme le neuf ; tout le reste est là.
    expect(r.apres).toEqual({ traits: ['S_vieux_surl'], formes: 3, textes: 1, tampons: 1 });
});

test('à un autre zoom, le rayon reste de 12 px à l’écran', async ({ page }) => {
    await ouvrir(page);
    const largeurAvant = await page.evaluate(() => document.getElementById('travaux-canvas-annotation').getBoundingClientRect().width);
    await page.evaluate(async () => { await window.travauxVisionneuse.setZoomManuel(window.travauxVisionneuse.getZoomActuel() * 2); });
    await page.waitForFunction((l) => document.getElementById('travaux-canvas-annotation').getBoundingClientRect().width > l * 1.8, largeurAvant);
    const r = await page.evaluate(() => {
        window.__trait(100, 200, 80, 0);
        window.__gomme([[140, 240], [140, 218]]);                // 18 px du trait, au zoom doublé : hors du rayon
        const a18 = window.__ids().length;
        window.__gomme([[140, 240], [140, 210]]);                // 10 px : dans le rayon
        return { a18, a10: window.__ids().length };
    });
    expect(r).toEqual({ a18: 1, a10: 0 });
});

test('le doigt n’efface rien ; un geste interrompu rend les traits et n’empile rien', async ({ page }) => {
    await ouvrir(page);
    const r = await page.evaluate(() => {
        window.__trait(100, 200, 80, 0);
        const ids = window.__ids();
        window.__gomme([[140, 180], [140, 220]], { type: 'touch' });
        const auDoigt = window.__ids().length;
        // Le stylet efface, puis Safari reprend le geste (`pointercancel`) : le trait revient, à sa place.
        window.travauxAnnotation.annuler();                      // la pile vidée du trait du banc : « Annuler » est éteint
        window.travauxAnnotation.retablir();
        const c = document.getElementById('travaux-canvas-annotation');
        let pendant = -1;
        c.addEventListener('pointercancel', () => { pendant = window.__ids().length; }, { capture: true, once: true });
        window.__gomme([[140, 180], [140, 220]], { fin: 'pointercancel' });
        const revenus = window.__ids();
        // Un seul « Annuler » reste possible : celui du trait écrit, pas un passage de gomme.
        window.travauxAnnotation.annuler();
        return { auDoigt, pendant, memesTraits: JSON.stringify(revenus) === JSON.stringify(ids), apresAnnuler: window.__ids().length, annulable: window.__annulable() };
    });
    expect(r).toEqual({ auDoigt: 1, pendant: 0, memesTraits: true, apresAnnuler: 0, annulable: false });
});

test('palette détachée : la Gomme est dans la bande du haut, compacte comme étendue, et se prend d’un toucher', async ({ page }) => {
    await ouvrir(page, { barreDetachee: true });
    const palette = page.locator('#travaux-palette-flottante');
    await expect(palette).toBeVisible();
    for (const compacte of [false, true]) {
        await page.evaluate((c) => {
            if (window.travauxOutils.estPaletteCompacte('travaux-palette-flottante') !== c) document.querySelector('#travaux-palette-flottante [data-action="travauxOutils.basculerVersionPalette"]').click();
            window.travauxOutils.setOutilActif('position');
        }, compacte);
        await page.waitForFunction((c) => window.travauxOutils.estPaletteCompacte('travaux-palette-flottante') === c, compacte);
        const gomme = palette.locator('[data-outil="gomme"]');
        await expect(gomme).toHaveCount(1);
        const m = await gomme.evaluate((g) => {
            const p = document.getElementById('travaux-palette-flottante').getBoundingClientRect(), r = g.getBoundingClientRect();
            const voisins = [...g.parentElement.children].map((x) => x.dataset.outil || x.id);
            return { voisins, dedans: r.left >= p.left && r.right <= p.right + 0.5, largeur: Math.round(r.width) };
        });
        expect(m.voisins, compacte ? 'compacte' : 'étendue').toEqual(['position', 'selection', 'travaux-btn-dupliquer', 'gomme']);
        expect(m.dedans).toBe(true);
        if (!compacte) expect(m.largeur).toBeGreaterThanOrEqual(44);
        await gomme.click();
        expect(await page.evaluate(() => window.travauxOutils.getOutilActif().id)).toBe('gomme');
        await expect(gomme).toHaveClass(/actif/);
        // « Effacer la page » garde sa place au bas de la palette.
        await expect(palette.locator('[data-action="travauxAnnotation.effacerPage"]')).toHaveCount(1);
    }
});
