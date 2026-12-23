/**
 * SENTINELLE (27 nov. 2026) — TROIS FAMILLES À L'ÉCRAN : PAN, CUMULATIVE, HYBRIDE.
 *
 * Décisions de Grégoire (27 nov. 2026, 14 h 07 à 14 h 21). Affichage seulement, aucun calcul :
 *   - « Sommative » s'appelle « Cumulative » (badge CUM) ; « Par sélection de productions » s'appelle « Hybride »
 *     (badge HYB) ; les PAN gardent leur sigle de pratique (STD, SPE, DEN).
 *   - Le champ `famille` du registre prend trois valeurs : « Cumulative », « Hybride », « PAN ».
 *   - Le code interne ne bouge pas (SOM, STD, SPE, DEN, CIB ; ids `sommative`, `standards`…) : aucune donnée n'est
 *     réécrite ; les classes CSS suivent le code, donc les couleurs ne changent pas.
 *   - Une pratique déjà créée chez quelqu'un garde son nom : on change la SOURCE (les pratiques fournies), pas le STOCK.
 * Rapport : plans de travail/RAPPORT-2026-11-27-familles-cum-hyb.md.
 *
 * VERROUILLÉ ICI :
 *   A. Le registre : code, sigle et famille des cinq pratiques ; son badge.
 *   B. Les producteurs de libellés hors registre : l'assistant, la fiche (bulles, bibliothèque), la vue simple.
 *   C. Les sources : les pratiques fournies portent les nouveaux noms.
 *   D. Aucun écran de js/ ni d'index.html ne dit plus « Par sélection de productions » (commentaires mis à part).
 * BREAK-TESTS : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { RACINE } from './_helpers/bac-suivi.js';

const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const echapperHtml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const db = { getSync: (k, d) => (d !== undefined ? d : null), setSync() {} };
const REG = chargerScript('js/pratiques/pratique-registre.js', { db, cle: (k) => k });
const CINQ = ['sommative', 'standards', 'specifications', 'denotation', 'cibles'];

describe('A · le registre : trois familles, le code ne bouge pas', () => {
    it('les codes INTERNES restent SOM, STD, SPE, DEN, CIB', () => {
        expect(CINQ.map(REG.obtenirCodePratique)).toEqual(['SOM', 'STD', 'SPE', 'DEN', 'CIB']);
    });
    it('les sigles AFFICHÉS : CUM, HYB, puis la pratique pour les PAN', () => {
        expect(CINQ.map(REG.obtenirSiglePratique)).toEqual(['CUM', 'HYB', 'SPE', 'DEN', 'STD']);
        expect(['SOM', 'STD', 'SPE', 'DEN', 'CIB', 'PAN'].map(REG.sigleDuCode)).toEqual(['CUM', 'HYB', 'SPE', 'DEN', 'STD', 'PAN']);
    });
    it('le champ `famille` : Cumulative, Hybride, PAN', () => {
        expect(CINQ.map(REG.obtenirLabelFamillePratique)).toEqual(['Cumulative', 'Hybride', 'PAN', 'PAN', 'PAN']);
        expect(REG.obtenirLabelFamillePratique('pan-standards')).toBe('Hybride');   // un id ancien, normalisé
    });
    it('le badge montre le sigle ; sa classe (donc sa couleur) suit le code interne', () => {
        expect(REG.genererBadgePratiqueHTML('sommative')).toBe('<span class="badge-type-pratique badge-type-som">CUM</span>');
        expect(REG.genererBadgePratiqueHTML('standards')).toBe('<span class="badge-type-pratique badge-type-std">HYB</span>');
        expect(REG.obtenirCouleurPratique('sommative')).toBe('var(--som-orange)');
        expect(REG.obtenirCouleurPratique('standards')).toBe('var(--sel-sarcelle)');
    });
});

describe('B · les libellés hors registre', () => {
    it('l\'assistant : les deux familles, les trois cartes lues de la vue simple, le mode « Deux blocs » au récapitulatif', () => {
        const win = { addEventListener() {}, removeEventListener() {}, echapperHtml };
        chargerScript('js/wizard-pratique-v2.js', { db, cle: (k) => k, echapperHtml, normaliserIdPratique: (t) => t }, win);
        expect(win.TYPE_BADGES.sommative).toMatchObject({ code: 'CUM', classe: 'som', label: 'Cumulative',
            description: 'Ta note finale est le cumul pondéré de toutes tes évaluations, sans reprise. C\'est la méthode habituelle, souvent appelée sommative.' });   // ↻ 28 nov. 2026 (familles par réglages, texte 10)
        expect(win.TYPE_BADGES.standards).toMatchObject({ code: 'HYB', classe: 'sel', label: 'Hybride',
            description: 'Ta note se construit par cumul, mais une note peut être révisée : ta règle retient certaines productions, ou tes étudiant·es ont des jetons de reprise. D\'autres productions peuvent compter d\'office.' });   // ↻ 28 nov. 2026 (texte 11)
        // ↻ 4 déc. 2026 (l'assistant repensé) : les cartes « Cumulative (CUM) » et « Hybride (HYB) » de la voie rapide et
        // son lien sont partis. Les trois cartes de famille se lisent de la vue simple (`VueSimple.MOTS.familles`) : l'assistant
        // n'en réécrit aucun mot (tenu par `sentinelle-assistant-pratique-2026-12-04`, section F).
        expect(win.ETAPES_WIZARD['voie-rapide']).toBeUndefined();
        expect(win.ETAPES_WIZARD['choix-famille'].champs).toEqual([{ id: 'familleChoisie', type: 'cartes-famille' }]);
        const src = lire('js/wizard-pratique-v2.js');
        expect(src).toContain("html += '<h4>Configuration – Hybride</h4>';");
        expect(src).toContain('avant de créer cette pratique hybride. ');
        // Le mode deux blocs ne dit plus « Hybride » dans la famille « Hybride » (texte 12, étendu à l'assistant). ↻ 4 déc.
        // 2026 : la question du mode a quitté l'assistant (les deux blocs se règlent dans la fiche) ; reste le récapitulatif.
        expect(win.ETAPES_WIZARD['config-portfolio']).toBeUndefined();
        expect(src).toContain("'hybride': 'Deux blocs (N meilleures + Obligatoires)'");
        expect(src).not.toContain('Hybride (N meilleures + Obligatoires)');
    });
    it('la fiche : le menu « Type », la légende, l\'encadré, le mode « Deux blocs »', () => {
        const html = lire('index.html');
// ↻ 8 déc. 2026 (décision de Grégoire) : le menu dit le calcul (« Calcul de la note ») ; la note « i » des Pratiques est fondue dans la bulle `cn-pratique-type`, ses lignes sans balises.
        expect(html).toMatch(/<option value="sommative">Tous les résultats comptent, chacun à son poids<\/option>/);
        expect(html).toMatch(/<option value="standards">Une sélection de résultats compte, avec les obligatoires<\/option>/);
        // ↻ 28 nov. 2026 (familles par réglages, textes 4 et 5 de Grégoire).
        const bulles = lire('js/accompagnement-contenu-hover.js').replace(/\\'/g, '\'');
        expect(bulles).toContain('CUM (Cumulative) : toutes les évaluations sommatives comptent, chacune à sa pondération, sans reprise.');
        expect(bulles).toContain('HYB (Hybride) : un cumul où une note peut être révisée, en retenant certaines productions ou en offrant des reprises.');
        expect(html).toContain('<strong>Hybride</strong>&nbsp;: la note retient les résultats');
        // ↻ 29 nov. 2026 (calcul hybride unique) : le menu « Mode de sélection » et son option « Deux blocs » sont partis de
        // la fiche ; les deux blocs y sont deux cartes, chacune avec sa case « Utiliser ce bloc » (maquette du 28 nov.).
        expect(html).not.toContain('id="mat-portfolio-selection"');
        expect(html.match(/<span>Utiliser ce bloc<\/span>/g)).toHaveLength(2);
        expect(html).not.toContain('Hybride (N meilleures + Obligatoires)');
    });
    it('la bibliothèque : noms, résumés et bulles', () => {
        const src = lire('js/pratiques-gestion.js');
        // ↻ 28 nov. 2026 (familles par réglages, textes 6 à 9 de Grégoire) : les résumés ; les bulles CUM et HYB disent le
        // motif et vivent au registre (banc sentinelle-familles-par-reglages-2026-11-28).
        expect(src).toContain("'sommative': { resume: 'Cumul pondéré de toutes les évaluations, sans reprise' }");
        expect(src).toContain("'standards': { resume: 'Un cumul où une note peut être révisée' }");
        const registre = lire('js/pratiques/pratique-registre.js');
        expect(registre).toContain("'tout-compte': 'Cumulative : toutes les évaluations sommatives comptent, sans reprise.',");
        expect(registre).toContain("'retenu': 'Hybride : cette pratique retient certaines productions.',");
    });
    it('la vue simple : le modèle « Hybride » et ses messages', () => {
        const src = lire('js/vue-simple.js');
        // ↻ 28 nov. 2026 (décision de Grégoire, 8 h 40) : le modèle s'appelle « Cumulative par niveaux » (il installe « Toutes
        // les productions », jetons refusés : sa famille déduite est la cumulative).
        // ↻ 29 nov. 2026 (la vue simple aux trois familles) : la carte du modèle a quitté l'écran (on choisit une FAMILLE) ;
        // « Cumulative par niveaux » reste le NOM de la pratique installée, et « Hybride par niveaux » celui de l'hybride
        // (décision de Grégoire, 9 h 58). Le texte de la carte 2 de l'accueil est remplacé (vue-simple-trois-familles.test.js, F).
        // ↻ amendement 4 (29 nov., après l'essai de Grégoire sur l'iPad) : les noms sont « Cumulative » et « Hybride ».
        expect(src).toContain("nomsQuiCumulent: { cumulative: 'Cumulative', hybride: 'Hybride' },");
        expect(src).not.toContain('Choisis un modèle : par standards, par spécifications ou cumulative par niveaux.');
        expect(src).toContain('Le tableau sert aux pratiques par standards, par spécifications et par niveaux (cumulatives ou hybrides).');
    });
});

describe('C · les pratiques fournies (source seulement)', () => {
    it('les gabarits prédéfinis, les noms des pratiques codées', () => {
        // ↻ 28 nov. 2026 (second lot du renommage) : « traditionnelle » → « habituelle ».
        expect(lire('js/pratiques/pratiques-predefines.js')).toMatch(/nom: 'Cumulative habituelle'/);
        expect(lire('js/pratiques/pratiques-predefines.js')).toMatch(/nom: 'Cumulative avec remplacement'/);
        // ↻ release 1.260.0 (27 nov. 2026) : la pratique de la démo s'appelle « Hybride (démo) ». Source seulement : la version
        // du pack reste 21.3, une démo déjà installée garde son ancien nom jusqu'à « Remettre la démo à neuf ».
        expect(lire('js/pack-demo-10.js')).toMatch(/"id": "demo-std-litt",\s*"nom": "Hybride \(démo\)"/);
        expect(lire('js/pratiques/pratique-sommative.js')).toContain('return "Cumulative habituelle";');
        expect(lire('js/pratiques/pratique-pan-standards.js')).toContain('return "Hybride";');
    });
    // ↻ 28 nov. 2026 (second lot du renommage, décision de Grégoire) : RÉÉCRITE, pas retirée. Le 27 nov., elle figeait
    // « Modèle sommatif garde son nom » : renommer le modèle aurait fait « pas intacte » la copie rangée chez Grégoire
    // (iPad, id SOM-litterature, 22 nov.) et rouvert « Supprimer » sur une ligne qui revient. La règle neuve : le modèle
    // s'appelle « Modèle cumulatif », et la garde tient pour intacte la copie à l'ANCIENNE paire nom et description —
    // elle seule : une copie renommée à la main reste modifiée. Le détail au banc sentinelle-modele-fourni-intact.
    it('« Modèle cumulatif » : renommé, et la copie rangée à l\'ancienne paire reste intacte (pas une copie renommée)', () => {
        const win = chargerScript('js/pratiques-bibliotheque.js');
        const modele = win.MODELES_PRATIQUES_PREDEFINIS['SOM-litterature'];
        expect(modele.nom).toBe('Modèle cumulatif');
        expect(modele.description).toBe('Pour débuter avec une pratique cumulative');
        const copie = (extra) => Object.assign(JSON.parse(JSON.stringify(modele)), extra);
        expect(win.estModeleFourniIntact(copie({ nom: 'Modèle sommatif', description: 'Pour débuter avec une pratique sommative' })),
            'l\'ancienne paire').toBe(true);
        expect(win.estModeleFourniIntact(copie({ nom: 'Modèle sommatif' })), 'l\'ancien nom seul').toBe(false);
        expect(win.estModeleFourniIntact(copie({ nom: 'Modèle cumulatif à moi' })), 'un nom à soi').toBe(false);
    });
});

/* ---------------------------------------------------------------- D. Le nom disparaît de l'écran */
function occurrencesHorsCommentaires(f, motif) {
    return lire(f).split('\n').filter(l => !/^\s*(\/\/|\*|\/\*|<!--)/.test(l) && motif.test(l));
}
const PERMISES_1187 = [
    { fichier: 'js/pratiques/construction-attributs.js', ligne: "return 'Sélection de productions';" },
    { fichier: 'js/pratiques/pratiques-exploration.js', ligne: "(sélection de productions, ensembles tout-ou-rien, jugement…)" }
];
describe('D · « Par sélection de productions » ne s\'affiche plus', () => {
    it('aucun fichier chargé par index.html ne l\'écrit hors commentaires (les Nouvelles passées mises à part)', () => {
        const fichiers = [...new Set(lire('index.html').match(/js\/[\w./-]+\.js/g))].concat(['index.html'])
            .filter(f => f !== 'js/changelog-data.js');   // l'historique des versions dit ce qui était vrai
        const vus = {};
        for (const f of fichiers) {
            let lignes;
            try { lignes = occurrencesHorsCommentaires(f, /[Ss]élection de productions/); } catch (e) { continue; }
            if (f === 'index.html') lignes = lignes.filter(l => !/<script src=/.test(l));
            // ↻ #1187 (1.286, tranché le 22 déc. 2026) : « artefacts » devient « productions » dans l'Exploration des
            // pratiques. Deux phrases disent donc « sélection de productions » sans nommer la famille : la valeur
            // « Sélection de productions » de la ligne « Productions » du Comparateur, et la parenthèse de la phrase
            // « La famille de la pratique change ». Elles seules sont permises, mot pour mot (signalé au rapport).
            lignes = lignes.filter(l => !PERMISES_1187.some(p => p.fichier === f && l.includes(p.ligne)));
            if (lignes.length) vus[f] = lignes.map(l => l.trim().slice(0, 120));
        }
        expect(vus).toEqual({});
        // Chaque permission sert : une phrase retirée emporte sa permission.
        for (const p of PERMISES_1187) expect(lire(p.fichier), p.fichier).toContain(p.ligne);
        // Le NOM de la famille, lui, ne revient nulle part, pas même dans ces deux fichiers.
        for (const p of PERMISES_1187) expect(occurrencesHorsCommentaires(p.fichier, /[Pp]ar sélection de productions/)).toEqual([]);
    });
});

/* ================================================================ JOURNAL DES BREAK-TESTS (27 nov. 2026)
 *
 * AVANT tout changement de js/ (registre à SOM/SEL, famille « Sommative »/« PAN ») : ce fichier lancé seul, 9 rouges sur
 * 10 (seul « les codes INTERNES restent » vert, comme voulu).
 *
 * APRÈS (11 essais verts) : chaque mutation posée, le banc relancé, la mutation retirée (sha256 identique à chaque fois).
 *   B1 pratique-registre.js — le sigle de `standards` redevient SEL       → 2 rouges ici (A sigles, A badge), 3 dans la
 *      sentinelle des sigles du 21 nov.
 *   B2 pratique-registre.js — la famille de `standards` redevient « PAN »  → 1 rouge (A famille)
 *   B3 wizard-pratique-v2.js — le mode redit « Hybride (N meilleures… »   → 1 rouge (B assistant)
 *   B4 pratiques-bibliotheque.js — « Modèle sommatif » renommé            → 1 rouge (C « Modèle sommatif » garde son nom)
 *      ↻ 28 nov. 2026 : le test de C est réécrit pour la règle neuve (le renommage est fait) ; son break-test est au journal
 *      de sentinelle-modele-fourni-intact.test.js.
 *   B5 index.html — un titre de l'Aide redit « Par sélection de… »        → 1 rouge (D)
 *   B6 parcours-evaluer.js — la bulle 2 de « Nous faisons » redit SEL     → 1 rouge dans sentinelle-parcours-evaluer-2026-11-09
 *      (la retouche T27 du module d'aide `familles-cum-hyb-2026-11-27.js`).
 */
