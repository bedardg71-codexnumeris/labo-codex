import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// LA FICHE À DEUX BLOCS (calcul hybride unique, 29 nov. 2026) — ce que le bloc « Construction de la note » LIT et ÉCRIT.
//
// `js/pratiques/fiche-deux-blocs.js` est pur : ce banc le juge sans navigateur, sur le vrai registre.
//   A · une pratique d'avant le lot se LIT dans les deux cartes, et l'enregistrer sans y toucher ne change pas sa note ;
//   B · ce que chaque geste écrit (les réglages neufs ne s'écrivent que pour un bloc utilisé) ;
//   C · où va chaque production, et ce que le geste peut écrire ;
//   D · DÉCISION 4 : activer le second bloc écrit le rangement sans rien écraser, et l'annonce nomme les productions ;
//   E · DÉCISION 2 : « selon la pondération » offert ou non, et pourquoi ;
//   F · les textes de la maquette, mot pour mot, et leurs variantes.
//
// Break-tests (29 nov. 2026, source restaurée après chacun) : voir le rapport du lot, § break-tests.

const globaux = {
    db: { getSync: (k, d) => (d !== undefined ? d : null), setSync() {} }, cle: (k) => k, obtenirDonneesSelonMode: () => []
};
const win = chargerScript('js/pratiques/pratique-registre.js', globaux);
// Le vrai formateur : deux décimales au plus, sans zéro final, espace insécable.
Object.assign(win, chargerScript('js/note-pourcentage.js', {}));
chargerScript('js/pratiques/fiche-deux-blocs.js', globaux, win);
const F = win.FicheDeuxBlocs;

const prod = (id, type, categorie, ponderation) => ({ id, titre: id, type, categorie: categorie || null, ponderation });
const art = (id, categorie) => prod(id, 'artefact-portfolio', categorie, 0);
/** Le cours de la maquette : six analyses, une dissertation, un exposé, un exercice formatif, un journal ; une terminale. */
const COURS_MAQUETTE = [
    ...[1, 2, 3, 4, 5, 6].map(n => prod('Analyse ' + n, 'travail', 'selection', 10)),
    prod('Dissertation de mi-session', 'travail', 'obligatoire', 10), prod('Exposé oral', 'travail', 'obligatoire', 10),
    prod('Exercice de repérage (formatif)', 'travail', null, 0), prod('Journal de lecture', 'travail', null, 0),
    prod('Terminale', 'terminale', null, 30)
];
const MAQUETTE = { portfolio: { methodeSelection: 'hybride', nombreARetenir: 6, minimumCompletion: 7 },
    categories: { actif: true, selection: { nombreARetenir: 4, ponderation: 65 }, obligatoires: { ponderation: 35 } } };
const clone = (o) => JSON.parse(JSON.stringify(o));
const modele = (c) => JSON.stringify(win.lireModeleDeuxBlocs(c));
/** Ouvrir la fiche puis l'enregistrer sans toucher à rien. */
const allerRetour = (config) => F.ecrireDansConfiguration(clone(config), F.etatDepuisConfiguration(config), (config.portfolio || {}).minimumCompletion || 7);

describe('A · une pratique d\'avant le lot se lit dans les deux cartes ; l\'enregistrer sans y toucher garde son calcul', () => {
    const AVANT = {
        'N meilleures': { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 3, minimumCompletion: 5 } },
        'N derniers (mot de l\'ancien menu)': { portfolio: { methodeSelection: 'derniers', nombreARetenir: 3 } },
        'N plus récentes': { portfolio: { methodeSelection: 'recents', nombreARetenir: 5 } },
        'récentes parmi les meilleures': { portfolio: { methodeSelection: 'recents-meilleurs', nombreARetenir: 2 } },
        'Toutes': { portfolio: { methodeSelection: 'tous', nombreARetenir: 4 } },
        'les deux blocs': MAQUETTE,
        'les deux blocs, méthode du portfolio « meilleurs »': Object.assign(clone(MAQUETTE), { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 6 } }),
        'catégories inactives (le reste d\'une hybride éteinte)': { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 3 },
            categories: { actif: false, selection: { nombreARetenir: 2, ponderation: 50 }, obligatoires: { ponderation: 50 } } },
        'avec des règles de conformité et des productions écartées': { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 3,
            reglesConformite: { actif: true, plafonds: [{ deficit: 1, seuilMax: 75 }] } }, productionsExclues: ['P4'] }
    };
    Object.keys(AVANT).forEach(nom => {
        it(nom + ' : le même modèle de calcul après un aller-retour', () => {
            expect(modele(allerRetour(AVANT[nom]))).toBe(modele(AVANT[nom]));
        });
    });
    it('« N meilleures » : la carte Sélection seule, sa règle, son nombre', () => {
        const e = F.etatDepuisConfiguration(AVANT['N meilleures']);
        expect(e.selection).toMatchObject({ actif: true, regle: 'meilleurs', nombre: 3 });
        expect(e.obligatoires.actif).toBe(false);
    });
    it('« N derniers » et « N plus récentes » : la règle « Les plus récentes »', () => {
        expect(F.etatDepuisConfiguration(AVANT['N derniers (mot de l\'ancien menu)']).selection.regle).toBe('recents');
        expect(F.etatDepuisConfiguration(AVANT['N plus récentes']).selection.regle).toBe('recents');
    });
    it('« récentes parmi les meilleures » a son bouton (l\'ancien menu ne l\'offrait pas et le premier enregistrement écrivait « meilleurs »)', () => {
        expect(F.etatDepuisConfiguration(AVANT['récentes parmi les meilleures']).selection.regle).toBe('recents-meilleurs');
        expect(allerRetour(AVANT['récentes parmi les meilleures']).portfolio.methodeSelection).toBe('recents-meilleurs');
    });
    it('DÉCISION 1 · « Toutes » déjà créée : la carte Obligatoires seule, non-remise « ignorée », et elle le reste à l\'enregistrement', () => {
        const e = F.etatDepuisConfiguration(AVANT.Toutes);
        expect(e.selection.actif).toBe(false);
        expect(e.obligatoires).toMatchObject({ actif: true, repartition: 'egales', nonRemise: 'ignoree' });
        expect(allerRetour(AVANT.Toutes).categories.obligatoires.nonRemise).toBe('ignoree');
        expect(F.phraseNonRemise(e.obligatoires.nonRemise)).toBe('Une production non remise est ignorée, même une fois les notes finales cochées.');
    });
    it('les deux blocs d\'avant : règle « Les meilleures », non-remise à 0, les poids de la pratique', () => {
        const e = F.etatDepuisConfiguration(MAQUETTE);
        expect(e.selection).toEqual({ actif: true, regle: 'meilleurs', nombre: 4, poids: 65 });
        expect(e.obligatoires).toEqual({ actif: true, repartition: 'egales', nonRemise: 'zero', poids: 35 });
    });
    it('une méthode inconnue : aucun bouton coché, et l\'enregistrement la garde', () => {
        const config = { portfolio: { methodeSelection: 'inconnue', nombreARetenir: 3 } };
        expect(F.etatDepuisConfiguration(config).selection.regle).toBeNull();
        expect(allerRetour(config).portfolio.methodeSelection).toBe('inconnue');
    });
    it('les règles de conformité et les productions écartées restent à l\'enregistrement', () => {
        const apres = allerRetour(AVANT['avec des règles de conformité et des productions écartées']);
        expect(apres.portfolio.reglesConformite).toEqual({ actif: true, plafonds: [{ deficit: 1, seuilMax: 75 }] });
        expect(apres.productionsExclues).toEqual(['P4']);
    });
});

describe('B · ce que chaque geste écrit', () => {
    const etat = (selection, obligatoires) => ({
        selection: Object.assign({ actif: true, regle: 'meilleurs', nombre: 4, poids: 65 }, selection),
        obligatoires: Object.assign({ actif: true, repartition: 'egales', nonRemise: 'zero', poids: 35 }, obligatoires)
    });
    it('les deux blocs, règle « Les plus récentes », selon la pondération', () => {
        const c = F.ecrireDansConfiguration({ portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 6 } },
            etat({ regle: 'recents' }, { repartition: 'ponderation' }), 7);
        expect(c.portfolio).toEqual({ methodeSelection: 'hybride', nombreARetenir: 6, minimumCompletion: 7 });
        expect(c.categories).toEqual({ actif: true, selection: { nombreARetenir: 4, ponderation: 65, regle: 'recents' },
            obligatoires: { ponderation: 35, repartition: 'ponderation', nonRemise: 'zero' } });
        expect(win.lireModeleDeuxBlocs(c).selection.regle).toBe('recents');
    });
    it('le bloc Sélection seul : la règle est la méthode du portfolio ; rien du bloc Obligatoires ne s\'écrit que son poids', () => {
        const c = F.ecrireDansConfiguration({}, etat({ regle: 'recents-meilleurs', nombre: 3 }, { actif: false }), 5);
        expect(c.portfolio).toEqual({ methodeSelection: 'recents-meilleurs', nombreARetenir: 3, minimumCompletion: 5 });
        expect(c.categories).toEqual({ actif: false, selection: { nombreARetenir: 3, ponderation: 65 }, obligatoires: { ponderation: 35 } });
    });
    it('DÉCISION 1 · le bloc Obligatoires seul, activé par un geste : « tous », et la non-remise vaut 0', () => {
        const c = F.ecrireDansConfiguration({ portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 3 } }, etat({ actif: false }, {}), 7);
        expect(c.portfolio.methodeSelection).toBe('tous');
        expect(c.categories.obligatoires).toEqual({ ponderation: 35, repartition: 'egales', nonRemise: 'zero' });
        expect(win.lireModeleDeuxBlocs(c).obligatoires.nonRemise).toBe('zero');
        // Sa famille reste cumulative : aucun bloc Sélection.
        expect(win.familleDeduiteDeLaPratique({ type: 'standards', configuration: c }).code).toBe('SOM');
    });
    it('un bloc Obligatoires qu\'on active sur une pratique qui n\'en avait pas s\'ouvre sur « vaut 0 »', () => {
        expect(F.etatDepuisConfiguration({ portfolio: { methodeSelection: 'meilleurs' } }).obligatoires.nonRemise).toBe('zero');
    });
});

describe('C · où va chaque production', () => {
    const positions = (r) => Object.fromEntries(r.lignes.map(l => [l.production.id, l.position]));
    it('les deux blocs : la catégorie de la production ; la terminale et le conteneur ne sont pas dans la liste', () => {
        const r = F.rangerLesProductions(MAQUETTE, [...COURS_MAQUETTE, prod('PF', 'portfolio')], 'Terminale');
        expect(r.deuxBlocs).toBe(true);
        expect(r.lignes.length).toBe(10);
        expect(positions(r)['Analyse 1']).toBe('selection');
        expect(positions(r)['Exposé oral']).toBe('obligatoires');
        expect(positions(r)['Journal de lecture']).toBe('hors');
        expect(r.lignes.every(l => l.offertes.selection && l.offertes.obligatoires && l.offertes.hors)).toBe(true);
    });
    it('un seul bloc, sans artefact : tout le pool y est, sauf les productions écartées ; l\'autre bloc n\'est pas offert', () => {
        const config = { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 4 }, productionsExclues: ['Journal de lecture'] };
        const r = F.rangerLesProductions(config, COURS_MAQUETTE, 'Terminale');
        expect(r.blocSeul).toBe('selection');
        expect(positions(r)['Exposé oral']).toBe('selection');          // sa catégorie est un reste : elle ne range rien
        expect(positions(r)['Journal de lecture']).toBe('hors');
        expect(r.lignes.every(l => !l.offertes.obligatoires)).toBe(true);
    });
    it('un seul bloc : la dernière production qui compte ne sort pas du bloc', () => {
        const deux = [prod('P1', 'travail'), prod('P2', 'travail')];
        const r = F.rangerLesProductions({ portfolio: { methodeSelection: 'tous' }, productionsExclues: ['P2'] }, deux, null);
        expect(r.blocSeul).toBe('obligatoires');
        expect(r.lignes.find(l => l.production.id === 'P1').offertes.hors).toBe(false);
        expect(r.lignes.find(l => l.production.id === 'P2').offertes.obligatoires).toBe(true);
    });
    it('un seul bloc, avec des artefacts : chaque artefact est dans le bloc, aucun n\'en sort ; les autres productions ne sont pas listées', () => {
        const cours = [art('A1'), art('A2'), prod('Examen', 'examen', null, 20)];
        const r = F.rangerLesProductions({ portfolio: { methodeSelection: 'meilleurs' }, productionsExclues: ['A2'] }, cours, null);
        expect(r.avecArtefacts).toBe(true);
        expect(positions(r)).toEqual({ A1: 'selection', A2: 'selection' });   // les productions écartées n'agissent pas (banc du 28 nov.)
        expect(r.lignes.every(l => !l.offertes.hors)).toBe(true);
    });
    it('les deux blocs, avec des artefacts : une production hors du pool marquée « obligatoire » se montre, pour pouvoir en sortir', () => {
        const cours = [art('A1', 'selection'), art('A2', 'obligatoire'), prod('Examen', 'examen', 'obligatoire', 20), prod('Devoir', 'travail', 'selection', 5)];
        const r = F.rangerLesProductions(MAQUETTE, cours, null);
        expect(positions(r)).toEqual({ A1: 'selection', A2: 'obligatoires', Examen: 'obligatoires' });
        expect(r.lignes.find(l => l.production.id === 'Examen').offertes).toEqual({ selection: false, obligatoires: true, hors: true });
    });
});

describe('D · DÉCISION 4 · le geste « Utiliser ce bloc »', () => {
    const SELECTION_SEULE = { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 4 }, productionsExclues: ['P5', 'P6'] };
    const COURS = [prod('P1', 'travail'), prod('P2', 'travail'), prod('P3', 'travail', 'obligatoire'), prod('P4', 'travail', 'selection'),
        prod('P5', 'travail'), prod('P6', 'travail', 'obligatoire')];
    const avant = F.rangerLesProductions(SELECTION_SEULE, COURS, null);
    const plan = F.planActiverSecondBloc(avant);

    it('activer le second bloc écrit le bloc d\'origine sur les productions qui y étaient et n\'en portaient pas', () => {
        expect(plan.aEcrire).toEqual([{ id: 'P1', titre: 'P1', categorie: 'selection' }, { id: 'P2', titre: 'P2', categorie: 'selection' }]);
    });
    it('rien n\'est écrasé : une production qui porte déjà une catégorie la garde, dans le bloc ou hors de la note', () => {
        expect(plan.gardees.map(p => [p.id, p.categorie])).toEqual([['P3', 'obligatoire'], ['P4', 'selection'], ['P6', 'obligatoire']]);
    });
    it('une production écartée sans catégorie reste hors de la note : rien ne s\'écrit sur elle', () => {
        expect(plan.aEcrire.concat(plan.gardees).map(p => p.id)).not.toContain('P5');
    });
    it('l\'annonce nomme les productions écrites et celles qui gardent leur bloc', () => {
        const annonce = F.annonceSecondBloc(plan, 'selection');
        expect(annonce.titre).toBe('Les deux blocs sont utilisés');
        expect(annonce.detail).toBe('2 productions rangées dans le bloc Sélection : «\u00a0P1\u00a0» et «\u00a0P2\u00a0». '
            + '3 productions gardent le bloc qu\'elles portaient déjà : «\u00a0P3\u00a0» (Obligatoires), «\u00a0P4\u00a0» (Sélection) et «\u00a0P6\u00a0» (Obligatoires).');
    });
    it('rien à écrire ni à garder : aucune annonce', () => {
        expect(F.annonceSecondBloc({ aEcrire: [], gardees: [] }, 'selection')).toBeNull();
    });
    it('partir du bloc Obligatoires seul (« Toutes ») écrit « obligatoire »', () => {
        const r = F.rangerLesProductions({ portfolio: { methodeSelection: 'tous' } }, [prod('P1', 'travail'), prod('P2', 'travail', 'selection')], null);
        expect(F.planActiverSecondBloc(r).aEcrire).toEqual([{ id: 'P1', titre: 'P1', categorie: 'obligatoire' }]);
    });
    it('ne garder qu\'un bloc, sans artefact : les productions des autres positions sont écartées de la pratique, et nommées', () => {
        const deux = F.rangerLesProductions(MAQUETTE, COURS_MAQUETTE, 'Terminale');
        const retour = F.planRevenirAUnBloc(deux, 'selection');
        expect(retour.exclues).toEqual(['Dissertation de mi-session', 'Exposé oral', 'Exercice de repérage (formatif)', 'Journal de lecture']);
        expect(retour.sortent.map(p => p.id)).toEqual(['Dissertation de mi-session', 'Exposé oral']);
        expect(F.annonceUnSeulBloc(retour, 'selection').detail)
            .toBe('2 productions passent hors de la note : «\u00a0Dissertation de mi-session\u00a0» et «\u00a0Exposé oral\u00a0».');
        // Le bloc gardé garde exactement ses productions.
        const seul = F.rangerLesProductions({ portfolio: { methodeSelection: 'meilleurs' }, productionsExclues: retour.exclues }, COURS_MAQUETTE, 'Terminale');
        expect(seul.lignes.filter(l => l.position === 'selection').map(l => l.production.id)).toEqual([1, 2, 3, 4, 5, 6].map(n => 'Analyse ' + n));
    });
    it('ne garder qu\'un bloc, avec des artefacts : rien n\'est écarté (sans effet), et l\'annonce dit quelles productions entrent', () => {
        const cours = [art('A1', 'selection'), art('A2', 'obligatoire'), art('A3')];
        const retour = F.planRevenirAUnBloc(F.rangerLesProductions(MAQUETTE, cours, null), 'selection');
        expect(retour.exclues).toBeNull();
        expect(retour.entrent.map(p => p.id)).toEqual(['A2', 'A3']);
        expect(F.annonceUnSeulBloc(retour, 'selection').detail)
            .toBe('Avec des artefacts, chaque artefact compte dans le bloc utilisé. 2 productions entrent dans le bloc Sélection : «\u00a0A2\u00a0» et «\u00a0A3\u00a0».');
    });
});

describe('E · DÉCISION 2 · « selon la pondération » : offert ou non, et pourquoi', () => {
    const rangement = (cours) => F.rangerLesProductions(MAQUETTE, cours, null);
    it('chaque production du bloc Obligatoires porte une pondération non nulle : offert', () => {
        expect(F.raisonPartsEgales(rangement(COURS_MAQUETTE))).toBeNull();
    });
    it('une production du bloc sans pondération : à parts égales, et la carte dit pourquoi', () => {
        const cours = [prod('S1', 'travail', 'selection', 10), prod('O1', 'travail', 'obligatoire', 10), prod('O2', 'travail', 'obligatoire', 0)];
        expect(F.raisonPartsEgales(rangement(cours))).toBe('Le bloc Obligatoires compte à parts égales, parce qu\'au moins une production du bloc Obligatoires n\'a pas de pondération.');
    });
    it('des artefacts : jamais offert', () => {
        expect(F.raisonPartsEgales(rangement([art('A1', 'selection'), art('A2', 'obligatoire')])))
            .toBe('Le bloc Obligatoires compte à parts égales, parce qu\'un artefact n\'a pas de pondération propre.');
    });
    it('aucune production dans le bloc : pas offert non plus', () => {
        expect(F.raisonPartsEgales(rangement([prod('S1', 'travail', 'selection', 10)])))
            .toBe('Le bloc Obligatoires compte à parts égales tant qu\'aucune production n\'est rangée dans le bloc Obligatoires.');
    });
});

describe('F · les textes', () => {
    const etat = F.etatDepuisConfiguration(MAQUETTE);
    const rangement = F.rangerLesProductions(MAQUETTE, COURS_MAQUETTE, 'Terminale');
    const avec = (selection, obligatoires) => ({ selection: Object.assign({}, etat.selection, selection), obligatoires: Object.assign({}, etat.obligatoires, obligatoires) });
    it('MAQUETTE · les deux lignes d\'état', () => {
        expect(F.lignesDEtat(etat, rangement)).toEqual({
            selection: '6 productions dans ce bloc. Chaque production retenue vaut 16,25\u00a0% de la note.',
            obligatoires: '2 productions dans ce bloc. Chaque production vaut 17,5\u00a0% de la note.'
        });
    });
    it('MAQUETTE · la non-remise, le total, « Ta note, en clair »', () => {
        expect(F.phraseNonRemise('zero')).toBe('Une obligatoire non remise vaut 0 une fois les notes finales cochées.');
        expect(F.texteDuTotal(etat)).toEqual({ texte: 'Total des deux blocs : 100\u00a0%.', etat: 'juste' });
        expect(F.phrasesEnClair(etat, rangement, true)).toEqual([
            'Les 4 meilleures des 6 productions du bloc Sélection comptent pour 65\u00a0%.',
            'Les 2 productions du bloc Obligatoires comptent pour 35\u00a0%, à parts égales.',
            'L\'évaluation terminale compte à part, selon sa pondération.'
        ]);
    });
    it('le total qui n\'est pas 100 : les mots d\'avant le lot', () => {
        expect(F.texteDuTotal(avec({ poids: 55 }, {}))).toEqual({ texte: 'Total : 90\u00a0% (il manque 10\u00a0%)', etat: 'manque' });
        expect(F.texteDuTotal(avec({ poids: 75 }, {}))).toEqual({ texte: 'Total : 110\u00a0% (dépasse de 10\u00a0%)', etat: 'depasse' });
        expect(F.texteDuTotal(avec({}, { actif: false }))).toEqual({ texte: '', etat: 'aucun' });
    });
    it('VARIANTES · les plus récentes, parmi les meilleures, selon la pondération, pas de terminale', () => {
        expect(F.phrasesEnClair(avec({ regle: 'recents' }, {}), rangement, false))
            .toEqual(['Les 4 plus récentes des 6 productions du bloc Sélection comptent pour 65\u00a0%.',
                'Les 2 productions du bloc Obligatoires comptent pour 35\u00a0%, à parts égales.']);
        expect(F.phrasesEnClair(avec({ regle: 'recents-meilleurs' }, { repartition: 'ponderation' }), rangement, false))
            .toEqual(['Les 4 plus récentes parmi la meilleure moitié des 6 productions du bloc Sélection comptent pour 65\u00a0%.',
                'Les 2 productions du bloc Obligatoires comptent pour 35\u00a0%, selon la pondération de chacune.']);
    });
    it('VARIANTES · un seul bloc', () => {
        const selectionSeule = { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 4 } };
        const toutes = { portfolio: { methodeSelection: 'tous' } };
        const cours = COURS_MAQUETTE.slice(0, 6);
        expect(F.phrasesEnClair(F.etatDepuisConfiguration(selectionSeule), F.rangerLesProductions(selectionSeule, cours, null), false))
            .toEqual(['Les 4 meilleures des 6 productions du bloc Sélection comptent pour toute la note.']);
        expect(F.phrasesEnClair(F.etatDepuisConfiguration(toutes), F.rangerLesProductions(toutes, cours, null), false))
            .toEqual(['Les 6 productions du bloc Obligatoires comptent pour toute la note, à parts égales.']);
        expect(F.lignesDEtat(F.etatDepuisConfiguration(selectionSeule), F.rangerLesProductions(selectionSeule, cours, null)).selection)
            .toBe('6 productions dans ce bloc. Chaque production retenue vaut 25\u00a0% de la note.');
    });
    it('VARIANTES · une seule production, aucune production, selon la pondération', () => {
        const un = [prod('S1', 'travail', 'selection', 10), prod('O1', 'travail', 'obligatoire', 10)];
        const r = F.rangerLesProductions(MAQUETTE, un, null);
        expect(F.phrasesEnClair(avec({ nombre: 1 }, {}), r, false)).toEqual([
            'La production du bloc Sélection compte pour 65\u00a0%.',
            'La production du bloc Obligatoires compte pour 35\u00a0%.']);
        expect(F.phrasesEnClair(avec({ nombre: 1, regle: 'recents' }, {}), rangement, false)[0])
            .toBe('La plus récente des 6 productions du bloc Sélection compte pour 65\u00a0%.');
        expect(F.lignesDEtat(etat, F.rangerLesProductions(MAQUETTE, [], null)))
            .toEqual({ selection: 'Aucune production dans ce bloc.', obligatoires: 'Aucune production dans ce bloc.' });
        expect(F.lignesDEtat(avec({}, { repartition: 'ponderation' }), rangement).obligatoires)
            .toBe('2 productions dans ce bloc. Les productions du bloc Obligatoires se partagent 35\u00a0% de la note selon la pondération de chacune.');
    });
});
