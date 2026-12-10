import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';

// #707 (10 déc. 2026) — le profil écrivait « Programme » suivi de rien quand le
// code du programme n'est pas dans la table d'obtenirNomProgramme (etudiants.js),
// qui rend alors ''. Le profil retombe maintenant sur le code, comme le rapport
// des présences (presences-rapport.js, colonne « nomProgramme »).
// La fonction est lue dans le vrai fichier (acorn) et montée avec le vrai
// obtenirNomProgramme ; seuls les petits utilitaires d'affichage sont fournis.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');

function extraireFonction(fichier, nom) {
    const source = readFileSync(path.join(racine, fichier), 'utf8');
    const ast = acorn.parse(source, { ecmaVersion: 2022, sourceType: 'script' });
    let n = null;
    (function visiter(x) {
        if (n || !x || typeof x.type !== 'string') return;
        if (x.type === 'FunctionDeclaration' && x.id && x.id.name === nom) { n = x; return; }
        for (const k of Object.keys(x)) {
            const v = x[k];
            if (Array.isArray(v)) v.forEach(visiter);
            else if (v && typeof v === 'object') visiter(v);
        }
    })(ast);
    if (!n) throw new Error(nom + ' introuvable dans ' + fichier);
    return source.slice(n.start, n.end);
}

const echapperHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const etiquettes = new Function('echapperHtml', 'estEtudiantExclu', 'libelleStatutEtudiant', 'obtenirNomProgramme',
    extraireFonction('js/profil-etudiant-sections-affichage.js', '_etiquettesEleveProfil') + '\nreturn _etiquettesEleveProfil;');
const obtenirNomProgramme = new Function(extraireFonction('js/etudiants.js', 'obtenirNomProgramme') + '\nreturn obtenirNomProgramme;')();
const f = etiquettes(echapperHtml, () => false, () => '', obtenirNomProgramme);

describe('#707 — « Programme » n’est jamais suivi de rien', () => {
    it('un code connu donne le nom du programme', () => {
        expect(f({ programme: '200.B0' })).toContain('<b>Programme</b> Sciences de la nature');
    });
    it('un code absent de la table donne le code lui-même', () => {
        expect(obtenirNomProgramme('999.Z9')).toBe('');   // garde : la table ne le connaît pas
        expect(f({ programme: '999.Z9' })).toContain('<b>Programme</b> 999.Z9');
    });
    it('sans programme, aucune étiquette', () => {
        expect(f({ programme: '' })).not.toContain('Programme');
    });
});
