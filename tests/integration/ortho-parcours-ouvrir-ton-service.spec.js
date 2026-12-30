import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { avecJournal } from './harness/journal-d-echec.js';

// 2 déc. 2026 — ORTHOPÉDAGOGIE, LOT 3 : LE PARCOURS « OUVRIR TON SERVICE D'ORTHOPÉDAGOGIE »
//
// Rapport : plans de travail/RAPPORT-2026-12-02-ortho-parcours.md. Textes : TEXTES-2026-12-02-ortho-parcours.md.
//
// Essai 1 (joué à 1180 × 820, l'iPad couché, et à 1366 × 768, un portable Windows) : depuis un espace vide, une personne
// lance le parcours sur l'écran des trois questions et le suit jusqu'à relire un dossier, ses dix bulles l'une après
// l'autre. À CHAQUE bulle, et de nouveau quand un formulaire s'ouvre sous elle :
//   - elle tient dans l'écran, et rien n'y défile (aucun texte coupé par le filet du moteur) ;
//   - elle ne recouvre pas le contrôle qu'elle désigne (le contour du moteur, son halo compris) ;
//   - elle dit « clique sur », jamais « touche » ; ni tiret cadratin, ni virgule devant « et ».
// La première nomme le parcours et son temps, dit l'objectif et la phrase de la poignée ; chaque geste fait est confirmé
// au-dessus du titre suivant ; la dernière dit l'objectif atteint, n'offre que « Terminer » et ne suggère aucune suite.
// Le parcours ne démarre pas de lui-même, n'est pas au panneau « Assistance » et ne porte pas de numéro.
//
// Essai 2 : un service déjà créé, avec un processus, un dossier et une intervention. Le parcours, lancé du menu de la
// vue, dit son objectif, puis va droit à ce qui reste : aucune étape déjà faite ne le bloque. « Plus tard » le ferme,
// et il se relance.
//
// CE QUE CE BANC NE COUVRE PAS : Edge sous Windows. Il joue Chromium (le moteur d'Edge) sous Linux, à la taille d'un
// portable de 1366 × 768 : ni les polices de Windows, ni le zoom d'affichage de Windows (125 %, courant sur un portable),
// ni les barres de défilement classiques. WebKit se juge sur le Mac.
//
// Le drapeau des bancs (`navigator.webdriver`) est éteint, comme dans les bancs des lots 1 et 2. Élèves, besoin,
// intervention et processus fictifs. Break-test (2 déc. 2026) : journal au rapport.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i,
    /Failed to load resource/i, /CORS policy/i];
const CAPTURES = process.env.ORTHO_CAPTURES || '';
const TOTAL = 10;
let nCapture = 0;
const TITRE = 'Ouvrir ton service';   // ↻ 11 déc. 2026 (Grégoire, 8 h 31) : sans nommer une spécialité
const OBJECTIF = 'd\'ouvrir le dossier d\'un·e élève, d\'y inscrire une intervention, une séance et une observation, puis de le relire';

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    await page.clock.setFixedTime(new Date('2026-12-03T10:00:00'));
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

const vue = (page) => page.locator('#orthopedagogie-hote');
const bulle = (page) => page.locator('#parcours-bulle');

/** La bulle et ce qu'elle désigne, mesurés dans la page. */
function mesurer() {
    const b = document.getElementById('parcours-bulle');
    const m = window.ParcoursMoteur;
    const pl = m && m.actif() && m.placement ? m.placement() : null;
    if (!b || !pl) return null;
    const rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
    const br = rect(b);
    const c = pl.contour && pl.contour.isConnected ? rect(pl.contour) : null;
    const h = pl.halo || 0;
    const recouvre = c ? Math.max(0, Math.min(br.right, c.right + h) - Math.max(br.left, c.left - h)) * Math.max(0, Math.min(br.bottom, c.bottom + h) - Math.max(br.top, c.top - h)) : 0;
    return {
        signe: JSON.stringify([br, c, window.scrollY]),
        dehors: br.left < 0 || br.top < 0 || br.right > document.documentElement.clientWidth || br.bottom > window.innerHeight,
        // Le filet du moteur : un texte plus haut que sa boîte y défile. Aucune bulle de ce parcours ne doit y recourir.
        defile: [b, ...b.querySelectorAll('*')].filter((el) => el.scrollHeight - el.clientHeight > 2 && /auto|scroll/.test(getComputedStyle(el).overflowY))
            .map((el) => el.className + ' : ' + el.scrollHeight + ' > ' + el.clientHeight),
        contour: !!c,
        contourALEcran: !!c && c.bottom > 0 && c.top < window.innerHeight,
        recouvre: Math.round(recouvre),
        // Une flèche ne traverse ni le libellé d'un bouton ni un texte de la vue (retouches du 3 déc. 2026).
        traverse: (function () {
            const hote = document.getElementById('orthopedagogie-hote');
            if (!hote) return [];
            const textes = [];
            const marche = document.createTreeWalker(hote, NodeFilter.SHOW_TEXT);
            for (let n = marche.nextNode(); n; n = marche.nextNode()) {
                if (!n.nodeValue.trim() || !n.parentElement || n.parentElement.closest('[hidden]')) continue;
                const plage = document.createRange();
                plage.selectNodeContents(n);
                [...plage.getClientRects()].forEach((q) => { if (q.width > 1 && q.height > 1) textes.push({ q, mot: n.nodeValue.trim().slice(0, 40) }); });
            }
            const vus = new Set();
            [...document.querySelectorAll('#parcours-fleches path.parcours-fleche-trait')].forEach((trait) => {
                const long = trait.getTotalLength();
                for (let d = 0; d <= long; d += 3) {
                    const pt = trait.getPointAtLength(d);
                    textes.forEach((t) => { if (pt.x >= t.q.left && pt.x <= t.q.right && pt.y >= t.q.top && pt.y <= t.q.bottom) vus.add(t.mot); });
                }
            });
            return [...vus];
        })(),
        rang: (b.querySelector('.parcours-bulle-rang') || {}).textContent || '',
        titre: (b.querySelector('.parcours-bulle-titre') || {}).textContent || '',
        texte: b.innerText.replace(/[\u00a0\u202f]/g, ' '),
        boutons: [...b.querySelectorAll('.parcours-bulle-boutons button, .parcours-bulle-sortie')].filter((x) => x.offsetParent !== null).map((x) => x.textContent.trim()),
        // Le geste mis en valeur (gras, couleur) : un seul, celui à faire maintenant.
        enValeur: [...b.querySelectorAll('.parcours-bulle-ligne--geste:not(.est-faite) .parcours-bulle-ligne-texte')].map((x) => x.textContent.replace(/[\u00a0\u202f]/g, ' ').trim()),
        estompe: !!b.querySelector('.parcours-bulle-lignes--a-suivre'),
        aFaire: [...b.querySelectorAll('.parcours-bulle-ligne--a-faire:not(.est-faite), .parcours-bulle-ligne--geste:not(.est-faite)')].map((x) => x.textContent.trim()),
        coches: b.querySelectorAll('.parcours-bulle-ligne.est-faite').length,
        attente: b.classList.contains('est-en-attente')
    };
}

/** La bulle posée (deux mesures identiques de suite), puis ses règles de place. `contour` : elle désigne un contrôle. */
async function tientEtNeCouvrePas(page, contour, relue) {
    let avant = null, m = null;
    await expect.poll(async () => {
        m = await page.evaluate(mesurer);
        const pose = !!m && !m.attente && m.signe === avant;
        avant = m ? m.signe : null;
        return pose;
    }, { intervals: [300], timeout: 10000 }).toBe(true);
    if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, `${page.viewportSize().width}x${page.viewportSize().height}-${String(++nCapture).padStart(2, '0')}.png`) });
    expect.soft(m.dehors, `la bulle « ${m.titre} » sort de l'écran`).toBe(false);
    expect.soft(m.defile, `le texte de la bulle « ${m.titre} » défile`).toEqual([]);
    expect.soft(m.estompe, `le texte de la bulle « ${m.titre} » est estompé`).toBe(false);
    // Relue, la bulle n'exige rien : aucun geste en valeur, aucun geste à faire. Sinon, un seul en valeur.
    expect.soft(m.enValeur.length, `la bulle « ${m.titre} » met en valeur ${m.enValeur.length} gestes : ${m.enValeur.join(' | ')}`).toBe(relue ? 0 : 1);
    if (relue) expect.soft(m.aFaire, `la bulle relue « ${m.titre} » garde des gestes à faire`).toEqual([]);
    // Aucun bouton de bulle ne paraît en double (second essai du 3 déc. : deux « Continuer » à la bulle 4 relue).
    expect.soft(m.boutons.filter((x, k) => m.boutons.indexOf(x) !== k), `la bulle « ${m.titre} » montre un bouton en double`).toEqual([]);
    if (contour) {
        expect(m.contour, `la bulle « ${m.titre} » ne désigne aucun contrôle`).toBe(true);
        // #1357 : arrivé une fois, sans cause établie ; l'échec dit où était le contrôle et où la page avait défilé.
        await avecJournal(page, ['#orthopedagogie-hote'], async () => expect(m.contourALEcran, `le contrôle que désigne « ${m.titre} » est hors de l'écran`).toBe(true),
            async () => ({ mesure: m.signe }));
    }
    expect.soft(m.recouvre, `la bulle « ${m.titre} » recouvre le contrôle qu'elle désigne`).toBe(0);
    expect.soft(m.traverse, `une flèche de la bulle « ${m.titre} » traverse un texte`).toEqual([]);
    return m;
}

/** La bulle n est à l'écran, sous son titre ; ses règles de place et de mots. Rend sa mesure. */
async function bulleN(page, n, titre, o = {}) {
    await expect(bulle(page).locator('.parcours-bulle-rang')).toContainText(`${n} sur ${TOTAL}`);
    await expect(bulle(page).locator('.parcours-bulle-titre')).toHaveText(titre);
    const m = await tientEtNeCouvrePas(page, !!o.contour, !!o.relue);
    expect(m.texte).not.toMatch(/touche/i);
    expect(m.texte).not.toContain('—');
    expect(m.texte).not.toMatch(/, et /);
    expect(m.texte).not.toMatch(/"/);
    if (o.confirme) await expect(bulle(page).locator('.parcours-bulle-confirme')).toHaveText(o.confirme);
    else if (o.confirme === '') await expect(bulle(page).locator('.parcours-bulle-confirme')).toBeHidden();
    if (CAPTURES) await page.screenshot({ path: path.join(CAPTURES, `${o.cas || 'cas'}-bulle-${String(n).padStart(2, '0')}.png`) });
    return m;
}

/** Le service créé par ses trois questions (les gestes des rapports des lots 1 et 2). */
async function repondreAuxTroisQuestions(page) {
    await page.locator('#rencontres-dateDebut').fill('2026-08-24');
    await page.locator('#rencontres-dateFin').fill('2026-12-18');
    await page.locator('#rencontres-nomService').fill('Aide en français (fictif)');
    await page.locator('#rencontres-eleves').fill('Zoé Tremblay-Fictif\n2612345 ; Inventé ; Yan');
}

/** L'exemple vit dans la bulle seulement : le champ est vide, sans texte grisé. */
async function sansTexteGrise(page, champ) {
    await expect(page.locator(champ)).toHaveValue('');
    expect(await page.locator(champ).getAttribute('placeholder')).toBeNull();
}

const RETOUR = 'Revenir à l\'étape en cours';
const etatDuService = (page) => page.evaluate(() => JSON.stringify(window.db.getSync('dossiersService', null)));

/**
 * RELIRE une étape par la liste (« n sur 10 ») : sa bulle entière, ses gestes cochés, rien d'exigé, aucun formulaire
 * ouvert, un seul bouton (le retour à l'étape en cours, à côté de « Plus tard »). Rend sa mesure.
 */
async function relire(page, n, titre, coches, o = {}) {
    await bulle(page).locator('#parcours-bulle-rang').click();
    await bulle(page).locator('.parcours-bulle-etape').nth(n - 1).click();
    const m = await bulleN(page, n, titre, { ...o, relue: true, confirme: '' });
    expect(m.texte).toContain('Tu relis cette étape : rien n\'est à refaire.');
    expect(m.coches, `gestes cochés de la bulle relue « ${titre} »`).toBe(coches);
    expect(m.boutons).toEqual([RETOUR, 'Plus tard']);
    expect(m.contour).toBe(false);
    await expect(page.locator('.ortho-page')).toHaveAttribute('data-ortho-formulaire', '');
    return m;
}

async function versLesTroisQuestions(page) {
    await expect(page.locator('#aud')).toBeVisible();   // ↻ 30 déc. 2026 (accueil unique) : un espace vide s'ouvre sur l'accueil et sa démarche
    await page.locator('#entete-menu-bouton').click();
    await page.locator('#menu-ortho-vue').click();
    await expect(page.locator('#rencontres-nomService')).toBeVisible();
}

for (const cas of [{ nom: '1180 × 820 (iPad couché)', width: 1180, height: 820 }, { nom: '1366 × 768 (portable Windows)', width: 1366, height: 768 },
    // Retouches du 3 déc. 2026 : sur l'iPad couché, les barres du navigateur laissent environ 690 px de haut (la bulle
    // « L'échelle » y coupait son texte, que 820 px ne montrait pas) ; un portable de 1366 × 768 au zoom de 125 %.
    { nom: '1180 × 690 (iPad couché, barres du navigateur)', width: 1180, height: 690 }, { nom: '1093 × 614 (portable Windows à 125 %)', width: 1093, height: 614 }]) {
    test.describe(`Parcours de l'orthopédagogie — ${cas.nom}`, () => {
        test.use({ viewport: { width: cas.width, height: cas.height } });

        test('depuis un espace vide : dix bulles, du service créé au dossier relu ; chacune tient dans l\'écran et ne recouvre pas ce qu\'elle désigne', async ({ page }) => {
            test.setTimeout(120000);
            const erreurs = await ouvrir(page);
            const o = { cas: String(cas.width) };
            await versLesTroisQuestions(page);

            // Il ne démarre pas de lui-même ; il n'est ni au panneau « Assistance », ni numéroté.
            expect(await page.evaluate(() => window.ParcoursMoteur.actif())).toBe(false);
            expect(await page.evaluate(() => window.Assistance.identiteDe('orthopedagogie'))).toBeNull();
            await expect(page.locator('#ortho-offre-parcours')).toBeVisible();

            // 1. L'entrée : le nom du parcours et son temps, la phrase de la poignée, l'objectif.
            await page.locator('#ortho-offre-parcours').getByRole('button', { name: 'Commencer le parcours' }).click();
            let m = await bulleN(page, 1, 'Ton service', { ...o, confirme: '' });
            await expect(bulle(page).locator('.parcours-bulle-identite')).toHaveText(`${TITRE} · Nous faisons`);
            expect(m.texte).not.toMatch(/Parcours \d/);
            expect(m.texte).toContain('Tu peux déplacer cette bulle par sa poignée et faire défiler la page pour mieux voir.');
            expect(m.texte).toContain(`À la fin de ce parcours, tu seras en mesure ${OBJECTIF}.`);
            expect(m.texte).toContain('Un service réunit les élèves que tu suis. Leurs dossiers y restent d\'un trimestre à l\'autre.');
            await bulle(page).getByRole('button', { name: 'Continuer' }).click();

            // 2. Les trois questions : le bouton n'est désigné qu'une fois les élèves écrits.
            m = await bulleN(page, 2, 'Trois choses', o);
            expect(m.contour).toBe(false);
            expect(m.texte).toContain('Donne les trois choses qu\'il demande.');
            expect(m.texte).not.toMatch(/question/i);
            // Le geste mis en valeur est celui à faire maintenant : le premier champ, puis le suivant, puis le bouton.
            expect(m.enValeur).toEqual(['Donne le début et la fin de ton trimestre']);
            await page.locator('#rencontres-dateDebut').fill('2026-08-24');
            await page.locator('#rencontres-dateFin').fill('2026-12-18');
            await expect(bulle(page).locator('.parcours-bulle-ligne--geste:not(.est-faite)')).toHaveText('Écris le nom de ton service');
            await repondreAuxTroisQuestions(page);
            m = await tientEtNeCouvrePas(page, true);
            expect(m.enValeur).toEqual(['Clique sur « Créer mon service »']);
            expect(m.texte).toContain('Clique sur « Créer mon service »');
            await page.locator('[data-action="creerMonService"]').click();
            await expect(page.locator('body')).toHaveClass(/vue-ortho/);

            // 3. Un processus : la vue passe d'elle-même à « Réglages du service », écran « Processus » (↻ lot 3, 7 déc. 2026).
            m = await bulleN(page, 3, 'Un processus', { ...o, contour: true, confirme: 'C\'est fait : ton service est créé.' });
            expect(m.texte).toContain('Tu es à l\'onglet « Réglages du service », dans la section « Processus »');
            await expect(page.locator('#ortho-sous-navigation [aria-current="page"]')).toHaveText('Processus');
            expect(m.enValeur).toEqual(['Clique sur « Ajouter un processus »']);
            await vue(page).getByRole('button', { name: 'Ajouter un processus' }).click();
            m = await tientEtNeCouvrePas(page, true);
            expect(m.enValeur).toEqual(['Écris le nom du processus, par exemple « Réviser son texte »']);
            await sansTexteGrise(page, '#ortho-processus-nom');
            await vue(page).locator('#ortho-processus-nom').fill('Réviser son texte');
            m = await tientEtNeCouvrePas(page, true);
            expect(m.enValeur).toEqual(['Clique sur « Enregistrer le processus »']);
            await vue(page).getByRole('button', { name: 'Enregistrer le processus' }).click();

            // 4. L'échelle : une explication, « Continuer » dans la bulle. ↻ Lot 3 (7 déc. 2026) : sur son propre écran, où la
            // vue passe d'elle-même.
            m = await bulleN(page, 4, 'L\'échelle', { ...o, confirme: 'C\'est fait : ton processus est enregistré.' });
            expect(m.texte).toContain('Tu es à l\'onglet « Réglages du service », dans la section « Échelle »');
            await expect(page.locator('#ortho-sous-navigation [aria-current="page"]')).toHaveText('Échelle');
            expect(m.boutons).toContain('Continuer');
            await bulle(page).getByRole('button', { name: 'Continuer' }).click();

            // 5. Un dossier : la vue revient d'elle-même à « Dossiers ».
            m = await bulleN(page, 5, 'Un dossier', { ...o, contour: true });
            expect(m.texte).toContain('Tu es à l\'onglet « Dossiers », dans la section « Élèves sans dossier »');

            // LA RELECTURE, depuis la bulle 5 : la 1, la 3 et la 4 se relisent, puis un bouton ramène à la 5. Rien n'est écrit.
            const avantRelecture = await etatDuService(page);
            m = await relire(page, 1, 'Ton service', 0, o);
            expect(m.texte).toContain(`À la fin de ce parcours, tu seras en mesure ${OBJECTIF}.`);
            m = await relire(page, 3, 'Un processus', 3, o);
            // Ses deux temps à la suite : la notion et le bouton qui ouvre le formulaire, puis le champ et l'enregistrement.
            expect(m.texte).toContain('Un processus est ce que tu suis chez l\'élève au fil du temps');
            expect(m.texte).toContain('Clique sur « Ajouter un processus »');
            expect(m.texte).toContain('Écris le nom du processus, par exemple « Réviser son texte »');
            expect(m.texte).toContain('Clique sur « Enregistrer le processus »');
            expect(m.texte).toContain('Tu es à l\'onglet « Réglages du service », dans la section « Processus »');
            m = await relire(page, 4, 'L\'échelle', 0, o);
            expect(m.texte).toContain('Aucun niveau ne devient une note.');
            await bulle(page).getByRole('button', { name: RETOUR }).click();
            m = await bulleN(page, 5, 'Un dossier', { ...o, contour: true });
            expect(await etatDuService(page)).toBe(avantRelecture);
            await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).getByRole('button', { name: 'Ouvrir le dossier' }).click();

            // 6. Une intervention : l'épisode de service s'est ouvert avec le dossier.
            m = await bulleN(page, 6, 'Une intervention', { ...o, contour: true, confirme: 'C\'est fait : le dossier est ouvert.' });
            expect(m.texte).toContain('à la section « Épisode de service en cours »');
            expect(m.texte).toContain('Il s\'est ouvert avec le dossier.');
            await vue(page).getByRole('button', { name: 'Ajouter une intervention' }).click();
            m = await tientEtNeCouvrePas(page, true);
            expect(m.texte).toContain('Tu es dans le formulaire « Nouvelle intervention ».');
            expect(m.enValeur).toEqual(['Écris le nom de l\'intervention, par exemple « Relecture ciblée des accords »']);
            expect(m.texte).toContain('Écris le besoin auquel elle répond, par exemple « Repérer ses erreurs d\'accord sans aide »');
            await sansTexteGrise(page, '#ortho-intervention-nom');
            await sansTexteGrise(page, '#ortho-intervention-besoin');
            await vue(page).locator('#ortho-intervention-nom').fill('Atelier de relecture guidée (fictif)');
            await vue(page).locator('#ortho-intervention-besoin').fill('Relire son texte sans aide (besoin fictif).');
            await tientEtNeCouvrePas(page, true);
            await vue(page).getByRole('button', { name: 'Ajouter l\'intervention' }).click();

            // 7. Une séance, rattachée à l'intervention.
            m = await bulleN(page, 7, 'Une séance', { ...o, contour: true, confirme: 'C\'est fait : l\'intervention est ajoutée.' });
            // 1.291, lot B (M18) : une séance se corrige ou se retire (1.290) ; en services adaptés, la bulle dit « élève ».
            expect(m.texte).toContain('Une séance est un moment de travail avec l\'élève.');
            expect(m.texte).toContain('Une erreur ? Tu pourras corriger la séance ou la retirer : retirée, elle reste au dossier, barrée. Tu peux la reprendre.');
            await vue(page).getByRole('button', { name: 'Inscrire une séance' }).click();
            m = await tientEtNeCouvrePas(page, true);
            expect(m.texte).toContain('Écris ce qui s\'est fait, par exemple « Appliquer des stratégies de relecture ciblée sur un paragraphe »');
            await sansTexteGrise(page, '#ortho-seance-description');
            await vue(page).locator('#ortho-seance-intervention').selectOption({ label: 'Atelier de relecture guidée (fictif)' });
            await vue(page).locator('#ortho-seance-description').fill('Relecture d\'un paragraphe écrit la semaine passée.');
            await tientEtNeCouvrePas(page, true);
            await vue(page).getByRole('button', { name: 'Inscrire la séance' }).click();

            // 8. Une observation : un processus, un niveau.
            await bulleN(page, 8, 'Une observation', { ...o, contour: true, confirme: 'C\'est fait : la séance est inscrite.' });
            await vue(page).getByRole('button', { name: 'Inscrire une observation dans cette séance' }).click();
            m = await tientEtNeCouvrePas(page, true);
            expect(m.texte).toContain('Tu peux écrire une remarque, par exemple « Identifie mieux les verbes ».');
            expect(m.enValeur).toEqual(['Choisis un processus']);
            await sansTexteGrise(page, '#ortho-observation-remarque');
            await vue(page).locator('#ortho-observation-processus').selectOption({ label: 'Réviser son texte' });
            await vue(page).locator('#ortho-observation-niveau').selectOption({ label: 'Acquis' });
            await tientEtNeCouvrePas(page, true);
            await vue(page).getByRole('button', { name: 'Inscrire l\'observation' }).click();

            // 9. Les traces.
            m = await bulleN(page, 9, 'Les traces', { ...o, contour: true, confirme: 'C\'est fait : l\'observation est inscrite.' });
            expect(m.texte).toContain('Tu es dans la section « Processus »');
            expect(m.texte).toContain('Clique sur « 1 trace »');
            await vue(page).locator('details.ortho-traces > summary').click();

            // 10. La fin : l'objectif atteint, « Terminer » seul, aucune suite.
            m = await bulleN(page, 10, 'Ton dossier, relu', { ...o, confirme: 'C\'est fait : la trace est ouverte.' });
            expect(m.texte).toContain(`Objectif atteint : tu es en mesure ${OBJECTIF}.`);
            // 1.291, lot B (M16, validé par Grégoire le 23 déc. 2026) : où trouver la suite, en services adaptés.
            expect(m.texte).toContain('Pour la suite : le bilan se prépare depuis le dossier et tes codes d\'observation se règlent sous « Réglages du service », à « Codes ».');
            expect(m.texte).not.toMatch(/Rencontres ponctuelles|étudiant·e/);
            expect(m.texte).toContain('Pour revoir une étape, clique sur « 10 sur 10 ».');
            expect(m.texte).not.toMatch(/choisis la suite|Suite suggérée|Voir le parcours/);
            expect(m.boutons).toEqual(['Terminer']);
            // LA RELECTURE, depuis la bulle 10 : la 6 montre ses deux temps, sans rouvrir le formulaire ni quitter le dossier.
            const avantRelecture10 = await etatDuService(page);
            m = await relire(page, 6, 'Une intervention', 4, o);
            expect(m.texte).toContain('Une intervention est ce que tu mets en place pour répondre à un besoin de l\'élève.');
            expect(m.texte).toContain('Clique sur « Ajouter une intervention »');
            expect(m.texte).toContain('Écris le nom de l\'intervention, par exemple « Relecture ciblée des accords »');
            expect(m.texte).toContain('Clique sur « Ajouter l\'intervention »');
            await expect(page.locator('.ortho-page')).toHaveAttribute('data-ortho-ecran', 'dossier');
            // Relue depuis un dossier ouvert, une étape d'un autre onglet ne le referme pas : sa bulle se lit sans sa section.
            m = await relire(page, 3, 'Un processus', 3, o);
            expect(m.texte).not.toContain('Tu es à l\'onglet');
            await expect(page.locator('.ortho-page')).toHaveAttribute('data-ortho-ecran', 'dossier');
            await bulle(page).getByRole('button', { name: RETOUR }).click();
            m = await bulleN(page, 10, 'Ton dossier, relu', o);
            expect(m.boutons).toEqual(['Terminer']);
            expect(await etatDuService(page)).toBe(avantRelecture10);
            await bulle(page).getByRole('button', { name: 'Terminer' }).click();
            await expect(bulle(page)).toHaveCount(0);

            // Ce que la personne a fait est au dossier ; rien n'a été écrit pour le parcours lui-même.
            const service = await page.evaluate(() => Object.values(window.db.getSync('dossiersService', null).services)[0]);
            expect(service.dossiers).toHaveLength(1);
            expect(service.dossiers[0].episodes[0].interventions).toHaveLength(1);
            expect(service.dossiers[0].episodes[0].seances[0].interventionId).toBe(service.dossiers[0].episodes[0].interventions[0].id);
            expect(service.observations).toHaveLength(1);
            expect(await page.evaluate(() => JSON.stringify(window.Assistance.etatDe('orthopedagogie')))).not.toMatch(/fait|en-cours/);
            expect(erreurs).toEqual([]);
        });
    });
}

test.describe('Parcours de l\'orthopédagogie — un service déjà créé', () => {
    test.use({ viewport: { width: 1366, height: 768 } });

    test('lancé du menu de la vue : l\'objectif, puis droit à ce qui reste ; « Plus tard » le ferme, il se relance', async ({ page }) => {
        test.setTimeout(120000);
        const erreurs = await ouvrir(page);
        // Le service, un processus, le dossier de Zoé et une intervention : sans le parcours.
        await versLesTroisQuestions(page);
        await repondreAuxTroisQuestions(page);
        await page.locator('[data-action="creerMonService"]').click();
        await expect(page.locator('body')).toHaveClass(/vue-ortho/);
        await page.locator('#ortho-navigation').getByRole('button', { name: 'Réglages du service' }).click();
        await vue(page).getByRole('button', { name: 'Ajouter un processus' }).click();
        await vue(page).locator('#ortho-processus-nom').fill('Réviser son texte');
        await vue(page).getByRole('button', { name: 'Enregistrer le processus' }).click();
        await page.locator('#ortho-navigation').getByRole('button', { name: 'Dossiers', exact: true }).click();
        await vue(page).locator('#ortho-eleves-sans-dossier .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).getByRole('button', { name: 'Ouvrir le dossier' }).click();
        await vue(page).getByRole('button', { name: 'Ajouter une intervention' }).click();
        await vue(page).locator('#ortho-intervention-nom').fill('Atelier de relecture guidée (fictif)');
        await vue(page).locator('#ortho-intervention-besoin').fill('Relire son texte sans aide (besoin fictif).');
        await vue(page).getByRole('button', { name: 'Ajouter l\'intervention' }).click();
        await expect(vue(page).locator('.ortho-succes')).toHaveText('Intervention ajoutée.');
        expect(await page.evaluate(() => window.ParcoursMoteur.actif())).toBe(false);

        // ↻ Lot 3 (7 déc. 2026) : la ligne « Parcours guidé » est retirée ; « Assistance », dans la vue, n'offre que ce parcours.
        const lancerDuMenu = async () => {
            await page.locator('#entete-menu-bouton').click();
            await page.locator('#btn-assistance-menu').click();
            const panneau = page.locator('#panneau-assistance');
            await expect(panneau.locator('.assistance-parcours-item')).toHaveCount(1);
            await expect(panneau.locator('.assistance-parcours-titre')).toHaveText(TITRE);
            await expect(panneau.locator('#assistance-a-venir')).toHaveCount(0);
            await panneau.getByRole('button', { name: 'Commencer' }).click();
        };

        // Lancé depuis le dossier ouvert : la première bulle dit l'objectif et que le service existe.
        await lancerDuMenu();
        let m = await bulleN(page, 1, 'Ton service', { confirme: '' });
        expect(m.texte).toContain(`À la fin de ce parcours, tu seras en mesure ${OBJECTIF}.`);
        expect(m.texte).toContain('Le tien existe déjà : le parcours reprend à ce qui reste à faire.');
        await bulle(page).getByRole('button', { name: 'Continuer' }).click();

        // Le service et le processus existent : droit à « Un dossier », sans confirmation (rien n'a été fait dans ce passage).
        m = await bulleN(page, 5, 'Un dossier', { contour: true, confirme: '' });
        await vue(page).locator('#ortho-dossiers-ouverts .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).getByRole('button', { name: 'Relire le dossier' }).click();

        // L'intervention existe : droit à « Une séance ».
        m = await bulleN(page, 7, 'Une séance', { contour: true, confirme: '' });

        // « Plus tard » ferme la bulle et arrête le moteur.
        await bulle(page).getByRole('button', { name: 'Plus tard' }).click();
        await expect(bulle(page)).toHaveCount(0);
        expect(await page.evaluate(() => window.ParcoursMoteur.actif())).toBe(false);

        // Relancé : de nouveau l'objectif, puis « Un dossier », puis « Une séance ».
        await lancerDuMenu();
        await bulleN(page, 1, 'Ton service', {});
        await bulle(page).getByRole('button', { name: 'Continuer' }).click();
        await bulleN(page, 5, 'Un dossier', { contour: true });
        await vue(page).locator('#ortho-dossiers-ouverts .ortho-ligne', { hasText: 'Zoé Tremblay-Fictif' }).getByRole('button', { name: 'Relire le dossier' }).click();
        await bulleN(page, 7, 'Une séance', { contour: true });
        await vue(page).getByRole('button', { name: 'Inscrire une séance' }).click();
        await vue(page).locator('#ortho-seance-intervention').selectOption({ label: 'Atelier de relecture guidée (fictif)' });
        await vue(page).locator('#ortho-seance-description').fill('Relecture d\'un paragraphe écrit la semaine passée.');
        await vue(page).getByRole('button', { name: 'Inscrire la séance' }).click();
        // Une étape faite dans ce passage est confirmée.
        await bulleN(page, 8, 'Une observation', { contour: true, confirme: 'C\'est fait : la séance est inscrite.' });

        // La vue quittée, le parcours se ferme de lui-même.
        await page.locator('#entete-menu-bouton').click();
        // Le menu ouvert passe devant la bulle (arrêt de l'assemblage de la 1.268.0, WebKit, 1366 × 768) : au centre de
        // « Vue étendue », c'est bien la ligne du menu qui reçoit le toucher, pas la bulle restée ouverte.
        await expect(bulle(page)).toHaveCount(1);
        expect(await page.locator('#menu-ortho-etendue').evaluate(el => {
            const r = el.getBoundingClientRect();
            const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return el.contains(dessus);
        })).toBe(true);
        await page.locator('#menu-ortho-etendue').click();
        await expect(page.locator('body')).not.toHaveClass(/vue-ortho/);
        await expect(bulle(page)).toHaveCount(0);
        expect(erreurs).toEqual([]);
    });
});
