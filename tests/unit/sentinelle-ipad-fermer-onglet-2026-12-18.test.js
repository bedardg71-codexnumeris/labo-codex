import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerCodex } from './_helpers/charger-codex.js';

/**
 * 18 déc. 2026 — sur iPad, le sélecteur de fichiers laisse au navigateur une copie du codex
 * choisi, que seule la fermeture de l'onglet rend (mesuré dans Safari : 4,3 Go → 6,14 Go
 * codex ouvert → 5,08 Go onglet fermé ; recharger la page ne rend rien). Après une ouverture
 * complète, l'iPad demande donc de fermer l'onglet. Mots acceptés par Grégoire le 18 déc.
 * 2026 (11 h 13), tenus en entier.
 */

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(path.join(racine, 'js', 'codex.js'), 'utf-8');

function corpsDe(nom) {
    const debut = source.indexOf('function ' + nom + '(');
    expect(debut, nom + ' introuvable').toBeGreaterThan(-1);
    const suite = source.indexOf('\n}\n', debut);
    return source.slice(debut, suite);
}

let win;
beforeAll(() => {
    win = chargerCodex();
});

describe('iPad — fermer l\'onglet après l\'ouverture d\'un codex', () => {

    it('les mots, en entier', () => {
        expect(win.Codex.construireInviteFermerOnglet('codex-601-101.zip', '896,5 Mo')).toEqual({
            titre: 'Ferme cet onglet',
            message: 'Codex chargé depuis « codex-601-101.zip » (896,5 Mo).'
                + '\n\nTon fichier de codex n\'a pas changé : garde-le, c\'est ta copie hors de l\'application.'
                + '\n\nSur iPad, le navigateur garde une copie de ce fichier tant que cet onglet reste ouvert. '
                + 'Ferme l\'onglet, puis rouvre Luciole : tes données y seront et l\'espace sera rendu.',
            texteConfirmer: 'Recharger sans fermer'
        });
    });

    it('l\'ouverture d\'un fichier passe par la suite commune, plus par sa propre fenêtre', () => {
        const ouverture = corpsDe('_ouvrirLeFichierChoisi');
        expect(ouverture).toContain('await _proposerLaSuiteDeLOuverture(fichier, bilan, avisAPart)');   // #1020 (22 déc. 2026) : l'avis d'un codex à part rouvert, dit dans la même fenêtre
        expect(ouverture).not.toContain('Recharger la page');
    });

    it('seuls l\'iPad et l\'iPhone reçoivent l\'invite ; une ouverture incomplète garde son bilan', () => {
        const suite = corpsDe('_proposerLaSuiteDeLOuverture');
        expect(suite).toContain('if (!bilan && _selecteurLaisseUneCopie())');
        expect(suite).toContain('uiDialogues.informer(');
        // Un toucher à côté fermait la fenêtre et rechargeait (vécu le 18 déc., 17 h 50).
        expect(suite).toContain('boutonSeul: true');
        expect(suite).toContain('Recharger la page pour appliquer les données ?');
        const garde = corpsDe('_selecteurLaisseUneCopie');
        expect(garde).toContain("ici.appareil === 'iPad' || ici.appareil === 'iPhone'");
    });
});
