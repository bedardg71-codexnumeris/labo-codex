import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

// #629, dernier point (31 déc. 2026) — DUPLIQUER UNE GRILLE EMPORTE SES CARTOUCHES.
//
// Décision de Grégoire, mot pour mot : « Les cartouches devraient suivre une grille ».
//
// LE DÉFAUT : une cartouche vit hors de la grille, dans `cartouches_<grilleId>`. Les trois gestes « Dupliquer »
// d'une grille (la fiche, le menu de la bibliothèque, « Dupliquer pour créer ma grille ») copiaient la grille seule :
// la copie arrivait sans aucune cartouche. Prendre une grille dans le partage ou d'un autre trimestre les emportait.
//
// ▣ CE QUE CHAQUE ESSAI JUGE, par le geste réel puis par `db.get` (IndexedDB) :
//   - les cartouches de la source sont sous la copie, à elle (id neuf, `grilleId` de la copie, ni `idOriginal` ni
//     `metadata_cc`, ni démo ni verrou), avec leur nom, leurs commentaires, leur échelle et leur place en
//     bibliothèque (une cartouche retirée de la bibliothèque n'y revient pas) ;
//   - la liste de la source, relue, est octet pour octet celle d'avant le geste ;
//   - aucun objet n'est partagé entre source et copie (#1298) ;
//   - réécrire un commentaire dans la copie, par sa case, ne change pas la source, encore après rechargement ;
//   - une grille sans cartouche n'écrit aucune clé ; un trimestre clos n'écrit rien ; deux copies de suite ont
//     chacune les leurs.
//
// ▣ BREAK-TEST (fait au lot) : sans l'appel à `emporterCartouchesDeGrille`, les trois essais de geste et celui des
//   deux copies rougissent (« 0 cartouche sous la copie ») ; ils ont été vus rouges AVANT la correction.
//
// Données FICTIVES. ⚠ Chromium (`playwright.chromium.config.js`) n'est pas Safari : un vert ici est un indice.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.resolve(__dirname, '..', '..', 'index.html');

const ID_DEPART = 'ECHELLE_IDME_DEPART';
const TEXTE_COPIE = 'Commentaire réécrit dans la copie seulement.';

const GRILLE = {
    id: 'GRILLE_SRC_629', nom: 'Grille fictive aux deux cartouches', type: 'holistique', isDemo: false,
    criteres: [
        { id: 'CR_A_629', nom: 'Pertinence fictive', type: 'holistique', ponderation: 50 },
        { id: 'CR_B_629', nom: 'Cohérence fictive', type: 'holistique', ponderation: 50 }
    ]
};
const GRILLE_NUE = {
    id: 'GRILLE_NUE_629', nom: 'Grille fictive sans cartouche', type: 'holistique', isDemo: false,
    criteres: [{ id: 'CR_N_629', nom: 'Critère fictif', type: 'holistique', ponderation: 100 }]
};
const base = {
    grilleId: GRILLE.id, echelleId: ID_DEPART,
    criteres: [{ id: 'CR_A_629', nom: 'Pertinence fictive' }, { id: 'CR_B_629', nom: 'Cohérence fictive' }],
    niveaux: [{ code: 'D', nom: 'Développement' }, { code: 'M', nom: 'Maîtrisé' }]
};
const CARTOUCHES = [
    Object.assign({}, base, {
        id: 'CART_UN_629', nom: 'Cartouche fictive visible', dansBibliotheque: true, isDemo: false,
        commentaires: { CR_A_629_D: 'Commentaire fictif de la source.', CR_B_629_M: 'Autre commentaire fictif.' }
    }),
    Object.assign({}, base, {
        id: 'CART_DEUX_629', nom: 'Cartouche fictive retirée de la bibliothèque', dansBibliotheque: false,
        verrouille: true, idOriginal: 'CART_BIBLIO_629', auteurOriginal: 'Autrice fictive',
        metadata_cc: { auteur_original: 'Autrice fictive', licence: 'CC BY-NC-SA 4.0' },
        commentaires: { CR_A_629_M: 'Commentaire fictif de la seconde.' }
    })
];

async function ouvrir(page, { clos = false } = {}) {
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.evaluate(() => {
        db.setSync('trimestres', [{ id: 'a2032', nom: 'Automne 2032', actif: true }]);
        db.setSync('trimestreActif', 'a2032');
        db.setSync('backupNePlusRappeler', 'true');
    });
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(async ({ grilles, cartouches, idGrille }) => {
        await assurerEchelleIdmeDeDepart();
        // security-ok: banc, des données fictives dans un contexte neuf
        await db.set(cle('grillesTemplates'), grilles);
        await db.set(cle('cartouches_' + idGrille), cartouches);   // security-ok: idem
        await db.flush();
    }, { grilles: [GRILLE, GRILLE_NUE], cartouches: CARTOUCHES, idGrille: GRILLE.id });
    if (clos) {
        await page.evaluate(async () => {
            // security-ok: banc, le trimestre fictif devient clos
            await db.set('trimestres', [{ id: 'a2032', nom: 'Automne 2032', actif: true, archive: true, dateFin: '2032-12-20' }]);
            await db.flush();
        });
        await page.reload();
        await attendreApplication(page);
        await page.addStyleTag({ content: '#overlay-backup-reminder { display: none !important; }' });
        await expect(page.locator('body')).toHaveClass(/mode-archive/);
    }
    await page.evaluate(() => naviguerVers('conception', 'grille-criteres'));
}

/** L'état relu en base : les copies de la grille source, leurs cartouches, la liste de la source, les clés. */
const lire = (page, idSource = GRILLE.id) => page.evaluate(async ({ idSource }) => {
    const objetsPartages = (a, b) => {
        const vus = new Set();
        (function noter(v) {
            if (!v || typeof v !== 'object' || vus.has(v)) return;
            vus.add(v);
            for (const k of Object.keys(v)) noter(v[k]);
        })(a);
        let n = 0;
        (function chercher(v, dejaVus) {
            if (!v || typeof v !== 'object' || dejaVus.has(v)) return;
            dejaVus.add(v);
            if (vus.has(v)) { n++; return; }
            for (const k of Object.keys(v)) chercher(v[k], dejaVus);
        })(b, new Set());
        return n;
    };
    const grilles = (await db.get(cle('grillesTemplates'))) || [];
    const source = grilles.find((g) => g.id === idSource);
    const copies = grilles.filter((g) => g.id !== idSource && g.inspireDe && g.inspireDe.sourceId === idSource);
    const deSource = (await db.get(cle('cartouches_' + idSource))) || [];
    const parCopie = [];
    for (const g of copies) {
        const liste = await db.get(cle('cartouches_' + g.id));
        parCopie.push({ idGrille: g.id, nomGrille: g.nom, cartouches: liste || null, partages: objetsPartages(deSource, liste || []) });
    }
    const prefixe = cle('cartouches_');
    const toutes = new Set((await db.keys()).concat(Object.keys(localStorage)));
    return {
        source: !!source,
        copies: parCopie,
        deSource: JSON.stringify(deSource),
        clesCartouches: [...toutes].filter((k) => k.indexOf(prefixe) === 0).sort()
    };
}, { idSource });

const GESTES = {
    'la fiche (« Dupliquer »)': async (page, id) => {
        await page.evaluate(async (id) => { await chargerGrillePourModif(id); }, id);
        await page.locator('#btnDupliquerGrille').tap();
    },
    'le menu de la bibliothèque': async (page, id) => {
        await page.evaluate(async (id) => { await dupliquerGrilleBibliotheque(id); }, id);
    },
    '« Dupliquer pour créer ma grille »': async (page, id) => {
        await page.evaluate(async (id) => { await dupliquerEtEditerGrille(id); }, id);
    }
};

/** Ce qu'une liste copiée doit être, face à la liste semée. */
function jugerLesCopies(copie) {
    const liste = copie.cartouches;
    expect(liste, 'les cartouches de la source sont sous la copie').not.toBeNull();
    expect(liste.map((c) => c.nom)).toEqual(CARTOUCHES.map((c) => c.nom));
    liste.forEach((c, i) => {
        const src = CARTOUCHES[i];
        expect(c.id).toMatch(/^CART_/);
        expect(c.id).not.toBe(src.id);
        expect(c.grilleId).toBe(copie.idGrille);
        expect(c.echelleId).toBe(ID_DEPART);
        expect(c.commentaires).toEqual(src.commentaires);
        expect(c.criteres.map((k) => k.id)).toEqual(src.criteres.map((k) => k.id));
        expect(c.dansBibliotheque).toBe(src.dansBibliotheque);
        expect(c.isDemo).toBe(false);
        expect(c.verrouille).toBe(false);
        expect('idOriginal' in c).toBe(false);
        expect('auteurOriginal' in c).toBe(false);
        expect('metadata_cc' in c).toBe(false);
        expect(c.inspireDe && c.inspireDe.sourceId).toBe(src.id);
    });
    expect(copie.partages, 'aucun objet partagé avec la source (#1298)').toBe(0);
}

test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true });

for (const [nom, geste] of Object.entries(GESTES)) {
    test(`#629 · ${nom} : la copie de la grille reçoit les cartouches, la source ne bouge pas`, async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await ouvrir(page);
        const avant = await lire(page);

        await geste(page, GRILLE.id);
        await expect.poll(async () => (await lire(page)).copies.length).toBe(1);
        await expect.poll(async () => ((await lire(page)).copies[0].cartouches || []).length, { message: 'cartouches sous la copie' }).toBe(2);
        const apres = await lire(page);
        jugerLesCopies(apres.copies[0]);
        expect(apres.deSource).toBe(avant.deSource);
        expect(apres.clesCartouches.length).toBe(avant.clesCartouches.length + 1);

        // Rechargée : tout y est encore.
        await page.evaluate(() => db.flush());
        await page.reload();
        await attendreApplication(page);
        const recharge = await lire(page);
        jugerLesCopies(recharge.copies[0]);
        expect(recharge.deSource).toBe(avant.deSource);
        expect(erreurs).toEqual([]);
    });
}

test('#629 · depuis la fiche : Rétroactions montre les cartouches sous la copie ; réécrire la copie laisse la source, et l’inverse', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrir(page);
    const avant = await lire(page);
    await GESTES['la fiche (« Dupliquer »)'](page, GRILLE.id);
    await expect.poll(async () => { const l = await lire(page); return l.copies.length && (l.copies[0].cartouches || []).length; }).toBe(2);
    const copie = (await lire(page)).copies[0];

    // Rétroactions : le nom de la cartouche paraît deux fois dans le menu, pour la source et pour la copie.
    await page.evaluate(() => naviguerVers('conception', 'retroactions'));
    // (Le menu « Cartouche ouverte » ne montre que le nom : la cartouche retirée de la bibliothèque n'y est pas.)
    await expect(page.locator('#selectionCartouches option').filter({ hasText: CARTOUCHES[0].nom })).toHaveCount(2);
    await expect(page.locator('#selectionCartouches option').filter({ hasText: CARTOUCHES[1].nom })).toHaveCount(0);

    // Réécrire un commentaire de la copie, par sa case.
    const idCartCopie = copie.cartouches[0].id;
    await page.evaluate(async ({ idCart, idGrille }) => { await chargerCartouchePourModif(idCart, idGrille); }, { idCart: idCartCopie, idGrille: copie.idGrille });
    const caseCopie = page.locator('#comm_CR_A_629_D');
    await expect(caseCopie).toHaveValue('Commentaire fictif de la source.');
    await caseCopie.fill(TEXTE_COPIE);
    await caseCopie.press('Tab');
    await expect.poll(async () => (await lire(page)).copies[0].cartouches[0].commentaires.CR_A_629_D).toBe(TEXTE_COPIE);
    expect((await lire(page)).deSource).toBe(avant.deSource);

    // L'inverse : réécrire la source ne change pas la copie.
    await page.evaluate(async ({ idCart, idGrille }) => { await chargerCartouchePourModif(idCart, idGrille); }, { idCart: CARTOUCHES[0].id, idGrille: GRILLE.id });
    const caseSource = page.locator('#comm_CR_B_629_M');
    await expect(caseSource).toHaveValue('Autre commentaire fictif.');
    await caseSource.fill('Commentaire réécrit dans la source seulement.');
    await caseSource.press('Tab');
    await expect.poll(async () => JSON.parse((await lire(page)).deSource)[0].commentaires.CR_B_629_M).toBe('Commentaire réécrit dans la source seulement.');
    expect((await lire(page)).copies[0].cartouches[0].commentaires.CR_B_629_M).toBe('Autre commentaire fictif.');

    // Rechargée : chacune garde son texte, et la liste les montre encore.
    await page.evaluate(() => db.flush());
    await page.reload();
    await attendreApplication(page);
    const recharge = await lire(page);
    expect(recharge.copies[0].cartouches[0].commentaires).toEqual({ CR_A_629_D: TEXTE_COPIE, CR_B_629_M: 'Autre commentaire fictif.' });
    expect(JSON.parse(recharge.deSource)[0].commentaires).toEqual({ CR_A_629_D: 'Commentaire fictif de la source.', CR_B_629_M: 'Commentaire réécrit dans la source seulement.' });
    await page.evaluate(() => naviguerVers('conception', 'retroactions'));
    await expect(page.locator('#selectionCartouches option').filter({ hasText: CARTOUCHES[0].nom })).toHaveCount(2);
    expect(erreurs).toEqual([]);
});

test('#629 · une grille sans cartouche : la copie n’écrit aucune clé de cartouches', async ({ page }) => {
    await ouvrir(page);
    const avant = await lire(page, GRILLE_NUE.id);
    for (const geste of Object.values(GESTES)) await geste(page, GRILLE_NUE.id);
    await expect.poll(async () => (await lire(page, GRILLE_NUE.id)).copies.length).toBe(3);
    await page.evaluate(() => db.flush());
    const apres = await lire(page, GRILLE_NUE.id);
    expect(apres.copies.map((c) => c.cartouches)).toEqual([null, null, null]);
    expect(apres.clesCartouches).toEqual(avant.clesCartouches);
});

test('#629 · deux copies de suite : chacune a ses cartouches, toutes d’identifiants distincts', async ({ page }) => {
    await ouvrir(page);
    const avant = await lire(page);
    await GESTES['le menu de la bibliothèque'](page, GRILLE.id);
    await GESTES['le menu de la bibliothèque'](page, GRILLE.id);
    await expect.poll(async () => (await lire(page)).copies.length).toBe(2);
    const apres = await lire(page);
    apres.copies.forEach(jugerLesCopies);
    const ids = apres.copies.flatMap((c) => c.cartouches.map((x) => x.id)).concat(CARTOUCHES.map((c) => c.id));
    expect(new Set(ids).size).toBe(6);
    expect(apres.deSource).toBe(avant.deSource);
});

// ⚠ Constat du lot, laissé tel quel et dit au rapport : appelés à la main dans un trimestre clos, les deux gestes
// qui écrivent par `db.modifier` (menu de la bibliothèque, « Dupliquer pour créer ma grille ») écrivent encore la
// copie de la GRILLE ; seul le geste de la fiche (`modifierEtAnnoncer`) est refusé (#1075). L'essai juge donc ce que
// ce lot promet : aucune clé de cartouches ne s'écrit dans un trimestre clos, quel que soit le geste.
test('#629 · trimestre clos : aucune cartouche ne s’écrit, et la fiche n’écrit pas la grille non plus', async ({ page }) => {
    await ouvrir(page, { clos: true });
    const avant = await lire(page);
    await page.evaluate(async (id) => { await dupliquerGrilleDepuisSidebar(id); }, GRILLE.id).catch(() => {});
    await page.evaluate(() => db.flush());
    const apresFiche = await lire(page);
    expect(apresFiche.copies).toEqual([]);
    expect(apresFiche.clesCartouches).toEqual(avant.clesCartouches);

    for (const geste of [GESTES['le menu de la bibliothèque'], GESTES['« Dupliquer pour créer ma grille »']]) {
        await geste(page, GRILLE.id).catch(() => {});
    }
    await page.evaluate(() => db.flush());
    const apres = await lire(page);
    expect(apres.clesCartouches).toEqual(avant.clesCartouches);
    expect(apres.deSource).toBe(avant.deSource);
});
