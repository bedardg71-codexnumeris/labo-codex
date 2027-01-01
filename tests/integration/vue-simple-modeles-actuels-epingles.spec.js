import { test, expect } from '@playwright/test';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { versLEtape, commencerParLaNote } from './harness/etapes.js';
import { repondreEtCreer } from './harness/questions-de-la-pratique.js';

// 21 nov. 2026 — LES ÉCRANS DES DEUX MODÈLES ACTUELS DE LA VUE SIMPLE, ÉPINGLÉS (mandat de la release 1.253.0, point 6).
//
// « Par standards » est entrée dans la vue simple, à l'essai, à côté de « Par sélection de productions » et de « Par
// spécifications ». Le rapport du lot (`plans de travail/RAPPORT-2026-11-21-par-standards-vue-simple.md`, § 1) avait
// comparé UNE FOIS, sous Chromium, les écrans des deux modèles actuels à ceux de la base, sans l'épingler. Ce banc
// l'épingle : il joue le même parcours (la classe, le modèle, une production, un résultat) et compare le HTML de chaque
// écran (le choix du modèle, l'accueil, la pratique, les résultats, la note) à une référence rangée à côté.
//
// LA RÉFÉRENCE (`harness/vue-simple-modeles-actuels.reference.json`) A ÉTÉ PRISE SUR LE CODE DE `main` À LA 1.252.0
// (`0aee769a7`, avant « Par standards »), sous WebKit, sur le Mac :
//     INDEX_HTML=<arbre de main>/index.html EPINGLER=1 npx playwright test integration/vue-simple-modeles-actuels-epingles.spec.js
// Un écran d'un modèle actuel qui change fait rougir ce banc. Si le changement est VOULU, la référence se reprend par la
// même commande sur le code neuf (sans INDEX_HTML), et le diff du fichier dit ce qui a changé à l'écran.
//
// UNE SEULE DIFFÉRENCE EST ADMISE, au choix du modèle : la carte des modèles qui ne sont pas l'un des deux actuels, et la
// classe de la grille qui dit leur nombre (`vs-etapes--deux`, `--trois`). Elles sont retirées avant la comparaison ; le
// texte des deux cartes actuelles, lui, est comparé.
//
// ↻ 28 nov. 2026 (familles par réglages) — UN SEUL ÉLÉMENT de la référence a été repris, À LA MAIN (pas de WebKit dans le
// conteneur de la session) : le badge du bandeau du tableau, pour le modèle « Hybride ». La pratique que la vue simple
// installe est réglée sur « Toutes les productions », jetons refusés : sa famille DÉDUITE est la cumulative, son badge
// dit CUM (avec son survol) à côté du nom « Hybride ». Mesuré sous Chromium : c'est la seule différence due au lot ; les
// autres écarts de Chromium (largeurs en pixels, « Ctrl+Z » pour « ⌘Z ») tiennent à la plateforme. À rejouer sous WebKit.
//
// ↻ 4 déc. 2026 (assemblage de la 1.265.0, le vocabulaire des ensembles) — référence reprise par EPINGLER=1 sous WebKit, sur le
// Mac. Seul écart, deux fois, pour « Par spécifications » (écrans « note » et « résultats ») : « quand aucun forfait n'est
// atteint » se lit « quand aucun ensemble n'est atteint ».
//
// ↻ 8 déc. 2026 (1.269.0, police Luciole et nouvel accueil) — référence reprise par EPINGLER=1 sous WebKit, sur le Mac. Deux
// écarts, chacun pour les deux modèles. Écran « résultats » : seule la valeur de --tn-fixe-gauche change (la police élargit
// les colonnes fixes du tableau de notation). Écran « accueil », voulu par la version (décision de Grégoire, 8 déc.) : la
// carte 1 se lit « Listes » et « Voir mes listes », et la carte « À propos » en quatre colonnes remplace le paragraphe
// « Tes données restent chez toi. ». Écrans « choix », « pratique » et « note » : identiques.
//
// ↻ 8 déc. 2026, 19 h 02 (Grégoire : le même « À propos » dans les trois vues, repliable, sans devise) — l'écran « accueil »
// SEUL repris, sous Chromium (pas de WebKit dans le conteneur) : EPINGLER=1, puis les autres écrans remis tels quels. Le HTML
// de l'accueil ne porte aucune mesure en pixels. À rejouer sous WebKit au verdict du Mac.
// ↻ 14 déc. 2026 (#1146, décision de Grégoire du 10 déc., 8 h 51) — l'écran « accueil » seul, repris par EPINGLER=1 sous
// Chromium (pas de WebKit dans le conteneur) : la chaîne d'étapes commune (`#vs-chaine-accueil`) au-dessus des cartes, sans le
// numéro ni la coche des cartes. Les autres écrans de la référence sont ceux d'avant, remis tels quels. À rejouer sous WebKit.
// ↻ 16 déc. 2026 (assemblage de la 1.278.0, règle 18 cas 2) — référence reprise par EPINGLER=1 sous WebKit, sur le Mac. Un seul
// écart, à l'écran « accueil » des deux modèles : la colonne « Un accès sécuritaire » d'« À propos » porte le texte final
// validé mot pour mot par Grégoire le 16 déc. (CADRAGE-2026-12-16-mesure-usage-plausible.md § 7), suivi du bouton
// « En savoir plus ». Écrans « choix », « pratique », « note » et « résultats » : identiques.
//
// ↻ 22 déc. 2026 (bibliothèque IA, lot de la 1.284) — l'écran « choix » SEUL repris, sous Chromium (pas de WebKit dans le
// conteneur) : EPINGLER=1, puis les autres écrans remis tels quels. Un seul écart, pour les deux modèles : la zone
// « Préparer ta pratique avec une IA » porte `data-zone-skills-ia="pratique"` et ses deux boutons mènent à
// `BibliothequeIA.zipDeLaSection` et `BibliothequeIA.copierDeLaSection` (avant : `SkillPratiqueNotation.…`). Mêmes mots.
// Le HTML de cet écran ne porte aucune mesure en pixels. À rejouer sous WebKit au verdict du Mac.
//
// ↻ 30 déc. 2026 (accueil unique) — l'écran « pratique » SEUL repris, à la main : le bouton « Ouvrir le tableau » de son bas
// est parti le 29 déc., « Étape suivante », sous la chaîne, l'a remplacé. Écran « note » de la cumulative : « Rendre les notes finales »
// et « Résultats encore à saisir : 3. » (choix de Grégoire, 29 déc., 21 h 15). Sous Chromium, l'écran « résultats » garde ses deux écarts de
// plateforme (un pixel, « Ctrl+Z »), déjà nommés plus haut : la référence y reste celle de WebKit.
//
// ↻ 23 déc. 2026 (assemblage de la 1.288.0) — l'écran « accueil » SEUL repris, à la main : le lien « Guides pédagogiques »
// mène à `suivi|suivi-depistage` (avant : la page Observation de Labo ; lot D, #1381). Seul écart mesuré sous WebKit Linux.
//
// ↻ 26 déc. 2026 (assemblage de la 1.298.0, règle 18 cas 2) — l'écran « résultats » de « Par spécifications » SEUL repris, à la
// main : --tn-fixe-gauche passe de 363,59375 à 362,15625 px, la valeur mesurée sous WebKit sur le Mac et sous Linux (1.296.0 sous
// Linux : 363,625). L'échelle des tailles de texte (1.298) resserre la colonne des noms de 1,4 px, comme la police l'avait élargie
// le 8 déc. Tout le reste de l'écran est identique.
//
// ↻ 1er janv. 2027 (assemblage de la 1.320.0, règle 18 cas 2) — l'écran « choix » SEUL repris, à la main : sous les trois familles,
// une phrase et un bouton mènent au parcours « Choisir ta pratique de notation » (Grégoire, 31 déc., 19 h 10 et 20 h 49). Rien d'autre.
//
// L'horloge est fixée (le trimestre créé en coulisse suit la date du jour) ; les identifiants générés sont neutralisés.
// Break-test (21 nov. 2026) : journal en fin de fichier.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// ↻ 28 déc. 2026 (le menu au toucher du tableau de notation) — l'écran « résultats » SEUL repris, à la main : la légende dit
// « Touche une case pour choisir le niveau » (ou « le résultat »), avant « changer ». Rien d'autre. Sous Chromium, ce banc
// était déjà rouge avant ce lot (la référence porte « ⌘Z » et les largeurs de WebKit) : à rejouer au verdict du Mac.
// 1.318 (30 déc. 2026) : par spécifications, les ensembles nomment les types (« Projet : 2, Examen : 1 ») au lieu de leurs identifiants
// (« 1 : 2, 2 : 1 »), un défaut que la référence épinglait. Deux textes changés à la main dans la référence, rien d'autre.
//
const indexHtml = 'file://' + (process.env.INDEX_HTML || path.join(path.resolve(__dirname, '..', '..'), 'index.html'));
const REFERENCE = path.join(__dirname, 'harness', 'vue-simple-modeles-actuels.reference.json');
const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const LISTE = '9990001, Albatros, Ada\n9990002;Baobab;Boréal\n9990003\tCormoran\tChloé\n9990004 Dahlia Dario';
const ACTUELS = ['STD-n-meilleurs', 'SPE-simple'];

const MODELES = [
    { modele: 'STD-n-meilleurs', nom: 'Cumulative par niveaux', bloc: '#vs-bloc-regle', type: null, touche: 'e' },
    { modele: 'SPE-simple', nom: 'Par spécifications', bloc: '#vs-bloc-paliers', type: 'Projet', touche: 'a' }
];

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    await page.clock.setFixedTime(new Date('2026-11-21T15:00:00'));
    // La règle que vivent les utilisateurs : sans le drapeau des bancs, une application vide s'ouvre en vue simple.
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    await commencerParLaNote(page);   // ↻ 31 déc. 2026 : l'espace vide s'ouvre sur « Débuter avec Luciole » ; ce banc juge « Construire une note »
    return erreurs;
}

const ecran = (page, nom) => page.locator(`#simple-${nom}-contenu`);
const allerA = async (page, nom) => versLEtape(page, nom);

/**
 * Le HTML d'un écran, prêt à comparer : les cartes des modèles qui ne sont pas actuels et la classe du nombre de cartes
 * retirées (la seule différence admise), les identifiants générés neutralisés dans l'ordre où ils paraissent, les blancs
 * entre balises resserrés.
 */
async function releve(page, nom) {
    const html = await ecran(page, nom).evaluate((hote, actuels) => {
        const copie = hote.cloneNode(true);
        copie.querySelectorAll('[data-action="VueSimple.choisirModele"]').forEach((b) => {
            if (actuels.indexOf(b.getAttribute('data-param')) < 0) b.closest('li').remove();
        });
        // ↻ 30 déc. 2026 (accueil unique) : ce qui entoure les écrans depuis le 29 déc. (chaîne, dates, « Étape suivante », passage)
        // est jugé par accueil-demarches-2026-12-29.spec.js ; ici, le corps des écrans seul. L'accueil de la vue simple n'existe plus.
        copie.querySelectorAll('.vs-chaine, .vs-dates, .vs-suite, .vc-tete').forEach((n) => n.remove());
        // ↻ 31 déc. 2026 (questions communes) : les règles communes et la phrase sur la dénotation, neuves, sont jugées par
        // questions-de-la-pratique-2026-12-31.spec.js ; ici, le reste de l'écran, inchangé.
        copie.querySelectorAll('#vs-bloc-regles, #vs-denotation').forEach((n) => n.remove());
        if (copie.querySelector('#vs-bloc-paliers')) copie.querySelectorAll('#vs-bloc-reprise').forEach((n) => n.remove());   // les jetons, réglables ici depuis le même jour
        copie.querySelectorAll('.vs-etapes').forEach((l) => { l.className = l.className.replace(/vs-etapes--(deux|trois)/, 'vs-etapes--N'); });
        return copie.innerHTML;
    }, ACTUELS);
    const vus = new Map();
    return html
        .replace(/\b([A-Za-z]+_)(\d{10,}[\w-]*|[a-z0-9]{8,}(?:_[a-z0-9]+)*)\b/g, (tout, prefixe) => {
            if (!vus.has(tout)) vus.set(tout, `${prefixe}#${vus.size + 1}`);
            return vus.get(tout);
        })
        .replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
}

for (const m of MODELES) {
    test(`« ${m.nom} » : les écrans allégés sont ceux de la 1.252.0`, async ({ page }) => {
        const erreurs = await ouvrir(page);
        const releves = {};

        await versLEtape(page, 'classe');
        await page.fill('#vs-liste', LISTE);
        await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
        await expect(ecran(page, 'classe').locator('.vs-succes')).toHaveText('Classe créée : 4 étudiant·es.');

        await allerA(page, 'pratique');
        // ↻ 29 nov. 2026 (la vue simple aux trois familles) : l'écran du choix est celui des FAMILLES. Le modèle par niveaux
        // s'installe par « Choisir la cumulative » ; les spécifications, après « Choisir l'alternative ».
        await expect(page.locator('[data-action="VueSimple.choisirFamille"]').first()).toBeVisible();
        releves.choix = await releve(page, 'pratique');
        if (m.modele === 'STD-n-meilleurs') {
            // ↻ lot « points » (29 nov. 2026) : « Choisir la cumulative » installe une cumulative EN POINTS. Les écrans épinglés
            // sont ceux d'une pratique par NIVEAUX où tout compte : une hybride avec reprise, réglée « En niveaux », puis la
            // reprise retirée — le seul chemin de l'écran vers elle. Elle se lit « Cumulative ».
            const reglage = async (bloc, pose) => {
                await page.locator(`#vs-bloc-${bloc} [data-action="VueSimple.regler"]`).click();
                await pose();
                await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
                await expect(ecran(page, 'pratique').locator('.vs-succes')).toBeVisible();
            };
            await page.locator('[data-action="VueSimple.choisirFamille"][data-param="hybride"]').click();
            await page.locator('#vs-hybride-reprise').check();
            await repondreEtCreer(page);
            await reglage('inscription', () => page.locator('input[name="vs-inscription"][value="niveaux"]').check());
            await reglage('reprise', () => page.locator('#vs-reprise-offerte').uncheck());
            await allerA(page, 'pratique');   // l'écran posé, sans le message du dernier réglage
        } else {
            await page.locator('[data-action="VueSimple.choisirFamille"][data-param="alternative"]').click();
            await page.locator(`[data-action="VueSimple.choisirModele"][data-param="${m.modele}"]`).click();
            await repondreEtCreer(page);
        }
        await expect(ecran(page, 'pratique').locator(m.bloc)).toBeVisible();
        releves.pratique = await releve(page, 'pratique');

        await allerA(page, 'resultats');
        await ecran(page, 'resultats').locator('[data-action="VueSimple.ouvrirProduction"]').first().click();
        await page.fill('#vs-production-nom', 'Production 1');
        await page.fill('#vs-production-date', '2026-11-02');
        if (m.type) await page.selectOption('#vs-production-type', { label: m.type });
        await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
        await expect(page.locator('#vs-tableau-hote .tn-production-titre', { hasText: /^Production 1$/ })).toBeVisible();
        const premiereCase = page.locator('#vs-tableau-hote tbody tr:nth-child(1) td.tn-cellule:nth-of-type(1) .tn-case');
        await premiereCase.focus();
        await page.keyboard.press(m.touche);
        await expect(premiereCase).not.toHaveText('');
        await page.evaluate(() => window.db.flush());
        // Le focus et l'annonce du lecteur d'écran sont l'état d'un geste, pas l'écran : on relit l'écran posé.
        await allerA(page, 'note');
        releves.note = await releve(page, 'note');
        await allerA(page, 'resultats');
        await expect(page.locator('#vs-tableau-hote .tn-production-titre')).toHaveCount(1);
        releves.resultats = await releve(page, 'resultats');

        expect(erreurs).toEqual([]);
        for (const [nom, html] of Object.entries(releves)) expect(html.length, `l'écran « ${nom} » est vide`).toBeGreaterThan(200);

        if (process.env.EPINGLER) {
            const tout = existsSync(REFERENCE) ? JSON.parse(readFileSync(REFERENCE, 'utf8')) : {};
            tout[m.modele] = releves;
            writeFileSync(REFERENCE, JSON.stringify(tout, null, 2) + '\n');
            return;
        }
        const reference = JSON.parse(readFileSync(REFERENCE, 'utf8'))[m.modele];
        expect(Object.keys(releves).sort()).toEqual(Object.keys(reference).sort());
        for (const nom of Object.keys(reference)) expect(releves[nom], `« ${m.nom} », écran « ${nom} »`).toBe(reference[nom]);
    });
}

/*
 * JOURNAL (21 nov. 2026, WebKit, sur le Mac).
 *   · Référence prise sur `main` à la 1.252.0 (`0aee769a7`, arbre `labo-codex-fusion`) ; le code de la 1.253.0 la rend à
 *     l'identique, deux passages de suite (4 sur 4).
 *   · Break-test : `pratiqueModele: 'Modèle'` devenu `'Le modèle'` dans js/vue-simple.js — les deux essais rougissent sur
 *     l'écran « pratique » ; défait, vert.
 *   · La constante « À l'essai » éteinte (`A_L_ESSAI = false`) : vert, les écrans des modèles actuels n'en dépendent pas.
 *
 * REPRISE VOULUE (22 nov. 2026, session du cloud, Chromium seulement) : l'échelle de départ d'un trimestre neuf a
 * « 0 – Aucun » en tête au lieu de « PS – Préstructurel » (décision de Grégoire, 12 h 27). La référence WebKit n'a PAS
 * été reprise par EPINGLER (pas de WebKit ici) : sous Chromium, la base (`51688aac`) et la tête ont été relevées toutes
 * deux, et leurs relevés ne diffèrent qu'en deux fragments de « Par sélection de productions » (« Tes niveaux » de
 * l'écran « pratique », le repère de l'écran « resultats ») ; ces deux fragments, et eux seuls, ont été reportés à la
 * main dans la référence. ⚠ Sous Chromium, ce banc rougit aussi sur la base : la référence est WebKit. Son verdict
 * reste celui du Mac.
 *
 * REPRISE VOULUE (27 nov. 2026, lot des trois familles, sans navigateur) : six fragments de la référence reportés à la
 * main, chacun un mot posé par le lot : le titre du modèle « Hybride » (deux écrans), « Modèle Hybride », le badge HYB
 * et le nom « Hybride » du tableau, la carte « … ou hybride. » (deux écrans). Rien d'autre. Verdict : celui du Mac.
 *
 * REPRISE VOULUE (28 nov. 2026, second amendement des familles par réglages, sans WebKit) : sept fragments reportés à la
 * main, pour le nom du modèle, « Cumulative par niveaux » (décision de Grégoire, 8 h 40) : son titre (deux écrans),
 * « Modèle Cumulative par niveaux », le nom au tableau, l'état de l'accueil, la carte « … ou cumulative par niveaux. »
 * (deux écrans). Verdict : celui du Mac.
 *
 * REPRISE VOULUE (28 nov. 2026, quatrième amendement, sans WebKit) : deux fragments reportés à la main, la description de la
 * carte « Cumulative par niveaux » à l'écran du choix (texte 1 de 10 h 15, proposé à Grégoire). Mesuré sous Chromium : ce
 * sont les seuls écarts dus à l'amendement. Verdict : celui du Mac.
 * ↻ 29 nov. 2026 (l'échelle de départ place la réussite à 60 %, décision de Grégoire ; sans WebKit) : deux fragments reportés
 * à la main dans « Cumulative par niveaux » : la valeur de « D » passe de 65 à 60 à l'écran « pratique » (la liste des
 * niveaux) et à l'écran « resultats » (la légende du tableau). Mesuré sous Chromium : avant la retouche, l'essai rougissait
 * sur l'écran « pratique » ; après, il rougit sur « resultats » comme sur `main` (écart propre à Chromium, déjà là). Le
 * fragment de l'écran « resultats » n'a donc PAS pu être prouvé ici. Verdict : celui du Mac.
 *
 * REPRISE VOULUE (29 nov. 2026, la vue simple aux trois familles, sans WebKit). Sous Chromium, la base (`5f8d4b19`) et la
 * tête ont été relevées toutes deux (EPINGLER, hors de ce fichier), et leurs écarts reportés dans la référence :
 *   · l'écran « choix », EN ENTIER, pour les deux modèles : c'est l'écran des familles (le relevé de la tête, tel quel) ;
 *   · l'écran « pratique » du modèle par niveaux : « Modèle Cumulative · Cumulative par niveaux » (la famille déduite, puis
 *     le nom ; décision de Grégoire, 9 h 58) ; celui des spécifications est identique ;
 *   · l'écran « accueil » : le titre, le texte et le bouton de la carte 2 (textes 2, 3 et 4) et, pour le modèle par
 *     niveaux, son état, « Cumulative ».
 * Les écrans « note » et « resultats » des deux modèles sont IDENTIQUES sur la base et sur la tête. Le chemin du banc suit
 * l'écran : « Choisir la cumulative » ; « Choisir l'alternative », puis « Choisir les spécifications ». Verdict : celui du Mac.
 *
 * REPRISE VOULUE (29 nov. 2026, amendement 4 après l'essai de Grégoire sur l'iPad, sans WebKit). Même méthode : la tête
 * d'avant (`3e56dd935`) et celle d'après relevées sous Chromium, leurs écarts reportés :
 *   · écran « pratique » des deux modèles, EN ENTIER : le titre « Ta pratique de notation », le libellé « Famille », le
 *     bouton « Changer de famille » ; pour le modèle par niveaux, le bloc « La reprise » et la phrase sous « Tes niveaux » ;
 *   · écran « accueil » des deux modèles, EN ENTIER : les coches, un seul bouton plein, « Voir ma classe », « Régler ma
 *     pratique », la dernière phrase de la carte 2 ;
 *   · écran « resultats » du modèle par niveaux : UN fragment, le nom de la pratique à côté du badge, « Cumulative »
 *     (avant : « Cumulative par niveaux ») — une pratique neuve s'appelle « Cumulative ». Celui des spécifications : identique ;
 *   · écrans « choix » et « note » : identiques.
 * Verdict : celui du Mac.
 *
 * REPRISE VOULUE (29 nov. 2026, amendement 5 après le second essai sur l'iPad, sans WebKit). Même méthode, entre la tête
 * d'avant (`48e947196`) et celle d'après : écrans « pratique » et « accueil » des deux modèles reportés EN ENTIER (les
 * boutons secondaires passent au bouton neutre : les trois de l'accueil, « Changer de famille ») ; écrans « choix »,
 * « note » et « resultats » : identiques. Verdict : celui du Mac.
 *
 * REPRISE VOULUE (29 nov. 2026, lot « la vue simple note aussi en points », sans WebKit). Le chemin du banc change pour le
 * modèle par niveaux : « Choisir la cumulative » installe une cumulative EN POINTS ; les écrans épinglés restent ceux d'une
 * pratique par niveaux où tout compte, atteinte par une hybride réglée « En niveaux », la reprise retirée. Même méthode,
 * entre la tête d'avant (`8675e3334`) et celle d'après :
 *   · écran « pratique » du modèle par niveaux, EN ENTIER : le bloc « L'inscription des résultats », les boutons neutres ;
 *     celui des spécifications : identique ;
 *   · écran « accueil » des deux modèles, EN ENTIER : le texte de la carte 3 ;
 *   · écran « note » des deux modèles, EN ENTIER : le bouton « Ouvrir le tableau », neutre ;
 *   · écran « resultats » des deux modèles : DEUX fragments, « Annuler » et « Exporter la synthèse (CSV) », neutres en vue
 *     simple (vérifié : ce sont les seuls écarts) ;
 *   · écran « choix » : identique.
 * Verdict : celui du Mac.
 *
 * REPRISE VOULUE (29 nov. 2026, amendement 6, sans WebKit) : UN fragment, écran « pratique » du modèle par niveaux, la
 * phrase sous « Tes niveaux » corrigée par Grégoire (« Dans cette pratique, tu inscris… »). Reporté à la main : la phrase
 * ne paraît qu'une fois. Verdict : celui du Mac.
 *
 * REPRISE VOULUE (29 nov. 2026, assemblage de la 1.262.0, SOUS WEBKIT, sur le Mac) : l'écran « resultats » des deux modèles,
 * et lui seul. UN fragment : l'hôte du tableau porte `style="--tn-zone-case: 0px;"` (amendement 6 : le panneau d'une case,
 * ancré au bas de l'écran, réserve sa hauteur par cette variable ; voulu, tranché par Cowork). Relevé par EPINGLER, puis
 * seul cet écran reporté ; vérifié : attribut retiré, le relevé égale la référence d'avant, et les quatre autres écrans du
 * relevé sont identiques à la référence.
 */
