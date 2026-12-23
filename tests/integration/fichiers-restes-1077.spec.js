import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Des scénarios longs (deux rechargements, plusieurs fenêtres) : 30 s ne suffisent pas sur une machine chargée.
test.describe.configure({ timeout: 120000 });

const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// =======================================================================
// #1077 et #1019 (22 déc. 2026, 1.286) — LES FICHIERS D'UN TRIMESTRE SUPPRIMÉ
// =======================================================================
//
// Le défaut : `supprimerTrimestre` retirait les clés et laissait, dans le magasin `fichiers`
// d'IndexedDB, les fichiers des productions (et leurs vignettes `thumbnail_<id>`).
//
// Le banc fait le geste sur la vraie page et la vraie base, et lit CE QUE LA BASE CONTIENT APRÈS.
//   A1 — la source : deux trimestres, un fichier dans chaque liste, un id partagé entre les deux,
//        une démo installée ; après la suppression, seuls les fichiers propres au trimestre
//        supprimé sont partis.
//   A2 — le stock : Réglages › Données › Maintenance › « Fichiers restés d'un trimestre supprimé ».
//        La recherche ne modifie rien ; le retrait est un second geste, confirmé ; chaque garde.
// Les fichiers sont fictifs (quelques octets), les trimestres aussi.

const patternsAttendus = [
    /version\.json.*access control/i,
    /Cross origin requests are only supported/i,
    /Not allowed to load local resource.*\.(svg|png)/i,
    /Failed to load resource/i,
    /storeBlob.*"__sonde"/   // la sonde de `ranger` : WebKit éphémère refuse un Blob dans IndexedDB, le banc passe alors en mémoire
];

const SUPPRIME = 'a2030';
const GARDE = 'a2031';

function brancher(page) {
    const erreurs = [];
    const estAttendue = (m) => patternsAttendus.some((re) => re.test(m));
    page.on('pageerror', (e) => { const m = `pageerror: ${e.message}`; if (!estAttendue(m)) erreurs.push(m); });
    page.on('console', (msg) => { if (msg.type() === 'error') { const m = `console.error: ${msg.text()}`; if (!estAttendue(m)) erreurs.push(m); } });
    return erreurs;
}

async function repartirDeZero(page) {
    await suivreLesReactions(page);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        sessionStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
}

/** Range un fichier fictif dans le magasin `fichiers`, avec sa vignette ; `age` en heures. */
async function ranger(page, fichiers) {
    await page.evaluate(async (fichiers) => {
        // Le contexte éphémère de WebKit refuse un Blob dans IndexedDB (« IndexedDB transaction error », lu le
        // 23 déc. 2026 sous WebKit Linux ; même parade que codex-1012-fichier-d-origine). Sous Chromium, le vrai
        // magasin `fichiers` sert. Sous WebKit, un magasin en mémoire tient sa place : les quatre portes du magasin
        // seulement, tout le reste (clés, vignettes, règle, fenêtres) est le vrai.
        if (!window.__magasinDuBanc) {
            try {
                await db.storeBlob({ id: '__sonde', blob: new Blob([new Uint8Array(8)]), dateStored: new Date().toISOString() });
                await db.deleteBlob('__sonde');
                window.__magasinDuBanc = 'indexeddb';
            } catch (e) {
                const magasin = new Map();
                db.storeBlob = async (enr) => { magasin.set(enr.id, enr); };
                db.getBlob = async (id) => magasin.get(id) || null;
                db.deleteBlob = async (id) => { magasin.delete(id); };
                db.listBlobIds = async () => Array.from(magasin.keys());
                window.__magasinDuBanc = 'memoire';
            }
        }
        for (const f of fichiers) {
            await db.storeBlob({
                id: f.id, etudiantDA: '', productionId: '',
                blob: new Blob([new Uint8Array(f.octets || 2048)], { type: 'application/pdf' }),
                dateStored: new Date(Date.now() - (f.age === undefined ? 48 : f.age) * 3600 * 1000).toISOString()
            });
            if (f.vignette !== false) await db.set('thumbnail_' + f.id, 'data:image/png;base64,AAAA');   // security-ok: banc, donnée fictive
        }
        await db.flush();
    }, fichiers);
}

/** Ce que la base contient : les ids du magasin `fichiers`, et les vignettes. */
const contenu = (page) => page.evaluate(async () => {
    await db.flush();
    const cles = await db.keys();
    return {
        fichiers: (await db.listBlobIds()).slice().sort(),
        vignettes: cles.filter((k) => k.indexOf('thumbnail_') === 0).map((k) => k.slice('thumbnail_'.length)).sort()
    };
});

/** Toute la base clé-valeur et la liste des fichiers, en texte : pour prouver qu'un geste ne modifie rien. */
const photo = (page) => page.evaluate(async () => {
    await db.flush();
    const kv = (await db._getAllIndexedDB()).map((r) => [r.key, JSON.stringify(r.value)]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    return JSON.stringify({ kv, fichiers: (await db.listBlobIds()).slice().sort() });
});

const fenetre = (page) => page.evaluate(() => {
    const o = document.getElementById('overlay-ui-dialogue');
    if (!o || o.getClientRects().length === 0) return null;
    return {
        titre: o.querySelector('.modal-titre').textContent,
        texte: o.querySelector('.modal-section').textContent.replace(/\s+/g, ' ').trim(),
        boutons: Array.from(o.querySelectorAll('.modal-actions button')).map((b) => b.textContent.trim())
    };
});
const attendreFenetre = async (page, titre) => {
    await expect.poll(async () => (await fenetre(page))?.titre ?? null, { timeout: 30000 }).toBe(titre);
    return fenetre(page);
};
const cliquerDansFenetre = (page, texte) => page.locator('#overlay-ui-dialogue .modal-actions button', { hasText: texte }).click();
const aucuneFenetre = async (page) => expect.poll(() => fenetre(page), { timeout: 15000 }).toBeNull();

/** Ouvre Réglages › Données › Maintenance et rend les éléments du bloc. */
async function ouvrirLeBloc(page) {
    await page.evaluate(() => naviguerVers('reglages', 'donnees'));
    const accordeon = page.locator('#accordeon-maintenance');
    if (await accordeon.evaluate((el) => el.classList.contains('ferme'))) await accordeon.locator('.accordeon-header').click();
    await expect(accordeon).not.toHaveClass(/\bferme\b/);
    const bloc = page.locator('#section-fichiers-restes');
    await bloc.scrollIntoViewIfNeeded();
    return {
        bloc,
        chercher: bloc.locator('[data-action="chercherFichiersRestes"]'),
        retirer: page.locator('#btnRetirerFichiersRestes'),
        resultat: page.locator('#resultatFichiersRestes')
    };
}

/** Deux trimestres fictifs (aucun actif ne change), et les listes qu'on leur donne. */
async function semerTrimestres(page, listes) {
    await page.evaluate(async ({ listes, SUPPRIME, GARDE }) => {
        const registre = db.getSync('trimestres', []) || [];
        registre.push({ id: SUPPRIME, nom: 'Automne 2030 (banc)', session: 'A', annee: 2030, actif: false, archive: false });
        registre.push({ id: GARDE, nom: 'Automne 2031 (banc)', session: 'A', annee: 2031, actif: false, archive: false });
        db.setSync('trimestres', registre);
        for (const [nom, ids] of Object.entries(listes)) db.setSync(nom, ids.map((id) => ({ id, nomFichier: id + '.pdf' })));
        await db.flush();
    }, { listes, SUPPRIME, GARDE });
}

test.describe('#1077 · A1 — supprimer un trimestre emporte ses fichiers, et seulement les siens', () => {
    test('deux trimestres, un fichier dans chaque liste, un id partagé, une démo installée', async ({ page }) => {
        test.setTimeout(120000);
        const erreurs = brancher(page);
        await repartirDeZero(page);
        await page.evaluate(() => activerModeDemo());
        await attendreRepos(page, { horizon: 3000 });

        // La démo installée : ses fichiers à elle, et un fichier que le trimestre supprimé désigne AUSSI.
        const demo = await page.evaluate(async () => {
            const liste = db.getSync('demo_fichiersTravaux', []) || [];
            liste.push({ id: 'FT_AUSSI_A_LA_DEMO', nomFichier: 'partage-avec-la-demo.pdf' });
            db.setSync('demo_fichiersTravaux', liste);
            await db.flush();
            return { ids: liste.map((f) => f.id), dansLeMagasin: await db.listBlobIds() };
        });
        expect(demo.ids).toContain('FT_AUSSI_A_LA_DEMO');

        await ranger(page, ['FT_SUPPR', 'FT_SUPPR_CORB', 'MOD_SUPPR', 'FT_PARTAGE', 'FT_AUSSI_A_LA_DEMO', 'FT_GARDE', 'FT_GARDE_CORB', 'MOD_GARDE'].map((id) => ({ id })));
        await semerTrimestres(page, {
            [SUPPRIME + '_fichiersTravaux']: ['FT_SUPPR', 'FT_PARTAGE', 'FT_AUSSI_A_LA_DEMO'],
            [SUPPRIME + '_corbeilleFichiers']: ['FT_SUPPR_CORB'],
            [SUPPRIME + '_fichiersModelisation']: ['MOD_SUPPR'],
            [GARDE + '_fichiersTravaux']: ['FT_GARDE', 'FT_PARTAGE'],
            [GARDE + '_corbeilleFichiers']: ['FT_GARDE_CORB'],
            [GARDE + '_fichiersModelisation']: ['MOD_GARDE']
        });
        const avant = await contenu(page);
        for (const id of ['FT_SUPPR', 'FT_SUPPR_CORB', 'MOD_SUPPR']) expect(avant.fichiers).toContain(id);

        const resultat = await page.evaluate((id) => supprimerTrimestre(id), SUPPRIME);
        expect(resultat).toMatchObject({ success: true, fichiers: { retires: 3, echecs: 0, nonVerifie: false } });

        const apres = await contenu(page);
        const partis = ['FT_SUPPR', 'FT_SUPPR_CORB', 'MOD_SUPPR'];
        // Seuls les fichiers propres au trimestre supprimé sont partis ; tout le reste est là, démo comprise.
        expect(apres.fichiers).toEqual(avant.fichiers.filter((id) => !partis.includes(id)));
        expect(apres.vignettes).toEqual(avant.vignettes.filter((id) => !partis.includes(id)));
        for (const id of ['FT_PARTAGE', 'FT_AUSSI_A_LA_DEMO', 'FT_GARDE', 'FT_GARDE_CORB', 'MOD_GARDE', ...demo.dansLeMagasin]) expect(apres.fichiers).toContain(id);
        // Les clés du trimestre sont parties, celles de l'autre restent.
        const cles = await page.evaluate(() => db.keys());
        expect(cles.filter((k) => k.indexOf(SUPPRIME) !== -1)).toEqual([]);
        expect(cles).toContain(GARDE + '_fichiersTravaux');

        // Rien de resté : la recherche, hors de la démo, ne trouve aucun fichier.
        await page.evaluate(() => desactiverModeDemo());
        await attendreRepos(page, { horizon: 3000 });
        const recherche = await page.evaluate(() => FichiersRestes.chercher());
        expect(recherche.erreur).toBeUndefined();
        expect(recherche.restes).toEqual([]);
        expect(erreurs).toEqual([]);
    });
});

test.describe('#1077 · A2 — Réglages › Données › Maintenance : retirer les fichiers déjà restés', () => {
    /** Le stock d'avant la 1.286 : deux fichiers restés, un fichier vivant, un fichier tout juste importé. */
    async function semerLeStock(page) {
        await repartirDeZero(page);
        await semerTrimestres(page, { [GARDE + '_fichiersTravaux']: ['FT_VIVANT'] });
        await ranger(page, [
            { id: 'FT_VIVANT', octets: 4096 },
            { id: 'FT_RESTE_1', octets: 600000 },
            { id: 'FT_RESTE_2', octets: 400000 },
            { id: 'FT_IMPORT_EN_COURS', age: 0.2, vignette: false }
        ]);
    }

    test('la recherche trouve les fichiers restés, dit leur nombre et leur taille, et ne modifie rien', async ({ page }) => {
        const erreurs = brancher(page);
        await semerLeStock(page);
        const e = await ouvrirLeBloc(page);
        await expect(e.bloc.locator('h4')).toHaveText('Fichiers restés d\'un trimestre supprimé');
        await expect(e.bloc.locator('p').first()).toHaveText(/Avant la version 1\.286, supprimer un trimestre laissait les fichiers de ses productions dans ce navigateur\.\s+Cette vérification les cherche\. Elle ne retire rien\./);
        await expect(e.retirer).toBeHidden();

        const avant = await photo(page);
        await e.chercher.click();
        await expect(e.resultat).toHaveText(/^2 fichiers, environ .+, ne sont plus rattachés à aucun trimestre\.$/);
        // 1 000 000 octets : « 1,0 Mo » sur Mac et iPad (base 1000), « 976,6 Ko » sous Windows et Linux (#993).
        await expect(e.resultat).toContainText(/environ (1,0 Mo|976,6 Ko),/);
        await expect(e.retirer).toBeVisible();
        expect(await photo(page), 'la recherche n\'a rien écrit ni retiré').toBe(avant);
        expect(erreurs).toEqual([]);
    });

    test('le retrait est un second geste, confirmé : « Annuler » ne retire rien ; « Retirer » emporte les seuls fichiers restés', async ({ page }) => {
        const erreurs = brancher(page);
        await semerLeStock(page);
        const e = await ouvrirLeBloc(page);
        await e.chercher.click();
        await expect(e.retirer).toBeVisible();
        const avant = await photo(page);

        // Sans codex à jour, le codex est proposé, et sa fenêtre dit qu'il ne contient pas ces fichiers.
        await e.retirer.click();
        const proposition = await attendreFenetre(page, 'Écrire un codex avant de retirer ?');
        expect(proposition.texte).toBe('Retirer ces fichiers les efface pour de bon. Ton codex ne les contient pas, même à jour : le mettre à jour protège le reste de tes données, pas ces fichiers.');
        await cliquerDansFenetre(page, 'Annuler');
        await aucuneFenetre(page);
        expect(await photo(page)).toBe(avant);

        // La confirmation, puis « Annuler » : rien ne part.
        await e.retirer.click();
        await attendreFenetre(page, 'Écrire un codex avant de retirer ?');
        await cliquerDansFenetre(page, 'Retirer sans codex');
        const question = await attendreFenetre(page, 'Retirer ces 2 fichiers ?');
        expect(question.texte).toBe('Ils ne sont dans aucun trimestre, et ton codex ne les contient pas : les retirer est définitif.');
        await cliquerDansFenetre(page, 'Annuler');
        await aucuneFenetre(page);
        expect(await photo(page)).toBe(avant);

        // « Retirer » : les deux fichiers restés et leurs vignettes, rien d'autre.
        await e.retirer.click();
        await attendreFenetre(page, 'Écrire un codex avant de retirer ?');
        await cliquerDansFenetre(page, 'Retirer sans codex');
        await attendreFenetre(page, 'Retirer ces 2 fichiers ?');
        await cliquerDansFenetre(page, 'Retirer');
        await expect(e.resultat).toHaveText('2 fichiers retirés.');
        await expect(e.retirer).toBeHidden();
        expect(await contenu(page)).toEqual({ fichiers: ['FT_IMPORT_EN_COURS', 'FT_VIVANT'], vignettes: ['FT_VIVANT'] });

        // Une nouvelle recherche ne trouve plus rien.
        await e.chercher.click();
        await expect(e.resultat).toHaveText('Aucun fichier resté.');
        await expect(e.retirer).toBeHidden();
        expect(erreurs).toEqual([]);
    });

    test('GARDE · un fichier rangé depuis moins d\'une heure n\'est ni compté ni retiré', async ({ page }) => {
        await semerLeStock(page);
        const recherche = await page.evaluate(() => FichiersRestes.chercher());
        expect(recherche.restes.map((f) => f.id).sort()).toEqual(['FT_RESTE_1', 'FT_RESTE_2']);
        expect(recherche.recents).toBe(1);
        const bilan = await page.evaluate(() => FichiersRestes.retirer(['FT_RESTE_1', 'FT_RESTE_2', 'FT_IMPORT_EN_COURS']));
        expect(bilan).toMatchObject({ retires: 2, echecs: [], epargnes: 1 });
        expect((await contenu(page)).fichiers).toEqual(['FT_IMPORT_EN_COURS', 'FT_VIVANT']);
    });

    test('GARDE · la liste est recalculée au retrait : un fichier redevenu rattaché entre les deux gestes n\'est pas touché', async ({ page }) => {
        const erreurs = brancher(page);
        await semerLeStock(page);
        const e = await ouvrirLeBloc(page);
        await e.chercher.click();
        await expect(e.resultat).toHaveText(/^2 fichiers/);
        // Entre la recherche et le retrait, une fiche revient désigner FT_RESTE_1 (un codex ouvert, une archive reprise).
        await page.evaluate(async (cleListe) => {
            db.setSync(cleListe, (db.getSync(cleListe, []) || []).concat([{ id: 'FT_RESTE_1', nomFichier: 'revenu.pdf' }]));
            await db.flush();
        }, GARDE + '_fichiersTravaux');
        await e.retirer.click();
        await attendreFenetre(page, 'Écrire un codex avant de retirer ?');
        await cliquerDansFenetre(page, 'Retirer sans codex');
        await attendreFenetre(page, 'Retirer ces 2 fichiers ?');
        await cliquerDansFenetre(page, 'Retirer');
        await expect(e.resultat).toHaveText('1 fichier retiré. 1 fichier a été gardé : il est de nouveau rattaché à un trimestre.');
        expect((await contenu(page)).fichiers).toEqual(['FT_IMPORT_EN_COURS', 'FT_RESTE_1', 'FT_VIVANT']);
        expect(erreurs).toEqual([]);
    });

    test('GARDE · démo ouverte : aucune recherche, l\'écran le dit, rien n\'est modifié', async ({ page }) => {
        await semerLeStock(page);
        await page.evaluate(() => activerModeDemo());
        await attendreRepos(page, { horizon: 3000 });
        const e = await ouvrirLeBloc(page);
        const avant = await photo(page);
        await e.chercher.click();
        await expect(e.resultat).toHaveText('La démonstration est ouverte : la recherche ne se fait pas ici. Quitte la démonstration, puis reviens.');
        await expect(e.retirer).toBeHidden();
        expect(await page.evaluate(() => FichiersRestes.retirer(['FT_RESTE_1']))).toEqual({ erreur: 'La démonstration est ouverte : la recherche ne se fait pas ici. Quitte la démonstration, puis reviens.' });
        expect(await photo(page)).toBe(avant);
    });

    test('GARDE · une lecture qui échoue : aucune recherche, l\'écran le dit, rien n\'est retiré', async ({ page }) => {
        await semerLeStock(page);
        const e = await ouvrirLeBloc(page);
        // La liste qui désigne FT_VIVANT ne se lit plus : sans elle, FT_VIVANT passerait pour resté.
        await page.evaluate((cleListe) => {
            const lire = db.get.bind(db);
            db.get = async (k, d) => (k === cleListe ? d : lire(k, d));
        }, GARDE + '_fichiersTravaux');
        await e.chercher.click();
        await expect(e.resultat).toHaveText('Une partie des données n’a pas pu être lue : aucune recherche n’a été faite et rien n’a été retiré.');
        await expect(e.retirer).toBeHidden();
        expect((await contenu(page)).fichiers).toEqual(['FT_IMPORT_EN_COURS', 'FT_RESTE_1', 'FT_RESTE_2', 'FT_VIVANT']);
    });

    test('GARDE · base pas prête : aucune recherche, et l\'écran le dit', async ({ page }) => {
        await semerLeStock(page);
        const e = await ouvrirLeBloc(page);
        await page.evaluate(() => { db.ready = false; });
        await e.chercher.click();
        await expect(e.resultat).toHaveText('Le stockage de ce navigateur n’est pas prêt : aucune recherche n’a été faite. Recharge la page, puis réessaie.');
        await page.evaluate(() => { db.ready = true; });
        expect((await contenu(page)).fichiers).toEqual(['FT_IMPORT_EN_COURS', 'FT_RESTE_1', 'FT_RESTE_2', 'FT_VIVANT']);
    });

    test('le codex ne contient pas un fichier resté : c\'est pourquoi la fenêtre le dit', async ({ page }) => {
        // Constat de la consigne, éprouvé : `genererCodex` n'emporte que les fichiers qu'une liste désigne.
        await semerLeStock(page);
        const noms = await page.evaluate(async () => {
            window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
            const r = await Codex.generer({});
            const zip = await JSZip.loadAsync(r.blob);
            return Object.keys(zip.files);
        });
        expect(noms.some((n) => n.indexOf('FT_VIVANT') !== -1)).toBe(true);
        expect(noms.some((n) => n.indexOf('FT_RESTE_1') !== -1 || n.indexOf('FT_RESTE_2') !== -1)).toBe(false);
    });
});
