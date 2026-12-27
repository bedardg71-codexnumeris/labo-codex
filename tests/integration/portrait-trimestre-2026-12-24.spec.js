import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import * as F from '../fixtures/portrait-fictif.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// =======================================================================
// PORTRAIT DE FIN DE TRIMESTRE, LOT 2 (24 déc. 2026) — PRODUIRE LE PORTRAIT DU GROUPE, DANS LE NAVIGATEUR
// =======================================================================
//
// Le contenu est jugé par tests/unit/portrait-trimestre.test.js. Ce banc juge le GESTE, sur la vraie page, la
// vraie base et les vrais lecteurs (Réserve, anonymisation, objet suivi, tampons, codes), et RELIT LE PDF
// téléchargé, page par page. Deux endroits : Labo › Bilan › « Portrait du groupe » (le trimestre ouvert) et
// la fenêtre « Clore » (un trimestre qu'on a quitté). Tout est fictif (tests/fixtures/portrait-fictif.js).
//
// EXEMPLES=<dossier> : dépose aussi un PDF par famille de pratique, et des captures (CAPTURES=<dossier>).

const EXEMPLES = process.env.EXEMPLES || '';
const CAPTURES = process.env.CAPTURES || '';
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i, /net::ERR_FAILED/i];

async function capturer(cible, nom) {
    if (CAPTURES) await cible.screenshot({ path: path.join(CAPTURES, nom + '.png') });
}

/** Une page neuve, une base vide, puis le trimestre fictif. `actif` : le trimestre ouvert. */
async function monter(page, { variante = 'cumulative', sans, actif = F.ACTIF, plus } = {}) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder('console.error: ' + m.text()); });
    page.on('pageerror', (e) => garder('pageerror: ' + e.message));
    page.setDefaultTimeout(15000);
    await page.setViewportSize({ width: Number(process.env.LARGEUR) || 1180, height: 900 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
    await page.reload();
    await attendreApplication(page);
    // Le rappel de copie de sécurité de l'application peut s'ouvrir après une écriture : il n'est pas le sujet de ce banc.
    await page.addStyleTag({ content: '#overlay-backup-reminder { display: none !important; }' });
    const cles = Object.assign(F.clesEnBase(variante, sans), plus || {});
    cles.trimestres = cles.trimestres.map((t) => Object.assign({}, t, { actif: t.id === actif }));
    cles.trimestreActif = actif;
    await page.evaluate(async (c) => { for (const k of Object.keys(c)) await db.set(k, c[k]); }, cles);
    return erreurs;
}

/** Le texte d'un PDF enregistré, relu par le lecteur de l'application (pdf.js), page par page. */
async function texteDuPdf(page, chemin) {
    const octets = Array.from(fs.readFileSync(chemin));
    return page.evaluate(async (o) => {
        const doc = await pdfjsLib.getDocument({ data: new Uint8Array(o), isEvalSupported: false }).promise;
        let texte = '';
        for (let i = 1; i <= doc.numPages; i++) {
            const contenu = await (await doc.getPage(i)).getTextContent();
            texte += contenu.items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join('') + '\n';
        }
        return { pages: doc.numPages, texte };
    }, octets);
}

/** Clique « Produire le portrait » (ou la suite de la relecture), dit « Il y est », et rend le PDF relu. */
async function produire(page, bouton, nomDeSortie) {
    const telechargement = page.waitForEvent('download');
    await bouton.click();
    const fichier = await telechargement;
    const chemin = test.info().outputPath(nomDeSortie || 'portrait.pdf');
    await fichier.saveAs(chemin);
    const dialogue = page.locator('#overlay-ui-dialogue');
    await expect(dialogue).toContainText('Téléchargement lancé');
    await dialogue.locator('button', { hasText: 'Il y est' }).click();
    return Object.assign({ nom: fichier.suggestedFilename(), chemin }, await texteDuPdf(page, chemin));
}

function fuites(texte) {
    const trouves = [];
    F.DAS.forEach((da) => { if (texte.includes(da)) trouves.push(da); });
    F.NOMS.forEach((n) => { if (new RegExp('(^|[^\\p{L}])' + n + '(?![\\p{L}])', 'u').test(texte)) trouves.push(n); });
    return trouves;
}

async function ouvrirLaboBilan(page) {
    await page.evaluate(() => {
        window.afficherSection('labo');
        window.afficherSousSection('labo-bilan');
    });
    await page.locator('.bilan-nav-btn', { hasText: 'Portrait du groupe' }).click();
    await page.locator('#portrait-zone .portrait').waitFor();
    return page.locator('#portrait-zone');
}

test.describe('Portrait, lot 2 — Labo › Bilan › « Portrait du groupe »', () => {
    test('⭐ le champ s\'écrit à la sortie, la relecture s\'offre, le PDF du groupe ne nomme personne et ne lit que son groupe', async ({ page }) => {
        // Le trimestre du portrait est le trimestre OUVERT ; « rose » sans majuscule est un passage douteux du bilan.
        const erreurs = await monter(page, { actif: F.T, plus: {
            [F.T + '_portraitGroupe_gc_' + F.GC1]: { version: 1, retenu: F.RETENU + '\nLa rose de Ronsard a plu.', dateModification: '2031-12-19T10:00:00.000Z' }
        } });
        const zone = await ouvrirLaboBilan(page);
        await expect(zone.locator('.portrait-titre')).toHaveText('Le portrait du groupe');
        await expect(zone.locator('.portrait-intro')).toContainText('Un PDF par groupe-cours, qui se lit sans Luciole');
        await expect(zone.locator('[data-portrait="avertissement"]')).toHaveText('Si tu remets ce portrait à quelqu\u2019un d\u2019autre : dans un petit groupe, un résultat peut laisser deviner de qui il s\u2019agit.');

        const groupes = zone.locator('[data-portrait-groupe]');
        await expect(groupes).toHaveCount(2);
        const g1 = zone.locator('[data-portrait-groupe="' + F.GC1 + '"]');
        const g2 = zone.locator('[data-portrait-groupe="' + F.GC2 + '"]');
        await expect(g1.locator('label.portrait-etiquette')).toHaveText('Ce que je retiens de ce groupe (facultatif)');
        await expect(g1.locator('textarea')).toHaveValue(/Un groupe curieux/);
        await expect(g2.locator('textarea')).toHaveValue('');
        // La case : cochée d'office quand il y a des commentaires ; absente quand il n'y en a pas.
        await expect(g1.locator('label.portrait-case')).toHaveText('Inclure les commentaires des élèves');
        await expect(g1.locator('input[type="checkbox"]')).toBeChecked();
        await expect(g2.locator('input[type="checkbox"]')).toHaveCount(0);
        await capturer(zone, 'portrait-labo-bilan');

        // Le champ du second groupe : écrit à la sortie du champ, dans SA clé, dite par le témoin.
        await g2.locator('textarea').fill('Deux élèves, un groupe très autonome.');
        expect(await page.evaluate((k) => db.getSync(k, null), F.T + '_portraitGroupe_gc_' + F.GC2)).toBe(null);
        await g2.locator('textarea').blur();
        expect(await page.evaluate((k) => db.getSync(k, null), F.T + '_portraitGroupe_gc_' + F.GC2))
            .toMatchObject({ version: 1, retenu: 'Deux élèves, un groupe très autonome.' });

        // Produire : un passage douteux paraîtrait (« rose »), il se relit d'abord. Rien n'est téléchargé avant.
        await g1.locator('[data-portrait="produire"]').click();
        const passages = g1.locator('.cloture-passage');
        // Deux passages : la fleur (sans majuscule, laissée) et le prénom (remplacé, mais c'est aussi un mot courant).
        await expect(passages).toHaveCount(2);
        await capturer(g1, 'portrait-relecture');
        await passages.filter({ has: page.locator('mark', { hasText: /^rose$/ }) }).locator('select').selectOption('original');
        await passages.filter({ has: page.locator('mark', { hasText: /^Rose$/ }) }).locator('select').selectOption('remplace');
        const pdf = await produire(page, g1.locator('[data-portrait="continuer"]'));

        expect(pdf.nom).toMatch(/^portrait-601-101-mq-gr-00001-a2031-\d{4}-\d{2}-\d{2}\.pdf$/);
        await expect(g1.locator('[data-portrait="etat"]')).toHaveText('Portrait enregistré : ' + pdf.nom);
        const t = pdf.texte;
        // Les cinq parties, dans l'ordre.
        const rangs = ['Ta configuration', 'Les résultats du groupe', 'Tes rétroactions', 'L\u2019appréciation des élèves', 'Ton bilan'].map((titre) => t.indexOf(titre));
        expect(rangs.every((r) => r > 0)).toBe(true);
        expect(rangs.slice().sort((a, b) => a - b)).toEqual(rangs);
        expect(t).toContain('Groupe 00001 \u00b7 Automne 2031 \u00b7 6 élèves');
        expect(t).toContain('Cumulative : Cumul pondéré de toutes les évaluations, sans reprise.');
        // Les notes livrées de CE groupe, la note null à part ; les critères par la règle de l'application.
        expect(t).toMatch(/Sous 60\s%\s+1\n/);
        expect(t).toMatch(/80 à 89\s%\s+3\n/);
        expect(t).toContain('Aucune note livrée : 1 élève');
        expect(t).toMatch(/Structure 4 2 0 0\n/);
        expect(t).toMatch(/Français écrit 2 2 2 0\n/);
        // Les rétroactions : le tampon lié porte son critère, l'autre non ; le code porte le critère de son sous-critère.
        expect(t).toMatch(/12\. Accord du participe passé : Vérifie l’auxiliaire\. Code 8 3 Français écrit\n/);
        expect(t).toMatch(/Bravo : Beau passage\. Tampon 3 3 –\n/);
        expect(t).toMatch(/Plan à revoir : Annonce ton plan dès l’introduction\. Tampon 3 2 Structure\n/);
        // L'appréciation et ses commentaires ; l'emoji que la police ne sait pas écrire.
        expect(t).toContain('% en accord');
        expect(t).toContain('Merci pour le cours [emoji] c’était clair.');
        // Le bilan : « rose » laissé (le choix de la relecture), le prénom remplacé.
        expect(t).toContain('La rose de Ronsard a plu.');
        expect(t).toMatch(/a beaucoup progressé en structure après la mi-session\./);
        // Personne n'est nommé ; rien de l'autre groupe ni de l'autre trimestre ; pas de nom d'enseignante (SP1).
        expect(fuites(t)).toEqual([]);
        expect(t).not.toContain(F.TEMOIN_ACTIF);
        expect(t).not.toContain(F.TEMOIN_AUTRE_GROUPE);
        expect(t).not.toContain('Deux élèves, un groupe très autonome.');
        expect(t).toMatch(/Page 1 \/ \d/);

        // La case décochée : le portrait se refait sans les commentaires. Le passage se relit de nouveau.
        await g1.locator('input[type="checkbox"]').uncheck();
        await g1.locator('[data-portrait="produire"]').click();
        const sans = await produire(page, g1.locator('[data-portrait="continuer"]'), 'portrait-sans-commentaires.pdf');
        expect(sans.texte).toContain('% en accord');
        expect(sans.texte).not.toContain('Commentaires');
        expect(sans.texte).not.toContain('[emoji]');

        // Produire n'a rien écrit : le portrait n'est rangé nulle part.
        expect(await page.evaluate(() => db.keysSync().filter((k) => /portrait/i.test(k)).sort()))
            .toEqual([F.T + '_portraitGroupe_gc_' + F.GC1, F.T + '_portraitGroupe_gc_' + F.GC2, F.ACTIF + '_portraitGroupe_gc_GC_H1'].sort());
        expect(erreurs).toEqual([]);
    });

    test('« Il n\'y est pas » : le portrait n\'est pas compté comme enregistré ; un groupe sans passage douteux se produit d\'un clic', async ({ page }) => {
        const erreurs = await monter(page, { actif: F.T });
        const zone = await ouvrirLaboBilan(page);
        const g2 = zone.locator('[data-portrait-groupe="' + F.GC2 + '"]');
        const telechargement = page.waitForEvent('download');
        await g2.locator('[data-portrait="produire"]').click();
        await telechargement;
        await page.locator('#overlay-ui-dialogue button', { hasText: 'Il n\'y est pas' }).click();
        await expect(g2.locator('[data-portrait="etat"]')).toHaveText('Le portrait n\u2019est pas compté comme enregistré. Tu peux le produire de nouveau.');
        // De nouveau : cette fois il y est. Le portrait du groupe 00002 ne porte que ses deux élèves.
        const pdf = await produire(page, g2.locator('[data-portrait="produire"]'));
        expect(pdf.texte).toContain('Groupe 00002 \u00b7 Automne 2031 \u00b7 2 élèves');
        // Ses rétroactions à lui : le tampon lié posé une fois, le code posé deux fois, sur une copie.
        expect(pdf.texte).toMatch(/Plan à revoir : Annonce ton plan dès l’introduction\. Tampon 1 1 Structure\n/);
        expect(pdf.texte).not.toContain('Un groupe curieux');
        expect(fuites(pdf.texte)).toEqual([]);
        expect(erreurs).toEqual([]);
    });

    // Noms de tiers (25 déc. 2026, PR 296) : « Prénom Nom » inconnu, dans un commentaire d'élève et dans « Ce que je retiens ».
    test('un nom de tiers se relit avant le portrait ; le PDF suit le choix, passage par passage', async ({ page }) => {
        const TIERS = 'Zacharie Ouellet';
        const appr = F.appreciation(F.GC1);
        appr.commentaires.textes = appr.commentaires.textes.concat(['Merci à ' + TIERS + ' du centre d\u2019aide.']);
        const erreurs = await monter(page, { actif: F.T, plus: {
            [F.T + '_appreciationEnseignement_gc_' + F.GC1]: appr,
            [F.T + '_portraitGroupe_gc_' + F.GC1]: { version: 1, retenu: 'Bravo à ' + TIERS + ' pour l\u2019atelier.', dateModification: '2031-12-19T10:00:00.000Z' }
        } });
        const zone = await ouvrirLaboBilan(page);
        const g1 = zone.locator('[data-portrait-groupe="' + F.GC1 + '"]');
        await g1.locator('[data-portrait="produire"]').click();
        const passages = g1.locator('.cloture-passage').filter({ has: page.locator('mark', { hasText: TIERS }) });
        await expect(passages).toHaveCount(2);
        await expect(passages.first().locator('label')).toHaveText('Ces mots ressemblent au nom d\'une personne que Luciole ne connaît pas. Si c\'en est une, retire-les.');
        // Laissé par défaut. Le commentaire : retiré ; « Ce que je retiens » : laissé.
        await expect(passages.nth(0).locator('select')).toHaveValue('original');
        const duCommentaire = passages.filter({ hasText: 'du centre' });
        const duBilan = passages.filter({ hasText: 'atelier' });
        await duCommentaire.locator('select').selectOption('masque');
        await capturer(g1, 'portrait-relecture-tiers');
        const pdf = await produire(page, g1.locator('[data-portrait="continuer"]'), 'portrait-tiers.pdf');
        expect(pdf.texte).toContain('Merci à [retiré] du centre d\u2019aide.');
        expect(pdf.texte).toContain('Bravo à ' + TIERS + ' pour l\u2019atelier.');
        // Rien n'est changé en base : le commentaire gardé à l'import porte encore le nom.
        expect(await page.evaluate((k) => db.getSync(k, null).commentaires.textes.slice(-1)[0], F.T + '_appreciationEnseignement_gc_' + F.GC1)).toContain(TIERS);

        // Sans les commentaires : seul le passage du bilan se relit ; retiré, il l'est dans le PDF.
        await g1.locator('input[type="checkbox"]').uncheck();
        await g1.locator('[data-portrait="produire"]').click();
        await expect(g1.locator('.cloture-passage')).toHaveCount(1);
        await g1.locator('.cloture-passage select').selectOption('masque');
        const sans = await produire(page, g1.locator('[data-portrait="continuer"]'), 'portrait-tiers-sans.pdf');
        expect(sans.texte).toContain('Bravo à [retiré] pour l\u2019atelier.');
        expect(sans.texte).not.toContain(TIERS);
        expect(await duBilan.count()).toBe(0);
        expect(erreurs).toEqual([]);
    });

    for (const variante of F.VARIANTES) {
        test('pratique ' + variante + ' : le portrait se produit et ne nomme personne', async ({ page }) => {
            const erreurs = await monter(page, { variante, actif: F.T });
            const zone = await ouvrirLaboBilan(page);
            const pdf = await produire(page, zone.locator('[data-portrait-groupe="' + F.GC1 + '"] [data-portrait="produire"]'), 'portrait-' + variante + '.pdf');
            const attendu = {
                cumulative: 'Cumulative : ', hybride: 'Hybride : ', standards: 'Par standards : ', specifications: 'Par spécifications : '
            }[variante];
            expect(pdf.texte).toContain(attendu);
            if (variante === 'standards') {
                expect(pdf.texte).toContain('Où en sont les élèves, cible par cible');
                expect(pdf.texte).toMatch(/Analyser un texte littéraire 4 2 0 0\n/);
            } else {
                expect(pdf.texte).toContain('Où en sont les élèves, critère par critère');
            }
            expect(fuites(pdf.texte)).toEqual([]);
            expect(pdf.texte).not.toContain(F.TEMOIN_ACTIF);
            if (EXEMPLES) fs.copyFileSync(pdf.chemin, path.join(EXEMPLES, 'portrait-exemple-' + variante + '.pdf'));
            expect(erreurs).toEqual([]);
        });
    }
});

test.describe('Portrait, lot 2 — la fenêtre « Clore »', () => {
    async function ouvrirClore(page, options) {
        const erreurs = await monter(page, options);
        await page.evaluate(() => ouvrirBibliothequeTrimestreV2());
        await expect(page.locator('#modalBibliothequeTrimestres')).toBeVisible();
        await page.locator('#modalBibliothequeTrimestres [data-action="confirmerArchivage"][data-param="' + F.T + '"]').dispatchEvent('click');
        const fenetre = page.locator('#overlay-cloture-trimestre');
        await expect(fenetre).toBeVisible();
        return { fenetre, erreurs };
    }

    test('⭐ une étape facultative après le fichier : le portrait porte les notes CONFIRMÉES dans la fenêtre, et « Clore » ne l\'attend pas', async ({ page }) => {
        // Un trimestre qu'on a quitté, sans notes livrées en base : c'est la fenêtre qui les confirme.
        const { fenetre, erreurs } = await ouvrirClore(page, { sans: { notes: true }, plus: {
            [F.T + '_indicesCP']: Object.fromEntries(Object.entries(F.NOTES_LIVREES).filter(([, v]) => v.note !== null).map(([da, v]) => [da, { actuel: { C: 100, P: v.note } }]))
        } });
        const etape = fenetre.locator('[data-etape="portrait"]');
        await expect(etape.locator('.cloture-etape-titre')).toHaveText('3. Le portrait du groupe');
        await expect(fenetre.locator('[data-etape="2"] .cloture-etape-titre')).toHaveText('4. Les services adaptés et la mesure d\'aide sont effacés');
        // Avant les notes : les lignes ne s'offrent pas.
        await expect(etape.locator('[data-portrait-groupe]')).toHaveCount(2);
        await expect(etape.locator('[data-portrait="produire"]').first()).toBeHidden();
        await expect(etape.locator('.cloture-attente')).toHaveText('Confirme d\'abord les notes : le portrait les porte.');

        // Les notes : Rose passe de 72 à 91 dans la fenêtre. La base ne reçoit la liste qu'à « Clore ».
        await fenetre.locator('input[data-cloture-note-da="2031001"]').fill('91');
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        await expect(fenetre.locator('[data-cloture-note="notes-confirmees"]')).toContainText('Notes confirmées : 8 élèves');
        expect(await page.evaluate((k) => db.getSync(k, null), F.T + '_notesLivrees')).toBe(null);
        await expect(etape.locator('.cloture-attente')).toBeHidden();
        // Dans la fenêtre : pas de champ « Ce que je retiens » (il vit dans Labo › Bilan), la case et le bouton.
        const g1 = etape.locator('[data-portrait-groupe="' + F.GC1 + '"]');
        await expect(g1.locator('textarea')).toHaveCount(0);
        await expect(g1.locator('input[type="checkbox"]')).toBeChecked();
        await expect(etape.locator('[data-portrait="avertissement"]')).toBeVisible();
        await capturer(fenetre.locator('.modal-cloture'), 'portrait-fenetre-clore');

        const pdf = await produire(page, g1.locator('[data-portrait="produire"]'));
        // 57, 80, 88, 89, 91 : la note confirmée (91) est dans « 90 à 100 % », plus dans « 70 à 79 % ».
        expect(pdf.texte).toMatch(/70 à 79\s%\s+0\n/);
        expect(pdf.texte).toMatch(/90 à 100\s%\s+1\n/);
        expect(pdf.texte).toContain('Aucune note livrée : 1 élève');
        expect(pdf.texte).toContain('Groupe 00001 \u00b7 Automne 2031 \u00b7 6 élèves');
        expect(fuites(pdf.texte)).toEqual([]);
        expect(pdf.texte).not.toContain(F.TEMOIN_ACTIF);
        await expect(g1.locator('[data-portrait="etat"]')).toContainText('Portrait enregistré : portrait-601-101-mq-gr-00001-a2031-');
        // Produire le portrait n'a rien écrit et n'a pas clos.
        expect(await page.evaluate((k) => db.getSync(k, null), F.T + '_notesLivrees')).toBe(null);

        // « Clore » n'attend pas le portrait du second groupe : il attend le fichier, comme avant.
        const clore = fenetre.locator('[data-cloture="clore"]');
        await expect(clore).toBeDisabled();
        await fenetre.locator('[data-cloture="refuser"]').click();
        await expect(clore).toBeEnabled();
        await clore.click();
        await expect(fenetre).toHaveCount(0);
        const base = await page.evaluate((T) => ({ archive: !!(db.getSync('trimestres', []).find((t) => t.id === T) || {}).archive, notes: db.getSync(T + '_notesLivrees', null) }), F.T);
        expect(base.archive).toBe(true);
        expect(base.notes['2031001']).toEqual({ note: 91, retenue: true });
        expect(erreurs).toEqual([]);
    });

    test('après le fichier anonymisé enregistré, le portrait reprend sa relecture : le passage n\'est pas redemandé', async ({ page }) => {
        const { fenetre, erreurs } = await ouvrirClore(page, { plus: {
            [F.T + '_portraitGroupe_gc_' + F.GC1]: { version: 1, retenu: 'La rose de Ronsard a plu. Rose a progressé.', dateModification: '2031-12-19T10:00:00.000Z' }
        } });
        await fenetre.locator('[data-cloture="confirmer-notes"]').click();
        await fenetre.locator('#cloture-pseudonyme').fill('Harfang du Nord');
        await fenetre.locator('[data-cloture="preparer"]').click();
        const laFleur = fenetre.locator('[data-etape="1"] .cloture-passage').filter({ has: page.locator('mark', { hasText: /^rose$/ }) });
        await expect(laFleur).toHaveCount(1);
        await laFleur.locator('select').selectOption('masque');
        const telechargement = page.waitForEvent('download');
        await fenetre.locator('[data-cloture="enregistrer"]').click();
        await telechargement;
        await page.locator('#overlay-ui-dialogue button', { hasText: 'Il y est' }).click();
        await expect(fenetre.locator('.cloture-etat')).toContainText('Fichier enregistré');

        const g1 = fenetre.locator('[data-etape="portrait"] [data-portrait-groupe="' + F.GC1 + '"]');
        const pdf = await produire(page, g1.locator('[data-portrait="produire"]'));
        await expect(g1.locator('.cloture-passage')).toHaveCount(0);
        // Le mot retiré à la relecture du fichier est retiré du portrait aussi ; le pseudonyme n'y est pas.
        expect(pdf.texte).toContain('de Ronsard a plu.');
        expect(pdf.texte).not.toMatch(/La rose de Ronsard/);
        expect(pdf.texte).not.toContain('Harfang');
        expect(fuites(pdf.texte)).toEqual([]);
        expect(erreurs).toEqual([]);
    });
});
