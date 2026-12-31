import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerCodex } from './_helpers/charger-codex.js';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// #335 Lot A — garde de modèle antérieur (import ET fusion), 11 juin 2026.
//
// Marqueur acté (D2) : pour chaque trimestre présent des deux côtés avec des
// données, si les coursId référencés par l'externe sont totalement DISJOINTS
// de ceux de l'espace courant, les deux états ne parlent pas du même modèle
// → garde BLOQUANTE avec choix (D3). Cas réels : incidents I1 (import codex
// iPad pré-chantier-D) et I3 (résurrection) — l'externe référençait
// COURS1766455789356 quand l'espace consolidé référençait h2026-….
// Un chevauchement même partiel = même lignée → pas d'alerte (un backup plus
// ancien du MÊME modèle reste importable sans bruit).

let local;
const dbStub = {
    ready: true,
    init: async () => {},
    get: async (k, def = null) => (k in local ? local[k] : def),
    set: async () => {},
    remove: async () => {},
    flush: async () => {},
    keys: async () => Object.keys(local),
    getSync: (k, def = null) => (k in local ? local[k] : def),
    setSync: (k, v) => { local[k] = v; }
};

let Codex;
beforeAll(() => {
    Codex = chargerCodex(dbStub).Codex;
});

beforeEach(() => {
    // Espace local : modèle consolidé (le vrai cas du 11 juin)
    local = {
        h2026_productions: [{ id: 'P1', coursId: 'h2026-601-101-MQ-00001' }],
        h2026_evaluationsSauvegardees: [{ id: 'E1', coursId: 'h2026-601-101-MQ-00001' }],
        h2026_groupesCours: [{ id: 'GC1', coursId: 'h2026-601-101-MQ-00001' }]
    };
});

describe('#335 A · _detecterModeleAnterieur (fonctionnel)', () => {

    it('externe au modèle DISJOINT → suspect (repro incidents I1/I3)', () => {
        const externe = {
            h2026_productions: [{ id: 'VP1', coursId: 'COURS1766455789356' }],
            h2026_evaluationsSauvegardees: [{ id: 'VE1', coursId: 'COURS1766455789356' }],
            h2026_groupesCours: [{ id: 'VGC', coursId: 'COURS1766455789356' }]
        };
        const det = Codex._detecterModeleAnterieur(externe, { dateDerniereModification: '2026-06-10' });
        expect(det).not.toBeNull();
        expect(det.suspects).toHaveLength(1);
        expect(det.suspects[0].trimestre).toBe('h2026');
        expect(det.suspects[0].externes).toContain('COURS1766455789356');
        expect(det.dateExterne).toBe('2026-06-10');
    });

    it('chevauchement même partiel → même lignée, pas d\'alerte', () => {
        const externe = {
            h2026_productions: [
                { id: 'P1', coursId: 'h2026-601-101-MQ-00001' },   // commun
                { id: 'P2', coursId: 'COURS_AUTRE' }
            ],
            h2026_evaluationsSauvegardees: [],
            h2026_groupesCours: []
        };
        expect(Codex._detecterModeleAnterieur(externe, null)).toBeNull();
    });

    it('espace local VIDE pour le trimestre → rien à protéger, pas d\'alerte', () => {
        local = {};   // premier lancement / espace neuf
        const externe = {
            h2026_productions: [{ id: 'P1', coursId: 'COURS_VIEUX' }]
        };
        expect(Codex._detecterModeleAnterieur(externe, null)).toBeNull();
    });

    it('externe sans données pour le trimestre → pas d\'alerte', () => {
        const externe = { h2026_productions: [], h2026_groupesCours: [] };
        expect(Codex._detecterModeleAnterieur(externe, null)).toBeNull();
    });

    it('codex d\'un AUTRE trimestre (archive a2025) → aucun trimestre commun, pas d\'alerte', () => {
        const externe = {
            a2025_productions: [{ id: 'P1', coursId: 'a2025-601-101-MQ-00001' }]
        };
        expect(Codex._detecterModeleAnterieur(externe, null)).toBeNull();
    });

    it('multi-trimestres : seul le trimestre divergent est signalé', () => {
        local.a2025_productions = [{ id: 'AP', coursId: 'a2025-OK' }];
        const externe = {
            a2025_productions: [{ id: 'AP', coursId: 'a2025-OK' }],            // aligné
            h2026_productions: [{ id: 'VP', coursId: 'COURS1766455789356' }]   // divergent
        };
        const det = Codex._detecterModeleAnterieur(externe, null);
        expect(det.suspects.map(s => s.trimestre)).toEqual(['h2026']);
    });

});

describe('#335 A · câblage des gardes (sentinelle statique)', () => {

    const src = readFileSync(path.join(racine, 'js/codex.js'), 'utf8');

    it('chargerCodex : garde AVANT toute écriture de la phase données', () => {
        const idxGarde = src.indexOf("_detecterModeleAnterieur(donnees, manifeste)");
        const idxEcriture = src.indexOf('var entreesData = Object.entries(donnees)');
        expect(idxGarde).toBeGreaterThan(-1);
        expect(idxEcriture).toBeGreaterThan(-1);
        expect(idxGarde).toBeLessThan(idxEcriture);
    });

    it('chargerCodex : Annuler → throw, espace non modifié', () => {
        expect(src).toMatch(/Import annulé : ton espace de travail n\\'a pas été modifié/);
    });

    it('actionFusionner : garde AVANT _analyserFusion', () => {
        // 1.318.1, C3 : la garde de la fusion vit dans `_passerLaGardeALaFusion`, appelée par actionFusionner.
        expect(tranche(src, 'async function _passerLaGardeALaFusion(', '\n}\n')).toContain('_detecterModeleAnterieur(externe.donnees');
        const idxGarde = src.indexOf('if (!(await _passerLaGardeALaFusion(externe, donneesLocales, fichier && fichier.name))) {');
        const idxAnalyse = src.indexOf('var analyse = _analyserFusion(donneesLocales');
        expect(idxGarde).toBeGreaterThan(-1);
        expect(idxAnalyse).toBeGreaterThan(-1);
        expect(idxGarde).toBeLessThan(idxAnalyse);
    });

    it('les modales nomment le fichier source (demande Grégoire, 11 juin)', () => {
        // Garde import : nom passé depuis fichierZip ; garde fusion : depuis fichier.
        expect(src).toMatch(/_fenetreModeleAnterieur\(detectionModele, 'remplacer', fichierZip && fichierZip\.name, /);
        expect(src).toMatch(/_fenetreModeleAnterieur\(detection, 'fusionner', nomFichier, /);
        // Confirm final d'ouverture : « Codex chargé depuis "…" »
        expect(src).toMatch(/Codex chargé depuis/);
    });

});

// #1314 (texte validé par Grégoire le 20 déc. 2026) — la fenêtre de la garde, dans des mots qu'un·e
// enseignant·e lit : les cours par leur sigle, sinon leur titre ; le trimestre par son nom ; la date
// en toutes lettres ; ni identifiant interne, ni majuscules d'alarme, ni rappel d'un incident.
describe('#1314 · la fenêtre « Ce fichier ne parle pas des mêmes cours »', () => {

    const DETECTION = {
        suspects: [{ trimestre: 'a2026', externes: ['COURS-1', 'COURS-2'], locaux: ['COURS-3'] }],
        dateExterne: '2026-12-18T15:04:05.000Z'
    };
    const NOMS = {
        cours: { 'COURS-1': '601-101-MQ', 'COURS-2': '601-102-MQ', 'COURS-3': '601-103-MQ' },
        trimestres: { a2026: 'Automne 2026' }
    };

    it('ouverture : le texte validé, mot pour mot', () => {
        const f = Codex._fenetreModeleAnterieur(DETECTION, 'remplacer', 'mon-codex.zip', NOMS);
        expect(f.titre).toBe('Ce fichier ne parle pas des mêmes cours');
        expect(f.texteConfirmer).toBe('Remplacer');
        expect(f.message).toBe(
            'Fichier : « mon-codex.zip », modifié le 18 décembre 2026.\n\n' +
            'Pour Automne 2026, ce fichier porte 601-101-MQ, 601-102-MQ ; ton espace porte 601-103-MQ. ' +
            'Aucun cours n\'est commun aux deux.\n\n' +
            'Ce fichier vient peut-être d\'un autre appareil ou d\'une ancienne sauvegarde. ' +
            '« Remplacer » met son contenu à la place de ton espace : ce que ton espace porte et que le fichier n\'a pas sera retiré.\n\n' +
            '« Annuler » ne touche à rien.');
    });

    it('fusion : la phrase du milieu et le bouton changent, rien d\'autre', () => {
        const ouverture = Codex._fenetreModeleAnterieur(DETECTION, 'remplacer', 'mon-codex.zip', NOMS);
        const fusion = Codex._fenetreModeleAnterieur(DETECTION, 'fusionner', 'mon-codex.zip', NOMS);
        expect(fusion.titre).toBe(ouverture.titre);
        expect(fusion.texteConfirmer).toBe('Fusionner');
        expect(fusion.message).toBe(ouverture.message.replace(
            '« Remplacer » met son contenu à la place de ton espace : ce que ton espace porte et que le fichier n\'a pas sera retiré.',
            '« Fusionner » réunira deux espaces qui ne parlent pas des mêmes cours.'));
    });

    it('aucun identifiant interne : un cours sans sigle ni titre est compté, jamais montré', () => {
        const f = Codex._fenetreModeleAnterieur({
            suspects: [{ trimestre: 'h2026', externes: ['COURS1766455789356'], locaux: ['h2026-601-101-MQ-00001', 'X9', 'X8'] }],
            dateExterne: null
        }, 'remplacer', 'vieux.zip', { cours: { 'h2026-601-101-MQ-00001': '601-101-MQ' }, trimestres: {} });
        expect(f.message).not.toMatch(/COURS1766455789356|h2026|X9|X8/);
        expect(f.message).toContain('Fichier : « vieux.zip ».\n\n');
        expect(f.message).toContain('Pour Hiver 2026, ce fichier porte un cours sans nom ; ton espace porte 601-101-MQ, 2 cours sans nom.');
    });

    it('plus de trois cours : « et N autres »', () => {
        const noms = { cours: { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E' }, trimestres: {} };
        const f = (ext) => Codex._fenetreModeleAnterieur(
            { suspects: [{ trimestre: 'e2027', externes: ext, locaux: ['a'] }], dateExterne: null }, 'remplacer', '', noms).message;
        expect(f(['b', 'c', 'd'])).toContain('Pour Été 2027, ce fichier porte B, C, D ; ton espace porte A.');
        expect(f(['b', 'c', 'd', 'e'])).toContain('ce fichier porte B, C, D et 1 autre ;');
        expect(f(['a', 'b', 'c', 'd', 'e'])).toContain('ce fichier porte A, B, C et 2 autres ;');
    });

    it('les noms se lisent dans le fichier ET dans l\'espace : sigle d\'abord, titre sinon', () => {
        local.cours = [{ id: 'h2026-601-101-MQ-00001', codeCours: '601-101-MQ', titre: 'Écriture et littérature' }];
        local.trimestres = [{ id: 'h2026', nom: 'Hiver 2026' }];
        const noms = Codex._nomsPourLaGarde({
            cours: [{ id: 'C-EXT', titre: 'Littérature québécoise' }],
            listeCours: [{ id: 'C-EXT-2', sigle: '601-103-MQ' }],
            trimestres: [{ id: 'h2026', nom: 'Hiver 2026 (fichier)' }]
        });
        expect(noms.cours).toEqual({ 'C-EXT': 'Littérature québécoise', 'C-EXT-2': '601-103-MQ', 'h2026-601-101-MQ-00001': '601-101-MQ' });
        expect(noms.trimestres).toEqual({ h2026: 'Hiver 2026 (fichier)' });
    });

    it('les anciens mots sont partis', () => {
        const src = readFileSync(path.join(racine, 'js/codex.js'), 'utf8');
        expect(src).not.toMatch(/Modèle antérieur détecté|MODÈLE DE DONNÉES|exactement le scénario des incidents/);
        // « Fusionner quand même » : parti de CETTE garde. Depuis le lot 1 du hors ligne (21 déc. 2026), c'est le bouton
        // d'une autre fenêtre (codex plus récent que l'application, `_fenetreVersionPlusRecente`) : on ne le cherche
        // donc plus dans tout le fichier, mais dans les mots de la garde de modèle antérieur.
        const garde = tranche(src, 'function _fenetreModeleAnterieur(', '\n}\n');
        expect(garde).toContain("texteConfirmer: fusion ? 'Fusionner' : 'Remplacer'");
        expect(garde).not.toMatch(/quand même/);
    });

});
