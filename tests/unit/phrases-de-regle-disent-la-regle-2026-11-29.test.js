import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { chargerScript } from './_helpers/charger-script.js';
import { monterLePdf, copie } from './_helpers/pdf-sur-le-vrai-calcul.js';

// DERNIÈRE RETOUCHE DU 29 NOV. 2026 (décision de Grégoire, 17 h 05) — LES PHRASES DE RÈGLE DISENT LA RÈGLE QUE LA PRATIQUE PORTE.
//
// Avant : « les N meilleures » partout, même quand la règle du bloc Sélection est « Les plus récentes » ou « Les plus
// récentes parmi les meilleures ». Règle absolue : AUCUN MOT NEUF — seules les six tournures validées le 29 nov.
// (`DEBUT_PAR_REGLE` de `js/pratiques/fiche-deux-blocs.js`) prennent la place de « les N meilleures », sans majuscule,
// et le reste de chaque phrase ne bouge pas. Sous « Les meilleures », chaque phrase reste au caractère près.
//   A · le profil, à deux blocs : la « Règle de sélection », le titre de la carte, le compte du panneau ;
//   B · le PDF de l'élève, hors deux blocs : « Voici … productions que tu as réalisées » ;
//   C · ce qui est LAISSÉ tel quel, faute de tournure validée qui entre dans la phrase (au rapport, pour Grégoire).
// Aucun calcul n'est touché : le banc d'équivalence ne bouge pas.

const win = chargerScript('js/pratiques/fiche-deux-blocs.js', {});
const source = readFileSync(new URL('../../js/profil-etudiant-sections-affichage.js', import.meta.url), 'utf8');

/** Les deux fonctions du profil, telles qu'elles sont écrites, sur le vrai module de la fiche. */
function profil(fenetre) {
    const debut = source.indexOf('function _lesNSelonLaRegle(regle, n) {');
    const fin = source.indexOf('\n/**', source.indexOf('function _genererTexteRegleSelectionPortfolio('));
    return new Function('window', 'formaterPourcentage', 'echapperHtml', source.slice(debut, fin)
        + '\nreturn { _lesNSelonLaRegle, _genererTexteRegleSelectionPortfolio };')(fenetre, (x) => x + '\u00a0%', (t) => String(t).replace(/</g, '&lt;'));
}
const P = profil(win);
const cats = (regle) => ({ selection: Object.assign({ ponderation: 65, nombreARetenir: 3 }, regle ? { regle } : {}), obligatoires: { ponderation: 35 } });
const regleDuProfil = (regle, n = 3) => P._genererTexteRegleSelectionPortfolio('hybride-categories', n, cats(regle));
const lesN = (regle, n) => { const r = P._lesNSelonLaRegle(regle, n); return r.article + ' ' + r.suite; };

describe('A · le profil, à deux blocs : la phrase dit la règle du bloc Sélection', () => {
    it('« Les meilleures » (ou une pratique d\'avant, sans règle écrite) : la phrase d\'avant, au caractère près', () => {
        const avant = '<strong>Deux blocs</strong> : les <strong>3 meilleures</strong> du bloc Sélection (65\u00a0%) + toutes les Obligatoires (35\u00a0%)';
        expect(regleDuProfil('meilleurs')).toBe(avant);
        expect(regleDuProfil(null)).toBe(avant);
        expect(regleDuProfil('meilleurs', 1)).toContain('les <strong>1 meilleures</strong> du bloc Sélection');   // inchangé, même à 1
    });
    it('« Les plus récentes » : « les 3 plus récentes du bloc Sélection »', () => {
        expect(regleDuProfil('recents')).toBe('<strong>Deux blocs</strong> : les <strong>3 plus récentes</strong> du bloc Sélection (65\u00a0%) + toutes les Obligatoires (35\u00a0%)');
        expect(regleDuProfil('recents', 1)).toContain(': la <strong>plus récente</strong> du bloc Sélection');
    });
    it('« Les plus récentes parmi les meilleures » : « les 3 plus récentes parmi la meilleure moitié du bloc Sélection »', () => {
        expect(regleDuProfil('recents-meilleurs')).toBe('<strong>Deux blocs</strong> : les <strong>3 plus récentes parmi la meilleure moitié</strong> du bloc Sélection (65\u00a0%) + toutes les Obligatoires (35\u00a0%)');
        expect(regleDuProfil('recents-meilleurs', 1)).toContain(': la <strong>plus récente parmi la meilleure moitié</strong> du bloc Sélection');
    });
    it('le titre de la carte et le compte du panneau : la même tournure, devant « sur M évaluées »', () => {
        expect(lesN('meilleurs', 2)).toBe('les 2 meilleures');
        expect(lesN('recents', 2)).toBe('les 2 plus récentes');
        expect(lesN('recents-meilleurs', 2)).toBe('les 2 plus récentes parmi la meilleure moitié');
        expect(lesN('recents', 1)).toBe('la plus récente');
        // Les deux phrases passent par la tournure, avec la règle que la pratique porte (ancres de source).
        expect(source).toContain('const lesN = _lesNSelonLaRegle(cats?.selection?.regle, nbSelARetenir);');
        // ↻ 2 déc. 2026 (retouches de la 1.262) : « sur », ou « des » sous « parmi » (`_surOuDes`, le choix de Grégoire pour le PDF).
        expect(source).toContain('`Sélection (${lesN.article} ${lesN.suite} ${_surOuDes(cats?.selection?.regle)} ${evaluesSelection} évaluées)`');
        expect(source).toContain('const lesN = _lesNSelonLaRegle(portfolio.blocs && portfolio.blocs.selection && portfolio.blocs.selection.regle, nombreARetenir);');
        expect(source).toContain('compte = `${lesN.article} ${lesN.suite} ${_surOuDes(portfolio.blocs && portfolio.blocs.selection && portfolio.blocs.selection.regle)} ${evaluesSelection} évaluées`');
    });
    it('AUCUN MOT NEUF : chaque tournure est une des six validées, sans majuscule ; une règle inconnue se dit « meilleures »', () => {
        const validees = ['La meilleure', 'Les 4 meilleures', 'La plus récente', 'Les 4 plus récentes', 'La plus récente parmi la meilleure moitié', 'Les 4 plus récentes parmi la meilleure moitié'];
        const dites = ['meilleurs', 'recents', 'recents-meilleurs'].flatMap(r => [win.FicheDeuxBlocs.sujetDeLaRegle(r, 1), win.FicheDeuxBlocs.sujetDeLaRegle(r, 4)]);
        expect(dites).toEqual(validees);
        expect(lesN('recents', 4)).toBe(validees[3].charAt(0).toLowerCase() + validees[3].slice(1));
        expect(lesN('une-regle-inconnue', 4)).toBe('les 4 meilleures');
        // Sans le module de la fiche (un harnais, une page qui ne l'a pas chargé) : les mots d'avant, jamais une erreur.
        expect(profil({})._lesNSelonLaRegle('recents', 4)).toEqual({ article: 'les', suite: '4 meilleures' });
    });
});

describe('B · le PDF de l\'élève, hors deux blocs : « Voici … productions que tu as réalisées »', () => {
    // Quatre artefacts évalués, dans l'ordre du trimestre ; la pratique en retient deux.
    const PRODUCTIONS = [1, 2, 3, 4].map(n => ({ id: 'A' + n, titre: 'Artefact ' + n, type: 'artefact-portfolio', numero: n }));
    const EVALUATIONS = [copie('E1', 'A1', 90), copie('E2', 'A2', 60), copie('E3', 'A3', 70), copie('E4', 'A4', 80)];
    const pdf = (methodeSelection) => monterLePdf({ productions: PRODUCTIONS, evaluations: EVALUATIONS,
        configuration: { portfolio: { methodeSelection, nombreARetenir: 2, minimumCompletion: 1 } } });

    it('« Les meilleures » : la phrase d\'avant, au caractère près', () => {
        const r = pdf('meilleurs');
        expect(r.note.regleSelection).toBe('meilleurs');
        expect(r.html).toContain('Voici les 2 meilleures productions que tu as réalisées');
    });
    it('« Les plus récentes » : « Voici les 2 plus récentes productions que tu as réalisées »', () => {
        const r = pdf('recents');
        expect(r.note.regleSelection).toBe('recents');
        expect(r.html).toContain('Voici les 2 plus récentes productions que tu as réalisées');
        expect(r.html).not.toContain('meilleures productions que tu as réalisées');
    });
    it('« Les plus récentes parmi les meilleures » : laissé tel quel le 29 nov., posé le 2 déc. (texte 3.1, accepté par Grégoire)', () => {
        // ↻ 2 déc. 2026 (retouches de la 1.262) : la phrase se termine autrement (« de tes productions »), et la tournure y entre.
        const html = pdf('recents-meilleurs').html;
        expect(html).toContain('Voici les 2 plus récentes parmi la meilleure moitié de tes productions');
        expect(html).not.toContain('Voici les 2 meilleures productions que tu as réalisées');
    });
});
