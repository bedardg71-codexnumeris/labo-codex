/**
 * 1.289, lot B (23 déc. 2026) — LES ÉCARTS RESTANTS DE #1080 ET DE #1081, revérifiés le 22 déc.
 * Consigne : plans de travail/…corriger-son-materiel (lot B). Treize entrées ; chacune a ici son essai, de
 * comportement quand la fonction est pure ou se charge seule, de source sinon (le navigateur n'est pas joué ici).
 *
 *   cd tests && npx vitest run unit/sentinelle-1289-lot-b-ecarts-1080-1081.test.js
 *
 * BREAK-TESTS (23 déc. 2026) : notés à chaque bloc ; chacun a été joué, le banc rougit.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

describe('#1080 · 3.17 — dupliquer une production passe par le témoin', () => {
    // BREAK-TEST : remettre `db.modifier(` à la place de `modifierEtAnnoncer(` → rouge.
    const corps = tranche(lire('js/productions-liste.js'), 'async function dupliquerProduction(id) {', 'async function dupliquerProductionActive()');
    it('l\'écriture est `modifierEtAnnoncer`, geste « Dupliquer la production » ; plus d\'annonce à part', () => {
        expect(corps).toContain('await modifierEtAnnoncer(getCleProductions(), (lues) => {');
        expect(corps).toContain("{ geste: 'Dupliquer la production' }");
        expect(corps).not.toContain('db.modifier(');
        expect(corps).not.toContain('annoncerEcritureUsager');
    });
    it('un échec ne redessine rien et n\'annonce aucune copie', () => {
        const apresEchec = tranche(corps, '} catch (erreur) {', 'if (!copieCreee) return;');
        expect(apresEchec).toContain('return;');
        expect(corps.indexOf('notifications.succes(')).toBeGreaterThan(corps.indexOf('if (!copieCreee) return;'));
    });
});

describe('#1081 · 4.5 — une cartouche dont la grille ou l\'échelle a disparu le dit', () => {
    // Les deux fonctions réelles, découpées dans leurs fichiers, sur un vrai <select> (jsdom).
    // BREAK-TEST : retirer de `direReferenceIntrouvable` son appel à `poserReferenceSelect` → « grille disparue » rougit.
    const srcCartouches = lire('js/cartouches.js');
    const srcProductions = lire('js/productions.js');
    const poser = tranche(srcProductions, 'function poserReferenceSelect(select, id, libelle) {', '// Pré-remplit le formulaire');
    const dire = tranche(srcCartouches, 'function direReferenceIntrouvable(select, id, libelle) {', 'async function populerDropdownsCartouche(');
    function monter(optionsHtml) {
        const dom = new JSDOM('<select id="s">' + optionsHtml + '</select>');
        const win = dom.window;
        const consoleMuette = { warn() {}, error() {} };
        win.poserReferenceSelect = new Function('document', 'console', poser + '\nreturn poserReferenceSelect;')(win.document, consoleMuette);
        const fn = new Function('window', dire + '\nreturn direReferenceIntrouvable;')(win);
        return { select: win.document.getElementById('s'), fn };
    }
    it('grille disparue : le menu montre « ⚠ grille introuvable (id) » et garde la référence', () => {
        const { select, fn } = monter('<option value="">-- Grille --</option><option value="G2">Autre</option>');
        fn(select, 'G_PARTIE', 'grille');
        expect(select.value).toBe('G_PARTIE');
        expect(select.options[select.selectedIndex].textContent).toBe('⚠ grille introuvable (G_PARTIE)');
    });
    it('grille présente (retenue par `selected`) : rien n\'est ajouté ; sans référence : rien non plus', () => {
        const a = monter('<option value="">-- Grille --</option><option value="G2" selected>Autre</option>');
        a.fn(a.select, 'G2', 'grille');
        expect(a.select.options.length).toBe(2);
        const b = monter('<option value="">-- Échelle --</option>');
        b.fn(b.select, '', 'échelle');
        expect(b.select.options.length).toBe(1);
    });
    it('les deux menus de la fiche passent par là, et l\'enregistrement ne lit pas ces menus', () => {
        const peupler = tranche(srcCartouches, 'async function populerDropdownsCartouche(', '// #549 — Peupler le dropdown des consignes.');
        expect(peupler).toContain("direReferenceIntrouvable(selectGrille, grilleId, 'grille');");
        expect(peupler).toContain("direReferenceIntrouvable(selectEchelle, echelleId, 'échelle');");
        const sauver = tranche(srcCartouches, 'async function sauvegarderCartouche() {', 'function etapesChaineCartouche(');
        expect(sauver).not.toContain('selectGrilleCartouche');
        expect(sauver).not.toContain('selectEchelleCartouche');
    });
});

describe('#1081 · 4.29 — la fiche d\'une pratique a son « Fermer »', () => {
    it('le bouton est dans la fiche, et son action est exposée', () => {
        const fiche = tranche(lire('index.html'), '<div id="conteneurEditionPratique"', '<!-- fin conteneurEditionPratique -->');
        expect(fiche).toContain('<button data-action="fermerFichePratique" class="btn btn-annuler">Fermer</button>');
        const src = lire('js/pratiques-gestion.js');
        expect(src).toContain('window.fermerFichePratique = fermerFichePratique;');
        const corps = tranche(src, 'function fermerFichePratique() {', 'window.fermerFichePratique');
        expect(corps).toContain('pratiqueEnEditionMateriel = null;');
        expect(corps).toContain("MenuSelection.marquer('menuPratiques', null);");
    });
});

describe('#1081 · 4.36 — le PDF d\'une sommative en « Niveau de performance » : seulement les niveaux', () => {
    // BREAK-TEST : retirer le bloc `if (niveauxSeulement) { … }` de `construireNoteSommative` → (a) rouge.
    const g = { db: { getSync: (k, d) => (d !== undefined ? d : null), setSync: () => {}, get: async () => null, set: async () => {} }, cle: (k) => 'test_' + k };
    const ECHELLES = {
        ECH_A: { niveaux: [{ code: 'M', nom: 'Maîtrisé' }, { code: 'D', nom: 'En développement' }] },
        ECH_B: { niveaux: [{ code: '3', nom: 'Attendu' }] }
    };
    function note(choix) {
        const w = chargerScript('js/synthese-retroaction-data.js', Object.assign({}, g, {
            designerPratiqueActive: () => ({ donnees: { id: 'p1', type: 'sommative' } }),
            obtenirConfigPratiqueActive: () => ({}),
            obtenirIdPratiqueActive: () => 'p1',
            affichageNoteDeLaPratique: () => 'complet',
            obtenirDonneesSelonMode: () => [],
            obtenirTrimestreActif: () => ({ id: 'T1', nom: 'A2026' }), obtenirPreference: () => null,
            obtenirEchelleResolue: (id) => ECHELLES[id] || null, evaluationNonRemise: () => false, evaluationTravailEnCours: () => false,
            obtenirEtudiantsCoursActif: () => [], obtenirGroupesCours: () => [],
            travauxStockage: { obtenirAnnotationFichier: () => null }, travauxOutils: { AUTOCOLLANTS: [] },
            calculerDetailsNoteFinale: () => null,
            simulerIndices: () => ({ recit: { famille: 'SOM', synthese: { noteFinale: 71.25 }, resultats: [
                { label: 'Analyse 1', productionId: 'P1', echelleId: 'ECH_A', niveau: 'M', enPoints: false, note: 80, sort: 'compte' },
                { label: 'Analyse 2', productionId: 'P2', echelleId: 'ECH_B', niveau: '3', enPoints: false, note: 70, sort: 'compte' },
                { label: 'Code renommé', productionId: 'P3', echelleId: 'ECH_A', niveau: 'Z', enPoints: false, note: 65, sort: 'compte' },
                { label: 'Examen en points', productionId: 'P4', echelleId: null, niveau: null, enPoints: true, note: 62, sort: 'compte' }
            ] } })
        }));
        const ev = { id: 'E1', etudiantDA: '1111111', productionId: 'P1', grilleId: 'G1', echelleId: 'ECH_A', niveauFinal: 'M', noteFinale: 80,
            criteres: [{ critereId: 'c1', critereNom: 'Structure', niveauSelectionne: 'M', ponderation: 100 }],
            optionsAffichage: choix ? { affichageNote: choix } : undefined };
        return w.syntheseRetroactionData.construireFeedback(ev, { id: 'F1' }, null).bilan.note;
    }
    it('(a) « lettre » : ni moyenne ni note ; chaque production dit son niveau dans SON échelle', () => {
        const n = note('lettre');
        expect(n.sommative).toBe(true);
        expect(n.niveauxSeulement).toBe(true);
        expect(n.moyenne).toBeNull();
        expect(n.selection.slice(0, 3)).toEqual([
            { titre: 'Analyse 1', niveau: 'Maîtrisé', note: null, activite: '' },
            { titre: 'Analyse 2', niveau: 'Attendu', note: null, activite: '' },
            { titre: 'Code renommé', niveau: 'Z', note: null, activite: '' }       // l'échelle ne connaît plus le code : le code tel quel
        ]);
        expect(JSON.stringify(n.selection.slice(0, 3))).not.toMatch(/%/);
    });
    it('(b) une production en points reste chiffrée, sans niveau (elle n\'en a pas)', () => {
        expect(note('lettre').selection[3]).toEqual({ titre: 'Examen en points', niveau: null, note: 62, activite: '' });
    });
    it('(c) sans le choix « lettre » : la note cumulée et les notes, comme avant', () => {
        const n = note(null);
        expect(n.niveauxSeulement).toBeUndefined();
        expect(n.moyenne).toBe(71.3);
        expect(n.selection[0]).toEqual({ titre: 'Analyse 1', niveau: null, note: 80, activite: '' });
    });
});

describe('#1081 · 4.49 — l\'idée est dite inspirée de sa source, sans guillemets de citation', () => {
    it('l\'assistant et le guide nomment le billet ; l\'ancienne citation entre guillemets est partie', () => {
        const assistant = lire('js/wizard-pratique-v2.js');
        expect(assistant).toContain("L\\'algorithme propose, le jugement tranche : tu peux toujours t\\'écarter de cette suggestion. Idée inspirée de Bruno Voisard, « La machine à produire des notes » (Substack, 4 mai 2026).");
        expect(assistant).not.toContain("« L\\'algorithme propose, le jugement tranche »");
        expect(lire('js/guides-pedagogiques.js')).toContain("est inspirée de Bruno Voisard, «&nbsp;La machine à produire des notes&nbsp;» (Substack, 4&nbsp;mai 2026).");
    });
});

describe('#1081 · 4.111 — le message nomme les liens passés à « se réactive dans »', () => {
    // BREAK-TEST : rendre `n + ' liens mis à jour'` sans la liste → rouge.
    const src = lire('js/planification-carte.js');
    const code = tranche(src, 'var MAX_LIENS_NOMMES = 4;', 'window.messageLiensReactives = messageLiensReactives;');
    const message = new Function(code + '\nreturn messageLiensReactives;')();
    it('un lien, deux liens : nommés par leurs deux blocs', () => {
        expect(message([{ de: 'Le schéma narratif', vers: 'Ouverture 3' }]))
            .toBe('1 lien mis à jour, « se réactive dans » : Le schéma narratif → Ouverture 3.');
        expect(message([{ de: 'A', vers: 'B' }, { de: 'C', vers: 'D' }]))
            .toBe('2 liens mis à jour, « se réactive dans » : A → B ; C → D.');
    });
    it('au-delà de quatre : les quatre premiers, puis le compte du reste', () => {
        const six = [1, 2, 3, 4, 5, 6].map((i) => ({ de: 'S' + i, vers: 'C' + i }));
        expect(message(six)).toBe('6 liens mis à jour, « se réactive dans » : S1 → C1 ; S2 → C2 ; S3 → C3 ; S4 → C4 ; et 2 autres.');
        expect(message(six.slice(0, 5))).toContain(' ; et 1 autre.');
    });
    it('le chargement de la carte passe par ce message', () => {
        expect(src).toContain('afficherToastLien(messageLiensReactives(paires), ');
        expect(src).not.toContain("' mis à jour : « se réactive dans »'");
    });
});

describe('#1081 · 4.115 et 4.154 — au doigt : la recherche de la carte et la navigation de son guide', () => {
    const css = lire('styles.css');
    it('4.115 : sur un écran tactile, le champ fait 44 px et la croix 44 × 44', () => {
        const tactile = tranche(css, '/* #1081 (4.115)', '/* Mode clair — memes tokens, surfaces du mode. */');
        expect(tactile).toContain('.planif-toolbar-recherche { height: 44px; }');
        expect(tactile).toContain('.planif-recherche-effacer { width: 44px; height: 44px;');
        expect(css).not.toContain('.planif-recherche-effacer { width: 28px; height: 28px; }');
    });
    it('4.154 : flèches de 44 px, points de 8 px dans une cible de 22 px, comme les guides pédagogiques', () => {
        const nav = tranche(css, '/* #1081 (4.154) — LA NAVIGATION DU GUIDE DE LA CARTE', '.planif-guide-page-num {');
        expect(nav).toContain('min-width: 44px; min-height: 44px;');
        expect(nav).toMatch(/\.planif-guide-dot \{\s*width: 22px; height: 22px;/);
        expect(nav).toMatch(/\.planif-guide-dot::after \{[^}]*width: 8px; height: 8px;/);
        expect(nav).not.toContain('min-width: 28px');
        expect(nav).not.toContain('width: 7px');
    });
});

describe('#1081 · 4.142 — les cartes à reprendre suivent le calendrier, la plus récente d\'abord', () => {
    // BREAK-TEST : remettre le tri par identifiant décroissant → « h2026 » repasse devant « a2026 », rouge.
    it('a2026 (automne) passe AVANT h2026 (hiver), puis a2025 ; la démonstration à la fin', () => {
        const liste = chargerScript('js/trimestre-v2-liste.js', {
            document: { getElementById: () => null, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }
        });
        const store = {};
        const TRIMESTRES = [
            { id: 'h2026', nom: 'Hiver 2026' }, { id: 'demo', nom: 'Démonstration' },
            { id: 'a2025', nom: 'Automne 2025' }, { id: 'a2026', nom: 'Automne 2026' }, { id: 'h2027', nom: 'Hiver 2027' }
        ];
        TRIMESTRES.forEach((t) => {
            store[t.id + '_planification_mindmap'] = { index: { cartes: [{ id: 'c_' + t.id, nom: 'Carte ' + t.id, coursId: 'COURS' }] }, cartes: {} };
        });
        const fauxWindow = { trierTrimestresChronologique: liste.trierTrimestresChronologique };
        const donnees = chargerScript('js/planification-donnees.js', {
            db: { getSync: (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : (d !== undefined ? d : null)), setSync() {} },
            cle: (k) => 'h2027_' + k, cleSource: (k, tid) => tid + '_' + k,
            obtenirCoursActifId: () => 'COURS', obtenirTrimestreId: () => 'h2027', obtenirTrimestres: () => TRIMESTRES
        }, fauxWindow);
        expect(donnees.planificationDonnees.listerTrimestresAvecCartes().map((t) => t.id)).toEqual(['a2026', 'h2026', 'a2025', 'demo']);
        expect(donnees.planificationDonnees.listerReprisesPourCours('COURS').map((r) => r.trimestreId)).toEqual(['a2026', 'h2026', 'a2025', 'demo']);
    });
});

describe('#1081 · 4.169 — plus de bouton rouge plein dans les deux tableaux du matériel', () => {
    it('types de travaux et ensembles passent par la corbeille commune', () => {
        const src = lire('js/pratiques-gestion.js');
        expect(src).toContain("${corbeilleMat('supprimerTypeTravailMat', index, 'Supprimer ce type de travail')}");
        expect(src).toContain("${corbeilleMat('supprimerForfaitMat', index, 'Supprimer cet ensemble')}");
        expect(src).not.toMatch(/data-action="supprimer(TypeTravail|Forfait)Mat"[^>]*btn-supprimer/);
        expect(tranche(src, 'function corbeilleMat(action, index, titre) {', 'async function supprimerTypeTravailMat(')).toContain('window.boutonRetirerBloc({ action: action, param: index, titre: titre })');
    });
});

describe('#1081 · 4.184 — un import que le menu des dossiers ne montre pas est signalé dans les cinq familles', () => {
    // BREAK-TEST : retirer `if (phraseDossier) return phraseDossier;` → les deux premiers essais rougissent.
    function monter(menu) {
        const document = {
            getElementById: (id) => (id === 'modalBiblio' ? {
                querySelector: (sel) => (sel.includes('BibliothequeUI.choisirDossier') ? menu : null)
            } : null),
            querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, removeEventListener() {}
        };
        return chargerScript('js/bibliotheque-ui.js', { document, setTimeout: () => 0 });
    }
    const menu = (valeur, texte) => (valeur === null ? null : { value: valeur, selectedIndex: 0, options: [{ textContent: texte }] });
    it('menu réglé sur un dossier : la phrase nomme le dossier et le geste, sans option propre aux grilles', async () => {
        const w = monter(menu('rep_1', 'Session passée'));
        expect(await w.BibliothequeUI.conduireAuxImportes('modalBiblio', () => {}, ['ECH_1']))
            .toBe('Aucune n\'apparaît dans la liste : le menu des dossiers montre « Session passée ». Choisis « Tous les dossiers » pour les voir.');
    });
    it('menu réglé sur « Non classées » : signalé aussi', async () => {
        const w = monter(menu('__nonclasse__', 'Non classées'));
        expect(await w.BibliothequeUI.conduireAuxImportes('modalBiblio', () => {}, ['P_1'])).toContain('« Non classées »');
    });
    it('« Tous les dossiers », ou fenêtre sans menu : rien n\'est dit (on ne renvoie pas à un réglage absent)', async () => {
        expect(await monter(menu('__tous__', 'Tous les dossiers')).BibliothequeUI.conduireAuxImportes('modalBiblio', () => {}, ['ECH_1'])).toBe(null);
        expect(await monter(menu(null)).BibliothequeUI.conduireAuxImportes('modalBiblio', () => {}, ['ECH_1'])).toBe(null);
    });
});

describe('#1081 · 4.186 — la fenêtre de partage liste ce que le fichier contient', () => {
    // BREAK-TEST : faire rendre `[]` à `listerDependances` → rouge.
    const w = chargerScript('js/partage-export.js', { db: { getSync: (k, d) => (d !== undefined ? d : null) } });
    it('une ligne par ressource, par type puis par nom, dans l\'ordre grille, échelle, cartouches', () => {
        expect(w.partageExport.listerDependances({ entites: {
            cartouches: [{ id: 'C1', nom: 'Analyse, version courte' }, { id: 'C2', nom: 'Analyse, version longue' }],
            echelles: [{ id: 'E1', nom: 'IDME' }],
            grilles: [{ id: 'G1', nom: 'Analyse littéraire' }]
        } })).toEqual([
            'Grille : « Analyse littéraire »', 'Échelle : « IDME »',
            'Cartouche : « Analyse, version courte »', 'Cartouche : « Analyse, version longue »'
        ]);
    });
    it('rien d\'emporté : aucune ligne ; une ressource sans nom : « sans titre »', () => {
        expect(w.partageExport.listerDependances({ entites: {} })).toEqual([]);
        expect(w.partageExport.listerDependances(null)).toEqual([]);
        expect(w.partageExport.listerDependances({ entites: { echelles: [{ id: 'E' }] } })).toEqual(['Échelle : « sans titre »']);
    });
    it('la fenêtre pose cette liste ; le compte et la parenthèse générique sont partis', () => {
        const src = lire('js/partage-export.js');
        expect(src).toContain("var listeDeps = el('ul', 'partage-export-contenu');");
        expect(src).not.toContain('ressource(s) liée(s)');
        expect(src).not.toContain('(grille, échelle et cartouches associées)');
    });
});
