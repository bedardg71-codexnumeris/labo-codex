import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// LA SALUTATION DE L'ACCUEIL (Grégoire, 10 déc. 2026) : « Bon matin Grégoire ! » juste avant « Aujourd'hui ».
// La formule suit l'heure ; le prénom vient du profil désigné (choisi, sinon actif ; jamais la démo,
// sinon le premier profil réel, comme le Cadre) ; « Luciole brillante » en mode anonymisé ; la formule seule sans profil.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(path.join(racine, 'js', 'accueil-aujourdhui.js'), 'utf8');

function charger({ enseignants = [], choisi = '', anonyme = false } = {}) {
    const window = { estModeAnonymisation: () => anonyme };
    const db = { getSync: (k, d) => (k === 'enseignants' ? enseignants : d) };
    const document = { getElementById: (id) => (id === 'v2-selectEnseignant' && choisi ? { value: choisi } : null) };
    new Function('window', 'db', 'document', source)(window, db, document);
    return window.AccueilAujourdhui;
}

const a = (h) => new Date(2026, 11, 10, h, 30);
const FIN = ' !';
const PROFS = [
    { id: 'demo', prenom: 'Primo', isDemo: true, actif: true },
    { id: 'p1', prenom: 'Alexis' },
    { id: 'p2', prenom: 'Grégoire', actif: true },
];

describe('la formule suit l’heure', () => {
    const A = charger();
    it('les quatre tranches et leurs bornes', () => {
        expect(A._formuleSelonHeure(5)).toBe('Bon matin');
        expect(A._formuleSelonHeure(11)).toBe('Bon matin');
        expect(A._formuleSelonHeure(12)).toBe('Bon après-midi');
        expect(A._formuleSelonHeure(17)).toBe('Bon après-midi');
        expect(A._formuleSelonHeure(18)).toBe('Bonsoir');
        expect(A._formuleSelonHeure(20)).toBe('Bonsoir');
        expect(A._formuleSelonHeure(21)).toBe('Bonne soirée');
        expect(A._formuleSelonHeure(0)).toBe('Bonne soirée');
        expect(A._formuleSelonHeure(4)).toBe('Bonne soirée');
    });
});

describe('le prénom', () => {
    it('le profil marqué actif, jamais celui de la démo', () => {
        expect(charger({ enseignants: PROFS })._salutation(a(9))).toBe('Bon matin Grégoire' + FIN);
    });
    it('le profil choisi dans Cadre passe avant l’actif', () => {
        expect(charger({ enseignants: PROFS, choisi: 'p1' })._salutation(a(13))).toBe('Bon après-midi Alexis' + FIN);
    });
    it('aucun profil désigné : le premier profil réel, celui que le Cadre choisira ; jamais la démo', () => {
        const sansActif = [{ id: 'demo', prenom: 'Primo', isDemo: true }, { id: 'p1', prenom: 'Alexis' }, { id: 'p3', prenom: 'Camille' }];
        expect(charger({ enseignants: sansActif })._salutation(a(19))).toBe('Bonsoir Alexis' + FIN);
    });
    it('aucun profil réel : la formule seule', () => {
        expect(charger({ enseignants: [{ id: 'demo', prenom: 'Primo', isDemo: true }] })._salutation(a(19))).toBe('Bonsoir' + FIN);
    });
    // 13 déc. 2026 (Grégoire, iPad) : au chargement, le menu du Cadre est vide et le profil unique n'est pas marqué
    // actif ; le prénom ne paraissait qu'après un aller-retour dans la navigation.
    it('un seul profil réel, ni choisi ni actif : son prénom quand même', () => {
        const seul = [{ id: 'p1', prenom: 'Grégoire' }, { id: 'demo', prenom: 'Primo', isDemo: true, actif: true }];
        expect(charger({ enseignants: seul })._salutation(a(21))).toBe('Bonne soirée Grégoire' + FIN);
    });
    it('en mode anonymisé : Luciole brillante, jamais le vrai prénom', () => {
        const s = charger({ enseignants: PROFS, anonyme: true })._salutation(a(22));
        expect(s).toBe('Bonne soirée Luciole brillante' + FIN);
        expect(s).not.toContain('Grégoire');
    });
});

describe('la place', () => {
    it('la salutation précède le titre « Aujourd’hui »', () => {
        const i = source.indexOf('<p class="auj-salutation">');
        expect(i).toBeGreaterThan(-1);
        expect(source.indexOf('id="auj-b1">Aujourd’hui</h3>')).toBeGreaterThan(i);
    });
});
