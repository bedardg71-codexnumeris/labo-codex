import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// ═══════════════════════════════════════════════════════════════════════════════════════════
// LOT modele-fourni-non-supprimable (22 nov. 2026) — dans la bibliothèque des pratiques, un modèle fourni avec
// l'application n'offre plus « Supprimer ».
//
// BUG VÉCU par Grégoire le 22 nov. 2026, 10 h 38, iPad, 1.254.0 : sous « Dans ta bibliothèque », la ligne « Modèle
// sommatif · par Gabarit Labo Codex » (puce #rature : l'identifiant SOM-litterature). « Supprimer » par le ⋮, puis par
// le bloc « Homonymes » : la fenêtre du codex, « Supprimer définitivement… Cette action est irréversible. », il
// confirme, la ligne est toujours là. Rejoué AVANT le correctif (Chromium du conteneur, faute de WebKit) : sa copie
// (`bibliothequePratiques`, même id que le prédéfini) est bien effacée, puis le prédéfini reprend la place à la
// lecture (`obtenirToutesLesPratiquesBibliotheque`) — même ligne, même bandeau.
//
// Ce que le banc fixe, dans le vrai index.html, par les vrais gestes :
//   · copie identique au modèle (le cas du bug) et modèle pur : ni ⋮ ni « Supprimer », la ligne dit « fourni avec
//     l'application » ; pas de groupe « Homonymes » avec la pratique du trimestre de même nom ; la fonction appelée
//     directement refuse et n'efface rien ;
//   · avec un dossier, le ⋮ garde « Classer dans », sans « Supprimer » ni séparateur orphelin ;
//   · copie DIFFÉRENTE du modèle : rien ne change (le geste à lui offrir est une proposition, pas encore tranchée) ;
//   · une pratique qui appartient à l'enseignant·e : « Supprimer » et la suppression, inchangés ;
//   · deux pratiques de même nom DANS CE TRIMESTRE : le groupe reste (seul le côté bibliothèque est filtré).
// Noms fictifs. Contexte Playwright neuf à chaque essai.
//
// Les mots « fourni avec l'application » sont validés par Grégoire (22 nov. 2026) ; constante MENTION ci-dessous.
//
// BREAK-TESTS : voir le rapport du lot (plans de travail/RAPPORT-2026-11-22-modele-fourni-non-supprimable.md).
// ═══════════════════════════════════════════════════════════════════════════════════════════

const SEL = '#modalBibliothequePratiques';
const MENTION = 'fourni avec l\'application';
const ID_MODELE = 'SOM-litterature';
// ↻ 28 nov. 2026 (second lot du renommage) : le modèle s'appelle « Modèle cumulatif » ; `copie: 'ancienne'` sème la copie
// rangée sous l'ancienne paire (celle de l'iPad de Grégoire), que la garde tient pour intacte et que la lecture affiche au
// nom courant, sans rien écrire.
const NOM = 'Modèle cumulatif';
const ANCIENNE = { nom: 'Modèle sommatif', description: 'Pour débuter avec une pratique sommative' };

/**
 * Démo, Conception › Pratiques, puis le décor : `copie` = 'identique' | 'ancienne' | 'differente' | null (la copie du modèle
 * dans `bibliothequePratiques`) ; `homonyme` = une pratique du trimestre nommée comme le modèle, sans parenté.
 */
async function ouvrir(page, { copie = null, homonyme = false, dossier = false, modeleAdopte = false, extraBiblio = [] } = {}) {
    const dialogues = [];
    page.on('dialog', async (d) => { dialogues.push(d.message()); await d.accept(); });
    await page.setViewportSize({ width: 1440, height: 900 });
    await suivreLesReactions(page);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => { await window.activerModeDemo(); });
    await attendreRepos(page);
    await page.evaluate(() => naviguerVers('conception', 'pratiques-notation'));
    await attendreRepos(page);
    await page.evaluate(async ({ copie, homonyme, dossier, modeleAdopte, extraBiblio, idModele, nom, ancienne }) => {
        // La fenêtre du codex (#1007) a ses propres bancs : ici, on compte seulement qu'elle a été appelée.
        window.__codex = 0;
        Codex.proposerAvantSuppression = async () => { window.__codex++; return true; };
        window.__infos = [];
        notifications.info = (...a) => { window.__infos.push(a.join(' | ')); };

        const biblio = [];
        if (copie) {
            const modele = JSON.parse(JSON.stringify(window.MODELES_PRATIQUES_PREDEFINIS[idModele]));
            // Les champs de tenue qu'une copie porte réellement (ajout, licence) : ils ne la rendent pas différente.
            Object.assign(modele, { dansBibliotheque: true, dateAjoutBiblio: '2026-10-01T12:00:00.000Z',
                metadata_cc: { licence: 'CC BY-NC-SA 4.0', auteur_original: 'Gabarit Labo Codex' } });
            if (copie === 'differente') {
                modele.configuration.evaluations = [{ id: 1, nom: 'Travail unique', type: 'travail', ponderation: 100 }];
            }
            if (copie === 'ancienne') Object.assign(modele, ancienne);
            biblio.push(modele);
        }
        await db.set('bibliothequePratiques', biblio.concat(extraBiblio));   // security-ok: fixture littérale écrite par le banc, aucune source externe
        const trimestre = db.getSync(cle('pratiquesConfigurables'), []) || [];
        // Le modèle adopté tel quel (« Utiliser dans ce trimestre » garde son id) : intact, mais à l'enseignant·e.
        if (modeleAdopte) {
            trimestre.push(Object.assign(JSON.parse(JSON.stringify(window.MODELES_PRATIQUES_PREDEFINIS[idModele])),
                { dansBibliotheque: true, dateAjout: '2026-10-01T12:00:00.000Z' }));
        }
        if (homonyme) {
            trimestre.push({ id: 'pratique_banc_homonyme', nom, type: 'sommative', pratiques: ['SOM'],
                dansBibliotheque: true, configuration: {} });
        }
        await db.set(cle('pratiquesConfigurables'), trimestre);   // security-ok: fixture littérale écrite par le banc, aucune source externe
        if (dossier) window.repertoiresBibliotheque.creer('Dossier fictif', 'pratiques');
    }, { copie, homonyme, dossier, modeleAdopte, extraBiblio, idModele: ID_MODELE, nom: NOM, ancienne: ANCIENNE });
    await page.locator('#conception-pratiques-notation button[data-action="afficherBibliothequePratiques"]').click();
    await expect(page.locator(SEL + ' .biblio2-fenetre')).toBeVisible();
    return dialogues;
}

const rangeeBiblio = (page, nom) => page.locator(SEL + ' .biblio2-panneau--bibliotheque .biblio2-liste').first()
    .locator(':scope > .biblio2-rangee', { has: page.locator('.biblio2-rangee-nom', { hasText: nom }) });
const groupeDoublon = (page, nom) => page.locator(SEL + ' .biblio-doublon-groupe', { hasText: '« ' + nom + ' »' });
const idsBibliotheque = (page) => page.evaluate(() => (db.getSync('bibliothequePratiques', []) || []).map(p => p.id));

const LIBELLES_CAS = { identique: 'avec sa copie identique (le cas du 22 nov.)', ancienne: 'avec sa copie rangée sous l’ancienne paire nom et description (le cas du 28 nov.)' };
for (const cas of ['identique', 'ancienne', null]) {
    test(`modèle fourni ${cas ? LIBELLES_CAS[cas] : 'pur, sans copie'} : ni ⋮ ni « Supprimer », la mention ; pas de groupe « Homonymes » ; la fonction refuse et n'efface rien`, async ({ page }) => {
        test.setTimeout(90000);
        const dialogues = await ouvrir(page, { copie: cas, homonyme: true });

        const r = rangeeBiblio(page, NOM);
        await expect(r).toHaveCount(1);
        await expect(r.locator('.biblio2-rangee-meta')).toHaveText('Cumulative · ' + MENTION);
        await expect(r.locator('.biblio2-kebab'), 'aucun ⋮ : il n’aurait rien à offrir').toHaveCount(0);
        await expect(r.locator('.biblio2-passage'), '« Utiliser dans ce trimestre » reste').toHaveCount(1);
        await expect(page.locator(SEL + ' .biblio2-panneau--bibliotheque').getByRole('menuitem', { name: 'Supprimer de ma bibliothèque' })).toHaveCount(0);

        // Le bloc « Homonymes » ne met plus en regard la pratique du trimestre et le modèle fourni.
        await expect(groupeDoublon(page, NOM)).toHaveCount(0);
        await expect(page.locator(SEL + ' .biblio-doublon-action[data-param="' + ID_MODELE + '"]')).toHaveCount(0);

        // Garde de la fonction (appelée directement) : pas de question, rien d'effacé, le message existant.
        const avant = await idsBibliotheque(page);
        expect(avant).toEqual(cas ? [ID_MODELE] : []);
        await page.evaluate((id) => window.supprimerPratiqueDeBibliothequePartagee(id), ID_MODELE);
        await attendreRepos(page);
        expect(await idsBibliotheque(page), 'aucune donnée effacée').toEqual(avant);
        if (cas === 'ancienne') {
            // L'affichage est une lecture : la copie rangée garde son ancienne paire, rien n'est réécrit.
            await expect(rangeeBiblio(page, ANCIENNE.nom)).toHaveCount(0);
            expect(await page.evaluate(() => (db.getSync('bibliothequePratiques', []) || []).map(p => ({ nom: p.nom, description: p.description }))),
                'la copie rangée n’est pas réécrite').toEqual([ANCIENNE]);
        }
        expect(dialogues, 'aucune question de suppression').toEqual([]);
        expect(await page.evaluate(() => window.__codex), 'la fenêtre du codex ne s’ouvre pas').toBe(0);
        expect(await page.evaluate(() => window.__infos)).toEqual([
            'Gabarit prédéfini | Ce gabarit est fourni par défaut avec l\'application et ne peut pas être supprimé. Il se réinjecte automatiquement au rafraîchissement.'
        ]);
    });
}

test('modèle fourni, avec un dossier : le ⋮ garde « Classer dans », sans « Supprimer » ni séparateur', async ({ page }) => {
    test.setTimeout(90000);
    await ouvrir(page, { copie: 'identique', dossier: true });
    const r = rangeeBiblio(page, NOM);
    await r.locator('.biblio2-kebab').click();
    const menu = page.locator(SEL + ' .biblio-menu-popover.actif');
    await expect(menu.locator('.biblio-menu-item')).toHaveText(['Classer dans : Dossier fictif']);
    await expect(menu.locator('.biblio-menu-separateur')).toHaveCount(0);
});

// ↻ 4 déc. 2026 (lot f, point 6) : pour la copie MODIFIÉE d'un modèle fourni, le geste s'appelle « Revenir au modèle
// d'origine », sa question dit que les modifications seront perdues et que le modèle revient tel qu'il est fourni ; le codex
// est proposé avant ; le mécanisme est le même, et la bibliothèque montre le modèle d'origine tout de suite.
// BREAK-TESTS (joués le 5 déc. 2026, puis remis) :
//   M1 le libellé du menu remis à « Supprimer de ma bibliothèque »          → les deux essais ci-dessous rouges ;
//   M2 la question remise à l'ancienne (« Supprimer définitivement… »)       → les deux essais rouges ;
//   M3 la question qui nomme le modèle à la place de la copie               → l'essai « copie modifiée ET renommée » rouge.
test('copie MODIFIÉE du modèle : le geste s’appelle « Revenir au modèle d’origine », la question le dit, et le modèle reprend sa place tout de suite', async ({ page }) => {
    test.setTimeout(90000);
    const dialogues = await ouvrir(page, { copie: 'differente', homonyme: true });

    const r = rangeeBiblio(page, NOM);
    await expect(r.locator('.biblio2-rangee-meta')).toHaveText(/^Cumulative · par Gabarit Luciole/);   // l'ancien auteur du stock, dit au nouveau nom (8 déc. 2026)
    await expect(groupeDoublon(page, NOM).locator('.biblio-doublon-action[data-param="' + ID_MODELE + '"]', { hasText: 'Supprimer' })).toHaveCount(1);
    await r.locator('.biblio2-kebab').click();
    const menu = page.locator(SEL + ' .biblio-menu-popover.actif');
    await expect(menu.getByRole('menuitem', { name: 'Supprimer de ma bibliothèque' })).toHaveCount(0);
    await menu.getByRole('menuitem', { name: 'Revenir au modèle d\'origine' }).click();
    await attendreRepos(page);

    expect(dialogues).toEqual(['Revenir au modèle d\'origine « ' + NOM + ' » ?\n\n'
        + 'Les modifications apportées à la pratique « ' + NOM + ' » dans ta bibliothèque seront perdues. '
        + 'Le modèle « ' + NOM + ' » revient dans ta bibliothèque tel qu\'il est fourni avec l\'application.\n\n'
        + 'Cette action est irréversible.']);
    expect(await page.evaluate(() => window.__codex), 'le codex est proposé avant la question (#1007)').toBe(1);
    expect(await idsBibliotheque(page), 'la copie modifiée est effacée, comme avant').toEqual([]);
    // Le modèle d'origine reprend sa place TOUT DE SUITE, sans rechargement : la fenêtre est toujours là, la ligne dit
    // « fourni avec l'application », et son ⋮ n'offre plus le geste.
    await expect(page.locator(SEL + ' .biblio2-fenetre')).toBeVisible();
    await expect(rangeeBiblio(page, NOM)).toHaveCount(1);
    await expect(rangeeBiblio(page, NOM).locator('.biblio2-rangee-meta')).toHaveText('Cumulative · ' + MENTION);
    await expect(rangeeBiblio(page, NOM).locator('.biblio2-kebab')).toHaveCount(0);
});

test('copie modifiée ET renommée : la question nomme la copie par SON nom, et le modèle par le sien', async ({ page }) => {
    test.setTimeout(90000);
    const dialogues = await ouvrir(page, { copie: 'differente' });
    await page.evaluate(async () => {
        const b = db.getSync('bibliothequePratiques', []) || [];
        b[0].nom = 'Cumulative de Camille Fictive';
        await db.set('bibliothequePratiques', b);   // security-ok: fixture littérale écrite par le banc, aucune source externe
        await afficherBibliothequePratiques();
    });
    await attendreRepos(page);
    const r = rangeeBiblio(page, 'Cumulative de Camille Fictive');
    await r.locator('.biblio2-kebab').click();
    await page.locator(SEL + ' .biblio-menu-popover.actif').getByRole('menuitem', { name: 'Revenir au modèle d\'origine' }).click();
    await attendreRepos(page);
    expect(dialogues[dialogues.length - 1]).toContain('Revenir au modèle d\'origine « ' + NOM + ' » ?');
    expect(dialogues[dialogues.length - 1]).toContain('à la pratique « Cumulative de Camille Fictive » dans ta bibliothèque seront perdues');
    await expect(rangeeBiblio(page, 'Cumulative de Camille Fictive')).toHaveCount(0);
    await expect(rangeeBiblio(page, NOM).locator('.biblio2-rangee-meta')).toHaveText('Cumulative · ' + MENTION);
});

test('une pratique qui appartient à l’enseignant·e : « Supprimer » et la suppression, inchangés', async ({ page }) => {
    test.setTimeout(90000);
    const dialogues = await ouvrir(page, { extraBiblio: [{ id: 'PRAT_BANC_PERSO', nom: 'Pratique fictive personnelle',
        type: 'sommative', pratiques: ['SOM'], auteur: 'Auteur fictif', dansBibliotheque: true, configuration: {} }] });

    const r = rangeeBiblio(page, 'Pratique fictive personnelle');
    await expect(r.locator('.biblio2-rangee-meta')).toHaveText('Cumulative · par Auteur fictif');
    await r.locator('.biblio2-kebab').click();
    // ↻ 28 nov. 2026 : « Renommer » en tête (renommer-pratique-bibliotheque.spec.js).
    await expect(page.locator(SEL + ' .biblio-menu-popover.actif .biblio-menu-item')).toHaveText(['Renommer', 'Supprimer de ma bibliothèque']);
    await page.locator(SEL + ' .biblio-menu-popover.actif').getByRole('menuitem', { name: 'Supprimer de ma bibliothèque' }).click();
    await attendreRepos(page);

    expect(dialogues).toEqual(['Supprimer définitivement la pratique « Pratique fictive personnelle » de la bibliothèque ?\n\nCette action est irréversible.']);
    expect(await idsBibliotheque(page)).toEqual([]);
    await expect(rangeeBiblio(page, 'Pratique fictive personnelle')).toHaveCount(0);
});

test('deux pratiques de même nom DANS CE TRIMESTRE (dont le modèle adopté tel quel) : le groupe reste, avec ses gestes du trimestre', async ({ page }) => {
    test.setTimeout(90000);
    await ouvrir(page, { homonyme: true, modeleAdopte: true });

    const groupe = groupeDoublon(page, NOM);
    await expect(groupe).toHaveCount(1);
    await expect(groupe.locator('.biblio-doublon-exemplaire')).toHaveCount(2);
    await expect(groupe.locator('.biblio-doublon-lieu')).toHaveText(['Dans ce trimestre', 'Dans ce trimestre']);
    await expect(groupe.locator('.biblio-doublon-action[title="Supprimer définitivement de la Bibliothèque"]')).toHaveCount(0);
});
