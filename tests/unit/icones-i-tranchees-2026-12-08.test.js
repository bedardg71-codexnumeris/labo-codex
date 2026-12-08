/**
 * LES 13 ICÔNES « i » DE L'ANCIENNE FORME, TRANCHÉES PAR GRÉGOIRE (8 déc. 2026, 21 h 35 : « Toutes, telles quelles »).
 * Mesure et recommandations : plans de travail/RAPPORT-2026-12-08-fiches-tranchees.md.
 *
 * Retirées : Productions, Grilles, Cartouches (doublons du glossaire), la carte « À propos » de l'Accompagnement (doublon
 * de `profil-accompagnement`). Fondues dans une infobulle : Pratiques (`cn-pratique-type`), indicateurs du Suivi
 * (`tdb-observer`), corrélations (`labo-correlations-longitudinales`), jetons (`tdb-impact-jetons`), rapport
 * (`profil-rapport`). Découpée : Trajectoires (une bulle par réglage). Gardées : les deux « Méthodologie de calcul » du
 * profil. Suspendue : « Profils d'apprentissage » (le parcours 7 n'a pas d'étape sur cette carte ; voir le rapport).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const racine = path.resolve(__dirname, '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const html = lire('index.html');
const bulles = lire('js/accompagnement-contenu-hover.js').replace(/\\'/g, '\'');
const bulle = (cle) => {
    const m = new RegExp(`'${cle}':\\n\\s*'([^\\n]*)',`).exec(bulles);
    return m ? m[1] : null;
};

describe('les « i » retirés ou fondus ne sont plus à l\'écran', () => {
    it('aucune icône ni carte pour les onze « i » tranchés', () => {
        for (const id of ['note-productions', 'note-grilles', 'note-retroactions', 'note-pratiques', 'note-indicateurs',
            'note-trajectoires', 'note-corr-long', 'note-impact-jetons']) {
            expect(html, id).not.toContain(`data-target="${id}"`);
            expect(html, id).not.toContain(`id="${id}"`);
        }
        const rapport = lire('js/profil-etudiant-rapport.js');
        expect(rapport).not.toContain('conseil-rapport');
        const profil = lire('js/profil-etudiant-sections-affichage.js');
        expect(profil).not.toContain('details-calculs-accompagnement');
        expect(profil).toMatch(/id: 'accompagnement',[^\n]*aide: null,/);
    });
    it('la note A-C-P du Suivi n\'a plus de code : ni injection, ni générateur', () => {
        expect(lire('js/tableau-bord-apercu.js')).not.toContain('mettreAJourNoteIndicateurs');
        expect(lire('js/etudiants.js')).not.toContain('function genererExplicationCalculIndices');
    });
    it('les deux « Méthodologie de calcul » du profil sont gardées', () => {
        const profil = lire('js/profil-etudiant-sections-affichage.js');
        expect(profil).toContain('id="details-calculs-mobilisation-${da}"');
        expect(profil).toContain('aide: \'mobilisation\'');
        expect(profil).toContain('aide: \'performance\'');
    });
});

describe('les textes passés en infobulle, posés sur leur repère', () => {
    it('Pratiques : la bulle de « Calcul de la note » dit les cinq familles', () => {
        expect(html).toMatch(/<label for="mat-pratique-type" data-tooltip="cn-pratique-type"/);
        const t = bulle('cn-pratique-type');
        for (const debut of ['CUM (Cumulative) : ', 'HYB (Hybride) : ', 'STD (Par standards) : ', 'SPE (Par spécifications) : ', 'DEN (Dénotation) : ']) {
            expect(t, debut).toContain(debut);
        }
    });
    it('Trajectoires : une bulle par réglage, chacune sur son repère', () => {
        const reperes = {
            'tdb-trajectoires': 'Chaque ligne représente la trajectoire',
            'tdb-trajectoires-mesure': 'Le mode Note finale n\'en affiche pas',
            'tdb-trajectoires-etudiant': 'pour mettre sa courbe en relief',
            'tdb-trajectoires-mediane': 'écart interquartile',
            'tdb-trajectoires-sans-jetons': 'la note de la copie d\'origine remplace celle de la reprise'
        };
        for (const [cle, extrait] of Object.entries(reperes)) {
            expect(html, cle).toContain(`data-tooltip="${cle}"`);
            expect(bulle(cle), cle).toContain(extrait);
        }
    });
    it('Corrélations : la bulle complétée, posée aussi sur le titre ; le symbole suit le graphique', () => {
        expect(html).toContain('<span data-tooltip="labo-correlations-longitudinales">Dynamique des corrélations</span>');
        const t = bulle('labo-correlations-longitudinales');
        expect(t).toContain('effet plafond');
        expect(t).toContain('Cercles vides ○ = séances avec dépôt de production');
        expect(t).toContain('P contrôle');
        expect(t).not.toContain('■');
    });
    it('Jetons, rapport, indicateurs : la phrase de la carte est dans la bulle', () => {
        expect(bulle('tdb-impact-jetons')).toContain('◼ = séance avec au moins un jeton de reprise appliqué');
        expect(bulle('profil-rapport')).toContain('copie-le avant de quitter l\'écran');
        expect(bulle('tdb-observer')).toContain('Les mini-courbes de Gauss montrent la distribution du groupe');
        expect(bulle('tdb-observer')).not.toMatch(/\d/);   // la règle des bulles du dégradé : aucun chiffre
    });
});
