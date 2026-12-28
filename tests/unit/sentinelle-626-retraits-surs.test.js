import { describe, it, expect, beforeAll } from 'vitest';
import { tranche } from './_helpers/tranche.js';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// #626 / S8 du plan « modèle d'objets de l'onglet Conception » — retraits sûrs
// statiquement (constats S5 partie morte, M2, M3, M4, M5, M8, M11 de
// `Rapports/AUDIT-modele-objets-conception-2026-08-30.md`).
//
// Ce banc verrouille les DEUX côtés, et c'est délibéré : une assertion d'absence
// seule ne distingue pas « le symbole a été retiré » de « je regarde le mauvais
// fichier ». Chaque retrait est donc apparié à un témoin — l'implémentation
// VIVANTE qui gagnait déjà par l'ordre de chargement, ou le consommateur qui
// justifiait de garder le symbole.
//
// ⚠ DEUX CONSTATS DE L'AUDIT ONT ÉTÉ RÉFUTÉS À LA MESURE, et ce banc les fige
// pour que personne ne les réapplique sur la foi du rapport :
//   · M11 disait `planificationCarte.etat` « exposé sans consommateur ». FAUX :
//     `js/planification-export.js` le lit trois fois (l.336, l.363, l.375) via
//     `carte()`. Le retirer casserait l'export du plan de cours.
//   · M5 disait `sauvegarderModeCalculObjectifs` « exporté, zéro appelant ».
//     Il n'était pas exporté du tout, et il avait un appelant
//     (`changerModeCalculObjectifs`). Retiré AVEC sa ligne d'appel.
//
// BREAK-TEST — TROIS mutations, une par côté, le 31 août 2026. Un rouge obtenu
// sur le seul côté « retrait » ne prouverait que la moitié : il resterait
// possible que les témoins passent parce qu'ils n'assertent rien.
//   1. côté RETRAIT — remettre `window.creerNouvellePratique` dans
//      pratiques-gestion.js …………………………………………………… code de sortie 1
//   2. côté RÉFUTATION — retirer `etat: etat,` de l'export de
//      planification-carte.js ………………………………………………… code de sortie 1
//   3. côté FUSION — donner à `supprimerProduction` le geste de l'implémentation
//      MORTE (`afficherTableauProductions`) au lieu de celui du survivant
//      (`afficherListeProductions`) : se tromper de survivant dans une fusion se
//      lit ici, et nulle part ailleurs ………………………… code de sortie 1
// Restauration PAR COPIE (jamais `git checkout` : l'arbre porte du travail non
// commité) → code de sortie 0.

const src = {};
const FICHIERS = [
    'js/pratiques-gestion.js',
    'js/productions-liste.js',
    'js/pratiques.js',
    'js/cc-license.js',
    'js/tableau-bord-apercu.js',
    'js/main.js',
    'js/grilles-bibliotheque.js',
    'js/grilles.js',
    'js/cartouches-bibliotheque.js',
    'js/cartouches.js',
    'js/productions.js',
    'js/accompagnement-contenu-popup.js',
    'js/planification-carte.js',
    'js/planification-export.js'
];

beforeAll(() => {
    for (const f of FICHIERS) src[f] = readFileSync(path.join(racine, f), 'utf8');
    src['index.html'] = readFileSync(path.join(racine, 'index.html'), 'utf8');
});

// Les assertions de PRÉSENCE portent sur le code seul : un nom cité dans un
// commentaire d'historique ne prouve pas qu'il est encore appelé, et un nom
// retiré reste souvent mentionné dans la note qui explique son retrait.
function sansCommentaires(code) {
    return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '');
}
function code(f) {
    return sansCommentaires(src[f]);
}

describe('#626 · S5 partie morte — la définition perdante de `creerNouvellePratique` est retirée', () => {

    it('pratiques-gestion.js ne définit ni n\'expose plus `creerNouvellePratique`', () => {
        const c = code('js/pratiques-gestion.js');
        expect(c).not.toMatch(/function\s+creerNouvellePratique\s*\(/);
        expect(c).not.toMatch(/window\.creerNouvellePratique\s*=/);
    });

    // TÉMOIN — celle qui gagnait déjà par l'ordre de chargement (position 80
    // contre 44 dans index.html) doit rester, et le bouton doit encore la viser.
    it('TÉMOIN · pratiques.js reste le seul à définir et exposer `creerNouvellePratique`', () => {
        const c = code('js/pratiques.js');
        expect(c).toMatch(/function\s+creerNouvellePratique\s*\(/);
        expect(c).toMatch(/window\.creerNouvellePratique\s*=/);
    });

    it('TÉMOIN · le bouton d\'index.html vise toujours `creerNouvellePratique`', () => {
        expect(src['index.html']).toContain('data-action="creerNouvellePratique"');
    });
});

describe('#626 · M3 — les deux clusters shadowés morts sont retirés', () => {

    // Ils scannaient les suffixes obsolètes `_grilles` / `_cartouches`, quand la
    // clé réelle est `<id>_grillesTemplates`. Shadowés en plus par une définition
    // chargée après : le `window.X` de la bibliothèque n'a jamais gagné.
    const CLUSTER_GRILLES = ['listerTrimestresAvecGrilles', 'formaterNomTrimestreGrilles', 'obtenirGrillesTrimestre'];
    const CLUSTER_CARTOUCHES = ['listerTrimestresAvecCartouches', 'formaterNomTrimestreCartouches', 'obtenirCartouchesTrimestre'];

    it('grilles-bibliotheque.js ne porte plus le cluster `_grilles`', () => {
        const c = code('js/grilles-bibliotheque.js');
        for (const nom of CLUSTER_GRILLES) {
            expect(c, `${nom} ne doit plus être défini`).not.toMatch(new RegExp(`function\\s+${nom}\\s*\\(`));
            expect(c, `window.${nom} ne doit plus être exposé`).not.toMatch(new RegExp(`window\\.${nom}\\s*=`));
        }
        expect(c, 'le suffixe obsolète _grilles ne doit plus être scanné').not.toContain("endsWith('_grilles')");
    });

    it('cartouches-bibliotheque.js ne porte plus le cluster `_cartouches`', () => {
        const c = code('js/cartouches-bibliotheque.js');
        for (const nom of CLUSTER_CARTOUCHES) {
            expect(c, `${nom} ne doit plus être défini`).not.toMatch(new RegExp(`function\\s+${nom}\\s*\\(`));
            expect(c, `window.${nom} ne doit plus être exposé`).not.toMatch(new RegExp(`window\\.${nom}\\s*=`));
        }
    });

    // TÉMOIN — les implémentations vivantes, celles qui lisent la clé namespacée.
    it('TÉMOIN · grilles.js et cartouches.js gardent leur implémentation vivante', () => {
        expect(code('js/grilles.js')).toMatch(/function\s+listerTrimestresAvecGrilles\s*\(/);
        expect(code('js/cartouches.js')).toMatch(/function\s+listerTrimestresAvecCartouches\s*\(/);
    });

    // Le reste des deux bibliothèques n'est PAS mort : ne pas l'emporter au passage.
    it('TÉMOIN · le reste des deux modules bibliothèque est intact', () => {
        expect(code('js/grilles-bibliotheque.js')).toMatch(/function\s+ajouterGrilleALaBibliotheque\s*\(/);
        expect(code('js/cartouches-bibliotheque.js')).toMatch(/function\s+ajouterCartoucheALaBibliotheque\s*\(/);
    });
});

describe('#626 · M4 — deux des trois couches d\'override de productions.js sont fusionnées', () => {

    // Le motif retiré : une fonction définie puis re-enveloppée plus bas « pour le
    // nouveau layout », l'originale capturée dans un `const …Originale`.
    //
    // ⚠ LE TROISIÈME CAS, `annulerFormProduction`, EST DEHORS — inscrit #633, et
    // ce n'est pas un report en silence. S8 s'appelle « retraits sûrs
    // STATIQUEMENT » ; celui-là ne l'est pas. Ses DEUX corps sont vivants : le
    // wrapper depuis `window` (data-action, productions-liste.js:420),
    // l'originale depuis l'IIFE (fin de `sauvegarderProduction`, et le wrapper de
    // `supprimerProduction`). Fusionner change quatre sites d'appel et RÉPARE au
    // passage un défaut latent (surlignage mort de la barre latérale après
    // suppression de la production affichée) — un correctif de comportement porte
    // son propre item, et exige un test manuel qu'un smoke console ne remplace pas.
    // ↻ 1.306 (#628) : `supprimerProduction`, sans bouton depuis la refonte de l'écran, est retirée ; le geste
    // de l'écran est `supprimerProductionActive` (productions-liste.js). Reste une couche fusionnée à tenir.
    const FUSIONNES = ['sauvegarderProduction'];

    it('plus aucune capture `…Originale` pour les deux couches fusionnées', () => {
        const c = code('js/productions.js');
        expect(c).not.toMatch(/const\s+sauvegarderProductionOriginale\s*=/);
        expect(c).not.toMatch(/const\s+supprimerProductionOriginale\s*=/);
    });

    it('le nom fusionné n\'a qu\'UNE définition dans productions.js', () => {
        const c = code('js/productions.js');
        for (const nom of FUSIONNES) {
            const definitions = c.match(new RegExp(`(?:^|\\n)\\s*(?:async\\s+)?function\\s+${nom}\\s*\\(`, 'g')) || [];
            const reaffectations = c.match(new RegExp(`(?:^|\\n)\\s*window\\.${nom}\\s*=\\s*(?:async\\s+)?function\\b`, 'g')) || [];
            expect(definitions.length, `${nom} : une seule déclaration attendue`).toBe(1);
            expect(reaffectations.length, `${nom} : plus de réaffectation sur window`).toBe(0);
        }
    });

    // TÉMOIN — la surface d'exports du dispatcher data-action ne bouge pas, et
    // `annulerFormProduction` reste exposé (une seule couche depuis #633).
    it('TÉMOIN · les noms restent exposés, chacun atteignable depuis window', () => {
        const c = code('js/productions.js');
        for (const nom of FUSIONNES) {
            const exports = c.match(new RegExp(`(?:^|\\n)\\s*window\\.${nom}\\s*=\\s*${nom}\\s*;`, 'g')) || [];
            expect(exports.length, `window.${nom} doit être posé exactement une fois`).toBe(1);
        }
        expect(c).toMatch(/window\.annulerFormProduction\s*=/);
    });

    // TÉMOIN — ce que la fusion de `sauvegarderProduction` devait CONSERVER : le
    // rafraîchissement de la barre latérale que seul le wrapper ajoutait.
    it('TÉMOIN · la couche unique de `sauvegarderProduction` garde le geste du wrapper', () => {
        const c = code('js/productions.js');
        const debut = c.indexOf('async function sauvegarderProduction');
        expect(debut, 'sauvegarderProduction doit exister').toBeGreaterThan(-1);
        const corps = c.slice(debut, c.indexOf('\n}', debut));
        expect(corps).toContain('afficherListeProductions()');
    });

    // TÉMOIN — ce que la fusion de `supprimerProduction` devait CONSERVER, tenu depuis la 1.306 par le seul
    // geste qui reste, `supprimerProductionActive` : la suppression DANS la file (#522), et plus aucune seconde
    // suppression dans productions.js.
    it('TÉMOIN · la suppression de l\'écran écrit dans la file, et productions.js n\'en porte plus', () => {
        const corps = tranche(code('js/productions-liste.js'), 'async function supprimerProductionActive() {', '\n}\n');
        expect(corps).toContain('db.modifier(getCleProductions()');
        expect(code('js/productions.js')).not.toMatch(/function\s+supprimerProduction\s*\(/);
    });

    // #633 (11 oct. 2026) — LIVRÉ : la mise à l'écart se retourne. Un seul corps, exposé une
    // fois, qui fait l'union des deux d'avant (accueil, surlignage ET `productionEnEdition`).
    it('#633 · `annulerFormProduction` n\'a plus qu\'un corps, qui fait les gestes des deux', () => {
        const c = code('js/productions.js');
        expect(c.match(/(?:^|\n)\s*function\s+annulerFormProduction\s*\(/g) || []).toHaveLength(1);
        expect(c).not.toMatch(/window\.annulerFormProduction\s*=\s*function\b/);
        expect(c).not.toMatch(/const\s+annulerFormProductionOriginale\s*=/);
        expect(c.match(/(?:^|\n)\s*window\.annulerFormProduction\s*=\s*annulerFormProduction\s*;/g) || []).toHaveLength(1);
        const corps = tranche(c, 'function annulerFormProduction() {', '\n}\n');
        // #1147 (24 oct. 2026) : le surlignage de la barre latérale devient le menu remis à « Aucune … ».
        for (const geste of ["getElementById('accueilProductions')", "MenuSelection.marquer('menuProductions', null)",
            "getElementById('optionsImportExportProductions')", 'productionEnEdition = null;']) {
            expect(corps, geste).toContain(geste);
        }
    });
});

describe('#626 · M5 — les écrivains morts sur DOM disparu sont retirés', () => {

    // Leurs cibles `v2-*` ont quitté index.html avec #434 (9 août 2026). Rappelés,
    // ils écrasaient les champs de `modalitesEvaluation` avec des chaînes vides.
    // #469 (11 oct. 2026) — `pratique-notation-v2.js` est RETIRÉ en entier : ses 14 cibles
    // `v2-*` avaient toutes quitté index.html, et ses trois appelants gardés ne faisaient rien.
    // Le trio que ce bloc surveillait ne peut revenir que par un autre fichier : on le cherche
    // partout dans js/.
    it('pratique-notation-v2.js n\'existe plus, et le trio mort n\'est défini nulle part', () => {
        expect(existsSync(path.join(racine, 'js', 'pratique-notation-v2.js'))).toBe(false);
        const tous = readdirSync(path.join(racine, 'js')).filter((f) => f.endsWith('.js'))
            .map((f) => readFileSync(path.join(racine, 'js', f), 'utf8')).join('\n');
        for (const nom of ['changerVariantePANStandards', 'sauvegarderPratiqueBaseV2', 'sauvegarderModeCalculObjectifs']) {
            expect(tous, `${nom} ne doit plus être défini`).not.toMatch(new RegExp(`function\\s+${nom}\\s*\\(`));
        }
    });

    // 1.280, lot 3 (17 déc. 2026) — `js/pratiques/pratique-interface.js` EST RETIRÉ EN ENTIER. Le 31 août, ce banc en
    // gardait le contrat `IPratique` comme documentation, et n'en retirait qu'un bloc faux. Le fichier n'a jamais été
    // chargé (ni index.html, ni un autre `js/`), il n'était pas du JavaScript valide (`export {}` au fond d'une IIFE) et
    // il imposait une exception nommée à trois bancs. Le contrat qui s'applique vraiment est la liste que
    // `enregistrerPratique` exige à l'enregistrement (pratique-registre.js) : c'est le témoin ci-dessous.
    it('pratique-interface.js n\'existe plus, et plus rien ne le nomme dans js/ ni dans index.html', () => {
        expect(existsSync(path.join(racine, 'js', 'pratiques', 'pratique-interface.js'))).toBe(false);
        const sources = readdirSync(path.join(racine, 'js'), { recursive: true }).map(String).filter((f) => f.endsWith('.js'))
            .map((f) => readFileSync(path.join(racine, 'js', f), 'utf8'));
        sources.push(readFileSync(path.join(racine, 'index.html'), 'utf8'));
        expect(sources.length).toBeGreaterThan(150);
        expect(sources.filter((t) => t.includes('pratique-interface')).length).toBe(0);
    });

    // TÉMOIN — le contrat vivant : les méthodes que le registre exige de toute pratique enregistrée.
    it('TÉMOIN · le contrat `IPratique` reste exigé par le registre, méthode par méthode', () => {
        const registre = readFileSync(path.join(racine, 'js', 'pratiques', 'pratique-registre.js'), 'utf8');
        const bloc = tranche(registre, 'const methodesRequises = [', undefined, { longueurMin: 200 });
        const liste = tranche(bloc, 'const methodesRequises = [', '];', { longueurMin: 100 });
        // ↻ #1368 (1.305, 27 déc. 2026) : `detecterDefis`, `identifierPattern` et `genererCibleIntervention`, sans
        // lecteur, sont sorties du contrat (et des quatre pratiques). Le contrat vivant garde les six autres.
        for (const methode of ['obtenirNom', 'obtenirId', 'obtenirDescription', 'calculerPerformance', 'calculerCompletion', 'calculerDetailsCompletion']) {
            expect(liste, methode).toContain(`'${methode}'`);
        }
        for (const methode of ['detecterDefis', 'identifierPattern', 'genererCibleIntervention']) {
            expect(liste.replace(/\/\/.*$/gm, ''), methode).not.toContain(methode);
        }
        expect(bloc).toMatch(/doit implémenter la méthode/);
    });
});

describe('#626 · M2 / D5 — les clés mortes ne sont plus lues', () => {

    it('`pratiques_configurations` n\'est plus lue par cc-license.js', () => {
        expect(code('js/cc-license.js')).not.toContain('pratiques_configurations');
    });

    it('`bibliotheque-pratiques` (kebab, jamais écrite) n\'est plus lue', () => {
        expect(code('js/tableau-bord-apercu.js')).not.toContain('bibliotheque-pratiques');
    });

    it('la migration `pratiquesPersonnalisees` de main.js est retirée', () => {
        expect(code('js/main.js')).not.toContain('pratiquesPersonnalisees');
    });

    // TÉMOIN — le volet VIVANT de la même migration reste. Le retrait de #626
    // visait le volet 3 seul. Le volet `preferencesUtilisateur` est parti à son
    // tour au #823 (10 sept. 2026), avec la préférence « Découpler P et N » que
    // personne ne lisait : il ne reste que le volet des pratiques.
    // #900 (lot N6, 23 sept. 2026) : le dernier volet part à son tour — il renommait `decouplerPR` en `decouplerPN`,
    // un champ que personne ne lit sous l'un ou l'autre nom. Rien n'est effacé chez les gens.
    it('la migration `decouplerPR` → `decouplerPN` est retirée, volets des pratiques et des préférences (#823, #900)', () => {
        const c = code('js/main.js');
        expect(c).not.toContain("db.setSync('migration_decoupler_pn_done'");
        expect(c).not.toContain("db.getSync('bibliothequePratiques'");
        expect(c).not.toContain("db.getSync('preferencesUtilisateur'");
    });

    // TÉMOIN — la vraie clé de la bibliothèque n'est pas emportée au passage.
    it('TÉMOIN · `bibliothequePratiques` reste la clé du module propriétaire', () => {
        // ↻ 11 oct. 2026 (#634) : l'aperçu ne lit plus `pratiquesConfigurables` lui-même ; il
        // passe par la résolution de la note, qui la lit (pratique-registre.js). Tenu par
        // `sentinelle-634-seuil-p-comme-la-note`, sur les modules réels.
        // ↻ 23 déc. 2026 (#1206) : le seuil se lit par `minimumDeLaPratiqueActive` (profil-etudiant-calculs.js), la même
        // lecture que la fiche Performance ; l'aperçu ne lit plus la configuration lui-même.
        expect(code('js/tableau-bord-apercu.js')).toContain('window.minimumDeLaPratiqueActive()');
    });
});

describe('#626 · M8 — les deux entrées `conception-apercu-legacy` sont retirées', () => {

    // ↻ 1er déc. 2026 : le guidage de la démo (js/guidage-demo.js) est retiré en entier ; reste la fiche d'aide.
    it('la fiche d\'aide ne porte pas l\'entrée', () => {
        expect(src['js/accompagnement-contenu-popup.js']).not.toContain('conception-apercu-legacy');
    });

    // TÉMOIN — un `voirAussi` qui pointe vers une fiche absente est un lien mort
    // silencieux : toutes les cibles doivent exister.
    it('TÉMOIN · toute cible de `voirAussi` correspond à une fiche définie', () => {
        const brut = src['js/accompagnement-contenu-popup.js'];
        const fiches = new Set([...brut.matchAll(/^\s{4}'([a-z0-9-]+)':\s*\{/gm)].map(m => m[1]));
        // ↻ Lot « points i » (2 déc. 2026) : 63 fiches « i » ont quitté le catalogue ; il en reste une depuis le 3 déc. (`conception-materiel` partie). Le plancher (plus de 5)
        // devient la liste exacte : la détection doit encore la trouver, sinon ce témoin ne prouve rien.
        expect([...fiches].sort(), 'la détection des fiches trouve celle qui reste').toEqual(['accueil-donnees-demo']);
        const cibles = new Set();
        for (const m of brut.matchAll(/voirAussi:\s*\[([^\]]*)\]/g)) {
            for (const c of m[1].matchAll(/'([a-z0-9-]+)'/g)) cibles.add(c[1]);
        }
        const orphelines = [...cibles].filter(c => !fiches.has(c)).sort();
        expect(orphelines).toEqual([]);
    });

});

describe('#626 · M11 — menus résidus', () => {

    it('`onChangeGrilleCartouche` (deprecated, zéro appelant) est retiré', () => {
        const c = code('js/cartouches.js');
        expect(c).not.toMatch(/function\s+onChangeGrilleCartouche\s*\(/);
        expect(c).not.toMatch(/window\.onChangeGrilleCartouche\s*=/);
    });

    // ↻ #469 (1.305, 27 déc. 2026) : `exporterCartoucheActive`, sans appelant, est retirée : plus aucune pose.
    it('`exporterCartoucheActive` n\'est plus exposée du tout : la fonction est retirée', () => {
        const c = code('js/cartouches.js');
        const poses = c.match(/(?:^|\n)\s*window\.exporterCartoucheActive\s*=/g) || [];
        expect(poses.length).toBe(0);
        expect(c).not.toMatch(/function\s+exporterCartoucheActive\s*\(/);
    });

    // TÉMOIN — la fonction elle-même, et la nouvelle unifiée vers laquelle
    // l'obsolète redirigeait, restent.
    it('TÉMOIN · `onChangeSelectionCartouche` reste définie', () => {
        const c = code('js/cartouches.js');
        expect(c).toMatch(/function\s+onChangeSelectionCartouche\s*\(/);
        expect(c).toMatch(/window\.onChangeSelectionCartouche\s*=/);
    });

    it('l\'aller-retour no-op `lire()` → `remplacer()` de pratiques.js est retiré', () => {
        // `chargerConfigurationPratique` lisait `modalitesEvaluation` puis la
        // réécrivait telle quelle : les deux miroirs qui mutaient l'objet entre
        // les deux ont été retirés par #436 G2-b et #328 L2-c.
        const c = code('js/pratiques.js');
        const debut = c.indexOf('function chargerConfigurationPratique');
        expect(debut, 'chargerConfigurationPratique doit exister').toBeGreaterThan(-1);
        const corps = c.slice(debut, c.indexOf('\nfunction ', debut + 10));
        expect(corps).not.toContain('window.modalitesEvaluation.remplacer(modalites)');
        expect(corps).not.toContain('const modalites = window.modalitesEvaluation.lire()');
    });

    // TÉMOIN — le reste de la fonction fait un vrai travail : ne pas la vider.
    it('TÉMOIN · `chargerConfigurationPratique` garde son travail réel', () => {
        const c = code('js/pratiques.js');
        const debut = c.indexOf('function chargerConfigurationPratique');
        const corps = c.slice(debut, c.indexOf('\nfunction ', debut + 10));
        expect(corps).toContain('afficherSectionsSelonConfig(config)');
        expect(corps).toContain("sessionStorage.setItem('pratiqueSelectionnee'");
    });

    it('la copie fantôme `js/.fuse_hidden*` a disparu de l\'arbre', () => {
        const restants = readdirSync(path.join(racine, 'js')).filter(n => n.startsWith('.fuse_hidden'));
        expect(restants).toEqual([]);
    });

    // ⚠ TÉMOIN DE RÉFUTATION — M11 réclamait le retrait de `planificationCarte.etat`
    // « exposé sans consommateur ». Il en a trois, dans l'export du plan de cours.
    // Ce banc fige la réfutation : le prochain qui lira le rapport rougira ici
    // avant de casser l'export.
    it('RÉFUTATION M11 · `planificationCarte.etat` reste exposé — il a trois consommateurs', () => {
        expect(code('js/planification-carte.js')).toMatch(/\betat:\s*etat\b/);
        const exportPlan = code('js/planification-export.js');
        expect(exportPlan).toContain('c.etat');
        expect((exportPlan.match(/\bc\.etat\b/g) || []).length).toBeGreaterThanOrEqual(3);
    });
});

describe('#626 · le piège du §13 — aucun `/**` orphelin dans les fichiers touchés', () => {

    // Retirer une fonction sans emporter son bloc JSDoc laisse un `/**` qui
    // n'ouvre plus rien : il avale silencieusement le code suivant jusqu'au
    // prochain `*/`. `node --check` ne le voit pas ; l'exécution rend une
    // ReferenceError.
    it('chaque `/**` est refermé avant le suivant, et aucun n\'avale une déclaration', () => {
        const fautifs = [];
        for (const f of FICHIERS) {
            const lignes = src[f].split('\n');
            let ouvert = -1;
            for (let i = 0; i < lignes.length; i++) {
                const l = lignes[i];
                if (ouvert === -1) {
                    if (/^\s*\/\*\*/.test(l) && !/\*\//.test(l)) ouvert = i;
                } else {
                    if (/^\s*\/\*\*/.test(l)) { fautifs.push(`${f}:${ouvert + 1} — rouvert en ${i + 1} sans fermeture`); ouvert = i; continue; }
                    if (/^\s*(?:async\s+)?function\s|^\s*window\.[A-Za-z_$]|^\s*const\s|^\s*\}/.test(l)) {
                        fautifs.push(`${f}:${ouvert + 1} — avale la ligne ${i + 1} : ${l.trim().slice(0, 60)}`);
                        ouvert = -1;
                        continue;
                    }
                    if (/\*\//.test(l)) ouvert = -1;
                }
            }
            if (ouvert !== -1) fautifs.push(`${f}:${ouvert + 1} — jamais refermé`);
        }
        expect(fautifs).toEqual([]);
    });
});
