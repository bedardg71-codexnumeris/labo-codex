import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { versLEtape } from './harness/etapes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LA FICHE D'UNE PRATIQUE SE COMPOSE SELON LES CHOIX QU'ON Y FAIT (décision de Grégoire, 2 déc. 2026).
// Inventaire : plans de travail/INVENTAIRE-2026-12-02-composition-de-la-fiche.md ; rapport : RAPPORT-2026-12-02-fiche-composee.md ;
// banc unitaire : tests/unit/fiche-composee-2026-12-02.test.js.
//   A  pour chaque forme, la liste EXACTE des réglages visibles, à 1180 × 820 et à 820 × 1180 : un réglage sans objet qui
//      reparaît la fait rougir, un réglage utile qui disparaît aussi ;
//   B  le chemin vécu, au toucher : créer une pratique, changer sa façon d'inscrire puis sa famille, voir la fiche se
//      recomposer sans rechargement ; revenir au choix d'avant et retrouver ce qui était inscrit ; rien de caché n'est effacé ;
//   C  les champs d'une famille cachée ne gardent pas les restes de la fiche ouverte juste avant ;
//   D  la page ne saute pas quand un bloc paraît au-dessus du champ touché ;
//   E  la pastille « Échelle » lit l'échelle comme le calcul ; les deux questions ne sont plus en capitales.
// Un espace neuf, né en vue simple (deux étudiant·es fictif·ves), jamais la démo : ses pratiques sont en lecture seule.

// `net::ERR_FAILED`, « Origin null… » : l'icône de l'assistant que le navigateur refuse depuis `file://` (voir
// fiche-complete-2026-12-02.spec.js, qui en porte la mesure).
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i, /net::ERR_FAILED/i,
    /Origin null is not allowed by Access-Control-Allow-Origin/i];
const LISTE = '9990001, Albatros, Ada\n9990002;Baobab;Boréal';

async function espaceNeuf(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    page.on('dialog', async (d) => { await d.accept(); });
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await versLEtape(page, 'classe');
    await page.fill('#vs-liste', LISTE);
    await page.locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(page.locator('#simple-classe-contenu .vs-succes')).toBeVisible();
    return erreurs;
}

/** Le chemin d'une personne : vue étendue › Conception › Pratiques › « + Nouvelle pratique » › « Modèle cumulatif ». */
async function modeleCumulatif(page) {
    // ↻ 30 déc. 2026 : une personne nouvelle arrive par l'onglet dans la vue concise ; ce banc juge la vue détaillée, choisie d'avance.
    await page.evaluate(() => window.VuesEcrans.choisir('conception-pratiques-notation', 'detaillee'));
    await page.locator('button[data-onglet="conception"]').click();
    await page.getByRole('button', { name: 'Pratiques', exact: true }).first().click();
    await page.locator('[data-action="creerNouvellePratique"]').click();
    await page.getByText("Partir d'un modèle", { exact: true }).click();
    await page.getByRole('button', { name: /Suivant/ }).click();
    await page.locator('label', { hasText: 'Modèle cumulatif' }).click();
    await page.getByRole('button', { name: /Suivant/ }).click();
    // 3 déc. 2026 (décision de Grégoire) : l'écran « Ta pratique de notation a été identifiée comme… » ne dit plus « Variante : Classique ».
    await expect(page.locator('.wizard-v2-recap-diagnostic')).toContainText('Cumulative');
    await expect(page.locator('.wizard-v2-recap-diagnostic')).not.toContainText('Variante');
    await page.locator('[data-action="creerPratiqueV2"]').click();
    await expect(page.locator('#menuPratiques option', { hasText: 'Modèle cumulatif' })).toHaveCount(1);
    await page.locator('#menuPratiques').selectOption({ label: 'Modèle cumulatif' });
    await expect(page.locator('#mat-titre-pratique')).toHaveText('Modèle cumulatif');
}

/** La pratique enregistrée (la première de l'espace), ou celle d'un id. */
const enregistree = (page, id) => page.evaluate((id) => {
    const liste = db.getSync(cle('pratiquesConfigurables'), []);
    return JSON.parse(JSON.stringify(id ? liste.find(p => p.id === id) : liste[0]));
}, id);

/**
 * CE QUE LA FICHE MONTRE : chaque réglage visible (un champ par son id ; un groupe de boutons radio par son nom), suivi de
 * « [verrou] » s'il est verrouillé ; puis les étapes de la chaîne. Les boutons de geste ne sont pas des réglages.
 */
const visibles = (page) => page.evaluate(() => {
    const racine = document.getElementById('conteneurEditionPratique');
    // Un accordéon replié garde ses champs dans la page, hauteur nulle : ils ne sont pas montrés.
    const visible = (el) => el.offsetParent !== null && el.getClientRects().length > 0 && !el.closest('.accordeon.ferme .accordeon-contenu, .accordeon.ferme .accordeon-content');
    const noms = [...racine.querySelectorAll('input, select, textarea')].filter(visible).map((el) => {
        const nom = el.type === 'radio' ? el.name : (el.id || el.name || el.className.split(' ').pop());
        return nom + (el.disabled ? ' [verrou]' : '');
    });
    const titres = [...racine.querySelectorAll('h3.carte-titre-bleu')].filter(visible).map((el) => el.textContent.trim().replace(/\s+/g, ' '));
    // 14 déc. 2026 (PR 141, #1146) : les caractères ✓ et ! de la chaîne restent dans `.bc-check`, cachés (`display: none`),
    // sous les icônes de Luciole ; le banc les rend visibles le temps de sa lecture, et lit la chaîne comme avant.
    const chaine = document.getElementById('chainePratique');
    const montrer = document.createElement('style');
    montrer.textContent = '#chainePratique .bc-check { display: inline !important; }';
    document.head.appendChild(montrer);
    const texteChaine = chaine.innerText.replace(/\s+/g, ' ').trim();
    montrer.remove();
    return { reglages: [...new Set(noms)], cartes: titres, chaine: texteChaine };
});

const toucher = async (page, selecteur) => {
    const cible = page.locator(selecteur);
    await cible.scrollIntoViewIfNeeded();
    await cible.tap();
};
/**
 * LA SOURIS DU BANC, POSÉE SUR LA CARTE DE LA CASE, ET LA CARTE AU REPOS (4 déc. 2026, mesuré sous WebKit, assemblage 1.266.0).
 * `.carte:hover` soulève une carte de 2 px en 0,2 s. Le clic sur « Créer » laisse la souris du banc à (607, 1065) ; la fiche
 * s'ouvre dessous, et la carte « L'inscription des résultats » (20,1048 → 800,1213) se retrouve survolée un peu plus tard,
 * quand WebKit refait son survol. Si le toucher du banc tombe pendant ce glissement, Playwright juge la case « not stable »,
 * réessaie, et SON réessai replace la case dans la fenêtre : la page défile de 664 px, 3 ms AVANT `touchstart`, sans un seul
 * appel de l'application (`scrollTo`, `scrollIntoView`, `focus` journalisés : aucun). Les essais D et F rougissaient alors
 * par intermittence, sur `main` (1.265.0) comme sur le lot des « i » : ce n'est pas un défilement de la fiche.
 * Sortir la souris de la fiche ne vaut pas mieux (mesuré, 9 rouges sur 10) : le toucher pose lui-même le survol sur la
 * carte, qui se soulève alors APRÈS la mesure (2 px). L'état stable est donc celui-ci : la carte survolée, soulevée, immobile.
 */
const carteDeLaCaseAuRepos = () => document.getElementById('mat-carte-inscription').matches(':hover')
    && [...document.querySelectorAll('#conteneurEditionPratique .carte')].every((carte) => carte.getAnimations().length === 0);
async function sourisSurLaCarteDeLaCase(page) {
    await page.locator('#mat-carte-inscription h3').first().hover();
    await page.waitForFunction(carteDeLaCaseAuRepos);
}
// ↻ RÉANCRÉ le 4 déc. 2026 (assemblage 1.265.0, premier passage sous WebKit) : l'en-tête d'un accordéon se CLIQUE, il ne se
// touche pas. Mesuré par une sonde : sous le WebKit de Playwright, `tap()` sur l'en-tête (chevron, titre, vide, centre) rend
// touchstart et touchend, AUCUN clic, et l'accordéon reste fermé ; `click()` l'ouvre. Un `<div>` n'y reçoit pas le clic de
// synthèse qu'un bouton ou un champ reçoit (les autres touchers du banc passent). Ce que le banc juge, la composition de la
// fiche, n'en dépend pas ; les réglages, eux, restent touchés. NON JUGÉ ICI : le toucher de l'en-tête sur un vrai iPad.
const ouvrirJetons = async (page) => {
    if (await page.locator('#mat-accordeon-jetons.ferme').count()) await page.locator('#mat-accordeon-jetons .accordeon-header').click();
    await expect(page.locator('#mat-accordeon-jetons.ferme')).toHaveCount(0);
    await expect(page.locator('#mat-jetons-actif')).toBeVisible();
};
const choisirType = async (page, type) => {
    await page.locator('#mat-pratique-type').selectOption(type);
    await page.waitForFunction((t) => (db.getSync(cle('pratiquesConfigurables'), [])[0] || {}).type === t, type);
};

/** Une pratique posée dans l'espace sans passer par l'assistant (une forme qu'il faudrait dix écrans pour créer), puis ouverte. */
async function poserEtOuvrir(page, pratique, autres) {
    await page.evaluate(async ({ pratique, autres }) => {
        for (const [collection, objet] of Object.entries(autres || {})) db.setSync(cle(collection), (db.getSync(cle(collection), []) || []).concat([objet]));   // security-ok: objets fictifs forgés par le banc
        db.setSync(cle('pratiquesConfigurables'), (db.getSync(cle('pratiquesConfigurables'), []) || []).concat([pratique]));   // security-ok: pratique fictive forgée par le banc
        await window.afficherListePratiquesMateriel();
        await window.chargerPratiquePourModif(pratique.id);
    }, { pratique, autres });
    await expect(page.locator('#mat-titre-pratique')).toHaveText(pratique.nom);
}
const ouvrir = async (page, id, nom) => {
    await page.evaluate((id) => window.chargerPratiquePourModif(id), id);
    await expect(page.locator('#mat-titre-pratique')).toHaveText(nom);
};

const ECHELLE_FICTIVE = { id: 'ech-fictive', nom: 'Échelle fictive', dansBibliotheque: true, niveaux: [
    { code: '0', nom: 'Sans donnée', min: 0, max: 0, valeurCalcul: 0 }, { code: 'I', nom: 'Insuffisant', min: 1, max: 59, valeurCalcul: 50 },
    { code: 'M', nom: 'Maîtrisé', min: 60, max: 100, valeurCalcul: 85 }] };
const ENSEMBLE_FICTIF = { id: 'ens-fictif', nom: 'Cibles fictives', cibles: [{ id: 'c1', etiquette: 'C1', enonce: 'Cible fictive', criteres: [], poids: 1, terminale: false }] };
const PAR_STANDARDS = { id: 'p-std', nom: 'Par standards fictive', type: 'cibles', pratiques: ['PAN'], calcul_note: { methode: 'niveaux_par_cible' }, dansBibliotheque: true,
    configuration: { type: 'cibles', ensembleCiblesId: 'ens-fictif', echelleId: 'ech-fictive', niveauSansDonnee: '0' } };

/* CE QUE CHAQUE FORME MONTRE. `[verrou]` : visible et verrouillé (un réglage qui a un sens, mais que l'état de la fiche
   n'offre pas). L'accordéon des jetons est replié, sauf pour CPJ. Le dernier titre de carte, « Système de jetons », n'est
   pas un titre de carte bleue : il n'est pas dans ces listes. */
/* ↻ 10 déc. 2026 (#1176) : « mat-sort-non-recevable » (écarter la copie ou lui mettre 0) se montre pour toutes les familles
   sauf la dénotation et « Par standards » (`FAMILLES_SANS_REGLE_NON_RECEVABLE_MAT`, `js/pratiques-gestion.js`). */
const TETE_SANS_REGLE = ['mat-pratique-nom', 'mat-pratique-type', 'mat-pratique-description', 'mat-pratique-discipline', 'mat-affichage-note', 'mat-notes-finales'];
const TETE = ['mat-pratique-nom', 'mat-pratique-type', 'mat-pratique-description', 'mat-pratique-discipline', 'mat-affichage-note', 'mat-sort-non-recevable', 'mat-notes-finales'];
/* ↻ 17 déc. 2026 (#1353) : « mat-sort-non-remis » (le non-remis compte pour 0 ou sort du calcul) se montre pour la cumulative
   seulement, entre la règle de la copie non recevable et « Notes finalisées ». */
const TETE_CUMULATIVE = ['mat-pratique-nom', 'mat-pratique-type', 'mat-pratique-description', 'mat-pratique-discipline', 'mat-affichage-note', 'mat-sort-non-recevable', 'mat-sort-non-remis', 'mat-notes-finales'];
const DEUX_BLOCS_TOUT_COMPTE = ['mat-bloc-selection-actif', 'mat-selection-regle [verrou]', 'mat-selection-nombre [verrou]', 'mat-selection-ponderation [verrou]',
    'mat-bloc-obligatoires-actif [verrou]', 'mat-obligatoires-repartition', 'mat-obligatoires-repartition [verrou]', 'mat-obligatoires-ponderation [verrou]',
    'mat-obligatoires-non-remise', 'mat-portfolio-minimum'];
const ATTENDU = {
    // Cumulative avec une grille : aucune échelle (sa méthode n'en exige pas) ; la seule case « En points ».
    CG: { reglages: [...TETE_CUMULATIVE, 'mat-inscription-points'], cartes: ['Informations de base', 'L’inscription des résultats', 'Structure des évaluations'],
        chaine: /^✓ Méthode Tous les résultats comptent, chacun à son poids , réglée ! Pondération 0 % , à régler ! Groupe-cours/ },
    // Cumulative en points : la carte de la structure (le renvoi aux pondérations) et l'étape « Pondération » partent.
    CP: { reglages: [...TETE_CUMULATIVE, 'mat-inscription-points'], cartes: ['Informations de base', 'L’inscription des résultats'],
        chaine: /^✓ Méthode Tous les résultats comptent, chacun à son poids , réglée ! Groupe-cours/ },
    // … avec des jetons de reprise : « Quel résultat compte après une reprise ? » paraît SOUS « Jetons de reprise », juste
    // avant « Évaluation originale » (suite des retouches, 4 déc. : deux réglages, deux lecteurs, côte à côte). Activer les
    // jetons n'ajoute rien à « L'inscription des résultats ». La reprise ciblée est cachée depuis #1152.
    CPJ: { reglages: [...TETE_CUMULATIVE, 'mat-inscription-points', 'mat-jetons-actif', 'mat-jetons-nombre-delai', 'mat-delai-duree', 'mat-delai-sur-reprise', 'mat-jetons-nombre-reprise', 'mat-reprise-compte', 'mat-reprise-originale'],
        cartes: ['Informations de base', 'L’inscription des résultats'], chaine: /^✓ Méthode Tous les résultats comptent, chacun à son poids , réglée ! Groupe-cours/ },
    // Hybride, venue d'une cumulative qui n'a jamais réglé de sélection : « tout compte », le bloc Obligatoires seul.
    HY: { reglages: [...TETE, 'mat-inscription', 'mat-echelle-id', ...DEUX_BLOCS_TOUT_COMPTE],
        cartes: ['Informations de base', 'L’inscription des résultats', 'Échelle de performance', 'Structure des évaluations'],
        chaine: /^✓ Méthode Une sélection de résultats compte, avec les obligatoires , réglée ! Échelle à choisir , à régler ! Groupe-cours/ },
    SP: { reglages: [...TETE, 'mat-echelle-id', 'mat-spec-seuil'], cartes: ['Informations de base', 'Échelle de performance', 'Structure des évaluations'],
        chaine: /^✓ Méthode Le nombre de tâches acceptables fixe la note , réglée ! Groupe-cours/ },
    DE: { reglages: [...TETE_SANS_REGLE, 'mat-echelle-id', 'editeur-cibles-nom', 'mat-den-suggestion', 'mat-den-grille'],
        cartes: ['Informations de base', 'Échelle de performance', 'Structure des évaluations'], chaine: /^✓ Méthode Tu fixes la note à la fin, d'après les cibles atteintes , réglée ! Groupe-cours/ },
    // Par standards : le type ne se change pas ici ; son échelle se lit dans sa section ; sans cible terminale, le double seuil est verrouillé.
    ST: { reglages: ['mat-pratique-nom', 'mat-pratique-type [verrou]', 'mat-pratique-description', 'mat-pratique-discipline', 'mat-affichage-note', 'mat-notes-finales',
        'mat-cibles-niveau-retenu', 'mat-cibles-double-seuil [verrou]'], cartes: ['Informations de base', 'Structure des évaluations'],
        chaine: /^✓ Méthode Un niveau par cible fixe la note , réglée ! Groupe-cours/ }
};

test.use({ hasTouch: true });

/** Les sept formes, jouées au toucher depuis un « Modèle cumulatif » neuf ; rend ce que la fiche montre pour chacune. */
async function jouerLesFormes(page) {
    const vues = {};
    vues.CG = await visibles(page);
    await toucher(page, '#mat-inscription-points');
    await page.waitForFunction(() => (db.getSync(cle('pratiquesConfigurables'), [])[0].configuration || {}).inscription === 'points');
    vues.CP = await visibles(page);
    await choisirType(page, 'standards');
    await expect(page.locator('#mat-bloc-obligatoires-actif')).toBeChecked();
    vues.HY = await visibles(page);
    await choisirType(page, 'specifications');
    vues.SP = await visibles(page);
    await poserEtOuvrir(page, PAR_STANDARDS, { echellesTemplates: ECHELLE_FICTIVE, ensemblesCibles: ENSEMBLE_FICTIF });
    vues.ST = await visibles(page);
    const cumulative = await enregistree(page);
    await ouvrir(page, cumulative.id, 'Modèle cumulatif');
    await choisirType(page, 'sommative');
    await ouvrirJetons(page);
    const dansLInscription = () => page.locator('#mat-carte-inscription').evaluate((c) => [...c.querySelectorAll('input, select, textarea, legend, p')]
        .filter((n) => n.offsetParent !== null).map((n) => n.id || n.name || n.textContent.trim()));
    const inscriptionAvant = await dansLInscription();
    await toucher(page, '#mat-jetons-actif');
    await expect(page.locator('#mat-reprise-compte')).toBeVisible();
    await expect(page.locator('#mat-badge-pratique')).toContainText('HYB');   // l'enregistrement est passé
    // Suite des retouches (4 déc.) : activer les jetons n'ajoute RIEN à « L'inscription des résultats » ; la question vit
    // dans « Système de jetons », avant « Évaluation originale », et chacun des deux réglages dit ce qu'il gouverne.
    expect(await dansLInscription()).toEqual(inscriptionAvant);
    expect(await page.locator('#mat-carte-inscription #mat-reprise-compte').count()).toBe(0);
    expect(await page.locator('#mat-contenu-jetons #mat-reprise-compte').count()).toBe(1);
    await expect(page.locator('#mat-reprise-compte-portee')).toHaveText('Ce réglage vaut pour les reprises inscrites au tableau.');
    await expect(page.locator('#mat-reprise-originale-portee')).toHaveText('Ce réglage vaut pour les reprises accordées par un jeton, sur une évaluation avec une grille.');
    await expect(page.locator('#mat-reprise-originale-portee')).toBeVisible();
    vues.CPJ = await visibles(page);
    // Dénotation, EN DERNIER : une pratique passée par elle garde son `calcul_note` (trouvaille F du rapport), et la chaîne
    // la dirait « PAN-Dénotation » pour toute la suite. Sans cible, le passage ne s'enregistre pas (trouvaille D) ; avec une, si.
    await page.locator('#mat-accordeon-jetons .accordeon-header').click();   // un en-tête se clique (voir `ouvrirJetons`)
    await expect(page.locator('#mat-accordeon-jetons.ferme')).toHaveCount(1);
    await page.locator('#mat-pratique-type').selectOption('denotation');
    await page.locator('#mat-den-cibles .editeur-cibles-nom').first().fill('Cible fictive');
    await page.locator('#mat-den-cibles .editeur-cibles-nom').first().blur();
    await page.waitForFunction((id) => db.getSync(cle('pratiquesConfigurables'), []).find(p => p.id === id).type === 'denotation', cumulative.id);
    vues.DE = await visibles(page);
    return vues;
}

for (const [largeur, hauteur] of [[1180, 820], [820, 1180]]) {
    test(`A · à ${largeur} × ${hauteur}, chaque forme montre exactement ses réglages, au toucher`, async ({ page }) => {
        test.setTimeout(90000);
        await page.setViewportSize({ width: largeur, height: hauteur });
        const erreurs = await espaceNeuf(page);
        await modeleCumulatif(page);
        const vues = await jouerLesFormes(page);
        for (const forme of Object.keys(ATTENDU)) {
            expect([forme, vues[forme].reglages], forme).toEqual([forme, ATTENDU[forme].reglages]);
            expect([forme, vues[forme].cartes], forme).toEqual([forme, ATTENDU[forme].cartes]);
            expect(vues[forme].chaine, forme).toMatch(ATTENDU[forme].chaine);
        }
        // Rien ne déborde : la fiche ne demande aucun défilement horizontal à cette largeur.
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        expect(erreurs).toEqual([]);
    });
}

test('B · le chemin vécu : la fiche se recompose au geste, sans rechargement ; cacher n\'efface rien ; revenir retrouve ce qui était inscrit', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 820, height: 1180 });
    const erreurs = await espaceNeuf(page);
    await modeleCumulatif(page);
    await page.evaluate(() => { window.__temoinSansRechargement = true; });

    // Sa façon d'inscrire : « En points ». Une description saisie, pas encore enregistrée, n'est pas perdue par la recomposition.
    await page.locator('#mat-pratique-description').pressSequentially('Description fictive');
    await toucher(page, '#mat-inscription-points');
    await expect(page.locator('#mat-carte-structure')).toBeHidden();
    await expect(page.locator('#mat-pratique-description')).toHaveValue(/Description fictive$/);
    await ouvrirJetons(page);
    await toucher(page, '#mat-jetons-actif');
    await toucher(page, 'input[name="mat-reprise-compte"][value="reprise"]');
    await page.waitForFunction(() => db.getSync(cle('pratiquesConfigurables'), [])[0].configuration.repriseCompte === 'reprise');

    // Sa famille : « Hybride ». La fiche montre l'échelle et les deux blocs ; ce que la cumulative portait reste enregistré.
    await choisirType(page, 'standards');
    await expect(page.locator('#mat-carte-echelle')).toBeVisible();
    await expect(page.locator('#mat-carte-structure')).toBeVisible();
    await toucher(page, '#mat-bloc-selection-actif');
    await page.waitForFunction(() => (db.getSync(cle('pratiquesConfigurables'), [])[0].configuration.categories || {}).actif === true);
    await page.locator('#mat-selection-nombre').fill('3');
    await page.locator('#mat-selection-nombre').blur();
    await page.waitForFunction(() => db.getSync(cle('pratiquesConfigurables'), [])[0].configuration.categories.selection.nombreARetenir === 3);
    const hybride = await enregistree(page);
    expect([hybride.configuration.inscription, hybride.configuration.repriseCompte, hybride.jetons.actif]).toEqual(['points', 'reprise', true]);

    // Une autre famille : « PAN-Spécifications ». Les deux blocs partent de l'écran, pas de la pratique.
    await choisirType(page, 'specifications');
    await expect(page.locator('#mat-construction-note')).toBeHidden();
    await expect(page.locator('#mat-carte-inscription')).toBeHidden();
    await page.locator('#mat-spec-seuil').fill('80');
    await page.locator('#mat-spec-seuil').blur();
    await page.waitForFunction(() => db.getSync(cle('pratiquesConfigurables'), [])[0].configuration.seuilAcceptable === 80);
    const specifications = await enregistree(page);
    expect(specifications.configuration.portfolio).toEqual(hybride.configuration.portfolio);
    expect(specifications.configuration.categories).toEqual(hybride.configuration.categories);
    expect([specifications.configuration.inscription, specifications.configuration.repriseCompte]).toEqual(['points', 'reprise']);

    // Revenir à « Hybride » : les deux blocs et le nombre inscrit sont là, et l'enregistrement ne les a pas changés.
    await choisirType(page, 'standards');
    await expect(page.locator('#mat-bloc-selection-actif')).toBeChecked();
    await expect(page.locator('#mat-bloc-obligatoires-actif')).toBeChecked();
    await expect(page.locator('#mat-selection-nombre')).toHaveValue('3');
    await expect(page.locator('#mat-inscription-points')).toBeChecked();
    const retourHybride = await enregistree(page);
    expect(retourHybride.configuration.portfolio).toEqual(hybride.configuration.portfolio);
    expect(retourHybride.configuration.categories).toEqual(hybride.configuration.categories);
    expect(retourHybride.configuration.seuilAcceptable).toBe(80);

    // Revenir à « Cumulative » : « En points » et « Le résultat de la reprise » sont là ; la structure reste cachée.
    await choisirType(page, 'sommative');
    await expect(page.locator('#mat-inscription-points')).toBeChecked();
    await expect(page.locator('input[name="mat-reprise-compte"][value="reprise"]')).toBeChecked();
    await expect(page.locator('#mat-carte-structure')).toBeHidden();
    await expect(page.locator('#mat-carte-echelle')).toBeHidden();
    const retour = await enregistree(page);
    expect([retour.type, retour.configuration.inscription, retour.configuration.repriseCompte]).toEqual(['sommative', 'points', 'reprise']);
    expect(retour.configuration.categories).toEqual(hybride.configuration.categories);

    // Après une réouverture de la fiche (les champs sont posés de nouveau), le retour vers « Hybride » retrouve encore tout.
    await ouvrir(page, retour.id, 'Modèle cumulatif');
    await choisirType(page, 'standards');
    await expect(page.locator('#mat-selection-nombre')).toHaveValue('3');
    expect((await enregistree(page)).configuration.categories).toEqual(hybride.configuration.categories);
    await choisirType(page, 'specifications');
    await expect(page.locator('#mat-spec-seuil')).toHaveValue('80');

    expect(await page.evaluate(() => window.__temoinSansRechargement)).toBe(true);
    expect(erreurs).toEqual([]);
});

test('C · les champs d\'une famille cachée ne gardent pas les restes de la fiche ouverte juste avant', async ({ page }) => {
    test.setTimeout(60000);
    const erreurs = await espaceNeuf(page);
    await modeleCumulatif(page);
    const cumulative = await enregistree(page);
    // Une autre pratique, hybride, réglée autrement : 2 meilleures, minimum 5, seuil de spécifications 70, une cible.
    await poserEtOuvrir(page, { id: 'p-autre', nom: 'Autre pratique fictive', type: 'standards', pratiques: ['STD'], dansBibliotheque: true,
        configuration: { type: 'standards', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 2, minimumCompletion: 5 }, seuilAcceptable: 70,
            objectifs: [{ id: 'o1', nom: 'Cible d’une autre pratique' }] } });
    await expect(page.locator('#mat-selection-nombre')).toHaveValue('2');
    await ouvrir(page, cumulative.id, 'Modèle cumulatif');

    // La cumulative n'a jamais réglé de sélection : passer à « Hybride » lui écrit « tout compte », pas les 2 meilleures de l'autre.
    await choisirType(page, 'standards');
    const hybride = (await enregistree(page, cumulative.id)).configuration;
    expect(hybride.portfolio).toEqual({ methodeSelection: 'tous', nombreARetenir: 4, minimumCompletion: 7 });
    expect(hybride.categories.actif).toBe(false);
    await expect(page.locator('#mat-bloc-selection-actif')).not.toBeChecked();
    await expect(page.locator('#mat-bloc-obligatoires-actif')).toBeChecked();   // ce que la note fait : tout compte
    // … et « PAN-Spécifications » lui écrit le seuil d'une pratique sans seuil (100), pas le 70 de l'autre.
    await choisirType(page, 'specifications');
    expect((await enregistree(page, cumulative.id)).configuration.seuilAcceptable).toBe(100);
    // … et la liste des cibles ne montre pas celle de l'autre.
    await page.locator('#mat-pratique-type').selectOption('denotation');
    await expect(page.locator('#mat-den-suggestion')).toBeVisible();
    expect(await page.locator('#mat-den-cibles .editeur-cibles-nom').evaluateAll((els) => els.map((el) => el.value).filter(Boolean))).toEqual([]);
    expect(erreurs).toEqual([]);
});

test('D · la page ne saute pas quand un bloc paraît ou part au-dessus du champ touché', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 820, height: 1180 });
    const erreurs = await espaceNeuf(page);
    await modeleCumulatif(page);
    // Safari n'ancre pas le défilement ; Chromium, oui. Ici, l'ancrage du navigateur est retiré : seul le code de la fiche tient la place.
    await page.addStyleTag({ content: '* { overflow-anchor: none !important; }' });
    const haut = (selecteur) => page.locator(selecteur).evaluate((el) => Math.round(el.getBoundingClientRect().top));

    // « En points » retire la carte « Structure des évaluations », au-dessus de la case.
    // La case est jouée là où la fiche s'ouvre (haut de page) : tout en bas d'une page, retirer une carte SOUS la case
    // raccourcit la page, et c'est le navigateur qui la ramène (un seul mouvement, sans retour ; rapport, retouches).
    await page.locator('#mat-inscription-points').scrollIntoViewIfNeeded();
    // Le pire cas, posé exprès : la souris du banc hors de la fiche, la carte au repos sans survol. Sans l'appel qui suit,
    // la garde posée juste avant le toucher rougit à tout coup (break-test du 4 déc. 2026 ; voir `sourisSurLaCarteDeLaCase`).
    await page.mouse.move(0, 0);
    await sourisSurLaCarteDeLaCase(page);
    const avantPoints = await haut('#mat-inscription-points');
    const defilement = () => page.evaluate(() => Math.round(window.scrollY));
    const defilementAvant = await defilement();
    // Le placement ci-dessus annonce son propre défilement à l'image suivante (mesuré le 4 déc. : 4 à 7 ms après, avant le
    // geste) : on laisse passer deux images avant de compter, pour ne compter que ce que le geste provoque.
    await page.evaluate(() => new Promise((fini) => requestAnimationFrame(() => requestAnimationFrame(fini))));
    await page.evaluate(() => { window.__defilements = 0; window.addEventListener('scroll', () => { window.__defilements++; }, true); });
    expect(await page.evaluate(carteDeLaCaseAuRepos), 'au moment du toucher, la carte de la case est survolée et immobile').toBe(true);
    await page.locator('#mat-inscription-points').tap();
    await expect(page.locator('#mat-carte-structure')).toBeHidden();
    await page.waitForFunction(() => (db.getSync(cle('pratiquesConfigurables'), [])[0].configuration || {}).inscription === 'points');
    expect(Math.abs((await haut('#mat-inscription-points')) - avantPoints)).toBeLessThanOrEqual(1);
    // 3 déc. 2026 (essai sur iPad) : la position finale ne suffit pas. Sous WebKit, un défilement rendu après coup se VOIT
    // (la page descend puis revient). Ce qui dépend de « En points » est maintenant SOUS la case : rien ne défile du tout.
    expect(await defilement()).toBe(defilementAvant);
    expect(await page.evaluate(() => window.__defilements)).toBe(0);

    // La case des jetons fait paraître « Quel résultat compte après une reprise ? », au-dessus d'elle.
    await ouvrirJetons(page);
    // L'accordéon s'ouvre en glissant, et la page s'allonge avec lui : on attend qu'elle ait fini avant de placer la case.
    let hauteur = 0;
    await expect.poll(async () => { const avant = hauteur; hauteur = await page.evaluate(() => document.documentElement.scrollHeight); return hauteur - avant; }, { intervals: [200] }).toBe(0);
    await page.locator('#mat-jetons-actif').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    // … et que la page ait fini de défiler jusqu'à la case (4 déc. : mesurée en plein défilement, elle semblait sauter de 476 px).
    let position = -1;
    await expect.poll(async () => { const avant = position; position = await defilement(); return position - avant; }, { intervals: [150] }).toBe(0);
    const avantJetons = await haut('#mat-jetons-actif');
    await page.locator('#mat-jetons-actif').tap();
    await expect(page.locator('#mat-reprise-compte')).toBeVisible();
    expect(Math.abs((await haut('#mat-jetons-actif')) - avantJetons)).toBeLessThanOrEqual(3);   // la fin du glissement de l'accordéon
    expect(erreurs).toEqual([]);
});

test('E · la pastille « Échelle » lit l\'échelle comme le calcul ; les deux questions ne sont plus en capitales', async ({ page }) => {
    test.setTimeout(60000);
    const erreurs = await espaceNeuf(page);
    await modeleCumulatif(page);
    // Une pratique qui porte son échelle INTÉGRÉE, sans `configuration.echelleId` : la forme de « Hybride (démo) » et de ses copies.
    await poserEtOuvrir(page, { id: 'p-integree', nom: 'Hybride à échelle intégrée', type: 'standards', pratiques: ['STD'], dansBibliotheque: true,
        echelle: { type: 'niveaux', niveaux: ECHELLE_FICTIVE.niveaux },
        configuration: { type: 'standards', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 3, minimumCompletion: 7 } } });
    await expect(page.locator('#chainePratique')).toContainText('choisie');
    await expect(page.locator('#chainePratique')).not.toContainText('à choisir');
    // 3 déc. 2026 : le menu le dit, verrouillé ; un enregistrement voisin n'écrit aucun `echelleId` (le calcul ne le lirait pas).
    await expect(page.locator('#mat-echelle-id')).toBeDisabled();
    expect(await page.locator('#mat-echelle-id').evaluate((el) => el.options[el.selectedIndex].textContent)).toBe('Échelle intégrée à la pratique');
    await page.locator('label[for="mat-notes-finales"], #mat-notes-finales').first().scrollIntoViewIfNeeded();
    await page.locator('#mat-notes-finales').check();
    await page.waitForFunction(() => db.getSync(cle('pratiquesConfigurables'), []).find(p => p.id === 'p-integree').configuration.notesFinales === true);
    const integree = await enregistree(page, 'p-integree');
    expect('echelleId' in integree.configuration).toBe(false);
    expect(integree.echelle.niveaux.length).toBe(3);
    // Sans aucune échelle, la pastille le dit encore.
    await poserEtOuvrir(page, { id: 'p-sans', nom: 'Hybride sans échelle', type: 'standards', pratiques: ['STD'], dansBibliotheque: true,
        configuration: { type: 'standards', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 3, minimumCompletion: 7 } } });
    await expect(page.locator('#chainePratique')).toContainText('à choisir');
    await expect(page.locator('#mat-echelle-id')).toBeEnabled();   // le menu d'une autre pratique se rouvre
    expect(await page.locator('#mat-echelle-id option').allTextContents()).not.toContain('Échelle intégrée à la pratique');

    const casse = (selecteur) => page.locator(selecteur).first().evaluate((el) => { const s = getComputedStyle(el); return [s.textTransform, s.fontWeight]; });
    expect(await casse('#mat-inscription-choix > legend')).toEqual(['none', '600']);
    expect(await casse('#mat-reprise-compte legend')).toEqual(['none', '600']);
    // Les petites étiquettes des deux blocs (« Règle », « Répartition ») gardent leur style.
    expect((await casse('#mat-carte-bloc-selection legend'))[0]).toBe('uppercase');
    expect(erreurs).toEqual([]);
});

/* ================================================================ RETOUCHES DU 3 DÉC. : LE CHEMIN D'ESSAI SUR IPAD */
test('F · le chemin des retouches du 3 déc., à la taille de l\'iPad : « En points », les jetons, un ensemble, le menu des types', async ({ page }) => {
    test.setTimeout(90000);
    await page.setViewportSize({ width: 820, height: 1180 });
    const erreurs = await espaceNeuf(page);
    await modeleCumulatif(page);
    await page.addStyleTag({ content: '* { overflow-anchor: none !important; }' });   // comme Safari : seul le code tient la place
    const id = (await enregistree(page)).id;

    // 1 · La case « En points » : rien ne défile, et la carte de l'inscription précède ce qu'elle gouverne.
    await page.locator('#mat-inscription-points').scrollIntoViewIfNeeded();
    await sourisSurLaCarteDeLaCase(page);
    await page.evaluate(() => new Promise((fini) => requestAnimationFrame(() => requestAnimationFrame(fini))));
    await page.evaluate(() => { window.__defilements = 0; window.addEventListener('scroll', () => { window.__defilements++; }, true); });
    await page.locator('#mat-inscription-points').tap();
    await expect(page.locator('#mat-carte-structure')).toBeHidden();
    await page.waitForFunction(() => (db.getSync(cle('pratiquesConfigurables'), [])[0].configuration || {}).inscription === 'points');
    expect(await page.evaluate(() => window.__defilements)).toBe(0);
    expect((await visibles(page)).cartes.slice(0, 2).map((t) => t.replace('’', '\''))).toEqual(['Informations de base', 'L\'inscription des résultats']);

    // 2 · Les jetons et leurs réglages de reprise. Le point 2 des retouches est ARRÊTÉ (rapport) : les deux réglages restent
    // montrés, chacun à sa place d'avant ; rien n'est caché.
    await ouvrirJetons(page);
    await toucher(page, '#mat-jetons-actif');
    await expect(page.locator('#mat-reprise-compte')).toBeVisible();
    await expect(page.locator('input[name="mat-reprise-originale"]').first()).toBeVisible();
    expect((await enregistree(page, id)).configuration.inscription).toBe('points');

    // 3 · « Par spécifications » : le menu dit le calcul (« Calcul de la note », 8 déc. 2026), et un ensemble s'ajoute.
    const noms = await page.locator('#mat-pratique-type option').evaluateAll((os) => os.filter((o) => o.value).map((o) => o.textContent.trim()));
    expect(noms).toEqual(['Tous les résultats comptent, chacun à son poids', 'Une sélection de résultats compte, avec les obligatoires',
        'Le nombre de tâches acceptables fixe la note', 'Tu fixes la note à la fin, d\'après les cibles atteintes', 'Un niveau par cible fixe la note']);
    await page.locator('#mat-pratique-type').selectOption('specifications');
    await page.waitForFunction(() => db.getSync(cle('pratiquesConfigurables'), [])[0].type === 'specifications');
    const fiche = page.locator('#mat-config-pan-specifications');
    await expect(fiche).toContainText('Ensembles de productions');
    await expect(fiche).toContainText('Chaque ensemble réunit les productions requises pour obtenir une note.');
    await expect(page.locator('#mat-spec-forfaits-liste')).toHaveText('Aucun ensemble défini');
    await toucher(page, '[data-action="ajouterForfaitMat"]');
    await expect(page.locator('[data-action="ajouterForfaitMat"]')).toHaveText('+ Ajouter un ensemble');
    await page.waitForFunction(() => ((db.getSync(cle('pratiquesConfigurables'), [])[0].configuration || {}).forfaits || []).length === 1);
    await expect(page.locator('#mat-spec-forfaits-liste table tbody tr')).toHaveCount(1);
    await expect(page.locator('#conteneurEditionPratique')).not.toContainText(/forfait|bundle/i);
    expect((await visibles(page)).chaine).toMatch(/^✓ Méthode Le nombre de tâches acceptables fixe la note /);

    // 4 · Le menu des types : passer par « Dénotation » puis rendre « Cumulative » ne laisse plus la méthode du jugement.
    await page.locator('#mat-pratique-type').selectOption('denotation');
    await toucher(page, '#mat-den-cibles [data-action="EditeurCibles.ajouter"]');
    await page.locator('#mat-den-cibles .editeur-cibles-nom').first().fill('Lire un texte');
    await page.locator('#mat-den-cibles .editeur-cibles-nom').first().blur();
    await page.waitForFunction(() => { const p = db.getSync(cle('pratiquesConfigurables'), [])[0]; return p.type === 'denotation' && (p.calcul_note || {}).methode === 'jugement_global'; });
    expect((await visibles(page)).chaine).toMatch(/^✓ Méthode Tu fixes la note à la fin, d'après les cibles atteintes /);
    await page.locator('#mat-pratique-type').selectOption('sommative');
    await page.waitForFunction(() => db.getSync(cle('pratiquesConfigurables'), [])[0].type === 'sommative');
    const rendue = await enregistree(page, id);
    expect(rendue.calcul_note).toBeUndefined();
    expect(await page.evaluate((p) => window.methodeDeCalculDeLaPratique(p), rendue)).toBe('moyenne_ponderee');
    expect((await visibles(page)).chaine).toMatch(/^✓ Méthode Tous les résultats comptent, chacun à son poids /);
    // Rien ne s'est effacé en chemin : l'ensemble ajouté et la cible écrite restent en base.
    expect(rendue.configuration.forfaits).toHaveLength(1);
    expect(rendue.configuration.objectifs.map((c) => c.nom)).toEqual(['Lire un texte']);
    expect(erreurs).toEqual([]);
});
