import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { titresDesPagesDansLOrdre, auxLibellesCourts } from './_helpers/titres-longs.js';
import { JSDOM } from 'jsdom';
import { tranche } from './_helpers/tranche.js';

// SENTINELLE — #1152, lot 2d de la refonte de l'Aide (28 oct. 2026) : le Labo, Codex et archives et la Référence disent
// vrai, en moins de mots.
// Audit : plans de travail/audit-aide-2026-10-24/AUDIT-AIDE-2026-10-24.md (verdicts finals) ; remesure du 27 oct.
// (REMESURE-2026-10-27.md, sections Labo, Codex et archives, Référence) ; consigne
// CONSIGNE-LOT-2026-10-28-aide-lot-2d-labo-codex-reference.md (§2, §4).
//
// Ce que le banc confronte, calculé des deux côtés :
//   · les entrées de chaque partie ⟷ la décision, dans l'ordre ; `modelisation` et `criteres`, absorbées, absentes ;
//     `glossaire-statique` intacte au lot 2d, à l'empreinte près, puis partie au lot 3 ;
//   · le texte visible des trois parties ⟷ les mots de l'ancien écran et les affirmations que le dossier a dites fausses ;
//   · chaque libellé cité entre « » dans `codex`, `export-import`, `partage` et `collaboration` ⟷ l'écran, lu dans
//     index.html (hors de l'Aide, attributs compris) et dans js/ ;
//   · les sous-onglets du Labo, le seuil de défi, les six paramètres, la fenêtre du codex, le chemin d'archivage d'un
//     trimestre, les trois dates du calendrier ⟷ le code, LUS, jamais recopiés ici.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');
const html = lire('index.html');
const doc = new JSDOM(html).window.document;

const net = (s) => String(s).replace(/[’‘]/g, '\'').replace(/\s+/g, ' ').trim();
const aide = doc.getElementById('section-aide');
const entree = (id) => doc.getElementById(`accordeon-aide-${id}`);
const texteDe = (id) => net(entree(id).textContent);
const titreDe = (id) => net(entree(id).querySelector('h3').textContent).replace(/^▼ /, '');
const idsDe = (partie) => [...doc.getElementById(`aide-${partie}`).querySelectorAll(':scope > .carte.accordeon')]
    .map((c) => c.id.replace('accordeon-aide-', ''));

// Côté écran : la page sans la section Aide (texte rendu ET source, pour les libellés posés en attribut) et le code de js/
// (apostrophes échappées, entités et échappements \uXXXX ramenés).
const { pageHorsAide, sourceHorsAide } = (() => {
    const d = new JSDOM(html).window.document;
    d.getElementById('section-aide').remove();
    return { pageHorsAide: net(d.body.textContent), sourceHorsAide: net(d.body.innerHTML.replace(/&nbsp;/g, ' ')) };
})();
const fichiersJs = (d) => readdirSync(path.join(racine, d)).flatMap((n) => {
    const r = path.join(d, n);
    return statSync(path.join(racine, r)).isDirectory() ? fichiersJs(r) : (r.endsWith('.js') ? [r] : []);
});
const codeJs = net(fichiersJs('js').map((f) => lire(f)).join('\n')
    .replace(/\\'/g, '\'')
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&eacute;/g, 'é')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16))));
const aLEcran = (libelle) => pageHorsAide.includes(libelle) || sourceHorsAide.includes(libelle) || codeJs.includes(libelle);

// La décision (consigne §2 et demande de relecture du lot) : la vue d'ensemble du Labo en tête, puis les entrées dans l'ordre
// des sous-onglets de js/config.js, chacune à côté de l'écran qui porte son réglage (Outils d'observation : `rai-solo`,
// `grille-depistage` ; Exploration des pratiques : `pan` ; Bilan réflexif : `bilan-reflexif`). Codex et archives et la
// Référence gardent leur ordre.
const PARTIES = {
    // ↻ 23 déc. 2026 (#1237) : `tirage-sort` a suivi la page Animation, de l'Aide du Suivi à celle du Labo, à la place de l'onglet (après Observation).
    // ↻ 1.288, lot D (23 déc. 2026) : `rai-solo` et `grille-depistage` ont suivi la page « Observation », devenue « Dépistage », dans
    // l'Aide du Suivi (sentinelle-aide-2026-10-28-lot-2c-bis en garde l'ordre) ; leurs affirmations restent mesurées ici.
    labo: ['labo', 'tirage-sort', 'pan', 'bilan-reflexif'],
    // ↻ #1152, lot 4 (29 oct. 2026) : `ce-qui-sort`, neuve, après `export-import` (consigne CONSIGNE-LOT-2026-10-28-aide-lot-4-les-trous.md, §1, trou 6).
    // ↻ 1.278 (16 déc. 2026) : `qui-est-responsable`, neuve, après `ce-qui-sort`.
    // ↻ 1.292 (23 déc. 2026) : `sans-reseau`, neuve, après `qui-est-responsable`.
    // ↻ 30 déc. 2026 : `donnees-abri`, neuve, après `codex`.
    'codex-archives': ['codex', 'donnees-abri', 'export-import', 'ce-qui-sort', 'qui-est-responsable', 'sans-reseau', 'partage', 'collaboration'],
    // ↻ #1152, lot 3 (28 oct. 2026) : `glossaire-statique` est partie (consigne du lot 3, §1).
    reference: ['glossaire', 'faq', 'problemes', 'ressources'],
};
const DU_LOT = Object.values(PARTIES).flat();

describe('#1152 lot 2d · la forme des trois parties', () => {
    it('chaque partie a les entrées de la décision, dans cet ordre ; `modelisation` et `criteres` n\'existent plus nulle part', () => {
        for (const [partie, ids] of Object.entries(PARTIES)) expect(idsDe(partie), partie).toEqual(ids);
        expect(html).not.toContain('accordeon-aide-modelisation');
        expect(html).not.toContain('accordeon-aide-criteres');
    });

    // ↻ #1152, lot 3 (28 oct. 2026) : ce lot ne touchait pas `glossaire-statique` (empreinte de sa tranche à `0e8da317` :
    // 55cfac01…07cf8) ; elle est partie au lot 3 (consigne du lot 3, §1), dont le banc vérifie ce qui en a été versé.
    it('`glossaire-statique` est partie au lot 3', () => {
        expect(html).not.toContain('accordeon-aide-glossaire-statique');
    });

    it('les entrées du Labo qui nomment un sous-onglet (« Navigation : Labo → … ») suivent l\'ordre de config.js', () => {
        // ↻ « L'en-tête épuré » (7 nov. 2026) : les onglets sont courts ; l'Aide nomme les pages par leur titre long, dans l'ordre des onglets.
        // ↻ Lot 3 « Les pages sans doublons » (7 nov. 2026) : l'Aide nomme les onglets par leur libellé court.
        const onglets = titresDesPagesDansLOrdre(lire('js', 'config.js'), 'labo').map(auxLibellesCourts);
        expect(onglets).toHaveLength(3);   // ↻ 1er janv. 2027 : Cheminement parti dans Suivi ; ↻ 27 déc. 2026 : Animation devient un onglet principal ; ↻ 23 déc. 2026 : Animation à la place de Modélisation, Rythme parti dans Évaluation ; ↻ 1.288, lot D : Observation partie dans Suivi
        const rangs = idsDe('labo').map((id) => texteDe(id).match(/Navigation : Labo › (.+?)(?:,|$| [A-ZÀ-Ý«])/))
            .filter(Boolean)
            .map((m) => onglets.findIndex((o) => m[1].startsWith(o)));
        expect(rangs).toHaveLength(2);     // ↻ 27 déc. 2026 : l'entrée de l'Animation dit « Navigation : Animation » ; ↻ 23 déc. 2026 : plus l'entrée de l'Animation ; ↻ 1.288, lot D : moins les deux entrées de l'Observation, passées dans l'Aide du Suivi
        expect(rangs).not.toContain(-1);
        expect(rangs).toEqual([...rangs].sort((x, y) => x - y));
    });

    it('aucune entrée des trois parties ne parle de l\'ancien écran ni ne redit ce que le dossier a dit faux', () => {
        const interdits = /sidebar|barre latérale|dropdown|Enregistrer les réglages|4 niveaux IDME|préservé à jamais|une seule zone de dépôt|Régénérer|glisser-déposer|Google Forms|LICENSE\.md|Tu dois utiliser cette même grille|même grille pour toutes tes évaluations|export de configuration|en développement/i;
        const fautives = DU_LOT.map((id) => [id, texteDe(id)])
            .filter(([, t]) => interdits.test(t))
            .map(([id, t]) => `${id} : ${t.match(interdits)[0]}`);
        expect(fautives).toEqual([]);
    });

    it('chaque libellé cité entre « » (codex, export-import, partage, collaboration) existe à l\'écran, hors de l\'Aide', () => {
        // Un renvoi à une autre entrée de l'Aide n'est pas un libellé d'écran : les titres sont lus dans la page. Une valeur
        // coupée s'écrit « … », un compte « (n) » : chaque morceau fixe est cherché.
        const titresAide = new Set([...aide.querySelectorAll('.carte.accordeon h3')].map((h) => net(h.textContent).replace(/^▼ /, '')));
        const absents = [];
        let cites = 0;
        for (const id of ['codex', 'export-import', 'partage', 'collaboration']) {
            for (const m of texteDe(id).matchAll(/« ([^»]+?) »/g)) {
                if (titresAide.has(m[1]) || m[1] === 'i') continue;
                for (const libelle of m[1].replace(/ \(n\)$/, '').split('…').map((x) => x.trim()).filter(Boolean)) {
                    cites++;
                    if (!aLEcran(libelle)) absents.push(`${id} : ${libelle}`);
                }
            }
        }
        expect(cites).toBeGreaterThan(35);
        expect(absents).toEqual([]);
    });

    it('chaque renvoi (« voir « … » ») des trois parties nomme un titre de l\'Aide', () => {
        const titresAide = new Set([...aide.querySelectorAll('.carte.accordeon h3')].map((h) => net(h.textContent).replace(/^▼ /, '')));
        const renvois = DU_LOT.flatMap((id) => [...texteDe(id).matchAll(/[Vv]oir « ([^»]+?) »/g)].map((m) => m[1]));
        expect(renvois.length).toBeGreaterThanOrEqual(8);
        expect(renvois.filter((r) => !titresAide.has(r))).toEqual([]);
    });
});

describe('#1152 lot 2d · ce que les entrées affirment, lu dans le code', () => {
    // ↻ 23 déc. 2026 (#1237) : six sous-onglets ; la phrase de la Modélisation est passée, mot pour mot, dans l'entrée de l'Animation (`tirage-sort`).
    it('labo : ses sous-onglets, dans l\'ordre de config.js ; « + Ouvrir » et ses formats ; les outils d\'Annoter', () => {
        // ↻ « L'en-tête épuré » (7 nov. 2026) : les onglets sont courts ; l'Aide nomme les pages par leur titre long, dans l'ordre des onglets.
        // ↻ Lot 3 « Les pages sans doublons » (7 nov. 2026) : l'Aide nomme les onglets par leur libellé court.
        const onglets = titresDesPagesDansLOrdre(lire('js', 'config.js'), 'labo').map(auxLibellesCourts);
        const dits = [...entree('labo').querySelectorAll('li > strong')].map((s) => net(s.textContent).replace(/^« | »$/g, ''));
        expect(dits).toEqual(onglets);
        const mod = lire('js', 'modelisation.js');
        expect(mod).toContain('>+ Ouvrir</button>');
        expect(mod).toContain('input.accept = \'.pdf,.jpg,.jpeg,.png,.heic\';');
        // ↻ 23 déc. 2026 (1.289) : la Modélisation a les outils d'Annoter, Codes compris (retour de Grégoire) ; la phrase suit.
        expect(mod).toContain("genererHTMLBandePalettes('model-')");
        expect(mod).toContain('class="annot-barre2 u-hide" id="model-barre2"');
        const t = texteDe('labo');
        // ↻ #1152, retouche du lot 5 (29 oct. 2026) : plans de travail/VERDICT-RELECTURE-2026-10-29-aide-lot-5.md.
        const animation = texteDe('tirage-sort');
        expect(animation).toContain('« + Ouvrir » charge un document de ton appareil (PDF, JPG, PNG ; HEIC selon le navigateur)');
        expect(animation).toContain('avec les mêmes outils que dans « Annoter » : la barre d\'outils, les palettes Codes et Tampons');
        expect(animation).not.toContain('sans les codes d\'erreurs');
        expect(t).not.toContain('+ Ouvrir');
        // Les Études : ce que leurs notes « i » ne disent pas, et aucune lecture causale.
        expect(lire('js', 'correlations-longitudinales.js')).toMatch(/var SEUIL_MIN_ETUDIANTS = 5;/);
        expect(lire('js', 'impact-jetons.js')).toMatch(/if \(donnees\.nbAvecJetons === 0\) \{\s*if \(carte\) carte\.style\.display = 'none';/);
        expect(t).toContain('ne calcule aucune corrélation sous 5 étudiant·es');
        // ↻ Lot « points i » (2 déc. 2026) : la fiche « i » `labo-etudes` est partie ; la bulle du sous-onglet le dit toujours.
        expect(lire('js', 'accompagnement-contenu-hover.js')).toContain('pistes de réflexion, pas des preuves');
        expect(t).toContain('Ce sont des pistes de réflexion, pas des preuves.');
        expect(t).not.toMatch(/signal encourageant|diverge positivement|corrélation fiable/);
        // Le Suivi longitudinal : les mots de l'écran.
        const registre = lire('js', 'registre-longitudinal.js');
        for (const mot of ['Inscrire au registre', 'Résultats ultérieurs', 'Le registre voyage dans ton codex ; pas dans l\'archive d\'un groupe-cours.']) {
            expect(registre).toContain(mot.replace(/'/g, '\\\''));
        }
        // ↻ 1er janv. 2027 : la phrase est dans l'Aide du Suivi, avec sa page.
        expect(texteDe('cheminement')).toContain('Navigation : Suivi › Cheminement');
        expect(texteDe('cheminement')).toContain('Le registre voyage dans ton codex, pas dans l\'archive d\'un groupe-cours.');
    });

    it('rai-solo : les deux libellés exacts, à l\'écran ; la carte SOLO suit les niveaux de l\'échelle, sans en nommer', () => {
        const t = texteDe('rai-solo');
        for (const libelle of ['Appliquer une adaptation du modèle de la Réponse à l\'intervention', 'Activer l\'observation de la structure des résultats d\'apprentissage']) {
            expect(pageHorsAide).toContain(libelle);
            expect(t).toContain(`« ${libelle} »`);
        }
        expect(lire('js', 'profil-etudiant-sections-affichage.js')).toContain('UN BLOC PAR NIVEAU DE L\'ÉCHELLE');
        expect(t).toContain('un bloc par niveau de l\'échelle, sous le nom que tu lui donnes');
        expect(t).not.toMatch(/IDME|Préstructurel|Incomplet|Défis \(I\/D\)|forces et défis identifiés/);
        // ↻ 16 déc. 2026 (1.278) : la catégorie « Compréhension » (tampons SOLO) sort du jeu fourni ; ni la case ni
        // l'aide ne disent plus qu'elle s'active dans la palette.
        expect(pageHorsAide).not.toContain('catégorie « Compréhension »');
        expect(t).not.toContain('Compréhension');
    });

    it('grille-depistage : le rapprochement par le nom, les points d\'abord, le seuil de défi et le départage, lus dans le calcul', () => {
        const calculs = lire('js', 'profil-etudiant-calculs.js');
        const normaliser = tranche(calculs, 'function _normaliserNomCritere(', '\n}');
        expect(normaliser).toMatch(/toLowerCase\(\)/);
        expect(normaliser).toMatch(/normalize\('NFD'\)/);
        expect(normaliser).toMatch(/replace\(\/\\s\+\/g, ''\)/);
        // #1322 : une seule fonction. ↻ 1.300 (décision de Grégoire du 24 déc. 2026) : l'égalité seule ; le rapprochement
        // par le début est éteint, et seul l'outil de mesure le rallume, en lecture seule. L'Aide le disait déjà (plus bas).
        // ↻ lot B de janvier (28 déc. 2026, #1391) : l'outil de mesure et son rappel de l'ancienne règle sont partis.
        expect(tranche(calculs, 'function _nomsDeCritereSeRepondent(', '\n}')).toMatch(/\{\s*return nomA === nomB;\s*$/);
        expect(calculs).not.toMatch(/startsWith\(nomB\)|_rapprochementParLeDebut/);
        expect(calculs).toMatch(/return !!nomRef && _nomsDeCritereSeRepondent\(nomRef, nomEval\);/);
        expect(calculs).toContain('#739 : les points d\'abord, le\n * niveau sinon');
        // ↻ 1.278 (lot C des traces, 16 déc. 2026) : le tri « au score, la pondération à un point près » est parti avec
        // l'ancien « Forces et défis ». Le nouveau range par le rang du niveau, puis la pondération, puis le nom
        // (`ObjetSuivi.classer`). L'entrée d'aide le dit depuis C-A5 (validé par Grégoire le 16 déc. 2026, 12 h 33,
        // Toronto ; plans de travail/TEXTES-2026-12-16-traces-lot-C.md) : nom égal (`cleCritere`), SOLO et pondération lus ici.
        expect(lire('js', 'pratiques', 'objet-suivi.js')).toMatch(/defis: de\(ETATS\.DEFI\)\.sort\(\(a, b\) => \(rang\(a\) - rang\(b\)\) \|\| parPoids\(a, b\) \|\| parNom\(a, b\)\)/);
        const defi = Math.round(parseFloat(lire('js', 'interpretation-config.js').match(/\bdefiSpecifique:\s*([0-9.]+)/)[1]) * 100);
        // ↻ 1.278 (16 déc. 2026, décision de Grégoire, « voie 2 ») : le champ « Seuil de défi spécifique » est retiré ;
        // l'IPB compare au seuil de maîtrise de l'échelle, et l'entrée le dit.
        expect(doc.getElementById('v2-seuil-defi')).toBeNull();
        const t = texteDe('grille-depistage');
        // ↻ 1.279 (IPB par critère, règle C choisie par Grégoire le 16 déc. 2026 ; texte PROPOSÉ, à valider) : l'IPB suit un
        // critère à la fois et compare son NIVEAU au seuil de maîtrise ; le réglage « Progression des artefacts » est retiré.
        expect(t).toContain('il compare le niveau de chacun au seuil de maîtrise de ton échelle');
        expect(t).not.toContain('Seuil de défi spécifique');
        expect(t).not.toContain(`(${defi} % par défaut`);
        expect(calculs).toMatch(/grille\.criteres\.forEach\(\(c\) => \{ if \(c && c\.nom && !parCle\.has\(window\.cleCritere\(c\.nom\)\)\) parCle\.set\(window\.cleCritere\(c\.nom\), c\); \}\);/);
        expect(t).toContain('Les forces et les défis se lisent sur tous les critères du cours, pas seulement sur ceux de cette grille');
        expect(t).toContain('porte le même nom qu\'un critère de cette grille, sans tenir compte des accents, de la casse ni des espaces');
        expect(t).toContain('le dépistage prend ici sa « Complexité SOLO » et sa pondération ; sinon, il les prend dans la grille de la production');
        expect(t).toContain('Entre deux défis de même niveau, le critère le plus pondéré est nommé en premier');
        expect(t).toContain('L\'indice de persistance (IPB) lit les critères de cette grille, un par un');
        expect(t).not.toContain('qui commence de même');
        // Le choix s'écrit au changement (lot E3) ; la création, par les libellés de l'écran.
        expect(doc.getElementById('v2-pref-grille-reference').getAttribute('data-on-change')).toBe('sauvegarderPreferencesV2');
        expect(t).toContain('le choix s\'écrit dès que tu le changes');
        expect(pageHorsAide).toContain('+ Nouvelle grille');
        expect(lire('js', 'grilles.js')).toContain('geste: isCreation ? \'Créer la grille\'');
        // « Aucun » n'écarte un critère que si l'observation SOLO est cochée (#1117 suite).
        expect(lire('js', 'profil-etudiant-helpers.js')).toMatch(/if \(!etiquettesSOLOLuesParDepistage\(\)\) return true;\s*return critere\.niveauSOLO !== 'aucun';/);
        expect(lire('js', 'grilles.js')).toContain('Complexité SOLO du critère');
        expect(t).toContain('un critère dont la « Complexité SOLO du critère » est « Aucun » n\'est pas surveillé ; décochée, tous les critères le sont.');
    });

    it('pan : les six paramètres sont ceux que l\'Exploration affiche, dans l\'ordre ; les familles ne sont plus redites', () => {
        const attributs = tranche(lire('js', 'pratiques', 'construction-attributs.js'), 'var PARAMETRES = [', '];');
        const libelles = [...attributs.matchAll(/libelle: '((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, '\''));
        expect(libelles).toHaveLength(6);
        expect(lire('js', 'comparateur-pratiques.js')).toMatch(/ConstructionAttributs\.PARAMETRES/);
        expect([...entree('pan').querySelectorAll('ol > li')].map((li) => net(li.textContent))).toEqual(libelles);
        const t = texteDe('pan');
        expect(t).toContain('Navigation : Labo › Comparaison');
        expect(t).not.toMatch(/Quatre familles|Les trois dernières sont des PAN|PAN – Spécifications|PAN – Dénotation/);
    });

    it('bilan-reflexif : #1054 corrigée (10 déc. 2026), l\'import et le rapport reviennent à l\'Aide ; les mots de l\'écran', () => {
        // Ce banc a rougi le jour prévu : le module CSV déclare `genId` et `CLE_RESULTATS` (#1054, 10 déc. 2026,
        // branche lot/L4-suivi-profil-depistage-2026-12-10). Rendre l'import et le rapport à l'Aide (audit du 24 oct.,
        // verdict final) : mots validés par Grégoire le 10 déc. 2026 à 8 h 51, tels quels.
        const csv = lire('js', 'bilan-reflexif-csv.js');
        expect(csv).toContain('genId()');
        expect(csv).toMatch(/var genId = BilanReflexifCore\.genId;/);
        expect(csv).toContain('CLE_RESULTATS()');
        expect(csv).toMatch(/var CLE_RESULTATS = BilanReflexifCore\.CLE_RESULTATS;/);
        const t = texteDe('bilan-reflexif');
        expect(t).not.toMatch(/glisser/);
        expect(t).toContain('dépose ici l\'appréciation de l\'enseignement que ton établissement te remet pour un groupe. Plus bas, pour ton propre questionnaire, choisis le fichier CSV exporté de ton formulaire en ligne ou de ton tableur, puis fais correspondre chaque colonne à sa question.');
        expect(t).toContain('il s\'ouvre une fois importées les réponses à ton propre questionnaire. Il donne une vue d\'ensemble (répondants, réponses favorables) puis le détail question par question, et s\'exporte en PDF.');
        expect(lire('js', 'bilan-reflexif-csv.js')).toContain('accept=".csv,.tsv,.txt"');
        expect(lire('js', 'bilan-reflexif-rapport.js')).toContain('Exporter en PDF');
        const nav = lire('js', 'bilan-reflexif.js');
        expect(nav).toContain('data-param="import">R\\u00e9ponses re\\u00e7ues</button>');   // ↻ 1er janv. 2027 (Grégoire, 18 h 08)
        expect(nav).toContain('data-param="rapport"\' + (hasResultats ? \'\' : \' disabled\') + \'>Rapport du questionnaire</button>');
        for (const [vue, onglet] of [['editeur', 'Questionnaire'], ['parcours', 'Activit\\u00e9s marquantes'], ['reflexion', 'Auto-r\\u00e9flexion']]) {
            expect(nav).toContain(`data-param="${vue}">${onglet}</button>`);
        }
        expect([...entree('bilan-reflexif').querySelectorAll('li > strong')].map((s) => net(s.textContent))).toEqual(['« Questionnaire »', '« Activités marquantes »', '« Auto-réflexion »', '« Réponses reçues »', '« Comparer les appréciations »', '« Rapport du questionnaire »']);
        expect(lire('js', 'bilan-reflexif-editeur.js')).toContain('>Copier les questions</button>');
        expect(t).toContain('« Copier les questions »');
        expect(lire('js', 'bilan-reflexif-editeur.js')).toContain('ne collecte pas le nom ni le courriel');
        expect(t).toContain('L\'anonymat des réponses dépend de ce formulaire');
    });

    it('codex : la fenêtre d\'aperçu, l\'écriture à part avant une suppression, l\'archive d\'un trimestre clos', () => {
        const codex = lire('js', 'codex.js');
        expect(codex).toContain('const MOTS_APERCU_CODEX = { titre: \'Mettre à jour le codex\', texteConfirmer: \'Mettre à jour\' };');
        // ↻ Lot « points i » (2 déc. 2026) : la fiche « Ce que contient le fichier » est devenue l'infobulle du titre de
        // l'aperçu (`export-apercu-titre`) ; l'entrée de l'Aide le dit (texte PROPOSÉ, TEXTES-2026-12-02-infobulles.md, n° 24).
        expect(lire('js', 'securite-export-preview.js')).toContain("titre.setAttribute('data-tooltip', 'export-apercu-titre');");
        expect(lire('js', 'accompagnement-contenu-hover.js')).toMatch(/'export-apercu-titre':\s*'Voici ce qui va entrer dans le fichier, avant qu’il soit écrit\./);
        const t = texteDe('codex');
        expect(t).toContain('ouvre d\'abord une fenêtre d\'aperçu du même nom, où tu confirmes par « Mettre à jour » ou annules ; son titre porte une infobulle qui dit quoi y vérifier.');
        expect(t).not.toContain('son « i »');
        expect(t).not.toMatch(/sans fenêtre/);
        // L'écriture à part : quatre gestes l'appellent, et aucun ne supprime sans elle.
        expect(codex).toContain('const MOTS_APERCU_CODEX_A_PART = { titre: \'Écrire le codex à part\'');
        const appelants = ['trimestre-v2-liste.js', 'trimestre-v2-groupes-cours.js', 'trimestre-v2-etudiants.js', 'import-export.js']
            .filter((f) => lire('js', f).includes('Codex.ecrireAPartAvantSuppression('));
        expect(appelants).toHaveLength(4);
        // ↻ #1152, lot 4 (29 oct. 2026) : le paragraphe « Avant une suppression » est remplacé par le trou 1 validé (consigne CONSIGNE-LOT-2026-10-28-aide-lot-4-les-trous.md, §1) ; « plutôt ».
        expect(t).toContain('Supprimer un trimestre, un groupe-cours ou des étudiant·es, ou tout réinitialiser, commence plutôt par « Écrire le codex à part »');
        // « Archiver… » : un groupe-cours ; le trimestre clos, par le ⋮ de sa rangée.
        expect(sourceHorsAide).toContain('Archive d\'un groupe-cours.');
        expect(lire('js', 'reserve-trimestre.js')).toContain('menu: \'Archiver le trimestre…\'');
        const liste = lire('js', 'trimestre-v2-liste.js');
        expect(liste).toMatch(/if \(estClos\) \{[\s\S]*?ReserveTrimestre\.MOTS\.menu/);
        expect(liste).toContain('repli: { titre: \'Clos\'');
        expect(t).toContain('« Archiver… » archive un groupe-cours');
        expect(t).toContain('repli « Clos (n) », ⋮ › « Archiver le trimestre… »');
        // Les quatre items qui n'existent qu'avec un codex ouvert.
        for (const id of ['codex-menu-details', 'codex-menu-fusionner', 'codex-menu-comparer', 'codex-menu-fermer']) {
            expect(doc.getElementById(id).classList.contains('u-hide'), id).toBe(true);
            expect(codex).toContain(`getElementById('${id}')`);
        }
    });

    it('export-import : entre trimestres, la bibliothèque ; l\'encadré Loi 25 est toujours là', () => {
        const t = texteDe('export-import');
        expect(t).toContain('« Garder dans ma bibliothèque → »');
        expect(t).toContain('« ← Utiliser dans ce trimestre »');
        expect(t).toContain('« Importer depuis un autre trimestre »');
        expect(t).not.toMatch(/Exporter ma config|Snapshots|Captures de progression/);
        expect(t).toContain('Important — les données de tes étudiant·es et la Loi 25.');
    });

    it('partage et collaboration : cinq ressources, les deux entrées de l\'import, un seul maillon d\'attribution', () => {
        const exportFenetres = ['grilles.js', 'echelles.js', 'cartouches.js', 'productions-bibliotheque-ui.js', 'pratiques-gestion.js']
            .filter((f) => lire('js', f).includes('{ label: \'Exporter pour partager\''));
        const importFenetres = ['grilles.js', 'echelles.js', 'cartouches.js', 'productions-bibliotheque-ui.js', 'pratiques-gestion.js']
            .filter((f) => lire('js', f).includes('{ label: \'Importer le partage d\\\'une ou d\\\'un collègue\''));
        expect(exportFenetres).toHaveLength(5);
        expect(importFenetres).toHaveLength(5);
        expect(doc.getElementById('partage-zone-depot')).not.toBeNull();
        const c = texteDe('collaboration');
        expect(c).toContain('dans chacune des cinq fenêtres, ou la carte « Partager avec des collègues » de Réglages › Données');
        expect(texteDe('partage')).toContain('Cinq ressources se partagent entre collègues : grilles, échelles, cartouches, productions et pratiques de notation.');
        // L'attribution : un seul maillon (partage-format.js) ; « Exporter pour partager » ne demande aucun nom.
        expect(lire('js', 'partage-format.js')).toContain('Chaîne d\'attribution minimale v1 : un seul maillon');
        expect(lire('js', 'partage-export.js')).toContain(', attribué à : \' + (identite ||');
        expect(c).toContain('Le fichier crédite une seule personne');
        expect(c).toContain('Aucun nom ne t\'est demandé');
        expect(c).not.toMatch(/entre ton nom|trois personnes|contributeurs/i);
        // L'import .txt : sans casse, accents ni ponctuation, puis par inclusion.
        const cart = lire('js', 'cartouches.js');
        expect(cart).toMatch(/String\(nom == null \? '' : nom\)\.toUpperCase\(\)\s*\.normalize\('NFD'\)\.replace\(\/\[\\u0300-\\u036f\]\/g, ''\)[^\n]*\n\s*\.replace\(\/\[\^A-Z0-9\]\/g, ''\);/);
        expect(cart).toMatch(/normaliserNomCritere\(c\.nom\)\.includes\(recherche\)/);
        expect(c).toContain('sans tenir compte de la casse, des accents ni de la ponctuation, puis par inclusion');
        // Gardé (sentinelle du 15 oct.).
        expect(c).toContain('Ressources partageables (.luciole signé)');
    });

    it('glossaire : titre sans nombre, phrase sans la liste des étapes', () => {
        expect(titreDe('glossaire')).toBe('Glossaire du parcours');
        expect(texteDe('glossaire')).not.toMatch(/\d|Numérisation|Croisement/);
    });

    it('les mots de Grégoire (28 oct. 2026, 13 h 14, « on garde ») : le titre du glossaire, les deux phrases de `pan`', () => {
        expect(titreDe('glossaire')).toBe('Glossaire du parcours');
        const t = texteDe('pan');
        expect(t).toContain('Une pratique alternative de notation laisse le droit à l\'erreur sans pénalité sur la note finale, par des occasions multiples de démontrer sa compétence, et compose cette note à partir des traces les plus récentes ou les plus représentatives.');
        expect(t).toContain('Deux pratiques de la même famille peuvent y répondre différemment : c\'est là que se lit une pratique, plus que dans son étiquette.');
        for (const id of ['pan', 'glossaire']) {
            const avant = html.slice(0, html.indexOf(`id="accordeon-aide-${id}"`));
            expect(avant.slice(avant.lastIndexOf('<!--')), id).toContain('validé par Grégoire le 28 oct. 2026 à 13 h 14');
        }
    });

    it('faq : les questions qui doublaient une carte voisine sont parties ; l\'abandon et la pondération disent l\'écran', () => {
        const questions = [...entree('faq').querySelectorAll('summary')].map((s) => net(s.textContent));
        expect(questions).toEqual([
            'Mes données s\'enregistrent-elles toutes seules ?',
            'Puis-je utiliser l\'application sur plusieurs appareils ?',
            'Comment gérer un·e étudiant·e qui abandonne en cours de trimestre ?',
            'Que faire si la pondération totale n\'est pas 100 % ?',
            // « Tes outils », à composer (#1415) : question acceptée par Grégoire le 27 déc. 2026.
            'Comment changer les raccourcis de ton accueil ?',
            'Puis-je modifier les seuils des indices A et C ?',
        ]);
        // Les mots que la réponse cite sont ceux de l'écran (js/accueil-outils.js).
        const outils = lire('js', 'accueil-outils.js');
        for (const mot of ['Tes raccourcis', 'Récent', 'Terminé']) {
            expect(outils, mot).toContain(`'${mot}'`);
            expect(texteDe('faq'), mot).toContain(`« ${mot} »`);
        }
        // Retouche du 28 oct. (verdict de Cowork) : pas d'indice M ; « M » est le nom interne du filtre « A ou C ».
        expect(texteDe('faq')).not.toMatch(/indices? (A, C, M|A\/C\/M)/);
        const etudiants = lire('js', 'trimestre-v2-etudiants.js');
        expect(etudiants).toContain('<th>Remarque</th>');
        expect(etudiants).toMatch(/<option value="">[^<]*Aucune<\/option>|>Aucune<\/option>/);
        expect(etudiants).toContain('>Inactivité</option>');
        expect(etudiants).toContain('>Décrochage</option>');
        const t = texteDe('faq');
        expect(t).toContain('choisis « Inactivité » ou « Décrochage » dans la colonne « Remarque » de sa rangée');
        expect(t).not.toMatch(/«Actif»|«Abandon»|exactement 100 %|présence physique et cognitive/);
        const productions = lire('js', 'productions.js');
        expect(productions).toMatch(/\.filter\(p => p && p\.type !== 'artefact-portfolio'\)/);
        // 1.306 (27 déc. 2026) — LA PHRASE DIT L'ÉCRAN. L'ancienne (« Conception › Productions affiche le total
        // et dit ce qui manque ou ce qui est en trop ») n'était tenue que par un bloc CACHÉ de la page, retiré.
        // Le total se lit à l'étape « Pondération » de la chaîne de la pratique : à régler sous 100 %, critique
        // au-dessus. Phrase validée par Grégoire le 27 déc. 2026, 15 h 44.
        const gestion = lire('js', 'pratiques-gestion.js');
        expect(gestion).toMatch(/libelle: 'Pondération', reglee: total === 100/);
        expect(gestion).toMatch(/info: formaterPourcentage\(total\), ton: total > 100 \? 'critique' : ''/);
        expect(t).toContain('l\'étape « Pondération » de ta pratique affiche le total de tes productions');
        expect(t).toContain('Elle reste à régler tant que le total n\'est pas 100 %, et se signale en couleur s\'il le dépasse. Rien n\'est bloqué.');
        expect(t).not.toContain('dit ce qui manque ou ce qui est en trop');
    });

    it('problemes : le calendrier se construit à partir des trois dates obligatoires, à chaque changement', () => {
        const init = lire('js', 'trimestre-v2-init.js');
        const sauver = tranche(init, 'function sauvegarderCadreCalendrierV2(', '\n}');
        expect(sauver).toContain('return _ecrireLeCadreV2(cadre,');   // 29 déc. 2026 : l'écriture, partagée avec la page de la classe d'une démarche
        expect(tranche(init, 'function _ecrireLeCadreV2(', '\n}')).toMatch(/if \(cadre\.dateDebut && cadre\.finCours && cadre\.finTrimestre\) \{\s*if \(typeof genererCalendrierComplet === 'function'\) \{\s*genererCalendrierComplet\(\);/);
        const libelles = ['v2-debutTrimestre', 'v2-finCours', 'v2-finTrimestre'].map((id) => {
            const champ = doc.getElementById(id);
            expect(champ.hasAttribute('required'), id).toBe(true);
            expect(champ.getAttribute('data-on-change'), id).toBe('sauvegarderCadreCalendrierV2');
            return net(champ.closest('.groupe-form').querySelector('label').textContent).replace(/\s*\*\s*:$/, '');
        });
        expect(libelles).toEqual(['Début du trimestre', 'Fin des cours réguliers', 'Fin du trimestre']);
        const t = texteDe('problemes');
        expect(t).toContain(`« ${libelles[0]} », « ${libelles[1]} » et « ${libelles[2]} »`);
        expect(t).not.toMatch(/Bug connu|Régénérer/);
        expect(lire('js', 'saisie-presences.js')).toContain('« Confirmer la séance » : tout le monde est là');
        expect(t).toContain('« Confirmer la séance » si tout le monde était là');
    });

    it('ressources : la bibliographie seule, entière ; ses liens s\'ouvrent sans donner accès à la page', () => {
        const t = texteDe('ressources');
        expect(t).not.toMatch(/Double licence|AGPL|LICENSE|Approche systémique|codexnumeris\.org\/apropos/);
        expect(entree('ressources').querySelectorAll('.text-09-lh16-pl20-indent > p')).toHaveLength(24);   // 14 + quatre textes officiels + cinq ouvrages cités par les guides (24 déc. 2026)
        const liens = [...entree('ressources').querySelectorAll('a[target="_blank"]')];
        expect(liens.length).toBe(11);   // 4 + cinq liens officiels + le DOI de Girouard-Gagné et coll. (24 déc. 2026)
        expect(liens.filter((a) => a.getAttribute('rel') !== 'noopener noreferrer')).toEqual([]);
        // Le renvoi aux licences suit la carte.
        expect(net(doc.getElementById('aide-renvoi-a-propos').textContent)).toContain('Réglages › À propos');
    });
});
