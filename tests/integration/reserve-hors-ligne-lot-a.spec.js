import { test, expect } from '@playwright/test';
import { attendreApplication } from './harness/attendre-application.js';
import { publier, reserveDe, ouvrirServeur, jeterLesPublications } from './harness/serveur-de-publication.js';

// =======================================================================
// ROUVRIR LUCIOLE SANS RÉSEAU, LOT A — LE SERVICE WORKER (1.292, 23 DÉCEMBRE 2026)
// =======================================================================
// Consigne : `plans de travail/CONSIGNE-2026-12-23-rouvrir-sans-reseau.md`.
//
// LE MATÉRIEL. La vraie publication (`scripts/construire-publication.mjs`, `sw.js` compris), servie sur
// `http://localhost` par le serveur du banc. « Sans réseau » = LE SERVEUR EST ARRÊTÉ : aucune simulation du
// navigateur (`setOffline`), c'est le service worker qui répond ou personne.
//
// CE QUE LE BANC IMITE : la page de connexion de Cloudflare Access (une redirection vers une page HTML, ou du
// HTML servi à la place d'un script) et une coupure en cours de téléchargement (la connexion fermée au milieu
// d'un fichier). CE QUI RESTE INFÉRÉ : Safari, sur Mac et sur iPad, et le vrai Cloudflare Access ; à juger sur
// la version en ligne (S1 : pas de service worker sur les aperçus Netlify).

const PREFIXE = 'luciole-reserve-';
const V2 = { build: '1231-2359', beta: '9.0.0' };

test.describe.configure({ mode: 'serial' });
test.setTimeout(180000);

let pubN;
let pubN1;
test.beforeAll(() => {
    pubN = publier();
    pubN1 = publier({ version: V2 });
});
test.afterAll(() => jeterLesPublications());

let serveur;
test.beforeEach(async () => { serveur = await ouvrirServeur(pubN); });
test.afterEach(async () => { await serveur.arreter(); });

// ---------------------------------------------------------------- les outils
const reserves = (page) => page.evaluate(async (PREFIXE) => {
    const out = {};
    for (const nom of (await caches.keys()).filter((n) => n.startsWith(PREFIXE))) {
        const cles = await (await caches.open(nom)).keys();
        out[nom] = cles.map((r) => r.url).filter((u) => !u.includes('/__reserve/')).length;
    }
    return out;
}, PREFIXE);

const etatReserve = (page) => page.evaluate(() => window.reserveHorsLigne.etat());

async function attendreReserveComplete(page, build) {
    await expect.poll(async () => {
        const e = await etatReserve(page);
        return e && e.complet ? e.build : null;
    }, { timeout: 90000, intervals: [250] }).toBe(build);
}

async function ouvrir(page, origine) {
    await page.goto(origine);
    // 1.322 (1er janv. 2027) : un seul onglet à la fois. Si une autre page du banc sert déjà Luciole, celle-ci le
    // dit et attend ; « Continuer ici » lui donne la main (l'autre page s'arrête, son écran devant).
    await page.waitForFunction(() => window.dbReady === true || document.getElementById('ongletDejaOuvert')?.hidden === false, null, { timeout: 30000 });
    const continuer = page.locator('#ongletDejaOuvertContinuer');
    if (await continuer.isVisible()) await continuer.click();
    await attendreApplication(page);
}

/** L'installation en cours a fini (réussie ou non) : plus aucun service worker « installing ». */
const attendreFinDInstallation = (page) => expect.poll(() => page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration();
    return !!(r && r.installing);
}), { timeout: 30000, intervals: [200] }).toBe(false);

const inscriptions = (page) => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);

// ---------------------------------------------------------------- les bancs
test('1 · première visite : la réserve se remplit, exactement de la liste, sans la page ni ses à-côtés', async ({ page }) => {
    const liste = reserveDe(pubN);
    await ouvrir(page, serveur.origine);
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller), 'témoin : la première page vient du réseau').toBe(false);
    await attendreReserveComplete(page, liste.build);

    const etat = await etatReserve(page);
    expect(etat.fichiers).toBe(liste.fichiers.length);
    expect(etat.dureeMs, 'la durée de l\'installation est mesurée').toBeGreaterThan(0);
    console.warn('[mesure] réserve de ' + etat.fichiers + ' fichiers installée en ' + etat.dureeMs + ' ms (Chromium, localhost)');
    expect(await reserves(page)).toEqual({ [PREFIXE + liste.build + '-' + liste.empreinte]: liste.fichiers.length });

    // Jamais en réserve : ce qui reste au réseau.
    const gardes = await page.evaluate(async (PREFIXE) => {
        const nom = (await caches.keys()).find((n) => n.startsWith(PREFIXE));
        return (await (await caches.open(nom)).keys()).map((r) => new URL(r.url).pathname);
    }, PREFIXE);
    for (const interdit of ['/version.json', '/sw.js', '/effacer.html', '/departs.html']) expect(gardes).not.toContain(interdit);
    expect(gardes.filter((c) => c.startsWith('/departs/'))).toEqual([]);
    expect(gardes).toContain('/');
    expect(gardes).toContain('/js/pack-demo-10.js');
});

test('2 · serveur arrêté : l\'application rouvre, avec ses données ; démo, HEIC et PDF répondent', async ({ page, context }) => {
    await ouvrir(page, serveur.origine);
    await page.evaluate(async () => {
        window.db.setSync('banc_reserve_temoin', { vu: 'avant la coupure' });
        localStorage.setItem('banc_reserve_cle', 'présente');
        await window.db.flush();
    });
    await attendreReserveComplete(page, reserveDe(pubN).build);
    await page.close();
    await serveur.arreter();

    const rouverte = await context.newPage();
    const erreurs = [];
    rouverte.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrir(rouverte, serveur.origine);
    expect(await rouverte.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    expect(await rouverte.evaluate(() => window.db.getSync('banc_reserve_temoin', null))).toEqual({ vu: 'avant la coupure' });
    expect(await rouverte.evaluate(() => localStorage.getItem('banc_reserve_cle'))).toBe('présente');
    expect(await rouverte.evaluate(() => window.BUILD_ID)).toBe(reserveDe(pubN).build);
    expect(erreurs).toEqual([]);

    // Les chargements tardifs portent un autre jeton que celui de la liste : ils répondent quand même.
    const tardifs = await rouverte.evaluate(async () => {
        const lire = async (adresse) => {
            const r = await fetch(adresse);
            return r.status + ' ' + (r.headers.get('Content-Type') || '').split(';')[0] + ' ' + ((await r.text()).length > 1000);
        };
        return [
            await lire('js/pack-demo-10.js?v=jeton-du-banc'),
            await lire('js/heic-worker.js?v=jeton-du-banc'),
            await lire('libs/pdf.worker.min.js?v=3.11.174'),
            await lire('index.html?retour=1'),
        ];
    });
    expect(tardifs).toEqual(['200 text/javascript true', '200 text/javascript true', '200 text/javascript true', '200 text/html true']);
    // Le vrai worker HEIC démarre, serveur arrêté.
    expect(await rouverte.evaluate(() => new Promise((fin) => {
        const w = new Worker('js/heic-worker.js?v=jeton-du-banc');
        w.onerror = () => fin('erreur');
        setTimeout(() => { w.terminate(); fin('démarré'); }, 1500);
    }))).toBe('démarré');

    // Ce qui reste au réseau ne répond pas : le service worker ne l'invente pas.
    const auReseau = await rouverte.evaluate(async () => {
        const out = [];
        for (const a of ['version.json', 'effacer.html', 'departs.html', 'reconnexion.html', '404.html', 'une-page-inconnue']) {
            out.push(await fetch(a, { cache: 'no-store' }).then((r) => r.status, () => 'sans réponse'));
        }
        return out;
    });
    expect(auReseau).toEqual(['sans réponse', 'sans réponse', 'sans réponse', 'sans réponse', 'sans réponse', 'sans réponse']);
});

test('3 · téléchargement coupé en route : aucune réserve, rien d\'installé ; au retour du serveur, tout se range', async ({ page }) => {
    // La connexion se ferme au milieu d'un fichier que la page n'a pas chargé elle-même (le service worker reprend
    // du cache du navigateur les adresses à jeton déjà lues : celles-là ne redemandent rien au serveur).
    serveur.detourner((req, res, chemin) => {
        if (chemin !== '/js/pack-demo-10.js') return false;
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Content-Length': '500000', 'Cache-Control': 'no-store' });
        res.write('// le début seulement\n');
        setTimeout(() => res.destroy(), 50);
        return true;
    });
    await ouvrir(page, serveur.origine);
    await expect.poll(() => serveur.demandes.includes('/js/pack-demo-10.js'), { timeout: 60000 }).toBe(true);
    await attendreFinDInstallation(page);
    expect(await reserves(page)).toEqual({});
    expect(await inscriptions(page) === 0 || await page.evaluate(async () => !(await navigator.serviceWorker.getRegistration()).active)).toBe(true);
    expect((await etatReserve(page)).complet).toBe(false);

    serveur.detourner(null);
    await page.reload();
    await attendreApplication(page);
    await attendreReserveComplete(page, reserveDe(pubN).build);
});

for (const cas of [
    { nom: 'une redirection vers une page de connexion', detour: (res) => { res.writeHead(302, { Location: '/connexion' }); res.end(); } },
    { nom: 'du HTML servi à la place d\'un script', detour: (res) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end('<!DOCTYPE html><title>Connexion</title>'); } },
    { nom: 'une réponse 403', detour: (res) => { res.writeHead(403, { 'Content-Type': 'text/javascript' }); res.end('// refusé'); } },
]) {
    test('4 · la page de connexion n\'entre jamais en réserve : ' + cas.nom, async ({ page }) => {
        serveur.detourner((req, res, chemin) => {
            if (chemin === '/connexion') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end('<!DOCTYPE html><title>Connexion</title>'); return true; }
            if (chemin !== '/js/pack-demo-10.js') return false;
            cas.detour(res);
            return true;
        });
        await ouvrir(page, serveur.origine);
        await expect.poll(() => serveur.demandes.includes('/js/pack-demo-10.js'), { timeout: 60000 }).toBe(true);
        await expect.poll(() => serveur.demandes.filter((c) => c === '/version.json').length, { timeout: 30000 }).toBeGreaterThan(0);
        await attendreFinDInstallation(page);
        expect(await reserves(page)).toEqual({});
        expect((await etatReserve(page)).complet).toBe(false);
    });
}

test('5 · N puis N+1 en panne : l\'ancienne version reste entière et rouvre sans réseau ; N+1 saine attend sans rien remplacer', async ({ page, context }) => {
    const n = reserveDe(pubN);
    const n1 = reserveDe(pubN1);
    await ouvrir(page, serveur.origine);
    await attendreReserveComplete(page, n.build);
    await page.reload();
    await attendreApplication(page);
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

    // N+1 publiée, mais un de ses fichiers ne vient pas.
    serveur.servir(pubN1);
    serveur.detourner((req, res, chemin) => {
        if (chemin !== '/js/pack-demo-10.js') return false;
        res.writeHead(500); res.end(); return true;
    });
    serveur.oublierLesDemandes();
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update().catch(() => {}); });
    await expect.poll(() => serveur.demandes.includes('/js/pack-demo-10.js'), { timeout: 60000 }).toBe(true);
    await attendreFinDInstallation(page);
    expect(await reserves(page), 'jamais deux versions mêlées : la réserve de N+1 est jetée').toEqual({ [PREFIXE + n.build + '-' + n.empreinte]: n.fichiers.length });
    expect(await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting)).toBe(false);

    // Serveur arrêté : c'est N, entière, qui rouvre.
    await serveur.arreter();
    const rouverte = await context.newPage();
    await ouvrir(rouverte, serveur.origine);
    expect(await rouverte.evaluate(() => [window.BUILD_ID, window.__TEMOIN_DE_VERSION__])).toEqual([n.build, undefined]);
    await rouverte.close();

    // N+1 saine : elle se range en entier et ATTEND. La page ouverte reste sur N.
    serveur.detourner(null);
    await serveur.demarrer();
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
    await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting), { timeout: 90000 }).toBe(true);
    expect(await reserves(page)).toEqual({
        [PREFIXE + n.build + '-' + n.empreinte]: n.fichiers.length,
        [PREFIXE + n1.build + '-' + n1.empreinte]: n1.fichiers.length,
    });
    expect((await etatReserve(page)).build, 'la version active est toujours N').toBe(n.build);
    await page.reload();
    await attendreApplication(page);
    expect(await page.evaluate(() => window.BUILD_ID), 'recharger ne suffit pas à changer de version (lot B)').toBe(n.build);
});

test('6 · arrêt d\'urgence : le sw.js de remplacement vide les réserves et se désinscrit ; l\'application revient au réseau', async ({ page, context }) => {
    await ouvrir(page, serveur.origine);
    await attendreReserveComplete(page, reserveDe(pubN).build);
    await page.reload();
    await attendreApplication(page);
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

    serveur.servir(publier({ serviceWorker: 'arret' }));
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); });
    await expect.poll(() => reserves(page), { timeout: 30000 }).toEqual({});
    await expect.poll(() => inscriptions(page), { timeout: 30000 }).toBe(0);
    // La page ouverte n'a pas été rechargée et marche encore.
    expect(await page.evaluate(() => window.db.getSync('migration_pratiqueId_to_configurable_id_done', false))).toBe(true);

    // Une ouverture suivante vient du réseau, et ne garde rien.
    serveur.oublierLesDemandes();
    const suivante = await context.newPage();
    await ouvrir(suivante, serveur.origine);
    expect(serveur.demandes, 'le document revient du serveur').toContain('/');
    // Tant qu'un ancien onglet vit, l'inscription peut revenir : c'est encore l'arrêt d'urgence, sans réserve ni réponse.
    expect(await reserves(suivante)).toEqual({});
    await suivante.close();
    await serveur.arreter();
    const sansReseau = await context.newPage();
    await expect(sansReseau.goto(serveur.origine)).rejects.toThrow();
});

test('7 · « Effacer Luciole de cet appareil » avec un vrai service worker : plus de réserve, plus d\'inscription, et rien ne revient', async ({ page }) => {
    await ouvrir(page, serveur.origine);
    await attendreReserveComplete(page, reserveDe(pubN).build);
    await page.reload();
    await attendreApplication(page);
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller), 'témoin : la page est servie par la réserve').toBe(true);
    expect(await inscriptions(page)).toBe(1);

    // Le vrai geste : Réglages › Données › Maintenance, deux fenêtres, puis la page à part.
    const boutonDeFenetre = (texte) => page.locator('#overlay-ui-dialogue .modal-actions button', { hasText: texte });
    await page.evaluate(() => document.querySelector('[data-action="effacerLucioleDeCetAppareil"]').click());
    await boutonDeFenetre('Je l\'ai déjà').click();
    await expect(boutonDeFenetre('Effacer')).toBeVisible({ timeout: 10000 });
    await boutonDeFenetre('Effacer').click();
    await page.waitForURL(/effacer\.html$/, { timeout: 15000 });
    await expect(page.locator('html')).toHaveAttribute('data-etat', 'efface', { timeout: 30000 });

    // Observé sur la durée : une réinscription pendant ou après l'effacement serait vue.
    const vu = await page.evaluate(async (PREFIXE) => {
        const max = { reserves: 0, inscriptions: 0, bases: 0 };
        const fin = Date.now() + 3000;
        while (Date.now() < fin) {
            max.reserves = Math.max(max.reserves, (await caches.keys()).filter((n) => n.startsWith(PREFIXE)).length);
            max.inscriptions = Math.max(max.inscriptions, (await navigator.serviceWorker.getRegistrations()).length);
            max.bases = Math.max(max.bases, (await indexedDB.databases()).length);
            await new Promise((r) => setTimeout(r, 200));
        }
        return max;
    }, PREFIXE);
    expect(vu).toEqual({ reserves: 0, inscriptions: 0, bases: 0 });
});
