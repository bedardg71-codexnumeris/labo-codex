/**
 * SENTINELLE — LE JOURNAL DE BORD ÉCHAPPE CE QU'IL AFFICHE (8 déc. 2026).
 *
 * Trouvé en faisant #814 : `afficherJournal` posait le nom de l'élève et le
 * titre de la production dans `innerHTML` sans `echapperHtml` (règle 1 de
 * CLAUDE.md), et `formaterEntreeJournal` faisait de même pour l'action
 * inconnue, les niveaux et le type de jeton, qui voyagent dans le codex.
 *
 * BREAK-TEST (fait le 8 déc. 2026) : retirer `echapperHtml` autour de
 * `nomEtudiant` → A rouge ; autour de `label` → B rouge.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = readFileSync(path.resolve(__dirname, '..', '..', 'js', 'journal.js'), 'utf8');
const PIEGE = '<img src=x data-piege="1">';

function monter(evaluation) {
    const dom = new JSDOM('<!DOCTYPE html><body></body>', { runScripts: 'outside-only' });
    const w = dom.window;
    w.obtenirDonneesSelonMode = () => [evaluation];
    w.notifications = { erreur() {}, succes() {} };
    w.formaterNotePourcentage = (n) => String(n);
    // La vraie règle de js/config.js : textContent → innerHTML, puis les guillemets.
    w.eval('function echapperHtml(t){ if (t == null) return ""; var d = document.createElement("div"); d.textContent = String(t); return d.innerHTML.replace(/"/g, "&quot;").replace(/\'/g, "&#39;"); }');
    w.eval(SOURCE);
    return w;
}

describe('journal de bord · rien de ce qui voyage n\'entre brut dans le HTML', () => {
    it('A — le nom de l\'élève et le titre de la production', () => {
        const w = monter({ id: 'E1', etudiantNom: PIEGE, productionNom: PIEGE, journal: [] });
        w.Journal.afficherJournal('E1');
        const overlay = w.document.getElementById('journal-modal-overlay');
        expect(overlay.querySelector('[data-piege]')).toBeNull();
        expect(overlay.querySelector('.journal-modal-sous-titre').textContent).toContain(PIEGE);
    });

    it('B — une action inconnue, les niveaux et le type de jeton', () => {
        const w = monter({ id: 'E2', etudiantNom: 'Alix Fictif', productionNom: 'Artefact fictif', journal: [
            { date: '2026-12-08T10:00:00', action: PIEGE, details: {} },
            { date: '2026-12-08T10:01:00', action: 'codes_idme', details: { criteres: [{ niveau: PIEGE }] } },
            { date: '2026-12-08T10:02:00', action: 'evaluation_fin', details: { niveauFinal: PIEGE } },
            { date: '2026-12-08T10:03:00', action: 'jeton_applique', details: { type: PIEGE } },
            { date: '2026-12-08T10:04:00', action: 'modification_post_reprise', details: { avant: { niveauFinal: PIEGE }, apres: { niveauFinal: 'M' } } },
        ] });
        w.Journal.afficherJournal('E2');
        const overlay = w.document.getElementById('journal-modal-overlay');
        expect(overlay.querySelectorAll('[data-piege]').length).toBe(0);
        expect(overlay.querySelectorAll('.journal-entree').length).toBe(5);
    });
});
