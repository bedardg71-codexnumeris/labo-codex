import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// LA FLÈCHE « PREMIÈRE PRATIQUE DE NOTATION » EST RETIRÉE (4 déc. 2026, demande de Grégoire, relais du lot des points « i »).
// Elle s'allumait sur Conception › Pratiques de notation, sous « + Nouvelle pratique », tant qu'aucune pratique n'était
// dans la bibliothèque. Les six autres flèches du même bloc restent : leur sort attend Grégoire (recensées dans
// plans de travail/RAPPORT-2026-12-04-points-i-reunion.md). Ce banc rougit si la flèche revient, ou si l'une des six part
// sans décision.
// BREAK-TEST (4 déc. 2026) : sur le fichier d'avant le retrait, les trois essais rougissent ; en retirant
// l'entrée des tampons, le troisième rougit.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(path.join(racine, 'js', 'accompagnement.js'), 'utf8');
const sansCommentaires = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('flèches didactiques · celle de la première pratique de notation est retirée', () => {
    it('l\'entrée n\'est plus au catalogue', () => {
        expect(sansCommentaires).not.toContain('contexte-pratiques-nouvelle');
    });

    it('son texte ne s\'affiche plus, et aucune flèche ne vise « + Nouvelle pratique »', () => {
        expect(sansCommentaires).not.toContain('première pratique de notation');
        expect(sansCommentaires).not.toMatch(/cibleSelector:[^\n]*creerNouvellePratique/);
    });

    it('les six autres flèches du bloc restent, dans leur ordre', () => {
        const ids = [...sansCommentaires.matchAll(/'([a-z-]+)': \{\s*autoReveal: \{/g)].map((m) => m[1]);
        expect(ids).toEqual(['conception-grilles-nouvelle', 'conception-echelles-nouvelle', 'conception-cartouches-nouvelle',
            'conception-productions-nouvelle', 'suivi-presences-premiere-saisie', 'evaluations-annoter-tampons']);
    });
});
