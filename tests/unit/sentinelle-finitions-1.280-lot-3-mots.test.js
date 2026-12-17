import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';

// 1.280, LOT 3 (17 déc. 2026) — LES TROIS TEXTES M1 À M3, validés par Grégoire le 17 déc. 2026 (17 h 31, « Oui, tels
// quels »), tenus mot pour mot là où l'écran les lit. Les gestes eux-mêmes : tests/integration/finitions-1.280-…spec.js
// (M1) et tests/integration/non-remis-fiche-1353.spec.js (M2).
// Contre-épreuve : sur main (51a4fe6f3, 1.279.0) aucun des trois textes n'existe : les trois cas rouges.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');
const valeur = (source) => source.replace(/\\'/g, '\'');
/** Le texte d'un fragment HTML : sans balises, entités usuelles rendues, blancs réduits. */
const texte = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, '\u00a0').replace(/[ \t\r\n]+/g, ' ').trim();

const M1 = 'Supprimer cette intervention ? Les absences qu\'elle compense redeviendront des absences.';
const M2 = 'Changer cette règle recalcule la note des élèves qui ont un travail non remis.';
const M3 = 'Quand un même critère reste sous le seuil de maîtrise plusieurs productions de suite, la cible nomme ce critère.';

describe('1.280, lot 3 — les textes M1 à M3, mot pour mot', () => {
    it('M1 : le vocabulaire des interventions le porte, la question d\'avant reste, et les rencontres ne le portent pas', () => {
        const src = lire('js/interventions.js');
        const bloc = (nom) => tranche(src, '    ' + nom + ': {', '\n    }', { longueurMin: 200 });
        const interventions = bloc('interventions');
        const m = interventions.match(/supprimerAvecCompensations: '((?:[^'\\]|\\.)*)'/);
        expect(m, 'le texte M1 est dans le vocabulaire').not.toBeNull();
        expect(valeur(m[1])).toBe(M1);
        expect(interventions).toContain('supprimer: \'Supprimer cette intervention ?\'');
        expect(bloc('rencontres')).not.toContain('supprimerAvecCompensations');
        // La question se choisit sur les compensations lues (#978), et c'est elle que la suppression pose.
        expect(src).toMatch(/compensations\.length > 0 && mots\.supprimerAvecCompensations\) \|\| mots\.supprimer/);
        expect(src).toContain('confirm(questionDeSuppression(interventionId))');
    });

    it('M2 : la confirmation de la fiche, ses deux boutons, posée avant d\'écrire', () => {
        const src = lire('js/pratiques-gestion.js');
        const table = tranche(src, 'const TEXTES_CONFIRMER_NON_REMIS_MAT', '});', { longueurMin: 100 });
        const un = (cle) => { const m = table.match(new RegExp(cle + ': \'((?:[^\'\\\\]|\\\\.)*)\'')); expect(m, cle).not.toBeNull(); return valeur(m[1]); };
        expect(un('message')).toBe(M2);
        expect(un('changer')).toBe('Changer');
        expect(un('annuler')).toBe('Annuler');
        // Le titre de la fenêtre est celui du bloc de la fiche (index.html), pas un mot neuf.
        const html = lire('index.html');
        const titreBloc = html.match(/<span id="mat-sort-non-remis-titre"[^>]*>([\s\S]*?)<\/span>/);
        expect(un('titre')).toBe(texte(titreBloc[1]));
        expect(tranche(src, 'async function questionsAvantDEcrireMat(', '\n}', { longueurMin: 100 })).toContain('await confirmerSortNonRemisMat(typeCanon)');
    });

    it('M3 : une fois, dans l\'entrée d\'Aide qui explique l\'IPB', () => {
        const html = lire('index.html');
        const entree = tranche(html, 'id="accordeon-aide-suivi-apprentissage"', 'class="carte accordeon"', { longueurMin: 500 });
        const paragraphes = [...entree.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => texte(m[1]));
        const ipb = paragraphes.filter((p) => p.includes('L\'indice de persistance (IPB) compte'));
        expect(ipb.length, 'le paragraphe qui explique l\'IPB').toBe(1);
        expect(ipb[0].endsWith(M3), 'M3 clôt le paragraphe de l\'IPB').toBe(true);
        expect(texte(html).split(M3).length - 1, 'M3 n\'est écrit qu\'une fois dans la page').toBe(1);
    });
});
