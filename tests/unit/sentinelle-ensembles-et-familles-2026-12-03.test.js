/**
 * RETOUCHES DU 3 DÉC. 2026 (décisions de Grégoire) — deux listes de mots.
 *
 * 1. « Ensemble » remplace « forfait » et « bundle » dans ce que les gens lisent. Aucun nom de champ ni de clé ne change :
 *    `configuration.forfaits`, `tableBundles`, `modeleBundle`, `variante: 'bundles'` restent.
 * 2. Les familles n'ont qu'UNE liste de noms, tenue au registre (`nomDeLaFamille`) : « Cumulative », « Hybride », « Par
 *    spécifications », « Dénotation », « Par standards ». La fiche, l'assistant et la chaîne la lisent ; le menu « Type de
 *    pratique » de index.html, écrit en dur, est jugé ici contre elle.
 *
 * Hors de ce banc, et pourquoi : les fichiers des autres sessions (bulles, fenêtres, parcours, orthopédagogie), les Nouvelles
 * déjà publiées, et les noms des pratiques FOURNIES (modèles, démo), qui ne sont pas renommés. La liste de ce qui reste :
 * `plans de travail/TEXTES-2026-12-03-ensembles-et-familles.md`.
 *
 * BREAK-TESTS (4 déc. 2026, arbre restauré ensuite) : « + Ajouter un forfait » remis dans index.html → A rouge ;
 * `'Forfaits flexibles'` remis dans construction-attributs.js → B rouge ; « PAN-Spécifications » remis dans le menu → C rouge ;
 * `nom: 'PAN par standards'` remis au registre → C et D rouges ; `label: 'PAN – Dénotation'` remis dans l'assistant → E rouge.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const db = { getSync: (k, d) => d, setSync: () => true };
const REG = chargerScript('js/pratiques/pratique-registre.js', { db, cle: (k) => k });

const NOMS = { sommative: 'Cumulative', standards: 'Hybride', specifications: 'Par spécifications', denotation: 'Dénotation', cibles: 'Par standards' };
const ANCIEN_MOT = /^(forfaits?|bundles?)$/i;
const ANCIENNE_FAMILLE = /PAN[  \-–—]+(Spécifications|Dénotation|Standards)|PAN par (spécifications|standards)/;

/** Les chaînes d'un fichier JS qui portent une phrase (une espace au moins), hors des lignes de commentaire. */
function phrasesDuCode(fichier) {
    const phrases = [];
    lire(fichier).split('\n').forEach((ligne, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(ligne)) return;
        const code = ligne.replace(/\s\/\/ .*$/, '');
        for (const m of code.matchAll(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g)) {
            if (m[0].includes(' ')) phrases.push({ ou: `${fichier}:${i + 1}`, texte: m[0] });
        }
    });
    return phrases;
}
const motsDe = (texte) => texte.split(/[^A-Za-zÀ-ÿ0-9_-]+/);

// Les fichiers de ce lot où une phrase se lit à l'écran. `js/guides-pedagogiques.js` garde « PAN-Standards (code STD,
// aussi appelée Maîtrise) » : sa prose décrit une notation par niveaux de maîtrise, aucun des cinq noms ne la dit sans la
// réécrire (laissé, et dit au rapport) ; il est jugé pour « forfait », pas pour les familles.
const FICHIERS_MOTS = ['js/pratiques-gestion.js', 'js/wizard-pratique-v2.js', 'js/codex.js', 'js/guides-pedagogiques.js',
    'js/accompagnement-contenu-terme.js', 'js/pratiques/construction-attributs.js', 'js/pratiques/pratiques-exploration.js',
    'js/pratiques/pratique-pan-specifications.js', 'js/vue-simple.js', 'js/vue-simple-donnees.js', 'js/tableau-notation.js',
    'js/export-pdf.js', 'js/portfolio.js', 'js/evaluation-sauvegarde.js'];
const FICHIERS_FAMILLES = ['js/pratiques-gestion.js', 'js/wizard-pratique-v2.js', 'js/pratiques/pratique-registre.js',
    'js/accompagnement-contenu-terme.js', 'js/pratiques/construction-attributs.js', 'js/pratiques/pratique-pan-specifications.js',
    'js/pratiques.js', 'js/donnees-v2.js', 'js/vue-simple.js', 'js/comparateur-pratiques.js'];

const page = new JSDOM(lire('index.html')).window.document;
page.querySelectorAll('script, style').forEach((e) => e.remove());
const texteDeLaPage = page.body.textContent.replace(/ /g, ' ');

describe('A · « ensemble » remplace « forfait » et « bundle » dans la page', () => {
    it('aucun des deux mots dans le texte de index.html', () => {
        expect(motsDe(texteDeLaPage).filter((m) => ANCIEN_MOT.test(m))).toEqual([]);
    });
    it('la fiche, mot pour mot', () => {
        const fiche = page.getElementById('mat-config-pan-specifications').textContent.replace(/\s+/g, ' ');
        expect(fiche).toContain('Ensembles de productions');
        expect(fiche).toContain('Chaque ensemble réunit les productions requises pour obtenir une note.');
        expect(fiche).toContain('+ Ajouter un ensemble');
        expect(lire('js/pratiques-gestion.js')).toContain('>Aucun ensemble défini</p>');
    });
    it('les champs enregistrés gardent leur nom', () => {
        const fiche = lire('js/pratiques-gestion.js');
        expect(fiche).toContain('configurations[index].configuration.forfaits.push({');
        expect(lire('js/pratiques/pratique-pan-specifications.js')).toContain('Array.isArray(cfg.tableBundles)');
        expect(lire('js/wizard-pratique-v2.js')).toContain("variante: 'bundles'");
    });
});

describe('B · … et dans les phrases du code', () => {
    it.each(FICHIERS_MOTS)('%s', (fichier) => {
        const restes = phrasesDuCode(fichier).filter((p) => motsDe(p.texte).some((m) => ANCIEN_MOT.test(m)));
        expect(restes.map((p) => `${p.ou} ${p.texte}`)).toEqual([]);
    });
});

describe('C · une seule liste de noms de familles : le registre', () => {
    it('les cinq noms', () => {
        for (const [type, nom] of Object.entries(NOMS)) expect(REG.nomDeLaFamille(type), type).toBe(nom);
        expect(REG.nomDeLaFamille('pan-specifications')).toBe('Par spécifications');   // un ancien type se normalise
        expect(REG.nomDeLaFamille('inconnu')).toBe('');
        expect(REG.nomDeLaFamille(null)).toBe('');
    });
    it('les sigles ne changent pas', () => {
        const sigles = Object.keys(NOMS).map((type) => REG.familleDeduiteDeLaPratique({ type }).sigle);
        expect(sigles).toEqual(['CUM', 'HYB', 'SPE', 'DEN', 'STD']);
    });
    // ↻ 8 déc. 2026 (accepté par Grégoire, 21 h 34) : le menu devient « Calcul de la note » et dit le calcul en phrase ;
    // le NOM de la famille reste au badge et à la chaîne (`nomDeLaFamille`), il ne paraît plus dans le menu.
    it('le menu « Calcul de la note » de la fiche dit le calcul, pas le nom de la famille', () => {
        const options = [...page.querySelectorAll('#mat-pratique-type option')].filter((o) => o.value);
        expect(options.map((o) => o.value)).toEqual(Object.keys(NOMS));
        expect(options.map((o) => o.textContent.trim())).toEqual([
            'Tous les résultats comptent, chacun à son poids',
            'Une sélection de résultats compte, avec les obligatoires',
            'Le nombre de tâches acceptables fixe la note',
            'Tu fixes la note à la fin, d\'après les cibles atteintes',
            'Un niveau par cible fixe la note'
        ]);
        for (const o of options) expect(o.textContent.trim(), o.value).not.toBe(REG.nomDeLaFamille(o.value));
        expect(page.querySelector('label[for="mat-pratique-type"]').textContent.trim()).toBe('Calcul de la note');
    });
    it('aucune ancienne forme dans le texte de index.html', () => {
        expect(texteDeLaPage.match(new RegExp(ANCIENNE_FAMILLE.source, 'g')) || []).toEqual([]);
    });
});

describe('D · … et dans les phrases du code', () => {
    it.each(FICHIERS_FAMILLES)('%s', (fichier) => {
        // Une pratique FOURNIE garde son nom (« Par spécifications (démo) » depuis la 1.267.0) : ce n'est pas un nom de famille.
        const restes = phrasesDuCode(fichier).filter((p) => ANCIENNE_FAMILLE.test(p.texte) && !/\(démo\)/.test(p.texte));
        expect(restes.map((p) => `${p.ou} ${p.texte}`)).toEqual([]);
    });
});

describe('E · la fiche et l\'assistant lisent le registre, ils ne réécrivent pas les noms', () => {
    it('la table de la fiche ne porte plus de `nom` écrit', () => {
        const fiche = lire('js/pratiques-gestion.js');
        const table = tranche(fiche, 'const FAMILLES_TAXONOMIQUES = {', 'Object.entries(FAMILLES_TAXONOMIQUES)', { longueurMin: 200 });
        expect(table).not.toMatch(/\bnom: '/);
        expect(fiche).toContain("get: () => (typeof nomDeLaFamille === 'function' ? nomDeLaFamille(type) : '')");
    });
    it('les badges et les cartes de l\'assistant : chaque libellé de famille est lu', () => {
        const win = { addEventListener() {}, removeEventListener() {}, echapperHtml: (t) => String(t) };
        chargerScript('js/wizard-pratique-v2.js', { db, cle: (k) => k, echapperHtml: (t) => String(t), normaliserIdPratique: REG.normaliserIdPratique }, win);
        for (const [type, nom] of Object.entries(NOMS)) expect(win.TYPE_BADGES[type].label, type).toBe(nom);
        // ↻ 4 déc. 2026 (l'assistant repensé) : les cartes de la voie rapide sont parties ; les trois pratiques de
        // l'alternative portent le nom de la liste unique, lu au rendu.
        const cartes = win.ETAPES_WIZARD['choix-alternative'].getChampsDynamiques()[0].options.map((o) => o.label);
        expect(cartes).toEqual([NOMS.specifications, NOMS.cibles, NOMS.denotation]);
        expect(lire('js/wizard-pratique-v2.js')).toContain("label: echapperHtml(_nomFamille(o.value))");
        const source = lire('js/wizard-pratique-v2.js');
        const badges = tranche(source, 'const TYPE_BADGES = {', '\n};', { longueurMin: 200 });
        expect(badges).not.toMatch(/\blabel: '/);
    });
});
