/**
 * SENTINELLE #814 — LE JOURNAL DE BORD SE FERME AU DOIGT.
 *
 * Mesuré au navigateur le 10 sept. 2026 (iPad 820 × 1180) : la croix de
 * `.journal-modal-fermer` rendait 34 × 26 px, et c'était le SEUL chemin pour
 * fermer la fenêtre. Dans le rapport de #811, Grégoire touche le voile trois
 * fois de suite avant d'atteindre la croix.
 *
 * Le lot du 8 déc. 2026 suit le modèle de la fenêtre voisine, « Propriétés du
 * fichier » (`js/liste-evaluations.js`, même écran, même `modal-overlay`) :
 *   A — la croix est une cible d'au moins 44 × 44 px (skill design-interface) ;
 *   B — un toucher sur le voile, hors de la fenêtre, ferme le journal ;
 *   C — un toucher DANS la fenêtre ne la ferme pas ;
 *   D — rouvrir le journal ne double pas l'écouteur du voile (le voile
 *       survit aux ouvertures, seul son contenu est réécrit).
 * Échap n'est PAS ajouté : la fenêtre voisine ne le fait pas (rapport du lot).
 *
 * BREAK-TESTS (faits le 8 déc. 2026) : retirer l'écouteur du voile → B rouge ;
 * enlever `if (e.target === overlay)` → C rouge ; remettre `min-height` à 26px
 * → A rouge.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const SOURCE = readFileSync(path.join(racine, 'js', 'journal.js'), 'utf8');
const CSS = readFileSync(path.join(racine, 'styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

function monter() {
    const dom = new JSDOM('<!DOCTYPE html><body></body>', { runScripts: 'outside-only' });
    const w = dom.window;
    w.obtenirDonneesSelonMode = () => [{
        id: 'EVAL_FICTIVE', etudiantNom: 'Alix Fictif', productionNom: 'Artefact fictif',
        journal: [{ date: '2026-12-08T10:00:00', action: 'import', details: {} }],
    }];
    w.notifications = { erreur() {}, succes() {} };
    w.formaterNotePourcentage = (n) => String(n);
    w.echapperHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    w.eval(SOURCE);
    return w;
}

function cliquer(w, el) {
    el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
}

function px(corps, prop) {
    const m = new RegExp('(?:^|;|\\s)' + prop + '\\s*:\\s*(\\d+)px').exec(corps);
    return m ? Number(m[1]) : 0;
}

describe('#814 · le journal de bord se ferme au doigt', () => {
    it('A — la croix est une cible de 44 × 44 px au moins', () => {
        const m = /(?:^|\})\s*\.journal-modal-fermer\s*\{([^}]*)\}/m.exec(CSS);
        expect(m, 'bloc .journal-modal-fermer introuvable').not.toBeNull();
        expect(px(m[1], 'min-width')).toBeGreaterThanOrEqual(44);
        expect(px(m[1], 'min-height')).toBeGreaterThanOrEqual(44);
    });

    it('B — toucher le voile ferme le journal', () => {
        const w = monter();
        w.Journal.afficherJournal('EVAL_FICTIVE');
        const overlay = w.document.getElementById('journal-modal-overlay');
        expect(overlay.classList.contains('actif')).toBe(true);
        cliquer(w, overlay);
        expect(overlay.classList.contains('actif')).toBe(false);
    });

    it('C — toucher la fenêtre elle-même ne la ferme pas', () => {
        const w = monter();
        w.Journal.afficherJournal('EVAL_FICTIVE');
        const overlay = w.document.getElementById('journal-modal-overlay');
        cliquer(w, overlay.querySelector('.journal-modal-corps'));
        cliquer(w, overlay.querySelector('.journal-modal'));
        expect(overlay.classList.contains('actif')).toBe(true);
    });

    it('D — rouvrir le journal ne pose pas un second écouteur', () => {
        const w = monter();
        let fermetures = 0;
        w.Journal.afficherJournal('EVAL_FICTIVE');
        w.Journal.fermerJournal();
        w.Journal.afficherJournal('EVAL_FICTIVE');
        const overlay = w.document.getElementById('journal-modal-overlay');
        // Chaque fermeture retire `actif` : on compte les retraits observés.
        const retirer = overlay.classList.remove.bind(overlay.classList);
        overlay.classList.remove = (...a) => { fermetures++; return retirer(...a); };
        cliquer(w, overlay);
        expect(fermetures).toBe(1);
        expect(w.document.querySelectorAll('#journal-modal-overlay').length).toBe(1);
    });
});
