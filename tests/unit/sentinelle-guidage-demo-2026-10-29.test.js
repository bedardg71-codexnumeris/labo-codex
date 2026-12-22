/**
 * SENTINELLE (29 oct. 2026) — LA FENÊTRE « DONNÉES DÉMO » DIT LES TEXTES VALIDÉS.
 *
 * Consigne : plans de travail/CONSIGNE-LOT-2026-10-29-guidage-demo.md. Textes : plans de travail/TEXTES-2026-10-28-guidage-demo.md,
 * validés par Grégoire le 29 oct. 2026 de 7 h 53 à 8 h 03, groupe par groupe, à poser mot pour mot.
 *
 * ↻ 1er déc. 2026 : les 17 encarts de la démo (js/guidage-demo.js) sont retirés, avec leur mécanisme, sur décision de
 * Grégoire ; leur garde est tests/unit/encarts-demo-retires-2026-12-01.test.js. Ce banc ne garde plus que la fenêtre
 * « Données démo » (ses blocs 1 et 4 retirés le 30 nov.). Partent avec les encarts : la confrontation des 17 bulles à
 * leurs textes, la vérification de leurs clés (B) et le recompte des nombres qu'ils citaient (C) : plus aucun texte
 * affiché ne les cite.
 *
 * VERROUILLÉ ICI : chaque texte « APRÈS » de la fenêtre encore affiché (titre, blocs 3, 5 à 7), LU DANS LE FICHIER
 * TEXTES (pas recopié), à la typographie près (insécables avant « ; : ? ! » et dans « »). Le bloc 2 reste celui du 7 oct.
 *
 * BREAK-TESTS : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerAvecInterne } from './_helpers/bac-suivi.js';
import { auNomLuciole } from './_helpers/nom-luciole.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const TEXTES = auNomLuciole(lire('plans de travail/TEXTES-2026-10-28-guidage-demo.md'));

/** La typographie de la consigne (§ 1.3) : insécable avant « ; : ? ! » et à l'intérieur des « ». Rien d'autre. */
const typo = (s) => s.replace(/ ([;:?!])/g, ' $1').replace(/« /g, '« ').replace(/ »/g, ' »');

/** La fenêtre « Données démo » du fichier TEXTES : titre, blocs 1 et 3 à 7 (bloc 4 : ses trois éléments). */
function fenetreValidee() {
    // Les sections `## …` du fichier, puis les `### …` de celle de la fenêtre (découpe par titres, sans index de chaîne).
    const fen = TEXTES.split(/^## /m).find(t => t.startsWith('La fenêtre « Données démo »'));
    const blocs = Object.fromEntries(fen.split(/^### /m).slice(1).map(t => [t.split('\n')[0].trim(), t]));
    const bloc = (nom) => blocs[Object.keys(blocs).find(k => k.startsWith(nom))];
    const apres = (nom) => bloc(nom).match(/^\*\*APRÈS\*\* : (.+)$/m)[1];
    const b4 = bloc('Bloc 4').split(/^\*\*APRÈS\*\*/m)[1];
    return {
        titre: apres('Le titre'),
        blocs: { 1: apres('Bloc 1'), 3: apres('Bloc 3'), 5: apres('Bloc 5'), 6: apres('Bloc 6'), 7: apres('Bloc 7') },
        parcours: [...b4.matchAll(/^- \*\*(.+?)\*\* – (.+)$/gm)].map(m => '<strong>' + m[1] + '</strong> – ' + m[2])
    };
}

function fenetre() {
    const win = { accompagnement: { ajouterEntrees() {} } };
    chargerAvecInterne('js/accompagnement-contenu-popup.js', {}, win, ['AIDE_CONTEXTUELLE']);
    return win.__audit['accompagnement-contenu-popup.js'].AIDE_CONTEXTUELLE['accueil-donnees-demo'];
}

/* ================================================================ A. LES TEXTES */
describe('A · chaque texte validé de la fenêtre paraît, mot pour mot', () => {
    it('la fenêtre « Données démo » : le titre, les blocs 3, 5 à 7 ; le bloc 2 (G4, 7 oct.) inchangé ; les blocs 1 et 4 retirés', () => {
        const v = fenetreValidee();
        const f = fenetre();
        expect(f.titre).toBe(v.titre);
        // ↻ L'entrée dans la démo en une bulle (30 nov. 2026, mandat du jour, A4 ; audit des fenêtres d'aide, C01 à C03) :
        // le bloc 1 (la description et ses comptes, remplacée par la bulle « Tu es dans la démo », js/accueil.js) et le bloc 4
        // (« Le parcours en trois temps ») sont retirés ; les autres restent mot pour mot.
        expect(f.sections.map(s => s.type)).toEqual(['texte', 'texte', 'exemple', 'conseil', 'alerte']);
        expect(f.sections.some(s => s.titre === 'Le parcours en trois temps')).toBe(false);
        expect(JSON.stringify(f.sections)).not.toMatch(/cours fictif|Touche «\u00a0Explorer\u00a0»|Modélisation|Pratique guidée/);
        expect(f.sections[0].contenu).toBe('Ce que tu fais dans la démo est provisoire : une nouvelle version du pack démo remplace tes évaluations, et « Retirer les productions importées » efface les productions importées.');
        expect(f.sections[1].contenu).toBe(typo(v.blocs[3]));
        expect(f.sections[2].contenu).toBe(typo(v.blocs[5]));
        // ↻ Lot « Les deux parcours », partie 2 (9 nov. 2026, option a de Grégoire) : le groupe « Démo » a quitté les
        // menus du Cadre ; la phrase qui le décrivait part avec lui, la seconde reste mot pour mot.
        const bloc6 = typo(v.blocs[6]);
        expect(bloc6.startsWith('Dans les menus de Cadre')).toBe(true);
        expect(f.sections[3].contenu.startsWith('Ton matériel ne peut pas pointer')).toBe(true);
        expect(bloc6.endsWith(' ' + f.sections[3].contenu)).toBe(true);   // la seconde phrase, mot pour mot
        // ↻ Lot 3 (7 nov. 2026), phrase 10 approuvée par Grégoire : la case retirée, l'alerte dit « entrer dans la démo
        // ou en sortir » et n'offre plus que le bandeau.
        // ↻ Lot « La démo dans le menu » (16 nov. 2026, #1283), validé par Grégoire à 12 h 23 : on en sort aussi par
        // le menu en haut à droite.
        expect(f.sections[4].contenu).toBe(typo(v.blocs[7])
            .replace('cocher ou décocher la case ne touche', 'entrer dans la démo ou en sortir ne touche')
            .replace('»\u00a0dans le bandeau vert, ou décoche «\u00a0Données démo\u00a0»\u00a0;', '»\u00a0dans le bandeau vert ou dans le menu en haut à droite\u00a0;')
            .replace('» dans le bandeau vert, ou décoche «\u00a0Données démo\u00a0»\u00a0;', '» dans le bandeau vert ou dans le menu en haut à droite\u00a0;'));
        expect(f.voirAussi).toEqual([]);   // ↻ 2 déc. : les deux fiches liées sont parties
    });

    it('la typographie : aucun espace ordinaire avant « ; : ? ! » ni dans « » (le bloc 2, celui du 7 oct., tel quel)', () => {
        const f = fenetre();
        const chaines = [f.sections[1], f.sections[2], f.sections[3], f.sections[4]].map(s => s.contenu);
        for (const c of chaines) expect(c, c).not.toMatch(/ [;:?!]|« | »/);
    });
});

// JOURNAL DES BREAK-TESTS (29 oct. 2026) — copie de référence, mutation, lancement de ce fichier, restauration (sha256 identique) :
//   G1 guidage-demo.js — un mot changé dans une bulle (« ouvre la fiche »)                  → 1 rouge (les 17 bulles)
//   G2 guidage-demo.js — la bulle 1 rendue à « apercu-contenu »                              → 3 rouges (bulles ; clés mortes ; sous-sections)
//   G3 guidage-demo.js — la bulle 5 remise                                                    → 3 rouges (idem)
//   G4 guidage-demo.js — un espace ordinaire avant « : »                                      → 2 rouges (bulles ; typographie)
//   G5 accompagnement-contenu-popup.js — le bloc 2 (G4, 7 oct.) retouché                       → 1 rouge (fenêtre)
//   G6 accompagnement-contenu-popup.js — l'ancien titre « Mode démonstration & duplication CC » → 1 rouge (fenêtre)
//   G7 accompagnement-contenu-popup.js — le bloc 4 au tiret cadratin                           → 2 rouges (fenêtre ; typographie)
//   Playwright (WebKit, guidage-demo-29-oct.spec.js) : G2 → rouge (aucune bulle sous Suivi du groupe).
// ↻ 1er déc. 2026 : G1 à G4 et le Playwright visaient les encarts, retirés ; G5 à G7 (la fenêtre) valent toujours.
