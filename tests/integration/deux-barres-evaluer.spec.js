import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LA DEUXIÈME BARRE EN ÉVALUER (1.276, lot B ; consigne du 14 déc. 2026, maquette `MAQUETTE-deux-barres`).
//
// La colonne « Paramètres » a disparu : ses commandes sont dans la deuxième barre (Verrouiller, « Effacer la saisie »,
// Intégrité, Incomplet, Jeton, Paramètres), nœuds DÉPLACÉS et rendus au panneau quand le mode se ferme. La Rétroaction a
// une version compacte. « Optimiser l'espace » range les palettes du mode affiché, « Rétablir ma disposition » rend
// celle d'avant ; la préférence « Palettes » choisit le côté.
// ⚠ AU DOIGT (`hasTouch`), à 1180 × 820 : c'est l'iPad Air en paysage, et la règle des 44 pt.
//
// Aucun `page.click` ni `waitForTimeout` (règle du 4 septembre). Noms fictifs (règle 6).

test.use({ hasTouch: true, viewport: { width: 1180, height: 820 } });

async function ouvrir(page, { geometrie = {}, preferences = {}, nomsCriteres = ['Structure', 'Rigueur', 'Plausibilité', 'Nuance', 'Français écrit'] } = {}) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
    await page.goto(indexHtml); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.db !== 'undefined' && window.db.ready && window.travauxUI && window.travauxStockage
        && typeof window.executerActionEval === 'function', null, { timeout: 30000 });
    await page.evaluate(({ geometrie, preferences, nomsCriteres }) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        ['travaux-disposition-optimisee'].concat(Object.keys(localStorage).filter((k) => /-geometrie/.test(k))).forEach((k) => localStorage.removeItem(k));
        Object.entries(geometrie).forEach(([cle, g]) => localStorage.setItem(cle, JSON.stringify(g)));
        const T = 'tdeuxb', coursId = 'cours-deuxb';
        const criteres = nomsCriteres.map((nom, i) => ({ id: 'c' + i, nom, ponderation: 100 / nomsCriteres.length, type: 'holistique', description: 'Description de ' + nom }));
        const niveaux = [{ code: 'I', nom: 'Insuffisant', min: 0, max: 54, valeurCalcul: 40 }, { code: 'M', nom: 'Maîtrisé', min: 55, max: 100, valeurCalcul: 80 }];
        const noms = [['Attentive', 'Chouette'], ['Patiente', 'Loutre']];
        const eleves = noms.map(([nom, prenom], i) => ({ da: 'TB' + i, nom, prenom, groupe: '01', coursId, groupeCoursId: 'GCB' }));
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre témoin', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]);
        window.db.setSync(T + '_groupesCours', [{ id: 'GCB', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync(T + '_groupeEtudiants', eleves);
        window.db.setSync(T + '_productions', [{ id: 'pB', titre: 'Rédaction', type: 'travail', ponderation: 60, grilleId: 'GB', echelleId: 'EB', groupeCoursId: 'GCB', description: 'Activité fictive' }]);
        window.db.setSync(T + '_grillesTemplates', [{ id: 'GB', nom: 'Grille témoin à cinq critères', type: 'holistique', criteres }]);
        window.db.setSync(T + '_echellesTemplates', [{ id: 'EB', nom: 'Échelle témoin', niveaux }]);
        window.db.setSync(T + '_cartouches_GB', [{ id: 'CB', nom: 'Cartouche témoin', grilleId: 'GB', niveaux, criteres, commentaires: {}, contexte: 'Contexte fictif.' }]);
        window.db.setSync(T + '_evaluationsSauvegardees', [{
            id: 'EVB0', etudiantDA: 'TB0', productionId: 'pB', groupeCoursId: 'GCB', coursId, fichierId: 'FB0', grilleId: 'GB', echelleId: 'EB', cartoucheId: 'CB',
            statutRemise: 'evalue', statutIntegrite: 'recevable', dateEvaluation: '2026-10-15T08:00:00.000Z', noteFinale: 80, niveauFinal: 'M', verrouillee: false,
            criteres: criteres.map((c) => ({ critereId: c.id, critereNom: c.nom, niveauSelectionne: 'M', ponderation: c.ponderation, retroaction: '' })),
            retroactionFinale: '', retroactionReecrite: false, pointsAnalytiques: {},
            optionsAffichage: { description: true, objectif: false, tache: false, adresse: false, contexte: false, affichageNote: 'complet' }
        }]);
        window.db.setSync(T + '_fichiersTravaux', eleves.map((e, i) => ({
            id: 'FB' + i, etudiantDA: e.da, productionId: 'pB', coursId, groupeCoursId: 'GCB', nomFichier: 'FICTIF_' + i + '.png', typeMIME: 'image/png', tailleFichier: 70, nombrePages: 1,
            stockage: 'indexeddb', thumbnailDataUrl: '', dateImport: '2026-10-01T12:00:00.000Z', dateModification: '2026-10-01T12:00:00.000Z', source: 'import-local', importePar: 'single', statut: 'present'
        })));
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GCB' });
        window.db.setSync('groupeCoursActif', { id: 'GCB', trimestreId: T });
        window.definirPreference('accompagnementActif', false);
        window.definirPreference('barreAnnotationDetachee', false);
        // L'état de départ, qu'un banc précédent a pu changer : palettes étendues, rangées à droite.
        Object.entries(Object.assign({ paletteEvaluationCompacte: false, paletteRetroactionCompacte: false, paletteTamponsCompacte: false,
            dispositionPaletteCodes: 'etendue', cotePalettes: 'droite' }, preferences)).forEach(([p, v]) => window.definirPreference(p, v));
        window.db.setSync(T + '_modalitesEvaluation', { configurationJetons: { jetonsActif: true, nombreParEleve: 2 } });
        const cv = document.createElement('canvas'); cv.width = 600; cv.height = 800;
        const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 600, 800); cx.fillStyle = '#333'; for (let y = 60; y < 760; y += 28) cx.fillRect(50, y, 500, 3);
        const b64 = cv.toDataURL('image/png').split(',')[1];
        const octets = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const copie = new Blob([octets], { type: 'image/png' });
        window.travauxStockage.recupererBlob = async function () { return copie; };
        if (window.backupReminder) window.backupReminder.reporterApresMiseAJourDuCodex();
    }, { geometrie, preferences, nomsCriteres });
    await page.evaluate(() => window.afficherSection('evaluations'));
    await page.waitForFunction(() => !!document.querySelector('#section-evaluations.active') && window.travauxUI.getModeCourant() === 'annoter', null, { timeout: 10000 });
    // pause-gardee : l'initialisation du module, lancée à +100 ms (#761), ne laisse aucune trace dans le DOM (mesuré sur 560 ms).
    await page.evaluate(() => new Promise((r) => setTimeout(r, 400)));
    await page.evaluate(() => window.executerActionEval({ value: 'consulter|EVB0' }));
    await page.waitForFunction(() => window.travauxVisionneuse?.getFichierActuel?.()?.id === 'FB0' && window.travauxUI.getModeCourant() === 'evaluer'
        && !!document.getElementById('travaux-palette-eval-retro') && window._modifierEvaluationEnCours === false
        && document.getElementById('retroactionFinale1').value.length > 0, null, { timeout: 15000 });
    // La barre est montée et ses faces disent l'évaluation chargée.
    await page.waitForFunction(() => window.travauxBarreEvaluer.estMontee()
        && document.getElementById('travaux-barre2-parametres-valeur').textContent.includes('Grille témoin'), null, { timeout: 10000 });
    await page.evaluate(() => { const o = document.getElementById('overlay-backup-reminder'); if (o) o.remove(); });
    return erreurs;
}

const menuOuvert = (page, nom) => page.evaluate((nom) => document.getElementById('travaux-barre2-pop-' + nom).classList.contains('ouvert'), nom);
const face = (page, nom) => page.evaluate((nom) => document.getElementById('travaux-barre2-' + nom + '-valeur').textContent, nom);
const fenetre = (page, texte) => page.locator('#overlay-ui-dialogue .modal-actions button', { hasText: texte });
/** Les rectangles des deux palettes d'Évaluer, dans leur zone, et leur version. */
const palettes = (page) => page.evaluate(() => {
    const zone = document.getElementById('travaux-zone-canvas').getBoundingClientRect();
    const lire = (id) => {
        const p = document.getElementById(id), r = p.getBoundingClientRect();
        return { gauche: Math.round(r.left - zone.left), droite: Math.round(zone.right - r.right), haut: Math.round(r.top - zone.top), bas: Math.round(zone.bottom - r.bottom),
            largeur: Math.round(r.width), hauteur: Math.round(r.height), compacte: /-compacte/.test(p.className) };
    };
    const copie = document.getElementById('travaux-canvas-container').getBoundingClientRect();
    return { evaluation: lire('travaux-palette-eval-droite'), retroaction: lire('travaux-palette-eval-retro'), zone: Math.round(zone.width),
        copie: { gauche: Math.round(copie.left - zone.left), droite: Math.round(zone.right - copie.right) } };
});
const optimiser = async (page, presse) => {
    await page.locator('#travaux-btn-optimiser').tap();
    await expect(page.locator('#travaux-btn-optimiser')).toHaveAttribute('aria-pressed', presse ? 'true' : 'false');
};

// Les ids qu'`evaluation*.js` retrouve : un seul de chacun dans le document, dans la barre ou dans le panneau.
const IDS_UNIQUES = ['btnVerrouillerEvaluation', 'btnEffacerSaisie', 'statutIntegrite', 'travailEnCours', 'optionsJetons', 'optionsJetonsContenu',
    'selectGrille1', 'selectEchelle1', 'selectCartoucheEval', 'remiseProduction1', 'divSortNonRecevable', 'notesIntegrite', 'travaux-btn-actions',
    'selectGroupeEval', 'selectEtudiantEval', 'selectProduction1'];
const doublons = (page) => page.evaluate((ids) => ids.filter((id) => document.querySelectorAll('#' + id).length !== 1), IDS_UNIQUES);

test.describe('La deuxième barre en Évaluer', () => {
    test('à 1180 pt : le mode, Verrouiller et les commandes de « Paramètres » sur une rangée, aucun bouton coupé, 44 pt ; plus de colonne', async ({ page }) => {
        const erreurs = await ouvrir(page);
        const m = await page.evaluate(() => {
            const barre = document.getElementById('travaux-barre2');
            const r = (el) => el.getBoundingClientRect();
            const rb = r(barre);
            const cibles = [...barre.querySelectorAll('button, label.case-travail-en-cours')].filter((b) => b.offsetParent && !b.closest('.actions-dropdown') && !b.closest('.barre2-pop'));
            return {
                coarse: matchMedia('(pointer: coarse)').matches,
                ordre: cibles.map((b) => b.id),
                coupes: cibles.filter((b) => r(b).left < rb.left - 0.5 || r(b).right > Math.min(rb.right, innerWidth) + 0.5 || r(b).top < rb.top - 0.5 || r(b).bottom > rb.bottom + 0.5).map((b) => b.id),
                rangees: [...new Set(cibles.map((b) => Math.round(r(b).top + r(b).height / 2)))].length,
                sous44: cibles.filter((b) => r(b).height < 40 || r(b).width < 44).map((b) => b.id + ' ' + Math.round(r(b).width) + '×' + Math.round(r(b).height)),
                hauteurBarre: Math.round(rb.height),
                mode: document.getElementById('travaux-btn-actions').textContent,
                outilsAnnoterCaches: document.getElementById('travaux-barre2-outils').classList.contains('u-hide'),
                paletteParametres: !!document.getElementById('travaux-palette-eval-gauche'),
                panneauCache: !document.getElementById('travaux-eval-gauche').offsetParent,
                incomplet: document.getElementById('caseTravailEnCours').innerText.trim(),
                bandePalettesCachee: document.getElementById('annot-bande-palettes').classList.contains('u-hide'),
                libre: window.travauxBarreEvaluer.mesurerPlaceLibre()
            };
        });
        expect(m.coarse).toBe(true); // témoin : sans lui, les cibles font 36 px et ce test ne dit rien de l'iPad
        expect(m.ordre).toEqual(['travaux-btn-actions', 'btnVerrouillerEvaluation', 'btnEffacerSaisie', 'caseTravailEnCours', 'travaux-barre2-integrite',
            'travaux-barre2-jeton', 'travaux-barre2-parametres']);
        expect(m.coupes).toEqual([]);
        expect(m.rangees).toBe(1);
        expect(m.sous44).toEqual([]);
        expect(m.hauteurBarre).toBeLessThanOrEqual(54);
        expect(m.mode).toBe('Évaluer ▾');
        expect(m.outilsAnnoterCaches).toBe(true);
        expect(m.paletteParametres).toBe(false);
        expect(m.panneauCache).toBe(true);
        expect(m.incomplet).toBe('Incomplet');
        expect(m.bandePalettesCachee).toBe(true);
        expect(m.libre).toBeGreaterThan(0);
        expect(await face(page, 'integrite')).toBe('Recevable');
        expect(await face(page, 'jeton')).toBe('Aucun');
        expect(await face(page, 'parametres')).toBe('Grille témoin à cinq critères · Échelle témoin (2 niveaux)');
        expect(await doublons(page)).toEqual([]);
        expect(erreurs.filter((e) => !/version\.json|Cross origin|Not allowed to load local resource|net::ERR|Failed to load resource|CORS/i.test(e))).toEqual([]);
        if (process.env.CAPTURES === '1') await page.screenshot({ path: process.env.DOSSIER_CAPTURES + '/lotB-1-barre-1180.png' });
    });

    test('Intégrité : les quatre options du menu d’origine ; une non recevable colore le bouton et montre le sort et les notes ; « Recevable » referme', async ({ page }) => {
        await ouvrir(page);
        await page.locator('#travaux-barre2-integrite').tap();
        expect(await menuOuvert(page, 'integrite')).toBe(true);
        await expect(page.locator('#travaux-barre2-liste-integrite .barre2-option')).toHaveText(['Recevable', 'Soupçon à vérifier', 'Non recevable (Plagiat)', 'Non recevable (IA non autorisée)']);
        await page.locator('#travaux-barre2-liste-integrite .barre2-option[data-param="plagiat"]').tap();
        await expect(page.locator('#travaux-barre2-integrite-valeur')).toHaveText('Non recevable (Plagiat)');
        await expect(page.locator('#travaux-barre2-integrite')).toHaveClass(/barre2-choix-alerte/);
        expect(await menuOuvert(page, 'integrite')).toBe(true);
        await expect(page.locator('#travaux-barre2-pop-integrite #divSortNonRecevable')).toBeVisible();
        await expect(page.locator('#travaux-barre2-pop-integrite #notesIntegrite')).toBeVisible();
        expect(await page.evaluate(() => [document.getElementById('statutIntegrite').value, window.evaluationEnCours.statutIntegrite])).toEqual(['plagiat', 'plagiat']);
        if (process.env.CAPTURES === '1') await page.screenshot({ path: process.env.DOSSIER_CAPTURES + '/lotB-2-menu-integrite.png' });
        await page.locator('#travaux-barre2-liste-integrite .barre2-option[data-param="recevable"]').tap();
        await expect(page.locator('#travaux-barre2-integrite-valeur')).toHaveText('Recevable');
        await expect(page.locator('#travaux-barre2-integrite')).not.toHaveClass(/barre2-choix-alerte/);
        expect(await menuOuvert(page, 'integrite')).toBe(false);
    });

    test('Incomplet, Jeton et Paramètres : la case écrit le statut, le bouton Jeton dit le jeton coché, le menu Paramètres porte grille, échelle et cartouche', async ({ page }) => {
        await ouvrir(page);
        await page.locator('#caseTravailEnCours').tap();
        await page.waitForFunction(() => document.getElementById('travailEnCours').checked && window.evaluationEnCours.travailEnCours === true);
        await page.locator('#caseTravailEnCours').tap();
        await page.waitForFunction(() => !document.getElementById('travailEnCours').checked && !window.evaluationEnCours.travailEnCours);

        await page.locator('#travaux-barre2-jeton').tap();
        expect(await menuOuvert(page, 'jeton')).toBe(true);
        await expect(page.locator('#travaux-barre2-pop-jeton #optionsJetons')).toBeVisible();
        // Une case de jeton cochée : la face du bouton la nomme. (La case est celle de l'app ; le banc n'applique pas le jeton.)
        const nom = await page.evaluate(() => {
            const c = document.querySelector('#optionsJetonsContenu input[type="checkbox"]');
            if (!c) return null;
            c.checked = true;
            window.travauxBarreEvaluer.rafraichir();
            return c.closest('div').querySelector('.badge-jeton-titre').textContent.trim();
        });
        expect(nom).toBeTruthy();
        expect(await face(page, 'jeton')).toBe(nom);

        await page.locator('#travaux-barre2-parametres').tap();
        expect(await menuOuvert(page, 'parametres')).toBe(true);
        expect(await menuOuvert(page, 'jeton')).toBe(false); // un seul menu ouvert
        for (const id of ['selectGrille1', 'selectEchelle1', 'selectCartoucheEval']) await expect(page.locator('#travaux-barre2-pop-parametres #' + id)).toBeVisible();
        await expect(page.locator('#travaux-barre2-pop-parametres #remiseProduction1')).toBeHidden(); // le statut reste hors de l'écran, comme avant le lot
        if (process.env.CAPTURES === '1') await page.screenshot({ path: process.env.DOSSIER_CAPTURES + '/lotB-3-menu-parametres.png' });
        // Un toucher sur la copie referme le menu.
        await page.locator('#travaux-canvas-container').tap({ position: { x: 20, y: 200 } });
        expect(await menuOuvert(page, 'parametres')).toBe(false);
    });

    test('« Effacer la saisie » demande d’abord : « Annuler » garde tout, « Effacer » vide les niveaux et la rétroaction', async ({ page }) => {
        await ouvrir(page);
        const saisie = () => page.evaluate(() => ({
            retro: document.getElementById('retroactionFinale1').value.length,
            niveaux: [...document.querySelectorAll('#listeCriteresGrille1 select')].map((s) => s.value).filter(Boolean).length
        }));
        const avant = await saisie();
        expect(avant.retro).toBeGreaterThan(0);
        expect(avant.niveaux).toBe(5);
        await page.locator('#btnEffacerSaisie').tap();
        await expect(page.locator('#overlay-ui-dialogue')).toContainText('Effacer la saisie de cette évaluation ?');
        await fenetre(page, 'Annuler').tap();
        await expect(page.locator('#overlay-ui-dialogue')).toHaveCount(0);
        expect(await saisie()).toEqual(avant);
        await page.locator('#btnEffacerSaisie').tap();
        await fenetre(page, 'Effacer').tap();
        await page.waitForFunction(() => document.getElementById('retroactionFinale1').value === '');
        expect((await saisie()).niveaux).toBe(0);
    });

    test('de retour en Annoter, chaque commande est rendue au panneau « Paramètres » ; en Évaluer de nouveau, la barre se remonte', async ({ page }) => {
        await ouvrir(page);
        await page.evaluate(() => window.travauxUI.basculerMode('annoter'));
        const rendu = await page.evaluate(() => {
            const panneau = document.getElementById('travaux-eval-gauche');
            return {
                zoneVide: !document.getElementById('travaux-barre2-evaluer').firstElementChild,
                zoneCachee: document.getElementById('travaux-barre2-evaluer').classList.contains('u-hide'),
                auPanneau: ['btnVerrouillerEvaluation', 'btnEffacerSaisie', 'travailEnCours', 'optionsJetons', 'selectGrille1', 'selectEchelle1', 'selectCartoucheEval',
                    'remiseProduction1', 'divSortNonRecevable', 'divNotesIntegrite', 'travaux-eval-signal-consignes', 'travaux-eval-correction'].filter((id) => !panneau.contains(document.getElementById(id))),
                // L'ordre du panneau, tel qu'index.html l'écrit : grille, échelle, cartouche, statut, intégrité.
                ordre: [...panneau.querySelectorAll('select')].map((s) => s.id)
            };
        });
        expect(rendu.zoneVide).toBe(true);
        expect(rendu.zoneCachee).toBe(true);
        expect(rendu.auPanneau).toEqual([]);
        expect(rendu.ordre).toEqual(['selectGroupeEval', 'selectEtudiantEval', 'selectProduction1', 'selectGrille1', 'selectEchelle1', 'selectCartoucheEval', 'remiseProduction1', 'statutIntegrite']);
        expect(await doublons(page)).toEqual([]);
        await page.evaluate(() => window.travauxUI.basculerMode('evaluer'));
        await page.waitForFunction(() => window.travauxBarreEvaluer.estMontee() && !!document.querySelector('#travaux-barre2-evaluer #btnVerrouillerEvaluation'));
        expect(await doublons(page)).toEqual([]);
    });
});

test.describe('La Rétroaction compacte', () => {
    test('le bouton de version : outils en icônes dans l’en-tête, pied sans boutons, options en menu, « Un mot » plié qui s’ouvre au toucher', async ({ page }) => {
        await ouvrir(page);
        const etat = () => page.evaluate(() => {
            const p = document.getElementById('travaux-palette-eval-retro');
            const vis = (el) => !!el && !!el.offsetParent;
            const onglets = [...p.querySelectorAll('.retro-vues-radios label')];
            return {
                compacte: p.classList.contains('retroaction-compacte'),
                entete: [...p.querySelectorAll('.retro-outil-entete')].filter(vis).map((b) => b.id),
                sansNom: [...p.querySelectorAll('.retro-outil-entete')].filter((b) => !b.title || !b.getAttribute('aria-label')).length,
                pied: [...p.querySelectorAll('.eval-retro-pied .btn-copier-retro')].filter(vis).length,
                ligneOptions: vis(p.querySelector('.eval-options-pli')),
                motChamp: vis(document.getElementById('motPourEtudiant1')),
                motPli: vis(document.getElementById('retro-pli-mot')),
                ongletsCoupes: onglets.filter((l) => l.scrollWidth > l.clientWidth + 1).length,
                ongletsHauteur: Math.round(onglets[0].getBoundingClientRect().height),
                champ: Math.round(document.getElementById('retroactionFinale1').getBoundingClientRect().height)
            };
        });
        const etendue = await etat();
        expect(etendue).toMatchObject({ compacte: false, entete: [], pied: 3, ligneOptions: true, motChamp: true, motPli: false, ongletsCoupes: 0 });
        await page.locator('#travaux-palette-eval-retro .palette-bouton-version').tap();
        const compacte = await etat();
        expect(compacte).toMatchObject({ compacte: true, entete: ['retro-outil-options', 'retro-outil-regenerer', 'retro-outil-copier', 'retro-outil-copierTout'],
            sansNom: 0, pied: 0, ligneOptions: false, motChamp: false, motPli: true, ongletsCoupes: 0 });
        expect(compacte.ongletsHauteur).toBeLessThan(etendue.ongletsHauteur);
        expect(compacte.champ).toBeGreaterThan(etendue.champ); // le texte prend la place rendue
        expect(await page.evaluate(() => window.obtenirPreference('paletteRetroactionCompacte'))).toBe(true);

        await page.locator('#retro-outil-options').tap();
        await expect(page.locator('#optionsRetroaction')).toBeVisible();
        await expect(page.locator('#retro-outil-options')).toHaveAttribute('aria-expanded', 'true');
        await page.locator('#retro-outil-options').tap();
        await expect(page.locator('#optionsRetroaction')).toBeHidden();

        await page.locator('#retro-pli-mot').tap();
        await expect(page.locator('#motPourEtudiant1')).toBeVisible();
        await expect(page.locator('#retro-pli-mot')).toHaveAttribute('aria-expanded', 'true');
        // Spécifique : « Copier tout » seul, comme le pied de l'étendue.
        await page.locator('#travaux-palette-eval-retro .retro-vues-radios label', { hasText: 'Spécifique' }).tap();
        expect((await etat()).entete).toEqual(['retro-outil-copierTout']);
        if (process.env.CAPTURES === '1') await page.screenshot({ path: process.env.DOSSIER_CAPTURES + '/lotB-4-retroaction-compacte.png' });
    });
});

test.describe('« Optimiser l’espace »', () => {
    // Une disposition posée à la main avant le lot (clés de la 1.276) : c'est elle que « Rétablir » doit retrouver.
    const POSEE = {
        'travaux-palette-eval-droite-geometrie-2': { left: '40px', right: 'auto', top: '60px', width: '330px', height: '' },
        'travaux-palette-eval-retro-geometrie-2': { left: '500px', right: 'auto', top: '30px', width: '300px', height: '400px' }
    };

    test('en Évaluer : Évaluation et Rétroaction compactes, empilées à droite sur 420 pt, la copie s’arrête avant ; « Rétablir » rend les places et les versions', async ({ page }) => {
        await ouvrir(page, { geometrie: POSEE });
        const avant = await palettes(page);
        expect(avant.evaluation).toMatchObject({ gauche: 40, haut: 60, largeur: 330, compacte: false });
        expect(avant.retroaction).toMatchObject({ gauche: 500, haut: 30, largeur: 300, hauteur: 400, compacte: false });
        await expect(page.locator('#travaux-btn-optimiser')).toHaveAttribute('title', 'Optimiser l’espace');

        await optimiser(page, true);
        await expect(page.locator('#travaux-btn-optimiser')).toHaveAttribute('title', 'Rétablir ma disposition');
        const rangee = await palettes(page);
        expect(rangee.evaluation).toMatchObject({ droite: 8, haut: 8, largeur: 420, compacte: true });
        expect(rangee.retroaction).toMatchObject({ droite: 8, largeur: 420, bas: 8, compacte: true });
        expect(rangee.retroaction.haut).toBe(rangee.evaluation.haut + rangee.evaluation.hauteur + 8); // empilées, sans se couvrir
        expect(rangee.copie.droite).toBe(436); // la copie s'arrête avant les palettes
        // … et la page elle-même, à « pleine largeur », tient dans ce qui reste : elle ne glisse pas sous les palettes.
        await page.waitForFunction(() => {
            const cadre = document.getElementById('travaux-canvas-container').getBoundingClientRect();
            const feuille = document.querySelector('#travaux-canvas-container canvas').getBoundingClientRect();
            return feuille.width > cadre.width * 0.8 && feuille.width <= cadre.width && feuille.right <= cadre.right + 0.5;
        }, null, { timeout: 5000 });
        // La disposition d'avant n'est pas écrasée : elle attend sous sa clé.
        expect(await page.evaluate((cles) => cles.map((k) => JSON.parse(localStorage.getItem(k)).left), Object.keys(POSEE))).toEqual(['40px', '500px']);
        if (process.env.CAPTURES === '1') await page.screenshot({ path: process.env.DOSSIER_CAPTURES + '/lotB-5-optimise-evaluer.png' });

        // La copie suivante garde la disposition rangée.
        await page.evaluate(() => window.travauxUI.basculerMode('annoter'));
        await page.evaluate(() => window.travauxUI.basculerMode('evaluer'));
        await page.waitForFunction(() => window.travauxBarreEvaluer.estMontee() && !!document.getElementById('travaux-palette-eval-retro'));
        expect((await palettes(page)).evaluation).toMatchObject({ droite: 8, haut: 8, largeur: 420, compacte: true });
        await expect(page.locator('#travaux-btn-optimiser')).toHaveAttribute('aria-pressed', 'true');

        await optimiser(page, false);
        const apres = await palettes(page);
        expect(apres.evaluation).toEqual(avant.evaluation);
        expect(apres.retroaction).toEqual(avant.retroaction);
        expect(apres.copie.droite).toBe(0);
    });

    test('une grille de huit critères : l’Évaluation rangée s’arrête à la moitié de la zone et défile, la Rétroaction garde sa place sous elle', async ({ page }) => {
        await ouvrir(page, { nomsCriteres: ['Structure', 'Rigueur', 'Plausibilité', 'Nuance', 'Français écrit', 'Sources', 'Style', 'Présentation'] });
        await optimiser(page, true);
        const m = await palettes(page);
        const zone = await page.evaluate(() => document.getElementById('travaux-zone-canvas').clientHeight);
        const corps = await page.evaluate(() => {
            const c = document.querySelector('#travaux-palette-eval-droite .palette-flottante-contenu');
            c.scrollTop = 9999;
            return { defile: c.scrollHeight > c.clientHeight + 1, descendu: c.scrollTop > 0 };
        });
        expect(m.evaluation.hauteur).toBe(Math.round(zone / 2));
        expect(corps).toEqual({ defile: true, descendu: true });
        expect(m.retroaction.haut).toBe(m.evaluation.haut + m.evaluation.hauteur + 8);
        expect(m.retroaction.bas).toBe(8);
        expect(m.retroaction.hauteur).toBeGreaterThan(300);
    });

    test('palettes à gauche (préférence) : rangées contre le bord gauche, la copie à droite, l’icône retournée', async ({ page }) => {
        await ouvrir(page, { preferences: { cotePalettes: 'gauche' } });
        await optimiser(page, true);
        const rangee = await palettes(page);
        expect(rangee.evaluation).toMatchObject({ gauche: 8, haut: 8, largeur: 420 });
        expect(rangee.retroaction).toMatchObject({ gauche: 8, largeur: 420 });
        expect(rangee.copie).toEqual({ gauche: 436, droite: 0 });
        await expect(page.locator('#travaux-btn-optimiser')).toHaveClass(/palettes-a-gauche/);
        if (process.env.CAPTURES === '1') await page.screenshot({ path: process.env.DOSSIER_CAPTURES + '/lotB-6-optimise-gauche.png' });
        await optimiser(page, false);
    });

    test('en Annoter : Codes et Tampons compactes, empilées ; l’état d’Évaluer n’est pas touché ; « Rétablir » rend l’étendue', async ({ page }) => {
        await ouvrir(page);
        await page.evaluate(() => window.travauxUI.basculerMode('annoter'));
        await page.waitForFunction(() => !!document.getElementById('travaux-palette-erreurs-fr') && !!document.getElementById('travaux-palette-tampons'));
        const lire = () => page.evaluate(() => {
            const zone = document.getElementById('travaux-zone-canvas').getBoundingClientRect();
            return ['travaux-palette-erreurs-fr', 'travaux-palette-tampons'].map((id) => {
                const p = document.getElementById(id), r = p.getBoundingClientRect();
                return { droite: Math.round(zone.right - r.right), haut: Math.round(r.top - zone.top), bas: Math.round(r.bottom - zone.top), compacte: /-compacte/.test(p.className) };
            });
        });
        const avant = await lire();
        expect(avant.map((p) => p.compacte)).toEqual([false, false]);
        await optimiser(page, true);
        const [codes, tampons] = await lire();
        expect(codes).toMatchObject({ droite: 8, haut: 8, compacte: true });
        expect(tampons).toMatchObject({ droite: 8, compacte: true });
        expect(tampons.haut).toBe(codes.bas + 8);
        expect(await page.evaluate(() => [window.travauxDisposition.estOptimisee('annoter'), window.travauxDisposition.estOptimisee('evaluer')])).toEqual([true, false]);
        if (process.env.CAPTURES === '1') await page.screenshot({ path: process.env.DOSSIER_CAPTURES + '/lotB-7-optimise-annoter.png' });
        await optimiser(page, false);
        expect(await lire()).toEqual(avant);
    });

    test('à l’arrivée de la 1.276 : la géométrie d’Évaluer posée avant le lot est ignorée, et laissée telle quelle', async ({ page }) => {
        const ANCIENNE = { 'travaux-palette-eval-droite-geometrie': { left: '5px', right: 'auto', top: '300px', width: '250px', height: '' } };
        await ouvrir(page, { geometrie: ANCIENNE });
        const p = await palettes(page);
        expect(p.evaluation.gauche).not.toBe(5);
        expect(p.evaluation.haut).toBe(12);
        // Contre la Rétroaction, à droite : la place d'ouverture.
        expect(p.evaluation.droite).toBe(p.retroaction.largeur + 12 + 8);
        expect(await page.evaluate(() => localStorage.getItem('travaux-palette-eval-droite-geometrie'))).toBe(JSON.stringify(ANCIENNE['travaux-palette-eval-droite-geometrie']));
    });
});

// LA COPIE PREND TOUTE LA LARGEUR LIBRE (1.278 ; demande de Grégoire du 16 déc. 2026, captures d'iPad à l'appui).
// Palettes rangées, la copie s'ajustait à la HAUTEUR en Annoter (une bande vide de chaque côté) et à la largeur moins
// 40 pt en Évaluer (20 pt de chaque côté), centrée en hauteur : le haut de la page était hors de vue. Elle va maintenant
// du bord de l'écran aux palettes, dans les deux modes, et montre son haut. Ensuite, le zoom reste à l'utilisateur.
test.describe('« Optimiser l’espace » : la copie prend toute la largeur libre', () => {
    /** La feuille dans son cadre, et la palette la plus proche : des écarts en px, arrondis. */
    const mesurer = (page, idsPalettes) => page.evaluate((ids) => {
        const cadre = document.getElementById('travaux-canvas-container');
        const c = cadre.getBoundingClientRect();
        const f = cadre.querySelector('canvas').getBoundingClientRect();
        const pal = ids.map((id) => document.getElementById(id).getBoundingClientRect());
        const droiteVue = c.left + cadre.clientLeft + cadre.clientWidth; // sans la barre de défilement d'un écran de bureau
        return {
            bandeGauche: Math.round(f.left - c.left), bandeDroite: Math.round(droiteVue - f.right), haut: Math.round(f.top - c.top),
            largeur: Math.round(f.width), libre: cadre.clientWidth,
            sousPalettes: pal.some((r) => f.left < r.right - 0.5 && f.right > r.left + 0.5 && c.left < r.right - 0.5 && Math.min(c.right, droiteVue) > r.left + 0.5),
            mode: window.travauxVisionneuse.getModeZoom()
        };
    }, idsPalettes);
    const remplie = async (page, ids) => {
        await expect.poll(async () => (await mesurer(page, ids)).mode).toBe('fill-width');
        await expect.poll(async () => { const m = await mesurer(page, ids); return [m.bandeGauche, m.bandeDroite, m.haut, m.sousPalettes]; }, { timeout: 5000 })
            .toEqual([0, 0, 0, false]);
        return mesurer(page, ids);
    };
    const EVALUER = ['travaux-palette-eval-droite', 'travaux-palette-eval-retro'];
    const ANNOTER = ['travaux-palette-erreurs-fr', 'travaux-palette-tampons'];
    const versAnnoter = async (page) => {
        await page.evaluate(() => window.travauxUI.basculerMode('annoter'));
        await page.waitForFunction(() => !!document.getElementById('travaux-palette-erreurs-fr') && !!document.getElementById('travaux-palette-tampons'));
    };

    test('en Évaluer : sans bande à gauche ni à droite, le haut de la page en vue, rien sous les palettes ; « Rétablir » rend l’ajustement à la hauteur', async ({ page }) => {
        await ouvrir(page);
        const avant = await mesurer(page, EVALUER);
        expect(avant.mode).toBe('fit-height');
        await optimiser(page, true);
        const m = await remplie(page, EVALUER);
        expect(m.largeur).toBe(m.libre);
        // 744 pt sur l'iPad ; un écran de bureau en retire sa barre de défilement.
        expect(m.libre).toBeLessThanOrEqual(1180 - 436);
        expect(m.libre).toBeGreaterThan(1180 - 436 - 20);
        if (process.env.CAPTURES === '1') await page.screenshot({ path: process.env.DOSSIER_CAPTURES + '/remplir-1-evaluer.png' });
        await optimiser(page, false);
        await expect.poll(async () => (await mesurer(page, EVALUER)).mode).toBe('fit-height');
        await expect.poll(async () => (await mesurer(page, EVALUER)).largeur).toBe(avant.largeur);
    });

    test('en Annoter : même chose, jusqu’aux palettes Codes et Tampons', async ({ page }) => {
        await ouvrir(page);
        await versAnnoter(page);
        await optimiser(page, true);
        const m = await remplie(page, ANNOTER);
        expect(m.largeur).toBe(m.libre);
        expect(m.libre).toBeGreaterThan(900); // les palettes d'Annoter sont étroites : la copie est plus large qu'en Évaluer
        if (process.env.CAPTURES === '1') await page.screenshot({ path: process.env.DOSSIER_CAPTURES + '/remplir-2-annoter.png' });
    });

    test('palettes à gauche : la copie va des palettes au bord droit', async ({ page }) => {
        await ouvrir(page, { preferences: { cotePalettes: 'gauche' } });
        await optimiser(page, true);
        const m = await remplie(page, EVALUER);
        expect(m.largeur).toBe(m.libre);
    });

    test('d’un mode à l’autre, rangés tous les deux : la copie reprend chaque fois la largeur libre du mode', async ({ page }) => {
        await ouvrir(page);
        await optimiser(page, true);
        const evaluer = await remplie(page, EVALUER);
        await versAnnoter(page);
        await optimiser(page, true);
        const annoter = await remplie(page, ANNOTER);
        expect(annoter.largeur).toBeGreaterThan(evaluer.largeur);
        await page.evaluate(() => window.travauxUI.basculerMode('evaluer'));
        await page.waitForFunction(() => window.travauxBarreEvaluer.estMontee() && !!document.getElementById('travaux-palette-eval-retro'));
        await expect.poll(async () => (await mesurer(page, EVALUER)).largeur).toBe(evaluer.largeur);
        await remplie(page, EVALUER);
    });

    test('ensuite, le zoom reste à l’utilisateur : un zoom arrière tient, la copie n’est pas ramenée à la pleine largeur', async ({ page }) => {
        await ouvrir(page);
        await optimiser(page, true);
        const pleine = await remplie(page, EVALUER);
        await page.evaluate(() => window.travauxVisionneuse.zoomArriere());
        await expect.poll(async () => (await mesurer(page, EVALUER)).mode).toBe('manual');
        const reduite = await mesurer(page, EVALUER);
        expect(reduite.largeur).toBeLessThan(pleine.largeur);
        // pause-gardee : rien ne doit arriver ; on laisse passer les rappels différés du recadrage (100 ms) avant de relire.
        await page.evaluate(() => new Promise((r) => setTimeout(r, 300)));
        expect((await mesurer(page, EVALUER)).largeur).toBe(reduite.largeur);
        await expect(page.locator('#travaux-btn-optimiser')).toHaveAttribute('aria-pressed', 'true');
    });
});
