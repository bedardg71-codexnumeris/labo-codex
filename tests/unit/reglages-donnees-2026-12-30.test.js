/**
 * RÉGLAGES › DONNÉES (30 déc. 2026, Grégoire) : six cartes regroupées en quatre, nommées par l'intention.
 * Aucune fonction retirée : chaque geste est tenu ici, dans sa carte.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { JSDOM } from 'jsdom';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const doc = new JSDOM(lire('index.html')).window.document;
const page = doc.getElementById('reglages-donnees');
const cartes = [...page.querySelectorAll('.carte')];
const titre = (c) => c.querySelector('h3').textContent.trim();

const GESTES = {
    'Partager avec des collègues': ['exporterConfigurationComplete', 'ouvrirModalImport', 'partageImport.ouvrirSelecteurFichier'],
    'Archives': ['ReserveOuvrir.actionOuvrir', 'ReserveReglages.rafraichir'],
    'Recherche': ['CodexDataUI.actionOuvrirExtraction', 'exporterFormatRecherche', 'telechargerTableCorrespondance'],
    'Maintenance': ['lancerReconstructionRetroactive', 'confirmerNettoyageSnapshots', 'reinitialiserDonnees',
        'effacerLucioleDeCetAppareil', 'verifierCopiesLiees', 'chercherFichiersRestes']
};

describe('Réglages › Données', () => {
    it('quatre cartes, dans l\'ordre décidé par Grégoire', () => {
        expect(cartes.map(titre)).toEqual(Object.keys(GESTES));
    });

    it('chaque geste est dans sa carte, et nulle part ailleurs dans la page', () => {
        for (const [nom, gestes] of Object.entries(GESTES)) {
            for (const g of gestes) {
                const porteurs = [...page.querySelectorAll(`[data-action="${g}"]`)].map((b) => titre(b.closest('.carte')));
                expect([...new Set(porteurs)], g).toEqual([nom]);
            }
        }
    });

    it('les zones que le code remplit sont là, une fois chacune', () => {
        for (const id of ['reserve-reglages-dossier-contenu', 'reserve-reglages-resume', 'reserve-reglages-table-conteneur', 'codex-data-stats',
            'partage-zone-depot', 'partage-fichier-import', 'partage-imports-liste', 'v2-snapshots-contexte-groupe-cours',
            'v2-stat-snapshots-hebdo', 'v2-stat-snapshots-interventions', 'v2-stat-derniere-capture', 'select-type-ressource']) {
            expect(doc.querySelectorAll('#' + id).length, id).toBe(1);
            expect(page.querySelector('#' + id), id).not.toBeNull();
        }
    });

    it('chaque bulle de la page existe', () => {
        const bulles = lire('js/accompagnement-contenu-hover.js');
        for (const el of page.querySelectorAll('[data-tooltip]')) expect(bulles).toContain(`'${el.dataset.tooltip}':`);
    });
});
