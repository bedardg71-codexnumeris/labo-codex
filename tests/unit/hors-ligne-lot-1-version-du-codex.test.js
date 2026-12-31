import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerCodex } from './_helpers/charger-codex.js';
import { tranche, position } from './_helpers/tranche.js';

// Hors ligne, lot 1 (21 déc. 2026) — le codex vient-il d'une version plus récente que l'application ?
// Consigne : `plans de travail/CONSIGNE-2026-12-20-hors-ligne-lot-1.md`, partie A.
// Décisions de Grégoire (20 déc.) : avertir sans refuser ; comparer au patch près.
//
// La comparaison n'est pas recopiée dans codex.js : il appelle `versionPlusRecente` de
// js/init-inline.js (celle du bandeau de mise à jour). Le banc monte donc la VRAIE fonction,
// lue dans sa source, devant codex.js.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function laVraieComparaison() {
    const source = readFileSync(path.join(racine, 'js/init-inline.js'), 'utf8');
    const trouve = source.match(/function versionPlusRecente\(a, b\) \{[\s\S]*?\n\}\n/);
    if (!trouve) throw new Error('versionPlusRecente introuvable dans js/init-inline.js');
    return trouve[0];
}

let Codex;
beforeAll(() => {
    Codex = chargerCodex(null, {}, (source) => laVraieComparaison() + source).Codex;
});

describe('hors ligne, lot 1 · _codexPlusRecentQueLApp', () => {
    const cas = [
        ['plus récent au patch', '1.281.2', '1.281.1', true],
        ['plus récent à la mineure', '1.282.0', '1.281.9', true],
        ['plus récent à la majeure', '2.0.0', '1.999.9', true],
        ['égal', '1.281.1', '1.281.1', false],
        ['plus ancien au patch', '1.281.0', '1.281.1', false],
        ['plus ancien à la mineure', '1.280.5', '1.281.0', false],
        ['« 1.10.0 » contre « 1.9.0 » : numérique, pas alphabétique', '1.10.0', '1.9.0', true],
        ['« 1.9.0 » contre « 1.10.0 »', '1.9.0', '1.10.0', false],
        ['codex sans version', undefined, '1.281.1', false],
        ['codex à version nulle', null, '1.281.1', false],
        ['codex « inconnue »', 'inconnue', '1.281.1', false],
        ['codex au texte libre', 'la dernière', '1.281.1', false],
        ['codex à moitié numérique', '1.282.0-beta', '1.281.1', false],
        ['codex en nombre, pas en texte', 2, '1.281.1', false],
        ['application « inconnue »', '1.282.0', 'inconnue', false],
        ['application sans version', '1.282.0', undefined, false]
    ];
    for (const [nom, codex, app, attendu] of cas) {
        it(nom, () => {
            expect(Codex._codexPlusRecentQueLApp(codex, app)).toBe(attendu);
        });
    }

    it('sans la comparaison du bandeau (script absent), aucune question', () => {
        const seul = chargerCodex().Codex;
        expect(seul._codexPlusRecentQueLApp('1.282.0', '1.281.1')).toBe(false);
    });
});

describe('hors ligne, lot 1 · les mots de la fenêtre (HL1 à HL4)', () => {
    it('ouvrir : les deux numéros, « Ouvrir quand même »', () => {
        const f = Codex._fenetreVersionPlusRecente('1.282.0', '1.281.1', 'ouvrir');
        expect(f.titre).toBe('Ce codex vient d\'une version plus récente');
        expect(f.message).toBe(
            'Ce codex a été fait avec Luciole 1.282.0. Tu utilises Luciole 1.281.1.\n\n' +
            'Une version plus ancienne peut mal lire ce qu\'une version plus récente a ajouté. ' +
            'Mets Luciole à jour avant d\'ouvrir ce codex, si tu le peux.\n\n' +
            '« Annuler » ne touche à rien.');
        expect(f.texteConfirmer).toBe('Ouvrir quand même');
    });

    it('fusionner : « avant de fusionner ce codex », « Fusionner quand même »', () => {
        const f = Codex._fenetreVersionPlusRecente('1.282.0', '1.281.1', 'fusionner');
        expect(f.message).toContain('Mets Luciole à jour avant de fusionner ce codex, si tu le peux.');
        expect(f.message).not.toContain('d\'ouvrir');
        expect(f.texteConfirmer).toBe('Fusionner quand même');
    });
});

describe('hors ligne, lot 1 · le câblage (sentinelles statiques)', () => {
    const source = readFileSync(path.join(racine, 'js/codex.js'), 'utf8');

    it('ouvrir : la question vient avant le pré-vol, la garde de modèle antérieur et la sortie de la démo', () => {
        const c = tranche(source, 'async function chargerCodex(fichierZip) {', 'function evaluerPrevolStockage(');
        const question = position(c, 'await _questionDeVersionAvantDOuvrir(manifeste, fichierZip);');
        expect(question).toBeGreaterThan(position(c, 'await validerCodex(fichierZip)'));
        expect(question).toBeLessThan(position(c, 'evaluerPrevolStockage('));
        expect(question).toBeLessThan(position(c, '_demanderStockagePersistantSansAttendre();'));
        expect(question).toBeLessThan(position(c, '_detecterModeleAnterieur('));
        expect(question).toBeLessThan(position(c, '_quitterLaDemoAvantDEcrire()'));
        expect(question).toBeLessThan(position(c, '_fileHandle = null'));
    });

    it('ouvrir : « Annuler » sort par les mots de la garde de modèle antérieur', () => {
        const c = tranche(source, 'async function _questionDeVersionAvantDOuvrir(', '\n}\n');
        expect(c).toContain('_confirmerVersionPlusRecente(manifeste, \'ouvrir\'');
        expect(c).toContain('throw new Error(\'Import annulé : ton espace de travail n\\\'a pas été modifié.\');');
    });

    it('fusionner : la question vient avant la garde de modèle antérieur', () => {
        const c = tranche(source, 'async function actionFusionner() {', '_analyserFusion(donneesLocales');
        const question = position(c, '_confirmerVersionPlusRecente(externe.manifeste || null, \'fusionner\'');
        expect(question).toBeGreaterThan(position(c, 'await lireCodexExterne(fichier)'));
        expect(question).toBeLessThan(position(c, 'await _passerLaGardeALaFusion('));   // la garde, dans sa fonction depuis la 1.318.1
    });

    it('comparer : aucune question (rien n\'est écrit)', () => {
        const c = tranche(source, 'async function actionComparer() {', '\n}\n');
        expect(c).toContain('lireCodexExterne(');
        expect(c).not.toContain('_confirmerVersionPlusRecente');
    });

    it('le refus de format (formatVersion) reste tel quel', () => {
        expect(source).toContain('if (manifeste.formatVersion > FORMAT_VERSION) {');
    });
});
