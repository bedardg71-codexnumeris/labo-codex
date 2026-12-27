/**
 * SENTINELLE #1083 (1.300, lot D) — DEUX ÉCARTS DU SUIVI, TENUS.
 *
 * 6.5   Le geste sur une case « Inclure… » du rapport du profil écrivait `preferencesRapport` sans rien dire :
 *       il annonce maintenant « Enregistré » (`annoncerEcritureUsager`), comme « Mes notes ». Le rendu n'écrit toujours rien
 *       (tenu par `audit-sous-onglets-suivi-2026-09-06`, P-1).
 * 6.119 Dans la barre d'actions de la saisie des présences, « Rapport » est juste à gauche de « Confirmer la
 *       séance » : l'état de la séance (« Séance non saisie ») passe devant, il ne s'intercale plus.
 *
 * Break-tests (24 déc. 2026) : retirer l'annonce de `sauvegarderPreferencesRapport` → 6.5 rougit ; remettre le
 * span `#etat-seance-presences` entre les deux boutons → 6.119 rougit.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { monter, storeBase, elementDom } from './_helpers/bac-suivi.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DA = '2000001';

describe('#1083 (6.5) · les cases du rapport du profil annoncent leur écriture', () => {
    function monterRapport() {
        const store = storeBase();
        const elements = {};
        for (const s of ['identification', 'assiduite', 'completion', 'performance', 'jetons', 'date']) elements['inclure-' + s + '-' + DA] = elementDom({ checked: s !== 'jetons' });
        const b = monter(store, { modules: ['js/profil-etudiant-rapport.js'], elements });
        b.annonces = [];
        b.win.annoncerEcritureUsager = (cle) => b.annonces.push(cle);
        return b;
    }

    it('le geste écrit les six cases et annonce la clé du trimestre', () => {
        const b = monterRapport();
        b.win.sauvegarderPreferencesRapport(DA);
        expect(b.store.test_preferencesRapport).toEqual({ identification: true, assiduite: true, completion: true, performance: true, jetons: false, date: true });
        expect(b.annonces).toEqual(['test_preferencesRapport']);
    });
});

describe('#1083 (6.119) · « Rapport » est juste à gauche de « Confirmer la séance »', () => {
    it('dans la barre : l’état de la séance, puis « Rapport », puis « Confirmer la séance », sans rien entre les deux boutons', () => {
        const html = readFileSync(path.join(RACINE, 'index.html'), 'utf8');
        const debut = html.indexOf('id="actions-presences-bar"');
        expect(debut).toBeGreaterThan(-1);
        const barre = html.slice(debut, html.indexOf('id="btnVerrouillerSaisiePresences"', debut));
        const etat = barre.indexOf('id="etat-seance-presences"');
        const rapport = barre.indexOf('data-action="ouvrirModaleRapportPresences"');
        const confirmer = barre.indexOf('data-action="confirmerSeancePresences"');
        expect(etat).toBeGreaterThan(-1);
        expect(etat).toBeLessThan(rapport);
        expect(rapport).toBeLessThan(confirmer);
        // Entre la fin du bouton « Rapport » et le début du bouton suivant : du blanc, rien d'autre.
        const finRapport = barre.indexOf('</button>', rapport) + '</button>'.length;
        const boutonSuivant = barre.lastIndexOf('<button', confirmer);
        expect(barre.slice(finRapport, boutonSuivant).trim()).toBe('');
    });
});
