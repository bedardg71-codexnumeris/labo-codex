import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { choisirAuMenu } from './harness/menu-du-tableau.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// VUE SIMPLE (lot « Vue simple », consigne de Cowork du 9 nov. 2026) — rapport : `plans de travail/RAPPORT-2026-11-09-vue-simple.md`.
// Deux vues, « Vue simple » et « Vue étendue ». La vue simple réduit l'application à une fonction : passer de résultats non
// sommatifs à une note chiffrée. Ce banc suit le parcours d'un nouvel arrivant, de l'application vide jusqu'à la vue étendue
// et retour, PAR L'INTERFACE (aucune donnée semée, sauf où c'est dit). Noms fictifs. Écrit et éprouvé sous Chromium
// (session cloud) ; le verdict WebKit se prend sur le Mac.

const patternsAttendus = [/version\.json/i, /Cross origin requests/i, /Not allowed to load local resource/i, /favicon/i, /ERR_FILE_NOT_FOUND/i];
const CLE_CHOIX = 'laboCodex.vue';

// La règle arrêtée par Grégoire : un novice ne lit aucun de ces mots en vue simple.
const MOTS_INTERDITS = /horaire|cong[ée]s?\b|calendrier|grille|crit[èe]re|cartouche|annotation|pr[ée]sence|d[ée]pistage|portfolio|artefact/i;
// ↻ 22 nov. 2026 (décision de Grégoire, 9 h 14 : les critères d'une cible se règlent en vue simple, mots acceptés « Critères,
// un par ligne », « Critère essentiel »…) : « critère » se lit dans les seules zones des cibles d'une pratique « Par
// standards », nommées ici. Partout ailleurs, la règle du 9 nov. tient.
// ↻ 21 déc. 2026 (assemblage 1.283.0, Grégoire, 18 h 16) : « critère » se lit aussi dans la zone du guide de pratique
// (« tes critères », PR 186), qui sert justement à les fixer avec une IA.
const OU_CRITERE_SE_LIT = ['#vs-bloc-cibles', '.tc-fenetre', '.accueil-skill-ia--vue-simple'];
// Décision de Grégoire (9 nov. 2026, 19 h 35) : « étudiant·e », jamais « élève », sur tout écran de la vue simple.
// ↻ 16 déc. 2026 (assemblage 1.278.0, règle 18 cas 2) : le mot entier seulement. Sans borne à gauche, « relève » passait
// pour « élève » : « Seul un compteur de pages, sans cookie, relève les pages ouvertes » (À propos, texte validé mot pour
// mot par Grégoire le 16 déc., CADRAGE-2026-12-16-mesure-usage-plausible.md § 7). La règle « étudiant·e » ne change pas.
const MOT_ELEVE = /(?<![a-zà-ÿ])[ée]l[èe]ves?\b/i;
// « codex » : toléré dans la phrase qui l'introduit et, pour cette version (décision de Cowork, 19 h 40), à ces endroits, nommés un à un.
const OU_CODEX_EST_TOLERE = [
    '.modal-js-overlay',           // l'aperçu du geste d'enregistrement (« Mettre à jour le codex », « codex-manifeste.json »)
    '#overlay-backup-reminder',    // le rappel de sauvegarde (« Mets ton codex à jour »)
    '.notification-succes',        // la confirmation ou l'échec du geste (« Codex mis à jour », « Codex non mis à jour »)
    '.vs-apropos'                  // « À propos » : le même texte dans les trois vues (Grégoire, 8 déc. 2026, 19 h 02), qui présente le codex
];
const PHRASE_CODEX = 'Tes données restent dans ce navigateur. Enregistre-les dans un fichier, ton codex, pour ne pas les perdre et pour les rouvrir ailleurs.';
const LISTE = '9990001, Albatros, Ada\n9990002;Baobab;Boréal\n9990003\tCormoran\tChloé\n9990004 Dahlia Dario';

async function ouvrir(page) {
    const erreurs = [];
    const garder = (m) => { if (!patternsAttendus.some((re) => re.test(m))) erreurs.push(m); };
    page.on('console', (m) => { if (m.type() === 'error') garder(`console.error: ${m.text()}`); });
    page.on('pageerror', (e) => garder(`pageerror: ${e.message}`));
    page.on('dialog', (d) => { erreurs.push(`dialogue: ${d.message()}`); d.dismiss().catch(() => {}); });
    // Sous un banc (`navigator.webdriver`), l'application s'ouvre en vue étendue pour ne pas déplacer les autres bancs
    // (`vueAuDemarrage`). Ce banc-ci éprouve la règle que vivent les utilisateurs : il éteint le drapeau.
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.goto(indexHtml);
    await attendreApplication(page);
    return erreurs;
}

/**
 * Refait le choix de la vue au démarrage (`VueSimple.demarrer`), SANS RECHARGER LA PAGE. Les essais qui sèment des données
 * ou ouvrent un fichier s'en servent : sous WebKit, une page qui recharge pendant une mesure a fait rougir des bancs sur
 * le Mac (9 nov. 2026). Un seul essai recharge vraiment, parce que le rechargement est son sujet (« au rechargement… »).
 */
async function redemarrerLaVue(page) {
    await page.evaluate(async () => {
        await window.db.flush();
        const actif = (window.db.getSync('trimestres', []) || []).find((t) => t && t.actif);
        if (actif) window.trimestreActif = actif.id;
        if (window.invaliderCachePratique) window.invaliderCachePratique();
        window.VueSimple.demarrer();
    });
}

/** Attend que plus rien ne bouge : aucune animation finie en cours (une section apparaît en 0,3 s). Avant toute MESURE de taille ou de position. */
async function auRepos(page) {
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || !a.effect || a.effect.getComputedTiming().iterations === Infinity));
}

const ecran = (page, nom) => page.locator(`#simple-${nom}-contenu`);
const allerA = async (page, nom) => { await page.locator(`.navigation-vue-simple [data-onglet="simple-${nom}"]`).click(); await expect(page.locator(`#section-simple-${nom}`)).toBeVisible(); };
const caseTn = (page, rangee, colonne) => page.locator(`#vs-tableau-hote tbody tr:nth-child(${rangee}) td.tn-cellule:nth-of-type(${colonne}) .tn-case`);
const noteTn = (page, rangee) => page.locator(`#vs-tableau-hote tbody tr:nth-child(${rangee}) .tn-note-valeur`);

async function collerLaClasse(page) {
    await ecran(page, 'accueil').locator('[data-param="classe"]').click();
    await page.fill('#vs-liste', LISTE);
    await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
    await expect(ecran(page, 'classe').locator('.vs-succes')).toHaveText('Classe créée : 4 étudiant·es.');
}

// ↻ 29 nov. 2026 (la vue simple aux trois familles) : on choisit une FAMILLE, puis le modèle. Le modèle par niveaux
// s'installe par « Choisir la cumulative » (toutes les productions, jetons refusés, comme avant) ; les spécifications et
// « Par standards » se choisissent après « Choisir l'alternative ».
// ↻ lot « points » (29 nov. 2026) : « Choisir la cumulative » installe maintenant une cumulative EN POINTS. Les essais de
// ce banc éprouvent le tableau des NIVEAUX : ils arrivent à une pratique par niveaux où tout compte, sans reprise (celle
// que le modèle installait avant le lot), par le seul chemin que l'écran offre — une hybride avec reprise, réglée « En
// niveaux », puis la reprise retirée. Son nom, posé par l'application, suit sa famille : « Cumulative ».
async function cumulativeEnNiveaux(page) {
    const reglage = async (bloc, pose) => {
        await page.locator(`#vs-bloc-${bloc} [data-action="VueSimple.regler"]`).click();
        await pose();
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(ecran(page, 'pratique').locator('.vs-succes')).toBeVisible();
    };
    await page.locator('[data-action="VueSimple.choisirFamille"][data-param="hybride"]').click();
    await page.locator('#vs-hybride-reprise').check();
    await page.locator('#vs-hybride-creer').click();
    await reglage('inscription', () => page.locator('input[name="vs-inscription"][value="niveaux"]').check());
    await reglage('reprise', () => page.locator('#vs-reprise-offerte').uncheck());
    await expect(ecran(page, 'pratique').locator('.vs-intro').first()).toHaveText('Famille Cumulative');
}

async function choisirLeModele(page, modele) {
    await allerA(page, 'pratique');
    if (modele === 'STD-n-meilleurs') await cumulativeEnNiveaux(page);
    else {
        await page.locator('[data-action="VueSimple.choisirFamille"][data-param="alternative"]').click();
        await page.locator(`[data-action="VueSimple.choisirModele"][data-param="${modele}"]`).click();
    }
    await expect(ecran(page, 'pratique').locator(modele === 'SPE-simple' ? '#vs-bloc-paliers' : '#vs-bloc-regle')).toBeVisible();
}

/** « Régler » : ouvre un réglage de l'écran Pratique (regle, niveaux, types, paliers). */
async function regler(page, quoi) {
    await allerA(page, 'pratique');
    await page.locator(`#vs-bloc-${quoi} [data-action="VueSimple.regler"]`).click();
    await expect(page.locator(`#vs-bloc-${quoi} [data-action="VueSimple.enregistrerReglage"]`)).toBeVisible();
}

async function enregistrerLeReglage(page, mot) {
    await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
    await expect(ecran(page, 'pratique').locator('.vs-succes')).toHaveText(mot);
}

/** Règle « N meilleures productions », par « Régler ». */
async function reglerLesMeilleures(page, n) {
    await regler(page, 'regle');
    await page.locator('input[name="vs-regle"][value="meilleurs"]').check();
    await page.fill('#vs-regle-nombre', String(n));
    // ↻ amendement 5 (29 nov. 2026) : quand cette règle fait passer la pratique de cumulative à hybride, le message le dit.
    await enregistrerLeReglage(page, /^Règle enregistrée\.( Ta pratique est maintenant hybride\.)?$/);
}

async function ajouterProduction(page, nom, date, type) {
    await ecran(page, 'resultats').locator('[data-action="VueSimple.ouvrirProduction"]').first().click();
    await page.fill('#vs-production-nom', nom);
    if (date) await page.fill('#vs-production-date', date);
    if (type) await page.selectOption('#vs-production-type', { label: type });
    await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
    await expect(page.locator('#vs-tableau-hote .tn-production-titre', { hasText: new RegExp(`^${nom}$`) })).toBeVisible();
}

/** Le novice par standards, SANS OUVRIR AUCUN RÉGLAGE : classe, modèle, trois productions, des résultats pour Ada et un pour Boréal. */
async function novice(page) {
    await collerLaClasse(page);
    await choisirLeModele(page, 'STD-n-meilleurs');
    await allerA(page, 'resultats');
    await ajouterProduction(page, 'Production 1', '2026-11-02');
    await ajouterProduction(page, 'Production 2', '2026-11-09');
    await ajouterProduction(page, 'Production 3', '');
    await caseTn(page, 1, 1).focus();
    await page.keyboard.press('e');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('m');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('d');
    await caseTn(page, 2, 1).focus();
    await page.keyboard.press('i');
    // ↻ 29 nov. 2026 (décision de Grégoire) : dans un trimestre neuf, « D » vaut 60 (65 avant) ; la note d'Ada passe de 80 à 78.
    await expect(noteTn(page, 1)).toHaveText('78,3');   // toutes les productions : E (100), M (75), D (60) → 235 / 3 = 78,3
}

/** L'empreinte des données : toutes les clés de `db` et tout `localStorage`, sauf le choix de la vue (qui n'est pas une donnée). */
async function empreinte(page) {
    return page.evaluate(async (cleChoix) => {
        await window.db.flush();
        const cles = (await window.db.keys()).filter((c) => c !== 'laboCodex.outilsRecents').sort();   // 1.307 : les écrans récents de « Tes outils » s'écrivent d'eux-mêmes
        const base = {};
        for (const c of cles) base[c] = JSON.stringify(await window.db.get(c, null));
        const local = {};
        Object.keys(window.localStorage).sort().forEach((k) => { if (k !== cleChoix && k !== 'laboCodex.outilsRecents') local[k] = window.localStorage.getItem(k); });
        return { compte: cles.length, base, local };
    }, CLE_CHOIX);
}

function differences(avant, apres) {
    const diff = [];
    ['base', 'local'].forEach((zone) => {
        new Set([...Object.keys(avant[zone]), ...Object.keys(apres[zone])]).forEach((k) => {
            if (avant[zone][k] !== apres[zone][k]) diff.push(`${zone}:${k}`);
        });
    });
    return diff;
}

async function basculer(page, vue) {
    await page.locator('#entete-menu-bouton').click();
    await page.locator(vue === 'simple' ? '#menu-vue-simple' : '#menu-vue-etendue').click();
    await expect(page.locator('body')).toHaveClass(vue === 'simple' ? /vue-simple/ : /^(?!.*vue-simple)/);
}

/** Ce qu'un utilisateur lit à l'écran : le texte rendu, et les libellés portés par les éléments visibles. */
async function ceQuiSeLit(page) {
    return page.evaluate(([toleres, criteres]) => {
        const visibles = [...document.querySelectorAll('body *')].filter((n) => (n.checkVisibility ? n.checkVisibility() : n.offsetParent !== null));
        const attributs = visibles.map((n) => ['title', 'aria-label', 'placeholder', 'alt'].map((a) => n.getAttribute(a)).filter(Boolean).join(' | ')).filter(Boolean);
        let texte = document.body.innerText;
        // « critère » retiré du texte des zones des cibles, et d'elles seules (le reste de leur texte est lu).
        criteres.forEach((sel) => document.querySelectorAll(sel).forEach((n) => { const t = n.innerText; if (t) texte = texte.split(t).join(t.replace(/crit[èe]res?/gi, '')); }));
        // Le texte hors des endroits où « codex » est toléré : celui de ces éléments est retiré du texte lu.
        let horsToleres = texte;
        toleres.forEach((sel) => document.querySelectorAll(sel).forEach((n) => { const t = n.innerText; if (t) horsToleres = horsToleres.split(t).join(''); }));
        return { texte, horsToleres, attributs: attributs.join('\n') };
    }, [OU_CODEX_EST_TOLERE, OU_CRITERE_SE_LIT]);
}

async function aucunMotInterdit(page, ou) {
    const lu = await ceQuiSeLit(page);
    const motDans = (t) => { const m = t.match(MOTS_INTERDITS); return m ? `${ou} : « ${m[0]} » dans « ${t.slice(Math.max(0, m.index - 60), m.index + 60).replace(/\s+/g, ' ')} »` : null; };
    expect(motDans(lu.texte)).toBeNull();
    expect(motDans(lu.attributs)).toBeNull();
    // Aucun chemin vers un écran de la vue étendue (« Conception › Pratiques », « Cadre › Trimestre ») : elle n'est pas affichée.
    const chemin = lu.texte.match(/[^\n]*›[^\n]*/);
    expect(chemin ? `${ou} : un chemin de la vue étendue, « ${chemin[0].trim().slice(0, 120)} »` : null).toBeNull();
    // « codex » : toléré dans la seule phrase qui l'introduit.
    const eleve = (lu.texte + '\n' + lu.attributs).match(MOT_ELEVE);
    expect(eleve ? `${ou} : « ${eleve[0]} » se lit, au lieu de « étudiant·e »` : null).toBeNull();
    const sansLaPhrase = lu.horsToleres.split(PHRASE_CODEX).join('');
    const codex = sansLaPhrase.match(/codex/i);
    expect(codex ? `${ou} : « codex » dans « ${sansLaPhrase.slice(Math.max(0, codex.index - 60), codex.index + 60).replace(/\s+/g, ' ')} »` : null).toBeNull();
}

test.describe('Vue simple · le parcours d\'un nouvel arrivant', () => {
    test('1 à 9 : de l\'application vide à la note, à la sauvegarde, à la vue étendue, et retour', async ({ page }) => {
        test.setTimeout(120000);
        const erreurs = await ouvrir(page);

        // 1. Application vide : vue simple, accueil à quatre cartes.
        await expect(page.locator('body')).toHaveClass(/vue-simple/);
        await expect(page.locator('#section-simple-accueil')).toBeVisible();
        await expect(ecran(page, 'accueil').locator('.vs-titre')).toHaveText('La notation alternative, simplifiée');   // Grégoire, 10 nov., 13 h 39
        await expect(ecran(page, 'accueil').locator('.vs-etape')).toHaveCount(4);
        await expect(page.locator('.navigation-vue-simple button')).toHaveText(['Accueil', 'Listes', 'Pratique de notation', 'Résultats', 'Note finale']);   // ↻ 29 nov. 2026 (texte 1) ; « Listes » le 8 déc. 2026
        await expect(page.locator('.navigation-principale:not(.navigation-vue-simple)')).toBeHidden();
        await expect(page.locator('#btn-codex .codex-label-btn')).toHaveText('Sauvegarder');
        await expect(page.locator('#btn-codex')).toHaveAttribute('aria-label', 'Sauvegarder');

        // 2. Il colle sa liste : trimestre, cours et groupe se créent en coulisse, sans rien d'inventé.
        await collerLaClasse(page);
        await expect(ecran(page, 'classe').locator('.vs-table tbody tr')).toHaveCount(4);
        const coulisse = await page.evaluate(() => {
            const t = window.db.getSync('trimestres', []).filter((x) => x.id !== 'demo');
            const id = t[0].id;
            const gc = window.db.getSync(id + '_groupesCours', []);
            return { trimestres: t.length, actif: t[0].actif, id, groupes: gc.length, horaireId: gc[0].horaireId, pratiqueId: gc[0].pratiqueId,
                cours: window.db.getSync('cours', []).filter((c) => c.id === gc[0].coursId).map((c) => [c.nomCours, c.nature]),
                eleves: window.db.getSync(id + '_groupeEtudiants', []).map((e) => `${e.da} ${e.nom} ${e.prenom} ${e.coursId === gc[0].coursId}`),
                calendrier: window.db.getSync(id + '_cadreCalendrier', null), horaires: window.db.getSync(id + '_horaires', null), conges: window.db.getSync(id + '_journeesSansCours', null),
                actifId: (window.db.getSync('groupeCoursActif', null) || {}).id === gc[0].id };
        });
        expect(coulisse).toMatchObject({ trimestres: 1, actif: true, groupes: 1, horaireId: null, pratiqueId: null, cours: [['Mon cours', 'cours']], actifId: true });
        expect(coulisse.eleves).toEqual(['9990001 Albatros Ada true', '9990002 Baobab Boréal true', '9990003 Cormoran Chloé true', '9990004 Dahlia Dario true']);
        expect((coulisse.calendrier || {}).dateDebut || '').toBe('');   // aucun faux calendrier
        expect(coulisse.horaires || []).toEqual([]);                    // aucun faux horaire
        expect(coulisse.conges || []).toEqual([]);

        // 3. Il choisit un modèle et la règle qui construit la note.
        await choisirLeModele(page, 'STD-n-meilleurs');
        await expect(page.locator('#vs-bloc-regle .vs-valeur')).toHaveText('La note retient toutes les productions évaluées.');   // la règle de départ (Grégoire, 9 nov.)
        await reglerLesMeilleures(page, 2);
        await expect(page.locator('#vs-bloc-regle .vs-valeur')).toHaveText('La note retient les 2 meilleures productions.');
        const pratique = await page.evaluate(() => {
            const gc = window.db.getSync('groupeCoursActif', null);
            const p = window.db.getSync(window.cle('pratiquesConfigurables'), []).find((x) => x.id === gc.pratiqueId);
            const echelle = window.db.getSync(window.cle('echellesTemplates'), []).find((e) => e.id === p.configuration.echelleId);
            return { n: window.db.getSync(window.cle('pratiquesConfigurables'), []).length, nom: p.nom, type: p.configuration.type, pf: p.configuration.portfolio,
                echelle: { nom: echelle.nom, aElle: echelle.pratiqueId === p.id, lettres: echelle.niveaux.map((x) => x.code).join(' ') } };
        });
        // L'échelle est née avec la pratique : une copie à elle, « Mes niveaux », pas l'échelle de départ du trimestre.
        // 21 nov. 2026 : le NOM RANGÉ de la pratique créée par le modèle est celui de sa famille. Du 13 au 21 nov., ce
        // modèle rangeait « Par standards », le nom d'une autre pratique (rapport de la release du 21 nov., STOCK).
        expect(pratique.nom).toBe('Hybride');   // ↻ amendement 5 (29 nov. 2026) : née « Cumulative », la pratique a reçu la règle « N meilleures » plus haut ; son nom, posé par l'application, a suivi sa famille
        // ↻ 22 nov. 2026 : « Mes niveaux » copie l'échelle de départ d'un trimestre neuf, « 0 – Aucun » en tête (avant : « PS »).
        expect(pratique).toMatchObject({ n: 1, type: 'standards', pf: { methodeSelection: 'meilleurs', nombreARetenir: 2 }, echelle: { nom: 'Mes niveaux', aElle: true, lettres: '0 I D M E' } });

        // 4. Le tableau sans colonne ne reste pas muet : il dit quoi faire et montre « + Production ».
        await allerA(page, 'resultats');
        await expect(page.locator('#vs-tableau-hote .tn-etat-vide')).toHaveText('Ton tableau n’a pas encore de colonne. Ajoute ta première production : un nom et une date.');
        await expect(page.locator('#vs-tableau-hote .tn-etat-geste button')).toHaveText('+ Production');
        await page.locator('#vs-tableau-hote .tn-etat-geste button').click();
        await expect(page.locator('#vs-production-formulaire input, #vs-production-formulaire select')).toHaveCount(2);   // un nom et une date, rien d'autre
        await page.locator('[data-action="VueSimple.fermerProduction"]').click();
        await ajouterProduction(page, 'Production 1', '2026-11-02');
        await ajouterProduction(page, 'Production 2', '2026-11-09');
        await ajouterProduction(page, 'Production 3', '');
        await expect(page.locator('#vs-tableau-hote .tn-col-production .tn-production-titre')).toHaveText(['Production 1', 'Production 2', 'Production 3']);
        const productions = await page.evaluate(() => window.db.getSync(window.cle('productions'), []));
        expect(productions).toHaveLength(3);
        expect(Object.keys(productions[0]).sort()).toEqual(['coursId', 'dansBibliotheque', 'dateCreation', 'dateEcheance', 'dateModification', 'description', 'id', 'numero', 'titre', 'type']);
        expect(productions.map((p) => [p.titre, p.type, p.dateEcheance, p.numero])).toEqual([['Production 1', 'autre', '2026-11-02', 1], ['Production 2', 'autre', '2026-11-09', 2], ['Production 3', 'autre', '', 3]]);

        // 5. Il inscrit ses résultats au tableau.
        await expect(page.locator('#vs-tableau-hote .tn-case')).toHaveCount(12);
        // ↻ 22 nov. 2026 : le premier niveau de l'échelle de départ d'un trimestre neuf est « 0 – Aucun » (avant : « PS »).
        await choisirAuMenu(page, caseTn(page, 1, 1), '0');   // ↻ 28 déc. 2026 : au menu de la case (avant : au toucher, '' → 0)
        await expect(caseTn(page, 1, 1)).toHaveText('0');
        await caseTn(page, 1, 1).focus();
        await page.keyboard.press('e');
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('m');
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('d');
        await caseTn(page, 2, 1).focus();
        await page.keyboard.press('i');
        await expect(noteTn(page, 1)).toHaveText('87,5');
        await expect(noteTn(page, 2)).toHaveText('40');
        const copies = await page.evaluate(() => window.db.getSync(window.cle('evaluationsSauvegardees'), []));
        expect(copies).toHaveLength(4);
        expect(copies.every((c) => c.sansGrille === true && c.grilleId === null)).toBe(true);

        // 6. Il voit la note de chaque étudiant·e et exporte le CSV.
        await allerA(page, 'note');
        await expect(ecran(page, 'note').locator('.vs-notes tbody tr')).toHaveCount(4);
        await expect(ecran(page, 'note').locator('.vs-notes tbody tr').nth(0)).toContainText('Ada Albatros');
        await expect(ecran(page, 'note').locator('.vs-note-valeur')).toHaveText(['87,5', '40', '–', '–']);
        const simule = await page.evaluate(() => { const gc = window.db.getSync('groupeCoursActif', null); return window.arrondirNoteAuDixieme(window.simulerIndices('9990001', gc.pratiqueId).P); });
        expect(simule).toBe(87.5);   // la note de l'écran est celle de l'export
        const [csv] = await Promise.all([page.waitForEvent('download'), ecran(page, 'note').locator('[data-action="exporterSyntheseResultatsCSV"]').click()]);
        const contenu = readFileSync(await csv.path(), 'utf8');
        expect(contenu).toMatch(/9990001[;,]"?Albatros"?[;,]"?Ada"?/);
        expect(contenu.split(/\r?\n/).find((l) => l.includes('9990001'))).toContain('87.5');
        expect(contenu.split(/\r?\n/).filter((l) => /^"?999000\d/.test(l))).toHaveLength(4);

        // 7. Il sauvegarde : même place, même point d'état ; la phrase à l'ouverture ; un fichier s'écrit.
        await page.locator('#btn-codex').click();
        await expect(page.locator('#codex-menu-statut-haut .vs-phrase-sauvegarder')).toHaveText(PHRASE_CODEX);
        await expect(page.locator('#codex-menu .codex-menu-item:visible')).toHaveText([/Enregistrer dans un fichier/, /Ouvrir un fichier…/]);
        // La fenêtre de choix du navigateur ne s'ouvre pas sans écran : un fichier en mémoire la remplace et compte ses écritures
        // (le remplaçant des bancs du codex, 1007-codex-a-part-avant-suppression.spec.js). L'aperçu, lui, est le vrai.
        await page.evaluate(() => {
            window.__ecritures = [];
            window.showSaveFilePicker = async ({ suggestedName }) => ({ async createWritable() {
                return { async write(blob) { window.__ecritures.push({ fichier: suggestedName, octets: blob.size }); }, async close() {}, async abort() {} };
            } });
        });
        await page.locator('.codex-menu-item--simple[data-action="Codex.actionEnregistrer"]').click();
        await page.locator('.modal-js-overlay button', { hasText: 'Mettre à jour' }).click();
        await expect.poll(() => page.evaluate(() => window.__ecritures.length), { timeout: 20000 }).toBe(1);
        const ecriture = await page.evaluate(() => window.__ecritures[0]);
        expect(ecriture.octets).toBeGreaterThan(1000);
        await page.locator('#btn-codex').click();
        await expect(page.locator('#codex-menu-statut-haut')).toContainText('Ton fichier est à jour.');
        await page.locator('#btn-codex').click();

        // 8. Il passe à la vue étendue : sa classe, sa pratique et ses résultats y sont, sans perte ni doublon.
        // Ici on VISITE des écrans de la vue étendue, qui recalculent des indices dérivés (comportement d'avant le lot) : la
        // comparaison porte donc sur ce que l'enseignant a donné. La bascule seule, octet pour octet : le bloc suivant.
        const sesDonnees = (e) => Object.fromEntries(Object.entries(e.base).filter(([k]) => !k.startsWith('demo_') && /^(trimestres|cours|groupeCoursActif|.*_(groupeEtudiants|groupesCours|pratiquesConfigurables|productions|evaluationsSauvegardees|echellesTemplates))$/.test(k)));
        const avant = await empreinte(page);
        expect(Object.keys(sesDonnees(avant)).length).toBe(9);
        await basculer(page, 'etendue');
        await expect(page.locator('#section-accueil')).toBeVisible();
        await expect(page.locator('.navigation-principale:not(.navigation-vue-simple)')).toBeVisible();
        await expect(page.locator('.navigation-vue-simple')).toBeHidden();
        await expect(page.locator('#btn-codex .codex-label-btn')).toHaveText('Codex');
        await expect(page.locator('#codex-indicateur')).toBeVisible();   // le même point d'état, dans les deux vues
        await page.evaluate(() => window.naviguerVers('evaluations', 'tableau'));   // sa sous-section depuis le 11 nov. 2026
        await expect(page.locator('#tableau-notation-hote .tn-case')).toHaveCount(12);
        await expect(page.locator('#tableau-notation-hote tbody tr:nth-child(1) .tn-note-valeur')).toHaveText('87,5');
        await expect(page.locator('#tableau-notation-hote .tn-avis')).toBeVisible();   // en vue étendue, les mots validés ne bougent pas
        await page.evaluate(() => window.naviguerVers('suivi', 'liste'));
        await expect(page.locator('#suivi-liste')).toContainText('Albatros');
        await page.evaluate(() => window.naviguerVers('conception', 'pratiques-notation'));
        await expect(page.locator('#selectionPratiques')).toContainText('Hybride');   // ↻ amendement 5 (29 nov. 2026) : le nom a suivi la famille
        await page.evaluate(() => window.naviguerVers('conception', 'productions'));
        await expect(page.locator('#conception-productions')).toContainText('Production 3');

        // 9. Il revient à la vue simple : idem.
        await basculer(page, 'simple');
        await expect(page.locator('#section-simple-accueil')).toBeVisible();
        await expect(ecran(page, 'accueil').locator('.vs-etape-etat')).toHaveText(['4 étudiant·es', 'Hybride']);   // ↻ 29 nov. 2026 (décision de Grégoire, 9 h 58) : la famille DÉDUITE, plus le titre d'une carte — la règle a été réglée plus haut sur « N meilleures », la pratique « Cumulative par niveaux » se lit donc « Hybride »
        await allerA(page, 'resultats');
        await expect(page.locator('#vs-tableau-hote .tn-case')).toHaveCount(12);
        await expect(noteTn(page, 1)).toHaveText('87,5');
        const apres = await empreinte(page);
        expect(sesDonnees(apres)).toEqual(sesDonnees(avant));
        expect(erreurs).toEqual([]);
    });

    test('au rechargement, celui qui a bâti sa classe en vue simple y reste ; la vue étendue choisie reste aussi', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        // LE SEUL ESSAI QUI RECHARGE : le rechargement est son sujet. Rien n'est mesuré autour : les écritures sont vidées
        // avant, l'application est attendue après, puis des états seulement (une classe, un texte).
        await page.evaluate(() => window.db.flush());
        await page.reload();
        await attendreApplication(page);
        await expect(page.locator('body')).toHaveClass(/vue-simple/);
        await expect(ecran(page, 'accueil').locator('.vs-etape-etat').first()).toHaveText('4 étudiant·es');
        await basculer(page, 'etendue');
        await page.evaluate(() => window.db.flush());
        await page.reload();
        await attendreApplication(page);
        await expect(page.locator('body')).not.toHaveClass(/vue-simple/);
        await expect(page.locator('#section-accueil')).toBeVisible();
        expect(erreurs).toEqual([]);
    });

    test('par spécifications : « + Production » demande le type quand la pratique en a plus d\'un ; acceptable ou non, la note suit', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'SPE-simple');
        await expect(page.locator('#vs-bloc-paliers .vs-paliers-lus li')).toHaveText([/Excellence 90 · Projet : 2, Examen : 1/, /Réussite 70 · Projet : 1, Examen : 1/]);
        await regler(page, 'paliers');
        await page.locator('.vs-palier-rangee').nth(0).locator('.vs-palier-nombre[data-type="1"]').fill('1');   // Excellence : 1 projet, 1 examen
        await enregistrerLeReglage(page, 'Paliers enregistrés.');
        await allerA(page, 'resultats');
        await ecran(page, 'resultats').locator('[data-action="VueSimple.ouvrirProduction"]').first().click();
        await expect(page.locator('#vs-production-type option')).toHaveText(['Projet', 'Examen']);
        await page.locator('[data-action="VueSimple.fermerProduction"]').click();
        await ajouterProduction(page, 'Projet fictif', '2026-11-02', 'Projet');
        await ajouterProduction(page, 'Examen fictif', '2026-11-09', 'Examen');
        await caseTn(page, 1, 1).focus();
        await page.keyboard.press('a');
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('a');
        await expect(caseTn(page, 1, 2)).toHaveText('✓');
        await expect(noteTn(page, 1)).toHaveText('90');
        await allerA(page, 'note');
        await expect(ecran(page, 'note').locator('.vs-note-valeur').first()).toHaveText('90');
        expect(erreurs).toEqual([]);
    });
});

/* ============================== LA LISTE DE LÉA ==============================
   Retour vécu de Grégoire (10 nov. 2026, 12 h 42) : la liste exportée de Léa, collée telle quelle, rendait « Aucune ligne
   lue » et 28 lignes refusées. Noms INVENTÉS ; la forme est celle de l'export : valeurs ="…", point-virgule final, ligne
   de titres, colonne « Statut du cours » vide ou « Inactif ». Vingt lignes, une inactive, accents, trait d'union, apostrophe. */
const TITRES_LEA = ['No de DA', 'Groupe', 'Nom de l\'étudiant', 'Prénom de l\'étudiant', 'Statut du cours', 'Prog.', 'Services adaptés', ''];
const NOMS_LEA = [
    ['Albatros', 'Ada'], ['Baobab', 'Boréal'], ['Cormoran', 'Chloé'], ['Dahlia', 'Désiré'], ['Épervier', 'Élodie'],
    ['Fougère-Lanoix', 'Félix'], ['Goéland', 'Gaëlle'], ['D\'Hirondelle', 'Hugo'], ['Ibis', 'Inès'], ['Jacinthe', 'Jérôme'],
    ['Kiwi', 'Karine'], ['Lupin', 'Léo'], ['Mélèze', 'Maëlle'], ['Narval', 'Noé'], ['Orme', 'Océane'],
    ['Pélican', 'Pierre-Luc'], ['Quetzal', 'Quentin'], ['Roitelet', 'Rosalie'], ['Saule', 'Sébastien'], ['Tétras', 'Thérèse']
];
const daLea = (i) => '26' + String(i + 1).padStart(5, '0');
function listeLea(sep) {
    const v = (x) => '="' + x + '"';
    const lignes = NOMS_LEA.map(([nom, prenom], i) => [v(daLea(i)), v('00007'), v(nom), v(prenom), i === 1 ? ' Inactif' : ' ', v(i % 2 ? '501.A0' : '241.A0'), ''].join(sep));
    return [TITRES_LEA.join(sep)].concat(lignes).join('\r\n') + '\r\n';
}

async function collerLea(page, texte) {
    await ecran(page, 'accueil').locator('[data-param="classe"]').click();
    await page.fill('#vs-liste', texte);
    await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
}

const elevesInscrits = (page) => page.evaluate(() => (window.db.getSync(window.cle('groupeEtudiants'), []) || []).map((e) => `${e.da} ${e.nom} ${e.prenom}`));

test.describe('Vue simple · la liste de Léa, collée telle quelle', () => {
    for (const [nomSep, sep] of [['point-virgule', ';'], ['tabulation', '\t'], ['virgule', ',']]) {
        test(`séparée par ${nomSep} : la classe est créée, la personne inactive mise de côté et nommée`, async ({ page }) => {
            const erreurs = await ouvrir(page);
            await collerLea(page, listeLea(sep));
            await expect(ecran(page, 'classe').locator('.vs-succes')).toHaveText('Classe créée : 19 étudiant·es.');
            const inactifs = ecran(page, 'classe').locator('[data-vs-liste="inactifs"]');
            await expect(inactifs.locator('p')).toHaveText('1 personne de ta liste a le statut « Inactif » : mise de côté.');
            await expect(inactifs.locator('li')).toHaveText([`Baobab Boréal ${daLea(1)}`]);
            const inscrits = await elevesInscrits(page);
            expect(inscrits).toHaveLength(19);
            expect(inscrits).not.toContain(`${daLea(1)} Baobab Boréal`);
            NOMS_LEA.forEach(([nom, prenom], i) => { if (i !== 1) expect(inscrits).toContain(`${daLea(i)} ${nom} ${prenom}`); });
            expect(erreurs).toEqual([]);
        });
    }

    test('aucune ligne lue : la cause est dite une fois, avec un exemple, et ce qui marche', async ({ page }) => {
        const erreurs = await ouvrir(page);
        const vingtHuit = Array.from({ length: 28 }, (_, i) => `="26${String(i).padStart(4, '0')}";="Albatros";="Ada"`).join('\n');
        await collerLea(page, vingtHuit);
        const retour = ecran(page, 'classe');
        await expect(retour.locator('.vs-erreur')).toHaveText('Aucune ligne lue. Une ligne par étudiant·e : DA, nom, prénom.');
        await expect(retour.locator('.vs-refusees li')).toHaveCount(1);
        await expect(retour.locator('.vs-refusees li')).toContainText('28 lignes : le DA doit compter 7 chiffres. Par exemple : ="260000";="Albatros";="Ada"');
        await expect(retour.locator('.vs-refusees > p')).toHaveText('Ce qui marche : une ligne par étudiant·e, « 1234567, Tremblay, Alice », ou ta liste de Léa collée telle quelle.');
        expect(await elevesInscrits(page)).toEqual([]);
        expect(erreurs).toEqual([]);
    });
});

/* ============================== PLUSIEURS GROUPES ==============================
   Décision de Grégoire (10 nov. 2026, 13 h 26), après son essai : « Nouveau groupe » et « Retirer ce groupe » sur « Ta
   classe ». Le retrait n'est offert que pour un groupe qui ne porte aucun résultat (limite du 20 sept. 2026). Noms inventés. */
const LISTE_ATELIER = '9990011, Ulmaire, Ulysse\n9990012, Verveine, Victoire\n9990013, Wapiti, Wanda\n9990002, Baobab, Boréal';

const groupesEnBase = (page) => page.evaluate(() => (window.db.getSync(window.cle('groupesCours'), []) || []).map((g) => {
    const cours = (window.db.getSync('cours', []) || []).find((c) => c.id === g.coursId);
    const das = (window.db.getSync(window.cle('groupeEtudiants'), []) || []).filter((e) => e.coursId === g.coursId).map((e) => e.da).sort();
    return { cours: cours ? cours.nomCours : null, das };
}));

async function nouveauGroupe(page, nomCours, liste) {
    await allerA(page, 'classe');
    await ecran(page, 'classe').locator('[data-action="VueSimple.nouveauGroupe"]').click();
    if (nomCours) await page.fill('#vs-nom-cours', nomCours);
    await page.fill('#vs-liste', liste);
    await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
    // Le geste écrit en plusieurs temps (cours, groupe, étudiant·es) : rien ne se lit en base avant son message.
    await expect(ecran(page, 'classe').locator('.vs-succes')).toBeVisible();
}

test.describe('Vue simple · l\'accueil : le titre et « À propos » (Grégoire, 10 nov. et 8 déc. 2026)', () => {
    test('le titre et la note sont à l\'accueil de la vue simple, absents de la vue étendue ; « Sauvegarder » est le mot du bouton', async ({ page }) => {
        const erreurs = await ouvrir(page);
        const accueil = ecran(page, 'accueil');
        await expect(accueil.locator('.vs-titre')).toHaveText('La notation alternative, simplifiée');
        await expect(accueil.locator('.vs-intro')).toHaveText('Quatre étapes, de ta liste d’étudiant·es à ta note finale.');
        // 8 déc. 2026 : la note devient la quatrième colonne de « À propos », au bas de l'accueil.
        // ↻ 8 déc. 2026, 19 h 02 (Grégoire) : la vue simple prend l'« À propos » de la vue étendue, mot pour mot ; la note
        // de confidentialité y cède la place à « Un accès sécuritaire ». Repliable, ouvert la première fois.
        const note = accueil.locator('.vs-apropos');
        await expect(note.locator('.apropos-intertitre')).toHaveText(['Ce que fait l’application', 'Une intelligence 100 % biologique : la tienne', 'Un outil indépendant et gratuit', 'Un accès sécuritaire', 'Besoin d’un coup de main ?', 'Une communauté de pratique']);   // ↻ 14 déc. 2026 (1.274.0) : les deux intertitres d'« À propos » ajoutés par la 1.273.3
        await expect(note.locator('section:not(.apropos-aide)').last()).toContainText('Tes données Luciole ne transitent par aucun serveur');   // ↻ 1.278.0 (règle 18 cas 2) : la colonne « Un accès sécuritaire », texte final validé par Grégoire le 16 déc. (CADRAGE-2026-12-16-mesure-usage-plausible.md § 7) · ↻ 1.274.0 : « À propos » finit par la rangée de l'aide (1.273.3)
        await expect(note.locator('.banniere-bienvenue-toggle')).toHaveAttribute('aria-expanded', 'true');
        await expect(note.locator('.accueil-porte')).toHaveCount(0);
        await expect(page.locator('#btn-codex')).toContainText('Sauvegarder');
        // Sous les quatre cartes, pas au-dessus.
        const ordre = await page.evaluate(() => {
            const n = document.querySelector('#simple-accueil-contenu .vs-apropos');
            const cartes = document.querySelector('#simple-accueil-contenu .vs-etapes');
            return !!(cartes.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING);
        });
        expect(ordre).toBe(true);
        await basculer(page, 'etendue');
        const visibles = await page.evaluate(() => {
            const vus = (texte) => [...document.querySelectorAll('body *')].filter((n) => n.children.length === 0 && n.checkVisibility && n.checkVisibility() && (n.textContent || '').includes(texte)).length;
            const vs = document.querySelector('.vs-apropos');
            return { titre: vus('La notation alternative, simplifiée'), note: !!(vs && vs.checkVisibility && vs.checkVisibility()) };
        });
        expect(visibles).toEqual({ titre: 0, note: false });
        expect(erreurs).toEqual([]);
    });

    for (const [largeur, hauteur] of [[820, 1180], [390, 844]]) {
        test(`à ${largeur} px, la note ne pousse pas les cartes hors de l'écran et ne déborde pas`, async ({ page }) => {
            await page.setViewportSize({ width: largeur, height: hauteur });
            const erreurs = await ouvrir(page);
            await auRepos(page);
            const m = await page.evaluate(() => {
                const r = (sel) => document.querySelector(sel).getBoundingClientRect();
                const premiere = r('#simple-accueil-contenu .vs-etape');
                const note = r('#simple-accueil-contenu .vs-apropos');
                return { premiereEnHaut: premiere.top, hauteur: innerHeight, noteGauche: note.left, noteDroite: note.right, largeur: document.documentElement.clientWidth,
                    defilementHorizontal: document.documentElement.scrollWidth > document.documentElement.clientWidth };
            });
            expect(m.premiereEnHaut).toBeLessThan(m.hauteur);   // la première carte reste dans le premier écran
            expect(m.noteGauche).toBeGreaterThanOrEqual(0);
            expect(m.noteDroite).toBeLessThanOrEqual(m.largeur);
            expect(m.defilementHorizontal).toBe(false);
            expect(erreurs).toEqual([]);
        });
    }
});

test.describe('Vue simple · plusieurs groupes', () => {
    test('deux groupes créés en vue simple gardent chacun leurs étudiant·es ; le sélecteur paraît à deux, sur Classe, Résultats et Note finale', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await expect(ecran(page, 'classe').locator('.vs-select')).toHaveCount(0);
        await nouveauGroupe(page, 'Atelier fictif', LISTE_ATELIER);
        await expect(ecran(page, 'classe').locator('.vs-succes')).toHaveText('Classe créée : 3 étudiant·es.');
        // La même personne ne s'inscrit qu'une fois par trimestre (règle de l'import de la vue étendue) : nommée, jamais déplacée.
        await expect(ecran(page, 'classe').locator('.vs-refusees li')).toHaveText(['Baobab Boréal 9990002 : déjà dans un groupe de ce trimestre']);
        expect(await groupesEnBase(page)).toEqual([
            { cours: 'Mon cours', das: ['9990001', '9990002', '9990003', '9990004'] },
            { cours: 'Atelier fictif', das: ['9990011', '9990012', '9990013'] }
        ]);
        await expect(ecran(page, 'classe').locator('.vs-table tbody tr')).toHaveCount(3);
        for (const nom of ['classe', 'resultats', 'note']) {
            await allerA(page, nom);
            await expect(ecran(page, nom).locator('.vs-select option')).toHaveText(['Mon cours · groupe 1', 'Atelier fictif · groupe 1']);
        }
        await allerA(page, 'classe');
        await page.selectOption('#vs-select-groupe-classe', { label: 'Mon cours · groupe 1' });
        await expect(ecran(page, 'classe').locator('.vs-table tbody tr')).toHaveCount(4);
        expect(erreurs).toEqual([]);
    });

    test('un groupe vide se retire après la question ; retirer le dernier ramène à l\'écran de création', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await nouveauGroupe(page, '', LISTE_ATELIER);
        expect((await groupesEnBase(page)).map((g) => g.cours)).toEqual(['Mon cours', 'Mon cours 2']);
        const classe = ecran(page, 'classe');
        await classe.locator('[data-action="VueSimple.retirerGroupe"]').click();
        await expect(classe.locator('.vs-question p').first()).toHaveText('Retirer « Mon cours 2 · groupe 1 » et ses 3 étudiant·es ? Ce groupe ne porte aucun résultat.');
        expect(await groupesEnBase(page)).toHaveLength(2);   // la question seule n'écrit rien
        await classe.locator('.vs-question [data-action="VueSimple.retirerGroupe"]').click();
        await expect(classe.locator('.vs-succes')).toHaveText('Groupe retiré.');
        expect(await groupesEnBase(page)).toEqual([{ cours: 'Mon cours', das: ['9990001', '9990002', '9990003', '9990004'] }]);
        const restes = await page.evaluate(() => ({
            cours: (window.db.getSync('cours', []) || []).filter((c) => !c.isDemo).map((c) => c.nomCours),
            eleves: (window.db.getSync(window.cle('groupeEtudiants'), []) || []).length
        }));
        expect(restes).toEqual({ cours: ['Mon cours'], eleves: 4 });   // le cours né avec le groupe est parti avec lui
        await expect(classe.locator('.vs-select')).toHaveCount(0);
        await expect(classe.locator('.vs-table tbody tr')).toHaveCount(4);
        await classe.locator('[data-action="VueSimple.retirerGroupe"]').click();
        await classe.locator('.vs-question [data-action="VueSimple.retirerGroupe"]').click();
        await expect(classe.locator('.vs-intro')).toHaveText('Colle ta liste d’étudiant·es, une ligne par étudiant·e : DA, nom, prénom.');
        await expect(classe.locator('[data-action="VueSimple.creerClasse"]')).toHaveText('Créer ma classe');
        expect(await groupesEnBase(page)).toEqual([]);
        expect(erreurs).toEqual([]);
    });

    test('un groupe qui porte un résultat n\'a pas le bouton, et l\'action appelée directement est refusée', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'STD-n-meilleurs');
        await allerA(page, 'resultats');
        await ajouterProduction(page, 'Production 1', '2026-11-02');
        await caseTn(page, 1, 1).focus();
        await page.keyboard.press('m');
        await expect(caseTn(page, 1, 1)).toHaveText('M');
        await allerA(page, 'classe');
        const classe = ecran(page, 'classe');
        await expect(classe.locator('[data-action="VueSimple.retirerGroupe"]')).toHaveCount(0);
        await expect(classe.locator('[data-vs-groupe="porte-resultats"]')).toHaveText('Ce groupe porte des résultats : il ne se retire pas ici.');
        const avant = await page.evaluate(() => ({ g: window.db.getSync(window.cle('groupesCours'), []).length, e: window.db.getSync(window.cle('groupeEtudiants'), []).length, r: window.db.getSync(window.cle('evaluationsSauvegardees'), []).length }));
        expect(avant.r).toBeGreaterThan(0);
        await page.evaluate(async () => { await window.VueSimple.retirerGroupe(); await window.VueSimple.retirerGroupe(); });
        await expect(classe.locator('.vs-erreur')).toHaveText('Ce groupe porte des résultats : il ne se retire pas ici.');
        const apres = await page.evaluate(() => ({ g: window.db.getSync(window.cle('groupesCours'), []).length, e: window.db.getSync(window.cle('groupeEtudiants'), []).length, r: window.db.getSync(window.cle('evaluationsSauvegardees'), []).length }));
        expect(apres).toEqual(avant);
        expect(erreurs).toEqual([]);
    });

    test('à 820 px, la colonne « Note provisoire » laisse voir au moins trois productions', async ({ page }) => {
        test.setTimeout(120000);
        await page.setViewportSize({ width: 820, height: 1180 });
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'STD-n-meilleurs');
        await allerA(page, 'resultats');
        for (const n of ['Production 1', 'Production 2', 'Production 3', 'Production 4', 'Production 5']) await ajouterProduction(page, n, '2026-11-02');
        await auRepos(page);
        const mesure = await page.evaluate(() => {
            const hote = document.querySelector('#vs-tableau-hote');
            const note = hote.querySelector('.tn-col-note').getBoundingClientRect();
            const premiere = hote.querySelector('thead th').getBoundingClientRect();   // la colonne des noms, collée à gauche
            const titres = [...hote.querySelectorAll('.tn-col-production')].map((t) => t.getBoundingClientRect());
            return { noteLargeur: note.width, visibles: titres.filter((r) => r.left >= premiere.right - 1 && r.right <= note.left + 1).length, total: titres.length };
        });
        expect(mesure.total).toBe(5);
        expect(mesure.visibles).toBeGreaterThanOrEqual(3);
        expect(erreurs).toEqual([]);
    });
});

test.describe('Vue simple · les gestes tiennent', () => {
    test('deux clics de suite ne créent ni deux cours, ni deux pratiques, ni deux colonnes', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await ecran(page, 'accueil').locator('[data-param="classe"]').click();
        await page.fill('#vs-liste', LISTE);
        await page.evaluate(() => { const b = document.querySelector('#simple-classe-contenu [data-action="VueSimple.creerClasse"]'); b.click(); b.click(); });
        await expect(ecran(page, 'classe').locator('.vs-succes')).toHaveText('Classe créée : 4 étudiant·es.');
        await allerA(page, 'pratique');
        await page.evaluate(() => { const b = document.querySelector('[data-action="VueSimple.choisirFamille"][data-param="cumulative"]'); b.click(); b.click(); });
        await expect(page.locator('#vs-bloc-regle')).toBeVisible();
        await allerA(page, 'resultats');
        await page.locator('#vs-tableau-hote .tn-etat-geste button').click();
        await page.fill('#vs-production-nom', 'Production 1');
        await page.fill('#vs-production-points', '20');   // ↻ lot « points » (29 nov. 2026) : la cumulative est en points, une production porte ses points
        await page.evaluate(() => { const b = document.querySelector('[data-action="VueSimple.ajouterProduction"]'); b.click(); b.click(); });
        await expect(page.locator('#vs-tableau-hote .tn-production-titre')).toHaveText(['Production 1']);
        const comptes = await page.evaluate(() => ({ cours: window.db.getSync('cours', []).filter((c) => !c.isDemo).length, groupes: window.db.getSync(window.cle('groupesCours'), []).length,
            pratiques: window.db.getSync(window.cle('pratiquesConfigurables'), []).length, productions: window.db.getSync(window.cle('productions'), []).length }));
        expect(comptes).toEqual({ cours: 1, groupes: 1, pratiques: 1, productions: 1 });
        expect(erreurs).toEqual([]);
    });

    test('« Changer de modèle » puis le même modèle : la pratique laissée est reprise, pas doublée', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        // ↻ lot « points » (29 nov. 2026) : la pratique que « Choisir la cumulative » laisse et reprend est la cumulative EN POINTS.
        const choisirLaCumulative = async () => { await allerA(page, 'pratique'); await page.locator('[data-action="VueSimple.choisirFamille"][data-param="cumulative"]').click(); await expect(page.locator('#vs-bloc-regle')).toBeVisible(); };
        await choisirLaCumulative();
        await page.locator('[data-action="VueSimple.changerModele"]').click();
        await expect(page.locator('[data-action="VueSimple.choisirFamille"]')).toHaveCount(3);   // ↻ 29 nov. 2026 : trois familles   // trois modèles depuis le 21 nov. 2026 (« Par standards », à l'essai)
        await choisirLaCumulative();
        expect(await page.evaluate(() => window.db.getSync(window.cle('pratiquesConfigurables'), []).length)).toBe(1);
        expect(erreurs).toEqual([]);
    });

    test('un geste commun qui ouvre un écran de la vue étendue ramène à la vue simple (on ne s\'y retrouve pas sans barre)', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await page.evaluate(() => window.naviguerVers('calendrier', 'trimestre'));   // ce que fait « Trimestres », dans le bandeau d'un trimestre clos
        await expect(page.locator('#section-simple-classe')).toBeVisible();
        await expect(page.locator('#section-calendrier')).toBeHidden();
        expect(erreurs).toEqual([]);
    });
});

test.describe('Vue simple · rien n\'est imposé, rien ne se règle avant d\'avoir une note', () => {
    // Règle validée par Grégoire (9 nov. 2026, 19 h 44) : tout ce qui entre dans la note a une valeur de départ et se règle,
    // à un geste, près de la valeur ; rien ne se règle avant d'avoir une note.
    test('application vide : de la liste à la note sans ouvrir un seul réglage ; puis chaque valeur réglable est à un geste de l\'écran où elle paraît', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        let reglagesOuverts = 0;
        await page.exposeFunction('__reglageOuvert', () => { reglagesOuverts++; });
        await page.evaluate(() => { const vrai = window.VueSimple.regler; window.VueSimple.regler = function () { window.__reglageOuvert(); return vrai.apply(this, arguments); }; });
        await novice(page);   // classe, modèle, trois productions, des résultats : aucun « Régler »
        await allerA(page, 'note');
        await expect(ecran(page, 'note').locator('.vs-note-valeur')).toHaveText(['78,3', '40', '–', '–']);
        // ↻ lot « points » (29 nov. 2026) : ce banc suit le tableau des NIVEAUX. On n'y arrive plus sans réglage : l'hybride
        // naît en points, et « En niveaux » puis la reprise retirée sont deux réglages (`cumulativeEnNiveaux`). Ces deux-là, et
        // aucun autre, de la liste à la note. Le chemin SANS AUCUN réglage est maintenant celui de la cumulative en points
        // (vue-simple-points.spec.js : de la liste à la note, « Régler » n'y est jamais touché).
        expect(reglagesOuverts).toBe(2);
        await expect(page.locator('.vs-reglage')).toHaveCount(0);
        // Écran Pratique : la règle et les niveaux se lisent, « Régler » est à côté de chacun, et un geste ouvre le réglage.
        for (const quoi of ['regle', 'niveaux']) {
            await allerA(page, 'pratique');
            await expect(page.locator(`#vs-bloc-${quoi} input`)).toHaveCount(0);
            await page.locator(`#vs-bloc-${quoi} [data-action="VueSimple.regler"]`).click();
            await expect(page.locator(`#vs-bloc-${quoi} input`).first()).toBeVisible();
            await page.locator('[data-action="VueSimple.annulerReglage"]').click();
        }
        // Tableau : « Régler » à côté de la phrase de la règle, et à côté des niveaux ; un geste mène au réglage ouvert.
        await allerA(page, 'resultats');
        await expect(page.locator('#vs-tableau-hote .tn-pratique .tn-reglages')).toHaveText('Régler');
        await page.locator('#vs-tableau-hote .tn-pratique .tn-reglages').click();
        await expect(page.locator('#vs-bloc-regle input[name="vs-regle"]').first()).toBeVisible();
        await allerA(page, 'resultats');
        await page.locator('#vs-tableau-hote .tn-repere .tn-reglages').click();
        await expect(page.locator('#vs-bloc-niveaux .vs-niveau-rangee')).toHaveCount(5);
        expect(erreurs).toEqual([]);
    });

    test('par spécifications : les types et les paliers sont à un geste, sur l\'écran Pratique et au tableau', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'SPE-simple');
        for (const quoi of ['paliers', 'types']) {
            await expect(page.locator(`#vs-bloc-${quoi} input`)).toHaveCount(0);
            await page.locator(`#vs-bloc-${quoi} [data-action="VueSimple.regler"]`).click();
            await expect(page.locator(`#vs-bloc-${quoi} input`).first()).toBeVisible();
            await page.locator('[data-action="VueSimple.annulerReglage"]').click();
        }
        await allerA(page, 'resultats');
        await ajouterProduction(page, 'Projet fictif', '2026-11-02', 'Projet');
        await page.locator('#vs-tableau-hote .tn-pratique .tn-reglages').click();
        await expect(page.locator('#vs-bloc-types .vs-type-nom')).toHaveCount(2);
        await allerA(page, 'resultats');
        await page.locator('#vs-tableau-hote .tn-repere .tn-reglages').click();
        await expect(page.locator('#vs-bloc-paliers .vs-palier-rangee')).toHaveCount(2);
        expect(erreurs).toEqual([]);
    });
});

test.describe('Vue simple · A. par standards, les niveaux se règlent', () => {
    const copies = (page) => page.evaluate(() => window.db.getSync(window.cle('evaluationsSauvegardees'), []));
    const rangee = (page, i) => page.locator('#vs-bloc-niveaux .vs-niveau-rangee').nth(i);

    test('quatre niveaux aux valeurs inventées : la note est celle qu\'on recalcule à la main', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'STD-n-meilleurs');
        await regler(page, 'niveaux');
        // Cinq niveaux de départ : on en retire un, et les quatre autres deviennent ceux de l'enseignant·e.
        await page.locator('[data-action="VueSimple.niveauGeste"][data-param="retirer"]').nth(0).click();
        await expect(page.locator('.vs-niveau-rangee')).toHaveCount(4);
        const miens = [['Z', 'À reprendre', '30'], ['C', 'En chemin', '61.5'], ['B', 'Bien', '82'], ['A', 'Abouti', '95']];
        for (let i = 0; i < 4; i++) {
            await rangee(page, i).locator('.vs-n-code').fill(miens[i][0]);
            await rangee(page, i).locator('.vs-n-nom').fill(miens[i][1]);
            await rangee(page, i).locator('.vs-n-valeur').fill(miens[i][2]);
        }
        // L'ordre : « A » monte en tête (trois fois « monter »).
        for (let i = 3; i > 0; i--) await rangee(page, i).locator('[data-param="monter"]').click();
        await expect(page.locator('.vs-n-code')).toHaveCount(4);
        expect(await page.locator('.vs-n-code').evaluateAll((els) => els.map((e) => e.value))).toEqual(['A', 'Z', 'C', 'B']);
        await enregistrerLeReglage(page, 'Niveaux enregistrés.');
        await expect(page.locator('#vs-bloc-niveaux .vs-niveau')).toHaveText([/A Abouti 95/, /Z À reprendre 30/, /C En chemin 61.5/, /B Bien 82/]);
        await allerA(page, 'resultats');
        for (const [n, d] of [['Production 1', '2026-11-02'], ['Production 2', '2026-11-09'], ['Production 3', '2026-11-16']]) await ajouterProduction(page, n, d);
        await expect(page.locator('#vs-tableau-hote .tn-repere-titre')).toHaveText('Échelle « Mes niveaux » :');
        await expect(page.locator('#vs-tableau-hote .tn-repere')).not.toContainText(/IDME|départ/i);
        // Ada : A, C, Z → (95 + 61,5 + 30) / 3 = 62,17 → 62. Boréal : B, B → 82. Le menu suit l'ordre réglé (↻ 28 déc. 2026).
        await caseTn(page, 1, 1).click();
        await expect(page.locator('.tn-panneau [data-tn-geste="niveau"]').first()).toHaveText('A Abouti');
        await page.locator('.tn-panneau [data-tn-geste="niveau"]').first().click();
        await expect(caseTn(page, 1, 1)).toHaveText('A');
        await caseTn(page, 1, 2).focus(); await page.keyboard.press('c');
        await caseTn(page, 1, 3).focus(); await page.keyboard.press('z');
        await caseTn(page, 2, 1).focus(); await page.keyboard.press('b');
        await caseTn(page, 2, 2).focus(); await page.keyboard.press('b');
        await expect(noteTn(page, 1)).toHaveText('62,2');
        await expect(noteTn(page, 2)).toHaveText('82');
        expect((await copies(page)).map((c) => [c.niveauFinal, c.noteFinale]).sort()).toEqual([['A', 95], ['B', 82], ['B', 82], ['C', 61.5], ['Z', 30]]);
        // La règle « 2 meilleures » : Ada → (95 + 61,5) / 2 = 78,25 → 78.
        await reglerLesMeilleures(page, 2);
        await allerA(page, 'note');
        await expect(ecran(page, 'note').locator('.vs-note-valeur')).toHaveText(['78,3', '82', '–', '–']);
        expect(erreurs).toEqual([]);
    });

    test('une valeur changée laisse les résultats saisis tels quels et pose le signe ; ressaisir prend la valeur d\'aujourd\'hui', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        await novice(page);   // Ada : E, M, D → 78
        const avant = await copies(page);
        await regler(page, 'niveaux');
        await rangee(page, 3).locator('.vs-n-valeur').fill('90');   // « M » : 75 → 90
        await enregistrerLeReglage(page, 'Niveaux enregistrés.');
        expect(await copies(page)).toEqual(avant);   // aucun résultat n'est réécrit
        await allerA(page, 'resultats');
        await expect(caseTn(page, 1, 2)).toHaveText('M');
        await expect(caseTn(page, 1, 2)).toHaveClass(/tn-case--valeur-changee/);   // le signe « ≠ »
        await expect(caseTn(page, 1, 1)).not.toHaveClass(/tn-case--valeur-changee/);
        // La légende nomme le signe en vue simple aussi (fusion du 10 nov. : la branche était partie avant cette ligne).
        await expect(page.locator('#vs-tableau-hote .tn-legende-signe')).toBeVisible();
        await expect(noteTn(page, 1)).toHaveText('78,3');   // la valeur écrite à la saisie reste : (100 + 75 + 60) / 3 = 78,3
        await caseTn(page, 1, 2).focus();
        await page.keyboard.press('Backspace');
        await page.keyboard.press('m');   // ressaisi : M vaut 90
        await expect(caseTn(page, 1, 2)).not.toHaveClass(/tn-case--valeur-changee/);
        await expect(noteTn(page, 1)).toHaveText('83,3');   // (100 + 90 + 60) / 3 = 83,3 (#1076)
        await expect(page.locator('#vs-tableau-hote .tn-legende-signe')).toHaveCount(0);   // plus aucune case ne le porte   // (100 + 90 + 60) / 3 = 83,3
        expect(erreurs).toEqual([]);
    });

    test('retirer un niveau inscrit dans un résultat, ou changer sa lettre : refusé, la raison est dite, aucun résultat n\'est effacé', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        await novice(page);
        const avant = await copies(page);
        const echelleAvant = await page.evaluate(() => JSON.stringify(window.db.getSync(window.cle('echellesTemplates'), [])));
        await regler(page, 'niveaux');
        await rangee(page, 3).locator('[data-param="retirer"]').click();   // « M », que porte un résultat d'Ada
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('Le niveau « Maîtrise » est inscrit dans 1 résultat du tableau : il ne se retire pas. Aucun résultat n’a été effacé.');
        await expect(page.locator('.vs-niveau-rangee')).toHaveCount(5);
        await rangee(page, 3).locator('.vs-n-code').fill('B');   // sa lettre
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('La lettre « M » est inscrite dans 1 résultat du tableau : elle ne se change pas. Aucun résultat n’a été effacé.');
        expect(await copies(page)).toEqual(avant);
        expect(await page.evaluate(() => JSON.stringify(window.db.getSync(window.cle('echellesTemplates'), [])))).toBe(echelleAvant);   // rien n'est écrit
        // Un niveau que rien ne porte (« PS ») se retire ; et il en faut au moins deux.
        await page.locator('[data-action="VueSimple.annulerReglage"]').click();
        await regler(page, 'niveaux');
        await rangee(page, 0).locator('[data-param="retirer"]').click();
        await expect(page.locator('.vs-niveau-rangee')).toHaveCount(4);
        await enregistrerLeReglage(page, 'Niveaux enregistrés.');
        expect(await copies(page)).toEqual(avant);
        expect(erreurs).toEqual([]);
    });

    test('régler ses niveaux ne change aucun autre groupe ni aucune autre pratique : l\'échelle du trimestre est copiée, jamais modifiée', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await page.evaluate(() => {
            // security-ok: fixtures littérales du banc. Deux groupes, deux pratiques par standards, UNE échelle du trimestre lue par les deux.
            const T = 'avs2';
            const niveaux = [{ code: 'I', nom: 'Incomplet', min: 0, max: 64.99, valeurCalcul: 40 }, { code: 'M', nom: 'Maîtrise', min: 65, max: 100, valeurCalcul: 80 }];
            const pratique = (id) => ({ id, nom: 'Standards fictifs ' + id, type: 'standards', configuration: { type: 'standards', echelleId: 'E_COMMUNE', notesFinales: false, portfolio: { actif: true, utiliser: true, methodeSelection: 'tous', nombreARetenir: 3, minimumCompletion: 1 } } });
            window.db.setSync('backupNePlusRappeler', 'true');
            window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif', annee: 2026, session: 'A', actif: true }]);
            window.db.setSync('cours', [{ id: 'c-a', codeCours: 'FIC201', nomCours: 'Cours fictif A' }, { id: 'c-b', codeCours: 'FIC202', nomCours: 'Cours fictif B' }]);   // security-ok: fixture
            window.db.setSync(T + '_groupesCours', [{ id: 'GC_A', trimestreId: T, coursId: 'c-a', groupeNum: '01', pratiqueId: 'std-a' }, { id: 'GC_B', trimestreId: T, coursId: 'c-b', groupeNum: '02', pratiqueId: 'std-b' }]);
            window.db.setSync(T + '_groupeEtudiants', [{ da: '9990031', nom: 'Genêt', prenom: 'Gaël', groupe: '01', coursId: 'c-a' }, { da: '9990032', nom: 'Hêtre', prenom: 'Hélène', groupe: '02', coursId: 'c-b' }]);   // security-ok: fixture
            window.db.setSync(T + '_pratiquesConfigurables', [pratique('std-a'), pratique('std-b')]);   // security-ok: fixture
            window.db.setSync(T + '_echellesTemplates', [{ id: 'E_COMMUNE', nom: 'Échelle fictive', niveaux }]);   // security-ok: fixture
            window.db.setSync(T + '_productions', [{ id: 'PA1', titre: 'Production A', type: 'autre', numero: 1, coursId: 'c-a' }, { id: 'PB1', titre: 'Production B', type: 'autre', numero: 1, coursId: 'c-b' }]);   // security-ok: fixture
            window.db.setSync(T + '_evaluationsSauvegardees', [{ id: 'EB1', etudiantDA: '9990032', productionId: 'PB1', sansGrille: true, grilleId: null, criteres: [], niveauFinal: 'M', noteFinale: 80, echelleId: 'E_COMMUNE',
                verrouillee: true, statutRemise: 'evalue', statutIntegrite: 'recevable', coursId: 'c-b', groupeCoursId: 'GC_B' }]);
            window.db.setSync('trimestreActif', T);
            window.db.setSync('groupeCoursActif', { id: 'GC_A', trimestreId: T });
            window.db.setSync('infoCours', { id: 'c-a', codeCours: 'FIC201', groupe: '01', _groupeCoursId: 'GC_A' });   // security-ok: fixture
            window.localStorage.setItem('laboCodex.vue', 'simple');
        });
        await redemarrerLaVue(page);
        await expect(page.locator('body')).toHaveClass(/vue-simple/);
        const lire = () => page.evaluate(() => ({
            commune: JSON.stringify(window.db.getSync('avs2_echellesTemplates', []).find((e) => e.id === 'E_COMMUNE')),
            b: JSON.stringify(window.db.getSync('avs2_pratiquesConfigurables', []).find((p) => p.id === 'std-b')),
            copieB: JSON.stringify(window.db.getSync('avs2_evaluationsSauvegardees', [])),
            echelleDeA: window.db.getSync('avs2_pratiquesConfigurables', []).find((p) => p.id === 'std-a').configuration.echelleId,
            // L'échelle de départ que l'application sème dans tout trimestre n'est pas en cause : on lit la commune et les copies.
            echelles: window.db.getSync('avs2_echellesTemplates', []).filter((e) => e.id === 'E_COMMUNE' || e.pratiqueId).map((e) => [e.id === 'E_COMMUNE' ? e.id : 'copie', e.nom, e.pratiqueId || null, e.niveaux.map((n) => n.code + n.valeurCalcul).join(' ')])
        }));
        const avant = await lire();
        await regler(page, 'niveaux');   // le groupe A
        await rangee(page, 1).locator('.vs-n-valeur').fill('95');   // « M » : 80 → 95
        await enregistrerLeReglage(page, 'Niveaux enregistrés.');
        const apres = await lire();
        expect(apres.commune).toBe(avant.commune);     // l'échelle du trimestre : intacte
        expect(apres.b).toBe(avant.b);                 // l'autre pratique : intacte
        expect(apres.copieB).toBe(avant.copieB);       // le résultat de l'autre groupe : intact
        expect(apres.echelleDeA).not.toBe('E_COMMUNE');
        expect(apres.echelles).toEqual([['E_COMMUNE', 'Échelle fictive', null, 'I40 M80'], ['copie', 'Mes niveaux', 'std-a', 'I40 M95']]);
        // L'autre groupe saisit toujours M = 80.
        await allerA(page, 'resultats');
        await ecran(page, 'resultats').locator('.vs-select').selectOption('GC_B');
        await expect(noteTn(page, 1)).toHaveText('80');
        await expect(page.locator('#vs-tableau-hote .tn-niveau', { hasText: 'M' })).toContainText('80');

        // UN RÉGLAGE OUVERT NE SUIT PAS UN CHANGEMENT DE GROUPE : le brouillon de A ne s'écrit jamais dans la pratique de B.
        await ecran(page, 'resultats').locator('.vs-select').selectOption('GC_A');
        await regler(page, 'niveaux');
        await rangee(page, 0).locator('.vs-n-valeur').fill('10');   // brouillon de A : « I » à 10
        await ecran(page, 'pratique').locator('.vs-select').selectOption('GC_B');
        await expect(page.locator('[data-action="VueSimple.enregistrerReglage"]')).toHaveCount(0);   // le réglage s'est refermé
        await expect(page.locator('#vs-bloc-niveaux .vs-niveau')).toHaveText([/I Incomplet 40/, /M Maîtrise 80/]);   // les niveaux de B
        expect((await lire()).b).toBe(avant.b);

        // LE GROUPE B RÈGLE À SON TOUR : l'échelle commune est copiée ; son résultat saisi AVANT la copie garde sa valeur,
        // porte le signe « ≠ », et la lettre qu'il inscrit ne se change toujours pas.
        await regler(page, 'niveaux');
        await rangee(page, 1).locator('.vs-n-valeur').fill('90');   // « M » : 80 → 90
        await enregistrerLeReglage(page, 'Niveaux enregistrés.');
        const fin = await lire();
        expect(fin.commune).toBe(avant.commune);
        expect(fin.copieB).toBe(avant.copieB);   // le résultat n'est pas réécrit
        await allerA(page, 'resultats');
        await expect(caseTn(page, 1, 1)).toHaveText('M');
        await expect(caseTn(page, 1, 1)).toHaveClass(/tn-case--valeur-changee/);
        await expect(noteTn(page, 1)).toHaveText('80');
        await regler(page, 'niveaux');
        await rangee(page, 1).locator('.vs-n-code').fill('B');   // deux niveaux seulement : on éprouve la lettre (le retrait bute d'abord sur le minimum)
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toContainText('La lettre « M » est inscrite dans 1 résultat du tableau');
        expect((await lire()).copieB).toBe(avant.copieB);
        expect(erreurs).toEqual([]);
    });
});

test.describe('Vue simple · les seuils, la mise à jour des valeurs, les colonnes (décisions du 9 nov., 20 h 49 à 20 h 55)', () => {
    const copies = (page) => page.evaluate(() => window.db.getSync(window.cle('evaluationsSauvegardees'), []));
    const rangee = (page, i) => page.locator('#vs-bloc-niveaux .vs-niveau-rangee').nth(i);
    const echelle = (page) => page.evaluate(() => {
        const gc = window.db.getSync('groupeCoursActif', null);
        const p = window.db.getSync(window.cle('pratiquesConfigurables'), []).find((x) => x.id === gc.pratiqueId);
        return window.db.getSync(window.cle('echellesTemplates'), []).find((e) => e.id === p.configuration.echelleId);
    });

    test('les seuils ne bougent pas : « Étendu » passé de 100 à 95, une copie à 90 % évaluée avec une grille garde son niveau ; un niveau ajouté ne sert pas à la conversion ; une valeur au-dessus de 100 se saisit et donne sa note', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'STD-n-meilleurs');
        const convertir = () => page.evaluate(() => {
            const gc = window.db.getSync('groupeCoursActif', null);
            const p = window.db.getSync(window.cle('pratiquesConfigurables'), []).find((x) => x.id === gc.pratiqueId);
            const e = window.db.getSync(window.cle('echellesTemplates'), []).find((x) => x.id === p.configuration.echelleId);
            return [84, 85, 90, 100, 101, 150].map((pct) => window.niveauDuPourcentage(pct, e.niveaux));   // la conversion d'une évaluation avec grille
        });
        expect(await convertir()).toEqual(['M', 'E', 'E', 'E', 'E', 'E']);
        await regler(page, 'niveaux');
        await expect(page.locator('#vs-bloc-niveaux .vs-note').last()).toHaveText('Chaque niveau a une lettre, un nom et une valeur. La note se construit avec ces valeurs.');
        await rangee(page, 4).locator('.vs-n-valeur').fill('95');   // « Étendu » : 100 → 95
        await page.locator('[data-action="VueSimple.niveauGeste"][data-param="ajouter"]').click();
        await rangee(page, 5).locator('.vs-n-code').fill('X');
        await rangee(page, 5).locator('.vs-n-nom').fill('Exemplaire');
        await rangee(page, 5).locator('.vs-n-valeur').fill('-5');
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('Chaque niveau a une valeur : un nombre, zéro ou plus.');
        await rangee(page, 5).locator('.vs-n-valeur').fill('110');   // au-dessus de 100 : permis, sans plafond
        await enregistrerLeReglage(page, 'Niveaux enregistrés.');
        const e = await echelle(page);
        // ↻ 22 nov. 2026 : « 0 – Aucun » (0 à 0) en tête, « I » dès 0 % (échelle de départ d'un trimestre neuf).
        expect(e.niveaux.map((n) => [n.code, n.valeurCalcul, n.min, n.max])).toEqual([['0', 0, 0, 0], ['I', 40, 0, 59.99], ['D', 60, 60, 74.99], ['M', 75, 75, 84.99], ['E', 95, 85, 100], ['X', 110, undefined, undefined]]);
        expect(await convertir()).toEqual(['M', 'E', 'E', 'E', 'E', 'E']);   // la copie à 90 % garde « Étendu » ; « X », sans seuils, ne reçoit aucun pourcentage, même hors de toute plage
        await allerA(page, 'resultats');
        await ajouterProduction(page, 'Production 1', '2026-11-02');
        await ajouterProduction(page, 'Production 2', '2026-11-09');
        await caseTn(page, 1, 1).focus(); await page.keyboard.press('x');
        await caseTn(page, 1, 2).focus(); await page.keyboard.press('x');
        await caseTn(page, 2, 1).focus(); await page.keyboard.press('x');
        await caseTn(page, 2, 2).focus(); await page.keyboard.press('e');
        await expect(noteTn(page, 1)).toHaveText('110');   // (110 + 110) / 2 : aucun plafond
        await expect(noteTn(page, 2)).toHaveText('102,5');   // (110 + 95) / 2 = 102,5 → 103
        await allerA(page, 'note');
        await expect(ecran(page, 'note').locator('.vs-note-valeur')).toHaveText(['110', '102,5', '–', '–']);
        const [csv] = await Promise.all([page.waitForEvent('download'), ecran(page, 'note').locator('[data-action="exporterSyntheseResultatsCSV"]').click()]);
        expect(readFileSync(await csv.path(), 'utf8').split(/\r?\n/).find((l) => l.includes('9990001'))).toContain(',110,');
        expect(erreurs).toEqual([]);
    });

    test('« Mettre à jour » : le compte exact, seule la valeur est écrite, aucune copie avec grille n\'est touchée ; « Annuler », au tableau, rend l\'empreinte d\'avant ; la note se recalcule à la main avant et après', async ({ page }) => {
        test.setTimeout(120000);
        const erreurs = await ouvrir(page);
        await novice(page);   // Ada : E 100, M 75, D 60 → 78 ; Boréal : I 40
        // Chloé a une copie évaluée AVEC une grille, niveau « M », dans la même échelle : le geste ne doit jamais la toucher.
        await page.evaluate(async () => {   // security-ok: fixture fictive du banc
            const gc = window.db.getSync('groupeCoursActif', null);
            const pratique = window.db.getSync(window.cle('pratiquesConfigurables'), []).find((x) => x.id === gc.pratiqueId);
            const p2 = window.db.getSync(window.cle('productions'), []).find((p) => p.titre === 'Production 2');
            await window.db.modifier(window.cle('evaluationsSauvegardees'), (lues) => (lues || []).concat([{ id: 'EG1', etudiantDA: '9990003', productionId: p2.id, grilleId: 'G_X', grilleNom: 'Grille fictive',
                echelleId: pratique.configuration.echelleId, noteFinale: 75, niveauFinal: 'M', verrouillee: true, statutRemise: 'evalue', statutIntegrite: 'recevable',
                criteres: [{ critereId: 'c', critereNom: 'Critère fictif', niveauSelectionne: 'M', ponderation: 100 }], dateEvaluation: '2026-11-09T12:00:00.000Z', coursId: p2.coursId, groupeCoursId: gc.id }]), []);
        });
        const avant = await copies(page);
        expect(avant).toHaveLength(5);
        await regler(page, 'niveaux');
        await rangee(page, 3).locator('.vs-n-valeur').fill('90');   // « M » : 75 → 90
        await rangee(page, 2).locator('.vs-n-valeur').fill('50');   // « D » : 60 → 50 (↻ 29 nov. 2026 : « D » vaut déjà 60 dans un trimestre neuf)
        await enregistrerLeReglage(page, 'Niveaux enregistrés.');
        // La question : deux résultats saisis au tableau portent une ancienne valeur (le M et le D d'Ada) ; la copie de Chloé ne compte pas.
        await expect(page.locator('.vs-question #vs-question-texte')).toHaveText('2 résultats ont été saisis avec les anciennes valeurs. Les mettre à jour ?');
        await expect(page.locator('.vs-question button')).toHaveText(['Mettre à jour', 'Garder les anciennes valeurs']);
        expect(await copies(page)).toEqual(avant);   // tant qu'on n'a pas répondu, rien n'est écrit
        await page.locator('[data-action="VueSimple.mettreAJour"]').click();
        await expect(ecran(page, 'pratique').locator('.vs-succes')).toHaveText('2 résultats mis à jour. « Annuler », au tableau, les remet comme avant.');
        const apres = await copies(page);
        expect(apres).toHaveLength(5);   // aucun résultat créé ni effacé
        const attendu = avant.map((c) => (c.sansGrille && c.niveauFinal === 'M' ? Object.assign({}, c, { noteFinale: 90 }) : (c.sansGrille && c.niveauFinal === 'D' ? Object.assign({}, c, { noteFinale: 50 }) : c)));
        expect(apres).toEqual(attendu);   // seule la valeur a changé ; le niveau inscrit reste ; la copie avec grille est identique
        expect(apres.find((c) => c.id === 'EG1')).toEqual(avant.find((c) => c.id === 'EG1'));
        await allerA(page, 'resultats');
        await expect(noteTn(page, 1)).toHaveText('80');   // à la main : (100 + 90 + 50) / 3 = 80 ; avant : (100 + 75 + 60) / 3 = 78,3
        await expect(page.locator('#vs-tableau-hote .tn-case--valeur-changee')).toHaveCount(0);   // le signe « ≠ » a disparu de ces cases
        // « Annuler », au tableau : un geste pour tout le lot.
        await expect(page.locator('#tn-annuler')).toBeEnabled();
        await page.locator('#tn-annuler').click();
        expect(await copies(page)).toEqual(avant);   // l'empreinte d'avant
        await expect(noteTn(page, 1)).toHaveText('78,3');
        await expect(page.locator('#vs-tableau-hote .tn-case--valeur-changee')).toHaveCount(2);   // l'état « garder » : le signe, ressaisir
        expect(erreurs).toEqual([]);
    });

    test('« Garder les anciennes valeurs » laisse l\'état d\'aujourd\'hui ; avec deux groupes sur la même pratique, la question compte les deux et le dit', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await page.evaluate(() => {
            // security-ok: fixtures littérales du banc. Deux groupes, UNE pratique par standards, son échelle à elle, un résultat sans grille dans chacun.
            const T = 'avs3';
            const niveaux = [{ code: 'I', nom: 'Incomplet', min: 0, max: 64.99, valeurCalcul: 40 }, { code: 'M', nom: 'Maîtrise', min: 65, max: 100, valeurCalcul: 80 }];
            const res = (id, da, prod, cours, gc) => ({ id, etudiantDA: da, productionId: prod, sansGrille: true, grilleId: null, criteres: [], niveauFinal: 'M', noteFinale: 80, echelleId: 'ECH_C', verrouillee: true, statutRemise: 'evalue', statutIntegrite: 'recevable', coursId: cours, groupeCoursId: gc });
            window.db.setSync('backupNePlusRappeler', 'true');
            window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif', annee: 2026, session: 'A', actif: true }]);
            window.db.setSync('cours', [{ id: 'c-a', codeCours: 'FIC301', nomCours: 'Cours fictif A' }, { id: 'c-b', codeCours: 'FIC302', nomCours: 'Cours fictif B' }]);   // security-ok: fixture
            window.db.setSync(T + '_groupesCours', [{ id: 'GC_A', trimestreId: T, coursId: 'c-a', groupeNum: '01', pratiqueId: 'std-c' }, { id: 'GC_B', trimestreId: T, coursId: 'c-b', groupeNum: '02', pratiqueId: 'std-c' }]);
            window.db.setSync(T + '_groupeEtudiants', [{ da: '9990041', nom: 'Iris', prenom: 'Inès', groupe: '01', coursId: 'c-a' }, { da: '9990042', nom: 'Jonc', prenom: 'Jules', groupe: '02', coursId: 'c-b' }]);   // security-ok: fixture
            window.db.setSync(T + '_pratiquesConfigurables', [{ id: 'std-c', nom: 'Standards fictifs', type: 'standards', configuration: { type: 'standards', echelleId: 'ECH_C', notesFinales: false, portfolio: { actif: true, utiliser: true, methodeSelection: 'tous', nombreARetenir: 3, minimumCompletion: 1 } } }]);   // security-ok: fixture
            window.db.setSync(T + '_echellesTemplates', [{ id: 'ECH_C', nom: 'Mes niveaux', pratiqueId: 'std-c', niveaux }]);   // security-ok: fixture
            window.db.setSync(T + '_productions', [{ id: 'PA1', titre: 'Production A', type: 'autre', numero: 1, coursId: 'c-a' }, { id: 'PB1', titre: 'Production B', type: 'autre', numero: 1, coursId: 'c-b' }]);   // security-ok: fixture
            window.db.setSync(T + '_evaluationsSauvegardees', [res('EA1', '9990041', 'PA1', 'c-a', 'GC_A'), res('EB1', '9990042', 'PB1', 'c-b', 'GC_B')]);
            window.db.setSync('trimestreActif', T);
            window.db.setSync('groupeCoursActif', { id: 'GC_A', trimestreId: T });
            window.db.setSync('infoCours', { id: 'c-a', codeCours: 'FIC301', groupe: '01', _groupeCoursId: 'GC_A' });   // security-ok: fixture
            window.localStorage.setItem('laboCodex.vue', 'simple');
        });
        await redemarrerLaVue(page);
        await expect(page.locator('body')).toHaveClass(/vue-simple/);
        const lire = () => page.evaluate(() => JSON.stringify(window.db.getSync('avs3_evaluationsSauvegardees', [])));
        const avant = await lire();
        await regler(page, 'niveaux');
        await page.locator('#vs-bloc-niveaux .vs-niveau-rangee').nth(1).locator('.vs-n-valeur').fill('90');
        await enregistrerLeReglage(page, 'Niveaux enregistrés.');
        await expect(page.locator('.vs-question #vs-question-texte')).toHaveText('2 résultats ont été saisis avec les anciennes valeurs. Les mettre à jour ? Ils sont dans les 2 groupes qui ont cette pratique.');
        // La question est celle de CETTE pratique : elle ne suit pas un changement de groupe vers... le même écran d'un autre groupe.
        await ecran(page, 'pratique').locator('.vs-select').selectOption('GC_B');
        await expect(page.locator('.vs-question')).toHaveCount(0);
        expect(await lire()).toBe(avant);
        await ecran(page, 'pratique').locator('.vs-select').selectOption('GC_A');
        await regler(page, 'niveaux');
        await page.locator('#vs-bloc-niveaux .vs-niveau-rangee').nth(1).locator('.vs-n-valeur').fill('91');
        await enregistrerLeReglage(page, 'Niveaux enregistrés.');
        await page.locator('[data-action="VueSimple.garderValeurs"]').click();
        await expect(page.locator('.vs-question')).toHaveCount(0);
        expect(await lire()).toBe(avant);   // « Garder » n'écrit rien
        await allerA(page, 'resultats');
        await expect(caseTn(page, 1, 1)).toHaveClass(/tn-case--valeur-changee/);   // le signe, comme aujourd'hui
        await expect(noteTn(page, 1)).toHaveText('80');
        // Redemander, puis mettre à jour : les deux groupes suivent.
        await regler(page, 'niveaux');
        await page.locator('#vs-bloc-niveaux .vs-niveau-rangee').nth(1).locator('.vs-n-valeur').fill('95');
        await enregistrerLeReglage(page, 'Niveaux enregistrés.');
        await page.locator('[data-action="VueSimple.mettreAJour"]').click();
        await expect(ecran(page, 'pratique').locator('.vs-succes')).toContainText('2 résultats mis à jour.');
        expect(await page.evaluate(() => window.db.getSync('avs3_evaluationsSauvegardees', []).map((e) => [e.id, e.niveauFinal, e.noteFinale]))).toEqual([['EA1', 'M', 95], ['EB1', 'M', 95]]);
        // UN GESTE NE S'ANNULE QUE LÀ OÙ IL A ÉTÉ FAIT. Le lot vaut pour les deux groupes de la pratique : il s'annule depuis l'un d'eux.
        await allerA(page, 'resultats');
        await expect(page.locator('#tn-annuler')).toBeEnabled();
        // Une case saisie dans le groupe A ne s'annule pas depuis le tableau du groupe B.
        await caseTn(page, 1, 1).focus();
        await page.keyboard.press('i');
        await expect(page.locator('#tn-annuler')).toBeEnabled();
        await ecran(page, 'resultats').locator('.vs-select').selectOption('GC_B');
        await expect(page.locator('#vs-tableau-hote .tn-tableau')).toBeVisible();
        await expect(page.locator('#tn-annuler')).toBeDisabled();
        const dansB = await lire();
        await page.keyboard.press('Control+z');
        expect(await lire()).toBe(dansB);
        // Ni depuis la vue étendue.
        await basculer(page, 'etendue');
        await page.evaluate(() => window.naviguerVers('evaluations', 'tableau'));
        await expect(page.locator('#tableau-notation-hote #tn-annuler')).toBeDisabled();
        expect(await page.evaluate(() => window.TableauNotation.annuler())).toBe('rien');
        expect(await lire()).toBe(dansB);
        expect(erreurs).toEqual([]);
    });

    test('une colonne : la renommer, la dater, la marquer « ne compte pas » (elle reste visible, le dit, la règle dit combien comptent) ; la note suit, à la main', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        await novice(page);   // Ada : E, M, D → 78
        const avant = await copies(page);
        await expect(page.locator('#vs-tableau-hote .tn-regle')).toHaveText('La note retient toutes les productions évaluées.');   // toutes comptent au départ : rien à dire
        await page.locator('#vs-tableau-hote .tn-production-regler', { hasText: 'Production 3' }).click();
        await expect(page.locator('#vs-production-nom')).toHaveValue('Production 3');
        await expect(page.locator('#vs-colonne-compte')).toBeChecked();
        await page.fill('#vs-production-nom', 'Analyse finale');
        await page.fill('#vs-production-date', '2026-12-01');
        await page.locator('#vs-colonne-compte').uncheck();
        await page.locator('[data-action="VueSimple.enregistrerColonne"]').click();
        const colonne = page.locator('#vs-tableau-hote .tn-col-production').nth(2);
        await expect(colonne.locator('.tn-production-regler')).toHaveText('Analyse finale');
        await expect(colonne.locator('.tn-production-hors')).toHaveText('ne compte pas');   // en toutes lettres, pas par la couleur seule
        await expect(page.locator('#vs-tableau-hote .tn-regle')).toHaveText('La note retient toutes les productions évaluées. 2 productions sur 3 comptent.');
        await expect(page.locator('#vs-tableau-hote .tn-case')).toHaveCount(12);   // la colonne reste, ses cases aussi
        await expect(noteTn(page, 1)).toHaveText('87,5');   // (100 + 75) / 2 = 87,5 ; le D de la colonne écartée ne compte plus
        expect(await copies(page)).toEqual(avant);   // aucun résultat touché
        const donnees = await page.evaluate(() => {
            const gc = window.db.getSync('groupeCoursActif', null);
            const pratique = window.db.getSync(window.cle('pratiquesConfigurables'), []).find((x) => x.id === gc.pratiqueId);
            const prods = window.db.getSync(window.cle('productions'), []);
            return { exclues: pratique.configuration.productionsExclues, titres: prods.map((p) => [p.titre, p.dateEcheance]), idExclu: prods[2].id, simule: window.arrondirNoteAuDixieme(window.simulerIndices('9990001', pratique.id).P) };
        });
        expect(donnees.exclues).toEqual([donnees.idExclu]);   // le champ de la vue étendue
        expect(donnees.titres[2]).toEqual(['Analyse finale', '2026-12-01']);
        expect(donnees.simule).toBe(87.5);   // le calcul partagé donne la même note
        await allerA(page, 'pratique');
        await expect(page.locator('#vs-bloc-regle .vs-valeur')).toHaveText('La note retient toutes les productions évaluées. 2 productions sur 3 comptent.');
        // La remettre dans la note.
        await allerA(page, 'resultats');
        await page.locator('#vs-tableau-hote .tn-production-regler', { hasText: 'Analyse finale' }).click();
        await page.locator('#vs-colonne-compte').check();
        await page.locator('[data-action="VueSimple.enregistrerColonne"]').click();
        await expect(page.locator('#vs-tableau-hote .tn-production-hors')).toHaveCount(0);
        await expect(noteTn(page, 1)).toHaveText('78,3');
        expect(erreurs).toEqual([]);
    });

    test('retirer une colonne : refusé si elle porte un résultat (rien n\'est effacé, l\'écran propose « ne compte pas ») ; une colonne vide se retire', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        await novice(page);
        const lire = () => page.evaluate(() => JSON.stringify([window.db.getSync(window.cle('productions'), []), window.db.getSync(window.cle('evaluationsSauvegardees'), [])]));
        const avant = await lire();
        await page.locator('#vs-tableau-hote .tn-production-regler', { hasText: 'Production 1' }).click();
        await page.locator('[data-action="VueSimple.retirerColonne"]').click();
        await expect(page.locator('#vs-production-retour .vs-erreur')).toHaveText('Cette colonne porte 2 résultats : elle ne se retire pas. Rien n’a été effacé.');
        await expect(page.locator('#vs-production-retour button')).toHaveText('La marquer « ne compte pas »');
        expect(await lire()).toBe(avant);
        await page.locator('[data-action="VueSimple.colonneNeComptePas"]').click();
        await expect(page.locator('#vs-tableau-hote .tn-col-production').nth(0).locator('.tn-production-hors')).toHaveText('ne compte pas');
        expect(await lire()).toBe(avant);   // la marque est sur la pratique : ni la production ni ses résultats ne bougent
        await expect(page.locator('#vs-tableau-hote .tn-production-regler')).toHaveCount(3);
        // Une colonne vide se retire, et elle seule.
        await ajouterProduction(page, 'Colonne de trop', '');
        await page.locator('#vs-tableau-hote .tn-production-regler', { hasText: 'Colonne de trop' }).click();
        await page.locator('#vs-production-formulaire > .vs-gestes [data-action="VueSimple.retirerColonne"]').click();
        // Vide, elle part au second geste : la question d'abord, rien n'est encore écrit.
        await expect(page.locator('#vs-production-retour .vs-question p').first()).toHaveText('Retirer la colonne « Colonne de trop » ? Elle ne porte aucun résultat.');
        await expect(page.locator('#vs-tableau-hote .tn-production-regler')).toHaveCount(4);
        await page.locator('#vs-production-retour [data-action="VueSimple.retirerColonne"]').click();
        await expect(page.locator('#vs-tableau-hote .tn-production-regler')).toHaveText(['Production 1', 'Production 2', 'Production 3']);
        expect(await lire()).toBe(avant);
        // Un fichier suffit à la garder (aucun résultat, mais une copie déposée en vue étendue).
        await ajouterProduction(page, 'Colonne avec un fichier', '');
        await page.evaluate(async () => {   // security-ok: fixture fictive du banc
            const p = window.db.getSync(window.cle('productions'), []).find((x) => x.titre === 'Colonne avec un fichier');
            await window.db.modifier(window.cle('fichiersTravaux'), (lus) => (lus || []).concat([{ id: 'F_FICTIF', productionId: p.id, etudiantDA: '9990001', nom: 'copie-fictive.pdf' }]), []);
        });
        await page.locator('#vs-tableau-hote .tn-production-regler', { hasText: 'Colonne avec un fichier' }).click();
        await page.locator('[data-action="VueSimple.retirerColonne"]').click();
        await expect(page.locator('#vs-production-retour .vs-erreur')).toHaveText('Cette colonne porte 1 fichier : elle ne se retire pas. Rien n’a été effacé.');
        await expect(page.locator('#vs-tableau-hote .tn-production-regler')).toHaveCount(4);
        // Un fichier à la CORBEILLE (encore restaurable) la garde aussi.
        await page.locator('[data-action="VueSimple.fermerProduction"]').click();
        await ajouterProduction(page, 'Colonne à la corbeille', '');
        await page.evaluate(async () => {   // security-ok: fixture fictive du banc
            const p = window.db.getSync(window.cle('productions'), []).find((x) => x.titre === 'Colonne à la corbeille');
            await window.db.modifier(window.cle('corbeilleFichiers'), (lus) => (lus || []).concat([{ id: 'F_CORBEILLE', productionId: p.id, etudiantDA: '9990002', nom: 'copie-fictive.pdf' }]), []);
        });
        await page.locator('#vs-tableau-hote .tn-production-regler', { hasText: 'Colonne à la corbeille' }).click();
        await page.locator('[data-action="VueSimple.retirerColonne"]').click();
        await expect(page.locator('#vs-production-retour .vs-erreur')).toHaveText('Cette colonne porte 1 fichier : elle ne se retire pas. Rien n’a été effacé.');
        await expect(page.locator('#vs-tableau-hote .tn-production-regler')).toHaveCount(5);
        expect(erreurs).toEqual([]);
    });

    test('une colonne venue de la vue étendue : son type rattaché par le nom n\'est pas réécrit quand on la renomme ; une date par groupe ne se règle pas ici ; la terminale n\'offre pas « compte dans la note »', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'SPE-simple');
        await page.evaluate(async () => {   // security-ok: fixture fictive du banc
            const gc = window.db.getSync(window.cle('groupesCours'), [])[0];
            await window.db.modifier(window.cle('productions'), (lues) => (lues || []).concat([
                { id: 'PX1', titre: 'Examen de la vue étendue', type: 'examen', numero: 1, coursId: gc.coursId, dateEcheance: '2026-10-01', echeancesParGroupe: { [gc.id]: { date: '2026-10-15', assignee: true } } }]), []);
        });
        await allerA(page, 'resultats');
        await page.locator('#vs-tableau-hote .tn-production-regler', { hasText: 'Examen de la vue étendue' }).click();
        await expect(page.locator('#vs-production-type')).toHaveValue('2');   // rattachée à « Examen » par son nom
        await expect(page.locator('#vs-production-date')).toHaveCount(0);     // sa date dépend du groupe : elle ne se règle pas ici
        await page.fill('#vs-production-nom', 'Examen renommé');
        await page.locator('[data-action="VueSimple.enregistrerColonne"]').click();
        await expect(page.locator('#vs-tableau-hote .tn-production-regler')).toHaveText(['Examen renommé']);
        const p = await page.evaluate(() => window.db.getSync(window.cle('productions'), []).find((x) => x.id === 'PX1'));
        expect(p).toMatchObject({ titre: 'Examen renommé', type: 'examen', dateEcheance: '2026-10-01' });   // ni le type ni la date n'ont été réécrits
        expect(Object.values(p.echeancesParGroupe)[0]).toEqual({ date: '2026-10-15', assignee: true });
        expect(erreurs).toEqual([]);
    });

    test('en standards, la production terminale n\'offre pas « compte dans la note » : elle compte à part', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await novice(page);
        await page.evaluate(async () => {   // security-ok: fixture fictive du banc
            const gc = window.db.getSync(window.cle('groupesCours'), [])[0];
            await window.db.modifier(window.cle('productions'), (lues) => (lues || []).concat([{ id: 'PT1', titre: 'Terminale fictive', type: 'terminale', ponderation: 40, numero: 9, coursId: gc.coursId }]), []);
        });
        await allerA(page, 'accueil');
        await allerA(page, 'resultats');
        await page.locator('#vs-tableau-hote .tn-production-regler', { hasText: 'Terminale fictive' }).click();
        await expect(page.locator('#vs-production-nom')).toHaveValue('Terminale fictive');
        await expect(page.locator('#vs-colonne-compte')).toHaveCount(0);
        await page.locator('[data-action="VueSimple.fermerProduction"]').click();
        await page.locator('#vs-tableau-hote .tn-production-regler', { hasText: 'Production 1' }).click();
        await expect(page.locator('#vs-colonne-compte')).toBeChecked();   // les autres l'offrent
        expect(erreurs).toEqual([]);
    });

    test('par spécifications : changer le type d\'une production depuis sa colonne ; les comptes et la note suivent ; la marque « compte dans la note » n\'y est pas offerte', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'SPE-simple');
        await allerA(page, 'resultats');
        await ajouterProduction(page, 'Travail A', '2026-11-02', 'Projet');
        await ajouterProduction(page, 'Travail B', '2026-11-09', 'Projet');
        await caseTn(page, 1, 1).focus(); await page.keyboard.press('a');
        await caseTn(page, 1, 2).focus(); await page.keyboard.press('a');
        await expect(noteTn(page, 1)).toHaveText('–');   // deux projets, aucun examen : aucun palier atteint
        await page.locator('#vs-tableau-hote .tn-production-regler', { hasText: 'Travail B' }).click();
        await expect(page.locator('#vs-colonne-compte')).toHaveCount(0);
        await expect(page.locator('#vs-production-type')).toHaveValue('1');
        await page.selectOption('#vs-production-type', { label: 'Examen' });
        await page.locator('[data-action="VueSimple.enregistrerColonne"]').click();
        await expect(noteTn(page, 1)).toHaveText('70');   // un projet et un examen acceptables : « Réussite »
        expect(erreurs).toEqual([]);
    });
});

test.describe('Vue simple · B. par spécifications, les types et les paliers se règlent', () => {
    test('renommer un type, en ajouter un, ajouter un palier plancher : « + Production » liste les types de l\'utilisateur, la note suit', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'SPE-simple');
        await regler(page, 'types');
        await page.locator('.vs-type-nom').nth(0).fill('Travail long');
        await page.locator('[data-action="VueSimple.typeGeste"][data-param="ajouter"]').click();
        await page.locator('.vs-type-nom').nth(2).fill('Atelier');
        await enregistrerLeReglage(page, 'Types enregistrés.');
        await regler(page, 'paliers');
        await expect(page.locator('#vs-bloc-paliers thead th')).toHaveText(['Palier', 'Note', 'Travail long', 'Examen', 'Atelier', '']);
        await page.locator('[data-action="VueSimple.palierGeste"][data-param="ajouter"]').click();
        await page.locator('.vs-palier-rangee').nth(2).locator('.vs-palier-nom').fill('Sous la réussite');
        await page.locator('.vs-palier-rangee').nth(2).locator('.vs-palier-note').fill('45');
        await page.locator('.vs-palier-rangee').nth(0).locator('.vs-palier-nombre[data-type="3"]').fill('1');   // Excellence demande aussi un atelier
        await enregistrerLeReglage(page, 'Paliers enregistrés.');
        await expect(page.locator('#vs-bloc-paliers .vs-paliers-lus li')).toHaveText([/Excellence 90 · Travail long : 2, Examen : 1, Atelier : 1/, /Réussite 70 · Travail long : 1, Examen : 1/, /Sous la réussite 45 · aucune exigence/]);
        await allerA(page, 'resultats');
        await ecran(page, 'resultats').locator('[data-action="VueSimple.ouvrirProduction"]').first().click();
        await expect(page.locator('#vs-production-type option')).toHaveText(['Travail long', 'Examen', 'Atelier']);
        await page.locator('[data-action="VueSimple.fermerProduction"]').click();
        await ajouterProduction(page, 'Travail fictif', '2026-11-02', 'Travail long');
        await ajouterProduction(page, 'Examen fictif', '2026-11-09', 'Examen');
        await ajouterProduction(page, 'Atelier fictif', '2026-11-16', 'Atelier');
        // Ada : travail et examen acceptables → Réussite (70). Boréal : travail non acceptable → plancher (45).
        await caseTn(page, 1, 1).focus(); await page.keyboard.press('a');
        await caseTn(page, 1, 2).focus(); await page.keyboard.press('a');
        await caseTn(page, 2, 1).focus(); await page.keyboard.press('n');
        await expect(noteTn(page, 1)).toHaveText('70');
        await expect(noteTn(page, 2)).toHaveText('45');
        expect(erreurs).toEqual([]);
    });

    test('retirer un type porté par une production : refusé, la raison est dite, rien n\'est touché ; un type libre se retire, un au minimum', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'SPE-simple');
        await allerA(page, 'resultats');
        await ajouterProduction(page, 'Projet fictif', '2026-11-02', 'Projet');
        const avant = await page.evaluate(() => JSON.stringify([window.db.getSync(window.cle('productions'), []), window.db.getSync(window.cle('pratiquesConfigurables'), [])]));
        await regler(page, 'types');
        await page.locator('[data-action="VueSimple.typeGeste"][data-param="retirer"]').nth(0).click();   // « Projet »
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('1 production de ton tableau est du type « Projet » : il ne se retire pas. Aucune production n’a été touchée.');
        await expect(page.locator('.vs-type-nom')).toHaveCount(2);
        expect(await page.evaluate(() => JSON.stringify([window.db.getSync(window.cle('productions'), []), window.db.getSync(window.cle('pratiquesConfigurables'), [])]))).toBe(avant);
        await page.locator('[data-action="VueSimple.typeGeste"][data-param="retirer"]').nth(1).click();   // « Examen », libre
        await expect(page.locator('.vs-type-nom')).toHaveCount(1);
        await page.locator('[data-action="VueSimple.typeGeste"][data-param="retirer"]').nth(0).click();
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('Il faut au moins un type.');
        await enregistrerLeReglage(page, 'Types enregistrés.');
        await expect(page.locator('#vs-bloc-paliers .vs-paliers-lus li')).toHaveText([/Excellence 90 · Projet : 2/, /Réussite 70 · Projet : 1/]);   // les exigences du type retiré partent avec lui
        expect(erreurs).toEqual([]);
    });

    test('un nom de type qui détacherait une production, deux planchers, un plancher trop haut : refusés, rien n\'est écrit', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'SPE-simple');
        // Une production venue de la vue étendue, rattachée au type « Examen » par son NOM (type « examen »), pas par son identifiant.
        await page.evaluate(async () => {   // security-ok: fixture fictive du banc
            const gc = window.db.getSync(window.cle('groupesCours'), [])[0];
            await window.db.modifier(window.cle('productions'), (lues) => (lues || []).concat([{ id: 'PX1', titre: 'Examen de la vue étendue', type: 'examen', numero: 1, coursId: gc.coursId }]), []);
        });
        const lire = () => page.evaluate(() => JSON.stringify(window.db.getSync(window.cle('pratiquesConfigurables'), [])));
        const avant = await lire();
        await regler(page, 'types');
        await page.locator('.vs-type-nom').nth(1).fill('Contrôle');
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        // Renommer DÉTACHERAIT la production qui tient au type par son nom : le second cas, PROPOSÉ.
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('Des productions de ton tableau portent le type « Examen ». Ce nom ne se change pas ici.');
        // Un type neuf dont le nom est déjà porté par une production la RATTACHERAIT : la phrase validée par Grégoire.
        await page.evaluate(async () => {   // security-ok: fixture fictive du banc
            const gc = window.db.getSync(window.cle('groupesCours'), [])[0];
            await window.db.modifier(window.cle('productions'), (lues) => (lues || []).concat([{ id: 'PX2', titre: 'Atelier de la vue étendue', type: 'atelier', numero: 2, coursId: gc.coursId }]), []);
        });
        await page.locator('.vs-type-nom').nth(1).fill('Examen');
        await page.locator('[data-action="VueSimple.typeGeste"][data-param="ajouter"]').click();
        await page.locator('.vs-type-nom').nth(2).fill('Atelier');
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('Des productions de ton tableau portent déjà le type « Atelier ». Choisis un autre nom.');
        await page.locator('[data-action="VueSimple.typeGeste"][data-param="retirer"]').nth(2).click();
        await page.locator('.vs-type-nom').nth(1).fill('Contrôle');
        await page.locator('[data-action="VueSimple.typeGeste"][data-param="retirer"]').nth(1).click();   // et il ne se retire pas, même renommé dans le champ
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toContainText('1 production de ton tableau est du type');
        await page.locator('[data-action="VueSimple.annulerReglage"]').click();
        await regler(page, 'paliers');
        await page.locator('[data-action="VueSimple.palierGeste"][data-param="ajouter"]').click();
        await page.locator('.vs-palier-rangee').nth(2).locator('.vs-palier-nom').fill('Bonus');
        await page.locator('.vs-palier-rangee').nth(2).locator('.vs-palier-note').fill('100');
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('« Bonus » n’a aucune exigence : c’est le plancher, sa note doit être la plus basse.');
        await page.locator('.vs-palier-rangee').nth(2).locator('.vs-palier-note').fill('40');
        await page.locator('[data-action="VueSimple.palierGeste"][data-param="ajouter"]').click();
        await page.locator('.vs-palier-rangee').nth(3).locator('.vs-palier-nom').fill('Second plancher');
        await page.locator('.vs-palier-rangee').nth(3).locator('.vs-palier-note').fill('20');
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('Un seul palier peut n’avoir aucune exigence : c’est le plancher.');
        expect(await lire()).toBe(avant);
        expect(erreurs).toEqual([]);
    });
});

test.describe('Vue simple · la note d\'un palier n\'a pas de plafond ; les cibles tactiles ont de la marge', () => {
    test('un palier peut valoir plus de 100 : la note est celle du palier ; une note négative ou qui n\'est pas un nombre est refusée', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'SPE-simple');
        await regler(page, 'paliers');
        const excellence = page.locator('.vs-palier-rangee').nth(0);
        await excellence.locator('.vs-palier-note').fill('-10');
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('Chaque palier a une note : un nombre, zéro ou plus.');
        await excellence.locator('.vs-palier-note').fill('120');
        await excellence.locator('.vs-palier-nombre[data-type="1"]').fill('1');   // Excellence : 1 projet, 1 examen
        await enregistrerLeReglage(page, 'Paliers enregistrés.');
        await expect(page.locator('#vs-bloc-paliers .vs-paliers-lus li').first()).toHaveText(/Excellence 120 · Projet : 1, Examen : 1/);
        await allerA(page, 'resultats');
        await ajouterProduction(page, 'Projet fictif', '2026-11-02', 'Projet');
        await ajouterProduction(page, 'Examen fictif', '2026-11-09', 'Examen');
        await caseTn(page, 1, 1).focus(); await page.keyboard.press('a');
        await caseTn(page, 1, 2).focus(); await page.keyboard.press('a');
        await expect(noteTn(page, 1)).toHaveText('120');
        await allerA(page, 'note');
        await expect(ecran(page, 'note').locator('.vs-note-valeur').first()).toHaveText('120');
        expect(erreurs).toEqual([]);
    });

    for (const [largeur, hauteur] of [[1180, 820], [820, 1180]]) {
        test(`à ${largeur} px, tout ce qui se touche en vue simple mesure 46 px au moins (deux de plus que le plancher : l'arrondi de WebKit)`, async ({ page }) => {
            test.setTimeout(120000);
            await page.setViewportSize({ width: largeur, height: hauteur });
            const erreurs = await ouvrir(page);
            const tropPetites = [];
            // Mesure APRÈS la fin de toute animation (une section apparaît en 0,3 s) : jamais pendant une transition.
            const mesurer = async (ou) => {
                await auRepos(page);
                const liste = await page.evaluate(() => {
                    const visibles = (sel) => [...document.querySelectorAll(sel)].filter((n) => n.checkVisibility && n.checkVisibility());
                    const cibles = visibles('.vs-page button, .vs-page a[href], .vs-page select, .vs-page textarea, .vs-page summary, .vs-page label.vs-choix, .vs-page input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), '
                        + '.navigation-vue-simple button, .entete-actions > button, .entete-actions .entete-bouton-icone, #btn-codex, #entete-menu-panneau button, #codex-menu button');
                    return cibles.map((n) => { const r = n.getBoundingClientRect(); return { quoi: (n.getAttribute('aria-label') || n.textContent || n.id || n.tagName).trim().slice(0, 40), l: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; });
                });
                expect(liste.length).toBeGreaterThan(0);
                liste.filter((c) => c.h < 46 || c.l < 46).forEach((c) => tropPetites.push(`${ou} : « ${c.quoi} » ${c.l} × ${c.h}`));
            };
            await mesurer('accueil vide');
            await page.locator('#entete-menu-bouton').click(); await mesurer('menu'); await page.keyboard.press('Escape');
            await page.locator('#btn-codex').click(); await mesurer('Sauvegarder'); await page.locator('#btn-codex').click();
            await allerA(page, 'classe'); await mesurer('classe avant');
            await allerA(page, 'accueil');
            await collerLaClasse(page); await mesurer('classe créée');
            await ecran(page, 'classe').locator('summary').click(); await mesurer('ajouter des étudiant·es');
            await allerA(page, 'pratique'); await mesurer('choix du modèle');
            await choisirLeModele(page, 'STD-n-meilleurs'); await mesurer('pratique');
            await regler(page, 'regle'); await mesurer('réglage de la règle');
            await page.locator('[data-action="VueSimple.annulerReglage"]').click();
            await regler(page, 'niveaux'); await mesurer('réglage des niveaux');
            await page.locator('[data-action="VueSimple.annulerReglage"]').click();
            await allerA(page, 'resultats'); await mesurer('tableau sans colonne');
            await page.locator('#vs-tableau-hote .tn-etat-geste button').click(); await mesurer('+ Production');
            await page.locator('[data-action="VueSimple.fermerProduction"]').click();
            for (const n of ['Production 1', 'Production 2', 'Production 3', 'Production 4', 'Production 5']) await ajouterProduction(page, n, '2026-11-02');
            await caseTn(page, 1, 1).focus(); await page.keyboard.press('m');
            await page.locator('#vs-tableau-hote .tn-titre').focus();
            await mesurer('tableau');
            await page.locator('#vs-tableau-hote .tn-production-regler').first().click(); await mesurer('réglage d\'une colonne');
            await page.locator('[data-action="VueSimple.retirerColonne"]').click(); await mesurer('refus de retrait');
            await page.locator('[data-action="VueSimple.fermerProduction"]').click();
            await allerA(page, 'note'); await mesurer('note finale');
            expect(tropPetites).toEqual([]);
            expect(erreurs).toEqual([]);
        });
    }
});

test.describe('Vue simple · la vue voyage avec le fichier', () => {
    test('un fichier enregistré depuis la vue simple porte la marque ; ouvert sur un appareil sans choix, il s\'ouvre en vue simple ; le choix de l\'appareil prime', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        const avant = await empreinte(page);
        // Le fichier, tel que « Enregistrer dans un fichier » le prépare.
        const marques = await page.evaluate(async () => {
            window.SecuriteExportPreview.previewZipEtConfirmer = async () => true;
            const lireMarque = async () => { const r = await window.Codex.generer({}); const zip = await window.JSZip.loadAsync(r.blob); return JSON.parse(await zip.file('donnees.json').async('string')).vueDuFichier; };
            const simple = await lireMarque();
            window.__fichier = (await window.Codex.generer({})).blob;
            return { simple, dansLesDonnees: window.db.getSync('vueDuFichier', 'absente') };
        });
        expect(marques).toEqual({ simple: 'simple', dansLesDonnees: 'absente' });   // préparer le fichier pose la marque dans le FICHIER seulement
        expect(differences(avant, await empreinte(page))).toEqual([]);            // préparer le fichier n'écrit rien non plus
        // Un appareil qui n'a fait aucun choix ouvre ce fichier.
        await page.evaluate(async () => {
            window.localStorage.removeItem('laboCodex.vue');
            await window.Codex.charger(new File([window.__fichier], 'fichier-fictif.zip', { type: 'application/zip' }));
            await window.db.flush();
        });
        expect(await page.evaluate(() => window.localStorage.getItem('laboCodex.vue'))).toBeNull();
        expect(await page.evaluate(() => window.db.getSync('vueDuFichier', 'absente'))).toBe('simple');   // ouvrir un fichier apporte ses données, dont sa marque
        await redemarrerLaVue(page);   // le choix de la vue, refait comme au démarrage
        await expect(page.locator('body')).toHaveClass(/vue-simple/);
        await expect(ecran(page, 'accueil').locator('.vs-etape-etat').first()).toHaveText('4 étudiant·es');
        // Le choix fait sur l'appareil prime : la vue étendue choisie reste, malgré la marque.
        await basculer(page, 'etendue');
        await redemarrerLaVue(page);
        await expect(page.locator('body')).not.toHaveClass(/vue-simple/);
        // Enregistré depuis la vue étendue, le fichier porte l'autre marque.
        expect(await page.evaluate(async () => { window.SecuriteExportPreview.previewZipEtConfirmer = async () => true; const r = await window.Codex.generer({}); const zip = await window.JSZip.loadAsync(r.blob); return JSON.parse(await zip.file('donnees.json').async('string')).vueDuFichier; })).toBe('etendue');
        expect(erreurs).toEqual([]);
    });
});

test.describe('Vue simple · la bascule n\'écrit rien', () => {
    test('application vide : aller-retour, même compte et même empreinte ; seul le choix de la vue change, hors des données', async ({ page }) => {
        const erreurs = await ouvrir(page);
        const avant = await empreinte(page);
        await basculer(page, 'etendue');
        await page.evaluate(() => window.naviguerVers('calendrier', 'trimestre'));
        await basculer(page, 'simple');
        const apres = await empreinte(page);
        expect(differences(avant, apres)).toEqual([]);
        expect(apres.compte).toBe(avant.compte);
        expect(await page.evaluate((c) => window.localStorage.getItem(c), CLE_CHOIX)).toBe('simple');
        expect(await page.evaluate(async (c) => (await window.db.keys()).includes(c), CLE_CHOIX)).toBe(false);   // le choix n'est pas dans `db` : il ne voyage pas avec le codex
        expect(erreurs).toEqual([]);
    });

    test('avec la classe, la pratique et des résultats : deux aller-retour, rien ne bouge', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        await novice(page);
        // Le recalcul différé des indices (1,2 s après la dernière saisie) est une écriture du tableau, pas de la bascule :
        // on attend que l'empreinte ne bouge plus d'une mesure à la suivante (1,5 s d'écart).
        let precedente = null;
        await expect.poll(async () => {
            const mesure = JSON.stringify(await empreinte(page));
            const stable = mesure === precedente;
            precedente = mesure;
            return stable;
        }, { intervals: [1500], timeout: 20000 }).toBe(true);
        const avant = await empreinte(page);
        for (let i = 0; i < 2; i++) {
            await basculer(page, 'etendue');
            await basculer(page, 'simple');
            await allerA(page, 'resultats');
            await allerA(page, 'note');
        }
        const apres = await empreinte(page);
        expect(differences(avant, apres)).toEqual([]);
        expect(apres.compte).toBe(avant.compte);
        expect(erreurs).toEqual([]);
    });
});

test.describe('Vue simple · elle ne nomme rien qui n\'existe pas', () => {
    test('novice : aucun écran atteignable ne porte un mot de la liste (« codex » dans la seule phrase qui l\'introduit)', async ({ page }) => {
        test.setTimeout(120000);
        const erreurs = await ouvrir(page);
        // Application vide : les cinq écrans, le menu, « Sauvegarder ».
        for (const nom of ['accueil', 'classe', 'pratique', 'resultats', 'note']) {
            await allerA(page, nom);
            await aucunMotInterdit(page, `vide › ${nom}`);
        }
        await page.locator('#entete-menu-bouton').click();
        await aucunMotInterdit(page, 'vide › menu');
        await page.keyboard.press('Escape');
        await page.locator('#btn-codex').click();
        await aucunMotInterdit(page, 'vide › Sauvegarder');
        await page.locator('#btn-codex').click();
        await allerA(page, 'accueil');
        // Une liste refusée, puis la classe.
        await ecran(page, 'accueil').locator('[data-param="classe"]').click();
        await page.fill('#vs-liste', '123, Trop, Court');
        await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
        await aucunMotInterdit(page, 'classe › liste refusée');
        await allerA(page, 'accueil');
        await collerLaClasse(page);
        await aucunMotInterdit(page, 'classe créée');
        for (const nom of ['pratique', 'resultats', 'note', 'accueil']) {
            await allerA(page, nom);
            await aucunMotInterdit(page, `classe sans pratique › ${nom}`);
        }
        // Le modèle, la règle, le tableau sans colonne, le formulaire, le tableau rempli.
        await choisirLeModele(page, 'STD-n-meilleurs');
        await aucunMotInterdit(page, 'pratique choisie');
        await allerA(page, 'resultats');
        await aucunMotInterdit(page, 'tableau sans colonne');
        await allerA(page, 'note');
        await aucunMotInterdit(page, 'note sans production');
        await allerA(page, 'resultats');
        await page.locator('#vs-tableau-hote .tn-etat-geste button').click();
        await aucunMotInterdit(page, 'formulaire de production');
        await page.locator('[data-action="VueSimple.ajouterProduction"]').click();
        await aucunMotInterdit(page, 'production sans nom');
        await page.locator('[data-action="VueSimple.fermerProduction"]').click();
        await ajouterProduction(page, 'Production 1', '2026-11-02');
        await aucunMotInterdit(page, 'tableau, une colonne');
        await caseTn(page, 1, 1).focus();
        await page.keyboard.press('m');
        await aucunMotInterdit(page, 'tableau, un résultat');
        await expect(page.locator('#vs-tableau-hote .tn-avis')).toHaveCount(0);
        await expect(page.locator('#vs-tableau-hote .tn-legende-item')).toHaveText(['Plein : compte dans la note', 'Contour : évaluée, non retenue', 'Pointillé : à saisir']);
        for (const nom of ['note', 'pratique', 'classe', 'accueil']) {
            await allerA(page, nom);
            await aucunMotInterdit(page, `novice › ${nom}`);
        }
        await page.locator('#btn-codex').click();
        await aucunMotInterdit(page, 'novice › Sauvegarder');
        // Le geste d'enregistrement : « codex » y est toléré (l'aperçu, nommé plus haut) ; les autres mots, non.
        await page.locator('.codex-menu-item--simple[data-action="Codex.actionEnregistrer"]').click();
        await expect(page.locator('.modal-js-overlay')).toContainText('Mettre à jour le codex');
        await aucunMotInterdit(page, 'novice › aperçu de l\'enregistrement');
        await page.locator('.modal-js-overlay button', { hasText: 'Annuler' }).click();
        // Les réglages, ouverts un à un, et un refus.
        for (const quoi of ['regle', 'niveaux']) {
            await regler(page, quoi);
            await aucunMotInterdit(page, `novice › réglage ${quoi}`);
            await page.locator('[data-action="VueSimple.annulerReglage"]').click();
        }
        await regler(page, 'niveaux');
        await page.locator('[data-action="VueSimple.niveauGeste"][data-param="retirer"]').nth(3).click();   // « M », inscrit dans un résultat
        await aucunMotInterdit(page, 'novice › retrait refusé');
        await page.locator('#vs-bloc-niveaux .vs-niveau-rangee').nth(3).locator('.vs-n-valeur').fill('90');
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(page.locator('.vs-question')).toBeVisible();
        await aucunMotInterdit(page, 'novice › question de mise à jour');
        await page.locator('[data-action="VueSimple.garderValeurs"]').click();
        await allerA(page, 'resultats');
        await page.locator('#vs-tableau-hote .tn-production-regler').first().click();
        await aucunMotInterdit(page, 'novice › réglage d\'une colonne');
        await page.locator('[data-action="VueSimple.retirerColonne"]').click();
        await aucunMotInterdit(page, 'novice › retrait d\'une colonne refusé');
        expect(erreurs).toEqual([]);
    });

    test('la légende du point et la phrase sur les critères : absentes sans grille, présentes avec une grille', async ({ page }) => {
        test.setTimeout(90000);
        const erreurs = await ouvrir(page);
        await novice(page);
        const legende = page.locator('#vs-tableau-hote .tn-legende-item');
        const avis = page.locator('#vs-tableau-hote .tn-avis');
        // Sans grille (la grille de départ que l'application sème ne compte pas) : ni l'une ni l'autre.
        await page.evaluate(async () => { if (typeof window.assurerGrilleDeDepart === 'function') await window.assurerGrilleDeDepart(); });
        await allerA(page, 'resultats');
        await expect(avis).toHaveCount(0);
        await expect(legende.filter({ hasText: 'Point : évaluée avec une grille' })).toHaveCount(0);
        // Une grille dans les données, aucune case évaluée avec elle : la phrase sur les critères paraît ; la légende du point, pas encore.
        await page.evaluate(async () => {   // security-ok: fixture fictive du banc
            await window.db.modifier(window.cle('grillesTemplates'), (lues) => (lues || []).concat([{ id: 'G_X', nom: 'Grille fictive', type: 'holistique', dansBibliotheque: true,
                criteres: [{ id: 'c', nom: 'Critère fictif', ponderation: 100, type: 'holistique' }] }]), []);
        });
        await allerA(page, 'accueil');
        await allerA(page, 'resultats');
        await expect(avis).toHaveText('Un résultat saisi ici compte dans la note, mais il n’a pas de critères : il ne donne ni forces, ni défis, ni rétroaction par critère.');
        await expect(legende.filter({ hasText: 'Point : évaluée avec une grille' })).toHaveCount(0);
        // Une copie évaluée avec la grille (Chloé, Production 2) : la légende du point paraît ; la case se lit et ne se modifie pas.
        await page.evaluate(async () => {   // security-ok: fixture fictive du banc
            const gc = window.db.getSync('groupeCoursActif', null);
            const p2 = window.db.getSync(window.cle('productions'), []).find((p) => p.titre === 'Production 2');
            await window.db.modifier(window.cle('evaluationsSauvegardees'), (lues) => (lues || []).concat([{ id: 'EG1', etudiantDA: '9990003', productionId: p2.id, grilleId: 'G_X', grilleNom: 'Grille fictive',
                echelleId: 'ECHELLE_IDME_DEPART', noteFinale: 75, niveauFinal: 'M', verrouillee: true, statutRemise: 'evalue', statutIntegrite: 'recevable',
                criteres: [{ critereId: 'c', critereNom: 'Critère fictif', niveauSelectionne: 'M', ponderation: 100 }], dateEvaluation: '2026-11-09T12:00:00.000Z', coursId: p2.coursId, groupeCoursId: gc.id }]), []);
        });
        await allerA(page, 'accueil');
        await allerA(page, 'resultats');
        await expect(legende).toHaveText(['Plein : compte dans la note', 'Contour : évaluée, non retenue', 'Pointillé : à saisir', 'Point : évaluée avec une grille']);
        await expect(avis).toBeVisible();
        await expect(caseTn(page, 3, 2)).toHaveClass(/tn-case--grille/);
        await expect(caseTn(page, 3, 2)).toHaveText('M');
        await caseTn(page, 3, 2).click();   // en vue simple, la copie se lit ; elle ne s'ouvre pas dans l'éditeur de la vue étendue
        await expect(page.locator('#section-simple-resultats')).toBeVisible();
        expect(await page.evaluate(() => window.db.getSync(window.cle('evaluationsSauvegardees'), []).find((e) => e.id === 'EG1').niveauFinal)).toBe('M');
        expect(erreurs).toEqual([]);
    });

    test('aucun parcours ne se lance ni ne se propose ; le menu ne porte que le thème, « Vue étendue » et « Vue d’orthopédagogie »', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await page.locator('#entete-menu-bouton').click();
        // ↻ 2 déc. 2026 (1.264.0) : la ligne « Vue d’orthopédagogie » ferme le menu, toujours offerte (6055e53a7 ; jugée par
        // ortho-menu-vue-orthopedagogie). Rien d'autre : ni parcours, ni démo, ni Assistance.
        await expect(page.locator('#entete-menu-panneau > button:visible')).toHaveText([/^\s*Mode sombre\s*$/, /^\s*Vue étendue\s*Toutes les fonctions\s*$/, /^\s*Vue des services d’aide\s*Crée ton service d’aide\s*$/]);   // ↻ 27 déc. 2026 : le thème est une ligne du menu   // ↻ 10 déc. 2026 (services d'aide, S3 et S5)
        await expect(page.locator('#entete-menu-panneau > :visible:not(button):not([role="separator"])')).toHaveCount(0);
        await expect(page.locator('#btn-assistance-menu')).toBeHidden();
        await page.keyboard.press('Escape');
        // La préférence d'accompagnement est ALLUMÉE (elle l'est chez qui a suivi une visite) : en vue simple, elle ne répond pas.
        await page.evaluate(() => window.accompagnement.definirActif(true));
        expect(await page.evaluate(() => window.accompagnement.estActif())).toBe(false);
        await collerLaClasse(page);
        for (const nom of ['pratique', 'resultats', 'note', 'accueil']) await allerA(page, nom);
        const propose = await page.evaluate(() => [...document.querySelectorAll('body [class*="parcours-"], body [id*="assistance"], body [class*="tour-"], body [class*="primo-aide"], body .btn-aide-contextuelle')]
            .filter((n) => (n.checkVisibility ? n.checkVisibility() : n.offsetParent !== null)).map((n) => n.id || n.className));
        expect(propose).toEqual([]);
        // En vue étendue, le menu habituel, puis sous un filet, « Vue simple » ; l'Assistance y est toujours.
        await basculer(page, 'etendue');
        await page.locator('#entete-menu-bouton').click();
        await expect(page.locator('#entete-menu-panneau > button:visible .entete-menu-mot')).toHaveText([/Assistance/, /Explorer la démo/, /Aide/, /Signaler/, /Soutenir/, /Mode sombre/, /Réglages/, /Vue simple\s*Ta notation seulement/, /Vue des services d’aide/]);   // ↻ 2 déc. 2026 : la ligne toujours offerte ; ↻ 10 déc. : son nom (S3)
        await expect(page.locator('#entete-menu-panneau .entete-menu-filet:visible')).toHaveCount(2);   // ↻ 2 déc. 2026 : le filet des vues et celui de l'orthopédagogie
        expect(await page.evaluate(() => window.accompagnement.estActif())).toBe(true);
        expect(erreurs).toEqual([]);
    });
});

test.describe('Vue simple · le passage vers la vue étendue', () => {
    test('après le parcours, chaque section de la vue étendue s\'ouvre sans erreur en console, et aucune ne reste muette', async ({ page }) => {
        test.setTimeout(180000);
        const erreurs = await ouvrir(page);
        await novice(page);
        await basculer(page, 'etendue');
        const sections = await page.evaluate(() => Object.entries(configurationsOnglets).map(([s, items]) => [s, items.map((i) => i.id)]));
        expect(sections.map((s) => s[0])).toEqual(['accueil', 'conception', 'calendrier', 'suivi', 'evaluations', 'animation', 'labo', 'aide', 'reglages']);   // ↻ 27 déc. 2026 : « Animation », onglet principal
        const muettes = [];
        for (const [section, items] of sections) {
            for (const item of (items.length ? items : [null])) {
                const id = item ? `${section}-${item}` : `section-${section}`;
                // Le profil se recharge 100 ms après son affichage et reprend la main (comportement d'avant le lot) : on
                // redemande la section jusqu'à ce qu'elle tienne à l'écran.
                await expect(async () => {
                    await page.evaluate(([s, i]) => { if (i) window.naviguerVers(s, i); else window.afficherSection(s); }, [section, item]);
                    await expect(page.locator('#' + id)).toBeVisible({ timeout: 800 });
                }).toPass({ timeout: 10000 });
                // Les initialisateurs de navigation.js partent à 100 ou 150 ms : la section a jusqu'à 3 s pour dire quelque chose.
                const parle = await page.waitForFunction((i) => document.getElementById(i).innerText.replace(/\s+/g, ' ').trim().length >= 60, id, { timeout: 3000 }).then(() => true, () => false);
                if (!parle) muettes.push(id);
            }
        }
        expect(muettes).toEqual([]);
        // Celles à qui il manque une information disent laquelle et où la donner.
        await page.evaluate(() => window.naviguerVers('calendrier', 'vue'));
        await expect(page.locator('#conteneur-calendrier')).toContainText('ce trimestre n\'en a pas encore. Tu peux les donner dans Cadre › Trimestre.');
        await page.evaluate(() => window.naviguerVers('suivi', 'groupe'));
        await expect(page.locator('#suivi-groupe')).toContainText('Assiduité non calculée : ce groupe n\'a pas d\'horaire. Tu peux le donner dans Cadre › Trimestre › Horaire.');
        await page.evaluate(() => window.naviguerVers('suivi', 'saisie'));
        await expect(page.locator('#suivi-saisie')).toContainText('Configurer l\'horaire dans Cadre › Trimestre');
        // La pratique née en vue simple s'ouvre dans Conception › Pratiques.
        await page.evaluate(() => window.naviguerVers('conception', 'pratiques-notation'));
        await expect(page.locator('#selectionPratiques')).toContainText('Cumulative (active)');   // ↻ amendement 4 (29 nov. 2026)
        expect(erreurs).toEqual([]);
    });
});

test.describe('Vue simple · quelqu\'un qui a déjà des données', () => {
    // Semé : un trimestre, deux groupes par standards et par spécifications, un groupe en sommative.
    function semer() {
        // security-ok: fixtures littérales du banc, aucune source externe.
        const T = 'avs';
        const niveaux = [{ code: 'I', nom: 'Incomplet', min: 0, max: 64.99, valeurCalcul: 40, couleur: 'var(--niveau-attention-critique)' }, { code: 'M', nom: 'Maîtrise', min: 65, max: 100, valeurCalcul: 80, couleur: 'var(--niveau-attention-minimal)' }];
        const pratiques = [
            { id: 'std-vs', nom: 'Standards fictifs', type: 'standards', configuration: { type: 'standards', echelleId: 'E_VS', notesFinales: false, portfolio: { actif: true, utiliser: true, methodeSelection: 'tous', nombreARetenir: 3, minimumCompletion: 1 } } },
            { id: 'som-vs', nom: 'Sommative fictive', type: 'sommative', configuration: { type: 'sommative' } }
        ];
        window.db.setSync('backupNePlusRappeler', 'true');
        window.db.setSync('trimestres', [{ id: T, nom: 'Trimestre fictif', annee: 2026, session: 'A', actif: true }]);
        window.db.setSync('cours', [{ id: 'c-std', codeCours: 'FIC101', nomCours: 'Cours fictif A' }, { id: 'c-som', codeCours: 'FIC102', nomCours: 'Cours fictif B' }]);
        window.db.setSync(T + '_groupesCours', [{ id: 'GC_STD', trimestreId: T, coursId: 'c-std', groupeNum: '01', pratiqueId: 'std-vs' }, { id: 'GC_SOM', trimestreId: T, coursId: 'c-som', groupeNum: '02', pratiqueId: 'som-vs' }]);
        window.db.setSync(T + '_groupeEtudiants', [{ da: '9990021', nom: 'Érable', prenom: 'Élie', groupe: '01', coursId: 'c-std' }, { da: '9990022', nom: 'Fougère', prenom: 'Flore', groupe: '02', coursId: 'c-som' }]);
        window.db.setSync(T + '_pratiquesConfigurables', pratiques);
        window.db.setSync(T + '_echellesTemplates', [{ id: 'E_VS', nom: 'Échelle fictive', niveaux }]);
        window.db.setSync(T + '_productions', [{ id: 'PV1', titre: 'Production fictive', type: 'autre', numero: 1, dateEcheance: '2026-10-01', coursId: 'c-std' }]);
        window.db.setSync(T + '_evaluationsSauvegardees', []);
        window.db.setSync('trimestreActif', T);
        window.db.setSync('groupeCoursActif', { id: 'GC_STD', trimestreId: T });
        window.db.setSync('infoCours', { id: 'c-std', codeCours: 'FIC101', groupe: '01', _groupeCoursId: 'GC_STD' });
    }

    test('au démarrage, la vue étendue ; en vue simple, ses groupes par standards, et un mot pour les autres', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await page.evaluate(semer);
        await redemarrerLaVue(page);
        await expect(page.locator('body')).not.toHaveClass(/vue-simple/);   // l'application porte des données : étendue
        await expect(page.locator('#section-accueil')).toBeVisible();
        await basculer(page, 'simple');
        await allerA(page, 'resultats');
        await expect(ecran(page, 'resultats').locator('.vs-select option')).toHaveText(['Cours fictif A · groupe 01', 'Cours fictif B · groupe 02 (autre pratique)']);
        await expect(ecran(page, 'resultats').locator('.vs-note')).toHaveText('Un groupe dont la pratique n’est ni par standards, ni par spécifications, ni par niveaux (cumulative ou hybride) se suit en vue étendue.');
        await expect(page.locator('#vs-tableau-hote .tn-production-titre')).toHaveText(['Production fictive']);
        await ecran(page, 'resultats').locator('.vs-select').selectOption('GC_SOM');
        // ↻ 2 déc. 2026 : ce groupe a une cumulative qui n'inscrit pas en points, sans résultat encore — le tableau nomme la condition et le geste.
        await expect(page.locator('#vs-tableau-hote .tn-etat-vide')).toHaveText('Dans la pratique de ce groupe, les résultats viennent d’évaluations avec une grille : elle se suit en vue étendue. Pour inscrire tes résultats ici, ouvre sa fiche en vue étendue et choisis « En points » sous « L’inscription des résultats ».');
        await allerA(page, 'note');
        await expect(ecran(page, 'note').locator('.vs-select')).toHaveValue('GC_SOM');
        await ecran(page, 'note').locator('.vs-select').selectOption('GC_STD');
        await expect(ecran(page, 'note').locator('.vs-notes tbody tr')).toHaveCount(1);
        await allerA(page, 'pratique');
        await expect(page.locator('#vs-bloc-regle .vs-valeur')).toHaveText('La note retient toutes les productions évaluées.');
        expect(erreurs).toEqual([]);
    });
});

// UNE SEULE BARRE, TOUJOURS (lot « en-tête, une barre », 12 nov. 2026). Vécu par Grégoire le 11 nov. : pendant le chargement,
// l'en-tête montrait la barre de la vue étendue ET celle de la vue simple. La règle du <head> d'index.html masque les deux
// tant que `_poser` (js/vue-simple.js) n'a pas posé « vue-posee » sur le body. Écrit et éprouvé sous Chromium (session cloud).
test.describe('En-tête · une seule barre de navigation, y compris pendant le chargement', () => {
    /** Ce que l'œil voit de l'en-tête : chaque barre, et la rangée du bas (`.entete-bas`). */
    const lireEntete = (page) => page.evaluate(() => {
        const vu = (el) => {
            if (!el || el.getClientRects().length === 0) return false;
            return getComputedStyle(el).visibility === 'visible';
        };
        return {
            etendue: vu(document.querySelector('.entete .navigation-principale:not(.navigation-vue-simple)')),
            simple: vu(document.querySelector('.entete .navigation-vue-simple')),
            bas: vu(document.querySelector('.entete-bas'))
        };
    });
    /** L'état d'avant le script : ni « vue-posee » ni « vue-simple » sur le body ; `feuille` dit si css/vue-simple.css est arrivée. */
    const avantLeScript = (page, feuille) => page.evaluate((arrivee) => {
        document.body.classList.remove('vue-posee', 'vue-simple');
        document.querySelector('link[href*="css/vue-simple.css"]').disabled = !arrivee;
    }, feuille);
    /** Retire la règle du <head> (et son repli). Rend le nombre de règles retirées. */
    const retirerLaRegleDuHead = (page) => page.evaluate(() => {
        let n = 0;
        for (const feuille of document.styleSheets) {
            if (feuille.ownerNode.tagName !== 'STYLE') continue;
            for (let i = feuille.cssRules.length - 1; i >= 0; i--) {
                if (/vue-posee|entete-vue-repli/.test(feuille.cssRules[i].cssText)) { feuille.deleteRule(i); n++; }
            }
        }
        return n;
    });

    test('après le chargement : « vue-posee » est posée, la barre étendue seule ; après la bascule, la barre simple seule', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await page.evaluate(() => window.VueSimple.basculer('etendue'));
        await expect(page.locator('body')).toHaveClass(/(^|\s)vue-posee(\s|$)/);
        expect(await lireEntete(page)).toEqual({ etendue: true, simple: false, bas: true });

        await page.evaluate(() => window.VueSimple.basculer('simple'));
        await expect(page.locator('body')).toHaveClass(/(^|\s)vue-posee(\s|$)/);
        expect(await lireEntete(page)).toEqual({ etendue: false, simple: true, bas: false });
        expect(erreurs).toEqual([]);
    });

    test('avant le script : aucune barre, feuille arrivée ou non ; sans la règle du <head>, les deux barres', async ({ page }) => {
        await ouvrir(page);
        const hauteur = () => page.evaluate(() => document.querySelector('.entete').getBoundingClientRect().height);
        await page.evaluate(() => window.VueSimple.basculer('etendue'));
        const hauteurPosee = await hauteur();

        // La feuille du bas de page n'est pas arrivée : c'est l'état où les deux barres se montraient.
        await avantLeScript(page, false);
        expect(await lireEntete(page)).toEqual({ etendue: false, simple: false, bas: false });
        // La feuille est arrivée, le script n'a pas tourné : la barre étendue se montrait, même à qui a choisi la simple.
        await avantLeScript(page, true);
        expect(await lireEntete(page)).toEqual({ etendue: false, simple: false, bas: false });
        // Le masque ne retire rien du flux : l'en-tête ne saute pas quand la vue se pose.
        expect(await hauteur()).toBe(hauteurPosee);

        // Le repli : si js/vue-simple.js ne s'exécute jamais, le délai échu rend l'en-tête, en vue étendue.
        await page.evaluate(() => document.getAnimations().filter((a) => a.animationName === 'entete-vue-repli').forEach((a) => a.finish()));
        expect(await lireEntete(page)).toEqual({ etendue: true, simple: false, bas: true });

        // La contre-épreuve, dans le banc : c'est bien la règle du <head> qui tient. Sans elle, l'état vécu revient.
        expect(await retirerLaRegleDuHead(page)).toBe(2);
        await avantLeScript(page, false);
        expect(await lireEntete(page)).toEqual({ etendue: true, simple: true, bas: true });
    });
});

/* =====================================================================================================================
   « PAR STANDARDS » EN VUE SIMPLE, À L'ESSAI (mandat du 21 nov. 2026, décision de Grégoire, 14 h 19 : « il faut que la
   vue simple soit fonctionnelle avant la release ; c'est ce que les gens vont d'abord tester »). Rapport :
   `plans de travail/RAPPORT-2026-11-21-par-standards-vue-simple.md`. Tout par l'interface de la vue simple, sauf où c'est
   dit (ce que la vue étendue aurait réglé est semé, nommé). Noms fictifs. Écrit et éprouvé sous Chromium ; WebKit sur le Mac.
   ===================================================================================================================== */

const LIGNES_CIBLES = '  Analyser un texte  \n\nStructurer un propos\nRédiger une dissertation\n';
const CIBLES = ['Analyser un texte', 'Structurer un propos', 'Rédiger une dissertation'];
const ADA = '9990001';
const BOREAL = '9990002';

const lireBase = (page) => page.evaluate(() => {
    const g = (k) => window.db.getSync(window.cle(k), []);
    const groupes = g('groupesCours');
    return {
        pratiques: g('pratiquesConfigurables'), ensembles: g('ensemblesCibles'), inscriptions: g('inscriptionsCibles'),
        echelles: g('echellesTemplates'), pratiqueDuGroupe: (Array.isArray(groupes) && groupes[0]) ? groupes[0].pratiqueId : null
    };
});

/** « Par standards » : la carte, puis les cibles une par ligne, puis « Créer ma pratique ». */
async function choisirParStandards(page, lignes) {
    await allerA(page, 'pratique');
    await page.locator('[data-action="VueSimple.choisirFamille"][data-param="alternative"]').click();   // ↻ 29 nov. 2026 : la famille, puis la pratique
    await page.locator('[data-action="VueSimple.choisirModele"][data-param="par-standards"]').click();
    await page.fill('#vs-cibles-lignes', lignes);
    await page.locator('[data-action="VueSimple.creerParStandards"]').click();
    await expect(ecran(page, 'pratique').locator('#vs-bloc-cibles')).toBeVisible();
}

const caseCible = (page, rangee, colonne) => page.locator(`#vs-tableau-hote tbody tr:nth-child(${rangee}) .tc-case`).nth(colonne - 1);
const noteCible = (page, rangee) => page.locator(`#vs-tableau-hote tbody tr:nth-child(${rangee}) .tn-note`);
const fenetre = (page) => page.locator('.tc-fenetre');

/** Touche une case, choisit un niveau (et une rétroaction), « Inscrire le niveau » : la fenêtre se ferme. */
async function inscrire(page, rangee, colonne, niveau, retroaction) {
    await caseCible(page, rangee, colonne).click();
    await expect(fenetre(page)).toBeVisible();
    await fenetre(page).locator(`.tc-niveau:has(input[value="${niveau}"])`).click();
    if (retroaction) await fenetre(page).locator('.tc-retroaction').fill(retroaction);
    await fenetre(page).locator('[data-tc="inscrire-simple"]').click();
    await expect(fenetre(page)).toHaveCount(0);
}

/** Tout ce qui se touche a au moins 44 px de haut (le plancher de l'application ; consigne du mandat). */
async function cibleTactile(locator, ou) {
    for (const n of await locator.all()) {
        const boite = await n.boundingBox();
        if (!boite) continue;   // non affiché
        expect(boite.height >= 44 ? null : `${ou} : « ${(await n.innerText()).trim().slice(0, 40)} » fait ${boite.height} px`).toBeNull();
    }
}

/** « CIB » est le code interne : il ne s'affiche nulle part (consigne du 21 nov., 13 h 30). */
async function aucunCib(page, ou) {
    const lu = await ceQuiSeLit(page);
    const m = (lu.texte + '\n' + lu.attributs).match(/\bCIB\b/);
    expect(m ? `${ou} : « CIB » se lit` : null).toBeNull();
}

test.describe('Vue simple · « Par standards », à l\'essai (mandat du 21 nov. 2026)', () => {
    test('le parcours : choisir le modèle, écrire trois cibles, inscrire, annuler, la note quitte « En attente »', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);

        // 1. La carte, à côté des deux modèles actuels ; « À l'essai » se lit sans survol.
        await allerA(page, 'pratique');
        // ↻ 29 nov. 2026 : trois FAMILLES ; la carte « Par standards » est une des deux de la famille alternative.
        await expect(page.locator('[data-action="VueSimple.choisirFamille"]')).toHaveCount(3);
        await page.locator('[data-action="VueSimple.choisirFamille"][data-param="alternative"]').click();
        await expect(page.locator('[data-action="VueSimple.choisirModele"]')).toHaveCount(2);
        const carte = ecran(page, 'pratique').locator('.vs-etape', { hasText: 'Par standards' });
        // ↻ amendement 5 (29 nov. 2026) : la mention « À l'essai » de « Par standards » est retirée partout (décision de Grégoire).
        await expect(carte).not.toContainText(/l[’']essai/i);
        await carte.locator('[data-action="VueSimple.choisirModele"]').click();
        await expect(page.locator('#vs-cibles-lignes')).toBeVisible();
        await aucunMotInterdit(page, 'Pratique, les cibles à écrire');

        // Rien d'écrit : un refus, dit à l'écran.
        await page.locator('[data-action="VueSimple.creerParStandards"]').click();
        await expect(ecran(page, 'pratique').locator('.vs-erreur')).toHaveText('Écris au moins une cible.');
        expect((await lireBase(page)).pratiques).toEqual([]);

        // 2. Une cible par ligne : les lignes vides tombent, les espaces aussi.
        await page.fill('#vs-cibles-lignes', LIGNES_CIBLES);
        await page.locator('[data-action="VueSimple.creerParStandards"]').click();
        await expect(ecran(page, 'pratique').locator('#vs-bloc-cibles .vs-cible-lue-tete strong')).toHaveText(CIBLES);
        let b = await lireBase(page);
        expect(b.pratiques).toHaveLength(1);
        const p = b.pratiques[0];
        expect(b.pratiqueDuGroupe).toBe(p.id);
        expect(p).toMatchObject({ nom: 'Par standards', type: 'cibles', calcul_note: { methode: 'niveaux_par_cible' },
            configuration: { type: 'cibles', niveauSansDonnee: '0' } });
        expect(p.configuration.doubleSeuil).toBeUndefined();      // double seuil éteint
        expect(p.configuration.notesFinales).toBeUndefined();
        const ensemble = b.ensembles.find((e) => e.id === p.configuration.ensembleCiblesId);
        expect(ensemble.cibles.map((c) => c.etiquette)).toEqual(CIBLES);
        ensemble.cibles.forEach((c) => expect(c).toMatchObject({ enonce: '', criteres: [], poids: 1, terminale: false }));
        const echelle = b.echelles.find((e) => e.id === p.configuration.echelleId);
        expect(echelle.niveaux.map((n) => n.code)).toEqual(['0', '1', '2', '3', '4']);   // l'échelle de départ, cinq niveaux
        await aucunMotInterdit(page, 'Pratique, par standards');
        await aucunCib(page, 'Pratique');

        // 3. Le tableau : les étudiant·es en rangées, les cibles en colonnes ; la note attend.
        await allerA(page, 'resultats');
        await expect(page.locator('#vs-tableau-hote .tc-case')).toHaveCount(12);
        await expect(page.locator('#vs-tableau-hote .tn-note')).toHaveCount(4);
        await expect(noteCible(page, 1)).toContainText('En attente');
        await expect(page.locator('#vs-tableau-hote [data-action="VueSimple.ouvrirProduction"]')).toHaveCount(0);
        await aucunMotInterdit(page, 'Résultats');
        await aucunCib(page, 'Résultats');

        // La fenêtre de la case : les tuiles des niveaux, la rétroaction ; ni critère, ni « sans niveau », ni production.
        await caseCible(page, 1, 1).click();
        await expect(fenetre(page).locator('.tc-niveau')).toHaveCount(5);
        await expect(fenetre(page).locator('.tc-critere, [data-sans-niveau], [data-rien], select')).toHaveCount(0);
        await cibleTactile(fenetre(page).locator('button, .tc-niveau, textarea'), 'La fenêtre d\'une case');
        await aucunMotInterdit(page, 'La fenêtre d\'une case');
        await fenetre(page).locator('[data-tc="inscrire-simple"]').click();
        await expect(fenetre(page).locator('.tc-alerte')).toContainText('Choisis un niveau : touche une tuile.');
        expect((await lireBase(page)).inscriptions).toEqual([]);
        await page.keyboard.press('Escape');

        await inscrire(page, 1, 1, '3', 'Bonne analyse.');
        b = await lireBase(page);
        expect(b.inscriptions).toHaveLength(1);
        const aujourdhui = await page.evaluate(() => window.InscriptionsCibles.dateDuJour());
        expect(b.inscriptions[0]).toMatchObject({ type: 'inscription', da: ADA, cibleId: ensemble.cibles[0].id, niveau: '3',
            productionId: null, noteBreve: 'Bonne analyse.', date: aujourdhui, criteres: [] });
        await expect(noteCible(page, 1)).toContainText('En attente');
        await inscrire(page, 1, 2, '4');
        await inscrire(page, 1, 3, '4');
        await expect(noteCible(page, 1)).toHaveText(/^91,7\s%$/);   // (75 + 100 + 100) / 3

        // 4. Corriger une erreur : la dernière inscription, « Annuler » ; elle reste au stock, barrée.
        await caseCible(page, 1, 3).click();
        await expect(fenetre(page).locator('.tc-derniere-hote .tc-entree')).toHaveCount(1);
        await expect(fenetre(page).locator('.tc-derniere-hote .tc-entree-niveau')).toHaveText('4 · Avancé');
        await cibleTactile(fenetre(page).locator('button'), 'La fenêtre, la dernière inscription');
        await fenetre(page).locator('[data-tc="annuler"]').click();
        await cibleTactile(page.locator('#overlay-ui-dialogue button, #ui-dialogue-saisie'), 'La question « Annuler cette inscription »');
        await page.locator('#ui-dialogue-saisie').fill('Erreur de saisie.');
        await page.locator('#overlay-ui-dialogue .btn-supprimer').click();
        await expect(fenetre(page).locator('.tc-annulee-simple')).toHaveText('Inscription annulée. Rien ne s’efface : elle reste, barrée, dans l’historique de la vue étendue.');
        b = await lireBase(page);
        expect(b.inscriptions).toHaveLength(4);   // trois inscriptions et une annulation : rien n'est effacé
        expect(b.inscriptions[3]).toMatchObject({ type: 'annulation', inscriptionId: b.inscriptions[2].id, raison: 'Erreur de saisie.' });
        await page.keyboard.press('Escape');
        await expect(noteCible(page, 1)).toContainText('En attente');
        await expect(noteCible(page, 1)).toContainText('Rédiger une dissertation');

        // 5. La note quitte « En attente ».
        await inscrire(page, 1, 3, '2');
        await expect(noteCible(page, 1)).toHaveText(/^75\s%$/);   // (75 + 100 + 50) / 3

        // La note finale : le même moteur ; une note qui attend nomme ses cibles, jamais 0.
        await allerA(page, 'note');
        const rangees = ecran(page, 'note').locator('.vs-notes tbody tr');
        await expect(rangees).toHaveCount(4);
        await expect(rangees.nth(0).locator('.vs-note-valeur')).toHaveText('75');
        await expect(rangees.nth(1).locator('.vs-note-valeur')).toHaveText('–');
        await expect(rangees.nth(1).locator('.vs-note-detail')).toHaveText(`En attente : ${CIBLES.join(', ')}`);
        await aucunMotInterdit(page, 'Note finale');
        await aucunCib(page, 'Note finale');

        // 6. L'export : la note d'Ada ; une note en attente n'est jamais un 0.
        const [telechargement] = await Promise.all([page.waitForEvent('download'),
            ecran(page, 'note').locator('[data-action="exporterSyntheseResultatsCSV"]').click()]);
        const csv = readFileSync(await telechargement.path(), 'utf8');
        // Les champs d'une ligne du CSV (virgules hors guillemets).
        const champs = (ligne) => (ligne.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, ''));
        const lignes = csv.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean).map(champs);
        const colonne = lignes[0].indexOf('Note finale (arrondie au dixième)');
        const statut = lignes[0].indexOf('Statut');
        const de = (da) => lignes.find((l) => l[0] === da);
        expect(colonne).toBeGreaterThan(0);
        expect(de(ADA)[colonne]).toBe('75');
        expect(de(BOREAL)[colonne]).toBe('');   // pas de note : la case reste vide, jamais 0
        expect(de(BOREAL)[statut]).toMatch(/^non constructible – Pas encore de note : les cibles « Analyser un texte », « Structurer un propos », « Rédiger une dissertation » sont sans donnée\./);
        expect(lignes.map((l) => l[lignes[0].indexOf('Pratique (code)')]).slice(1)).toEqual(['STD', 'STD', 'STD', 'STD']);   // le sigle affiché, jamais « CIB »
        expect(csv).not.toMatch(/\bCIB\b/);
        expect(erreurs).toEqual([]);
    });

    test('le réglage des cibles : ajouter, renommer, retirer ; une cible inscrite pose la question de l\'assistant ; rien ne s\'efface', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirParStandards(page, 'Analyser\nStructurer');
        await allerA(page, 'resultats');
        await inscrire(page, 1, 1, '3');
        const avant = await lireBase(page);
        const [a, s] = avant.ensembles[0].cibles;

        // Renommer, ajouter : chaque cible gardée l'est entière ; la neuve prend le poids commun.
        await regler(page, 'cibles');
        await expect(page.locator('#vs-bloc-cibles .vs-cible-nom')).toHaveCount(2);
        await page.locator('#vs-bloc-cibles .vs-cible-nom').nth(1).fill('Structurer un propos');
        await page.locator('#vs-bloc-cibles [data-action="VueSimple.cibleGeste"][data-param="ajouter"]').click();
        await page.locator('#vs-bloc-cibles .vs-cible-nom').nth(2).fill('Rédiger');
        await aucunMotInterdit(page, 'Pratique, le réglage des cibles');
        await cibleTactile(ecran(page, 'pratique').locator('button, input'), 'Le réglage des cibles');
        await enregistrerLeReglage(page, 'Cibles enregistrées.');
        let b = await lireBase(page);
        expect(b.ensembles).toHaveLength(1);
        expect(b.ensembles[0].cibles.map((c) => [c.id, c.etiquette, c.poids])).toEqual([[a.id, 'Analyser', 1], [s.id, 'Structurer un propos', 1], [expect.any(String), 'Rédiger', 1]]);

        // Les refus : dits, rien n'est écrit.
        await regler(page, 'cibles');
        await page.locator('#vs-bloc-cibles .vs-cible-nom').nth(2).fill('analyser');
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('Deux cibles portent le même nom.');
        await page.locator('#vs-bloc-cibles .vs-cible-nom').nth(2).fill('   ');
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await expect(page.locator('#vs-reglage-retour .vs-erreur')).toHaveText('Chaque ligne nomme une cible : une ligne est vide.');
        await page.locator('#vs-bloc-cibles .vs-cible-nom').nth(2).fill('Rédiger');
        expect((await lireBase(page)).ensembles).toEqual(b.ensembles);

        // Retirer la cible inscrite : la question de l'assistant. « Annuler » : rien n'est écrit, le réglage reste ouvert.
        await page.locator('#vs-bloc-cibles [data-action="VueSimple.cibleGeste"][data-param="retirer"]').first().click();
        await expect(page.locator('#vs-bloc-cibles .vs-cible-nom')).toHaveCount(2);
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        const question = page.locator('#overlay-ui-dialogue');
        await expect(question).toContainText('Retirer une cible');
        await expect(question).toContainText('Tu retires une cible qui porte des inscriptions.');
        await expect(question).toContainText('« Analyser » : 1 niveau inscrit pour 1 étudiant·e');
        await expect(question).toContainText('Ses inscriptions restent enregistrées, mais cette cible ne sera plus montrée au tableau.');
        await cibleTactile(question.locator('button'), 'La question du retrait');
        await question.locator('.btn-neutre').click();
        await expect(question).toHaveCount(0);
        expect((await lireBase(page)).ensembles).toEqual(b.ensembles);
        await expect(page.locator('[data-action="VueSimple.enregistrerReglage"]')).toBeVisible();

        // « Retirer quand même » : la cible quitte l'ensemble, ses inscriptions restent au stock.
        await page.locator('[data-action="VueSimple.enregistrerReglage"]').click();
        await question.locator('.btn-supprimer').click();
        await expect(ecran(page, 'pratique').locator('.vs-succes')).toHaveText('Cibles enregistrées.');
        b = await lireBase(page);
        expect(b.ensembles[0].cibles.map((c) => c.etiquette)).toEqual(['Structurer un propos', 'Rédiger']);
        expect(b.inscriptions).toEqual(avant.inscriptions);
        await allerA(page, 'resultats');
        await expect(page.locator('#vs-tableau-hote .tc-case')).toHaveCount(8);
        expect(erreurs).toEqual([]);
    });

    test('enrichie en vue étendue, rouverte en vue simple : poids, cible terminale, second seuil, remarque — tout se lit, rien n\'est réécrit', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirParStandards(page, 'A\nB\nC');
        // SEMÉ — ce que la vue étendue aurait réglé (l'assistant, la fiche de la pratique, l'inscription d'une remarque) :
        // poids 2-1-1, un critère sur A, C terminale, le second seuil (60, plafond 55) ; puis des inscriptions.
        await page.evaluate(async ({ ada, boreal }) => {
            const p = window.db.getSync(window.cle('pratiquesConfigurables'), [])[0];
            const e = window.EnsemblesCibles.lireParId(p.configuration.ensembleCiblesId);
            const [a, b, c] = e.cibles;
            await window.EnsemblesCibles.enregistrer({ id: e.id, coursId: e.coursId, cibles: [
                Object.assign({}, a, { poids: 2, criteres: [{ id: 'k1', texte: 'Cite le texte', essentiel: true }] }),
                Object.assign({}, b, { poids: 1 }), Object.assign({}, c, { poids: 1, terminale: true })] });
            await window.modifierEtAnnoncer(window.cle('pratiquesConfigurables'), (l) => l.map((x) => (x.id === p.id
                ? Object.assign({}, x, { configuration: Object.assign({}, x.configuration, { doubleSeuil: { actif: true, seuil: 60, plafond: 55 } }) }) : x)), []);
            const s = (da, cibleId, niveau, noteBreve) => ({ da, ensembleId: e.id, cibleId, niveau, echelleId: p.configuration.echelleId,
                date: '2026-11-20', productionId: null, noteBreve: noteBreve || '', criteres: [] });
            const r = await window.InscriptionsCibles.inscrire([s(ada, a.id, '4'), s(ada, b.id, '4'), s(ada, c.id, '1'),
                s(boreal, a.id, '4'), s(boreal, b.id, '1'), s(boreal, c.id, '4'), s('9990003', a.id, null, 'Remarque seule.')], {});
            if (!r.ok) throw new Error('inscriptions semées refusées');
            await window.db.flush();
        }, { ada: ADA, boreal: BOREAL });
        await redemarrerLaVue(page);
        const avant = await empreinte(page);

        await allerA(page, 'pratique');
        await expect(ecran(page, 'pratique').locator('#vs-bloc-cibles')).toContainText('Les poids de tes cibles ont été réglés en vue étendue : ils restent tels quels.');
        await expect(ecran(page, 'pratique').locator('#vs-bloc-note')).toContainText('Un second seuil, réglé en vue étendue, peut plafonner la note.');
        await aucunMotInterdit(page, 'Pratique, enrichie');
        await allerA(page, 'resultats');
        await expect(noteCible(page, 1)).toHaveText(/^55\s%\s*plafonnée$/);   // (2 × 100 + 100 + 25) / 4 = 81,25, plafonnée : C terminale à 25 < 60
        await expect(noteCible(page, 2)).toHaveText(/^81,3\s%$/);              // (2 × 100 + 25 + 100) / 4 = 81,25 → 81,3 (#1076) : les poids comptent
        await expect(caseCible(page, 3, 1)).toHaveClass(/tc-case--remarques/);  // une case qui ne porte qu'une remarque le montre
        await caseCible(page, 3, 1).click();
        await expect(fenetre(page).locator('.tc-derniere-hote .tc-entree-niveau')).toHaveText('Remarque, sans niveau');
        await expect(fenetre(page).locator('.tc-derniere-hote .tc-entree-note')).toHaveText('Remarque seule.');
        await aucunMotInterdit(page, 'La fenêtre d\'une case, enrichie');
        await page.keyboard.press('Escape');
        await allerA(page, 'note');
        const rangees = ecran(page, 'note').locator('.vs-notes tbody tr');
        await expect(rangees.nth(0).locator('.vs-note-valeur')).toHaveText('55');
        await expect(rangees.nth(0).locator('.vs-note-detail')).toHaveText('plafonnée');
        await expect(rangees.nth(1).locator('.vs-note-valeur')).toHaveText('81,3');
        await basculer(page, 'etendue');
        await basculer(page, 'simple');
        expect(differences(avant, await empreinte(page))).toEqual([]);   // lire, basculer, revenir : rien n'est écrit

        // Ajouter une cible en vue simple : les poids réglés ne bougent pas, la terminale et le critère restent.
        await regler(page, 'cibles');
        await page.locator('#vs-bloc-cibles [data-action="VueSimple.cibleGeste"][data-param="ajouter"]').click();
        await page.locator('#vs-bloc-cibles .vs-cible-nom').nth(3).fill('D');
        await enregistrerLeReglage(page, 'Cibles enregistrées.');
        const cibles = (await lireBase(page)).ensembles[0].cibles;
        expect(cibles.map((c) => [c.etiquette, c.poids, c.terminale, c.criteres.length])).toEqual([['A', 2, false, 1], ['B', 1, false, 0], ['C', 1, true, 0], ['D', 1, false, 0]]);
        expect(erreurs).toEqual([]);
    });

    test('le stock : une pratique « Par standards » née de l\'ancienne vue simple (famille par sélection) garde ses écrans', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'STD-n-meilleurs');
        // SEMÉ — le nom que l'ancien modèle donnait (avant le 21 nov.) : la famille se lit au type, jamais au nom.
        await page.evaluate(async () => {
            await window.modifierEtAnnoncer(window.cle('pratiquesConfigurables'), (l) => l.map((x) => Object.assign({}, x, { nom: 'Par standards' })), []);
            await window.db.flush();
        });
        await redemarrerLaVue(page);
        const avant = await empreinte(page);
        await allerA(page, 'pratique');
        await expect(ecran(page, 'pratique').locator('#vs-bloc-regle')).toBeVisible();
        await expect(ecran(page, 'pratique').locator('#vs-bloc-cibles')).toHaveCount(0);
        await allerA(page, 'resultats');
        await expect(page.locator('#vs-tableau-hote .tc-case')).toHaveCount(0);
        await expect(ecran(page, 'resultats').locator('[data-action="VueSimple.ouvrirProduction"]').first()).toBeVisible();
        await allerA(page, 'note');
        await allerA(page, 'accueil');
        expect(differences(avant, await empreinte(page))).toEqual([]);
        expect(erreurs).toEqual([]);
    });

    test('« Changer de modèle » : offert tant qu\'aucun niveau n\'est inscrit ; le modèle repris ne double rien', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirParStandards(page, 'Analyser');
        await page.locator('[data-action="VueSimple.changerModele"]').click();
        await expect(page.locator('[data-action="VueSimple.choisirFamille"]')).toHaveCount(3);   // ↻ 29 nov. 2026 : trois familles
        await page.locator('[data-action="VueSimple.choisirFamille"][data-param="alternative"]').click();   // ↻ 29 nov. 2026 : la famille, puis la pratique
    await page.locator('[data-action="VueSimple.choisirModele"][data-param="par-standards"]').click();
        await expect(ecran(page, 'pratique').locator('#vs-bloc-cibles')).toBeVisible();   // reprise, sans redemander les cibles
        let b = await lireBase(page);
        expect([b.pratiques.length, b.ensembles.length]).toEqual([1, 1]);
        await allerA(page, 'resultats');
        await inscrire(page, 1, 1, '2');
        await allerA(page, 'pratique');
        await expect(page.locator('[data-action="VueSimple.changerModele"]')).toHaveCount(0);
        expect(erreurs).toEqual([]);
    });
});

/* =====================================================================================================================
   « PAR STANDARDS » TROUVABLE EN VUE SIMPLE (mandat du 22 nov. 2026 ; textes acceptés par Grégoire à 9 h 12). Constat
   sur iPad : un groupe qui a déjà des productions arrive à « Ta pratique » sans moyen de choisir « Par standards », et
   l'accueil ne nomme ni les standards ni les cibles. La garde ne bouge pas : le modèle d'un groupe qui a des productions
   ne change pas. L'écran le dit, et ouvre la porte d'un groupe d'essai. Noms fictifs.
   ===================================================================================================================== */

const PHRASE_FIGEE = 'Ce groupe a déjà des productions ou des résultats : sa pratique de notation ne change plus de famille. Pour essayer une autre famille, crée un groupe d’essai.';   // ↻ amendement 5 (29 nov. 2026)
const LISTE_ESSAI = '9990021, Saule, Sacha\n9990022, Tilleul, Théo';

test.describe('Vue simple · « Par standards » trouvable (mandat du 22 nov. 2026)', () => {
    test('l’accueil nomme les trois modèles, et les cibles comme colonnes du tableau', async ({ page }) => {
        const erreurs = await ouvrir(page);
        const textes = ecran(page, 'accueil').locator('.vs-etape-texte');
        // ↻ 29 nov. 2026 (texte 3, accepté par Grégoire) : la carte 2 nomme les trois FAMILLES, plus les trois modèles.
        await expect(textes.nth(1)).toHaveText('Choisis comment ta note se construit : par cumul, par objectifs et seuils, ou entre les deux. Tu règles ensuite la pratique que tu as choisie.');   // ↻ amendement 4 (29 nov. 2026)
        await expect(textes.nth(2)).toHaveText('Inscris le résultat de chaque production dans un tableau : tes étudiant·es en lignes, tes productions ou tes cibles en colonnes.');   // ↻ lot « points » (29 nov. 2026)
        expect(erreurs).toEqual([]);
    });

    test('un groupe sans production : « Changer de modèle », et pas la phrase', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'STD-n-meilleurs');
        await expect(page.locator('[data-action="VueSimple.changerModele"]')).toHaveCount(1);
        await expect(ecran(page, 'pratique').locator('[data-vs-pratique="figee"]')).toHaveCount(0);
        expect(erreurs).toEqual([]);
    });

    test('un groupe qui a une production : la phrase sous « Modèle », « Nouveau groupe » mène à la classe, puis à « Par standards » et à ses cibles', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'STD-n-meilleurs');
        await allerA(page, 'resultats');
        await ajouterProduction(page, 'Essai fictif', '2026-11-20');

        // 1. « Ta pratique » : plus de « Changer de modèle » ; la phrase, juste sous la ligne « Modèle », et le bouton.
        await allerA(page, 'pratique');
        const pratique = ecran(page, 'pratique');
        await expect(page.locator('[data-action="VueSimple.changerModele"]')).toHaveCount(0);
        const fige = pratique.locator('[data-vs-pratique="figee"]');
        await expect(fige.locator('.vs-note')).toHaveText(PHRASE_FIGEE);
        expect(await fige.evaluate((n) => n.previousElementSibling && n.previousElementSibling.textContent.trim().startsWith('Famille'))).toBe(true);   // ↻ amendement 4 (29 nov. 2026) : le libellé « Famille »
        await expect(fige.locator('[data-action="VueSimple.nouveauGroupe"]')).toHaveText('Nouveau groupe');

        // 2. « Nouveau groupe » : l'écran Classe, son formulaire de création ouvert.
        await fige.locator('[data-action="VueSimple.nouveauGroupe"]').click();
        await expect(page.locator('#section-simple-classe')).toBeVisible();
        await expect(page.locator('#vs-liste')).toBeVisible();
        await expect(ecran(page, 'classe').locator('[data-action="VueSimple.annulerNouveauGroupe"]')).toBeVisible();

        // 3. La même liste : personne n'est inscrit deux fois le même trimestre, le groupe ne naît pas (règle de la vue étendue).
        await page.fill('#vs-liste', LISTE);
        await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
        await expect(ecran(page, 'classe').locator('.vs-erreur')).toHaveText('Toutes ces personnes sont déjà inscrites ce trimestre : le groupe n’a pas été créé. Pour essayer une pratique de notation, utilise « Créer un groupe d’essai ».');

        // 4. D'autres noms : le groupe d'essai naît, devient le groupe actif, et « Ta pratique » offre les trois cartes.
        await page.fill('#vs-liste', LISTE_ESSAI);
        await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
        await expect(ecran(page, 'classe').locator('.vs-succes')).toHaveText('Classe créée : 2 étudiant·es.');
        await ecran(page, 'classe').locator('[data-action="VueSimple.aller"][data-param="pratique"]').click();
        await expect(pratique.locator('[data-action="VueSimple.choisirFamille"]')).toHaveCount(3);   // ↻ 29 nov. 2026 : trois familles
        await expect(pratique.locator('[data-vs-pratique="figee"]')).toHaveCount(0);

        // 5. « Par standards » : le champ des cibles.
        await pratique.locator('[data-action="VueSimple.choisirFamille"][data-param="alternative"]').click();   // ↻ 29 nov. 2026 : la famille, puis la pratique
    await pratique.locator('[data-action="VueSimple.choisirModele"][data-param="par-standards"]').click();
        await expect(page.locator('#vs-cibles-lignes')).toBeVisible();
        await expect(page.locator('label[for="vs-cibles-lignes"]')).toHaveText('Tes cibles, une par ligne');
        expect(erreurs).toEqual([]);
    });

    test('« Par standards » avec un niveau inscrit : la même phrase, là où « Changer de modèle » disparaît', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirParStandards(page, 'Analyser');
        await expect(ecran(page, 'pratique').locator('[data-vs-pratique="figee"]')).toHaveCount(0);
        await allerA(page, 'resultats');
        await inscrire(page, 1, 1, '2');
        await allerA(page, 'pratique');
        await expect(page.locator('[data-action="VueSimple.changerModele"]')).toHaveCount(0);
        await expect(ecran(page, 'pratique').locator('[data-vs-pratique="figee"] .vs-note')).toHaveText(PHRASE_FIGEE);
        expect(erreurs).toEqual([]);
    });
});

/* =====================================================================================================================
   « CRÉER UN GROUPE D'ESSAI » (décision de Grégoire, 22 nov. 2026, 9 h 39). La règle reste : une personne n'est inscrite
   qu'une fois par trimestre. La sortie : un groupe de quatre personnes fictives (DA « ESSAI-<série>-<rang> »), sans rien
   coller, qui ne touche aucun groupe existant et se retire comme tout groupe. Noms fictifs.
   ===================================================================================================================== */

/** Ce qui appartient aux groupes existants : leurs étudiant·es, leurs productions, leurs résultats, leur pratique. */
const sonEmpreinte = (page, coursIds) => page.evaluate((ids) => {
    const g = (k) => window.db.getSync(window.cle(k), []) || [];
    return JSON.stringify({
        eleves: g('groupeEtudiants').filter((e) => ids.includes(e.coursId)),
        productions: g('productions').filter((p) => ids.includes(p.coursId)),
        evaluations: g('evaluationsSauvegardees'),
        groupes: g('groupesCours').filter((x) => ids.includes(x.coursId)).map((x) => ({ id: x.id, pratiqueId: x.pratiqueId })),
        pratiques: g('pratiquesConfigurables')
    });
}, coursIds);

const DA_ESSAI = (serie) => [1, 2, 3, 4].map((i) => `ESSAI-${serie}-0${i}`);

test.describe('Vue simple · « Créer un groupe d\'essai » (décision du 22 nov. 2026)', () => {
    test('depuis « Ta pratique » figée : le bouton à côté de la liste, quatre personnes fictives, puis « Choisir ma pratique » ; le second groupe d\'essai ne heurte pas le premier', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirLeModele(page, 'STD-n-meilleurs');
        await allerA(page, 'resultats');
        await ajouterProduction(page, 'Essai fictif', '2026-11-20');
        await caseTn(page, 1, 1).focus();
        await page.keyboard.press('m');
        await expect(caseTn(page, 1, 1)).toHaveText('M');
        const premier = await page.evaluate(() => window.db.getSync(window.cle('groupesCours'), [])[0].coursId);
        const avant = await sonEmpreinte(page, [premier]);

        // 1. « Ta pratique » → « Nouveau groupe » → Classe : la liste, et « Créer un groupe d'essai » à côté, avec son aide.
        await allerA(page, 'pratique');
        await ecran(page, 'pratique').locator('[data-vs-pratique="figee"] [data-action="VueSimple.nouveauGroupe"]').click();
        const classe = ecran(page, 'classe');
        await expect(page.locator('#vs-liste')).toBeVisible();
        const essai = classe.locator('[data-vs-classe="essai"]');
        await expect(essai.locator('[data-action="VueSimple.creerGroupeEssai"]')).toHaveText('Créer un groupe d’essai');
        await expect(essai.locator('.vs-note')).toHaveText('Pour essayer une pratique de notation sans toucher à tes groupes : un groupe de quatre personnes fictives, rien à coller.');

        // 2. Le bouton : l'avis, le groupe actif, ses quatre personnes, « Choisir ma pratique ».
        await essai.locator('[data-action="VueSimple.creerGroupeEssai"]').click();
        await expect(classe.locator('.vs-succes')).toHaveText('Groupe d’essai créé, avec 4 personnes fictives.');
        await expect(classe.locator('.vs-intro').first()).toHaveText('Cours d’essai · groupe 1 · 4 étudiant·es');
        await expect(classe.locator('.vs-table tbody td:first-child')).toHaveText(DA_ESSAI(1));
        expect(await sonEmpreinte(page, [premier])).toBe(avant);   // rien du premier groupe n'a bougé
        await classe.locator('[data-action="VueSimple.aller"][data-param="pratique"]').click();
        await expect(ecran(page, 'pratique').locator('[data-action="VueSimple.choisirFamille"]')).toHaveCount(3);   // ↻ 29 nov. 2026 : trois familles

        // 3. Un second groupe d'essai : « Cours d'essai 2 », une autre série de DA ; personne n'est refusé.
        await allerA(page, 'classe');
        await classe.locator('[data-action="VueSimple.nouveauGroupe"]').click();
        await classe.locator('[data-action="VueSimple.creerGroupeEssai"]').click();
        await expect(classe.locator('.vs-succes')).toHaveText('Groupe d’essai créé, avec 4 personnes fictives.');
        await expect(classe.locator('.vs-intro').first()).toHaveText('Cours d’essai 2 · groupe 1 · 4 étudiant·es');
        await expect(classe.locator('.vs-table tbody td:first-child')).toHaveText(DA_ESSAI(2));
        expect(await groupesEnBase(page)).toEqual([
            { cours: 'Mon cours', das: ['9990001', '9990002', '9990003', '9990004'] },
            { cours: 'Cours d’essai', das: DA_ESSAI(1) },
            { cours: 'Cours d’essai 2', das: DA_ESSAI(2) }
        ]);
        expect(await sonEmpreinte(page, [premier])).toBe(avant);

        // 4. Il se retire comme tout groupe (aucun résultat) ; le premier reste intact.
        await classe.locator('[data-action="VueSimple.retirerGroupe"]').click();
        await classe.locator('.vs-question [data-action="VueSimple.retirerGroupe"]').click();
        await expect(classe.locator('.vs-succes')).toHaveText('Groupe retiré.');
        expect((await groupesEnBase(page)).map((g) => g.cours)).toEqual(['Mon cours', 'Cours d’essai']);
        expect(await sonEmpreinte(page, [premier])).toBe(avant);
        expect(erreurs).toEqual([]);
    });

    test('à la création d\'une première classe, pas de bouton ; pendant la démonstration, ni à « Classe » ni sur « Ta pratique »', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await ecran(page, 'accueil').locator('[data-param="classe"]').click();
        await expect(page.locator('#vs-liste')).toBeVisible();
        await expect(ecran(page, 'classe').locator('[data-action="VueSimple.creerGroupeEssai"]')).toHaveCount(0);
        await page.fill('#vs-liste', LISTE);
        await ecran(page, 'classe').locator('[data-action="VueSimple.creerClasse"]').click();
        await choisirLeModele(page, 'STD-n-meilleurs');
        await allerA(page, 'resultats');
        await ajouterProduction(page, 'Essai fictif', '2026-11-20');
        // La démonstration simulée : la seule chose que lisent les gardes (`estEnModeDemo`).
        await page.evaluate(() => { window.estEnModeDemo = () => true; });
        await allerA(page, 'pratique');
        await expect(ecran(page, 'pratique').locator('[data-vs-pratique="figee"] .vs-note')).toBeVisible();
        await expect(ecran(page, 'pratique').locator('[data-action="VueSimple.nouveauGroupe"]')).toHaveCount(0);
        await page.evaluate(() => window.VueSimple.nouveauGroupe());
        await expect(page.locator('#vs-liste')).toBeVisible();
        await expect(ecran(page, 'classe').locator('[data-action="VueSimple.creerGroupeEssai"]')).toHaveCount(0);
        const n = await page.evaluate(async () => { await window.VueSimple.creerGroupeEssai(); return window.db.getSync(window.cle('groupesCours'), []).length; });
        expect(n).toBe(1);   // l'action appelée directement ne crée rien
        expect(erreurs).toEqual([]);
    });
});

/* =====================================================================================================================
   LES CRITÈRES D'UNE CIBLE EN VUE SIMPLE (décision de Grégoire, 22 nov. 2026, 9 h 14 ; elle remplace, pour les critères,
   celle du 21 nov. à 14 h 20). En option : la création ne change pas. Une seule source, l'ensemble de cibles de la vue
   étendue. Les coches ne décident de rien. Retirer un critère ne touche aucune inscription. Noms fictifs.
   ===================================================================================================================== */

const lireEnsemble = (page) => page.evaluate(() => (window.db.getSync(window.cle('ensemblesCibles'), []) || [])[0]);
const lireInscriptions = (page) => page.evaluate(() => (window.db.getSync(window.cle('inscriptionsCibles'), []) || []).filter((e) => e && e.type !== 'annulation'));
const cibleLue = (page, i) => ecran(page, 'pratique').locator('.vs-cible-lue').nth(i);

test.describe('Vue simple · les critères d\'une cible (décision du 22 nov. 2026)', () => {
    test('ajouter des critères sous une cible : « + Ajouter un critère », une ligne par critère, « Critère essentiel » ; puis renommer et retirer', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirParStandards(page, 'Analyser un texte\nStructurer un propos');

        // 1. Lues : chaque cible a son bouton, aucune n'a de critère ; la ligne de la vue étendue reste.
        await expect(ecran(page, 'pratique').locator('[data-action="VueSimple.ajouterCritere"]')).toHaveText(['+ Ajouter un critère', '+ Ajouter un critère']);
        await expect(ecran(page, 'pratique').locator('.vs-criteres-lus')).toHaveCount(0);
        await expect(ecran(page, 'pratique').locator('#vs-bloc-cibles')).toContainText('Les énoncés, les poids, les cibles terminales et les cibles essentielles se règlent en vue étendue.');

        // 2. Sous la première : le réglage s'ouvre sur une ligne de critère neuve, le curseur dedans ; l'aide B3 se lit.
        await cibleLue(page, 0).locator('[data-action="VueSimple.ajouterCritere"]').click();
        const bloc = ecran(page, 'pratique').locator('#vs-bloc-cibles');
        await expect(bloc).toContainText('Les critères essentiels sont ceux sans lesquels une cible n’est pas acquise.');
        const criteres1 = bloc.locator('.vs-criteres').nth(0);
        await expect(criteres1.locator('.vs-libelle')).toHaveText('Critères, un par ligne');
        await expect(criteres1.locator('.vs-critere-texte')).toBeFocused();
        await page.keyboard.type('Cite le texte');
        await criteres1.locator('.vs-critere-essentiel').click();
        await criteres1.locator('[data-action="VueSimple.critereGeste"][data-param="ajouter"]').click();
        await expect(criteres1.locator('.vs-critere-texte').nth(1)).toBeFocused();
        await page.keyboard.type('Explique le procédé');
        await bloc.locator('.vs-criteres').nth(1).locator('[data-action="VueSimple.critereGeste"][data-param="ajouter"]').click();
        await page.keyboard.type('Annonce le plan');
        await enregistrerLeReglage(page, 'Cibles enregistrées.');

        // 3. Lus sous chaque cible ; écrits dans l'ensemble de la vue étendue, chacun avec son identité.
        await expect(cibleLue(page, 0).locator('.vs-criteres-lus li')).toHaveText(['Cite le texte Critère essentiel', 'Explique le procédé']);
        await expect(cibleLue(page, 1).locator('.vs-criteres-lus li')).toHaveText(['Annonce le plan']);
        let e = await lireEnsemble(page);
        expect(e.cibles.map((c) => c.criteres.map((k) => [k.texte, k.essentiel]))).toEqual([[['Cite le texte', true], ['Explique le procédé', false]], [['Annonce le plan', false]]]);
        const ids = e.cibles[0].criteres.map((k) => k.id);
        expect(ids.every(Boolean) && ids[0] !== ids[1]).toBe(true);

        // 4. Renommer le second, retirer le premier : l'identité du renommé reste.
        await regler(page, 'cibles');
        await bloc.locator('.vs-criteres').nth(0).locator('.vs-critere-texte').nth(1).fill('Explique le procédé et son effet');
        await bloc.locator('.vs-criteres').nth(0).locator('[data-action="VueSimple.critereGeste"][data-param="retirer"]').first().click();
        await enregistrerLeReglage(page, 'Cibles enregistrées.');
        e = await lireEnsemble(page);
        expect(e.cibles[0].criteres).toEqual([{ id: ids[1], texte: 'Explique le procédé et son effet', essentiel: false }]);
        expect(erreurs).toEqual([]);
    });

    test('inscrire un niveau : les critères de la cible se cochent, rien n\'est calculé ; une cible sans critère n\'en montre aucun', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirParStandards(page, 'Analyser un texte\nStructurer un propos');
        await cibleLue(page, 0).locator('[data-action="VueSimple.ajouterCritere"]').click();
        await page.keyboard.type('Cite le texte');
        await ecran(page, 'pratique').locator('.vs-criteres').nth(0).locator('[data-param="ajouter"]').click();
        await page.keyboard.type('Explique le procédé');
        await enregistrerLeReglage(page, 'Cibles enregistrées.');

        await allerA(page, 'resultats');
        await caseCible(page, 1, 1).click();
        await expect(fenetre(page)).toBeVisible();
        await expect(fenetre(page).locator('.tc-critere')).toHaveCount(2);
        await expect(fenetre(page).locator('.tc-critere').first().locator('.tc-coche')).toHaveText(['Respecté', 'Non respecté']);
        await fenetre(page).locator('.tc-critere').first().locator('.tc-coche--oui').click();
        await fenetre(page).locator('.tc-niveau:has(input[value="2"])').click();
        await fenetre(page).locator('[data-tc="inscrire-simple"]').click();
        await expect(fenetre(page)).toHaveCount(0);
        const [i] = await lireInscriptions(page);
        expect([i.niveau, i.criteres.map((k) => [k.texte, k.respecte])]).toEqual(['2', [['Cite le texte', true], ['Explique le procédé', null]]]);

        // La dernière inscription montre ses critères ; la cible sans critère n'a pas de section « Critères ».
        await caseCible(page, 1, 1).click();
        await expect(fenetre(page).locator('.tc-derniere-hote .tc-entree-critere')).toHaveCount(2);
        await fenetre(page).locator('[data-tc="fermer"]').first().click();
        await caseCible(page, 1, 2).click();
        await expect(fenetre(page).locator('.tc-critere')).toHaveCount(0);
        await expect(fenetre(page).locator('.tc-section-titre', { hasText: /^Critères$/ })).toHaveCount(0);
        expect(erreurs).toEqual([]);
    });

    test('des critères réglés en vue étendue se lisent en vue simple, et l\'inverse ; retirer un critère coché ne touche pas l\'inscription', async ({ page }) => {
        const erreurs = await ouvrir(page);
        await collerLaClasse(page);
        await choisirParStandards(page, 'Analyser un texte');
        // La vue étendue écrit par le même écrivain (`EnsemblesCibles.enregistrer`) : énoncé, poids, critères.
        await page.evaluate(async () => {
            const e = window.db.getSync(window.cle('ensemblesCibles'), [])[0];
            const c = Object.assign({}, e.cibles[0], { enonce: 'Énoncé fictif', poids: 3, criteres: [{ id: 'k-et-1', texte: 'Repère les procédés', essentiel: true }, { id: 'k-et-2', texte: 'Cite', essentiel: false }] });
            await window.EnsemblesCibles.enregistrer({ id: e.id, coursId: e.coursId, cibles: [c] }, { geste: 'banc' });
        });
        await allerA(page, 'note');
        await allerA(page, 'pratique');
        await expect(cibleLue(page, 0).locator('.vs-criteres-lus li')).toHaveText(['Repère les procédés Critère essentiel', 'Cite']);

        // Une inscription qui coche le premier critère.
        await allerA(page, 'resultats');
        await caseCible(page, 1, 1).click();
        await fenetre(page).locator('.tc-critere').first().locator('.tc-coche--non').click();
        await fenetre(page).locator('.tc-niveau:has(input[value="1"])').click();
        await fenetre(page).locator('[data-tc="inscrire-simple"]').click();
        await expect(fenetre(page)).toHaveCount(0);
        const avant = JSON.stringify(await lireInscriptions(page));

        // En vue simple : le premier retiré, un critère ajouté. L'énoncé et le poids de la vue étendue restent.
        await regler(page, 'cibles');
        const bloc = ecran(page, 'pratique').locator('#vs-bloc-cibles .vs-criteres').nth(0);
        await bloc.locator('[data-param="retirer"]').first().click();
        await bloc.locator('[data-param="ajouter"]').click();
        await page.keyboard.type('Conclut');
        await enregistrerLeReglage(page, 'Cibles enregistrées.');
        const e = await lireEnsemble(page);
        expect([e.cibles[0].enonce, e.cibles[0].poids]).toEqual(['Énoncé fictif', 3]);
        expect(e.cibles[0].criteres.map((k) => k.texte)).toEqual(['Cite', 'Conclut']);
        // L'inverse : l'éditeur de la vue étendue, posé sur ces cibles puis relu, rend les critères de la vue simple, identités comprises.
        const etendue = await page.evaluate(() => {
            const cibles = window.EnsemblesCibles.normaliserCibles(window.db.getSync(window.cle('ensemblesCibles'), [])[0].cibles);
            const hote = document.createElement('div');
            window.EditeurCibles.poserStandards(hote, cibles);
            return window.EditeurCibles.lireStandards(hote)[0].criteres;
        });
        expect(etendue).toEqual(e.cibles[0].criteres);
        // L'inscription passée garde le critère retiré, son texte et sa coche : rien n'est effacé.
        expect(JSON.stringify(await lireInscriptions(page))).toBe(avant);
        expect(JSON.parse(avant)[0].criteres[0]).toEqual({ id: 'k-et-1', texte: 'Repère les procédés', essentiel: true, respecte: false });
        expect(erreurs).toEqual([]);
    });
});
