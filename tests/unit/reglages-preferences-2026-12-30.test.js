/**
 * RÉGLAGES › PRÉFÉRENCES (30 déc. 2026, Grégoire) : l'ordre des cartes, deux cartes sans effet retirées, et trois
 * réglages pour les lucioles de l'en-tête au lieu de quinze.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { JSDOM } from 'jsdom';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const doc = new JSDOM(lire('index.html')).window.document;
const page = doc.getElementById('reglages-preferences');
const titres = (racine, sel) => [...racine.querySelectorAll(sel)].map((t) => t.textContent.trim());

const ORDRE = ["Chaînes d'étapes", 'Outils de saisie', 'Sécurité', 'Compteur de pages', 'Expérience visuelle'];

describe('Réglages › Préférences', () => {
    it('les cartes, dans l\'ordre décidé par Grégoire', () => {
        expect(titres(page, '.carte > h3')).toEqual(ORDRE);
    });

    it('la case des chaînes d\'étapes est dans la première carte, et une seule fois dans la page', () => {
        const cases = doc.querySelectorAll('#v2-pref-chaines-etapes');
        expect(cases.length).toBe(1);
        expect(cases[0].closest('.carte').querySelector('h3').textContent.trim()).toBe(ORDRE[0]);
    });

    it('« Personnaliser les préférences », dans l\'Aide, nomme les mêmes cartes dans le même ordre', () => {
        expect(titres(doc.getElementById('accordeon-aide-preferences'), 'li > strong:first-child')).toEqual(ORDRE);
    });

    it('les lucioles de l\'en-tête : une case, deux glissières', () => {
        expect([...doc.querySelectorAll('#lucioles-reglages input')].map((i) => i.id)).toEqual(['luc-actives', 'luc-nombre', 'luc-intensite']);
    });

    it('le système scolaire et l\'ouverture directe : ni défaut, ni écriture, ni lecture', () => {
        for (const f of ['js/preferences.js', 'js/preferences-v2.js', 'js/accueil.js', 'js/init-inline.js', 'js/main.js']) {
            const code = lire(f).replace(/^\s*\/\/.*$/gm, '');
            expect(code, f).not.toMatch(/sisDefaut|modeExpert|definirModeExpert|v2-pref-sis/);
        }
    });
});
