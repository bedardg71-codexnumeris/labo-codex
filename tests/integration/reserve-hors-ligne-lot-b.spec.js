import { test, expect } from '@playwright/test';
import { attendreApplication } from './harness/attendre-application.js';
import { publier, reserveDe, ouvrirServeur, jeterLesPublications } from './harness/serveur-de-publication.js';

// =======================================================================
// ROUVRIR LUCIOLE SANS RÉSEAU, LOT B — RESTER À JOUR (1.292, 23 DÉCEMBRE 2026)
// =======================================================================
// Consigne : `plans de travail/CONSIGNE-2026-12-23-rouvrir-sans-reseau.md`, lot B.
//
// LE PIÈGE CENTRAL : le service worker sert la réserve avant le réseau, donc recharger la page rend l'ancienne
// version tant que la nouvelle attend. Ce banc juge, dans un vrai navigateur et sur la vraie publication :
// le bandeau qui attend la réserve complète, « Recharger » qui active puis recharge, deux onglets, la session
// de connexion expirée (M1), le rechargement après une écriture (#795) et la ligne d'état (M2).
//
// CE QUE LE BANC IMITE : Cloudflare Access (version.json et reconnexion.html redirigés vers une page de
// connexion du serveur du banc). CE QUI RESTE INFÉRÉ : le vrai Access, Safari sur Mac et sur iPad.

const PREFIXE = 'luciole-reserve-';
const V2 = { build: '1231-2359', beta: '9.0.0' };
const M1 = 'Ta connexion à Luciole a expiré. Tu peux continuer à travailler, mais les mises à jour n\'arrivent plus. Tes données restent sur cet appareil.';
const M2_OUI = 'S\'ouvre sans réseau : oui';
const M2_PAS_ENCORE = 'S\'ouvre sans réseau : pas encore. Garde Luciole ouverte en ligne un moment.';
const TEXTE_BANDEAU = 'Une mise à jour a été déployée en arrière-plan pendant que tu travailles. Rafraîchis la page pour l\u2019activer. Tes données persistent.';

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
const nomsDesReserves = (page) => page.evaluate(async (PREFIXE) => (await caches.keys()).filter((n) => n.startsWith(PREFIXE)).sort(), PREFIXE);
const nomDe = (pub) => { const r = reserveDe(pub); return PREFIXE + r.build + '-' + r.empreinte; };

async function attendreReserveComplete(page, build) {
    await expect.poll(async () => {
        const e = await page.evaluate(() => window.reserveHorsLigne.etat());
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

/** Une page servie par la réserve de N : première visite, réserve complète, rechargement. */
async function ouvrirSurLaReserve(page) {
    await ouvrir(page, serveur.origine);
    await attendreReserveComplete(page, reserveDe(pubN).build);
    await page.reload();
    await attendreApplication(page);
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller), 'témoin : la page est servie par la réserve').toBe(true);
}

const bandeau = (page) => page.evaluate(() => {
    const b = document.getElementById('bandeau-mise-a-jour');
    if (!b.classList.contains('visible')) return null;
    return {
        build: document.getElementById('bandeau-mise-a-jour-build').textContent,
        texte: document.getElementById('bandeau-mise-a-jour-texte').textContent,
        recharger: !b.querySelector('[data-action="rechargerPage"]').hidden,
    };
});
const version = (page) => page.evaluate(() => [window.BUILD_ID, window.__TEMOIN_DE_VERSION__ || null]);
const verifier = (page) => page.evaluate(() => verifierMiseAJourDistante());
const enAttente = (page) => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting);
const BANDEAU_V2 = { build: 'BÊTA PUBLIQUE ' + V2.beta + ' (BUILD ' + V2.build + ')', texte: TEXTE_BANDEAU, recharger: true };

/** Imite Cloudflare Access, session expirée : tout ce qui passe par le réseau est redirigé vers la page de connexion. */
function expirerLaSession() {
    const etat = { connexions: 0 };
    serveur.detourner((req, res, chemin) => {
        if (chemin === '/connexion') {
            etat.connexions++;
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
            res.end('<!DOCTYPE html><title>Connexion</title><h1 id="page-de-connexion">Connexion</h1>');
            return true;
        }
        res.writeHead(302, { Location: '/connexion', 'Cache-Control': 'no-store' });
        res.end();
        return true;
    });
    return etat;
}

// ---------------------------------------------------------------- les bancs
test('1 · N vers N+1 : le bandeau attend la réserve complète ; « Recharger » active, puis rend la version neuve', async ({ page }) => {
    await ouvrirSurLaReserve(page);
    expect(await bandeau(page)).toBeNull();

    // N+1 est publiée, mais un de ses fichiers ne vient pas encore : version.json l'annonce, la réserve n'est pas prête.
    serveur.servir(pubN1);
    serveur.detourner((req, res, chemin) => {
        if (chemin !== '/js/pack-demo-10.js') return false;
        res.writeHead(500); res.end(); return true;
    });
    serveur.oublierLesDemandes();
    await verifier(page);
    await expect.poll(() => serveur.demandes.includes('/js/pack-demo-10.js'), { timeout: 60000 }).toBe(true);
    await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).installing), { timeout: 30000 }).toBe(false);
    expect(await bandeau(page), 'version.json annonce N+1, mais « Recharger » rendrait N : pas de bandeau').toBeNull();

    // La réserve de N+1 se remplit : le bandeau paraît, avec le texte de toujours.
    serveur.detourner(null);
    await verifier(page);
    await expect.poll(() => bandeau(page), { timeout: 90000 }).toEqual(BANDEAU_V2);
    expect(await enAttente(page)).toBe(true);
    expect(await version(page), 'rien n\'a été rechargé d\'office').toEqual([reserveDe(pubN).build, null]);

    // « Recharger » : la version en attente prend la main, PUIS la page recharge.
    await Promise.all([
        page.waitForEvent('load'),
        page.locator('#bandeau-mise-a-jour [data-action="rechargerPage"]').click(),
    ]);
    await attendreApplication(page);
    expect(await version(page)).toEqual([V2.build, V2.build]);
    expect(await enAttente(page)).toBe(false);
    expect((await bandeau(page))?.recharger ?? false, 'plus de « Recharger » : la version neuve est chargée').toBe(false);
});

// 1.322, verdict du Mac (1er janv. 2027). Servie par la réserve, la page rechargée perdait ses écritures sous
// WebKit : l'ancienne page, en perdant son verrou (un seul onglet à la fois, js/db.js), fermait celles de la nouvelle.
test('1 bis · servie par la réserve, la page rechargée écrit encore (un seul onglet, aucun écran)', async ({ page }) => {
    await ouvrirSurLaReserve(page);
    for (let tour = 1; tour <= 4; tour++) {
        await page.reload();
        await attendreApplication(page);
        // L'ancienne page rend son verrou un peu après le départ de la nouvelle : on lui laisse le temps de nuire.
        await expect.poll(() => page.evaluate(() => window.ongletUnique.etat()), { timeout: 15000 }).toBe('actif');
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 300))));
        const ecrit = await page.evaluate((t) => [window.db.setSync('banc_reserve_apres_rechargement', 'tour ' + t), window.db.getSync('banc_reserve_apres_rechargement', null)], tour);
        expect(ecrit, 'rechargement n° ' + tour).toEqual([true, 'tour ' + tour]);
        await expect(page.locator('#ongletDejaOuvert')).toBeHidden();
    }
    await page.evaluate(() => window.db.removeSync('banc_reserve_apres_rechargement'));
});

test('2 · une version attend déjà à l\'ouverture d\'un second onglet : le bandeau y paraît aussi', async ({ page, context }) => {
    await ouvrirSurLaReserve(page);
    serveur.servir(pubN1);
    await verifier(page);
    await expect.poll(() => bandeau(page), { timeout: 90000 }).toEqual(BANDEAU_V2);

    const second = await context.newPage();
    await ouvrir(second, serveur.origine);
    expect(await version(second), 'le second onglet reçoit N : la version neuve attend').toEqual([reserveDe(pubN).build, null]);
    await expect.poll(() => bandeau(second), { timeout: 60000 }).toEqual(BANDEAU_V2);
});

// 1.322 (1er janv. 2027) : un seul onglet à la fois. Le second onglet prend la main (« Continuer ici ») : c'est lui
// qui active N+1. Le premier, arrêté, garde sa page ; son seul geste est « Continuer ici », qui le recharge.
test('3 · deux onglets : l\'un active N+1, l\'autre (arrêté) garde sa page, montre le bandeau et trouve encore ses fichiers', async ({ page, context }) => {
    await ouvrirSurLaReserve(page);
    await page.evaluate(() => { window.__JE_SUIS_LA_MEME_PAGE__ = true; });
    const actif = await context.newPage();
    await ouvrir(actif, serveur.origine);
    await expect(page.locator('#ongletDejaOuvert')).toBeVisible();

    serveur.servir(pubN1);
    await verifier(actif);
    await expect.poll(() => bandeau(actif), { timeout: 90000 }).toEqual(BANDEAU_V2);
    await Promise.all([
        actif.waitForEvent('load'),
        actif.locator('#bandeau-mise-a-jour [data-action="rechargerPage"]').click(),
    ]);
    await attendreApplication(actif);
    expect(await version(actif)).toEqual([V2.build, V2.build]);

    // L'onglet arrêté : même page (aucun rechargement), bandeau, et l'ancienne réserve encore là.
    await expect.poll(() => bandeau(page), { timeout: 60000 }).toEqual(BANDEAU_V2);
    expect(await page.evaluate(() => window.__JE_SUIS_LA_MEME_PAGE__ === true)).toBe(true);
    expect(await version(page)).toEqual([reserveDe(pubN).build, null]);
    expect(await nomsDesReserves(page)).toEqual([nomDe(pubN), nomDe(pubN1)].sort());

    // Serveur arrêté : ses chargements tardifs viennent de SON ancienne réserve, pas de la neuve.
    await serveur.arreter();
    // Chaque page redemande SON adresse du même fichier (son jeton), comme le ferait un chargement tardif.
    const relire = (p) => p.evaluate(async () => {
        const adresse = document.querySelector('script[src*="js/rechargement-sur.js"]').src;
        return (await (await fetch(adresse)).text()).includes('__TEMOIN_DE_VERSION__');
    });
    expect(await relire(page), 'un fichier de N, sans le témoin de N+1').toBe(false);
    expect(await relire(actif), 'témoin : la page rechargée lit la réserve neuve').toBe(true);

    // Son « Continuer ici » : la page se recharge, plus rien n'attend, elle rend N+1, toujours sans serveur.
    await Promise.all([
        page.waitForEvent('load'),
        page.locator('#ongletDejaOuvertContinuer').click(),
    ]);
    await attendreApplication(page);
    expect(await version(page)).toEqual([V2.build, V2.build]);
});

test('4 · l\'ancienne réserve ne s\'efface qu\'à l\'activation suivante', async ({ page }) => {
    await ouvrirSurLaReserve(page);
    serveur.servir(pubN1);
    await verifier(page);
    await expect.poll(() => bandeau(page), { timeout: 90000 }).toEqual(BANDEAU_V2);
    await Promise.all([page.waitForEvent('load'), page.locator('#bandeau-mise-a-jour [data-action="rechargerPage"]').click()]);
    await attendreApplication(page);
    expect(await nomsDesReserves(page)).toEqual([nomDe(pubN), nomDe(pubN1)].sort());

    const pubN2 = publier({ version: { build: '1231-2400', beta: '9.1.0' } });
    serveur.servir(pubN2);
    await verifier(page);
    await expect.poll(() => enAttente(page), { timeout: 90000 }).toBe(true);
    await Promise.all([page.waitForEvent('load'), page.evaluate(() => window.rechargerPage())]);
    await attendreApplication(page);
    expect(await version(page)).toEqual(['1231-2400', '1231-2400']);
    await expect.poll(() => nomsDesReserves(page), { timeout: 30000 }).toEqual([nomDe(pubN1), nomDe(pubN2)].sort());
});

test('5 · session expirée : le bandeau M1 ; « Me reconnecter » passe par la page de connexion et revient à l\'application', async ({ page }) => {
    await ouvrirSurLaReserve(page);
    const visible = () => page.evaluate(() => document.getElementById('bandeau-session-expiree').classList.contains('visible'));
    await verifier(page);
    expect(await visible(), 'session ouverte : aucun bandeau').toBe(false);

    const acces = expirerLaSession();
    // L'application rouvre de sa réserve sans montrer la page de connexion : c'est ce qui rendait la panne muette.
    await page.reload();
    await attendreApplication(page);
    expect(acces.connexions).toBe(0);
    await verifier(page);
    await expect.poll(visible, { timeout: 10000 }).toBe(true);
    expect(await page.evaluate(() => document.querySelector('#bandeau-session-expiree .bandeau-mise-a-jour-texte').textContent)).toBe(M1);
    expect(await page.evaluate(() => document.querySelector('#bandeau-session-expiree [data-action="seReconnecter"]').textContent.trim())).toBe('Me reconnecter');
    expect(await page.evaluate(() => document.getElementById('bandeau-mise-a-jour').classList.contains('visible'))).toBe(false);

    // Fermé, il ne revient pas à la vérification suivante de la même page.
    await page.locator('#bandeau-session-expiree [data-action="fermerBandeauSessionExpiree"]').click();
    await verifier(page);
    expect(await visible()).toBe(false);

    // « Me reconnecter » : la page de connexion paraît (le service worker laisse passer reconnexion.html).
    await page.evaluate(() => window.db.setSync('banc_reserve_avant_reconnexion', 'écrit'));
    await page.evaluate(() => { window.seReconnecter(); });
    await expect(page.locator('#page-de-connexion')).toBeVisible({ timeout: 15000 });
    expect(acces.connexions, 'la page de connexion a bien été servie par le réseau').toBeGreaterThan(0);

    // La connexion refaite, Access renvoie à l'adresse demandée, qui ramène à l'application, données en place.
    serveur.detourner(null);
    await page.goto(serveur.origine + 'reconnexion.html');
    await page.waitForURL(serveur.origine, { timeout: 15000 });
    await attendreApplication(page);
    expect(await page.evaluate(() => window.db.getSync('banc_reserve_avant_reconnexion', null))).toBe('écrit');
    await verifier(page);
    expect(await visible()).toBe(false);
});

test('6 · pas de réseau n\'est pas une session expirée : silence, et « Me reconnecter » ne quitte pas l\'application', async ({ page }) => {
    await ouvrirSurLaReserve(page);
    await serveur.arreter();
    await verifier(page);
    expect(await page.evaluate(() => document.getElementById('bandeau-session-expiree').classList.contains('visible'))).toBe(false);
    expect(await bandeau(page)).toBeNull();
    await page.evaluate(() => window.seReconnecter());
    expect(new URL(page.url()).pathname).toBe('/');
    expect(await page.evaluate(() => window.dbReady === true)).toBe(true);
});

test('7 · #795 : sans serveur, le rechargement après une écriture part si la réserve est complète, et reste refusé sinon', async ({ page, context }) => {
    // Sans réserve (le service worker ne s'installe pas : un fichier manque) : le refus d'avant, avec sa fenêtre.
    serveur.detourner((req, res, chemin) => {
        if (chemin !== '/js/pack-demo-10.js') return false;
        res.writeHead(500); res.end(); return true;
    });
    await ouvrir(page, serveur.origine);
    await expect.poll(() => serveur.demandes.includes('/js/pack-demo-10.js'), { timeout: 60000 }).toBe(true);
    await serveur.arreter();
    const refus = page.evaluate(() => window.rechargerSiLeServeurRepond());
    await expect(page.locator('#overlay-ui-dialogue .modal-titre')).toHaveText('La page n\'a pas été rechargée', { timeout: 15000 });
    await page.locator('#overlay-ui-dialogue .modal-actions button').first().click();
    expect(await refus).toBe(false);
    await page.close();

    // Avec une réserve complète : le rechargement part, et l'application revient, serveur toujours arrêté.
    serveur.detourner(null);
    await serveur.demarrer();
    // Après une première installation ratée, WebKit peut ne pas retrouver l'inscription pendant l'ouverture qui suit
    // (deux situations sur neuf avec Playwright 1.60, cinq avec la 1.66.1, dont celle-ci ; mesuré le 29 déc. 2026) :
    // la réserve se remplit, mais la page dit « pas encore ». Fermer et rouvrir suffit. Le banc suit donc ce chemin
    // quand il se présente, et exige que la réserve soit complète à la réouverture.
    let suivante = await context.newPage();
    await ouvrir(suivante, serveur.origine);
    // `register` rend l'inscription même quand `getRegistration` ne la trouve pas : on attend par elle la fin de l'installation.
    await expect.poll(() => suivante.evaluate(async () => {
        const i = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
        return (i.active && i.active.state) || null;
    }), { timeout: 90000, intervals: [500] }).toBe('activated');
    if (!(await suivante.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())))) {
        await suivante.close();
        suivante = await context.newPage();
        await ouvrir(suivante, serveur.origine);
    }
    await attendreReserveComplete(suivante, reserveDe(pubN).build);
    await suivante.evaluate(() => window.db.setSync('banc_reserve_avant_rechargement', 'écrit'));
    await serveur.arreter();
    await Promise.all([
        suivante.waitForEvent('load'),
        suivante.evaluate(async () => { await window.db.flush(); window.rechargerSiLeServeurRepond(); }),
    ]);
    await attendreApplication(suivante);
    expect(await suivante.evaluate(() => window.db.getSync('banc_reserve_avant_rechargement', null))).toBe('écrit');
});

test('8 · la ligne d\'état M2 : « pas encore » tant que la réserve n\'est pas complète, « oui » ensuite', async ({ page }) => {
    const ligne = () => page.evaluate(async () => window.travauxStockage.direOuvertureSansReseau(await window.travauxStockage.lireOuvertureSansReseau()));
    let relacher;
    const retenue = new Promise((fin) => { relacher = fin; });
    serveur.detourner((req, res, chemin) => {
        if (chemin !== '/libs/pdf.worker.min.js') return false;   // un fichier que la page ne charge pas au démarrage
        retenue.then(() => { res.writeHead(500); res.end(); });
        return true;
    });
    await ouvrir(page, serveur.origine);
    await expect.poll(() => serveur.demandes.includes('/libs/pdf.worker.min.js'), { timeout: 60000 }).toBe(true);
    expect(await ligne(), 'installation en cours').toBe(M2_PAS_ENCORE);
    relacher();
    await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.installing), { timeout: 30000 }).toBe(false);
    expect(await ligne(), 'installation échouée').toBe(M2_PAS_ENCORE);

    serveur.detourner(null);
    await page.reload();
    await attendreApplication(page);
    await attendreReserveComplete(page, reserveDe(pubN).build);
    expect(await ligne()).toBe(M2_OUI);

    // Dans l'écran : l'encadré « Espace de stockage » la montre, sous « Stockage protégé ».
    await page.evaluate(() => window.naviguerVers('evaluations', 'exporter'));
    await page.waitForFunction(() => /Rangement :/.test((document.getElementById('travaux-quota-info') || {}).textContent || ''));
    const rendu = await page.evaluate(() => Array.from(document.querySelectorAll('#travaux-quota-info p')).map((p) => p.textContent.trim()));
    expect(rendu).toContain(M2_OUI);

    // Une réserve à laquelle il manque un fichier n'est plus « oui ».
    await page.evaluate(async (PREFIXE) => {
        const nom = (await caches.keys()).find((n) => n.startsWith(PREFIXE));
        await (await caches.open(nom)).delete(new URL('js/pack-demo-10.js', location.href).href);
    }, PREFIXE);
    expect(await ligne()).toBe(M2_PAS_ENCORE);
});

test('9 · derrière un cache qui garde l\'« immuable » : la réserve de N+1 reçoit les fichiers de N+1, même ceux sans jeton', async ({ page }) => {
    serveur.placerUnRelais();
    const temoin = () => page.evaluate(async () => (await (await fetch('js/pack-demo-10.js')).text()).match(/témoin de version (\S+)/)?.[1] ?? null);
    await ouvrirSurLaReserve(page);
    expect(await temoin(), 'témoin : N, sans marque').toBeNull();
    serveur.servir(pubN1);
    await verifier(page);
    await expect.poll(() => bandeau(page), { timeout: 90000 }).toEqual(BANDEAU_V2);
    await Promise.all([page.waitForEvent('load'), page.locator('#bandeau-mise-a-jour [data-action="rechargerPage"]').click()]);
    await attendreApplication(page);
    expect(await version(page)).toEqual([V2.build, V2.build]);
    expect(await temoin(), 'le fichier tardif de N+1, pas celui de N gardé en route').toBe(V2.build);
});

// 26 déc. 2026. Le 25, un iPad est resté quatre heures sur l'ancienne version sans que rien ne dise pourquoi : une
// installation lente, interrompue ou refusée ne laissait aucune trace. Le service worker note maintenant chaque
// tentative ; la page la lit et la met au rapport de bug.
test('10 · le journal des installations : une tentative complète, une refusée avec son motif, et le rapport de bug les porte', async ({ page }) => {
    await ouvrirSurLaReserve(page);
    const journal = () => page.evaluate(() => window.reserveHorsLigne.journal());
    const total = reserveDe(pubN).fichiers.length;

    let lu = await journal();
    expect(lu).toHaveLength(1);
    expect(lu[0]).toMatchObject({ build: reserveDe(pubN).build, issue: 'complete', ranges: total, sur: total });
    expect(lu[0].fin).toBeGreaterThanOrEqual(lu[0].debut);

    // N+1 publiée, un fichier refusé : l'installation échoue, et le journal dit sur quel fichier.
    serveur.servir(pubN1);
    serveur.detourner((req, res, chemin) => {
        if (chemin !== '/js/pack-demo-10.js') return false;
        res.writeHead(500); res.end(); return true;
    });
    await verifier(page);
    // La page s'inscrit d'elle-même quelques secondes après son chargement (`inscrireAuRepos`) : si cela tombe après la
    // publication de N+1, le navigateur tente l'installation une seconde fois, et le journal porte deux échecs (Mac de
    // GitHub, 31 déc. 2026 : deux lignes à une seconde d'écart). L'essai juge la première tentative refusée, et admet la reprise.
    await expect.poll(async () => (await journal()).length, { timeout: 60000 }).toBeGreaterThanOrEqual(2);
    await expect.poll(async () => (await journal())[1].issue, { timeout: 60000 }).toBe('echec');
    lu = await journal();
    expect(lu[1]).toMatchObject({ build: V2.build, beta: V2.beta, issue: 'echec', sur: reserveDe(pubN1).fichiers.length });
    expect(lu[1].motif).toContain('/js/pack-demo-10.js refusé (réponse 500)');
    expect(lu[1].ranges).toBeLessThan(lu[1].sur);
    // La liste est relue jusqu'à ne tenir que l'ancienne réserve : pendant une reprise, la réserve neuve se remplit de nouveau,
    // puis elle est jetée (lue une seule fois juste après « echec », la liste a rougi 1 fois sur 7 sur une machine chargée).
    await expect.poll(() => nomsDesReserves(page), { message: 'le journal n\'est pas une réserve : `activer` ne le jette pas ; la réserve refusée ne reste pas' }).toEqual([nomDe(pubN)]);

    // Le rapport de bug : la plus récente d'abord.
    // (La fenêtre du rapport relit le journal en s'ouvrant, puis récrit son texte.)
    await page.evaluate(() => window.ouvrirModalRapportBug());
    const titre = '--- MISES À JOUR TÉLÉCHARGÉES (la plus récente d\'abord) ---\n';
    await expect.poll(() => page.locator('#rapportBugTexte').textContent(), { timeout: 15000 }).toContain(V2.build + ' (' + V2.beta + ')');
    const rapport = await page.locator('#rapportBugTexte').textContent();
    const section = rapport.split(titre)[1].split('\n\n')[0].split('\n');
    expect(section.length).toBeGreaterThanOrEqual(2);
    section.slice(0, -2).forEach((ligne) => expect(ligne, 'une reprise du navigateur : même build').toMatch(new RegExp('^build ' + V2.build + ' ')));
    expect(section[section.length - 2]).toMatch(new RegExp('^build ' + V2.build + ' \\(' + V2.beta.replace(/\./g, '\\.') + '\\), .* : échec après \\d+ s, \\d+ fichiers sur ' + lu[1].sur + ' \\(.*pack-demo-10\\.js refusé'));
    expect(section[section.length - 1]).toMatch(new RegExp('^build ' + reserveDe(pubN).build + ' .* : complète en '));

    // Une tentative que le navigateur a interrompue reste « en cours » : la page le dit, sans confondre avec la dernière.
    const lignes = await page.evaluate(() => window.reserveHorsLigne.direLeJournal([
        { build: 'a', beta: '1.0.0', debut: 1000, sur: 600, ranges: 150, issue: 'en cours' },
        { build: 'a', beta: '1.0.0', debut: 61000, sur: 600, ranges: 50, issue: 'en cours' },
    ], 61000 + 125000));
    expect(lignes[0]).toMatch(/ : en cours ou interrompue, 50 fichiers sur 600, commencée il y a 2 min 5 s$/);
    expect(lignes[1]).toMatch(/ : interrompue, 150 fichiers sur 600$/);
});
