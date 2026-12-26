import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// #696 (1.296, lot C) — PARTAGER, C'EST DONNER UNE COPIE : une phrase au partage, une à la réception.
//
// Consigne du 23 déc. 2026 : jamais dans une fenêtre de suppression (décision du 3 sept.). La réception disait
// déjà que les documents reçus restent à part : la phrase est COMPLÉTÉE, pas doublée.
// Textes PROPOSÉS (T8, T9), à valider par Grégoire. Le rendu à l'écran : integration/partage-import-rendu.spec.js.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (rel) => readFileSync(path.join(RACINE, rel), 'utf8');
const db = { getSync: (k, d) => d, setSync() {} };

describe('#696 · les deux phrases', () => {
    it('au partage (T8)', () => {
        const w = chargerScript('js/partage-export.js', { db });
        expect(w.partageExport.TEXTE_COPIE_PARTAGEE)
            .toBe('La personne reçoit une copie. Ce qu\'elle en fait ne change rien à ton original.');
    });

    it('à la réception (T9) : la copie, et sa place à part', () => {
        const w = chargerScript('js/partage-import.js', { db });
        expect(w.partageImport.TEXTE_COPIE_RECUE)
            .toBe('C\'est une copie : ce que tu en fais ne change rien à l\'original. Elle reste à part, dans la section « Partagés ».');
    });
});

describe('#696 · où elles sont dites', () => {
    /** Le corps d'une fonction nommée, de son en-tête à la première accolade fermante en début de bloc. */
    function corps(src, entete, fin) {
        const debut = src.indexOf(entete);
        expect(debut, entete).toBeGreaterThan(-1);
        return src.slice(debut, src.indexOf(fin, debut));
    }

    it('la fenêtre de partage pose sa phrase, une fois', () => {
        const src = lire('js/partage-export.js');
        const fenetre = corps(src, 'function confirmerExport(', '// Point d\'entrée data-action');
        expect(fenetre.match(/TEXTE_COPIE_PARTAGEE/g)).toHaveLength(1);
        expect(fenetre).toMatch(/blocCopie\.id = 'partage-export-copie'/);
    });

    it('la fenêtre de réception pose la sienne, une fois, et l\'ancienne phrase est partie', () => {
        const src = lire('js/partage-import.js');
        const fenetre = corps(src, 'function afficherPrevisualisation(', 'function formaterDate(');
        expect(fenetre.match(/TEXTE_COPIE_RECUE/g)).toHaveLength(1);
        expect(src).not.toContain('Les items importés restent à part');
    });

    it('JAMAIS dans une fenêtre de suppression (décision du 3 sept. 2026)', () => {
        const srcImport = lire('js/partage-import.js');
        const retrait = corps(srcImport, 'partageImport.confirmerRetrait = function', 'partageImport.rafraichirSection = function');
        expect(retrait).not.toMatch(/TEXTE_COPIE|une copie :/);
        const srcSection = lire('js/partage-section.js');
        const supprimer = corps(srcSection, 'partageSection.supprimer = function', 'function rafraichirFenetre(');
        expect(supprimer).not.toMatch(/TEXTE_COPIE|ne change rien à/);
    });
});
