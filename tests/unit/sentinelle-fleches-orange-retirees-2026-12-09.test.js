import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// LES FLÈCHES ORANGE DE PREMIER USAGE SONT TOUTES RETIRÉES (décision de Grégoire, 9 déc. 2026, 17 h 23 : « Faisons
// disparaître toutes les flèches orange. »). Les six qui restaient après le retrait de celle de la pratique (4 déc.) :
// première grille, première échelle, première cartouche, première production, saisie des présences, palette Tampons
// (recensées dans plans de travail/RAPPORT-2026-12-04-points-i-reunion.md). Le mécanisme (mode « autoReveal » de
// js/accompagnement.js, son hôte `fleche-didactique`, ses styles) n'avait plus d'appelant : il part avec elles.
// Ce banc remplace la sentinelle du 4 déc. (qui exigeait que les six restent) : il rougit si une flèche revient.
// Assumé : les clés `accompagnement-vu__*` déjà écrites chez les gens restent dans leur navigateur ; plus rien ne les lit.
// BREAK-TEST (9 déc. 2026) : sur les fichiers du sommet de la 1.270 (3e79f2d5), les quatre essais rougissent.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const moteur = sansCommentaires(lire('js', 'accompagnement.js'));

describe('flèches orange de premier usage · toutes retirées, avec leur mécanisme', () => {
    it('aucune des sept entrées n\'est au catalogue, aucun de leurs textes ne reste', () => {
        ['conception-grilles-nouvelle', 'conception-echelles-nouvelle', 'conception-cartouches-nouvelle',
            'conception-productions-nouvelle', 'suivi-presences-premiere-saisie', 'evaluations-annoter-tampons',
            'contexte-pratiques-nouvelle'].forEach((id) => expect(moteur, id).not.toContain(id));
        ['Clique ici pour créer ta première', 'Clique dans une cellule pour saisir des périodes de présence',
            'Tu peux apposer des tampons pour commenter rapidement'].forEach((t) => expect(moteur, t).not.toContain(t));
    });

    it('le moteur d\'accompagnement n\'a plus de mode autoReveal ni d\'API de flèche', () => {
        expect(moteur).not.toMatch(/autoReveal|AutoReveal/);
        expect(moteur).not.toMatch(/afficherFleche|masquerFleche|masquerFlecheDidactique/);
        expect(moteur).not.toContain('fleche-didactique');
    });

    it('aucun fichier de js/ n\'appelle une flèche', () => {
        const fichiers = readdirSync(path.join(racine, 'js'), { recursive: true }).filter((f) => String(f).endsWith('.js'));
        expect(fichiers.length).toBeGreaterThan(50);
        fichiers.forEach((f) => {
            const s = sansCommentaires(lire('js', String(f)));
            expect(s, String(f)).not.toMatch(/accompagnement\.(afficherFleche|masquerFleche)|masquerFlecheDidactique|fleche-didactique/);
        });
    });

    it('les styles de la flèche sont partis', () => {
        const css = readdirSync(path.join(racine, 'css')).filter((f) => f.endsWith('.css'));
        expect(css.length).toBeGreaterThan(3);
        css.forEach((f) => expect(sansCommentaires(lire('css', f)), f).not.toMatch(/fleche-didactique|fleche-oscille|fleche-cible-pulse/));
        expect(sansCommentaires(lire('index.html'))).not.toContain('fleche-didactique');
    });
});
