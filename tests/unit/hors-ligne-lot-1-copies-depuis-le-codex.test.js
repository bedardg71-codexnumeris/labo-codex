import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerCodex } from './_helpers/charger-codex.js';
import { tranche } from './_helpers/tranche.js';

// Hors ligne, lot 1, partie B (21 déc. 2026) — Q9 : « N copies évaluées depuis ton dernier codex »,
// et Q8 : la ligne « Stockage protégé ». Consigne : `plans de travail/CONSIGNE-2026-12-20-hors-ligne-lot-1.md`.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CODEX = '2026-12-20T15:00:00.000Z';
const AVANT = '2026-12-19T10:00:00.000Z';
const APRES = '2026-12-21T09:00:00.000Z';

let Codex;
beforeAll(() => { Codex = chargerCodex().Codex; });

describe('Q9 · _compterEvaluationsDepuis (fonction pure)', () => {
    const apres = (n) => Array.from({ length: n }, (_, i) => ({ id: 'E' + i, dateEvaluation: APRES }));

    it('0, 1 et 12 évaluations écrites après la date du codex', () => {
        expect(Codex._compterEvaluationsDepuis(apres(0), CODEX)).toBe(0);
        expect(Codex._compterEvaluationsDepuis(apres(1), CODEX)).toBe(1);
        expect(Codex._compterEvaluationsDepuis(apres(12), CODEX)).toBe(12);
    });

    it('une évaluation écrite avant le codex n\'est pas comptée', () => {
        const liste = [{ id: 'A', dateEvaluation: AVANT }, { id: 'B', dateEvaluation: AVANT, dateModification: AVANT }, { id: 'C', dateEvaluation: APRES }];
        expect(Codex._compterEvaluationsDepuis(liste, CODEX)).toBe(1);
    });

    it('créée avant, modifiée après : comptée (la plus tardive des deux dates)', () => {
        expect(Codex._compterEvaluationsDepuis([{ id: 'A', dateEvaluation: AVANT, dateModification: APRES }], CODEX)).toBe(1);
    });

    it('écrite à l\'instant même du codex : elle est dans le fichier, pas comptée', () => {
        expect(Codex._compterEvaluationsDepuis([{ id: 'A', dateEvaluation: CODEX }], CODEX)).toBe(0);
    });

    it('sans date, à date illisible, ou qui n\'est pas un objet : pas comptée', () => {
        const liste = [{ id: 'A' }, { id: 'B', dateModification: 'hier' }, null, 'texte', { id: 'C', dateModification: undefined }];
        expect(Codex._compterEvaluationsDepuis(liste, CODEX)).toBe(0);
    });

    it('date du codex absente ou illisible, liste absente : 0', () => {
        expect(Codex._compterEvaluationsDepuis(apres(3), null)).toBe(0);
        expect(Codex._compterEvaluationsDepuis(apres(3), 'jamais')).toBe(0);
        expect(Codex._compterEvaluationsDepuis(null, CODEX)).toBe(0);
        expect(Codex._compterEvaluationsDepuis({}, CODEX)).toBe(0);
    });
});

describe('Q9 · les mots de la mention (HL6)', () => {
    it('rien à 0, singulier à 1, pluriel au-delà', () => {
        expect(Codex._direCopiesEvalueesDepuis(0)).toBe('');
        expect(Codex._direCopiesEvalueesDepuis(1)).toBe('1 production évaluée depuis ton dernier codex');
        expect(Codex._direCopiesEvalueesDepuis(12)).toBe('12 productions évaluées depuis ton dernier codex');
    });

    it('vue simple (S12, 21 déc.) : « fichier » à la place de « codex »', () => {
        expect(Codex._direCopiesEvalueesDepuis(0, 'fichier')).toBe('');
        expect(Codex._direCopiesEvalueesDepuis(1, 'fichier')).toBe('1 production évaluée depuis ton dernier fichier');
        expect(Codex._direCopiesEvalueesDepuis(12, 'fichier')).toBe('12 productions évaluées depuis ton dernier fichier');
    });
});

describe('Q9 · le câblage (sentinelles statiques)', () => {
    const source = readFileSync(path.join(racine, 'js/codex.js'), 'utf8');

    it('la mention est posée dans les deux vues du menu, et seulement quand le codex n\'est pas à jour', () => {
        expect(source).toContain("statutHaut.innerHTML = enteteVueSimple + _ligneCopiesEvalueesDepuis('fichier');");
        expect(source).toMatch(/texteEtat \+ '<\/div>' \+\n\s+_ligneCopiesEvalueesDepuis\(\) \+\n\s+ligneInfo;/);
        expect(source).toMatch(/function _ligneCopiesEvalueesDepuis\(mot\) \{\n\s+if \(!_etat\.modificationsDepuis\) return '';/);
    });

    it('le compte laisse de côté la démo et les clés de l\'appareil, et exige un codex actif et daté', () => {
        expect(source).toContain("if (!_etat.actif || !_etat.derniereSauvegarde) return 0;");
        expect(source).toContain("nomCle.charAt(0) === '_' || nomCle.indexOf('demo_') === 0");
    });
});

describe('Q8 · la ligne « Stockage protégé » (HL5)', () => {
    const source = readFileSync(path.join(racine, 'js/travaux-stockage.js'), 'utf8');

    it('lire l\'état n\'est pas le demander : `lireStockageProtege` n\'appelle jamais persist()', () => {
        const corps = tranche(source, 'async function lireStockageProtege()', 'function direStockageProtege(');
        expect(corps).toContain('navigator.storage.persisted()');
        expect(corps).not.toMatch(/\.persist\(/);
    });

    it('les mots : oui, non, rien', () => {
        const corps = tranche(source, 'function direStockageProtege(etat) {', '\n    }\n') + '\n    }';
        const dire = new Function(corps + '\nreturn direStockageProtege;')();
        expect(dire(true)).toBe('Stockage protégé : oui');
        expect(dire(false)).toBe('Stockage protégé : non, le navigateur peut effacer ces données s\'il manque de place.');
        expect(dire(null)).toBe('');
        expect(dire(undefined)).toBe('');
    });

    it('l\'encadré pose la ligne sous « Rangement », échappée', () => {
        const ui = readFileSync(path.join(racine, 'js/travaux-ui.js'), 'utf8');
        const c = tranche(ui, 'async function chargerQuota() {', '${quota.alerteQuota ?');
        expect(c).toContain('travauxStockage.direStockageProtege(await travauxStockage.lireStockageProtege())');
        expect(c).toMatch(/Rangement : [^\n]+\n\s+\$\{ligneProtege \? `<p class="texte-muted" id="travaux-stockage-protege">\$\{echapperHtml\(ligneProtege\)\}<\/p>` : ''\}/);
    });
});
