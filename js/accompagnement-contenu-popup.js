/**
 * accompagnement-contenu-popup.js
 * Catalogue de contenu pour le mode `popup` (modale riche, icône info).
 *
 * Types de sections supportés :
 * - texte : paragraphe simple
 * - liste : liste à puces avec titre optionnel
 * - conseil : encadré vert avec conseil pratique
 * - exemple : encadré bleu avec exemple
 * - alerte : encadré orange avec avertissement (niveau: 'attention' | 'important')
 *
 * Convention : tutoiement systématique.
 *
 * Pousse les ~40 entrées dans CATALOGUE_ACCOMPAGNEMENT via
 * window.accompagnement.ajouterEntrees(). DOIT être chargé APRÈS
 * js/accompagnement.js.
 */

(function() {
'use strict';

const AIDE_CONTEXTUELLE = {

    // =========================================================================
    // CADRE - BALISES DU COURS (pondération / heures d'enseignement / unité)
    // =========================================================================

    // =========================================================================
    // CONSTRUCTION - RÉFLEXION SUR LES OBJECTIFS (NOUVEAU)
    // =========================================================================

    // =========================================================================
    // PHASE 1 - CRITIQUES (5 aides)
    // =========================================================================

    // « Apporter mon matériel » : l'aide « i » de l'accueil et de l'écran d'étiquetage (B1 à B5, validés
    // par Grégoire le 19 oct. 2026, 19 h 01).
    'conception-materiel': {
        titre: 'Apporter mon matériel',
        sections: [
            {
                type: 'texte',
                contenu: 'Cet outil range dans Labo Codex une grille d’évaluation que tu as déjà créée à l’extérieur de l’application. Tu la colles ici, tu poses une étiquette sur chaque partie (critère, pondération, descripteur, points, niveau…), puis « Créer ma grille » la range dans Grilles. Rien n’entre dans tes grilles avant ce dernier geste.'
            },
            {
                type: 'texte',
                contenu: 'Ton travail est gardé à chaque geste : si tu quittes l’onglet ou recharges la page, tu retrouves ta grille et ses étiquettes telles que tu les as laissées.'
            },
            {
                type: 'conseil',
                contenu: 'Copie ta grille depuis son fichier d’origine (Word, Pages) plutôt que depuis un PDF : le tableau arrive avec ses cases, et la place de chaque partie dit déjà à quel critère et à quel niveau elle appartient.'
            }
        ],
        voirAussi: []
    },

    // =========================================================================
    // PHASE 2 - HAUTE PRIORITÉ (4 aides)
    // =========================================================================

    // =========================================================================
    // PHASE 3 - MOYENNE PRIORITÉ (3 aides)
    // =========================================================================

    // =========================================================================
    // BIBLIOTHÈQUES - AIDE COMMUNE (ajouté 28 janvier 2026)
    // =========================================================================

    // =========================================================================
    // PROFIL ÉTUDIANT — INDICATEURS (Tier 7.5, zones démo AQPC)
    // =========================================================================

    // =========================================================================
    // PROFIL ÉTUDIANT — ACCOMPAGNEMENT (Tier 7.5)
    // =========================================================================

    // =========================================================================
    // INTERVENTIONS — PLANIFICATION (Tier 7.5)
    // =========================================================================

    // =========================================================================
    // SUIVI DE L'APPRENTISSAGE DES FONDAMENTAUX
    // =========================================================================

    // =========================================================================
    // LABO — ÉTUDES (explorations de recherche expérimentales)
    // =========================================================================

    // =========================================================================
    // MIGRATION tooltip-aide → primo-aide (ex-infobulles navigateur)
    // =========================================================================

    // =========================================================================
    // ACCUEIL — MODE DÉMONSTRATION & DUPLICATION CC
    // =========================================================================

    'accueil-donnees-demo': {
        // Le guidage de la démo (29 oct. 2026) : titre et blocs 1, 3 à 7 validés par Grégoire le 29 oct. à 8 h 02 et 8 h 03,
        // posés mot pour mot (plans de travail/TEXTES-2026-10-28-guidage-demo.md) ; le bloc 2 reste celui du 7 oct. (G4).
        // L'ENTRÉE DANS LA DÉMO EN UNE BULLE (30 nov. 2026, mandat du jour ; audit des fenêtres d'aide, C01 à C03) : la fiche
        // ne s'ouvre plus d'elle-même à la première entrée (la bulle « Tu es dans la démo », js/accueil.js, la remplace) ;
        // elle se rouvre depuis la section Aide. Elle perd son premier bloc (la description et ses comptes, faux depuis le
        // second groupe du 22 nov.) et « Le parcours en trois temps » (Modélisation, Pratique guidée et Autonomie dans un
        // autre sens que le panneau « Assistance »). Les autres blocs restent mot pour mot.
        titre: "Données démo",
        sections: [
            {
                // T6 du chantier du démo (décision G4 de Grégoire, 7 oct. 2026, par Cowork) : phrase validée.
                type: 'texte',
                contenu: "Ce que tu fais dans la démo est provisoire : une nouvelle version du pack démo remplace tes évaluations, et « Retirer les copies » efface les copies importées."
            },
            {
                type: 'texte',
                contenu: "Ce matériel est publié sous licence CC BY-NC-SA 4.0 (attribution, pas d'utilisation commerciale, partage dans les mêmes conditions). Il sert de modèle et t'accompagne vers l'autonomie, selon l'enseignement explicite."
            },
            {
                type: 'exemple',
                contenu: "Tu ouvres la grille «\u00a0Grille-5 FR-HOLIS-20 H26\u00a0» de la démo et tu cliques sur «\u00a0Dupliquer pour créer ma grille\u00a0». Ta copie porte la ligne «\u00a0Inspiré de Grille-5 FR-HOLIS-20 H26 par Labo Codex\u00a0»\u00a0: c'est la reconnaissance d'origine qu'exige la licence."
            },
            {
                // Lot « Les deux parcours », partie 2 (9 nov. 2026, option a de Grégoire) : la phrase sur le groupe
                // « Démo » des menus du Cadre est partie avec ce groupe ; la seconde, toujours vraie, reste.
                type: 'conseil',
                contenu: "Ton matériel ne peut pas pointer vers un modèle de la démo\u00a0: duplique-le d'abord, puis choisis ta copie."
            },
            {
                type: 'alerte',
                niveau: 'attention',
                contenu: "Les données démo vivent dans un espace à part\u00a0: entrer dans la démo ou en sortir ne touche jamais à tes vrais trimestres. Pour en sortir, «\u00a0Quitter la démo\u00a0» dans le bandeau vert ou dans le menu en haut à droite\u00a0; tes vraies données reviennent telles quelles."
            }
        ],
        voirAussi: []
    }

    // =========================================================================
    // RÉSERVE — VERSEMENT (modale #modalReserve)
    // =========================================================================

    // =========================================================================
    // ARCHIVES — OUVRIR UNE ARCHIVE (modale #modalOuvrirVersement)
    // =========================================================================

    // =========================================================================
    // RÉSERVE — PANNEAU CONTENU DU VERSEMENT (#257 v2.B-α)
    // =========================================================================

    // =========================================================================
    // RÉSERVE — CARTE DANS RÉGLAGES > DONNÉES (#249)
    // =========================================================================

    // =========================================================================
    // PLUSIEURS FICHIERS PAR ÉTUDIANT — modale (Phase 7 #3)
    // =========================================================================

    // =========================================================================
    // MODALES SYSTÈME (#256-bis) — aide contextuelle dans les overlays
    // =========================================================================

    // =========================================================================
    // TEXTES RELUS PAR GRÉGOIRE (15 oct. 2026, blocs 1 et 2 ; #364 T3 et T4)
    // =========================================================================

};

// Chaque entrée { titre, sections, voirAussi } devient { popup: {...} }
// dans CATALOGUE_ACCOMPAGNEMENT.
const entrees = {};
for (const cle in AIDE_CONTEXTUELLE) {
    if (Object.prototype.hasOwnProperty.call(AIDE_CONTEXTUELLE, cle)) {
        entrees[cle] = { popup: AIDE_CONTEXTUELLE[cle] };
    }
}
window.accompagnement.ajouterEntrees(entrees);

})();
