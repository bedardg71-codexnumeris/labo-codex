// Tableau blanc, lot C2-b (28 déc. 2026) — REMETTRE UN TABLEAU MODÈLE À UN COLLÈGUE, sur la vraie page : « Exporter pour
// partager », le fichier `.luciole` téléchargé, puis « Importer » sur un AUTRE appareil (un second profil vide).
//
// Tous les fichiers et tous les noms du banc sont FICTIFS. Les refus un à un (contenu, médias, octets) sont jugés en
// Vitest (tests/unit/tableau-blanc-partage.test.js) ; ici, ceux qui demandent la vraie signature ou le vrai décodage.
// PAS jugé ici : Safari, l'iPad, la feuille de partage d'iPadOS. Break-tests : dits au rapport du lot.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { fichiersEnBaseSousWebkit } from './harness/fichiers-en-base-webkit.js';

const JSZip = createRequire(import.meta.url)('../../libs/jszip.min.js');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const PHOTO = readFileSync(path.join(__dirname, '..', 'fixtures', 'tableau-blanc-images', 'photo-paysage.jpg'));

test.use({ viewport: { width: 1180, height: 820 } });

const FENETRE = '#modalBibliothequeTableaux';
const ESPACE = {
    trimestres: [{ id: 'h2027', nom: 'Hiver 2027', session: 'H', annee: '2027', actif: true }],
    trimestreActif: 'h2027',
    cours: [{ id: 'C1', codeCours: '601-101', nomCours: 'Cours du banc' }],
    h2027_groupesCours: [{ id: 'GC_A', coursId: 'C1', groupeNum: '00001', trimestreId: 'h2027', actif: true }]
};
const MOT = 'Écris <b>gras</b> & <script>';

async function appareil(page) {
    page.setDefaultTimeout(20000);
    page.erreurs = [];
    page.on('pageerror', (e) => page.erreurs.push(String(e)));
    await fichiersEnBaseSousWebkit(page);
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async (d) => { Object.keys(d).forEach((k) => db.setSync(k, d[k])); await db.flush(); }, ESPACE);
    await page.reload();
    await attendreApplication(page);
    await page.evaluate(() => { if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex(); afficherSection('animation'); });
}

/** Un modèle à une photo, un trait et un texte, gardé par le code du produit. */
async function semerUnModele(page, nom = 'La cellule') {
    return page.evaluate(async ({ b64, nom, mot }) => {
        const T = window.TableauBlancTableaux, B = window.TableauBlancBibliotheque;
        const blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/jpeg' });
        const prete = await window.TableauBlancImages.reduire(blob);
        const image = await T.inscrireImage('h2027', prete.blob, { largeur: prete.largeur, hauteur: prete.hauteur });
        const contenu = { version: 1, objets: [
            { id: 'i1', k: 'image', img: image.id, x: 40, y: 40, l: 500, r: prete.hauteur / prete.largeur },
            { id: 't1', k: 'trait', o: 'stylo', c: '#cc0000', e: 6, p: [60, 500, 50, 300, 540, 60, 520, 500, 50] },
            { id: 'x1', k: 'texte', x: 60, y: 560, text: mot, fontSize: 24, color: '#000000' }] };
        const tableau = await T.creer('h2027', { groupeActif: null, contenu, nom, fond: 'quadrille' });
        const vue = await B.dessinerVue(contenu, 'quadrille', (id) => travauxStockage.recupererBlob(id));
        const m = await B.garder({ trimestreId: 'h2027', id: tableau.id }, { nom, vue });
        await db.flush();
        return { id: m.id, image: image.id };
    }, { b64: PHOTO.toString('base64'), nom, mot: MOT });
}

async function ouvrirBibliotheque(page) {
    await page.evaluate(() => window.tableauBlancBibliotheque.ouvrir());
    await expect(page.locator(FENETRE)).toBeVisible();
}

/** « Exporter pour partager » par le menu de la rangée ; rend les octets du fichier et son nom. */
async function exporter(page, id) {
    await ouvrirBibliotheque(page);
    await page.locator(FENETRE + ' [data-action="TableauBlancPartage.exporter"][data-param="' + id + '"]').evaluate((b) => b.click());
    const fenetre = page.locator('#modalPartageExport');
    await expect(fenetre).toBeVisible();
    const texte = await fenetre.innerText();
    const [d] = await Promise.all([page.waitForEvent('download'), fenetre.locator('[data-decision="exporter"]').click()]);
    return { octets: readFileSync(await d.path()), nom: d.suggestedFilename(), texte };
}

const choisirLeFichier = (page, octets) => page.locator('#partage-fichier-import').setInputFiles({ name: 'tableau.luciole', mimeType: '', buffer: octets });

const etat = (page) => page.evaluate(async () => {
    const fiches = db.getSync('bibliothequeTableaux', []) || [];
    const contenus = {}, fichiers = {};
    for (const f of fiches) contenus[f.id] = await db.get('bibliothequeTableau_' + f.id, null);
    for (const f of db.getSync('imagesTableauxBibliotheque', []) || []) { const b = await travauxStockage.recupererBlob(f.id); fichiers[f.id] = b ? b.type : null; }
    return { fiches, contenus, fichiers, magasin: (await travauxStockage.listerIds?.()) ?? null, partages: db.keysSync().filter((k) => /^partage_/.test(k) && (db.getSync(k, []) || []).length) };
});

async function refaire(octets, changer) {
    const zip = await JSZip.loadAsync(octets);
    await changer(zip);
    return zip.generateAsync({ type: 'nodebuffer' });
}

test('⭐ aller-retour entre deux appareils : le tableau, sa photo et ses mots arrivent dans la bibliothèque, avec le nom de qui l\'a partagé', async ({ page, browser }) => {
    test.slow();   // deux appareils : le double de chargements
    await appareil(page);
    const { id, image } = await semerUnModele(page);
    const envoi = await exporter(page, id);
    expect(envoi.nom).toMatch(/^tableau.*\.luciole$/);
    expect(envoi.texte).toContain('contenant le tableau « La cellule »');
    expect(envoi.texte).toContain('Ce tableau porte une image');
    expect(envoi.texte).toContain('le droit de partager ces images');
    const zip = await JSZip.loadAsync(envoi.octets);
    expect(Object.keys(zip.files).filter((n) => !n.endsWith('/')).sort()).toEqual(['medias/img1.jpg', 'package.json']);
    const pkg = JSON.parse(await zip.file('package.json').async('string'));
    expect(JSON.stringify(pkg), 'aucun id de fichier local').not.toContain(image);

    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
    const autre = await ctx.newPage();
    await appareil(autre);
    await ouvrirBibliotheque(autre);
    await choisirLeFichier(autre, envoi.octets);
    const previz = autre.locator('#modalPartagePreviz');
    await expect(previz).toContainText('Tableau « La cellule », partagé par');
    await expect(previz).toContainText('1 tableau, 1 image');
    await expect(previz).toContainText('Elle entre dans ta bibliothèque de tableaux');
    expect((await etat(autre)).fiches, 'rien n\'est écrit avant l\'accord').toEqual([]);
    await previz.locator('[data-decision="importer"]').click();
    await expect(autre.locator(FENETRE + ' #listeTableauxModeles')).toContainText('La cellule');
    await expect(autre.locator(FENETRE + ' #listeTableauxModeles')).toContainText('par ' + pkg.manifest.auteur.nom);
    await expect(autre.locator(FENETRE + ' .biblio2-rangee:not([data-groupe]) img.tableau-biblio-vue')).toHaveAttribute('src', /^data:image\/jpeg/);

    const la = await etat(autre);
    const m = la.fiches[0];
    expect(m).toMatchObject({ source: 'collegue', fond: 'quadrille', inspireDe: { idOriginal: id } });
    expect(la.contenus[m.id].objets.map((o) => o.k)).toEqual(['image', 'trait', 'texte']);
    expect(la.contenus[m.id].objets[2].text, 'le texte arrive tel quel').toBe(MOT);
    expect(la.contenus[m.id].objets[0].img).toBe(m.images[0]);
    expect(Object.keys(la.fichiers).sort()).toEqual([...m.images, m.vue].sort());
    expect(Object.values(la.fichiers)).toEqual(['image/jpeg', 'image/jpeg']);
    expect(la.partages, 'rien dans les collections de « Partagés »').toEqual([]);

    // Le modèle reçu s'utilise, et sa photo se peint.
    await autre.locator(FENETRE + ' .biblio2-rangee:not([data-groupe]) [data-action="tableauBlancBibliotheque.utiliser"]').click();
    await expect.poll(() => autre.evaluate(() => {
        const t = window.modelisation.tableauOuvert();
        const i = t && t.moteur.mesurer().images;
        return i ? [i.decodees, i.absentes] : null;
    })).toEqual([1, 0]);

    // Reçu de nouveau : la fenêtre le dit, et le modèle est remplacé, pas doublé.
    await ouvrirBibliotheque(autre);
    await choisirLeFichier(autre, envoi.octets);
    await expect(previz).toContainText('Tu as déjà importé ce package');
    await previz.locator('[data-decision="importer"]').click();
    await expect.poll(async () => (await etat(autre)).fiches[0].vue).not.toBe(m.vue);
    const fin = await etat(autre);
    expect(fin.fiches.map((f) => f.id)).toEqual([m.id]);
    expect(Object.keys(fin.fichiers).length).toBe(2);
    expect(page.erreurs.concat(autre.erreurs)).toEqual([]);
    await ctx.close();
});

test('⭐ un fichier retouché est refusé et n\'écrit rien : image changée, contenu changé, image retirée ; « Annuler » non plus', async ({ page }) => {
    await appareil(page);
    const { id } = await semerUnModele(page);
    const { octets } = await exporter(page, id);
    const avant = JSON.stringify(await etat(page));
    const cas = [
        [/changée après la création/, async (z) => { const o = await z.file('medias/img1.jpg').async('uint8array'); o[o.length - 20] ^= 0xFF; z.file('medias/img1.jpg', o); }],
        [/manque dans le fichier/, async (z) => { z.remove('medias/img1.jpg'); }],
        [/altéré après sa création/, async (z) => { z.file('package.json', (await z.file('package.json').async('string')).replace('La cellule', 'La cellula')); }]
    ];
    for (const [mots, changer] of cas) {
        await choisirLeFichier(page, await refaire(octets, changer));
        await expect(page.locator('#modalPartageRejet')).toContainText(mots);
        await page.locator('#modalPartageRejet button').click();
        await expect(page.locator('#modalPartageRejet')).toHaveCount(0);
        expect(JSON.stringify(await etat(page)), String(mots)).toBe(avant);
    }
    await choisirLeFichier(page, octets);
    await page.locator('#modalPartagePreviz [data-decision="annuler"]').click();
    expect(JSON.stringify(await etat(page))).toBe(avant);
});

test('⭐ signé en règle par quelqu\'un de malveillant : une image qui n\'en est pas une et un JPEG sans image dedans sont refusés', async ({ page }) => {
    await appareil(page);
    const fabriquer = (sorte) => page.evaluate(async (sorte) => {
        const P = window.TableauBlancPartage;
        const o = sorte === 'svg' ? new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>window.pirate=1</script></svg>') : new Uint8Array([0xFF, 0xD8, 0xFF, 0xC0, 0, 11, 8, 0, 100, 0, 100, 1, 1, 0x11, 0, 0xFF, 0xD9]);
        const d = P.dimensionsJpeg(o) || { largeur: 100, hauteur: 100 };
        const medias = [{ descripteur: { id: 'img1', nom: 'medias/img1.jpg', type: 'image/jpeg', taille: o.length, largeur: Math.min(d.largeur, 2000), hauteur: Math.min(d.hauteur, 2000), sha256: await P.empreinte(o) }, blob: new Blob([o]) }];
        const entite = { id: 'TM_X', nom: 'Piège', fond: 'vierge', contenu: { version: 1, objets: [{ id: 'i', k: 'image', img: 'img1', x: 0, y: 0, l: 100, r: 1 }] } };
        const pkg = await window.partageFormat.construirePackageSigne(entite, { type: 'tableau', medias, identiteAuteur: 'Personne Fictive' });
        const promesse = window.partageImport.importerFichier(new File([await window.partageExport.genererLcz(pkg, medias)], 'x.luciole'));
        const bouton = await new Promise((r) => { const t = setInterval(() => { const b = document.querySelector('#modalPartageRejet button'); if (b) { clearInterval(t); r(b); } }, 50); });
        const texte = document.getElementById('modalPartageRejet').textContent;
        bouton.click();
        return { issue: await promesse, texte, pirate: window.pirate };
    }, sorte);
    const svg = await fabriquer('svg');
    expect(svg.issue.statut).toBe('rejete_medias');
    expect(svg.texte).toContain('n’en est pas une');
    expect(svg.pirate).toBeUndefined();
    expect((await fabriquer('vide')).issue.statut).toBe('rejete_medias');
    const la = await etat(page);
    expect([la.fiches, la.fichiers]).toEqual([[], {}]);
});

test('en démo, l\'import d\'un tableau est refusé avec sa raison ; un tableau trop lourd est refusé avant toute fenêtre', async ({ page }) => {
    await appareil(page);
    const { id } = await semerUnModele(page);
    const { octets } = await exporter(page, id);
    const avant = JSON.stringify(await etat(page));
    await page.evaluate(() => { window.obtenirTrimestreIdVrai = window.obtenirTrimestreId; window.obtenirTrimestreId = () => 'demo'; });
    await choisirLeFichier(page, octets);
    await expect(page.locator('#modalPartageRejet')).toContainText('En démo, rien n’entre dans ta bibliothèque');
    await page.locator('#modalPartageRejet button').click();
    await page.evaluate(() => { window.obtenirTrimestreId = window.obtenirTrimestreIdVrai; window.partageSchemas.LIMITES.tailleMaxPackageOctets = 20000; });
    expect(await page.evaluate((id) => window.TableauBlancPartage.exporter(id), id)).toBe(false);
    await expect(page.getByText('Ce tableau pèse').first()).toBeVisible();
    await expect(page.locator('#modalPartageExport')).toHaveCount(0);
    expect(JSON.stringify(await etat(page))).toBe(avant);
});
