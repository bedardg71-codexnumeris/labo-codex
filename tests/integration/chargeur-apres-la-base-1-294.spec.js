import { test, expect } from '@playwright/test';
import { indexHtml } from './harness/classe-de-banc.js';
import { attendreApplication } from './harness/attendre-application.js';

// =======================================================================
// LE CHARGEUR : LES MODULES APRÈS LA BASE (1.294, lot A, 24 déc. 2026)
// =======================================================================
//
// js/demarrage-apres-la-base.js exécute les balises inertes d'index.html (`type="text/luciole"`) une fois la base
// lisible, dans l'ordre, puis émet `DOMContentLoaded` aux modules. Ce banc tient ce que la consigne exige :
//   1. l'ordre d'exécution est l'ordre des balises, chaque module une seule fois, un seul DOMContentLoaded,
//      `readyState` rendu au navigateur à la fin ;
//   2. un script absent, au milieu puis en dernier : le démarrage se termine quand même ;
//   3. base muette : le message paraît après 10 s (ou tout de suite si l'ouverture rejette), aucun module n'a
//      démarré ; la base répond ensuite : le message part, les données sont intactes ;
//   4. base qui répond après `load` : les écouteurs de `load` des modules (js/reserve.js) partent, une fois ;
//   5. #1078 (1.91) : l'état du codex gardé en IndexedDB seulement est lu du premier coup, le témoin du menu
//      Codex n'est plus caché puis montré.
// Données FICTIVES. Les mesures de vitesse sont hors banc : tests/mesures/demarrage-machine-lente.mjs.

const TEXTE = 'Luciole n\'arrive pas à lire tes données pour l\'instant. Rien n\'a été effacé par Luciole. '
    + 'Ferme les autres onglets où Luciole est ouverte, puis recharge la page.';

// Témoins posés avant tout script de la page : ce que chaque module voit, dans l'ordre.
async function poserLesTemoins(page) {
    await page.addInitScript(() => {
        const T = window.__chargeur = { executes: [], echoues: [], dcl: [], load: [], ecouteursLoad: [], etats: [] };
        // `load` et `error` d'une balise ne remontent pas, mais se capturent sur le document.
        document.addEventListener('load', (e) => {
            if (e.target && e.target.tagName === 'SCRIPT') { T.executes.push(e.target.getAttribute('src')); T.etats.push(document.readyState); }
        }, true);
        document.addEventListener('error', (e) => {
            if (e.target && e.target.tagName === 'SCRIPT') T.echoues.push(e.target.getAttribute('src'));
        }, true);
        // Posé sur `document` AVANT les modules : reçoit ce qu'ils reçoivent.
        document.addEventListener('DOMContentLoaded', () => {
            T.dcl.push({ baseLisible: window.dbReady === true, etat: document.readyState, modules: T.executes.slice() });
        });
        // Les écouteurs de `load` posés sur `window` par un fichier de js/ : combien de fois chacun part.
        const ajouter = window.addEventListener;
        window.addEventListener = function (type, rappel, options) {
            const fichier = ((new Error().stack || '').match(/js\/[\w./-]+\.js/g) || []).find((f) => !f.endsWith('demarrage-apres-la-base.js'));
            if (type !== 'load' || typeof rappel !== 'function' || !fichier) return ajouter.call(this, type, rappel, options);
            const fiche = { fichier, appels: 0 };
            T.ecouteursLoad.push(fiche);
            return ajouter.call(this, type, function (...a) { fiche.appels += 1; return rappel.apply(this, a); }, options);
        };
    });
}

// La base ne s'ouvre que lorsque `quand(ouvrir)` appelle `ouvrir`. Seulement si `localStorage.__banc_base` est posé :
// le premier passage, qui sème, garde une base ordinaire.
async function retenirLaBase(page, quand) {
    await page.addInitScript((source) => {
        if (!localStorage.getItem('__banc_base')) return;
        const declencher = new Function('ouvrir', 'return (' + source + ')(ouvrir);');
        const vraiOpen = IDBFactory.prototype.open;
        IDBFactory.prototype.open = function (...a) {
            const demande = {};
            declencher(() => {
                const vraie = vraiOpen.apply(this, a);
                Object.defineProperty(demande, 'result', { get: () => vraie.result });
                Object.defineProperty(demande, 'error', { get: () => vraie.error });
                ['onsuccess', 'onerror', 'onupgradeneeded', 'onblocked'].forEach((k) => {
                    vraie[k] = (e) => { if (demande[k]) demande[k].call(vraie, e); };
                });
            });
            return demande;
        };
    }, quand.toString());
}

const balisesInertes = (page) => page.evaluate(() =>
    [...document.querySelectorAll('script[type="text/luciole"]')].map((s) => s.getAttribute('src')));
const temoins = (page) => page.evaluate(() => window.__chargeur);

test('ordre des balises, un seul DOMContentLoaded, readyState rendu ; espace vide puis page rechargée', async ({ page }) => {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await poserLesTemoins(page);

    for (const passage of ['espace vide', 'page rechargée']) {
        if (passage === 'espace vide') await page.goto(indexHtml); else await page.reload();
        await attendreApplication(page);
        const inertes = await balisesInertes(page);
        const T = await temoins(page);
        expect(inertes.length, passage).toBeGreaterThan(250);
        // Les deux balises ordinaires d'abord, puis le chargeur, puis chaque module, dans l'ordre du document.
        expect(T.executes.map((s) => s.split('?')[0]).slice(0, 3), passage).toEqual(['version.js', 'js/db.js', 'js/demarrage-apres-la-base.js']);
        // (Après DOMContentLoaded, l'application charge d'elle-même d'autres fichiers, le pack de la démo par exemple.)
        expect(T.dcl[0].modules.slice(3), passage + ' : ordre d’exécution = ordre des balises, chacune une fois').toEqual(inertes);
        expect(T.echoues, passage).toEqual([]);
        // Tant qu'un module s'exécute, la page se dit en cours de chargement.
        expect([...new Set(T.etats.slice(3, 3 + inertes.length))], passage).toEqual(['loading']);
        // Un seul DOMContentLoaded, après le dernier module, base lisible, `readyState` déjà rendu.
        expect(T.dcl, passage).toHaveLength(1);
        expect(T.dcl[0].baseLisible, passage).toBe(true);
        expect(T.dcl[0].etat, passage).not.toBe('loading');
        await expect.poll(() => page.evaluate(() => document.readyState), { message: passage }).toBe('complete');
        expect(await page.evaluate(() => Object.getOwnPropertyDescriptor(document, 'readyState')), passage + ' : la vraie propriété du navigateur').toBeUndefined();
        expect(await page.locator('#demarrageBaseMuette').isHidden(), passage).toBe(true);
    }
});

for (const [ou, apres] of [
    ['au milieu', 'js/codex.js'],
    ['en dernier', 'js/securite-apercu-sandbox.js']
]) test(`un script absent, ${ou} : le démarrage se termine, et le dit en console`, async ({ page }) => {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    const erreurs = [];
    page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
    await poserLesTemoins(page);
    // Une balise inerte de plus, dont le fichier n'existe pas, posée pendant la lecture de la page : juste après
    // `apres`, donc avant que le chargeur ne lise la liste.
    await page.addInitScript((apres) => {
        new MutationObserver((mutations, observateur) => {
            const voisine = document.querySelector('script[type="text/luciole"][src^="' + apres + '?"]');
            if (!voisine) return;
            observateur.disconnect();
            const absente = document.createElement('script');
            absente.setAttribute('src', 'js/__banc_absent.js?v=1');
            absente.setAttribute('type', 'text/luciole');
            voisine.after(absente);
            window.__absent = absente.getAttribute('src');
        }).observe(document, { childList: true, subtree: true });
    }, apres);

    await page.goto(indexHtml);
    await attendreApplication(page);
    const absent = await page.evaluate(() => window.__absent);
    const T = await temoins(page);
    expect(absent).toBe('js/__banc_absent.js?v=1');
    expect(T.echoues).toEqual([absent]);
    expect(T.dcl).toHaveLength(1);
    const inertes = await balisesInertes(page);
    const place = inertes.indexOf(absent);
    expect(place, ou).toBe(ou === 'en dernier' ? inertes.length - 1 : inertes.findIndex((s) => s.startsWith(apres + '?')) + 1);
    // Tous les autres se sont exécutés, dans l'ordre, ceux d'après l'absent compris.
    expect(T.dcl[0].modules.slice(3)).toEqual(inertes.filter((s) => s !== absent));
    expect(erreurs.filter((e) => e.includes('[Démarrage] script non chargé : ' + absent))).toHaveLength(1);
    await expect.poll(() => page.evaluate(() => document.readyState)).toBe('complete');
});

const grilles = Array.from({ length: 32 }, (_, i) => ({ id: 'FICTIF_' + i, nom: 'Grille fictive ' + i, type: 'holistique', dansBibliotheque: true,
    criteres: [{ id: 'CR_' + i, nom: 'Critère fictif', type: 'holistique', ponderation: 100 }], description: 'x'.repeat(1200) }));

async function semer(page, cle, valeur) {
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async ({ cle, valeur }) => {
        await db.set(cle, valeur);   // security-ok: banc, données fictives
        await db.flush();
        localStorage.setItem('__banc_base', '1');
    }, { cle, valeur });
    expect(await page.evaluate((k) => db.memoryCache.has(k), cle), 'la clé dépasse le seuil : IndexedDB seule').toBe(true);
}

test('base muette : le message après 10 s, aucun module ; la base répond : le message part, les 32 grilles sont là', async ({ page }) => {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.clock.install();
    await poserLesTemoins(page);
    await retenirLaBase(page, (ouvrir) => { window.__ouvrirLaBase = ouvrir; });
    await semer(page, 'bibliothequeGrilles', grilles);

    await page.reload();
    const message = page.locator('#demarrageBaseMuette');
    await page.waitForFunction(() => typeof window.__ouvrirLaBase === 'function');
    await page.clock.fastForward(9000);
    await expect(message, 'pas avant 10 s').toBeHidden();
    await page.clock.fastForward(1500);
    await expect(message).toBeVisible();
    await expect(message).toHaveAttribute('role', 'alert');
    await expect(message.locator('p')).toHaveText(TEXTE);
    await expect(message.getByRole('button')).toHaveText('Recharger la page');
    // Rien n'a démarré « pour dépanner » : aucun module exécuté, aucun DOMContentLoaded reçu.
    let T = await temoins(page);
    expect(T.executes.map((s) => s.split('?')[0])).toEqual(['version.js', 'js/db.js', 'js/demarrage-apres-la-base.js']);
    expect(T.dcl).toEqual([]);
    expect(await page.evaluate(() => document.readyState)).toBe('loading');
    // Le message tient dans l'écran, au centre, à 1180, 820 et 390 px.
    for (const [largeur, hauteur] of [[1180, 820], [820, 1180], [390, 844]]) {
        await page.setViewportSize({ width: largeur, height: hauteur });
        const b = await message.boundingBox();
        expect(b.x, `${largeur} px`).toBeGreaterThanOrEqual(8);
        expect(b.x + b.width, `${largeur} px`).toBeLessThanOrEqual(largeur - 8);
        expect(Math.abs((b.x + b.width / 2) - largeur / 2), `${largeur} px : centré`).toBeLessThan(10);
        expect(Math.abs((b.y + b.height / 2) - hauteur / 2), `${largeur} px : centré`).toBeLessThan(10);
        expect((await message.getByRole('button').boundingBox()).height, `${largeur} px : cible tactile`).toBeGreaterThanOrEqual(44);
    }

    // La base finit par répondre.
    await page.evaluate(() => window.__ouvrirLaBase());
    await attendreApplication(page);
    await expect(message).toBeHidden();
    T = await temoins(page);
    expect(T.dcl).toHaveLength(1);
    expect(T.dcl[0].baseLisible).toBe(true);
    const ids = await page.evaluate(async () => { await db.flush(); return ((await db.get('bibliothequeGrilles')) || []).map((o) => o.id); });
    expect(ids.filter((id) => id.startsWith('FICTIF_'))).toHaveLength(32);
    // Le délai, parti entre-temps, ne ramène pas le message.
    await page.clock.fastForward(15000);
    await expect(message).toBeHidden();
});

test('base muette : « Recharger la page » recharge, sans rien effacer', async ({ page }) => {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.clock.install();
    await retenirLaBase(page, (ouvrir) => { if (localStorage.getItem('__banc_base') === 'muette') window.__ouvrirLaBase = ouvrir; else ouvrir(); });
    await semer(page, 'bibliothequeGrilles', grilles);
    await page.evaluate(() => { localStorage.setItem('__banc_base', 'muette'); localStorage.setItem('__banc_temoin', 'intact'); });

    await page.reload();
    await page.waitForFunction(() => typeof window.__ouvrirLaBase === 'function');
    await page.clock.fastForward(10500);
    await expect(page.locator('#demarrageBaseMuette')).toBeVisible();
    await page.evaluate(() => { localStorage.setItem('__banc_base', '1'); window.__avantRechargement = true; });
    await page.locator('#demarrageBaseMuetteRecharger').click();
    await page.waitForFunction(() => window.__avantRechargement !== true);
    await attendreApplication(page);
    await expect(page.locator('#demarrageBaseMuette')).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('__banc_temoin'))).toBe('intact');
    const ids = await page.evaluate(async () => ((await db.get('bibliothequeGrilles')) || []).map((o) => o.id));
    expect(ids.filter((id) => id.startsWith('FICTIF_'))).toHaveLength(32);
});

test('l’ouverture de la base rejette : le message paraît sans attendre le délai', async ({ page }) => {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    // `db.init()` ne rejette que sur une erreur imprévue : le banc en provoque une dans sa dernière étape.
    await page.addInitScript(() => {
        let interne;
        Object.defineProperty(window, 'db', { configurable: true, get: () => interne, set: (v) => {
            interne = v;
            if (v) v._rejouerOperationsAvantInit = () => { throw new Error('banc : ouverture rejetée'); };
        } });
    });
    await page.goto(indexHtml);
    await expect(page.locator('#demarrageBaseMuette')).toBeVisible({ timeout: 5000 });
    expect(await page.evaluate(() => ({ echec: window.dbEchec, pret: window.dbReady === true, main: typeof window.demarrerLApplication }))).toEqual(
        { echec: true, pret: false, main: 'undefined' });
});

test('base qui répond après load : les écouteurs de load des modules partent, une seule fois', async ({ page }) => {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await poserLesTemoins(page);
    await page.addInitScript(() => { window.addEventListener('load', () => { window.__loadNatifA = performance.now(); }); });
    // 1.322 : la base n'est demandée qu'une fois le verrou « un seul onglet » obtenu, parfois APRÈS load. Guetter
    // alors un load déjà passé laissait la base retenue pour toujours (verdict du Mac, 1er janv. 2027).
    await retenirLaBase(page, (ouvrir) => {
        if (typeof window.__loadNatifA === 'number') setTimeout(ouvrir, 300);
        else window.addEventListener('load', () => setTimeout(ouvrir, 300), { once: true });
    });
    await semer(page, 'bibliothequeGrilles', grilles);

    for (const passage of ['base avant load', 'base après load']) {
        if (passage === 'base avant load') {
            await page.evaluate(() => localStorage.removeItem('__banc_base'));
        } else {
            await page.evaluate(() => localStorage.setItem('__banc_base', '1'));
        }
        await page.reload();
        await attendreApplication(page);
        const T = await temoins(page);
        expect(T.dcl, passage).toHaveLength(1);
        if (passage === 'base après load') expect(T.dcl[0].etat, 'le load du navigateur est bien passé avant les modules').toBe('complete');
        await expect.poll(async () => (await temoins(page)).ecouteursLoad.filter((e) => e.appels !== 1), { message: passage }).toEqual([]);
        const fichiers = (await temoins(page)).ecouteursLoad.map((e) => e.fichier);
        expect(fichiers, passage + ' : js/reserve.js attend load').toContain('js/reserve.js');
        // Un écouteur de `load` posé avant les modules ne part qu'une fois quand la base est rapide.
        if (passage === 'base avant load') expect(await page.evaluate(() => typeof window.__loadNatifA)).toBe('number');
    }
});

test('#1078 (1.91) : l’état du codex gardé en IndexedDB seulement est lu du premier coup', async ({ page }) => {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    // Le témoin du menu Codex : chaque fois qu'il est caché ou montré APRÈS le démarrage des modules.
    await page.addInitScript(() => {
        window.__temoinCodex = [];
        document.addEventListener('DOMContentLoaded', () => {
            const temoin = document.getElementById('codex-indicateur');
            const noter = () => window.__temoinCodex.push(temoin.classList.contains('u-hide') ? 'caché' : 'montré');
            new MutationObserver(noter).observe(temoin, { attributes: true, attributeFilter: ['class'] });
            // Après tous les écouteurs de DOMContentLoaded (js/codex.js en est un) : l'état du premier dessin.
            setTimeout(() => { window.__temoinCodexAuDepart = temoin.classList.contains('u-hide') ? 'caché' : 'montré'; }, 0);
        });
    });
    await retenirLaBase(page, (ouvrir) => setTimeout(ouvrir, 500));
    // Au-delà de 25 Ki caractères, l'état ne vit qu'en IndexedDB (le cas de #142 : localStorage saturé).
    await semer(page, '_codex_etat', { actif: true, nom: 'Codex fictif', modificationsDepuis: false, remplissage: 'x'.repeat(30000) });

    await page.reload();
    await attendreApplication(page);
    expect(await page.evaluate(() => window.__temoinCodexAuDepart)).toBe('montré');
    // Jamais « caché » une fois les modules partis : plus de faux « Aucun codex actif » d'un instant.
    expect(await page.evaluate(() => window.__temoinCodex)).not.toContain('caché');
    await page.locator('#btn-codex').click();
    await expect(page.locator('#codex-menu')).not.toContainText('Aucun codex actif');
});
