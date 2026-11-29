import { describe, it, expect } from 'vitest';
import { poserFicheDeuxBlocs } from './_helpers/fiche-deux-blocs-de-banc.js';

// #339 (15 oct. 2026, verdict de Cowork, point 3) — L'ÉCRAN DES CATÉGORIES NE PROPOSE PLUS LA TERMINALE PARMI LES
// OBLIGATOIRES, et ne la compte plus dans « 35 % ÷ N ».
//
// Depuis le correctif du zéro fantôme (sentinelle-339-terminale-obligatoire-zero-fantome), le calcul de la note
// écarte la terminale des obligatoires, en provisoire comme en final. L'écran affichait encore « 35 % ÷ 3 » pour un
// calcul qui divise par 2. Une configuration d'avant qui porte la terminale cochée n'est pas réécrite : la marque
// reste en base, inerte pour l'écran comme pour le calcul.
//
// ↻ 29 nov. 2026 (calcul hybride unique) : les deux listes de cases de l'écran des catégories sont parties ; la liste
// unique « Où va chaque production » et les lignes d'état des deux cartes les remplacent
// (js/pratiques/fiche-deux-blocs.js). Les trois mêmes règles y sont jugées : la terminale n'est pas dans la liste,
// la part d'une obligatoire divise par 2, rien n'est réécrit.
//
// Break-test (rejoué le 29 nov.) : ne plus retirer la terminale de `rangerLesProductions` → 11,67 au lieu de 17,5.

const PRODUCTIONS = [
    { id: 'S1', titre: 'Artefact 1', type: 'artefact-portfolio', categorie: 'selection' },
    { id: 'O1', titre: 'Artefact 2', type: 'artefact-portfolio', categorie: 'obligatoire' },
    { id: 'O2', titre: 'Artefact 3', type: 'artefact-portfolio', categorie: 'obligatoire' },
    { id: 'PF', titre: 'Portfolio', type: 'portfolio', ponderation: 60 },
    // Une configuration d'avant le lot : la terminale cochée « obligatoire ».
    { id: 'TERM', titre: 'Évaluation terminale', type: 'terminale', ponderation: 40, categorie: 'obligatoire' }
];

const CONFIGURATION = { portfolio: { methodeSelection: 'hybride', nombreARetenir: 3 },
    categories: { actif: true, selection: { nombreARetenir: 1, ponderation: 65 }, obligatoires: { ponderation: 35 } } };

function monter() {
    const productions = JSON.parse(JSON.stringify(PRODUCTIONS));
    const win = poserFicheDeuxBlocs({});
    const F = win.FicheDeuxBlocs;
    const terminalId = win.identifierProductionTerminale(productions).id;
    return { F, productions, rangement: F.rangerLesProductions(CONFIGURATION, productions, terminalId) };
}

describe('#339 — l\'écran des deux blocs : la terminale sort des obligatoires', () => {
    it('la liste ne propose pas la terminale ; la part d\'une obligatoire divise par 2, pas par 3', () => {
        const { F, rangement } = monter();
        const ids = rangement.lignes.map(l => l.production.id);
        expect(ids).not.toContain('TERM');
        expect(ids).toContain('O2');
        expect(rangement.lignes.filter(l => l.position === 'obligatoires').map(l => l.production.id)).toEqual(['O1', 'O2']);
        expect(F.lignesDEtat(F.etatDepuisConfiguration(CONFIGURATION), rangement).obligatoires)
            .toBe('2 productions dans ce bloc. Chaque production vaut 17,5\u00A0% de la note.');
    });

    it('le conteneur « Portfolio » n\'est pas dans la liste non plus', () => {
        expect(monter().rangement.lignes.map(l => l.production.id)).not.toContain('PF');
    });

    it('rien n\'est réécrit : la marque reste sur la production', () => {
        const { productions } = monter();
        expect(productions.find(p => p.id === 'TERM').categorie).toBe('obligatoire');
        expect(productions).toEqual(PRODUCTIONS);
    });
});
