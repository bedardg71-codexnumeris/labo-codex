import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');

// #555 lot 2 (28 août 2026) — « les quatre replis divergents ».
//
// CE QUI A ÉTÉ MESURÉ, ET QUI CORRIGE L'ÉNONCÉ DU BACKLOG. Celui-ci affirmait
// que « deux fichiers répondent différemment à la même question quand la
// préférence est absente ». C'est faux : `obtenirSeuil` rend TOUJOURS une
// valeur — clé absente → `SEUILS_PAR_DEFAUT` — et `chargerSeuilsInterpretation`
// auto-guérit le stockage incomplet. Les replis `|| 0.70` / `|| 0.75` ne se
// déclenchaient que sur une valeur falsy, qu'aucun des trois chemins d'écriture
// ne peut produire (`seuilsInterpretation` ne transite ni par l'import ni par
// le Codex). C'étaient donc des VALEURS MORTES qui documentaient deux
// conventions contradictoires — le risque n'était pas un calcul faux, mais un
// lecteur qui prend 0,75 pour la règle.
//
// CE QUE CETTE SENTINELLE VERROUILLE :
//   1. aucun repli local ne se pose sur le retour d'`obtenirSeuil('defiSpecifique')` ;
//   2. les deux MIROIRS de dernier recours (la table de `_obtenirSeuil` dans
//      `pratique-pan-standards.js`, la garde de chargement d'`interventions.js`)
//      portent la valeur de la source, jamais une seconde convention.
//
// Elle COMPARE à `SEUILS_PAR_DEFAUT` au lieu de coder 0,70 en dur : changer la
// source sans changer les miroirs doit rougir (break-test 4). Un chiffre écrit
// ici en ferait une troisième convention de plus.
//
// Break-tests (à faire rougir AVANT de faire confiance à cette sentinelle) :
//   1. remettre `|| 0.75` à `profil-etudiant-sections-affichage.js` → cas 2 rougit.
//   2. remettre `'defiSpecifique': 0.75` à la table de `_obtenirSeuil` → cas 3 rougit.
//   3. changer le `0.70` de la garde d'`interventions.js` → cas 4 rougit.
//   4. porter `defiSpecifique` à 0.80 dans `interpretation-config.js` SEUL →
//      les cas 3 ET 4 rougissent (preuve que la comparaison est réelle).

// Mémoire du projet : une assertion statique qui lit la source DOIT retirer les
// commentaires d'abord, sinon elle est satisfaite par sa propre documentation —
// les commentaires posés par ce chantier citent `|| 0.75` mot pour mot.
function lireCodeSansCommentaires(chemin) {
    const brut = readFileSync(path.join(racine, chemin), 'utf8');
    return brut
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .split('\n')
        .filter((ligne) => !/^\s*\/\//.test(ligne))
        .join('\n');
}

// La SOURCE, lue et non recopiée.
function seuilSource() {
    const code = lireCodeSansCommentaires('js/interpretation-config.js');
    const bloc = code.match(/defiSpecifique:\s*([0-9.]+)/);
    expect(bloc, '`defiSpecifique` a disparu de SEUILS_PAR_DEFAUT').not.toBeNull();
    return parseFloat(bloc[1]);
}

// Les fichiers qui consomment le seuil de défi, mesurés le 28 août 2026.
const CONSOMMATEURS = [
    'js/profil-etudiant-calculs.js',
    'js/profil-etudiant-sections-affichage.js',
    'js/interventions.js',
    'js/pratiques/pratique-pan-standards.js'
];

describe('#555 lot 2 · le seuil de défi n\'a qu\'une source', () => {

    it('1. la source existe et reste un nombre exploitable', () => {
        const source = seuilSource();
        expect(Number.isFinite(source), 'le défaut n\'est plus un nombre').toBe(true);
        expect(source > 0 && source <= 1, 'le défaut est sorti de l\'échelle 0-1').toBe(true);
    });

    it('2. aucun repli local ne se pose sur le retour d\'obtenirSeuil(\'defiSpecifique\')', () => {
        const fautifs = [];
        for (const fichier of CONSOMMATEURS) {
            const code = lireCodeSansCommentaires(fichier);
            // `obtenirSeuil('defiSpecifique')` ou `this._obtenirSeuil(...)`, suivi
            // d'un `||` et d'un nombre — le patron exact des replis retirés.
            const motif = /_?obtenirSeuil\(\s*['"]defiSpecifique['"]\s*\)\s*\|\|\s*[0-9]/g;
            const trouves = code.match(motif);
            if (trouves) fautifs.push(`${fichier} → ${trouves.join(', ')}`);
        }
        expect(fautifs, 'un repli local est revenu masquer la source').toEqual([]);
    });

    // ↻ #1368 (1.305, 27 déc. 2026) : `_obtenirSeuil` de pratique-pan-standards et sa table de repli (le « miroir »)
    // ne servaient qu'aux méthodes d'analyse sans lecteur ; elles sont retirées ensemble. Il n'y a plus de miroir à
    // tenir aligné sur la source : ce qui est tenu, c'est qu'il ne revient pas.
    it('3. pratique-pan-standards ne porte plus de miroir du seuil de défi', () => {
        expect(seuilSource(), 'la source elle-même a disparu').toBeGreaterThan(0);
        const code = lireCodeSansCommentaires('js/pratiques/pratique-pan-standards.js');
        expect(code).not.toMatch(/defiSpecifique/);
        expect(code).not.toMatch(/_obtenirSeuil/);
    });

    // ↻ Lot C des traces (1.278, 16 déc. 2026) : les essais 4 et 5 gardaient le ternaire de chargement d'`interventions.js`
    // (`typeof obtenirSeuil === 'function' ? obtenirSeuil('defiSpecifique') : 0.70`). Le compte « en défi » du formulaire
    // lit désormais l'objet suivi (`diagnostiquerForcesChallenges`) : ce fichier ne lit plus le seuil de défi, il n'y a
    // plus de valeur de dernier recours à tenir alignée. Ce qui est tenu : il ne revient pas.
    it('4. interventions.js ne lit plus le seuil de défi : ni lecture, ni valeur de dernier recours', () => {
        const code = lireCodeSansCommentaires('js/interventions.js');
        expect(code).not.toMatch(/defiSpecifique/);
        expect(code).not.toMatch(/typeof\s+obtenirSeuil/);
        expect(code, 'le compte « en défi » lit l\'objet suivi').toMatch(/diagnostiquerForcesChallenges\(da, \{ mode: 'criteres' \}\)/);
    });

    it('5 bis. (#551, ↻ 30 oct. 2026) la suggestion d\'objectif lit les repères de l\'échelle : plus aucun seuil idme.*, plus aucun repli', () => {
        // Le comportement (un repère à 0 reste 0) est éprouvé par la sentinelle #746-#551 ; ceci est le cliquet de FORME.
        const code = lireCodeSansCommentaires('js/interventions.js');
        expect(code).not.toMatch(/obtenirSeuil\(\s*['"]idme\./);
        expect(code).toMatch(/window\.bornesDepistage\(\)/);
        expect(code).not.toMatch(/bornes\.(bas|maitrise)\s*\|\|/);
    });

    it('6. la table miroir ne porte plus que le seuil de défi : idme.* est sorti du modèle et du miroir', () => {
        const config = lireCodeSansCommentaires('js/interpretation-config.js');
        const code = lireCodeSansCommentaires('js/pratiques/pratique-pan-standards.js');
        expect(config).not.toMatch(/\bidme\s*:/);
        expect(code).not.toMatch(/['"]idme\./);
    });
});
