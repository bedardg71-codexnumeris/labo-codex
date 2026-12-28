import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

// SENTINELLE — 1.305, LOT C DU MÉNAGE : L'AIGUILLAGE DES CLÉS (#629, M1).
// Consigne : CONSIGNE-2026-12-27-menage-du-code.md, lot C. Rapport : plans de travail/RAPPORT-2026-12-27-menage-du-code.md.
//
// `cle()` et `cleSource()` testaient chacune, AVANT le routage général, si la clé était l'un des trois modèles
// (`CLES_TEMPLATES_ARCHIVES`) et si sa copie `<id>_<clé>` existait en base, pour rendre… `<id>_<clé>`. Depuis #358,
// les trois modèles sont dans `CLES_NAMESPACEES` : le routage général rend la même clé, copie ou non. Les deux tests
// sont retirés ; la constante reste, lue par `purgerCopiesModelesArchive`.
//
// LA PREUVE DU RETRAIT (27 déc. 2026) : 6 972 résolutions comparées entre la 1.304.0 et ce lot, toutes identiques
// (toutes les clés des trois registres, une famille composée, une clé inconnue, la clé vide ; trimestre actif,
// archivé, clos, aucun ; copies d'archive absentes, présentes, vides ; `cle` et `cleSource` vers cinq sources et
// vers une source vide).
//
// CE QUE CETTE SENTINELLE TIENT : la condition qui rend le retrait sûr (essai 1), le résultat (essai 2), et le
// fait que l'aiguillage ne lit plus la base pour décider (essai 3).
//
// BREAK-TEST (27 déc. 2026) : jouée sur la 1.304.0 (9edeb4e), l'essai 3 rougit ; les essais 1 et 2 y sont verts,
// c'est ce qu'il fallait pour retirer. Essai 1 éprouvé à part : `echellesTemplates` déplacée dans `CLES_GLOBALES`
// le fait rougir.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(path.join(racine, 'js/trimestres.js'), 'utf8');
const registre = (nom) => {
    const corps = tranche(source, 'const ' + nom + ' = [', '];');
    return [...corps.matchAll(/^\s*'([^']+)'/gm)].map((m) => m[1]);
};
const MODELES = registre('CLES_TEMPLATES_ARCHIVES');

let store, lectures;
const db = {
    getSync: (k, def) => { lectures.push(k); return k in store ? store[k] : (def !== undefined ? def : null); },
    setSync: (k, v) => { store[k] = v; }
};
const win = chargerScript('js/trimestres.js', { db });
const ETATS = {
    actif: { id: 'a2026', actif: true },
    'archivé': { id: 'h2026', actif: true, archive: true },
    clos: { id: 'a2025', actif: true, archive: true, clos: true }
};

beforeEach(() => { store = {}; lectures = []; });

describe('1.305, lot C — l\'aiguillage des clés sans les deux tests en double (#629, M1)', () => {
    it('la condition du retrait : chaque modèle d\'archive est une clé du trimestre, jamais une clé globale', () => {
        expect(MODELES).toEqual(['grillesTemplates', 'echellesTemplates', 'pratiquesConfigurables']);
        const globales = registre('CLES_GLOBALES'), duTrimestre = registre('CLES_NAMESPACEES');
        for (const m of MODELES) {
            expect(duTrimestre, m).toContain(m);
            expect(globales, m).not.toContain(m);
        }
    });

    it('un modèle se résout dans son trimestre, actif, archivé ou clos, que la copie existe ou non', () => {
        for (const [nom, trimestre] of Object.entries(ETATS)) {
            for (const avecCopie of [false, true]) {
                store = { trimestres: [trimestre, { id: 'e2026', actif: false, archive: true }] };
                if (avecCopie) for (const m of MODELES) { store[trimestre.id + '_' + m] = [{ id: 'x' }]; store['e2026_' + m] = [{ id: 'y' }]; }
                for (const m of MODELES) {
                    expect(win.cle(m), nom + ' · cle · ' + m).toBe(trimestre.id + '_' + m);
                    expect(win.cleSource(m, 'e2026'), nom + ' · cleSource · ' + m).toBe('e2026_' + m);
                }
            }
        }
    });

    it('l\'aiguillage ne lit plus la base pour un modèle : aucune lecture d\'une copie `<id>_<modèle>`', () => {
        store = { trimestres: [ETATS['archivé']], h2026_grillesTemplates: [{ id: 'x' }] };
        lectures = [];
        win.cle('grillesTemplates');
        win.cleSource('grillesTemplates', 'h2026');
        expect(lectures.filter((k) => /_(grillesTemplates|echellesTemplates|pratiquesConfigurables)$/.test(k))).toEqual([]);
        // Et dans le texte : les deux fonctions ne nomment plus la constante hors commentaire.
        const sansCommentaires = (c) => c.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
        expect(sansCommentaires(tranche(source, '    function cle(nomCle) {', '    function cleSource('))).not.toContain('CLES_TEMPLATES_ARCHIVES');
        expect(sansCommentaires(tranche(source, '    function cleSource(nomCle, trimestreSourceId) {', 'GESTION DES TRIMESTRES'))).not.toContain('CLES_TEMPLATES_ARCHIVES');
    });
});
