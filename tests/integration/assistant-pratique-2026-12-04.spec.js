import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// 4 déc. 2026 — L'ASSISTANT DE PRATIQUE REPENSÉ (décisions de Grégoire du 29 nov.), dans l'application réelle.
// Rapport : plans de travail/RAPPORT-2026-12-04-assistant-de-pratique.md. L'unitaire
// (sentinelle-assistant-pratique-2026-12-04) juge la déduction, les verdicts et l'écriture un à un ; ici, les écrans :
// les trois portes, les trois cartes lues de la vue simple, le refus après « Choisir l'hybride », les réglages sous
// les mots de la fiche, une création de bout en bout par les vrais boutons, la modification ouverte sur le verdict,
// et la tenue de chaque écran à 1180 × 820 et à 820 × 1180. Noms fictifs.

const T = 'a2026';
const GC = 'GC_ASSIST';
const ECHELLE = { id: 'E_ASSIST', nom: 'Échelle fictive', niveaux: [
    { code: 'I', nom: 'Insuffisant', min: 0, max: 59, valeurCalcul: 50 }, { code: 'D', nom: 'En développement', min: 60, max: 74, valeurCalcul: 68 },
    { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 80 }, { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 92 }] };
const TEMOIN = { id: 'p-temoin', nom: 'Pratique témoin', type: 'standards', variante: 'n-meilleurs', pratiques: ['STD'], dansBibliotheque: true,
    auteur: 'Prénom Fictif', etablissement: 'Collège fictif', discipline: '101 Biologie', description: '', dateCreation: '2026-10-01T12:00:00.000Z',
    configuration: { approcheEvaluation: 'par-artefacts', echelleId: 'E_ASSIST', grilleId: null, portfolio: { nombreARetenir: 5, methodeSelection: 'meilleurs', minimumCompletion: 4 } },
    calcul_note: { methode: 'conversion_niveaux' },
    jetons: { actif: true, nombre: 3, delaiDuree: 5, delaiSurReprise: true, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' } };

async function ouvrir(page, pratiques = []) {
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && window.VueSimple && window.VueSimpleDonnees
        && typeof window.ouvrirWizardV2 === 'function', null, { timeout: 20000 });
    await page.evaluate(({ T, GC, ECHELLE, pratiques }) => {
        // security-ok: fixtures littérales du banc, aucune source externe.
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('cours', [{ id: 'cours-assist', codeCours: 'FRA101', titre: 'Cours fictif' }]);
        window.db.setSync(T + '_groupesCours', [{ id: GC, trimestreId: T, coursId: 'cours-assist', groupeNum: '01', actif: true }]);
        window.db.setSync(T + '_pratiquesConfigurables', pratiques);
        window.db.setSync(T + '_echellesTemplates', [ECHELLE]);
        window.db.setSync(T + '_productions', []);
        window.trimestreActif = T;
        window.db.setSync('trimestreActif', T);
        window.db.setSync('infoCours', { id: 'cours-assist', codeCours: 'FRA101', groupe: '01', _groupeCoursId: GC });
        window.db.setSync('groupeCoursActif', { id: GC, trimestreId: T });
    }, { T, GC, ECHELLE, pratiques });
}
const titre = (page) => page.locator('#wizard-v2-titre');
const etape = (page) => page.evaluate(() => window.wizardState.etapeActuelle);
const suivant = (page) => page.locator('#wizard-v2-btn-suivant').click();
const repondre = async (page, nom, valeur) => {
    await page.locator(`#modalWizardPratiqueV2 .wizard-v2-radio-card:has(input[name="${nom}"][value="${valeur}"])`).click();
    await suivant(page);
};
const lirePratiques = (page) => page.evaluate((T) => window.db.getSync(T + '_pratiquesConfigurables', []) || [], T);
const calcul = (p) => ({ type: p.type, variante: p.variante, configuration: p.configuration, calcul_note: p.calcul_note, reglesSpeciales: p.reglesSpeciales, jetons: p.jetons });

/** L'écran tient : la fenêtre dans l'écran, rien ne déborde en largeur, et le bouton du geste suivant se touche.
 *  44 px : la cible tactile de l'iPad. « Suivant → » mesurait 37 px jusqu'au 6 déc. ; le pied de l'assistant pose le plancher. */
async function tient(page, nom) {
    const m = await page.evaluate(() => {
        const f = document.querySelector('#modalWizardPratiqueV2 .modal-contenu').getBoundingClientRect();
        const boutons = ['wizard-v2-btn-suivant', 'wizard-v2-btn-creer'].map((id) => document.getElementById(id)).filter((b) => b && b.offsetParent !== null);
        const cartes = [...document.querySelectorAll('#modalWizardPratiqueV2 .wizard-v2-famille-choisir')];
        const cibles = boutons.concat(cartes);
        cibles.forEach((b) => b.scrollIntoView({ block: 'nearest' }));
        const dedans = cibles.map((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth && r.height >= 44; });
        const contenu = document.querySelector('#modalWizardPratiqueV2 .modal-contenu');
        return { gauche: f.left, droite: f.right, haut: f.top, bas: f.bottom, vw: window.innerWidth, vh: window.innerHeight,
            debordePage: document.documentElement.scrollWidth > window.innerWidth, debordeFenetre: contenu.scrollWidth > contenu.clientWidth + 1,
            cibles: cibles.length, dedans };
    });
    expect(m.gauche, nom + ' : la fenêtre commence dans l\'écran').toBeGreaterThanOrEqual(0);
    expect(m.droite, nom + ' : la fenêtre finit dans l\'écran').toBeLessThanOrEqual(m.vw);
    expect(m.haut, nom).toBeGreaterThanOrEqual(0);
    expect(m.bas, nom).toBeLessThanOrEqual(m.vh);
    expect(m.debordePage, nom + ' : la page ne défile pas en largeur').toBe(false);
    expect(m.debordeFenetre, nom + ' : la fenêtre ne défile pas en largeur').toBe(false);
    expect(m.cibles, nom + ' : un geste suivant existe').toBeGreaterThan(0);
    expect(m.dedans, nom + ' : chaque bouton du geste suivant se touche, 44 px au moins').toEqual(m.dedans.map(() => true));
}

/** Avance jusqu'au récapitulatif en remplissant ce qu'un écran exige (première réponse, « aucune » pour des cases). */
async function jusquAuRecapitulatif(page, aChaqueEcran) {
    const vus = [];
    for (let k = 0; k < 14; k++) {
        const e = await etape(page);
        vus.push(e);
        if (aChaqueEcran) await aChaqueEcran(e);
        if (await page.locator('#wizard-v2-btn-creer').isVisible()) return vus;
        await page.evaluate(() => {
            const m = document.getElementById('modalWizardPratiqueV2');
            const noms = {};
            [...m.querySelectorAll('input[type="radio"][name], input[type="checkbox"][name]')].forEach((r) => { (noms[r.name] = noms[r.name] || []).push(r); });
            Object.values(noms).forEach((groupe) => { if (!groupe.some((r) => r.checked)) (groupe.find((r) => r.value === 'aucune') || groupe[0]).click(); });
            [...m.querySelectorAll('input[type="text"], textarea')].filter((c) => c.offsetParent !== null && !c.value).forEach((c) => {
                c.value = 'Texte fictif'; c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true }));
            });
            [...m.querySelectorAll('select')].filter((s) => s.offsetParent !== null && !s.value).forEach((s) => {
                const o = [...s.options].find((x) => x.value && !x.disabled);
                if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); }
            });
        });
        await suivant(page);
        await page.waitForFunction((avant) => window.wizardState.etapeActuelle !== avant, e, { timeout: 4000 });
    }
    throw new Error('récapitulatif jamais atteint : ' + vus.join(' > '));
}

const TAILLES = [{ width: 1180, height: 820 }, { width: 820, height: 1180 }];

for (const taille of TAILLES) {
    test(`${taille.width} × ${taille.height} · « Décrire ma pratique » : je ne suis pas certain → points → reprise → meilleurs → verdict hybride → réglages → création`, async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await page.setViewportSize(taille);
        await ouvrir(page, [TEMOIN]);
        const avant = JSON.stringify((await lirePratiques(page))[0]);
        await page.evaluate(() => window.ouvrirWizardV2());

        await expect(titre(page)).toHaveText('Comment veux-tu créer ta pratique de notation ?');
        await expect(page.locator('#modalWizardPratiqueV2 .wizard-v2-card-title')).toHaveText(['Partir d\'un modèle', 'Je sais ce que je veux', 'Décrire ma pratique']);
        await page.locator('#modalWizardPratiqueV2 .wizard-v2-radio-card:has(input[name="porteEntree"][value="decrire"])').click();
        await tient(page, 'les trois portes');
        await suivant(page);

        await expect(titre(page)).toHaveText('Comment veux-tu construire la note de ton cours ?');
        await tient(page, 'la question 1');
        await repondre(page, 'constructionNote', 'pas-certain');
        await expect(titre(page)).toHaveText('Quand tu évalues une production, que cherches-tu à établir ?');
        await tient(page, 'la question unique');
        await repondre(page, 'gesteEvaluation', 'points');
        await expect(titre(page)).toHaveText('Une production peut-elle être reprise ?');
        await tient(page, 'la reprise');
        await repondre(page, 'repriseOfferte', 'oui');
        await expect(titre(page)).toHaveText('Quels résultats comptent dans la note ?');
        await tient(page, 'les résultats');
        await repondre(page, 'resultatsQuiComptent', 'meilleurs');

        await expect(titre(page)).toHaveText('Ta pratique est hybride');
        const verdict = page.locator('#modalWizardPratiqueV2 .wizard-v2-verdict');
        await expect(verdict).toContainText('La note s\'obtient encore par cumul, mais le résultat d\'une production n\'est pas définitif.');
        await expect(verdict).toContainText('Tu offres une possibilité de reprise, et ta règle ne retient que certains résultats.');
        await expect(verdict).toContainText('Si ce nom ne décrit pas ce que tu veux faire, tu peux revenir aux questions et changer une réponse.');
        await expect(verdict).not.toContainText('60');
        await expect(verdict.locator('button')).toHaveCount(0);   // en création, « ← Précédent » ramène aux questions
        await tient(page, 'le verdict');
        await suivant(page);

        // Les réglages portent les mots de la fiche et de la démarche « Construire une note », lus à leur source.
        // ↻ 1.320 (1er janv. 2027) : les jetons se disent comme dans la démarche (« Par étudiant·e », vide : sans compter),
        // aucun nombre n'est posé d'avance, et deux questions de la démarche s'ajoutent : le résultat qui compte après une
        // reprise, les jetons de délai.
        expect(await etape(page)).toBe('reglages-cumul');
        const fiche = await page.evaluate(() => ({ retenir: document.querySelector('label[for="mat-selection-nombre"]').textContent.trim(),
            inscription: window.VueSimple.MOTS.inscription, jetons: window.VueSimple.MOTS.reprise, compte: window.VueSimple.MOTS.repriseCompte }));
        const reglages = page.locator('#modalWizardPratiqueV2 #wizard-v2-contenu');
        for (const mot of [fiche.jetons.repriseTitre, fiche.jetons.parEtudiant, fiche.jetons.repriseVide, fiche.compte.question, fiche.compte.meilleur, fiche.compte.reprise,
            fiche.jetons.delaiTitre, fiche.jetons.delaiAide, fiche.jetons.delaiVide, fiche.jetons.duree]) await expect(reglages, mot).toContainText(mot);
        expect(await page.evaluate(() => ['nombreJetons', 'nbArtefactsRetenus', 'jetonsDelaiNombre', 'jetonsDelaiDuree'].map((c) => document.getElementById('wizardv2-' + c).value)
            .concat([document.querySelectorAll('#modalWizardPratiqueV2 input[type="radio"]:checked').length])), 'rien de rempli ni de coché d\'avance').toEqual(['', '', '', '', 0]);
        await expect(reglages).toContainText(fiche.retenir.replace(/\s*\*$/, ''));
        await expect(reglages).toContainText(fiche.inscription.question);
        await page.locator('#modalWizardPratiqueV2 .wizard-v2-radio-card:has(input[name="inscription"][value="points"])').click();
        await page.locator('#wizardv2-nombreJetons').fill('2');
        await page.locator('#wizardv2-nbArtefactsRetenus').fill('3');
        // Sans « Quel résultat compte après une reprise ? », l'écran ne passe pas et le dit.
        await page.locator('#wizard-v2-btn-suivant').click();
        expect(await etape(page)).toBe('reglages-cumul');
        await page.locator('#modalWizardPratiqueV2 .wizard-v2-radio-card:has(input[name="repriseCompte"][value="reprise"])').click();
        // Un délai sans sa durée : refusé avec les mots de la démarche.
        await page.locator('#wizardv2-jetonsDelaiNombre').fill('1');
        await page.locator('#wizard-v2-btn-suivant').click();
        expect(await etape(page)).toBe('reglages-cumul');
        await page.locator('#wizardv2-jetonsDelaiDuree').fill('3');
        await tient(page, 'les réglages');

        const vus = await jusquAuRecapitulatif(page, (e) => tient(page, 'l\'écran ' + e));
        expect(vus).toEqual(['reglages-cumul', 'echelle-performance', 'grille-criteres', 'copie-non-recevable', 'infos-base', 'recapitulatif']);   // ↻ #1176 : la question de la copie non recevable
        await page.locator('#wizard-v2-btn-creer').click();
        await expect.poll(async () => (await lirePratiques(page)).length).toBe(2);

        const [temoin, neuve] = await lirePratiques(page);
        expect(JSON.stringify(temoin), 'la pratique déjà enregistrée n\'est pas touchée').toBe(avant);
        expect(neuve.type).toBe('standards');
        expect(neuve.configuration.inscription).toBe('points');
        expect(neuve.configuration.portfolio).toMatchObject({ methodeSelection: 'meilleurs', nombreARetenir: 3 });
        expect(neuve.jetons).toMatchObject({ actif: true, nombreDelai: 1, delaiDuree: 3, nombreReprise: 2 });   // jetons séparés (7 déc. 2026) ; ↻ 1.320 : le délai répondu
        expect(neuve.configuration.repriseCompte).toBe('reprise');   // 1.320 : la réponse, écrite là où la démarche et la fiche l'écrivent
        expect(await page.evaluate((p) => { const f = window.familleDeduiteDeLaPratique(p); return [f.cle, f.hybrideParReprises]; }, neuve)).toEqual(['standards', true]);
        expect(erreurs).toEqual([]);
    });

    test(`${taille.width} × ${taille.height} · « Je sais ce que je veux » : les trois cartes de la vue simple, le refus après « Choisir l'hybride », l'alternative`, async ({ page }) => {
        const erreurs = [];
        page.on('pageerror', (e) => erreurs.push(e.message));
        await page.setViewportSize(taille);
        await ouvrir(page);
        await page.evaluate(() => window.ouvrirWizardV2());
        await repondre(page, 'porteEntree', 'famille');

        const MOTS = await page.evaluate(() => JSON.parse(JSON.stringify({ f: window.VueSimple.MOTS.familles, a: window.VueSimple.MOTS.alternative, h: window.VueSimple.MOTS.hybride, m: window.VueSimple.MOTS.modeles })));
        await expect(titre(page)).toHaveText(MOTS.f.titre);
        const cartes = page.locator('#modalWizardPratiqueV2 .wizard-v2-famille');
        await expect(cartes).toHaveCount(3);
        for (let i = 0; i < 3; i++) {
            await expect(cartes.nth(i).locator('.wizard-v2-famille-titre')).toHaveText(MOTS.f.cartes[i].titre);
            await expect(cartes.nth(i).locator('.wizard-v2-famille-accroche')).toHaveText(MOTS.f.cartes[i].accroche);
            await expect(cartes.nth(i).locator('dd')).toHaveText(MOTS.f.cartes[i].lignes);
            await expect(cartes.nth(i).locator('button')).toHaveText(MOTS.f.cartes[i].lien);
        }
        await expect(page.locator('#wizard-v2-btn-suivant')).toBeHidden();   // chaque carte a son bouton
        await tient(page, 'les trois cartes');
        if (taille.width >= 1000) {   // côte à côte quand la largeur le permet, l'une sous l'autre sinon
            const hauts = await cartes.evaluateAll((l) => l.map((c) => Math.round(c.getBoundingClientRect().top)));
            expect(new Set(hauts).size).toBe(1);
        }

        // « Choisir l'hybride », puis ni reprise ni règle qui retient : la pratique serait cumulative, l'assistant le dit.
        await cartes.nth(1).locator('button').click();
        await expect(titre(page)).toHaveText('Une production peut-elle être reprise ?');
        await repondre(page, 'repriseOfferte', 'non');
        await repondre(page, 'resultatsQuiComptent', 'tous');
        expect(await etape(page)).toBe('resultats-comptes');
        await expect(page.getByText(MOTS.h.cumulative)).toBeVisible();
        expect(await lirePratiques(page)).toEqual([]);

        // L'alternative : trois pratiques ; les deux premières portent le texte de la vue simple.
        await page.evaluate(() => { window.fermerWizardV2(); window.ouvrirWizardV2(); });
        await repondre(page, 'porteEntree', 'famille');
        await cartes.nth(2).locator('button').click();
        await expect(titre(page)).toHaveText(MOTS.a.titre);
        await expect(page.locator('#modalWizardPratiqueV2 .wizard-v2-card-title')).toHaveText(['Par spécifications', 'Par standards', 'Dénotation']);
        for (const m of MOTS.m) await expect(page.locator('#modalWizardPratiqueV2 #wizard-v2-contenu')).toContainText(m.texte);
        await page.locator('#modalWizardPratiqueV2 .wizard-v2-radio-card:has(input[name="decisionObjectif"][value="cibles"])').click();
        await tient(page, 'les trois pratiques de l\'alternative');
        await suivant(page);
        // « Par standards » : la question 3, avec ses seules réponses « meilleurs » et « récents ».
        await expect(titre(page)).toHaveText('Quels résultats comptent dans la note ?');
        await expect(page.locator('#modalWizardPratiqueV2 input[name="niveauRetenuCibles"]')).toHaveCount(2);
        await tient(page, 'la question 3 de « Par standards »');
        expect(erreurs).toEqual([]);
    });
}

test('la branche des objectifs : les trois verdicts nomment la pratique, sans « 60 % »', async ({ page }) => {
    await ouvrir(page);
    const attendus = {
        specifications: ['Par spécifications', 'Chaque tâche est acceptable ou pas encore acceptable, et la note dépend du nombre de tâches acceptables.'],
        cibles: ['Par standards', 'Tu situes l\'étudiant·e sur une échelle de niveaux pour chaque cible, et la note se construit d\'après les niveaux que l\'étudiant·e a démontrés pour chaque cible.'],
        denotation: ['Dénotation', 'Tu donnes une rétroaction sans chiffre pendant le trimestre, et tu poses toi-même la note du cours à la fin.']
    };
    for (const [type, [nom, raison]] of Object.entries(attendus)) {
        await page.evaluate(() => { window.fermerWizardV2(); window.ouvrirWizardV2(); });
        await repondre(page, 'porteEntree', 'decrire');
        await repondre(page, 'constructionNote', 'objectifs');
        await expect(titre(page)).toHaveText('Comment décides-tu qu\'un objectif est atteint ?');
        await repondre(page, 'decisionObjectif', type);
        expect(await etape(page)).toBe('verdict');
        expect((await titre(page).textContent()).toLowerCase()).toContain(nom.toLowerCase());
        const verdict = page.locator('#modalWizardPratiqueV2 .wizard-v2-verdict');
        await expect(verdict).toContainText('Ta pratique est une pratique alternative de notation (PAN) : la note ne s\'obtient pas par cumul de points.');
        await expect(verdict).toContainText(raison);
        await expect(verdict).not.toContainText('60');
    }
});

test('la modification s\'ouvre sur le verdict ; « Revenir aux questions » y ramène ; réenregistrer sans rien changer garde le calcul', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrir(page, [TEMOIN]);
    await page.evaluate(() => { window.afficherSection('conception'); window.afficherSousSection('conception-pratiques-notation'); });
    await page.evaluate((id) => window.editerPratique(id), TEMOIN.id);
    await page.waitForFunction(() => document.getElementById('modalWizardPratiqueV2')?.classList.contains('actif') && window.wizardState.modeEdition === true);

    expect(await etape(page)).toBe('verdict');
    await expect(titre(page)).toHaveText('Ta pratique est hybride');
    await expect(page.locator('#modalWizardPratiqueV2 .wizard-v2-verdict')).toContainText('Tu offres une possibilité de reprise, et ta règle ne retient que certains résultats.');
    const revenir = page.locator('#modalWizardPratiqueV2 [data-action="wizardV2RevenirAuxQuestions"]');
    await expect(revenir).toBeVisible();
    await revenir.click();
    await expect(titre(page)).toHaveText('Comment veux-tu construire la note de ton cours ?');
    await expect(page.locator('#modalWizardPratiqueV2 input[name="constructionNote"][value="cumul"]')).toBeChecked();
    await suivant(page);
    await expect(page.locator('#modalWizardPratiqueV2 input[name="repriseOfferte"][value="oui"]')).toBeChecked();
    await suivant(page);
    await expect(page.locator('#modalWizardPratiqueV2 input[name="resultatsQuiComptent"][value="meilleurs"]')).toBeChecked();
    await suivant(page);
    await expect(titre(page)).toHaveText('Ta pratique est hybride');

    const vus = await jusquAuRecapitulatif(page);
    expect(vus[0]).toBe('verdict');
    expect(vus[1]).toBe('reglages-cumul');
    await page.locator('#wizard-v2-btn-creer').click();
    await page.waitForFunction(() => !document.getElementById('modalWizardPratiqueV2').classList.contains('actif'), null, { timeout: 8000 });
    const apres = await lirePratiques(page);
    expect(apres).toHaveLength(1);
    expect(calcul({ ...apres[0], configuration: { ...apres[0].configuration, grilleId: null } })).toEqual(calcul(TEMOIN));   // la grille : voir plus bas
    // Retouche du 4 déc. au soir (règle 0 étendue) : l'objet ENTIER est celui d'avant, champ pour champ.
    // Seule exception admise : la grille. Le marcheur du banc en choisit une si le menu de l'écran est déjà rempli quand il
    // passe (il se remplit après une lecture différée) ; c'est alors une réponse changée, et son champ seul s'écrit.
    // Et la description : le marcheur remplit tout champ de texte vide (« Texte fictif »). Réponse changée, champ écrit.
    expect(apres[0].description).toBe('Texte fictif');
    expect({ ...apres[0], description: '', configuration: { ...apres[0].configuration, grilleId: null } }).toEqual(TEMOIN);
    expect(erreurs).toEqual([]);
});

// Finition du 6 déc. — la cible tactile. « Suivant → » mesurait 37 px de haut (trouvaille 4 du rapport) : sous les
// 44 px d'un doigt sur l'iPad. Mesuré ici sur le bouton lui-même, puis sur la rangée entière du pied.
for (const taille of TAILLES) {
    test(`${taille.width} × ${taille.height} · « Suivant → » offre une cible de 44 px au moins, comme les autres boutons du pied`, async ({ page }) => {
        await page.setViewportSize(taille);
        await ouvrir(page, [TEMOIN]);
        await page.evaluate(() => window.ouvrirWizardV2());
        const hauteurs = () => page.evaluate(() => [...document.querySelectorAll('#modalWizardPratiqueV2 .wizard-v2-actions .btn')]
            .filter((b) => b.offsetParent !== null).map((b) => ({ id: b.id, h: Math.round(b.getBoundingClientRect().height * 10) / 10 })));
        const juger = async (ecran, attendus) => {
            const vus = await hauteurs();
            expect(vus.map((b) => b.id), ecran + ' : les boutons du pied').toEqual(attendus);
            for (const b of vus) expect(b.h, ecran + ' : ' + b.id).toBeGreaterThanOrEqual(44);
            expect(new Set(vus.map((b) => b.h)).size, ecran + ' : la rangée garde une seule hauteur').toBe(1);
        };
        await juger('les trois portes', ['wizard-v2-btn-annuler', 'wizard-v2-btn-suivant']);
        await page.locator('#modalWizardPratiqueV2 .wizard-v2-radio-card:has(input[name="porteEntree"][value="decrire"])').click();
        await suivant(page);
        await juger('la question 1', ['wizard-v2-btn-annuler', 'wizard-v2-btn-precedent', 'wizard-v2-btn-suivant']);
        await repondre(page, 'constructionNote', 'pas-certain');
        await jusquAuRecapitulatif(page);
        await juger('le récapitulatif', ['wizard-v2-btn-annuler', 'wizard-v2-btn-precedent', 'wizard-v2-btn-creer']);
    });
}

// Retouche du 4 déc. au soir — la règle 0 étendue, par les vrais écrans. Les poids des deux blocs (70 et 30) diffèrent de
// ceux que l'assistant relisait des modalités d'évaluation (65 et 35 par défaut) : avant la retouche, réenregistrer les
// ramenait à 65 et 35, et la note pouvait changer.
const DEUX_BLOCS = { id: 'p-deux-blocs', nom: 'Deux blocs à 70 et 30', type: 'standards', variante: 'n-meilleurs', pratiques: ['STD'], dansBibliotheque: true,
    auteur: 'Prénom Fictif', etablissement: 'Collège fictif', discipline: '101 Biologie', description: 'Une description fictive.', dateCreation: '2026-10-01T12:00:00.000Z',
    configuration: { approcheEvaluation: 'par-artefacts', echelleId: 'E_ASSIST', grilleId: null,
        portfolio: { nombreARetenir: 6, methodeSelection: 'meilleurs', minimumCompletion: 5 },
        categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 70, regle: 'meilleurs' },
            obligatoires: { nombre: 3, ponderation: 30, repartition: 'ponderation', nonRemise: 'zero' } } },
    calcul_note: { methode: 'conversion_niveaux' }, jetons: { actif: false } };

test('deux blocs à 70 et 30 : rouverte et réenregistrée par l\'assistant sans réponse changée, la pratique garde ses poids et sa configuration', async ({ page }) => {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrir(page, [DEUX_BLOCS, TEMOIN]);
    await page.evaluate(() => { window.afficherSection('conception'); window.afficherSousSection('conception-pratiques-notation'); });
    await page.evaluate((id) => window.editerPratique(id), DEUX_BLOCS.id);
    await page.waitForFunction(() => document.getElementById('modalWizardPratiqueV2')?.classList.contains('actif') && window.wizardState.modeEdition === true);
    expect(await etape(page)).toBe('verdict');
    await jusquAuRecapitulatif(page);
    await page.locator('#wizard-v2-btn-creer').click();
    await page.waitForFunction(() => !document.getElementById('modalWizardPratiqueV2').classList.contains('actif'), null, { timeout: 8000 });
    const [deux, temoin] = await lirePratiques(page);
    expect(deux.configuration.categories).toEqual(DEUX_BLOCS.configuration.categories);
    expect(deux.configuration.portfolio).toEqual(DEUX_BLOCS.configuration.portfolio);
    // La grille est la seule réponse que le marcheur du banc peut changer en chemin (voir l'essai précédent).
    expect({ ...deux, configuration: { ...deux.configuration, grilleId: null } }).toEqual(DEUX_BLOCS);
    expect(temoin).toEqual(TEMOIN);
    expect(erreurs).toEqual([]);
});
