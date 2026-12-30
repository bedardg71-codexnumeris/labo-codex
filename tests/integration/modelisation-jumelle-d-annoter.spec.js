// LA MODÉLISATION, PAGE JUMELLE D'ANNOTER (1.289, retour de Grégoire du 23 déc. 2026, iPad).
// Avant : les outils partagés nommaient la page d'Annoter par son identifiant. Dans la Modélisation, la palette passait
// sous la barre du haut, Codes et Tampons ne se posaient nulle part, Texte n'ouvrait rien, et ni le fond, ni le plein
// écran, ni « Optimiser l'espace » n'existaient. Mesuré le même soir : Annoter ouvert avant la Modélisation laissait
// treize identifiants en double.
// Ce banc joue LES MÊMES GESTES dans les deux pages, et compare leurs commandes : un outil ajouté à la barre d'Annoter
// sans arriver dans la Modélisation le fait rougir (ou s'inscrit, exprès, dans `PROPRES_A_ANNOTER`).
// Break-test joué le 23 déc. : `cadreAffiche` ramené au seul cadre d'Annoter, les gestes de la Modélisation rougissent.
import { test, expect } from '@playwright/test';
import { ouvrirCopie, attendre } from './harness/banc-copie-annotation.js';

test.use({ viewport: { width: 1180, height: 820 } });

const ANNOTER = '#travaux-conteneur-document';
const MODELISATION = '#model-conteneur-document';
// Ce que la Modélisation n'a pas, par décision : elle n'évalue rien et ne suit aucun élève.
// Le Stylo du Tableau blanc est une famille, avec le Pointeur (29 déc. 2026) ; sur une copie, un bouton simple.
const BOUTON_STYLO = { [ANNOTER]: '[data-outil="stylo"]', [MODELISATION]: '#travaux-barre2-ecrire' };
const PROPRES_AU_TABLEAU_BLANC = ['#travaux-barre2-ecrire', 'outil:pointeur'];
const PROPRES_A_ANNOTER = ['#travaux-annot-btn-verrou', 'action:basculerVerrouDepuisAnnotation'];

/** La Modélisation ouverte sur une image blanche de 600 × 800 (le fichier reste en mémoire, comme au banc #1380). */
async function ouvrirModelisation(page) {
    await page.evaluate(() => {
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
        const blobs = {};
        const avant = window.travauxStockage.recupererBlob;
        window.travauxStockage.stockerBlob = async (id, blob) => { blobs[id] = blob; };
        window.travauxStockage.recupererBlob = async function (id) { return blobs[id] || avant.apply(this, arguments); };
        window.afficherSection('animation');   // ↻ 27 déc. 2026 : le tableau blanc est le premier sous-onglet de l'onglet Animation, il s'ouvre avec lui
    });
    const png = Buffer.from((await page.evaluate(() => {
        const c = document.createElement('canvas');
        c.width = 600; c.height = 800;
        const x = c.getContext('2d');
        x.fillStyle = '#ffffff'; x.fillRect(0, 0, 600, 800);
        return c.toDataURL('image/png');
    })).split(',')[1], 'base64');
    const [choix] = await Promise.all([
        page.waitForEvent('filechooser'),
        page.locator('#model-toolbar [data-action="modelisation.ouvrirFichierLocal"]').click()
    ]);
    await choix.setFiles({ name: 'banc-jumelle.png', mimeType: 'image/png', buffer: png });
    await page.waitForFunction(() => window.travauxAnnotation.estActif()
        && document.getElementById('model-canvas-annotation').width > 100
        && !!document.querySelector('#model-conteneur-document #travaux-barre2-annoter'));
    await attendre(page, 600);
}

async function demarrerSurModelisation(page) {
    const suivi = { erreurs: [] };
    page.on('pageerror', (e) => suivi.erreurs.push(String(e)));
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    const { pathToFileURL } = await import('node:url');
    const path = await import('node:path');
    await page.goto(pathToFileURL(path.resolve(process.cwd(), '..', 'index.html')).href);
    await page.waitForFunction(() => window.demarrageTermine === true && window.travauxStockage && window.travauxAnnotation && window.travauxUI);
    await ouvrirModelisation(page);
    return suivi;
}

const doublons = (page) => page.evaluate(() => {
    const compte = {};
    document.querySelectorAll('[id]').forEach((e) => { compte[e.id] = (compte[e.id] || 0) + 1; });
    return Object.keys(compte).filter((k) => compte[k] > 1);
});

/** Les commandes de la deuxième barre d'un cadre : ce qu'on peut y toucher, dans l'ordre. */
const commandesBarre = (page, racine) => page.evaluate((r) => [...document.querySelectorAll(r + ' .barre2-outils button, ' + r + ' .barre2-outils input')].map((b) =>
    b.dataset.outil ? 'outil:' + b.dataset.outil
        : b.dataset.pointes ? 'pointes:' + b.dataset.pointes
            : b.dataset.couleur ? 'couleur:' + b.dataset.couleur
                : b.id ? '#' + b.id : 'action:' + (b.dataset.action || b.dataset.onInput || '?')), racine);

/** Les mêmes gestes, dans le cadre nommé. Rend ce qui a été mesuré. */
async function jouerLesGestes(page, racine) {
    const m = {};
    const lire = (fn, arg) => page.evaluate(fn, arg === undefined ? racine : arg);
    const dansLaZone = (id) => lire(({ r, id }) => {
        const p = document.getElementById(id);
        const cadre = document.querySelector(r);
        if (!p || !cadre.contains(p) || p.getClientRects().length === 0) return 'absente';
        const barre = cadre.querySelector('.annot-barre2').getBoundingClientRect();
        const zone = cadre.querySelector('.travaux-zone-canvas').getBoundingClientRect();
        const b = p.getBoundingClientRect();
        // Entière sous la barre, donc saisissable par sa barre de titre : c'est ce qui manquait à la Modélisation.
        return b.top >= barre.bottom - 1 && b.top >= zone.top - 1 && b.left >= zone.left - 1 && b.right <= zone.right + 1 ? 'dans la zone' : 'hors de la zone';
    }, { r: racine, id });

    // La deuxième barre porte les outils ; Codes et Tampons sont ouvertes, sous elle.
    m.barre = await lire((r) => !!document.querySelector(r + ' .barre2-outils #travaux-barre2-annoter'));
    m.codes = await dansLaZone('travaux-palette-erreurs-fr');
    m.tampons = await dansLaZone('travaux-palette-tampons');

    // Leurs boutons les ferment et les rouvrent, et disent leur état.
    const bascule = async (nom, id) => {
        const btn = page.locator(racine + ' [data-bascule-palette="' + nom + '"]');
        const etats = [await btn.getAttribute('aria-pressed')];
        await btn.click();
        etats.push(await btn.getAttribute('aria-pressed'), await dansLaZone(id));
        await btn.click();
        etats.push(await btn.getAttribute('aria-pressed'), await dansLaZone(id));
        return etats;
    };
    m.basculeCodes = await bascule('codes', 'travaux-palette-erreurs-fr');
    m.basculeTampons = await bascule('tampons', 'travaux-palette-tampons');

    // Le curseur du canevas suit l'outil.
    await page.locator(racine + ' .barre2-outils ' + BOUTON_STYLO[racine]).click();
    m.curseurStylo = await lire((r) => document.querySelector(r + ' .travaux-canvas-annotation').style.cursor !== '');
    await page.evaluate(() => window.travauxOutils.setOutilActif('errfr_' + window.codesAnnotation.listeCodes(null)[0].code));
    m.curseurCode = await lire((r) => /^url\(/.test(document.querySelector(r + ' .travaux-canvas-annotation').style.cursor));

    // La Gomme (27 déc. 2026) : un trait écrit au Stylo, puis un passage de gomme en travers ; « Annuler » le ramène.
    {
        const page0 = () => page.evaluate(() => ((window.travauxAnnotation.getAnnotationCourante().pages || {})[0] || { strokes: [] }).strokes.length);
        const d = await page.locator(racine + ' .travaux-canvas-annotation').boundingBox();
        const z = await page.locator(racine + ' .travaux-zone-canvas').boundingBox();
        const gx = d.x + 120, gy = Math.max(d.y, z.y) + 140;
        await page.locator(racine + ' .barre2-outils ' + BOUTON_STYLO[racine]).click();
        await page.mouse.move(gx, gy); await page.mouse.down(); await page.mouse.move(gx + 60, gy, { steps: 4 }); await page.mouse.up();
        const ecrits = await page0();
        await page.locator(racine + ' #travaux-barre2-gomme').click();
        m.curseurGomme = await lire((r) => /^url\(/.test(document.querySelector(r + ' .travaux-canvas-annotation').style.cursor));
        await page.mouse.move(gx + 30, gy - 40); await page.mouse.down(); await page.mouse.move(gx + 30, gy + 40, { steps: 4 }); await page.mouse.up();
        const restants = await page0();
        await page.evaluate(() => window.travauxAnnotation.annuler());
        m.gomme = [ecrits, restants, await page0()];
        await page.evaluate(() => { window.travauxAnnotation.annuler(); });   // le trait du banc repart : la page reste vide pour la suite
    }

    // Texte : un toucher sur le document ouvre la zone de saisie, dans le cadre, là où on a touché.
    await page.locator(racine + ' .barre2-outils [data-outil="texte"]').click();
    const doc = await page.locator(racine + ' .travaux-canvas-annotation').boundingBox();
    const zone = await page.locator(racine + ' .travaux-zone-canvas').boundingBox();
    const x = doc.x + 60, y = Math.max(doc.y, zone.y) + 80;
    await page.mouse.click(x, y);
    await attendre(page, 200);
    m.texte = await lire(({ r, x, y }) => {
        const t = document.getElementById('travaux-texte-inline');
        if (!t || !document.querySelector(r).contains(t)) return 'aucune zone de saisie';
        const b = t.getBoundingClientRect();
        return Math.abs(b.left - x) < 30 && Math.abs(b.top - y) < 30 ? 'sous le toucher' : 'ailleurs';
    }, { r: racine, x, y });
    await page.keyboard.press('Escape');
    await page.locator(racine + ' .barre2-outils [data-outil="position"]').click();

    // Le fond du canevas, dans le menu du premier bouton de la barre.
    await page.locator(racine + ' .annot-barre2 .actions-menu > button').click();
    await page.locator(racine + ' .actions-fond-swatches [data-fond="#2c3e50"]').click();
    m.fond = await lire((r) => getComputedStyle(document.querySelector(r + ' .travaux-canvas-container')).backgroundColor);
    m.fondGarde = await page.evaluate(() => window.db.getSync('travaux-fond-canvas', null));
    await page.locator(racine + ' .actions-fond-swatches [data-fond=""]').click();
    await page.mouse.click(doc.x + 200, Math.max(doc.y, zone.y) + 200);

    // Le plein écran, et Échap pour en sortir.
    await page.locator(racine + ' [data-action="travauxUI.togglePleinEcran"]').click();
    // Le cadre va du haut AU BAS de l'écran (25 déc. 2026, capture de Grégoire sur iPad : la Modélisation gardait sa
    // hauteur de page, `100vh - 208px`, et laissait une bande vide sous le document).
    m.pleinEcran = await lire((r) => {
        const cadre = document.querySelector(r), b = cadre.getBoundingClientRect();
        return cadre.classList.contains('travaux-plein-ecran') && b.top === 0 && Math.abs(b.bottom - window.innerHeight) <= 1;
    });
    await page.keyboard.press('Escape');
    m.pleinEcranQuitte = await lire((r) => !document.querySelector(r).classList.contains('travaux-plein-ecran'));

    // « Optimiser l'espace » : les palettes se rangent, la copie garde sa place ; « Rétablir » y revient.
    const optimiser = page.locator(racine + ' .travaux-btn-optimiser');
    await optimiser.click();
    await attendre(page, 500);
    m.optimise = await lire((r) => ({
        presse: document.querySelector(r + ' .travaux-btn-optimiser').getAttribute('aria-pressed'),
        reserve: parseFloat(getComputedStyle(document.querySelector(r + ' .travaux-zone-canvas')).getPropertyValue('--disposition-reserve')) > 0,
        compactes: ['travaux-palette-erreurs-fr', 'travaux-palette-tampons'].map((id) => window.travauxOutils.estPaletteCompacte(id)).every(Boolean)
    }));
    await optimiser.click();
    await attendre(page, 500);
    m.retabli = await optimiser.getAttribute('aria-pressed');

    // « Détacher » : la palette Annotation, entière dans la zone ; « Rattacher » : les outils reviennent dans la barre.
    await page.locator(racine + ' #travaux-btn-detacher-barre').click();
    m.detachee = await dansLaZone('travaux-palette-flottante');
    await page.locator(racine + ' #travaux-btn-rattacher-barre').click();
    m.rattachee = await lire((r) => !document.getElementById('travaux-palette-flottante') && !!document.querySelector(r + ' #travaux-barre2-annoter'));
    return m;
}

const ATTENDU = {
    barre: true, codes: 'dans la zone', tampons: 'dans la zone',
    basculeCodes: ['true', 'false', 'absente', 'true', 'dans la zone'],
    basculeTampons: ['true', 'false', 'absente', 'true', 'dans la zone'],
    curseurStylo: true, curseurCode: true, curseurGomme: true, gomme: [1, 0, 1], texte: 'sous le toucher',
    fond: 'rgb(44, 62, 80)', fondGarde: '#2c3e50',
    pleinEcran: true, pleinEcranQuitte: true,
    optimise: { presse: 'true', reserve: true, compactes: true }, retabli: 'false',
    detachee: 'dans la zone', rattachee: true
};

test.describe('La Modélisation, page jumelle d’Annoter (1.289)', () => {
    test('les gestes d’Annoter (témoin)', async ({ page }) => {
        const suivi = await ouvrirCopie(page);
        await page.waitForFunction(() => window.travauxAnnotation.estActif() && !!document.getElementById('travaux-barre2-annoter'));
        await attendre(page, 600);
        expect(await jouerLesGestes(page, ANNOTER)).toEqual(ATTENDU);
        expect(await doublons(page)).toEqual([]);
        expect(suivi.erreurs).toEqual([]);
    });

    test('les mêmes gestes dans la Modélisation', async ({ page }) => {
        const suivi = await demarrerSurModelisation(page);
        expect(await jouerLesGestes(page, MODELISATION)).toEqual(ATTENDU);
        expect(await doublons(page)).toEqual([]);
        expect(suivi.erreurs).toEqual([]);
    });

    test('les deux barres portent les mêmes commandes, sauf le verrou ; la barre du haut a le plein écran et « Optimiser »', async ({ page }) => {
        await ouvrirCopie(page);
        await page.waitForFunction(() => window.travauxAnnotation.estActif() && !!document.getElementById('travaux-barre2-annoter'));
        const annoter = (await commandesBarre(page, ANNOTER)).filter((c) => !PROPRES_A_ANNOTER.includes(c));
        await ouvrirModelisation(page);
        const toutes = await commandesBarre(page, MODELISATION);
        expect(toutes.filter((c) => PROPRES_AU_TABLEAU_BLANC.includes(c))).toEqual(PROPRES_AU_TABLEAU_BLANC);
        const modelisation = toutes.filter((c) => !PROPRES_AU_TABLEAU_BLANC.includes(c));
        expect(annoter.length).toBeGreaterThan(30);
        expect(modelisation).toEqual(annoter);
        const haut = await page.evaluate((r) => ({
            palettes: [...document.querySelectorAll(r + ' .annot-toolbar [data-bascule-palette]')].map((b) => b.dataset.basculePalette),
            pleinEcran: !!document.querySelector(r + ' .annot-toolbar [data-action="travauxUI.togglePleinEcran"]'),
            optimiser: !!document.querySelector(r + ' .annot-toolbar [data-action="travauxDisposition.basculer"]'),
            fond: document.querySelectorAll(r + ' .annot-barre2 .actions-fond-swatches [data-fond]').length,
            // Ni Évaluer, ni Verrouiller, ni production de référence.
            evaluer: document.querySelectorAll(r + ' [data-action="travauxUI.basculerMode"], ' + r + ' #travaux-annot-btn-verrou, ' + r + ' [data-action="travauxReference.ouvrir"]').length
        }), MODELISATION);
        expect(haut).toEqual({ palettes: ['codes', 'tampons'], pleinEcran: true, optimiser: true, fond: 12, evaluer: 0 });
    });

    test('d’Annoter à la Modélisation et retour : aucun identifiant en double, les outils suivent la page affichée', async ({ page }) => {
        const suivi = await ouvrirCopie(page);
        await page.waitForFunction(() => window.travauxAnnotation.estActif() && !!document.getElementById('travaux-barre2-annoter'));
        expect(await doublons(page)).toEqual([]);

        await ouvrirModelisation(page);
        expect(await doublons(page)).toEqual([]);
        const ou = (id) => page.evaluate((i) => {
            const e = document.getElementById(i);
            return !e ? null : e.closest('#model-conteneur-document') ? 'modelisation' : e.closest('#travaux-conteneur-document') ? 'annoter' : 'ailleurs';
        }, id);
        expect([await ou('travaux-barre2-annoter'), await ou('travaux-palette-erreurs-fr'), await ou('travaux-palette-tampons'), await ou('travaux-btn-undo')])
            .toEqual(['modelisation', 'modelisation', 'modelisation', 'modelisation']);
        // La barre d'Annoter, cachée, a rendu ses outils.
        expect(await page.evaluate(() => document.getElementById('travaux-barre2-outils').children.length)).toBe(0);

        // Un trait posé dans la Modélisation allume « Annuler », le sien.
        await page.evaluate(() => { window.travauxOutils.setOutilActif('stylo'); window.travauxOutils.setEpaisseurActive(3); });
        const doc = await page.locator('#model-canvas-annotation').boundingBox();
        const zone = await page.locator('#model-zone-canvas').boundingBox();
        const x = doc.x + 80, y = Math.max(doc.y, zone.y) + 120;
        await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 80, y + 10, { steps: 8 }); await page.mouse.up();
        await expect(page.locator('#model-conteneur-document #travaux-btn-undo')).toBeEnabled();

        // Retour à Annoter : la copie rouverte reprend ses outils.
        await page.evaluate(() => window.afficherSection('evaluations'));
        await attendre(page, 500);
        await page.evaluate(() => window.executerActionEval({ value: 'annoter|FT651|p651-1' }));
        await page.waitForFunction(() => window.travauxAnnotation.estActif() && !!document.querySelector('#travaux-conteneur-document #travaux-barre2-annoter'), null, { timeout: 10000 });
        await attendre(page, 500);
        expect(await doublons(page)).toEqual([]);
        expect([await ou('travaux-barre2-annoter'), await ou('travaux-palette-erreurs-fr'), await ou('travaux-palette-tampons'), await ou('travaux-annot-btn-verrou')])
            .toEqual(['annoter', 'annoter', 'annoter', 'annoter']);
        expect(suivi.erreurs).toEqual([]);
    });

    test('fermer le fichier retire la barre et les palettes ; changer de fichier les garde', async ({ page }) => {
        await demarrerSurModelisation(page);
        await page.locator('#model-btn-toggle-codes').click();   // Codes fermée à la main
        const [choix] = await Promise.all([
            page.waitForEvent('filechooser'),
            page.locator('#model-toolbar [data-action="modelisation.ouvrirFichierLocal"]').click()
        ]);
        const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC', 'base64');
        await choix.setFiles({ name: 'second.png', mimeType: 'image/png', buffer: png });
        await page.waitForFunction(() => document.querySelectorAll('#model-carrousel-badges .annot-badge').length === 2 && window.travauxAnnotation.estActif());
        await attendre(page, 400);
        expect(await page.evaluate(() => ({
            barre: !!document.querySelector('#model-conteneur-document #travaux-barre2-annoter'),
            codes: !!document.getElementById('travaux-palette-erreurs-fr'),
            tampons: !!document.getElementById('travaux-palette-tampons')
        }))).toEqual({ barre: true, codes: false, tampons: true });

        // ↻ 28 déc. 2026 (tableau blanc, lot B) : « Fermer » ferme ce qui est ouvert, document ou tableau (`modelisation.fermer`).
        await page.locator('#model-btn-fermer').click();
        expect(await page.evaluate(() => ({
            barreCachee: document.getElementById('model-barre2').classList.contains('u-hide'),
            outils: document.getElementById('model-barre2-outils').children.length,
            palettes: ['travaux-palette-flottante', 'travaux-palette-erreurs-fr', 'travaux-palette-tampons'].filter((id) => document.getElementById(id)).length
        }))).toEqual({ barreCachee: true, outils: 0, palettes: 0 });
    });

    test('le Pointeur sur un document : une luciole, à la souris et au doigt, rien d\'écrit ; de retour sur une copie, le Stylo', async ({ page }) => {
        const suivi = await ouvrirCopie(page);
        await ouvrirModelisation(page);
        await page.evaluate(() => window.travauxOutils.setOutilActif('pointeur'));
        const lucioles = () => page.evaluate(() => [...document.querySelectorAll('.luciole-pointeur')].filter((l) => Number(l.style.opacity) > 0)
            .map((l) => { const r = l.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; }));
        const doc = await page.locator('#model-canvas-annotation').boundingBox();
        const zone = await page.locator('#model-zone-canvas').boundingBox();
        const x = Math.round(doc.x + 80), y = Math.round(Math.max(doc.y, zone.y) + 120);
        const pres = (l, a, b) => l.length === 1 && Math.hypot(l[0][0] - a, l[0][1] - b) < 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        expect(pres(await lucioles(), x, y)).toBe(true);
        await page.mouse.move(x + 60, y + 20, { steps: 4 });
        expect(pres(await lucioles(), x + 60, y + 20)).toBe(true);
        await page.mouse.up();
        expect(await lucioles()).toEqual([]);
        // Au doigt ; un second doigt (déplacer, agrandir la page) l'éteint.
        const doigt = (type, id, a, b) => page.evaluate(([type, id, a, b]) => document.getElementById('model-canvas-annotation').dispatchEvent(
            new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 11, clientX: a, clientY: b, bubbles: true, cancelable: true })), [type, id, a, b]);
        await doigt('pointerdown', 11, x, y);
        expect(pres(await lucioles(), x, y)).toBe(true);
        await doigt('pointerdown', 12, x + 90, y);
        expect(await lucioles()).toEqual([]);
        await doigt('pointermove', 11, x + 30, y);
        expect(await lucioles()).toEqual([]);
        const ecrit = await page.evaluate(() => { const p = ((window.travauxAnnotation.getAnnotationCourante() || {}).pages || {})[0] || {}; return [(p.strokes || []).length, (p.shapes || []).length]; });
        expect(ecrit).toEqual([0, 0]);

        await page.evaluate(() => window.afficherSection('evaluations'));
        await attendre(page, 500);
        await page.evaluate(() => window.executerActionEval({ value: 'annoter|FT651|p651-1' }));
        await page.waitForFunction(() => window.travauxAnnotation.estActif() && !!document.querySelector('#travaux-conteneur-document #travaux-barre2-annoter'), null, { timeout: 10000 });
        expect(await page.evaluate(() => window.travauxOutils.getOutilActif().id)).toBe('stylo');
        await expect(page.locator('#travaux-barre2-annoter [data-outil="pointeur"]')).toHaveCount(0);
        expect(suivi.erreurs).toEqual([]);
    });
});
