import { test, expect } from '@playwright/test';
import http from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');

// =======================================================================
// « EFFACER LUCIOLE DE CET APPAREIL » (1.284, 22 déc. 2026)
// =======================================================================
//
// Le geste d'un appareil qu'on quitte : Réglages › Données › Maintenance, deux fenêtres, puis `effacer.html`,
// une page à part qui supprime les quatre bases, les deux stockages, les caches et le service worker.
//
// ⚠ CE BANC EFFACE POUR DE BON. Il ne joue que sur des données fictives, dans un contexte de navigateur neuf
// par essai (Playwright), en `file://` et sur un serveur local lancé par le banc. Jamais sur une vraie adresse.
//
// Le banc fait le geste (la vraie page, le vrai dispatcher, les vrais boutons des fenêtres) et lit CE QUE LE
// NAVIGATEUR CONTIENT APRÈS : `indexedDB.databases()`, `localStorage.length`, `sessionStorage.length`.
// Ce qu'il imite : la fenêtre de choix de Chrome pour le codex (`showSaveFilePicker`), une coupure du réseau
// (`context.setOffline`), une connexion tenue ouverte sur une base. Ce qui reste inféré : Safari, sur Mac et
// sur iPad (essai à la main à l'assemblage, sur l'aperçu Netlify de la PR, jamais sur l'adresse réelle).

const BASES = ['MonitoragePedagogique', 'labo-codex-identite', 'reserve_fsapi', 'MonitorageFichiers'];
const TITRE = 'Effacer Luciole de cet appareil';
const ETAPE_1 = 'Avant d\'effacer, emporte ton codex : c\'est la seule copie de ton travail qui restera.';
const ETAPE_2 = 'Luciole va effacer de ce navigateur tout ce qu\'elle y garde : tes données, les productions reçues, ta clé de signature et tes réglages. Elle ne fait aucune copie avant d\'effacer.';
const ETAPE_3 = 'Les fichiers que tu as téléchargés (codex, PDF, exports, table de correspondance) restent là où tu les as rangés. Luciole ne peut pas les atteindre : supprime ceux que tu ne veux pas laisser.';
const SERVEUR_MUET = 'Rien n\'a été effacé : Luciole a besoin d\'une connexion pour ce geste. Réessaie quand tu seras en ligne.';

const patternsAttendus = [
    /version\.json.*access control/i,
    /Cross origin requests are only supported/i,
    /Not allowed to load local resource.*\.(svg|png)/i,
    /Failed to load resource/i,
    /ERR_INTERNET_DISCONNECTED/i
];

// ---------------------------------------------------------------- le serveur local du banc
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
let serveur;
let origineHttp;
test.beforeAll(async () => {
    serveur = http.createServer((req, res) => {
        // Ce que le banc fait servir : index.html, effacer.html et ce qu'ils chargent (js/, css/, styles.css, fonts/, Logo/).
        const demande = decodeURIComponent(new URL(req.url, 'http://x').pathname);
        const relatif = demande.endsWith('/') ? demande + 'index.html' : demande;
        const fichier = path.join(racineProjet, relatif);
        if (!fichier.startsWith(racineProjet) || !existsSync(fichier) || !statSync(fichier).isFile()) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(fichier)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
        createReadStream(fichier).pipe(res);
    });
    await new Promise((fin) => serveur.listen(0, '127.0.0.1', fin));
    origineHttp = 'http://127.0.0.1:' + serveur.address().port + '/';
});
test.afterAll(async () => { await new Promise((fin) => serveur.close(fin)); });

const MODES = ['http', 'file'];
const adresse = (mode, page = 'index.html') => (mode === 'http' ? origineHttp : 'file://' + racineProjet + '/') + page;

// ---------------------------------------------------------------- les outils
function brancher(page) {
    const etat = { erreurs: [], dialogues: [] };
    const estAttendue = (m) => patternsAttendus.some((re) => re.test(m));
    page.on('pageerror', (e) => { const m = `pageerror: ${e.message}`; if (!estAttendue(m)) etat.erreurs.push(m); });
    page.on('console', (msg) => { if (msg.type() === 'error') { const m = `console.error: ${msg.text()}`; if (!estAttendue(m)) etat.erreurs.push(m); } });
    // Aucune fenêtre native n'est attendue dans ce geste : chacune est consignée, puis acceptée pour ne rien retenir.
    page.on('dialog', (d) => { etat.dialogues.push(d.type() + ' : ' + d.message()); d.accept().catch(() => {}); });
    return etat;
}

/** Ouvre l'application et y met de quoi juger : les quatre bases, des clés dans les deux stockages, une fausse production reçue. */
async function demarrer(page, mode) {
    await page.goto(adresse(mode));
    await attendreApplication(page);
    await page.evaluate(async () => {
        const poser = (nom, store, cle, valeur) => new Promise((res, rej) => {
            const req = indexedDB.open(nom, 1);
            req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(store)) req.result.createObjectStore(store); };
            req.onerror = () => rej(req.error);
            req.onsuccess = () => {
                const idb = req.result;
                if (!idb.objectStoreNames.contains(store)) { idb.close(); res(); return; }
                const tx = idb.transaction(store, 'readwrite');
                tx.objectStore(store).put(valeur, cle);
                tx.oncomplete = () => { idb.close(); res(); };
                tx.onerror = () => { idb.close(); rej(tx.error); };
            };
        });
        await poser('labo-codex-identite', 'cles', 'identite-v1', { fictive: true });
        await poser('reserve_fsapi', 'handles', 'dossierRacine', 'lien fictif du banc');
        await poser('MonitorageFichiers', 'fichiers', 'ancien', 'ancienne base fictive');
        // Une fausse production reçue : un PDF fictif d'une étudiante fictive, dans la base principale.
        await window.db.set('banc_effacer_production_recue', { etudiant: 'Fictive Zoé', fichier: 'JVBERi0xLjQK', octets: 12 });
        window.db.setSync('banc_effacer_reglage', { vu: true });
        localStorage.setItem('banc_effacer_cle_locale', 'présente');
        sessionStorage.setItem('banc_effacer_cle_session', 'présente');
        await window.db.flush();
    });
}

/** Ce que le navigateur garde, lu depuis la page courante (l'application ou la page à part). */
const stockage = (page) => page.evaluate(async (BASES) => ({
    bases: (await indexedDB.databases()).map((b) => b.name).filter((n) => BASES.includes(n)).sort(),
    local: localStorage.length,
    session: sessionStorage.length
}), BASES);

const VIDE = { bases: [], local: 0, session: 0 };

/**
 * Ce que le navigateur garde PENDANT `duree` ms, relevé toutes les 200 ms : les bases vues au moins une fois, et le
 * plus grand nombre de clés vu. Une observation sur la durée, pas une pause suivie d'un seul regard : une donnée
 * qui reviendrait puis repartirait serait vue.
 */
const stockagePendant = (page, duree) => page.evaluate(async ([BASES, duree]) => {
    const vu = { bases: new Set(), local: 0, session: 0 };
    const fin = Date.now() + duree;
    for (;;) {
        (await indexedDB.databases()).forEach((b) => { if (BASES.includes(b.name)) vu.bases.add(b.name); });
        vu.local = Math.max(vu.local, localStorage.length);
        vu.session = Math.max(vu.session, sessionStorage.length);
        if (Date.now() >= fin) break;
        await new Promise((r) => setTimeout(r, 200));
    }
    return { bases: [...vu.bases].sort(), local: vu.local, session: vu.session };
}, [BASES, duree]);

/** Tout est encore là : les quatre bases, la production reçue, les clés du banc. */
async function attendreIntact(page) {
    const etat = await stockage(page);
    expect(etat.bases).toEqual([...BASES].sort());
    expect(await page.evaluate(() => localStorage.getItem('banc_effacer_cle_locale'))).toBe('présente');
    expect(await page.evaluate(() => sessionStorage.getItem('banc_effacer_cle_session'))).toBe('présente');
    expect(await page.evaluate(async () => (await window.db.get('banc_effacer_production_recue'))?.etudiant)).toBe('Fictive Zoé');
}

/** La fenêtre de l'application ouverte : son titre, son message, ses boutons, qui a le focus. */
const fenetre = (page) => page.evaluate(() => {
    const o = document.getElementById('overlay-ui-dialogue');
    if (!o || o.getClientRects().length === 0) return null;
    return {
        titre: (o.querySelector('.modal-titre') || {}).textContent || '',
        message: [...o.querySelectorAll('.modal-section p')].map((p) => p.textContent).join(' | '),
        boutons: [...o.querySelectorAll('.modal-actions button')].map((b) => b.textContent),
        focus: document.activeElement && o.contains(document.activeElement) ? document.activeElement.textContent : null
    };
});
const bouton = (page, texte) => page.locator('#overlay-ui-dialogue .modal-actions button', { hasText: texte });
const cliquerLeGeste = (page) => page.evaluate(() => document.querySelector('[data-action="effacerLucioleDeCetAppareil"]').click());
const attendreFenetre = (page, message) => expect.poll(async () => (await fenetre(page))?.message, { timeout: 10000 }).toBe(message);
const attendreSansFenetre = (page) => expect.poll(() => fenetre(page), { timeout: 10000 }).toBeNull();

async function jusquAEtape2(page) {
    await cliquerLeGeste(page);
    await attendreFenetre(page, ETAPE_1);
    await bouton(page, 'Je l\'ai déjà').click();
    await attendreFenetre(page, ETAPE_2);
}

async function attendreEtatDeLaPage(page, etat) {
    await page.waitForURL(/effacer\.html$/, { timeout: 15000 });
    await expect(page.locator('html')).toHaveAttribute('data-etat', etat, { timeout: 30000 });
}

// ---------------------------------------------------------------- les bancs
for (const mode of MODES) {
    test.describe('Effacer Luciole de cet appareil (' + mode + ')', () => {
        test('1 · parcours complet, « Je l\'ai déjà » : plus aucune base, 0 clé, et toujours rien 3 s plus tard', async ({ page }) => {
            const etat = brancher(page);
            await demarrer(page, mode);
            await attendreIntact(page);

            await cliquerLeGeste(page);
            await attendreFenetre(page, ETAPE_1);
            let f = await fenetre(page);
            expect(f.titre).toBe(TITRE);
            expect(f.boutons).toEqual(['Annuler', 'Télécharger mon codex', 'Je l\'ai déjà']);
            await bouton(page, 'Je l\'ai déjà').click();

            await attendreFenetre(page, ETAPE_2);
            f = await fenetre(page);
            expect(f.titre).toBe(TITRE);
            expect(f.boutons).toEqual(['Annuler', 'Effacer Luciole']);
            expect(f.focus).toBe('Annuler');   // le geste réflexe (Entrée) annule
            await bouton(page, 'Effacer Luciole').click();

            await attendreEtatDeLaPage(page, 'efface');
            await expect(page.locator('#etat-efface h1')).toHaveText('Luciole est effacée de ce navigateur');
            await expect(page.locator('#etat-efface')).toContainText(ETAPE_3);
            await expect(page.locator('#etat-efface')).toContainText('Tu peux fermer cet onglet.');
            await expect(page.locator('#etat-efface a')).toHaveCount(0);   // aucun lien vers Luciole : l'ouvrir recrée une base
            for (const autre of ['en-cours', 'echec', 'rien', 'autre-onglet']) await expect(page.locator('#etat-' + autre)).toBeHidden();

            expect(await stockage(page)).toEqual(VIDE);
            expect(await stockagePendant(page, 3000)).toEqual(VIDE);
            expect(etat.dialogues).toEqual([]);
            expect(etat.erreurs).toEqual([]);
        });

        test('2 · « Télécharger mon codex » : écrit, on passe à l\'étape 2 ; annulé, on revient à l\'étape 1 et rien n\'est effacé', async ({ page }) => {
            const etat = brancher(page);
            await demarrer(page, mode);
            await page.evaluate(() => {
                window.__annulerLeChoix = true;
                window.__ecritures = [];
                window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
                window.showSaveFilePicker = async ({ suggestedName }) => {
                    if (window.__annulerLeChoix) throw new DOMException('choix annulé', 'AbortError');
                    return { name: suggestedName, async createWritable() {
                        return { async write(blob) { window.__ecritures.push(blob.size); }, async close() {}, async abort() {} };
                    } };
                };
            });

            await cliquerLeGeste(page);
            await attendreFenetre(page, ETAPE_1);
            // La fenêtre de choix refermée sans fichier : retour à l'étape 1, rien d'écrit, rien d'effacé.
            await bouton(page, 'Télécharger mon codex').click();
            await attendreFenetre(page, ETAPE_1);
            expect(await page.evaluate(() => window.__ecritures.length)).toBe(0);
            expect(page.url()).toMatch(/index\.html$|\/$/);
            await attendreIntact(page);

            // Le fichier écrit : étape 2.
            await page.evaluate(() => { window.__annulerLeChoix = false; });
            await bouton(page, 'Télécharger mon codex').click();
            await attendreFenetre(page, ETAPE_2);
            expect(await page.evaluate(() => window.__ecritures.length)).toBe(1);
            expect(await page.evaluate(() => window.__ecritures[0])).toBeGreaterThan(100);

            // Et l'étape 2 annulée ne fait rien de plus.
            await bouton(page, 'Annuler').click();
            await attendreSansFenetre(page);
            await attendreIntact(page);
            expect(etat.dialogues).toEqual([]);
            expect(etat.erreurs).toEqual([]);
        });

        test('3 · « Annuler », Échap et clic dehors à chaque étape : données intactes', async ({ page }) => {
            const etat = brancher(page);
            await demarrer(page, mode);
            const dehors = () => page.locator('#overlay-ui-dialogue').click({ position: { x: 5, y: 5 } });

            // Étape 1 : les trois sorties.
            for (const sortir of [() => bouton(page, 'Annuler').click(), () => page.keyboard.press('Escape'), dehors]) {
                await cliquerLeGeste(page);
                await attendreFenetre(page, ETAPE_1);
                await sortir();
                await attendreSansFenetre(page);
            }
            // Étape 2 : les trois sorties, plus Entrée (le focus est sur « Annuler »).
            for (const sortir of [() => bouton(page, 'Annuler').click(), () => page.keyboard.press('Escape'), dehors, () => page.keyboard.press('Enter')]) {
                await jusquAEtape2(page);
                await sortir();
                await attendreSansFenetre(page);
            }
            // Rien ne part après coup : la page reste l'application, avec ses quatre bases, pendant la demi-seconde qui suit.
            expect((await stockagePendant(page, 500)).bases).toEqual([...BASES].sort());
            expect(page.url()).not.toMatch(/effacer\.html/);
            expect(await page.evaluate(() => sessionStorage.getItem('luciole_effacement_jeton'))).toBeNull();
            expect(await page.evaluate(() => window.effacementConfirmeEnCours === true)).toBe(false);
            await attendreIntact(page);
            expect(etat.dialogues).toEqual([]);
            expect(etat.erreurs).toEqual([]);
        });

        test('4 · codex pas à jour : aucune invite native au départ ; après une annulation, l\'invite habituelle est toujours là', async ({ page }) => {
            const etat = brancher(page);
            await demarrer(page, mode);
            // Un codex tenu et pas à jour (fictif), lu par l'application à son démarrage.
            await page.evaluate(async () => {
                window.db.setSync('_codex_etat', { actif: true, nom: 'codex-fictif-du-banc', derniereSauvegarde: '2026-12-01T10:00:00.000Z',
                    modificationsDepuis: '2026-12-02T10:00:00.000Z', manifeste: null, temoinFiable: true });
                await window.db.flush();
            });
            await page.reload();
            await attendreApplication(page);
            const inviteRetiendrait = () => page.evaluate(() => {
                const e = new Event('beforeunload', { cancelable: true });
                window.dispatchEvent(e);
                return e.defaultPrevented;
            });
            expect(await inviteRetiendrait()).toBe(true);   // le témoin : sans le geste, l'invite retient la page

            // Une annulation à l'étape 2 : l'invite habituelle revient telle quelle.
            await jusquAEtape2(page);
            await bouton(page, 'Annuler').click();
            await attendreSansFenetre(page);
            expect(await inviteRetiendrait()).toBe(true);

            // Le départ confirmé : aucune invite, la page part.
            await jusquAEtape2(page);
            await bouton(page, 'Effacer Luciole').click();
            await attendreEtatDeLaPage(page, 'efface');
            expect(etat.dialogues).toEqual([]);
            expect(await stockage(page)).toEqual(VIDE);
            expect(etat.erreurs).toEqual([]);
        });

        // 1.322 (1er janv. 2027) — un seul onglet à la fois (en tête de js/db.js) : deux onglets ne travaillent plus
        // ensemble. Les deux cas qui restent : l'autre onglet a CÉDÉ (il tourne encore, ses écritures par `db` sont
        // fermées, mais ses modules vivent), ou il ATTEND son tour (rien n'y a démarré).
        test('5 · l\'autre onglet a cédé et tente encore d\'écrire : il quitte l\'application, rien ne revient', async ({ context, page }) => {
            const etat = brancher(page);
            await demarrer(page, mode);
            // L'onglet qui cédera travaille : des écritures qui tomberaient pendant et après l'effacement.
            await page.evaluate(() => {
                sessionStorage.setItem('banc_effacer_session_du_second', 'présente');
                window.db.setSync('banc_effacer_ecriture_en_attente', { quand: Date.now() });
                window.__minuterie = setInterval(() => {
                    window.db.setSync('banc_effacer_ecriture_tardive', { quand: Date.now() });
                    localStorage.setItem('banc_effacer_locale_tardive', String(Date.now()));
                }, 150);
            });
            const second = await context.newPage();
            const etatSecond = brancher(second);
            await second.goto(adresse(mode));
            await second.locator('#ongletDejaOuvertContinuer').click();
            await attendreApplication(second);
            await expect(page.locator('#ongletDejaOuvert')).toBeVisible();

            await jusquAEtape2(second);
            await bouton(second, 'Effacer Luciole').click();
            await attendreEtatDeLaPage(second, 'efface');

            // L'onglet qui avait cédé a quitté l'application, sans effacer lui-même, et le dit.
            await attendreEtatDeLaPage(page, 'autre-onglet');
            await expect(page.locator('#etat-autre-onglet')).toContainText('Luciole a été effacée depuis un autre onglet.');
            await expect(page.locator('#etat-autre-onglet')).toContainText('Tu peux fermer celui-ci.');

            expect(await stockage(second)).toEqual(VIDE);
            expect(await stockage(page)).toEqual(VIDE);
            expect(await stockagePendant(second, 3000)).toEqual(VIDE);
            expect(await stockage(page)).toEqual(VIDE);
            expect(etat.dialogues.concat(etatSecond.dialogues)).toEqual([]);
            expect(etat.erreurs.concat(etatSecond.erreurs)).toEqual([]);
        });

        test('5 bis · un onglet qui attendait son tour ne démarre pas sur la base qui s\'efface : il quitte aussi', async ({ context, page }) => {
            const etat = brancher(page);
            await demarrer(page, mode);
            const second = await context.newPage();
            const etatSecond = brancher(second);
            await second.goto(adresse(mode));
            await expect(second.locator('#ongletDejaOuvert')).toBeVisible();

            await jusquAEtape2(page);
            await bouton(page, 'Effacer Luciole').click();
            await attendreEtatDeLaPage(page, 'efface');

            await attendreEtatDeLaPage(second, 'autre-onglet');
            await expect(second.locator('#etat-autre-onglet')).toContainText('Luciole a été effacée depuis un autre onglet.');
            expect(await stockage(page)).toEqual(VIDE);
            expect(await stockage(second)).toEqual(VIDE);
            expect(await stockagePendant(page, 3000)).toEqual(VIDE);
            expect(etat.dialogues.concat(etatSecond.dialogues)).toEqual([]);
            expect(etat.erreurs.concat(etatSecond.erreurs)).toEqual([]);
        });

        test('6 · `effacer.html` ouverte directement n\'efface rien ; rechargée après un effacement, aucune erreur', async ({ context, page }) => {
            const etat = brancher(page);
            await demarrer(page, mode);

            // Ouverte par son adresse, dans un autre onglet : rien n'est effacé.
            const directe = await context.newPage();
            const etatDirecte = brancher(directe);
            await directe.goto(adresse(mode, 'effacer.html'));
            await expect(directe.locator('html')).toHaveAttribute('data-etat', 'rien');
            await expect(directe.locator('#etat-rien h1')).toHaveText('Rien n\'a été effacé ici.');
            await expect(directe.locator('#etat-rien a')).toHaveText('Ouvrir Luciole');
            await expect(directe.locator('#etat-rien a')).toHaveAttribute('href', 'index.html');
            expect((await stockagePendant(directe, 1000)).bases).toEqual([...BASES].sort());
            await attendreIntact(page);
            // Un jeton forgé sans la forme attendue, ou trop vieux, n'efface rien non plus.
            for (const faux of ['oui', JSON.stringify({ jeton: 'court', quand: Date.now() }), JSON.stringify({ jeton: 'a'.repeat(32), quand: Date.now() - 120000 })]) {
                await directe.evaluate((v) => sessionStorage.setItem('luciole_effacement_jeton', v), faux);
                await directe.reload();
                await expect(directe.locator('html')).toHaveAttribute('data-etat', 'rien');
            }
            expect((await stockagePendant(directe, 500)).bases).toEqual([...BASES].sort());
            await attendreIntact(page);
            await directe.close();

            // Le vrai geste, puis la page rechargée : elle n'efface plus rien et ne lève aucune erreur.
            await jusquAEtape2(page);
            await bouton(page, 'Effacer Luciole').click();
            await attendreEtatDeLaPage(page, 'efface');
            await page.reload();
            await expect(page.locator('html')).toHaveAttribute('data-etat', 'rien');
            expect(await stockage(page)).toEqual(VIDE);
            expect(etat.erreurs.concat(etatDirecte.erreurs)).toEqual([]);
            expect(etat.dialogues).toEqual([]);
        });

        test('8 · une suppression bloquée (connexion tenue exprès) : l\'écran dit l\'échec, pas le succès', async ({ context, page }) => {
            test.setTimeout(90000);
            const etat = brancher(page);
            await demarrer(page, mode);
            // Un onglet qui n'est pas l'application (il n'écoute pas le canal) tient une connexion ouverte.
            const teneur = await context.newPage();
            await teneur.goto(adresse(mode, 'effacer.html'));
            await teneur.evaluate(() => new Promise((res, rej) => {
                const req = indexedDB.open('labo-codex-identite');
                req.onsuccess = () => { window.__tenue = req.result; res(); };
                req.onerror = () => rej(req.error);
            }));

            await jusquAEtape2(page);
            await bouton(page, 'Effacer Luciole').click();
            await attendreEtatDeLaPage(page, 'echec');
            await expect(page.locator('#etat-echec h1')).toHaveText('Luciole n\'a pas pu tout effacer.');
            await expect(page.locator('#etat-echec')).toContainText('Ferme ses autres onglets, puis réessaie.');
            await expect(page.locator('#etat-efface')).toBeHidden();
            expect((await stockage(page)).bases).toEqual(['labo-codex-identite']);

            // L'onglet fermé, « Réessayer » finit le travail.
            await teneur.close();
            await page.locator('#btn-reessayer').click();
            await expect(page.locator('html')).toHaveAttribute('data-etat', 'efface', { timeout: 30000 });
            expect(await stockage(page)).toEqual(VIDE);
            expect(etat.erreurs).toEqual([]);
        });

        test('9 · démo active : le vrai travail et la démo partent tous les deux', async ({ page }) => {
            const etat = brancher(page);
            await demarrer(page, mode);
            await page.evaluate(async () => { await window.activerModeDemo(); await window.db.flush(); });
            await page.waitForFunction(() => document.body.classList.contains('mode-demo'), null, { timeout: 30000 });
            const cles = await page.evaluate(async () => (await window.db.keys()).length);
            expect(cles).toBeGreaterThan(20);
            await attendreIntact(page);   // le vrai travail est toujours là, à côté de la démo

            await jusquAEtape2(page);
            await bouton(page, 'Effacer Luciole').click();
            await attendreEtatDeLaPage(page, 'efface');
            expect(await stockage(page)).toEqual(VIDE);
            expect(await stockagePendant(page, 3000)).toEqual(VIDE);
            expect(etat.dialogues).toEqual([]);
            expect(etat.erreurs).toEqual([]);
        });

        test('10 · rouvrir Luciole après : elle démarre à neuf, sans erreur de console', async ({ page }) => {
            const etat = brancher(page);
            await demarrer(page, mode);
            await jusquAEtape2(page);
            await bouton(page, 'Effacer Luciole').click();
            await attendreEtatDeLaPage(page, 'efface');
            expect(await stockage(page)).toEqual(VIDE);

            await page.goto(adresse(mode));
            await attendreApplication(page);
            expect(await page.evaluate(() => localStorage.getItem('banc_effacer_cle_locale'))).toBeNull();
            expect(await page.evaluate(async () => await window.db.get('banc_effacer_production_recue'))).toBeFalsy();
            expect(await page.evaluate(() => window.db.getSync('banc_effacer_reglage', null))).toBeNull();
            expect(await page.evaluate(() => document.body.classList.contains('mode-demo'))).toBe(false);
            expect(etat.erreurs).toEqual([]);
            expect(etat.dialogues).toEqual([]);
        });
    });
}

test.describe('Effacer Luciole de cet appareil (http seulement)', () => {
    test('7 · serveur coupé avant l\'étape 2 : message, données intactes', async ({ context, page }) => {
        const etat = brancher(page);
        await demarrer(page, 'http');
        await cliquerLeGeste(page);
        await attendreFenetre(page, ETAPE_1);
        await bouton(page, 'Je l\'ai déjà').click();
        await attendreFenetre(page, ETAPE_2);
        await context.setOffline(true);
        await bouton(page, 'Effacer Luciole').click();

        await attendreFenetre(page, SERVEUR_MUET);
        expect(page.url()).not.toMatch(/effacer\.html/);
        expect(await page.evaluate(() => sessionStorage.getItem('luciole_effacement_jeton'))).toBeNull();
        expect(await page.evaluate(() => window.effacementConfirmeEnCours === true)).toBe(false);
        await context.setOffline(false);
        await attendreIntact(page);
        expect(etat.dialogues).toEqual([]);
        expect(etat.erreurs).toEqual([]);
    });
});
