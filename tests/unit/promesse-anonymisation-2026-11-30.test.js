import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';
import { tranche } from './_helpers/tranche.js';

// =======================================================================
// AUCUN TEXTE AFFICHÉ NE PROMET UN « CODEX DATA ANONYMISÉ » TANT QUE LE CODE N'EN ÉCRIT PAS (30 nov. 2026)
// =======================================================================
// Audit des fenêtres d'aide (plans de travail/AUDIT-2026-11-30-fenetres-aide.md, second défaut en ligne, constat C79) :
// la fiche « Informations confidentielles » disait ces informations « jamais incluses dans les exports partageables
// (matériel pédagogique, codex data anonymisé) ». Or `js/codex-data.js` écrit toujours `anonymise: false`, et le codex
// data copie les archives, qui emportent `confidentielEtudiants` (js/reserve.js). Une personne qui croit la fiche
// partage le fichier « pour la recherche ». Le texte a été remplacé (accepté par Grégoire le 30 nov., 16 h 14).
//
// La sentinelle lit les textes que l'application peut mettre à l'écran : les chaînes et les gabarits de tous les
// fichiers de js/ (pas leurs commentaires), et index.html hors de ses commentaires. Elle échoue si l'un d'eux reparle
// d'un codex data anonymisé pendant que codex-data.js écrit encore `anonymise: false`. Le jour où l'anonymisation est
// codée (#989), le second cas le dit : la sentinelle est alors à revoir, pas à contourner.
//
// Break-test (30 nov. 2026) : l'ancienne phrase de la fiche remise dans js/accompagnement-contenu-popup.js → ROUGE
// (« js/accompagnement-contenu-popup.js : …codex data anonymisé… ») ; retirée → vert.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

// ↻ 1.293, lot C (23 déc. 2026) : l'anonymisation est codée, dans UN module (`js/codex-data-anonyme.js`), qui écrit
// `anonymise: true` dans le fichier qu'il fabrique et le dit dans sa description. `js/codex-data.js` (l'extraction
// depuis les archives) écrit toujours `anonymise: false` : ce codex data-là reste nominatif, et le constat C79 tient.
// La sentinelle garde donc sa règle pour tout le reste de js/ et pour index.html ; seuls les fichiers qui FABRIQUENT
// le codex data anonymisé ont le droit d'en parler. En ajouter un ici se justifie par le chemin qu'il sert.
const FICHIERS_QUI_ANONYMISENT = ['js/codex-data-anonyme.js'];
// ↻ 1.293, lot D (23 déc. 2026) : le geste de clôture (`js/cloture-trimestre.js`) OFFRE ce fichier à l'écran, et la carte
// d'aide « Qu'est-ce que clore un trimestre ? » le décrit. Ces deux endroits parlent du fichier que le moteur fabrique,
// pas du codex data nominatif : ils sont nommés ici, et un essai exige que l'écran passe bien par le moteur.
const FICHIERS_QUI_L_OFFRENT = ['js/cloture-trimestre.js'];
const CARTE_D_AIDE_QUI_LE_DECRIT = '<div class="carte accordeon" id="accordeon-aide-archivage">';

const PROMESSE = /codex[\s -]*data[\s ,]*(?:\([^)]*\)[\s ]*)?anonymis/i;

function fichiersJs(dossier) {
    return readdirSync(dossier, { withFileTypes: true }).flatMap((e) => {
        const chemin = path.join(dossier, e.name);
        if (e.isDirectory()) return fichiersJs(chemin);
        return e.name.endsWith('.js') ? [chemin] : [];
    });
}

function textesDuJs(source) {
    const textes = [];
    for (const jeton of acorn.tokenizer(source, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true })) {
        if ((jeton.type.label === 'string' || jeton.type.label === 'template') && typeof jeton.value === 'string') {
            textes.push(jeton.value);
        }
    }
    return textes;
}

const textesDuHtml = (source) => source.replace(/<!--[\s\S]*?-->/g, '').split('\n');

function promessesTrouvees() {
    const trouvees = [];
    for (const chemin of fichiersJs(path.join(racine, 'js'))) {
        const relatif = path.relative(racine, chemin);
        const nomRelatif = relatif.split(path.sep).join('/');
        if (FICHIERS_QUI_ANONYMISENT.includes(nomRelatif) || FICHIERS_QUI_L_OFFRENT.includes(nomRelatif)) continue;
        textesDuJs(readFileSync(chemin, 'utf8')).forEach((t) => {
            const m = PROMESSE.exec(t);
            if (m) trouvees.push(`${relatif} : …${t.slice(Math.max(0, m.index - 40), m.index + 40)}…`);
        });
    }
    // La carte d'aide de la clôture est retirée du balayage, ligne pour ligne (les numéros de ligne restent justes).
    const html = lire('index.html');
    const carte = tranche(html, CARTE_D_AIDE_QUI_LE_DECRIT, '<!-- ===', { longueurMin: 1500 });
    const htmlSansLaCarte = html.replace(carte, carte.replace(/[^\n]/g, ''));
    textesDuHtml(htmlSansLaCarte).forEach((ligne, i) => {
        if (PROMESSE.test(ligne)) trouvees.push(`index.html:${i + 1} : ${ligne.trim().slice(0, 120)}`);
    });
    return trouvees;
}

describe('La promesse d’un codex data anonymisé', () => {
    const source = lire('js/codex-data.js');
    const ecritToujoursFaux = /\banonymise\s*:\s*false\b/.test(source)
        && !/\banonymise\s*:\s*(?!false\b)[^\s,}]/.test(source);

    it('codex-data.js écrit encore `anonymise: false`, et rien d’autre (sinon : revoir cette sentinelle avec #989)', () => {
        expect(ecritToujoursFaux).toBe(true);
    });

    it('⭐ aucun texte affiché ne parle d’un codex data anonymisé', () => {
        if (!ecritToujoursFaux) return;
        expect(promessesTrouvees()).toEqual([]);
    });

    // ↻ Lot « points i » (2 déc. 2026) : la fiche « Informations confidentielles » est devenue l'infobulle du titre de la
    // fenêtre (`confidentiel-titre`). Le texte accepté le 30 nov. n'y est plus mot pour mot : il est resserré en trois
    // phrases (PROPOSÉ, plans de travail/TEXTES-2026-12-02-infobulles.md, n° 17, à relire par Grégoire). Ce que le banc
    // tient reste le fond du constat C79 : le codex, les archives et le codex data emportent ces informations SANS les
    // anonymiser, et l'écran le dit. Break-test (3 déc. 2026) : « sans les anonymiser » retiré de l'attendu → rouge.
    it('l’infobulle « Informations confidentielles » dit que codex, archives et codex data les contiennent sans les anonymiser', () => {
        const hover = lire('js/accompagnement-contenu-hover.js');
        const texte = textesDuJs(tranche(hover, "'confidentiel-titre':", "'import-donnees-titre':")).join('');
        expect(texte).toContain('le mode anonymisation les masque à l’écran');
        expect(texte).toContain('Ton codex, tes archives et ton codex data les contiennent sans les anonymiser : ne partage pas ces fichiers sans y avoir pensé.');
        // Et le titre de la fenêtre porte bien cette infobulle.
        expect(lire('index.html')).toMatch(/<span data-tooltip="confidentiel-titre">Informations confidentielles<\/span>/);
        expect(lire('js/accompagnement-contenu-popup.js')).not.toContain("'modal-confidentiel'");
    });

    it('les fichiers exemptés fabriquent bien un codex data anonymisé (`anonymise: true`), et lui seul', () => {
        FICHIERS_QUI_ANONYMISENT.forEach((f) => {
            const src = lire(f);
            expect(/\banonymise\s*:\s*true\b/.test(src), f).toBe(true);
            expect(/\banonymise\s*:\s*false\b/.test(src), f).toBe(false);
        });
    });

    it('l’écran qui offre le fichier passe par le moteur, et la carte d’aide dit ce que le fichier ne garantit pas', () => {
        FICHIERS_QUI_L_OFFRENT.forEach((f) => {
            const src = lire(f);
            expect(src, f).toContain('window.CodexDataAnonyme.construire(');
            expect(src, f).toContain('window.CodexDataAnonyme.sceller(');
            expect(/\banonymise\s*:/.test(src), f).toBe(false);   // l'écran ne pose pas la mention lui-même
        });
        const carte = tranche(lire('index.html'), CARTE_D_AIDE_QUI_LE_DECRIT, '<!-- ===', { longueurMin: 1500 });
        expect(PROMESSE.test(carte)).toBe(true);
        expect(carte).toContain('Anonymisé ne veut pas dire sans risque.');
    });

    it('le motif reconnaît les formes de la promesse retirée (témoin du motif)', () => {
        expect(PROMESSE.test('(matériel pédagogique, codex data anonymisé)')).toBe(true);
        expect(PROMESSE.test('un codex-data anonymisé')).toBe(true);
        expect(PROMESSE.test('les codex data, anonymisés')).toBe(true);
        expect(PROMESSE.test('ton codex data contiennent ces informations, sans les anonymiser')).toBe(false);
    });
});
