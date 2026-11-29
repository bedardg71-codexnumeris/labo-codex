import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// LA FICHE À DEUX BLOCS (calcul hybride unique, 29 nov. 2026) — ce que le bloc « Construction de la note » LIT et ÉCRIT.
//
// `js/pratiques/fiche-deux-blocs.js` est pur : ce banc le juge sans navigateur, sur le vrai registre.
//   A · une pratique d'avant le lot se LIT dans les deux cartes, et l'enregistrer sans y toucher ne change pas sa note ;
//   B · ce que chaque geste écrit (les réglages neufs ne s'écrivent que pour un bloc utilisé) ;
//   C · où va chaque production, et ce que le geste peut écrire ;
//   D · DÉCISION 4 : activer le second bloc range DANS LA PRATIQUE (29 nov., soir : plus rien sur les productions ; le banc
//       `rangement-par-pratique-2026-11-29` juge les notes), et l'annonce nomme les productions ;
//   E · DÉCISION 2 : « selon la pondération » offert ou non, et pourquoi ;
//   F · les textes de la maquette et ceux que Grégoire a relus le 29 nov., mot pour mot ; trois textes à relire sont marqués.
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
    // P3, P4 et P6 portent une catégorie écrite par une version d'avant : un reste, que la pratique à un bloc ne lisait pas.
    const COURS = [prod('P1', 'travail'), prod('P2', 'travail'), prod('P3', 'travail', 'obligatoire'), prod('P4', 'travail', 'selection'),
        prod('P5', 'travail'), prod('P6', 'travail', 'obligatoire')];
    const plan = F.planActiverSecondBloc(SELECTION_SEULE, COURS);

    it('activer le second bloc range dans le bloc d\'origine, DANS LA PRATIQUE, chaque production que ce bloc contenait', () => {
        expect(plan.blocOrigine).toBe('selection');
        expect(plan.rangement).toEqual({ P1: 'selection', P2: 'selection', P3: 'selection', P4: 'selection' });
        expect(plan.rangees).toEqual([{ id: 'P1', titre: 'P1' }, { id: 'P2', titre: 'P2' }, { id: 'P3', titre: 'P3' }, { id: 'P4', titre: 'P4' }]);
    });
    it('la catégorie qu\'une production portait déjà n\'est pas lue : la pratique garde ce que sa fiche montrait (P3 reste en Sélection)', () => {
        expect(plan.rangement.P3).toBe('selection');
    });
    it('une production écartée reste hors de la note, même si elle porte une catégorie (P6)', () => {
        expect('P5' in plan.rangement).toBe(false);
        expect('P6' in plan.rangement).toBe(false);
    });
    it('le plan ne touche pas aux productions', () => {
        const avant = JSON.stringify(COURS);
        F.planActiverSecondBloc(SELECTION_SEULE, COURS);
        expect(JSON.stringify(COURS)).toBe(avant);
    });
    it('TEXTE 16 · l\'annonce nomme les productions rangées', () => {
        expect(F.annonceSecondBloc(plan)).toEqual({ titre: 'Les deux blocs sont utilisés',
            detail: '4 productions rangées dans le bloc Sélection : «\u00a0P1\u00a0», «\u00a0P2\u00a0», «\u00a0P3\u00a0» et «\u00a0P4\u00a0».' });
        expect(F.annonceSecondBloc({ rangees: [{ id: 'P1', titre: 'P1' }], blocOrigine: 'obligatoires' }).detail)
            .toBe('1 production rangée dans le bloc Obligatoires : «\u00a0P1\u00a0».');
    });
    it('aucune production rangée : aucune annonce', () => {
        expect(F.annonceSecondBloc({ rangees: [], blocOrigine: 'selection' })).toBeNull();
    });
    it('partir du bloc Obligatoires seul (« Toutes ») range en « obligatoire »', () => {
        const p = F.planActiverSecondBloc({ portfolio: { methodeSelection: 'tous' } }, [prod('P1', 'travail'), prod('P2', 'travail', 'selection')]);
        expect(p.rangement).toEqual({ P1: 'obligatoire', P2: 'obligatoire' });
    });
    it('le rangement de départ d\'une pratique à deux blocs sans rangement propre : la catégorie de chaque production', () => {
        expect(F.rangementDeDepart(MAQUETTE, COURS)).toEqual({ P3: 'obligatoire', P4: 'selection', P6: 'obligatoire' });
        expect(F.rangementApresGeste(MAQUETTE, COURS, 'P1', 'selection')).toEqual({ P1: 'selection', P3: 'obligatoire', P4: 'selection', P6: 'obligatoire' });
        expect(F.rangementApresGeste(MAQUETTE, COURS, 'P3', 'hors')).toEqual({ P4: 'selection', P6: 'obligatoire' });
    });
    it('une pratique qui porte son rangement : la fiche le lit, pas la catégorie des productions', () => {
        const propre = Object.assign(clone(MAQUETTE), {});
        propre.categories.rangement = { P1: 'obligatoire' };
        const positions = Object.fromEntries(F.rangerLesProductions(propre, COURS, null).lignes.map(l => [l.production.id, l.position]));
        expect(positions).toEqual({ P1: 'obligatoires', P2: 'hors', P3: 'hors', P4: 'hors', P5: 'hors', P6: 'hors' });
    });
    it('TEXTE 18 · ne garder qu\'un bloc, sans artefact : les productions des autres positions sont écartées, nommées, et la liste permet leur retour', () => {
        const deux = F.rangerLesProductions(MAQUETTE, COURS_MAQUETTE, 'Terminale');
        const retour = F.planRevenirAUnBloc(deux, 'selection');
        expect(retour.exclues).toEqual(['Dissertation de mi-session', 'Exposé oral', 'Exercice de repérage (formatif)', 'Journal de lecture']);
        expect(F.annonceUnSeulBloc(retour, 'selection')).toEqual({ titre: 'Seul le bloc Sélection est utilisé',
            detail: '2 productions ne comptent plus dans la note : «\u00a0Dissertation de mi-session\u00a0» et «\u00a0Exposé oral\u00a0». '
                + 'Tu peux les remettre dans la note depuis la liste « Où va chaque production ».' });
        // Le bloc gardé garde exactement ses productions, et une production écartée peut revenir dans le bloc utilisé.
        const seul = F.rangerLesProductions({ portfolio: { methodeSelection: 'meilleurs' }, productionsExclues: retour.exclues }, COURS_MAQUETTE, 'Terminale');
        expect(seul.lignes.filter(l => l.position === 'selection').map(l => l.production.id)).toEqual([1, 2, 3, 4, 5, 6].map(n => 'Analyse ' + n));
        const ecartee = seul.lignes.find(l => l.production.id === 'Exposé oral');
        expect([ecartee.position, ecartee.offertes.selection]).toEqual(['hors', true]);
    });
    it('TEXTE 18 bis · au singulier (accord accepté le 29 nov.)', () => {
        expect(F.annonceUnSeulBloc({ exclues: ['X'], sortent: [{ id: 'X', titre: 'Exposé oral' }], entrent: [] }, 'obligatoires').detail)
            .toBe('1 production ne compte plus dans la note : «\u00a0Exposé oral\u00a0». Tu peux la remettre dans la note depuis la liste « Où va chaque production ».');
    });
    it('TEXTE 19 · ne garder qu\'un bloc, avec des artefacts : rien n\'est écarté (sans effet), et l\'annonce dit quels artefacts entrent', () => {
        const cours = [art('A1', 'selection'), art('A2', 'obligatoire'), art('A3')];
        const retour = F.planRevenirAUnBloc(F.rangerLesProductions(MAQUETTE, cours, null), 'selection');
        expect(retour.exclues).toBeNull();
        expect(F.annonceUnSeulBloc(retour, 'selection')).toEqual({ titre: 'Seul le bloc Sélection est utilisé',
            detail: 'Tous les artefacts du portfolio comptent dans ce bloc. 2 artefacts y entrent : «\u00a0A2\u00a0» et «\u00a0A3\u00a0».' });
        expect(F.annonceUnSeulBloc({ exclues: null, sortent: [], entrent: [{ id: 'A2', titre: 'A2' }] }, 'selection').detail)
            .toBe('Tous les artefacts du portfolio comptent dans ce bloc. 1 artefact y entre : «\u00a0A2\u00a0».');
    });
    it('une production du bloc Obligatoires hors du portfolio est signalée, et « Hors de la note » la sort du bloc', () => {
        const cours = [art('A1', 'selection'), art('A2', 'obligatoire'), prod('Examen', 'examen', 'obligatoire', 20)];
        const lignes = F.rangerLesProductions(MAQUETTE, cours, null).lignes;
        expect(lignes.filter(l => l.horsDuPortfolio).map(l => l.production.id)).toEqual(['Examen']);
        expect(lignes.find(l => l.production.id === 'Examen').offertes.hors).toBe(true);
        // Le geste qui corrige, vérifié : rangée « Hors de la note », la production n'est plus dans le bloc, ni signalée.
        const apres = Object.assign(clone(MAQUETTE), {});
        apres.categories.rangement = F.rangementApresGeste(MAQUETTE, cours, 'Examen', 'hors');
        expect(F.rangerLesProductions(apres, cours, null).lignes.map(l => l.production.id)).toEqual(['A1', 'A2']);
        // Textes D3 et D3 bis, acceptés par Grégoire le 29 nov. 2026.
        expect(F.alerteHorsDuPortfolio()).toBe('Cette production est dans le bloc Obligatoires, mais elle ne fait pas partie du portfolio. Une fois les notes finales cochées, '
            + 'elle compte pour 0, même évaluée. Pour que cette production ne compte plus pour 0, range-la « Hors de la note ».');
    });
});

describe('D bis · une pratique qui ne range aucune production du trimestre (importée, partagée) : la fiche le dit', () => {
    const TEXTE = 'Cette pratique ne range encore aucune production de ce trimestre. La note ne peut donc pas se calculer. Range tes productions dans « Où va chaque production ».';
    const COURS = [prod('P1', 'travail', 'selection', 10), prod('P2', 'travail', 'obligatoire', 10)];
    const venue = () => { const c = clone(MAQUETTE); c.categories.rangement = { 'AILLEURS-1': 'selection', 'AILLEURS-2': 'obligatoire' }; return c; };
    const alerte = (config, productions) => F.alerteAucuneProductionRangee(F.rangerLesProductions(config, productions, null));

    it('le rangement ne nomme que des productions d\'un autre trimestre : le message, mot pour mot', () => {
        expect(alerte(venue(), COURS)).toBe(TEXTE);
    });
    it('dès qu\'une production est rangée, le message part ; les productions absentes restent dans le rangement', () => {
        const config = venue();
        config.categories.rangement = F.rangementApresGeste(config, COURS, 'P1', 'selection');
        expect(alerte(config, COURS)).toBeNull();
        expect(config.categories.rangement).toEqual({ 'AILLEURS-1': 'selection', 'AILLEURS-2': 'obligatoire', P1: 'selection' });
    });
    it('aucun message : le trimestre n\'a aucune production ; la pratique range par la catégorie des productions ; un seul bloc est utilisé', () => {
        expect(alerte(venue(), [])).toBeNull();
        expect(alerte(MAQUETTE, COURS)).toBeNull();
        expect(alerte({ portfolio: { methodeSelection: 'meilleurs' } }, COURS)).toBeNull();
    });
    it('une pratique à deux blocs sans rangement propre, dans un trimestre où aucune production ne porte de catégorie : le message aussi', () => {
        expect(alerte(MAQUETTE, [prod('P1', 'travail'), prod('P2', 'travail')])).toBe(TEXTE);
    });
});

describe('E · DÉCISION 2 · « selon la pondération » : offert ou non, et pourquoi (textes 9, 10 et 11 acceptés le 29 nov.)', () => {
    const rangement = (cours) => F.rangerLesProductions(MAQUETTE, cours, null);
    it('chaque production du bloc Obligatoires porte une pondération non nulle : offert', () => {
        expect(F.raisonPartsEgales(rangement(COURS_MAQUETTE))).toBeNull();
    });
    it('TEXTE 9 · une production du bloc sans pondération', () => {
        const cours = [prod('S1', 'travail', 'selection', 10), prod('O1', 'travail', 'obligatoire', 10), prod('O2', 'travail', 'obligatoire', 0)];
        expect(F.raisonPartsEgales(rangement(cours))).toBe('Les productions du bloc Obligatoires comptent à parts égales, parce qu\'au moins une de ces productions n\'a pas de pondération.');
    });
    it('TEXTE 10 · des artefacts : jamais offert', () => {
        expect(F.raisonPartsEgales(rangement([art('A1', 'selection'), art('A2', 'obligatoire')])))
            .toBe('Les productions du bloc Obligatoires comptent à parts égales, parce que ce bloc contient des artefacts. Un artefact fait partie d\'un portfolio, et c\'est le portfolio qui porte la pondération.');
    });
    it('TEXTE 11 · aucune production dans le bloc', () => {
        expect(F.raisonPartsEgales(rangement([prod('S1', 'travail', 'selection', 10)])))
            .toBe('Les productions du bloc Obligatoires compteront à parts égales tant que tu n\'auras rangé aucune production dans ce bloc.');
    });
});

describe('F · les textes', () => {
    const etat = F.etatDepuisConfiguration(MAQUETTE);
    const rangement = F.rangerLesProductions(MAQUETTE, COURS_MAQUETTE, 'Terminale');
    const avec = (selection, obligatoires) => ({ selection: Object.assign({}, etat.selection, selection), obligatoires: Object.assign({}, etat.obligatoires, obligatoires) });
    it('MAQUETTE · les deux lignes d\'état, sans évaluation terminale', () => {
        expect(F.lignesDEtat(etat, rangement, false)).toEqual({
            selection: '6 productions dans ce bloc. Chaque production retenue vaut 16,25\u00a0% de la note.',
            obligatoires: '2 productions dans ce bloc. Chaque production vaut 17,5\u00a0% de la note.'
        });
    });
    it('DÉCISION DU 29 NOV. · avec une évaluation terminale, toute ligne qui donne un pourcentage ajoute « , sans compter l\'évaluation terminale »', () => {
        expect(F.lignesDEtat(etat, rangement, true)).toEqual({
            selection: '6 productions dans ce bloc. Chaque production retenue vaut 16,25\u00a0% de la note, sans compter l\'évaluation terminale.',
            obligatoires: '2 productions dans ce bloc. Chaque production vaut 17,5\u00a0% de la note, sans compter l\'évaluation terminale.'
        });
        // Une ligne sans pourcentage ne l'ajoute pas.
        expect(F.lignesDEtat(etat, F.rangerLesProductions(MAQUETTE, [], null), true))
            .toEqual({ selection: 'Aucune production dans ce bloc.', obligatoires: 'Aucune production dans ce bloc.' });
    });
    it('TEXTE 5 · une seule production : « Cette production vaut 35 % de la note », et l\'exemple accepté avec la terminale', () => {
        const un = F.rangerLesProductions(MAQUETTE, [prod('S1', 'travail', 'selection', 10), prod('S2', 'travail', 'selection', 10), prod('O1', 'travail', 'obligatoire', 10)], null);
        expect(F.lignesDEtat(etat, un, false).obligatoires).toBe('1 production dans ce bloc. Cette production vaut 35\u00a0% de la note.');
        expect(F.lignesDEtat(etat, un, true).obligatoires).toBe('1 production dans ce bloc. Cette production vaut 35\u00a0% de la note, sans compter l\'évaluation terminale.');
    });
    it('TEXTES 5 bis et 6 bis (acceptés le 29 nov.) · une seule production dans le bloc Sélection ; selon la pondération avec une terminale : l\'ajout à la fin', () => {
        const un = F.rangerLesProductions(MAQUETTE, [prod('S1', 'travail', 'selection', 10), prod('O1', 'travail', 'obligatoire', 10)], null);
        expect(F.lignesDEtat(etat, un, false).selection).toBe('1 production dans ce bloc. Cette production vaut 65\u00a0% de la note.');
        expect(F.lignesDEtat(avec({}, { repartition: 'ponderation' }), rangement, true).obligatoires)
            .toBe('2 productions dans ce bloc. Les productions du bloc Obligatoires se partagent 35\u00a0% de la note selon la pondération de chacune, sans compter l\'évaluation terminale.');
    });
    it('TEXTE 6 · selon la pondération, sans terminale', () => {
        expect(F.lignesDEtat(avec({}, { repartition: 'ponderation' }), rangement, false).obligatoires)
            .toBe('2 productions dans ce bloc. Les productions du bloc Obligatoires se partagent 35\u00a0% de la note selon la pondération de chacune.');
    });
    it('la non-remise (sous « Vaut 0 » : le texte corrigé le 29 nov. ; texte 3), le total, « Ta note, en clair »', () => {
        expect(F.phraseNonRemise('zero')).toBe('Une production non remise vaut 0 une fois les notes finales cochées.');
        expect(F.phraseNonRemise('ignoree')).toBe('Une production non remise est ignorée, même une fois les notes finales cochées.');
        expect(F.texteDuTotal(etat)).toEqual({ texte: 'Total des deux blocs : 100\u00a0%.', etat: 'juste' });
        expect(F.phrasesEnClair(etat, rangement, true)).toEqual([
            'Les 4 meilleures des 6 productions du bloc Sélection comptent pour 65\u00a0%.',
            'Les 2 productions du bloc Obligatoires comptent pour 35\u00a0%, à parts égales.',
            'L\'évaluation terminale compte à part, selon sa pondération.'
        ]);
    });
    it('TEXTE 7 · le total qui n\'est pas 100 : les mots d\'avant le lot', () => {
        expect(F.texteDuTotal(avec({ poids: 55 }, {}))).toEqual({ texte: 'Total : 90\u00a0% (il manque 10\u00a0%)', etat: 'manque' });
        expect(F.texteDuTotal(avec({ poids: 75 }, {}))).toEqual({ texte: 'Total : 110\u00a0% (dépasse de 10\u00a0%)', etat: 'depasse' });
        expect(F.texteDuTotal(avec({}, { actif: false }))).toEqual({ texte: '', etat: 'aucun' });
    });
    it('TEXTES 13, 14, 15 · les plus récentes, parmi les meilleures, selon la pondération, pas de terminale', () => {
        expect(F.phrasesEnClair(avec({ regle: 'recents' }, {}), rangement, false))
            .toEqual(['Les 4 plus récentes des 6 productions du bloc Sélection comptent pour 65\u00a0%.',
                'Les 2 productions du bloc Obligatoires comptent pour 35\u00a0%, à parts égales.']);
        expect(F.phrasesEnClair(avec({ regle: 'recents-meilleurs' }, { repartition: 'ponderation' }), rangement, false))
            .toEqual(['Les 4 plus récentes parmi la meilleure moitié des 6 productions du bloc Sélection comptent pour 65\u00a0%.',
                'Les 2 productions du bloc Obligatoires comptent pour 35\u00a0%, selon la pondération de chacune.']);
    });
    it('TEXTE 15 bis · un seul bloc', () => {
        const selectionSeule = { portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 4 } };
        const toutes = { portfolio: { methodeSelection: 'tous' } };
        const cours = COURS_MAQUETTE.slice(0, 6);
        expect(F.phrasesEnClair(F.etatDepuisConfiguration(selectionSeule), F.rangerLesProductions(selectionSeule, cours, null), false))
            .toEqual(['Les 4 meilleures des 6 productions du bloc Sélection comptent pour toute la note.']);
        expect(F.phrasesEnClair(F.etatDepuisConfiguration(toutes), F.rangerLesProductions(toutes, cours, null), false))
            .toEqual(['Les 6 productions du bloc Obligatoires comptent pour toute la note, à parts égales.']);
        expect(F.lignesDEtat(F.etatDepuisConfiguration(selectionSeule), F.rangerLesProductions(selectionSeule, cours, null), false).selection)
            .toBe('6 productions dans ce bloc. Chaque production retenue vaut 25\u00a0% de la note.');
    });
    it('TEXTES 4 et 15 ter · aucune production, une seule production, un seul nombre à retenir', () => {
        const un = [prod('S1', 'travail', 'selection', 10), prod('O1', 'travail', 'obligatoire', 10)];
        const r = F.rangerLesProductions(MAQUETTE, un, null);
        expect(F.phrasesEnClair(avec({ nombre: 1 }, {}), r, false)).toEqual([
            'La production du bloc Sélection compte pour 65\u00a0%.',
            'La production du bloc Obligatoires compte pour 35\u00a0%.']);
        expect(F.phrasesEnClair(avec({ nombre: 1, regle: 'recents' }, {}), rangement, false)[0])
            .toBe('La plus récente des 6 productions du bloc Sélection compte pour 65\u00a0%.');
        expect(F.phrasesEnClair(avec({ nombre: 1 }, {}), rangement, false)[0])
            .toBe('La meilleure des 6 productions du bloc Sélection compte pour 65\u00a0%.');
        expect(F.lignesDEtat(etat, F.rangerLesProductions(MAQUETTE, [], null), false))
            .toEqual({ selection: 'Aucune production dans ce bloc.', obligatoires: 'Aucune production dans ce bloc.' });
    });
});
