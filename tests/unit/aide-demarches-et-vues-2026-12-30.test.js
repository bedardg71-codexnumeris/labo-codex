import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';

// L'AIDE ET L'ACCUEIL UNIQUE (lot D, 30 déc. 2026) : ce que l'Aide nomme existe dans l'application, sous ce nom.
const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(resolve(RACINE, f), 'utf8');
const texte = (h) => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const index = lire('index.html');
const aide = texte(tranche(index, 'id="aide-commencer"', '<script src="js/'));
const demarches = lire('js/accueil-demarches.js');
const simple = lire('js/vue-simple.js');
const vues = lire('js/vues-ecrans.js');

describe('l’Aide, les démarches et les deux vues', () => {
    it.each([
        ['Construire une note', demarches], ['Tes démarches', demarches], ['(étape par étape)', demarches], ['Ajouter', demarches], ['Retirer', demarches],
        ['Rendre les notes finales', simple], ['Rouvrir les notes', simple], ['Vue concise', vues],
        ['Construire une grille', demarches], ['Construire une cartouche', demarches], ['Construire une autre grille', lire('js/demarche-grille.js')],
        ['Construire une autre cartouche', lire('js/demarche-cartouche.js')], ['Annuler', lire('js/accueil-outils.js')],
        // 1er janv. 2027 (1.320) : les deux démarches de la 1.319, et où va ce que chaque guide remet
        ['Construire une échelle', demarches], ['Planifier un cours', demarches], ['Ton point de départ', lire('js/demarche-carte.js')],
        ['Remplir ma pratique avec un résumé', simple + lire('js/pratique-resume.js')], ['Remplir ma fiche avec un texte', tranche(index, 'id="consignesFiche"', 'id="consignesFicheRetour"')]
    ])('« %s » se lit dans l’Aide et dans l’application', (mot, source) => {
        expect(aide.toLowerCase()).toContain(mot.toLowerCase());
        expect(source).toContain(mot);
    });
    it('les écrans que l’Aide dit à deux vues sont ceux qui en ont deux', () => {
        const bloc = tranche(simple, 'const COMPLETS = ', '});');
        const ids = [...new Set([...bloc.matchAll(/\['(\w+)', '([\w-]+)'\]/g)].map((m) => m[1] + '-' + m[2]))];
        expect(ids).toEqual(['calendrier-trimestre', 'conception-pratiques-notation', 'evaluations-tableau']);
        expect(aide).toContain('Trois écrans en ont deux : Cadre › Trimestre, Conception › Pratiques et Évaluation › Tableau de notation.');
    });
    it('l’Aide ne nomme plus les anciennes vues', () => {
        expect(aide).not.toMatch(/vue (simple|étendue)/i);
    });
});

// 2 janv. 2027 : un bouton renommé laissait l'ancien nom dans le skill qui y renvoie.
describe('les skills nomment les boutons de Luciole tels qu’ils sont', () => {
    it.each([
        ['pratique', 'Remplir ma pratique avec un résumé', 'js/pratique-resume.js'], ['pratique', 'Lire mon résumé', 'js/pratique-resume.js'],
        ['production', 'Remplir mes consignes avec un texte', 'js/demarche-production.js'], ['production', 'Remplir ma fiche avec un texte', 'index.html'],
        ['production', 'Répartir le texte', 'js/consignes-fiche.js']
    ])('%s : « %s »', (skill, mot, source) => {
        expect(lire(`js/skills/textes-finaux/skill-luciole-creation-de-${skill}.md`)).toContain(`« ${mot} »`);
        expect(lire(source)).toContain(mot);
    });
});
