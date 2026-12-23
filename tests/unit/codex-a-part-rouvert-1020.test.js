// #1020 (22 déc. 2026, 1.286) — rouvrir le codex à part reprend le nom habituel.
//
// LE DÉFAUT : `chargerCodex` adoptait le nom du manifeste, « … avant-suppression » ; les mises à jour suivantes
// s'écrivaient sous ce nom. La fenêtre, elle, disait déjà que tout l'espace recule (mots du 15 oct., inchangés).
// Ici : la règle du nom (fonction pure), l'avis, et le câblage lu dans la source. Le geste entier (écrire le codex
// à part, le rouvrir, mettre à jour) est jugé par tests/integration/codex-a-part-rouvert-1020.spec.js.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerCodex } from './_helpers/charger-codex.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(path.join(racine, 'js', 'codex.js'), 'utf8');
const win = chargerCodex();
const Codex = win.Codex;

/** Le corps d'une fonction de premier niveau, de sa signature à son accolade fermante en colonne 0. */
function corps(signature) {
    const i = source.indexOf(signature);
    expect(i, 'signature introuvable : ' + signature).toBeGreaterThan(-1);
    return source.slice(i, source.indexOf('\n}\n', i));
}

describe('#1020 · le nom habituel que porte un codex à part', () => {
    const nom = Codex._nomHabituelDuCodexAPart;

    it('depuis la 1.286, le manifeste le dit (`nomHabituel`)', () => {
        expect(nom({ nom: 'Mon codex avant-suppression', nomHabituel: 'Mon codex' })).toBe('Mon codex');
        // le champ prime, même si le nom a été changé à la main
        expect(nom({ nom: 'Autre chose', nomHabituel: 'Mon codex' })).toBe('Mon codex');
    });

    it('un fichier d\'avant : le suffixe exact « avant-suppression », en fin de nom seulement', () => {
        expect(nom({ nom: 'Mon codex avant-suppression' })).toBe('Mon codex');
        expect(nom({ nom: 'Codex A2026 — 601-101 avant-suppression' })).toBe('Codex A2026 — 601-101');
    });

    it('un codex ordinaire n\'est pas un codex à part : null, son nom reste le sien', () => {
        for (const m of [{ nom: 'Mon codex' }, { nom: 'avant-suppression de mes notes' }, { nom: 'Mon codex avant-suppression (copie)' },
            { nom: 'Mon codex-avant-suppression' }, { nom: ' avant-suppression' }, { nom: '' }, {}, null, { nom: 'X', nomHabituel: '   ' }, { nom: 'X', nomHabituel: 42 }]) {
            expect(nom(m), JSON.stringify(m)).toBeNull();
        }
    });
});

describe('#1020 · l\'avis d\'un codex à part rouvert', () => {
    it('dit l\'état retrouvé, le nom des prochaines mises à jour, et que le fichier mis à part reste intact', () => {
        const avis = Codex.construireAvisCodexAPartRouvert({ dateDerniereModification: '2026-12-20T15:00:00.000Z' }, 'Mon codex');
        expect(avis).toMatch(/^Ton espace est revenu à son état du \d{1,2}(er)? décembre 2026\. Tes prochaines mises à jour s'écriront dans « Mon codex » ; le fichier mis à part reste intact\.$/);
    });

    it('sans date lisible, l\'avis ne montre ni « Invalid Date » ni un blanc', () => {
        const avis = Codex.construireAvisCodexAPartRouvert({ dateDerniereModification: 'pas une date' }, 'Mon codex');
        expect(avis).toBe('Ton espace est revenu à son état d\'avant la suppression. Tes prochaines mises à jour s\'écriront dans « Mon codex » ; le fichier mis à part reste intact.');
    });
});

describe('#1020 · le câblage, lu dans la source', () => {
    it('le codex à part inscrit le nom habituel dans son manifeste ; la mise à jour ordinaire, non', () => {
        expect(corps('async function ecrireCodexAPartAvantSuppression(')).toContain('nom: _nomDuCodexAPart(), nomHabituel: _nomHabituelDuCodex()');
        expect(corps('async function genererCodex(')).toContain('_inscrireNomHabituel(manifeste, options.nomHabituel);');
        const appels = source.split('\n').filter((l) => /nomHabituel: /.test(l) && /genererCodex\(/.test(l));
        expect(appels).toHaveLength(1);
    });

    it('à l\'ouverture, l\'état adopte le nom habituel et non plus celui du manifeste', () => {
        const c = corps('async function chargerCodex(');
        expect(c).toContain('const nomHabituel = _nomHabituelDuCodexAPart(manifeste);');
        expect(c).toContain('_etat.nom = _nomAdopteALOuverture(manifeste, nomHabituel);');
        expect(c).not.toContain('_etat.nom = manifeste.nom;');
        expect(corps('function _nomAdopteALOuverture(')).toContain('return nomHabituel || manifeste.nom;');
    });

    it('le fichier d\'un codex à part n\'est jamais tenu : la mise à jour suivante ne peut pas le réécrire', () => {
        const c = corps('async function _ouvrirLeFichierChoisi(');
        const iLache = c.indexOf('if (resultat.nomHabituel) poignee = null;');
        const iAdopte = c.indexOf('if (poignee) _fileHandle = poignee;');
        expect(iLache).toBeGreaterThan(-1);
        expect(iAdopte).toBeGreaterThan(iLache);   // lâché AVANT le seul endroit où un fichier est adopté
        expect(c.split('_fileHandle = ').length - 1).toBe(1);
    });

    it('l\'avis est dit dans la fenêtre qui reste à l\'écran, sur l\'iPad comme ailleurs', () => {
        const c = corps('async function _proposerLaSuiteDeLOuverture(');
        expect(c).toContain('invite.message = enTete + invite.message;');
        expect(c).toContain('message: enTete + msgReload,');
    });

    it('la fenêtre d\'avant la suppression garde ses mots du 15 oct. (on n\'y touche pas)', () => {
        expect(corps('async function ecrireCodexAPartAvantSuppression(')).toContain(
            "'Le rouvrir ramènerait ce que tu supprimes, mais remettrait aussi le reste de tes données ' +");
    });
});
