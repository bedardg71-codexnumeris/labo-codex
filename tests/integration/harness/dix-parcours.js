/**
 * LE JEU DES DIX PARCOURS, POUR LES BANCS ÉCRITS AVANT LE TRI (1.320, 1er janv. 2027).
 *
 * Le 31 déc. 2026, Grégoire a retiré cinq parcours du panneau « Assistance » : leur « Je regarde » reste, comme exemple
 * d'une démarche (`Assistance.voirExemple`). Les bancs d'avant entrent dans ces parcours PAR LE PANNEAU et lisent leur
 * rang (« Parcours 3 · … »). Ce qu'ils éprouvent, le contenu des bulles et les gestes dans la démo, n'a pas changé : ils
 * gardent leur entrée en rouvrant en mémoire le jeu des dix (`ouvrirLesParcours`, prévu pour cela par js/assistance.js :
 * « un banc qui a besoin d'un autre jeu de parcours le pose en mémoire »).
 *
 * `attendreApplication` (harness/attendre-application.js) le pose pour les bancs de `BANCS_D_AVANT_LE_TRI`, à chaque
 * chargement, puisque le jeu ne vit qu'en mémoire. Un banc neuf n'entre PAS dans cette liste : il juge l'application livrée.
 *
 * ⚠ Ce jeu N'EST PAS l'application livrée. Ce qui est livré (cinq parcours, rangs 1 à 5, exemples lancés d'une démarche)
 * est éprouvé par tests/unit/tri-des-parcours-2027-01-01.test.js et par integration/tri-des-parcours-2027-01-01.spec.js.
 * À RETIRER banc par banc, à mesure que chacun est réécrit pour l'entrée livrée (ou retiré avec le « Nous faisons » qu'il éprouve).
 */
import path from 'node:path';
import { test } from '@playwright/test';

export const DIX_PARCOURS = ['decouvrir', 'classe', 'evaluer', 'recevoir', 'monter', 'donnees', 'lire-ta-classe', 'commentaires', 'cibles', 'pratique'];

/** Les parcours livrés (js/assistance.js, `PARCOURS_OUVERTS`) : les cinq du tri, plus « Viser le niveau suivant » (1.324). */
export const CINQ_PARCOURS = ['decouvrir', 'monter', 'lire-ta-classe', 'niveau-suivant', 'cibles', 'pratique'];

export const BANCS_D_AVANT_LE_TRI = [
    'assistance-refus-2026-11-11',
    'bulle-et-bandeau-2026-11-23',
    'bulle-largeur-ipad-2026-11-12',
    'bulle-sur-telephone-2026-11-09',
    'carte-aide-materiel-2026-11-13',
    'codex-de-depart-2026-11-20',
    'demo-deja-ouverte-troisieme-groupe-2026-11-23',
    'demo-par-standards-2026-11-22',
    'deux-temps-modeles-2026-11-13',
    'deux-temps-modelisation-2026-11-12',
    'dissection-ipad-2026-11-12',
    'en-tete-epure-2026-11-07',
    'essai-novice-lot2-moteur-2026-11-14',
    'etats-vides-preparer-copies',
    'fin-des-parcours-2026-11-20',
    'gel-etape-7-2026-11-15',
    'je-regarde-commentaires-2026-11-22',
    'je-regarde-cours-2026-11-19',
    'je-regarde-donnees-2026-11-22',
    'je-regarde-evaluer-2026-11-18',
    'je-regarde-lire-ta-classe-2026-11-22',
    'je-regarde-recevoir-2026-11-17',
    'nous-faisons-classe-2026-11-19',
    'nous-faisons-donnees-2026-11-19',
    'nous-faisons-evaluer-2026-11-20',
    'nous-faisons-evaluer-ce-qui-existe-1273',
    'nous-faisons-recevoir-2026-11-19',
    'ortho-lot-3-navigation-et-menu',
    'parcours-1-et-2-2026-11-08',
    'parcours-2-ma-classe-2026-11-09',
    'parcours-4-recevoir-et-rendre-2026-11-09',
    'parcours-5-monter-ton-cours-2026-11-09',
    'parcours-5-nous-faisons-2026-11-19',
    'parcours-6-donnees-a-l-abri-2026-11-09',
    'parcours-7-lire-ta-classe-2026-11-09',
    'parcours-8-commentaires-2026-11-09',
    'parcours-je-regarde-2026-11-16'
];

/** Le banc en cours est-il de la liste ? Hors d'un essai (un outil qui emploie le harnais) : non. */
export function bancDAvantLeTri() {
    let fichier = '';
    try { fichier = path.basename(test.info().file, '.spec.js'); } catch (e) { return false; }
    return BANCS_D_AVANT_LE_TRI.includes(fichier);
}

/**
 * La définition d'un parcours qui a quitté le panneau, rendue à la page sous `window.__defDuBanc` (un banc qui monte sa
 * classe par le « Nous faisons » de « Mettre ta classe en place ») : le jeu livré est remis aussitôt.
 */
export async function lancerHorsDuPanneau(page, id, ...args) {
    await page.evaluate(({ dix, cinq, id, args, avant }) => {
        const A = window.Assistance, ouvert = A.estOuvert(id);
        if (!ouvert) A.ouvrirLesParcours(dix);
        const def = A.parcours().find((p) => p.id === id);
        if (!ouvert && !avant) A.ouvrirLesParcours(cinq);
        def.lancer(...args);
    }, { dix: DIX_PARCOURS, cinq: CINQ_PARCOURS, id, args, avant: bancDAvantLeTri() });
}

export async function ouvrirLesDixParcours(page) {
    await page.evaluate((dix) => { if (window.Assistance) window.Assistance.ouvrirLesParcours(dix); }, DIX_PARCOURS);
}
