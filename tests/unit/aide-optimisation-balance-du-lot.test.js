/**
 * L'aide survolée de l'étape « Optimisation » (décision de Grégoire, 27 nov. 2026, 15 h 20) — fiche 6 du lot
 * « Évaluation ». Depuis #598 volet B, la balance des blancs a sa case : l'aide qui la disait appliquée d'office en
 * disait trop case décochée. Texte validé par Grégoire, mot pour mot.
 * ↻ Lot « points i » (2 déc. 2026) : les deux lignes « Balance des blancs » vivaient dans les fiches « i » `evaluations-importer`
 * et `evaluations-annoter`, parties du catalogue (doublons des bulles du parcours 4) ; leur essai est parti avec elles.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const TEXTE = 'Traitements appliqués aux images : balance des blancs si sa case est cochée, uniformisation DPI selon le sélecteur, compression JPEG. Les fichiers d\'un·e même étudiant·e pour une même production sont regroupés (multi-pages). Les PDF sont importés tels quels.';

describe('l\'aide survolée de l\'étape « Optimisation »', () => {
    it('dit la case : le texte validé par Grégoire, mot pour mot', () => {
        let entrees = null;
        chargerScript('js/accompagnement-contenu-hover.js', {}, { accompagnement: { ajouterEntrees: (e) => { entrees = e; } } });
        expect(entrees).toBeTruthy();
        const entree = entrees['travaux-pipeline-optimisation'];
        expect(entree && entree.hover).toBe(TEXTE);
    });

});
