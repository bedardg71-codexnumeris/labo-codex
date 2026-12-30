/**
 * BANC (2 déc. 2026) — LES TEXTES DES RETOUCHES DE LA 1.262, POSÉS MOT POUR MOT.
 *
 * Source des textes : plans de travail/TEXTES-2026-12-01-retouches-1.262-proposes.md. Acceptés par Grégoire le 2 déc.
 * 2026, de 9 h 33 à 9 h 35 : le cas 1 (la fiche) et les textes 3.1, 3.2 et 3.7 (le PDF de l'étudiant·e). Tranchés par
 * Cowork (lus par l'enseignant·e seulement) : le cas 2, les textes 3.3 à 3.6 et 3.8, le « des » du profil, le cas 4.
 * Rapport : plans de travail/RAPPORT-2026-12-01-retouches-1.262.md, § 10.
 *
 * Sur les modules RÉELS : la fiche à deux blocs, le PDF monté sur le vrai calcul, le tableau de notation, les fonctions
 * du profil telles qu'elles sont écrites, la bibliothèque des modèles. Les nombres sont ceux des exemples du fichier
 * des textes (la copie de « Hybride (démo) » : 9 productions dans le bloc Sélection, 6 retenues, 35 % aux Obligatoires).
 * Données fictives. BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { monterLePdf, copie } from './_helpers/pdf-sur-le-vrai-calcul.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const NBSP = ' ';
const sansInsecables = (t) => String(t).replace(/ /g, ' ');

/* La fiche à deux blocs, sur le vrai registre et le vrai formateur (comme fiche-deux-blocs-2026-11-29). */
const globaux = { db: { getSync: (k, d) => (d !== undefined ? d : null), setSync() {} }, cle: (k) => k, obtenirDonneesSelonMode: () => [] };
const win = chargerScript('js/pratiques/pratique-registre.js', globaux);
Object.assign(win, chargerScript('js/note-pourcentage.js', {}));
chargerScript('js/pratiques/fiche-deux-blocs.js', globaux, win);
const F = win.FicheDeuxBlocs;

/* ================================================================ Cas 1 — la fiche, bloc Obligatoires coché et vide */
describe('Cas 1 · la fiche d\'une hybride dont le bloc Obligatoires est coché et vide (textes acceptés par Grégoire)', () => {
    const travail = (n, categorie) => ({ id: 'T' + n, titre: 'Travail ' + n, type: 'travail', categorie, ponderation: 10 });
    const NEUF = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => travail(n, 'selection'));
    const TERMINALE = { id: 'TERM', titre: 'Terminale', type: 'terminale', ponderation: 30 };
    const config = { portfolio: { methodeSelection: 'hybride', nombreARetenir: 6, minimumCompletion: 7 },
        categories: { actif: true, selection: { nombreARetenir: 6, ponderation: 65 }, obligatoires: { ponderation: 35 } } };
    const etat = F.etatDepuisConfiguration(config);
    const vide = F.rangerLesProductions(config, NEUF.concat([TERMINALE]), 'TERM');

    it('les deux blocs sont utilisés et le bloc Obligatoires est vide (le cas, tel que la fiche le lit)', () => {
        expect([etat.selection.actif, etat.obligatoires.actif, etat.selection.nombre, etat.obligatoires.poids]).toEqual([true, true, 6, 35]);
        expect(F.lignesDEtat(etat, vide, true).obligatoires).toBe('Aucune production dans ce bloc.');
    });

    it('« Ta note, en clair » : les deux phrases acceptées, mot pour mot, puis la terminale', () => {
        expect(F.phrasesEnClair(etat, vide, true).map(sansInsecables)).toEqual([
            'Les 6 meilleures des 9 productions du bloc Sélection comptent pour toute la note, tant que le bloc Obligatoires est vide.',
            'Le bloc Obligatoires ne contient encore aucune production. Dès que le bloc Obligatoires contiendra une production, le bloc Obligatoires comptera pour 35 %.',
            'L\'évaluation terminale compte à part, selon sa pondération.'
        ]);
    });

    it('la ligne du bloc Sélection : le pourcentage que le calcul applique (100 ÷ 6), pas celui du poids saisi (65 ÷ 6)', () => {
        expect(F.lignesDEtat(etat, vide, true).selection)
            .toBe('9 productions dans ce bloc. Chaque production retenue vaut 16,67' + NBSP + '% de la note, sans compter l\'évaluation terminale.');
    });

    it('TÉMOIN : dès qu\'une production entre dans le bloc Obligatoires, les phrases et le pourcentage d\'avant reviennent', () => {
        const avecUne = F.rangerLesProductions(config, NEUF.slice(0, 8).concat([travail(9, 'obligatoire'), TERMINALE]), 'TERM');
        expect(F.phrasesEnClair(etat, avecUne, false).map(sansInsecables)).toEqual([
            'Les 6 meilleures des 8 productions du bloc Sélection comptent pour 65 %.',
            'La production du bloc Obligatoires compte pour 35 %.'
        ]);
        expect(F.lignesDEtat(etat, avecUne, false).selection).toBe('8 productions dans ce bloc. Chaque production retenue vaut 10,83' + NBSP + '% de la note.');
    });

    it('le calcul que la phrase dit : un bloc Obligatoires sans copie laisse au bloc Sélection toute la part du portfolio', () => {
        const source = lire('js/pratiques/pratique-registre.js');
        const corps = source.substring(source.indexOf('function calculerNoteDeuxBlocs('));
        expect(corps).toMatch(/if \(retenues\.length > 0 && denominateur > 0\) \{[\s\S]*?\} else if \(retenues\.length > 0\) \{\s*moyennePortfolio = moySel;/);
    });
});

/* ================================================================ Cas 2 — l'annonce « Les deux blocs sont utilisés » */
describe('Cas 2 · l\'annonce nomme les productions du cours ouvert ; ses mots et le rangement écrit ne changent pas', () => {
    const source = lire('js/pratiques-gestion.js');
    const debut = source.indexOf('if (!etaientDeux && serontDeux) {');
    const bloc = source.substring(debut, source.indexOf('} else if (etaientDeux && !serontDeux) {', debut));

    it('le rangement écrit reste celui du plan (trouvaille n° 3, inscrite) ; l\'annonce reçoit la liste de la carte', () => {
        expect(bloc).toContain('const plan = F.planActiverSecondBloc(configAvant, _productionsDuTrimestreMat());');
        expect(bloc).toContain('await _ecrireRangementPropreMat(plan.rangement);');
        // ↻ 4 déc. 2026 (fermer la notation, point 3) : la même liste, nommée, parce que l'annonce compte aussi les autres.
        expect(bloc).toContain('const duCoursOuvert = plan.rangees.filter(r => productions.some(p => p && p.id === r.id));');
        expect(bloc).toContain('{ rangees: duCoursOuvert, ailleurs: plan.rangees.length - duCoursOuvert.length }');
        expect(source).toContain('const { productions, terminalId } = window.lireProductionsStdDuCoursActif();\n    const rangementAvant');
    });

    it('les mots de l\'annonce, inchangés', () => {
        const annonce = F.annonceSecondBloc({ rangees: [{ id: 'A', titre: 'Artefact 1' }, { id: 'B', titre: 'Artefact 2' }], blocOrigine: 'selection' });
        expect(annonce.titre).toBe('Les deux blocs sont utilisés');
        expect(sansInsecables(annonce.detail)).toBe('2 productions rangées dans le bloc Sélection : « Artefact 1 » et « Artefact 2 ».');
    });
});

/* ================================================================ 3.1, 3.2, 3.7 — le PDF de l'étudiant·e */
describe('3.1, 3.2 et 3.7 · le PDF de l\'étudiant·e (textes acceptés par Grégoire)', () => {
    const QUATRE = [1, 2, 3, 4].map(n => ({ id: 'A' + n, titre: 'Artefact ' + n, type: 'artefact-portfolio', numero: n }));
    const NOTES = [copie('E1', 'A1', 90), copie('E2', 'A2', 60), copie('E3', 'A3', 70), copie('E4', 'A4', 80)];
    const horsDeuxBlocs = (methodeSelection, nombreARetenir) => monterLePdf({ productions: QUATRE, evaluations: NOTES,
        configuration: { portfolio: { methodeSelection, nombreARetenir, minimumCompletion: 1 } } });

    it('3.1 · « Les plus récentes parmi les meilleures » : « Voici les 3 plus récentes parmi la meilleure moitié de tes productions »', () => {
        const SIX = [1, 2, 3, 4, 5, 6].map(n => ({ id: 'A' + n, titre: 'Artefact ' + n, type: 'artefact-portfolio', numero: n }));
        const r = monterLePdf({ productions: SIX, evaluations: SIX.map((p, k) => copie('E' + k, p.id, 60 + 5 * k)),
            configuration: { portfolio: { methodeSelection: 'recents-meilleurs', nombreARetenir: 3, minimumCompletion: 1 } } });
        expect(r.note.regleSelection).toBe('recents-meilleurs');
        expect(r.html).toContain('Voici les 3 plus récentes parmi la meilleure moitié de tes productions');
        expect(r.html).not.toContain('productions que tu as réalisées');
    });

    it('3.2 · « Toutes » : « Voici les 4 productions comptées dans ta note »', () => {
        const r = horsDeuxBlocs('tous', 4);
        expect(r.note.regleSelection).toBe('tous');
        expect(r.html).toContain('Voici les 4 productions comptées dans ta note');
        expect(r.html).not.toContain('meilleures productions que tu as réalisées');
    });

    it('TÉMOIN · « Les meilleures » et « Les plus récentes » : les phrases d\'avant, au caractère près', () => {
        expect(horsDeuxBlocs('meilleurs', 2).html).toContain('Voici les 2 meilleures productions que tu as réalisées');
        expect(horsDeuxBlocs('recents', 2).html).toContain('Voici les 2 plus récentes productions que tu as réalisées');
    });

    // À deux blocs, sans nombre à retenir écrit dans le bloc Sélection : le titre du bloc.
    const SEPT = [1, 2, 3, 4, 5, 6, 7].map(n => ({ id: 'A' + n, titre: 'Artefact ' + n, type: 'travail', numero: n, ponderation: 10,
        categorie: n <= 5 ? 'selection' : 'obligatoire' }));
    const deuxBlocsSansNombre = (regle) => monterLePdf({ productions: SEPT, evaluations: SEPT.map((p, k) => copie('E' + k, p.id, 60 + 4 * k)),
        configuration: { portfolio: { methodeSelection: 'hybride', minimumCompletion: 1 },
            categories: Object.assign({ actif: true, obligatoires: { ponderation: 35 } },
                { selection: Object.assign({ ponderation: 65 }, regle ? { regle } : {}) }) } });
    const titreDuBloc = (r) => sansInsecables(r.html).match(/Sélection \((?:les|la) [^)]*\)/)[0];

    it('3.7 · « Les plus récentes » : « Sélection (les 2 plus récentes sur 5 évaluées) »', () => {
        const r = deuxBlocsSansNombre('recents');
        expect([r.note.estHybride, r.note.nombreARetenirSelection, r.note.regleBlocSelection]).toEqual([true, null, 'recents']);
        const n = r.note.nombreSelection, m = r.note.nombreEvaluesSelection;
        expect(titreDuBloc(r)).toBe(`Sélection (les ${n} plus récentes sur ${m} évaluées)`);
        expect([n, m]).toEqual([r.note.selection.length, 5]);
    });

    it('3.7 · « parmi » : « Sélection (les 2 plus récentes parmi la meilleure moitié des 5 évaluées) » : « des », pas « sur »', () => {
        const r = deuxBlocsSansNombre('recents-meilleurs');
        const n = r.note.nombreSelection;
        expect(titreDuBloc(r)).toBe(`Sélection (les ${n} plus récentes parmi la meilleure moitié des 5 évaluées)`);
    });

    it('TÉMOIN 3.7 · « Les meilleures » : les mots d\'avant, au caractère près', () => {
        const r = deuxBlocsSansNombre(null);
        expect(titreDuBloc(r)).toBe(`Sélection (les ${r.note.nombreSelection} meilleures sur 5 évaluées)`);
    });
});

/* ================================================================ 3.3, 3.8 — le tableau de notation */
describe('3.3 et 3.8 · le tableau de notation (tranchés par Cowork)', () => {
    const registre = chargerScript('js/pratiques/pratique-registre.js', {}, {});
    const fenetre = { lireModeleDeuxBlocs: registre.lireModeleDeuxBlocs, FicheDeuxBlocs: F, TableauNotationDonnees: {} };
    const ecran = chargerScript('js/tableau-notation.js', { db: { getSync: (k, d) => (d !== undefined ? d : null) }, echapperHtml: (t) => String(t) },
        fenetre).TableauNotation;
    const deuxBlocs = (regle) => ({ portfolio: { methodeSelection: 'hybride', nombreARetenir: 3 },
        categories: { actif: true, selection: Object.assign({ nombreARetenir: 3, ponderation: 65 }, regle ? { regle } : {}), obligatoires: { ponderation: 35 } } });

    it('3.3 · deux blocs : la règle du bloc Sélection, par sa tournure', () => {
        expect(ecran.phraseRegleStd(deuxBlocs('recents'), true))
            .toBe('La note retient les 3 plus récentes du bloc Sélection et les productions du bloc Obligatoires, et la terminale.');
        expect(ecran.phraseRegleStd(deuxBlocs(null), false))
            .toBe('La note retient les 3 meilleures du bloc Sélection et les productions du bloc Obligatoires.');
    });

    it('3.8 · « parmi », hors deux blocs : « La note retient les 3 plus récentes parmi la meilleure moitié des productions. »', () => {
        expect(ecran.phraseRegleStd({ portfolio: { methodeSelection: 'recents-meilleurs', nombreARetenir: 3 } }, false))
            .toBe('La note retient les 3 plus récentes parmi la meilleure moitié des productions.');
    });
});

/* ================================================================ 3.4, 3.5, 3.6, 3.8, « des » — le profil */
describe('3.4, 3.5, 3.6, 3.8 et le « des » · le profil (tranchés par Cowork)', () => {
    const source = lire('js/profil-etudiant-sections-affichage.js');
    /** Les fonctions du profil, telles qu'elles sont écrites, sur le vrai module de la fiche. */
    const P = (() => {
        const debut = source.indexOf('function _lesNSelonLaRegle(regle, n) {');
        const fin = source.indexOf('\n/**', source.indexOf('function _genererTextePonderationCriteresActifs('));
        const a = source.indexOf('function _genererTitreArtefactsRetenusMobilisation(');
        const b = source.indexOf('\nfunction ', a + 10);
        return new Function('window', 'formaterPourcentage', 'echapperHtml', 'obtenirTermeProduction', 'accordTermeProduction', 'accordTermeProductionX',
            source.slice(debut, fin) + '\n' + source.slice(a, b)
            + '\nreturn { _surOuDes, _performanceDeuxBlocs, _genererTexteRegleSelectionPortfolio, _texteDeLaPerformance, _genererTitreArtefactsRetenusMobilisation };')(
            win, (x) => x + ' %', (t) => String(t), (forme) => (forme === 'pluriel' ? 'productions' : 'production'),
            (mot, n) => (mot === 'retenu' ? (n > 1 ? 'retenues' : 'retenue') : mot));
    })();
    const cats = (regle) => ({ selection: Object.assign({ ponderation: 65, nombreARetenir: 3 }, regle ? { regle } : {}), obligatoires: { ponderation: 35 } });

    it('3.4 · « Performance du portfolio actuel (bloc Sélection : les 3 plus récentes, 65 % ; bloc Obligatoires, 35 %) »', () => {
        expect(P._texteDeLaPerformance({ methode: 'hybride-categories', nombre: 3, configCategories: cats('recents'), avecPortfolio: true }))
            .toBe('Performance du portfolio actuel (bloc Sélection : les 3 plus récentes, 65 % ; bloc Obligatoires, 35 %)');
        // La carte de mobilisation dit la même phrase, par la même fonction.
        expect(source).toContain('return _performanceDeuxBlocs(configCategories?.selection?.regle, nombre, pondSel, pondObl, avecPortfolio);   // texte 3.4');
        // Les deux phrases d'avant ont quitté le code (hors des commentaires qui les citent).
        const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
        expect(code).not.toMatch(/meilleures? Sélection/);
    });

    it('3.5 · « 5 productions retenues (bloc Sélection : les 3 plus récentes ; bloc Obligatoires : toutes) »', () => {
        expect(P._genererTitreArtefactsRetenusMobilisation(true, 'hybride-categories', 5, 3, cats('recents')))
            .toBe('5 productions retenues (bloc Sélection : les 3 plus récentes ; bloc Obligatoires : toutes)');
        expect(source).toContain('_genererTitreArtefactsRetenusMobilisation(portfolioActif, methodeSelection, nbRetenus, nombreARetenir, configCategories)}');
    });

    it('3.6 · le titre de la carte Sélection sans nombre à retenir écrit : la tournure (« Sélection (les 2 plus récentes) »)', () => {
        expect(source).toContain('const lesSansNombre = _lesNSelonLaRegle(cats?.selection?.regle, selection.length);');
        expect(source).toContain(': `Sélection (${lesSansNombre.article} ${lesSansNombre.suite})`) + badgePondSel;');
    });

    it('3.8 · « parmi », hors deux blocs : « Les 3 plus récentes parmi la meilleure moitié des productions sont retenues pour le calcul de l\'indice P »', () => {
        expect(P._genererTexteRegleSelectionPortfolio('recents-meilleurs', 3, null).replace(/<\/?strong>/g, ''))
            .toBe('Les 3 plus récentes parmi la meilleure moitié des productions sont retenues pour le calcul de l\'indice P');
    });

    it('« des », pas « sur », sous « parmi » : le titre de la carte et le compte du panneau', () => {
        expect([P._surOuDes('recents-meilleurs'), P._surOuDes('recents'), P._surOuDes('meilleurs'), P._surOuDes(undefined)]).toEqual(['des', 'sur', 'sur', 'sur']);
        expect(source).toContain('`Sélection (${lesN.article} ${lesN.suite} ${_surOuDes(cats?.selection?.regle)} ${evaluesSelection} évaluées)`');
        expect(source).toContain('compte = `${lesN.article} ${lesN.suite} ${_surOuDes(portfolio.blocs && portfolio.blocs.selection && portfolio.blocs.selection.regle)} ${evaluesSelection} évaluées`');
    });
});

/* ================================================================ Cas 4 — le modèle « N meilleures évaluations » */
describe('Cas 4 · « N meilleures évaluations » ne dit plus « sur 10 » ; la forme d\'avant reste reconnue', () => {
    const W = chargerScript('js/pratiques-bibliotheque.js', { db: { getSync: (k, d) => (d !== undefined ? d : null), get: async () => null } });

    it('la description du modèle et la bulle du parcours « Évaluer »', () => {
        expect(W.MODELES_PRATIQUES_PREDEFINIS['STD-n-meilleurs'].description).toBe('Garde les 7 meilleures évaluations, valorise la progression');
        expect(lire('js/parcours-evaluer.js')).toContain('"L\'exemple prend « N meilleures évaluations », une pratique hybride : chaque production reçoit un niveau de maîtrise et la note retient les 7 meilleures évaluations",');
        expect(lire('js/parcours-evaluer.js')).not.toContain('7 meilleures évaluations sur 10"');
    });

    it('une copie rangée avant ce jour (l\'ancienne description) reste un modèle fourni intact', () => {
        const avant = Object.assign(JSON.parse(JSON.stringify(W.MODELES_PRATIQUES_PREDEFINIS['STD-n-meilleurs'])),
            { description: 'Garde les 7 meilleures évaluations sur 10, valorise la progression', dansBibliotheque: true });
        expect(W.estModeleFourniIntact(avant)).toBe(true);
        expect(W.estModeleFourniIntact(Object.assign({}, avant, { description: 'Une autre description' }))).toBe(false);
    });
});

/*
 * BREAK-TEST (2 déc. 2026, fait avant le commit, source remise après chacun ; un correctif défait à la fois) :
 *   · Cas 1 — `obligatoiresVide` forcé à false dans `lignesDEtat` → 1 rouge (le 16,67 %) ; dans `phrasesEnClair` → 1 rouge.
 *   · Cas 2 — l'annonce rendue à la liste du plan → 1 rouge.
 *   · 3.1 et 3.2 — chaque phrase neuve retirée de `voiciDuPdf` → 1 rouge chacune. 3.7 — « des » remplacé par « sur » → 1 rouge.
 *   · 3.3 et 3.8 (tableau) — chaque tournure retirée → 1 rouge chacune.
 *   · 3.4 — l'ancienne phrase remise dans `_performanceDeuxBlocs` → 1 rouge. 3.5 — l'ancienne parenthèse → 2 rouges.
 *   · « des » du profil — `_surOuDes` réduit à « sur » → 1 rouge.
 *   · Cas 4 — la paire d'avant retirée de FORMES_ANTERIEURES_DES_MODELES → 1 rouge.
 */

// ↻ 6 déc. 2026 (Grégoire, 3 h 10) : la phrase du bloc Obligatoires vide nomme le bloc (« Dès que le bloc Obligatoires contiendra une production… »).
