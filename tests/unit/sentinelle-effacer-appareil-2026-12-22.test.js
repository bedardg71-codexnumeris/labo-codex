import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import vm from 'node:vm';
import { FICHIERS_RACINE } from '../../scripts/construire-publication.mjs';
import { tranche, position } from './_helpers/tranche.js';

// « EFFACER LUCIOLE DE CET APPAREIL » (1.284, 22 déc. 2026). Geste et mots validés par Grégoire le 20 déc.
//
// Ce banc garde ce qu'un navigateur ne dira pas tout seul :
//   1. la LISTE DES BASES : toute base IndexedDB ouverte dans js/ est dans `BASES_A_EFFACER`
//      (js/effacer-appareil-page.js). C'est ce qui protège le geste le jour où une version ajoute un stockage ;
//   2. les textes validés, mot pour mot ;
//   3. « Réinitialiser toutes les données » n'a pas bougé ;
//   4. la page à part ne charge que son script, et la publication la contient ;
//   5. les invites « Quitter la page ? » se taisent pendant le départ, et seulement là.
// Le parcours réel (bases supprimées, second onglet, suppression bloquée) est jugé dans le navigateur :
// tests/integration/effacer-luciole-de-cet-appareil.spec.js.

const RACINE = path.resolve(import.meta.dirname, '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (code) => code.split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join('\n');

function fichiersJs(dossier = 'js') {
    const out = [];
    for (const nom of readdirSync(path.join(RACINE, dossier))) {
        const relatif = dossier + '/' + nom;
        if (statSync(path.join(RACINE, relatif)).isDirectory()) out.push(...fichiersJs(relatif));
        else if (nom.endsWith('.js')) out.push(relatif);
    }
    return out;
}

/** Les noms de bases qu'un fichier ouvre : une chaîne, ou un nom de constante résolu dans le même fichier. */
function basesOuvertes(code) {
    const propre = sansCommentaires(code);
    const noms = [];
    for (const m of propre.matchAll(/indexedDB\s*\.\s*open\(\s*([^,)]+)/g)) {
        const argument = m[1].trim();
        const litteral = argument.match(/^['"`]([^'"`$]+)['"`]$/);
        if (litteral) { noms.push(litteral[1]); continue; }
        const constante = propre.match(new RegExp('(?:var|let|const)\\s+' + argument.replace(/[^\w$]/g, '') + '\\s*=\\s*[\'"]([^\'"]+)[\'"]'));
        noms.push(constante ? constante[1] : 'NON RÉSOLU : ' + argument);
    }
    return noms;
}

function tableau(code, nom) {
    const m = code.match(new RegExp('var ' + nom + ' = \\[([^\\]]*)\\]'));
    return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : null;
}
const constante = (code, nom) => (code.match(new RegExp('var ' + nom + " = '([^']+)'")) || [])[1];

const PAGE = lire('effacer.html');
const SCRIPT_PAGE = lire('js/effacer-appareil-page.js');
const SCRIPT_APP = lire('js/effacer-appareil.js');
const INDEX = lire('index.html');
const BASES = tableau(SCRIPT_PAGE, 'BASES_A_EFFACER');

describe('la liste des bases à effacer couvre tout ce que js/ ouvre', () => {
    it('la liste est celle du geste validé le 20 déc.', () => {
        expect(BASES).toEqual(['MonitoragePedagogique', 'labo-codex-identite', 'reserve_fsapi', 'MonitorageFichiers']);
    });

    it('chaque `indexedDB.open(` de js/ ouvre une base de la liste', () => {
        const hors = [];
        const vues = new Set();
        for (const f of fichiersJs()) {
            for (const nom of basesOuvertes(lire(f))) {
                vues.add(nom);
                if (!BASES.includes(nom)) hors.push(f + ' : ' + nom);
            }
        }
        // Une base neuve : l'inscrire dans BASES_A_EFFACER (js/effacer-appareil-page.js), dans docs/DATA-OWNERSHIP.md
        // et dans la liste du premier essai de ce banc.
        expect(hors).toEqual([]);
        // Le relevé voit bien les quatre : s'il n'en voyait plus une, c'est le motif qui serait à revoir.
        expect([...vues].sort()).toEqual([...BASES].sort());
    });

    it('le relevé voit une base neuve (break-test tenu dans le banc)', () => {
        expect(basesOuvertes("var req = indexedDB.open('base-neuve', 3);")).toEqual(['base-neuve']);
        expect(basesOuvertes("const NOM = 'autre-base';\nvar r = window.indexedDB.open(NOM, 1);")).toEqual(['autre-base']);
        expect(basesOuvertes('var r = indexedDB.open(nomCalcule());')[0]).toMatch(/^NON RÉSOLU/);
        expect(basesOuvertes("// indexedDB.open('en-commentaire')")).toEqual([]);
    });

    it('les bases sont supprimées par leur nom ; `databases()` ne sert qu\'à vérifier', () => {
        const code = sansCommentaires(SCRIPT_PAGE);
        expect(code.match(/deleteDatabase\(/g)).toHaveLength(1);
        expect(code).toContain('indexedDB.deleteDatabase(nom)');
        expect(code).toContain('BASES_A_EFFACER.map(_supprimerBase)');
        expect(code.match(/\.databases\(\)/g)).toHaveLength(1);
        expect(tranche(code, 'async function _basesEncorePresentes', 'function _stockageNonVide')).toContain('.databases()');
        expect(tranche(code, 'async function _cequiReste', 'async function _unePasse')).toContain('_basesEncorePresentes()');
    });

    it('le succès ne s\'affiche qu\'après la vérification', () => {
        const code = sansCommentaires(SCRIPT_PAGE);
        expect(code.match(/_montrer\('efface'\)/g)).toHaveLength(1);
        expect(code).toMatch(/if \(restes\.length > 0\) \{[^}]*_montrer\('echec'\);\s*\} else \{\s*_montrer\('efface'\);/);
    });
});

describe('les textes validés, mot pour mot', () => {
    // Le script de l'application, exécuté sans navigateur : ses textes tels qu'ils seront affichés.
    const fenetre = { addEventListener() {}, location: { protocol: 'file:' } };
    vm.runInNewContext(SCRIPT_APP, { window: fenetre, document: {}, console, setTimeout });
    const T = fenetre.EffacerAppareil.TEXTES;

    it('étape 1 (validée le 20 déc.)', () => {
        expect(T.titre).toBe('Effacer Luciole de cet appareil');
        expect(T.etape1).toBe("Avant d'effacer, emporte ton codex : c'est la seule copie de ton travail qui restera.");
        expect(T.telecharger).toBe('Télécharger mon codex');
        expect(T.dejaFait).toBe("Je l'ai déjà");
    });

    it('étape 2 : le texte validé, avec le mot choisi par Grégoire le 22 déc. (« les productions reçues »)', () => {
        expect(fenetre.EffacerAppareil.MOT_DES_PRODUCTIONS).toBe('les productions reçues');
        expect(T.etape2).toBe("Luciole va effacer de ce navigateur tout ce qu'elle y garde : tes données, les productions reçues, " +
            "ta clé de signature et tes réglages. Elle ne fait aucune copie avant d'effacer.");
        expect(T.annuler).toBe('Annuler');
        expect(T.effacer).toBe('Effacer Luciole');
    });

    it('étape 3 et les états de la page à part', () => {
        const texte = PAGE.replace(/&nbsp;/g, ' ');
        expect(texte).toContain('Les fichiers que tu as téléchargés (codex, PDF, exports, table de correspondance) restent là où tu les as rangés. ' +
            'Luciole ne peut pas les atteindre : supprime ceux que tu ne veux pas laisser.');
        for (const t of ['Effacement en cours…', 'Luciole est effacée de ce navigateur', 'Tu peux fermer cet onglet.',
            "Luciole n'a pas pu tout effacer.", 'Ferme ses autres onglets, puis réessaie.', '>Réessayer<',
            "Rien n'a été effacé ici.", '>Ouvrir Luciole<', 'Luciole a été effacée depuis un autre onglet.', 'Tu peux fermer celui-ci.']) {
            expect(texte, t).toContain(t);
        }
    });

    it('le serveur muet, la carte Maintenance et la bulle', () => {
        expect(T.serveurMuet).toBe("Rien n'a été effacé : Luciole a besoin d'une connexion pour ce geste. Réessaie quand tu seras en ligne.");
        const bloc = tranche(INDEX, 'id="section-effacer-appareil"', '<!-- Informations techniques -->');
        expect(bloc.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ')).toContain('Pour un appareil que tu quittes, prêtes ou donnes. ' +
            'Pour repartir à neuf sur le même appareil, utilise plutôt « Réinitialiser toutes les données ».');
        expect(bloc).toMatch(/<button class="btn btn-supprimer" data-action="effacerLucioleDeCetAppareil">\s*Effacer Luciole de cet appareil\s*<\/button>/);
        expect(bloc).toContain('data-tooltip="donnees-effacer-appareil"');
        expect(lire('js/accompagnement-contenu-hover.js')).toContain("'donnees-effacer-appareil':\n        'Efface de ce navigateur tout ce que Luciole y garde, " +
            "sans écrire de codex d\\'abord. Les fichiers téléchargés restent. Irréversible.'");
    });

    it('l\'encadré Loi 25 de l\'aide : la phrase ajoutée (validée par Grégoire le 22 déc.), après celle de « Réinitialiser »', () => {
        expect(INDEX.replace(/&nbsp;/g, ' ')).toContain('« Réinitialiser toutes les données » efface tout, sans retour possible. ' +
            "« Effacer Luciole de cet appareil » efface aussi ta clé de signature, sans écrire de codex : c'est le geste à faire avant de céder un appareil. Pour le détail :");
    });

    it('le bloc est dans Maintenance, sous « Réinitialisation complète » et avant « Informations techniques »', () => {
        const maintenance = position(INDEX, 'id="accordeon-maintenance"');
        const reinit = position(INDEX, 'data-action="reinitialiserDonnees"');
        const effacer = position(INDEX, 'id="section-effacer-appareil"');
        const infos = position(INDEX, '<!-- Informations techniques -->');
        expect(reinit).toBeGreaterThan(maintenance);
        expect(effacer).toBeGreaterThan(reinit);
        expect(infos).toBeGreaterThan(effacer);
    });
});

describe('« Réinitialiser toutes les données » reste telle quelle', () => {
    it('`reinitialiserDonnees` est celle de la 1.283, au caractère près', () => {
        const source = lire('js/import-export.js');
        const corps = tranche(source, 'async function reinitialiserDonnees()', '/* ===============================\n   IMPORT CONFIGURATION');
        // Si « Réinitialiser » change un jour pour de bon, c'est un autre lot : il mettra cette empreinte à jour.
        expect(createHash('sha256').update(corps).digest('hex'))
            .toBe('5647045028fb2e4965aab0265e58d034ea30a1b07ca60dc57a3184fc70549a52');
        expect(INDEX).toContain('<button class="btn btn-supprimer" data-action="reinitialiserDonnees">');
    });
});

describe('la page à part ne charge que son script', () => {
    it('un seul script, le sien, et aucun script en ligne', () => {
        const scripts = [...PAGE.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
        expect(scripts).toHaveLength(1);
        expect(scripts[0][1]).toMatch(/src="js\/effacer-appareil-page\.js\?v=\d{8}[a-z]"/);
        expect(scripts[0][2].trim()).toBe('');
        expect(PAGE).not.toMatch(/\son[a-z]+\s*=/i);
        expect(PAGE).toContain("script-src 'self';");
    });

    it('son script ne charge rien d\'autre et ne mène pas tout seul à l\'application', () => {
        const code = sansCommentaires(SCRIPT_PAGE);
        expect(code).not.toMatch(/createElement\(\s*['"]script|importScripts|import\s*\(|\bfetch\s*\(/);
        expect(code).not.toMatch(/location\.(href|assign|replace|reload)/);
        expect(PAGE).not.toMatch(/http-equiv="refresh"/i);
    });

    it('la publication la contient', () => {
        expect(FICHIERS_RACINE).toContain('effacer.html');
        // Son script part avec le dossier js/, publié en entier.
    });

    it('le jeton, le témoin de l\'autre onglet et le canal portent le même nom des deux côtés', () => {
        for (const nom of ['CLE_JETON', 'CLE_AUTRE_ONGLET', 'NOM_CANAL', 'CLE_SIGNAL']) {
            expect(constante(SCRIPT_APP, nom), nom).toBeTruthy();
            expect(constante(SCRIPT_APP, nom), nom).toBe(constante(SCRIPT_PAGE, nom));
        }
        expect(constante(SCRIPT_APP, 'PAGE_A_PART')).toBe('effacer.html');
    });

    it('la page lit le jeton et le retire avant tout', () => {
        const code = sansCommentaires(SCRIPT_PAGE);
        const demarrer = tranche(code, 'function _demarrer()');
        expect(position(demarrer, '_lireEtRetirer(CLE_JETON)')).toBeLessThan(position(demarrer, '_effacer()'));
        expect(code).toMatch(/sessionStorage\.getItem\(nomCle\);\s*sessionStorage\.removeItem\(nomCle\);/);
    });
});

describe('dans l\'application', () => {
    it('le script est chargé par index.html', () => {
        expect(INDEX).toMatch(/<script src="js\/effacer-appareil\.js\?v=\d{8}[a-z]" type="text\/luciole"><\/script>/);
    });

    it('les invites « Quitter la page ? » se taisent pendant le départ d\'un effacement confirmé', () => {
        // Les trois écouteurs qui peuvent retenir la page (preventDefault / returnValue).
        for (const f of ['js/codex.js', 'js/db.js', 'js/ui-dialogues.js']) {
            const code = lire(f);
            const ecouteurs = [...code.matchAll(/addEventListener\('beforeunload', function ?\((\w+)\) \{\n([^\n]*\n){0,2}?\s*if \(window\.effacementConfirmeEnCours === true\) return;/g)];
            expect(ecouteurs, f).toHaveLength(1);
        }
        // Aucun autre écouteur de js/ ne retient la page : s'il en vient un, il doit se taire aussi.
        const retiennent = fichiersJs().filter((f) => {
            const morceaux = sansCommentaires(lire(f)).split("addEventListener('beforeunload',").slice(1);
            // Le corps de l'écouteur : jusqu'à la fermeture de son `addEventListener` (`});` en début de ligne indentée).
            return morceaux.some((m) => /returnValue|preventDefault/.test(m.split(/\n\s*\}\);/)[0]));
        });
        expect(retiennent.sort()).toEqual(['js/codex.js', 'js/db.js', 'js/ui-dialogues.js']);
    });

    it('le drapeau n\'est levé que par le départ, et il retombe si le départ n\'a pas lieu', () => {
        const code = sansCommentaires(SCRIPT_APP);
        expect(code.match(/effacementConfirmeEnCours = true/g)).toHaveLength(1);
        expect(code.match(/effacementConfirmeEnCours = false/g)).toHaveLength(2);
        expect(code).toContain('window.location.replace(PAGE_A_PART)');
        // Aucun confirm/prompt/alert natif dans le geste.
        expect(code).not.toMatch(/\b(confirm|prompt|alert)\s*\(/);
    });

    it('« Enregistrer sous » rend son résultat, et la base du dossier lié ferme ses connexions', () => {
        expect(lire('js/codex.js')).toMatch(/async function actionEnregistrerSous\(\) \{\s*return _mettreAJourLeCodex\(true\);\s*\}/);
        const reserve = sansCommentaires(lire('js/reserve.js'));
        expect(reserve.match(/_ouvrirStoreHandles\(\)/g)).toHaveLength(2);   // sa définition, et `_avecStoreHandles`
        const avec = tranche(reserve, 'function _avecStoreHandles', 'function _persistanceFSAPIActive');
        expect(avec.match(/idb\.close\(\)/g)).toHaveLength(4);
    });
});
