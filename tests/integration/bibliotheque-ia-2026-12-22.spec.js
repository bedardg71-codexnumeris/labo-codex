import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { versLEtape } from './harness/etapes.js';
import { lireRegistre } from '../../scripts/skills-finaux.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racine, 'index.html');
/** Le nom de chaque skill fourni, lu au registre : il change le jour où un texte final renommé est posé (`--poser`). */
const FOURNIS = lireRegistre(racine);
const LIBELLES = { pratique: 'Pratique', echelle: 'Échelle', grille: 'Grille', cartouche: 'Cartouche', carte: 'Carte', consignes: 'Consignes', 'plan-de-cours': 'Plan de cours' };
const nomDe = (section) => FOURNIS.find((f) => f.section === section).nom;
const NOM = { pratique: nomDe('pratique'), echelle: nomDe('echelle'), grille: nomDe('grille'), cartouche: nomDe('cartouche'), consignes: nomDe('consignes'), plan: nomDe('plan-de-cours') };

// 22 déc. 2026 — LA BIBLIOTHÈQUE IA dans l'application réelle (consigne « bibliothèque IA », 1.284). L'unitaire
// (sentinelle-bibliotheque-ia) juge les textes, la lecture d'un fichier reçu, les réglages et les deux gestes un à un ;
// ici, l'écran : l'onglet « Skills IA », la fenêtre à deux colonnes, garder une copie, la modifier, l'exporter et la
// réimporter (aperçu, section), et les zones de section qui suivent la case et l'étoile. Ce banc reprend aussi ceux de
// la zone de Pratiques (PR 186, 21 déc.), dont le module est généralisé ici. Les références sont les copies de
// js/skills/textes-finaux/ (voir l'unitaire pour la raison).
const reference = (nom) => readFileSync(path.join(racine, 'js', 'skills', 'textes-finaux', nom));
const refPratique = reference(`${NOM.pratique}.md`);
const refGrille = reference(`${NOM.grille}.md`);

async function ouvrir(page, sousSection) {
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && window.BibliothequeIA && window.SkillsIA
        && typeof window.afficherSection === 'function', null, { timeout: 20000 });
    await page.evaluate((ss) => {
        window.afficherSection('conception');
        window.afficherSousSection(ss);
    }, sousSection);
}

const dernierMot = (page) => page.locator('.notification-succes').last();
const bibliotheque = (page) => page.evaluate(() => window.SkillsIA.lireBibliotheque());

async function lireZip(telechargement) {
    return JSZip.loadAsync(readFileSync(await telechargement.path()));
}

test.describe('Bibliothèque IA · l\'onglet et la page « Skills IA »', () => {
    test('l\'onglet est le dernier de Conception, et la page a le cadre des autres bibliothèques', async ({ page }) => {
        await page.setViewportSize({ width: 1180, height: 820 });
        await ouvrir(page, 'conception-skills-ia');
        const onglets = page.locator('.sous-navigation button, .sous-navigation a').filter({ hasText: /\S/ });
        await expect(onglets.last()).toHaveText('Skills IA');
        await expect(page.locator('#conception-skills-ia .btn-consulter-bibliotheque')).toHaveText('Consulter la bibliothèque');
        await expect(page.locator('#accueilSkillsIA')).toBeVisible();
        await expect(page.locator('#ficheSkillIA')).toBeHidden();
        // Le menu : les fournis, dans l'ordre de la chaîne ; pas encore de groupe « Dans ta bibliothèque ».
        await expect(page.locator('#menuSkillsIA optgroup')).toHaveAttribute('label', 'Fournis par Luciole');
        await expect(page.locator('#menuSkillsIA optgroup option')).toHaveText(FOURNIS.map((f) => LIBELLES[f.section] + ' : ' + f.nom));
        expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    });

    test('la fiche d\'un skill fourni : ses lignes, son texte en lecture seule, égal à la référence', async ({ page }) => {
        await ouvrir(page, 'conception-skills-ia');
        await page.selectOption('#menuSkillsIA', NOM.grille);
        const fiche = page.locator('#ficheSkillIA');
        await expect(fiche.locator('.fiche-skill-ia-nom')).toHaveText(NOM.grille);
        await expect(fiche.locator('.fiche-skill-ia-origine')).toHaveText('Fourni par Luciole');
        await expect(fiche.locator('dt')).toHaveText(['Section', 'Version', 'À quoi il sert', 'Reçoit', 'Remet', 'S\'importe dans']);
        await expect(fiche.locator('dd').first()).toHaveText('Grille');
        await expect(fiche.locator('dd').nth(1)).toHaveText(await page.evaluate((n) => window.SkillsIA.versionDuTexte(window.SkillsIA.trouver(n, []).texte), NOM.grille));   // 31 déc. : la version, pour voir qu'une copie installée ailleurs est ancienne
        await expect(fiche.locator('textarea')).toHaveCount(0);
        const texte = await fiche.locator('pre#texteSkillIA').evaluate((el) => el.textContent);
        expect(Buffer.from(texte, 'utf8').equals(refGrille)).toBe(true);
        await expect(fiche.locator('#offrirSkillIA')).toBeChecked();
        await expect(fiche.locator('#etoileSkillIA')).toHaveAttribute('aria-pressed', 'true');
        await fiche.locator('button', { hasText: 'Fermer' }).click();
        await expect(page.locator('#accueilSkillsIA')).toBeVisible();
        await expect(fiche).toBeHidden();
    });
});

test('Bibliothèque IA · le skill du plan de cours : à l\'essai, invitation, ni case ni étoile ; sa copie ne porte pas l\'invitation', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await ouvrir(page, 'conception-skills-ia');
    const nom = NOM.plan;
    await page.selectOption('#menuSkillsIA', nom);
    const fiche = page.locator('#ficheSkillIA');
    await expect(fiche.locator('.fiche-skill-ia-origine')).toHaveText('Fourni par Luciole · À l\'essai');
    await expect(fiche.locator('dd').nth(1)).toHaveText('3 (31 déc. 2026)');
    await expect(page.locator('#invitationSkillIA')).toContainText('puis « Partager un commentaire »');
    await expect(fiche.locator('#offrirSkillIA, #etoileSkillIA')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    const [telechargement] = await Promise.all([page.waitForEvent('download'), fiche.locator('button', { hasText: 'Pour Claude (.zip)' }).click()]);
    const zip = await lireZip(telechargement);
    expect((await zip.file(nom + '/SKILL.md').async('nodebuffer')).equals(reference(nom + '.md'))).toBe(true);
    await page.evaluate((n) => window.BibliothequeIA.garderCopie(n), nom);
    const [copie] = await bibliotheque(page);
    await page.selectOption('#menuSkillsIA', copie.id);
    await expect(page.locator('textarea#texteSkillIA')).toBeVisible();
    await expect(page.locator('#invitationSkillIA')).toHaveCount(0);
});

test.describe('Bibliothèque IA · la fenêtre, la copie, l\'export et l\'import', () => {
    test('la fenêtre a deux colonnes : « Fournis par Luciole » (4, par section) et « Dans ta bibliothèque » (vide)', async ({ page }) => {
        await page.setViewportSize({ width: 1180, height: 820 });
        await ouvrir(page, 'conception-skills-ia');
        await page.locator('#conception-skills-ia .btn-consulter-bibliotheque').click();
        const fenetre = page.locator('#modalBibliothequeIA');
        await expect(fenetre.locator('.biblio2-titre')).toHaveText('Bibliothèque IA');
        await expect(fenetre.locator('.biblio2-panneau-titre')).toHaveText([new RegExp('^Fournis par Luciole\\s*\\(' + FOURNIS.length + '\\)$'), /^Dans ta bibliothèque\s*\(0\)$/]);
        await expect(fenetre.locator('#listeSkillsIAFournis .biblio2-intertitre')).toHaveText(FOURNIS.map((f) => LIBELLES[f.section]));
        await expect(fenetre.locator('#listeSkillsIAFournis .biblio2-passage')).toHaveCount(FOURNIS.length);
        await expect(fenetre.locator('#listeSkillsIAFournis .biblio2-passage').first()).toContainText('Garder une copie');
        await expect(fenetre.locator('#listeSkillsIATiens .biblio2-vide')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
        await page.keyboard.press('Escape');
        await expect(fenetre).toHaveCount(0);
    });

    test('garder une copie, la modifier, l\'exporter, la retirer, la réimporter : l\'aperçu montre le texte entier et la section', async ({ page }) => {
        await ouvrir(page, 'conception-skills-ia');
        await page.locator('#conception-skills-ia .btn-consulter-bibliotheque').click();
        const fenetre = page.locator('#modalBibliothequeIA');

        // 1. Garder une copie du skill de grille : elle arrive à droite, sous un nom neuf, et dit d'où elle vient.
        await fenetre.locator('#listeSkillsIAFournis .biblio2-rangee', { hasText: NOM.grille }).locator('.biblio2-passage').click();
        const rangee = fenetre.locator('#listeSkillsIATiens .biblio2-rangee');
        await expect(rangee).toHaveCount(1);
        await expect(rangee.locator('.biblio2-rangee-nom')).toContainText(`${NOM.grille}-copie`);
        await expect(rangee.locator('.biblio2-rangee-meta')).toContainText(`Modifié à partir de : ${NOM.grille}`);
        const [copie] = await bibliotheque(page);
        expect([copie.nom, copie.section, copie.origine]).toEqual([`${NOM.grille}-copie`, 'grille', 'copie']);
        await fenetre.locator('.biblio2-fermer').click();

        // 2. La modifier dans sa fiche : le texte est un champ, et il s'enregistre au sortir du champ.
        await page.selectOption('#menuSkillsIA', copie.id);
        const champ = page.locator('textarea#texteSkillIA');
        await expect(champ).toBeVisible();
        const modifie = (await champ.inputValue()) + '\n\nUne consigne de plus, à moi.\n';
        await champ.fill(modifie);
        await champ.blur();
        await expect.poll(async () => (await bibliotheque(page))[0].texte).toBe(modifie);

        // Un texte qui n'est plus un skill n'est PAS enregistré, et la fiche dit pourquoi.
        await champ.fill('Plus d\'en-tête.');
        await champ.blur();
        await expect(page.locator('#erreurTexteSkillIA')).toHaveText('Ce texte n\'est pas un skill : il doit commencer par un en-tête entre deux lignes « --- ».');
        expect((await bibliotheque(page))[0].texte).toBe(modifie);
        await champ.fill(modifie);
        await champ.blur();
        await expect(page.locator('#erreurTexteSkillIA')).toBeHidden();

        // 3. L'exporter : le dossier au nom de la copie, SKILL.md seul, avec la section et l'origine dans son en-tête.
        const [telechargement] = await Promise.all([
            page.waitForEvent('download'),
            page.locator('#ficheSkillIA button', { hasText: 'Pour Claude (.zip)' }).click()
        ]);
        expect(telechargement.suggestedFilename()).toBe(`${NOM.grille}-copie.zip`);
        const zip = await lireZip(telechargement);
        expect(Object.values(zip.files).filter((f) => !f.dir).map((f) => f.name)).toEqual([`${NOM.grille}-copie/SKILL.md`]);
        const exporte = await zip.file(`${NOM.grille}-copie/SKILL.md`).async('string');
        expect(exporte).toContain(`metadata:\n  luciole-section: grille\n  luciole-origine: ${NOM.grille}\n---\n`);
        expect(exporte).toContain('Une consigne de plus, à moi.');

        // 4. La retirer (question posée), puis la réimporter depuis le fichier exporté.
        await page.locator('#conception-skills-ia .btn-consulter-bibliotheque').click();
        page.once('dialog', (d) => d.accept());
        await page.evaluate((id) => window.BibliothequeIA.retirer(id), copie.id);
        await expect(fenetre.locator('#listeSkillsIATiens .biblio2-rangee')).toHaveCount(0);
        await expect(page.locator('#ficheSkillIA')).toBeHidden();
        expect(await bibliotheque(page)).toEqual([]);

        // (Le fichier téléchargé par le banc porte un nom sans extension : on le dépose sous son vrai nom.)
        await page.locator('#fichier-import-skill-ia').setInputFiles({ name: `${NOM.grille}-copie.zip`, mimeType: 'application/zip', buffer: readFileSync(await telechargement.path()) });
        const apercu = page.locator('#modalApercuSkillIA');
        await expect(apercu.locator('h2')).toHaveText('Lis ce skill avant de l\'accepter');
        expect(await apercu.locator('pre').evaluate((el) => el.textContent)).toBe(modifie);
        await expect(apercu.locator('select')).toHaveValue('grille');
        // Rien n'est écrit tant que l'enseignant·e n'a pas accepté.
        expect(await bibliotheque(page)).toEqual([]);
        await apercu.locator('button', { hasText: 'Accepter ce skill' }).click();
        await expect(apercu).toHaveCount(0);
        await expect.poll(async () => (await bibliotheque(page)).length).toBe(1);
        const [recu] = await bibliotheque(page);
        expect([recu.nom, recu.section, recu.origine, recu.modifieAPartirDe, recu.texte]).toEqual(
            [`${NOM.grille}-copie`, 'grille', 'recu', NOM.grille, modifie]);
        await expect(fenetre.locator('#listeSkillsIATiens .biblio2-rangee')).toHaveCount(1);
    });

    test('un skill qui ne dit pas sa section : Luciole la demande, et « Accepter » attend le choix ; Échap annule sans fermer la bibliothèque', async ({ page }) => {
        await ouvrir(page, 'conception-skills-ia');
        await page.locator('#conception-skills-ia .btn-consulter-bibliotheque').click();
        const texte = '---\nname: skill-recu\ndescription: Un skill reçu d\'une collègue, <b>sans section</b>.\n---\n\n# Titre\n\n<img src=x onerror=alert(1)> Du texte.\n';
        const depose = () => page.locator('#fichier-import-skill-ia').setInputFiles({ name: 'skill-recu.md', mimeType: 'text/markdown', buffer: Buffer.from(texte) });
        await depose();
        const apercu = page.locator('#modalApercuSkillIA');
        await expect(apercu.locator('pre')).toHaveText(texte, { useInnerText: false });
        // Le texte et la description entrent comme du texte : aucune balise n'est née du fichier.
        await expect(apercu.locator('img, b')).toHaveCount(0);
        const accepter = apercu.locator('button', { hasText: 'Accepter ce skill' });
        await expect(accepter).toBeDisabled();
        await page.keyboard.press('Escape');
        await expect(apercu).toHaveCount(0);
        await expect(page.locator('#modalBibliothequeIA')).toBeVisible();
        expect(await bibliotheque(page)).toEqual([]);

        await depose();
        await apercu.locator('select').selectOption('cartouche');
        await expect(accepter).toBeEnabled();
        await accepter.click();
        await expect(apercu).toHaveCount(0);
        await expect.poll(async () => (await bibliotheque(page)).length).toBe(1);
        const [recu] = await bibliotheque(page);
        expect([recu.nom, recu.section, recu.origine, recu.texte]).toEqual(['skill-recu', 'cartouche', 'recu', texte]);
        await expect(page.locator('#listeSkillsIATiens .biblio2-intertitre')).toHaveText(['Cartouche']);
    });

    test('un fichier qui n\'est pas un skill est refusé, avec sa raison, et rien ne s\'ouvre', async ({ page }) => {
        await ouvrir(page, 'conception-skills-ia');
        await page.locator('#conception-skills-ia .btn-consulter-bibliotheque').click();
        const zip = new JSZip();
        zip.file('skill-piege/SKILL.md', '---\nname: skill-piege\ndescription: Avec un script.\n---\nTexte.\n');
        zip.file('skill-piege/scripts/outil.py', 'print("x")');
        await page.locator('#fichier-import-skill-ia').setInputFiles({ name: 'skill-piege.zip', mimeType: 'application/zip', buffer: await zip.generateAsync({ type: 'nodebuffer' }) });
        await expect(page.locator('.notification-erreur').last()).toContainText('Luciole n\'accepte que le fichier SKILL.md, sans script ni autre fichier.');
        await expect(page.locator('#modalApercuSkillIA')).toHaveCount(0);
        expect(await bibliotheque(page)).toEqual([]);
    });
});

test.describe('Bibliothèque IA · les zones de section suivent la case et l\'étoile', () => {
    test('les quatre accueils portent leur zone, avec leur titre et leurs deux boutons de 44 px (1180 × 820 et 820 × 1180)', async ({ page }) => {
        const ZONES = [
            ['conception-pratiques-notation', '#accueilPratiques #accueilSkillPratique', 'Préparer ta pratique avec une IA'],
            ['conception-echelle-performance', '#accueilEchelles #accueilSkillEchelle', 'Préparer ton échelle avec une IA'],
            ['conception-grille-criteres', '#accueilGrilles #accueilSkillGrille', 'Préparer ta grille avec une IA'],
            ['conception-retroactions', '#messageAccueilCartouche #accueilSkillCartouche', 'Préparer ta cartouche avec une IA']
        ];
        await ouvrir(page, 'conception-pratiques-notation');
        for (const [sousSection, selecteur, titre] of ZONES) {
            await page.evaluate((ss) => window.afficherSousSection(ss), sousSection);
            const zone = page.locator(selecteur);
            await expect(zone).toBeVisible();
            await expect(zone.locator('h3')).toHaveText(titre);
            await expect(zone.locator('button')).toHaveText(['Pour Claude (.zip)', 'Pour une autre IA (copier le texte)']);
            await expect(zone.locator('select')).toHaveCount(0);
            for (const taille of [{ width: 1180, height: 820 }, { width: 820, height: 1180 }]) {
                await page.setViewportSize(taille);
                const m = await zone.evaluate((el) => {
                    const boutons = [...el.querySelectorAll('button')];
                    boutons[0].scrollIntoView({ block: 'center' });
                    return {
                        deborde: document.documentElement.scrollWidth > window.innerWidth,
                        boutons: boutons.map((b) => { const r = b.getBoundingClientRect(); return { h: r.height, gauche: r.left, droite: r.right }; }),
                        vw: window.innerWidth
                    };
                });
                expect(m.deborde, titre + ' à ' + taille.width + ' : la page ne déborde pas en largeur').toBe(false);
                for (const b of m.boutons) {
                    expect(b.h, titre + ' à ' + taille.width + ' : cible tactile de 44 px').toBeGreaterThanOrEqual(44);
                    expect(b.gauche).toBeGreaterThanOrEqual(0);
                    expect(b.droite).toBeLessThanOrEqual(m.vw);
                }
            }
        }
        await expect(page.locator('#accueilSkillPratique p')).toHaveText('Ce guide t\'accompagne avec l\'IA de ton choix : une question à la fois, elle t\'aide à fixer tes cibles, tes critères et ta famille de pratiques. Il ne contient aucune de tes données. L\'assistant de pratique prend ensuite le relais pour les réglages.');
    });

    test('« Pour Claude (.zip) » de la zone de Pratiques télécharge le dossier du skill, égal à la référence', async ({ page }) => {
        await ouvrir(page, 'conception-pratiques-notation');
        const [telechargement] = await Promise.all([
            page.waitForEvent('download'),
            page.locator('#accueilSkillPratique button', { hasText: 'Pour Claude (.zip)' }).click()
        ]);
        expect(telechargement.suggestedFilename()).toBe(`${NOM.pratique}.zip`);
        const zip = await lireZip(telechargement);
        expect(Object.values(zip.files).filter((f) => !f.dir).map((f) => f.name)).toEqual([`${NOM.pratique}/SKILL.md`]);
        expect((await zip.file(`${NOM.pratique}/SKILL.md`).async('nodebuffer')).equals(refPratique)).toBe(true);
        await expect(dernierMot(page)).toContainText('Fichier téléchargé : importe-le dans tes skills de Claude.');
    });

    test('« Pour une autre IA (copier le texte) » met le même texte au presse-papier', async ({ page, context, browserName }) => {
        test.skip(browserName !== 'chromium', 'Lire le presse-papier demande une permission que seul Chromium accorde au banc ; le geste est jugé sur WebKit par l\'unitaire (repli compris).');
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await ouvrir(page, 'conception-pratiques-notation');
        await page.locator('#accueilSkillPratique button', { hasText: 'Pour une autre IA (copier le texte)' }).click();
        await expect(dernierMot(page)).toContainText('Texte copié : colle-le au début d\'une conversation avec ton IA.');
        const colle = await page.evaluate(() => navigator.clipboard.readText());
        expect(Buffer.from(colle, 'utf8').equals(refPratique)).toBe(true);
    });

    test('les deux gestes d\'une zone n\'écrivent rien dans le stockage', async ({ page, context, browserName }) => {
        await ouvrir(page, 'conception-pratiques-notation');
        if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        // 1.307 : les écrans récents de « Tes outils » s'écrivent d'eux-mêmes après cinq secondes d'affichage ; ce n'est pas une écriture du geste
        const photo = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => k !== 'laboCodex.outilsRecents').sort().map((k) => [k, localStorage.getItem(k)])));
        // L'ouverture de l'application écrit encore un moment (migrations, démo) : on attend que le stockage se taise,
        // sans quoi une écriture de l'ouverture serait prise pour une écriture du geste.
        let avant = await photo();
        let calmes = 0;   // lectures de suite, à 700 ms d'écart, sans aucun changement
        await expect.poll(async () => {
            const maintenant = await photo();
            calmes = maintenant === avant ? calmes + 1 : 0;
            avant = maintenant;
            return calmes;
        }, { intervals: [700], timeout: 30000 }).toBeGreaterThanOrEqual(3);
        await Promise.all([
            page.waitForEvent('download'),
            page.locator('#accueilSkillPratique button', { hasText: 'Pour Claude (.zip)' }).click()
        ]);
        await page.locator('#accueilSkillPratique button', { hasText: 'Pour une autre IA (copier le texte)' }).click();
        await expect(page.locator('.notification-succes')).not.toHaveCount(0);
        expect(await photo()).toBe(avant);
        expect(await page.evaluate(() => [window.db.getSync('bibliothequeSkillsIA', null), window.db.getSync('reglagesSkillsIA', null)])).toEqual([null, null]);
    });

    test('la zone de Pratiques part avec l\'accueil quand une pratique s\'ouvre', async ({ page }) => {
        await ouvrir(page, 'conception-pratiques-notation');
        await expect(page.locator('#accueilSkillPratique')).toBeVisible();
        await page.evaluate(async () => {
            // security-ok: fixture littérale du banc, aucune source externe. Pratique fictive.
            const cle = window.cle('pratiquesConfigurables');
            const liste = window.db.getSync(cle, []) || [];
            window.db.setSync(cle, liste.concat([{ id: 'p-temoin-skill', nom: 'Pratique témoin', type: 'standards', variante: 'n-meilleurs',
                pratiques: ['STD'], dansBibliotheque: true, auteur: 'Prénom Fictif', description: '', dateCreation: '2026-10-01T12:00:00.000Z',
                configuration: { approcheEvaluation: 'par-artefacts', echelleId: null, grilleId: null, portfolio: { nombreARetenir: 5, methodeSelection: 'meilleurs', minimumCompletion: 4 } },
                calcul_note: { methode: 'conversion_niveaux' } }]));
        });
        await expect(page.locator('#selectionPratiques')).not.toBeEmpty();
        await page.evaluate(() => window.chargerPratiquePourModif('p-temoin-skill'));
        await expect(page.locator('#conteneurEditionPratique')).toBeVisible();
        await expect(page.locator('#accueilPratiques')).toBeHidden();
        await expect(page.locator('#accueilSkillPratique')).toBeHidden();
    });

    test('le menu d\'une section : ses skills cochés, l\'étoile présélectionnée ; décoché, un skill en sort ; sans skill offert, la zone se cache', async ({ page }) => {
        await ouvrir(page, 'conception-skills-ia');
        const copie = await page.evaluate((n) => window.BibliothequeIA.garderCopie(n), NOM.echelle);
        const zone = page.locator('#accueilSkillEchelle');
        const versEchelles = () => page.evaluate(() => window.afficherSousSection('conception-echelle-performance'));
        const versSkills = () => page.evaluate(() => window.afficherSousSection('conception-skills-ia'));

        // Deux skills offerts : la zone gagne un menu ; le fourni garde la présélection.
        await versEchelles();
        await expect(zone.locator('select option')).toHaveText([NOM.echelle, `${NOM.echelle}-copie`]);
        await expect(zone.locator('select')).toHaveValue(NOM.echelle);

        // L'étoile passe à la copie : elle est présélectionnée, et le fourni perd la sienne (une seule par section).
        await versSkills();
        await page.selectOption('#menuSkillsIA', copie.id);
        await expect(page.locator('#etoileSkillIA')).toHaveAttribute('aria-pressed', 'false');
        await page.locator('#etoileSkillIA').click();
        await expect(page.locator('#etoileSkillIA')).toHaveAttribute('aria-pressed', 'true');
        await page.selectOption('#menuSkillsIA', NOM.echelle);
        await expect(page.locator('#etoileSkillIA')).toHaveAttribute('aria-pressed', 'false');
        await versEchelles();
        await expect(zone.locator('select')).toHaveValue(copie.id);
        const [telechargement] = await Promise.all([
            page.waitForEvent('download'),
            zone.locator('button', { hasText: 'Pour Claude (.zip)' }).click()
        ]);
        expect(telechargement.suggestedFilename()).toBe(`${NOM.echelle}-copie.zip`);

        // Le fourni décoché sort du menu (un seul skill offert : plus de menu) ; son étoile ne peut plus se poser.
        await versSkills();
        await page.locator('#offrirSkillIA').uncheck();
        await expect(page.locator('#etoileSkillIA')).toBeDisabled();
        await versEchelles();
        await expect(zone).toBeVisible();
        await expect(zone.locator('select')).toHaveCount(0);

        // Plus rien d'offert dans la section : la zone se cache ; les trois autres sections ne bougent pas.
        await versSkills();
        await page.selectOption('#menuSkillsIA', copie.id);
        await page.locator('#offrirSkillIA').uncheck();
        await versEchelles();
        await expect(zone).toBeHidden();
        await page.evaluate(() => window.afficherSousSection('conception-grille-criteres'));
        await expect(page.locator('#accueilSkillGrille')).toBeVisible();

        // Les réglages sont dans le stockage, hors trimestre, et tiennent au rechargement.
        const attendus = { nonOfferts: { [NOM.echelle]: true, [copie.id]: true }, parDefaut: { echelle: copie.id } };
        expect(await page.evaluate(() => window.SkillsIA.lireReglages())).toEqual(attendus);
        await expect.poll(() => page.evaluate(() => window.db.get('reglagesSkillsIA'))).toEqual(attendus);
        await ouvrir(page, 'conception-echelle-performance');
        await expect(page.locator('#accueilSkillEchelle')).toBeHidden();
        expect((await bibliotheque(page)).map((s) => s.nom)).toEqual([`${NOM.echelle}-copie`]);
    });
});

// 21 déc. 2026, 15 h 27 (Grégoire) : la zone de la section Pratique s'offre aussi dans la vue simple, sous les trois
// familles de l'écran « Pratique de notation ». Une application vide, sans le drapeau des bancs, s'ouvre en vue simple.
test.describe('Bibliothèque IA · la zone sous les trois familles de la vue simple', () => {
    test('la zone suit les trois cartes, dit les mêmes mots, et son bouton télécharge le même .zip', async ({ page }) => {
        await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
        await page.setViewportSize({ width: 1180, height: 820 });
        await page.goto(indexHtml);
        await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && window.BibliothequeIA && window.VueSimple, null, { timeout: 20000 });
        await versLEtape(page, 'classe');
        await page.fill('#vs-liste', '9990001, Albatros, Ada\n9990002;Baobab;Boréal');
        await page.locator('#simple-classe-contenu [data-action="VueSimple.creerClasse"]').click();
        await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
        await versLEtape(page, 'pratique');

        const ecran = page.locator('#simple-pratique-contenu');
        await expect(ecran.locator('.vs-titre')).toHaveText('Comment veux-tu construire la note de ton cours ?');
        const zone = ecran.locator('.accueil-skill-ia');
        await expect(zone.locator('h3')).toHaveText('Préparer ta pratique avec une IA');
        await expect(zone.locator('button')).toHaveText(['Pour Claude (.zip)', 'Pour une autre IA (copier le texte)']);
        const m = await page.evaluate(() => {
            const bas = (s) => document.querySelector('#simple-pratique-contenu ' + s).getBoundingClientRect();
            return { cartes: bas('.vs-etapes--trois').bottom, zone: bas('.accueil-skill-ia').top,
                boutons: [...document.querySelectorAll('#simple-pratique-contenu .accueil-skill-ia button')].map((b) => b.getBoundingClientRect().height),
                deborde: document.documentElement.scrollWidth > window.innerWidth };
        });
        expect(m.zone, 'la zone vient après les trois cartes').toBeGreaterThan(m.cartes);
        expect(m.deborde).toBe(false);
        for (const h of m.boutons) expect(h).toBeGreaterThanOrEqual(44);

        const [telechargement] = await Promise.all([
            page.waitForEvent('download'),
            zone.locator('button', { hasText: 'Pour Claude (.zip)' }).click()
        ]);
        expect(telechargement.suggestedFilename()).toBe(`${NOM.pratique}.zip`);
        const zip = await lireZip(telechargement);
        expect((await zip.file(`${NOM.pratique}/SKILL.md`).async('nodebuffer')).equals(refPratique)).toBe(true);
    });
});
