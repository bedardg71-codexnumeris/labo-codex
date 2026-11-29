import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { monterLeCalcul, monterLePdf, copie } from './_helpers/pdf-sur-le-vrai-calcul.js';

// LE RANGEMENT APPARTIENT À LA PRATIQUE (décision de Grégoire, 29 nov. 2026, soir).
//
// Avant : le bloc d'une production (Sélection, Obligatoires) était écrit sur la PRODUCTION, que toutes les pratiques du
// trimestre partagent. Ranger une production dans la fiche d'une pratique changeait, sans que personne le sache, la note
// du groupe d'une autre pratique à deux blocs du même cours.
// Maintenant : chaque pratique garde son rangement (`configuration.categories.rangement`). Une pratique qui n'en a pas
// lit la catégorie de la production (lecture de repli) et rend la note d'avant. Le premier geste de rangement lui donne
// une copie ENTIÈRE de ce qu'elle lisait, puis s'y applique. Plus rien n'écrit la catégorie d'une production.
//
// Ce banc monte la vraie chaîne du calcul avec DEUX pratiques à deux blocs du même cours, et le vrai module de la fiche.
// Toutes les notes attendues sont calculées à la main dans les commentaires.
//   A · une pratique jamais rouverte rend la note d'avant, et rien n'est écrit ;
//   B · un geste dans une pratique ne change ni la note ni la fiche de l'autre ; la copie est entière ;
//   C · deux pratiques rangent différemment la même production, chacune rend sa note ;
//   D · activer le second bloc range dans la pratique, sans lire la catégorie des productions ;
//   E · dupliquer, enregistrer, importer : le rangement voyage ; des productions que le trimestre n'a pas ;
//   F · le PDF de l'élève suit la pratique du groupe ;
//   G · le lecteur unique : aucun code ne lit la catégorie d'une production hors du registre.
//
// Break-tests (29 nov. 2026, source restaurée après chacun) : voir le rapport du lot, section A de l'amendement.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const clone = (o) => JSON.parse(JSON.stringify(o));

// Sans artefact : six travaux. Résultats : P1 90, P2 60, P3 70, P4 80, P5 50, P6 100.
// LE STOCK : la catégorie écrite sur les productions par une version d'avant. P1 à P4 « selection », P5 et P6 « obligatoire ».
const prod = (id, numero, categorie, extra) => Object.assign({ id, titre: 'Travail ' + numero, type: 'travail', numero, categorie, ponderation: 10 }, extra || {});
const PRODUCTIONS = () => [prod('P1', 1, 'selection'), prod('P2', 2, 'selection'), prod('P3', 3, 'selection'), prod('P4', 4, 'selection'),
    prod('P5', 5, 'obligatoire'), prod('P6', 6, 'obligatoire')];
const NOTES = { P1: 90, P2: 60, P3: 70, P4: 80, P5: 50, P6: 100 };
const COPIES = () => Object.keys(NOTES).map(id => copie('E-' + id, id, NOTES[id]));
const DEUX_BLOCS = () => ({ type: 'standards', notesFinales: true,
    portfolio: { methodeSelection: 'hybride', nombreARetenir: 6, minimumCompletion: 3, reglesConformite: { actif: false } },
    categories: { actif: true, selection: { nombreARetenir: 2, ponderation: 65 }, obligatoires: { ponderation: 35 } } });

// Avant tout geste, les deux pratiques lisent le stock : Sélection (90 + 80) / 2 = 85 ; Obligatoires (50 + 100) / 2 = 75.
const NOTE_D_AVANT = (85 * 65 + 75 * 35) / 100;   // 81,5

function monter(extra = {}) {
    const b = monterLeCalcul({ productions: extra.productions || PRODUCTIONS(), evaluations: COPIES(),
        pratiques: [{ id: 'A', configuration: extra.configA || DEUX_BLOCS() }, { id: 'B', configuration: extra.configB || DEUX_BLOCS() }] });
    Object.assign(b.win, chargerScript('js/note-pourcentage.js', {}));
    chargerScript('js/pratiques/fiche-deux-blocs.js', { db: b.db, cle: b.cle, obtenirDonneesSelonMode: b.obtenirDonneesSelonMode }, b.win);
    const F = b.win.FicheDeuxBlocs;
    const config = (id) => b.store.pratiquesConfigurables.find(p => p.id === id).configuration;
    /** Le geste de la liste « Où va chaque production », tel que l'écran l'écrit (`_ecrireRangementPropreMat`). */
    const ranger = (id, productionId, position) => {
        config(id).categories.rangement = F.rangementApresGeste(config(id), b.store.productions, productionId, position);
    };
    const fiche = (id) => Object.fromEntries(F.rangerLesProductions(config(id), b.store.productions, null).lignes.map(l => [l.production.id, l.position]));
    return Object.assign(b, { F, config, ranger, fiche, moyenne: (id) => b.note(id).portfolio.moyenne });
}

describe('A · une pratique jamais rouverte rend la note d\'avant, et rien n\'est écrit', () => {
    it('les deux pratiques lisent la catégorie des productions (lecture de repli) : 81,5 chacune', () => {
        const b = monter();
        expect(b.moyenne('A')).toBe(NOTE_D_AVANT);
        expect(b.moyenne('B')).toBe(NOTE_D_AVANT);
        expect(b.win.rangementPropreDeLaPratique(b.config('A'))).toBeNull();
    });
    it('lire la fiche et calculer n\'écrivent rien : ni dans les pratiques, ni dans les productions', () => {
        const b = monter();
        const avant = JSON.stringify([b.store.pratiquesConfigurables, b.store.productions]);
        b.fiche('A'); b.fiche('B'); b.moyenne('A'); b.moyenne('B');
        b.F.etatDepuisConfiguration(b.config('A'));
        expect(JSON.stringify([b.store.pratiquesConfigurables, b.store.productions])).toBe(avant);
    });
    it('le lecteur unique : sans rangement propre, la catégorie de la production ; une valeur inconnue : hors de la note', () => {
        const b = monter();
        expect(b.win.blocDeLaProduction(b.config('A'), { id: 'X', categorie: 'obligatoire' })).toBe('obligatoire');
        expect(b.win.blocDeLaProduction(b.config('A'), { id: 'X', categorie: 'portfolio' })).toBeNull();
        expect(b.win.blocDeLaProduction(b.config('A'), { id: 'X' })).toBeNull();
    });
});

describe('B · un geste dans une pratique ne change ni la note ni la fiche de l\'autre', () => {
    it('la copie du premier geste est ENTIÈRE, et à elle seule ne change pas la note (au nombre exact)', () => {
        const b = monter();
        const depart = b.F.rangementDeDepart(b.config('A'), b.store.productions);
        expect(depart).toEqual({ P1: 'selection', P2: 'selection', P3: 'selection', P4: 'selection', P5: 'obligatoire', P6: 'obligatoire' });
        b.config('A').categories.rangement = depart;
        expect(b.moyenne('A')).toBe(NOTE_D_AVANT);
        expect(b.fiche('A')).toEqual(b.fiche('B'));
    });
    it('ranger P5 « Hors de la note » dans la pratique A : A change, B garde sa note et sa fiche, les productions ne bougent pas', () => {
        const b = monter();
        const productionsAvant = JSON.stringify(b.store.productions);
        const ficheBAvant = b.fiche('B');
        const configBAvant = JSON.stringify(b.config('B'));
        b.ranger('A', 'P5', 'hors');
        // A : Obligatoires = P6 seul (100) → 85 × 0,65 + 100 × 0,35 = 90,25.
        expect(b.moyenne('A')).toBeCloseTo(90.25, 10);
        expect(b.config('A').categories.rangement).toEqual({ P1: 'selection', P2: 'selection', P3: 'selection', P4: 'selection', P6: 'obligatoire' });
        expect(b.fiche('A').P5).toBe('hors');
        // B : rien.
        expect(b.moyenne('B')).toBe(NOTE_D_AVANT);
        expect(b.fiche('B')).toEqual(ficheBAvant);
        expect(JSON.stringify(b.config('B'))).toBe(configBAvant);
        // Plus rien n'écrit la catégorie d'une production.
        expect(JSON.stringify(b.store.productions)).toBe(productionsAvant);
    });
    it('un second geste part du rangement de la pratique, pas de la catégorie des productions', () => {
        const b = monter();
        b.ranger('A', 'P5', 'hors');
        b.ranger('A', 'P1', 'obligatoires');
        expect(b.config('A').categories.rangement).toEqual({ P1: 'obligatoire', P2: 'selection', P3: 'selection', P4: 'selection', P6: 'obligatoire' });
        // Sélection : 80 et 70 → 75 ; Obligatoires : (90 + 100) / 2 = 95 → 48,75 + 33,25 = 82.
        expect(b.moyenne('A')).toBeCloseTo(82, 10);
    });
    it('une pratique qui a son rangement ne lit plus la catégorie des productions ; la pratique jamais rouverte la lit encore', () => {
        const b = monter();
        b.ranger('A', 'P5', 'hors');
        // Le stock change sous les deux pratiques (un Codex restauré, par exemple) : P6 perd sa catégorie.
        b.store.productions.find(p => p.id === 'P6').categorie = null;
        expect(b.moyenne('A')).toBeCloseTo(90.25, 10);                        // A : inchangée
        // B lit le stock : Obligatoires = P5 seul (50) → 55,25 + 17,5 = 72,75.
        expect(b.moyenne('B')).toBeCloseTo(72.75, 10);
    });
    it('la copie prend TOUTES les productions du trimestre qui portent une catégorie, pas seulement celles du cours actif', () => {
        const productions = PRODUCTIONS().map(p => Object.assign(p, { coursId: 'C1' }))
            .concat([prod('Q1', 1, 'selection', { coursId: 'C2' }), prod('Q2', 2, 'obligatoire', { coursId: 'C2' }), prod('Q3', 3, null, { coursId: 'C2' })]);
        const b = monter({ productions });
        const depart = b.F.rangementDeDepart(b.config('A'), productions);
        expect(depart.Q1).toBe('selection');
        expect(depart.Q2).toBe('obligatoire');
        expect('Q3' in depart).toBe(false);
        expect(Object.keys(depart).length).toBe(8);
    });
});

describe('C · deux pratiques rangent différemment la même production, chacune rend sa note', () => {
    it('A range P5 hors de la note ; B range P1 et P2 en Obligatoires et les quatre autres en Sélection', () => {
        const b = monter();
        b.ranger('A', 'P5', 'hors');
        ['P1', 'P2'].forEach(id => b.ranger('B', id, 'obligatoires'));
        ['P5', 'P6'].forEach(id => b.ranger('B', id, 'selection'));
        // A : 90,25 (voir B).
        // B : Sélection = les 2 meilleures de 70, 80, 50, 100 → (100 + 80) / 2 = 90 ; Obligatoires (90 + 60) / 2 = 75
        //     → 58,5 + 26,25 = 84,75.
        expect(b.moyenne('A')).toBeCloseTo(90.25, 10);
        expect(b.moyenne('B')).toBeCloseTo(84.75, 10);
        expect(b.fiche('A').P1).toBe('selection');
        expect(b.fiche('B').P1).toBe('obligatoires');
        expect(b.note('B').portfolio.artefactsRetenus.map(a => [a.productionId, a.bloc]))
            .toEqual([['P6', 'selection'], ['P4', 'selection'], ['P1', 'obligatoires'], ['P2', 'obligatoires']]);
    });
    it('le récit du profil suit la pratique : P1 est « obligatoire » sous B, « compte » sous A', () => {
        const b = monter();
        b.ranger('A', 'P5', 'hors');
        b.ranger('B', 'P1', 'obligatoires');
        const sort = (id) => b.note(id).recit.resultats.find(r => r.label === 'Travail 1').sort;
        expect(sort('A')).toBe('compte');
        expect(sort('B')).toBe('obligatoire');
    });
});

describe('D · activer le second bloc range dans la pratique', () => {
    // Une pratique « 2 meilleures », P6 écartée. Les productions portent le stock (P5 « obligatoire », un reste).
    const SELECTION_SEULE = () => ({ type: 'standards', notesFinales: true,
        portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 2, minimumCompletion: 3, reglesConformite: { actif: false } }, productionsExclues: ['P6'] });

    it('le plan range dans le bloc d\'origine chaque production que ce bloc contenait ; la catégorie des productions n\'est pas lue', () => {
        const b = monter({ configA: SELECTION_SEULE() });
        const plan = b.F.planActiverSecondBloc(b.config('A'), b.store.productions);
        expect(plan.blocOrigine).toBe('selection');
        expect(plan.rangement).toEqual({ P1: 'selection', P2: 'selection', P3: 'selection', P4: 'selection', P5: 'selection' });
        expect(plan.rangees.map(p => p.titre)).toEqual(['Travail 1', 'Travail 2', 'Travail 3', 'Travail 4', 'Travail 5']);
    });
    it('l\'annonce nomme les productions rangées, et ne parle plus d\'une catégorie « déjà portée »', () => {
        const b = monter({ configA: SELECTION_SEULE() });
        const annonce = b.F.annonceSecondBloc(b.F.planActiverSecondBloc(b.config('A'), b.store.productions));
        expect(annonce.titre).toBe('Les deux blocs sont utilisés');
        expect(annonce.detail).toBe('5 productions rangées dans le bloc Sélection : «\u00a0Travail 1\u00a0», «\u00a0Travail 2\u00a0», «\u00a0Travail 3\u00a0», «\u00a0Travail 4\u00a0» et «\u00a0Travail 5\u00a0».');
    });
    it('le geste appliqué : la note ne bouge pas (85), la fiche montre ce qu\'elle montrait, les productions ne sont pas écrites', () => {
        const b = monter({ configA: SELECTION_SEULE() });
        const productionsAvant = JSON.stringify(b.store.productions);
        expect(b.moyenne('A')).toBeCloseTo(85, 10);                     // les 2 meilleures de P1 à P5 : 90 et 80
        const plan = b.F.planActiverSecondBloc(b.config('A'), b.store.productions);
        b.config('A').categories = { actif: false, rangement: plan.rangement };                 // l'écran : le rangement d'abord,
        b.F.ecrireDansConfiguration(b.config('A'), { selection: { actif: true, regle: 'meilleurs', nombre: 2, poids: 65 },
            obligatoires: { actif: true, repartition: 'egales', nonRemise: 'zero', poids: 35 } }, 3);   // puis les deux blocs
        expect(b.config('A').categories.rangement).toEqual(plan.rangement);
        // Aucune production dans le bloc Obligatoires : la note est celle du bloc Sélection, 85.
        expect(b.moyenne('A')).toBeCloseTo(85, 10);
        expect(b.fiche('A')).toEqual({ P1: 'selection', P2: 'selection', P3: 'selection', P4: 'selection', P5: 'selection', P6: 'hors' });
        expect(JSON.stringify(b.store.productions)).toBe(productionsAvant);
    });
    it('une pratique qui sert deux cours : le plan range les productions des DEUX cours, pas seulement celles du cours actif', () => {
        const productions = PRODUCTIONS().map(p => Object.assign(p, { coursId: 'C1' }))
            .concat([prod('Q1', 1, null, { coursId: 'C2' }), prod('Q2', 2, null, { coursId: 'C2' })]);
        const b = monter({ productions, configA: { type: 'standards', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 2 } } });
        const plan = b.F.planActiverSecondBloc(b.config('A'), productions);
        expect(Object.keys(plan.rangement).sort()).toEqual(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'Q1', 'Q2']);
        expect(plan.rangees.length).toBe(8);
    });
    it('partir de « Toutes » range dans le bloc Obligatoires', () => {
        const b = monter({ configA: { type: 'standards', portfolio: { methodeSelection: 'tous', nombreARetenir: 4 } } });
        const plan = b.F.planActiverSecondBloc(b.config('A'), b.store.productions);
        expect(plan.blocOrigine).toBe('obligatoires');
        expect(new Set(Object.values(plan.rangement))).toEqual(new Set(['obligatoire']));
        expect(Object.keys(plan.rangement).length).toBe(6);
    });
});

describe('E · dupliquer, enregistrer, importer : le rangement voyage', () => {
    it('enregistrer la fiche (les deux cartes) garde le rangement propre', () => {
        const b = monter();
        b.ranger('A', 'P5', 'hors');
        const rangement = clone(b.config('A').categories.rangement);
        b.F.ecrireDansConfiguration(b.config('A'), b.F.etatDepuisConfiguration(b.config('A')), 3);
        expect(b.config('A').categories.rangement).toEqual(rangement);
        expect(b.moyenne('A')).toBeCloseTo(90.25, 10);
    });
    it('une copie de la pratique (dupliquer, exporter puis importer : un aller-retour JSON) porte le même rangement et rend la même note', () => {
        const b = monter();
        b.ranger('A', 'P5', 'hors');
        b.store.pratiquesConfigurables.find(p => p.id === 'B').configuration = clone(b.config('A'));
        expect(b.moyenne('B')).toBeCloseTo(90.25, 10);
    });
    it('le schéma d\'import d\'une pratique copie `configuration` telle quelle, et le partage ne retire pas le rangement', () => {
        const importExport = readFileSync(path.join(racine, 'js', 'import-export.js'), 'utf8');
        const debut = importExport.indexOf('    pratique: {', importExport.indexOf('const SCHEMAS_IMPORT = {'));
        expect(importExport.slice(debut, debut + 4000)).toContain("configuration: { type: 'object' },");
        const partage = readFileSync(path.join(racine, 'js', 'partage-format.js'), 'utf8');
        expect(partage).toContain("delete projection.configuration.productionsExclues;");   // témoin : la seule chose que le partage retire
        expect(partage).not.toMatch(/delete projection\.configuration\.categories/);
    });
    it('une pratique importée qui range des productions que le trimestre n\'a pas : ces entrées n\'agissent pas, et les productions du trimestre sont hors de la note', () => {
        const venue = DEUX_BLOCS();
        venue.categories.rangement = { 'AILLEURS-1': 'selection', 'AILLEURS-2': 'obligatoire' };
        const b = monter({ configA: venue });
        expect(Object.values(b.fiche('A')).every(position => position === 'hors')).toBe(true);
        // Notes finales cochées, aucune production dans aucun bloc : aucune note, et le calcul ne lève pas.
        expect(b.note('A').portfolio.moyenne).toBeNull();
        expect(b.note('A').noteFinale).toBeNull();
        // Ranger une production du trimestre garde les entrées venues d'ailleurs (rien n'est effacé).
        b.ranger('A', 'P1', 'selection');
        expect(b.config('A').categories.rangement).toEqual({ 'AILLEURS-1': 'selection', 'AILLEURS-2': 'obligatoire', P1: 'selection' });
        expect(b.moyenne('A')).toBeCloseTo(90, 10);
    });
});

describe('F · le PDF de l\'élève suit la pratique du groupe', () => {
    it('deux groupes du même cours, deux pratiques : chaque PDF montre les obligatoires de SA pratique', () => {
        const configA = DEUX_BLOCS();
        const configB = DEUX_BLOCS();
        configB.categories.rangement = { P1: 'obligatoire', P2: 'obligatoire', P3: 'selection', P4: 'selection', P5: 'selection', P6: 'selection' };
        const pratiques = [{ id: 'A', configuration: configA }, { id: 'B', configuration: configB }];
        const pdf = (active) => monterLePdf({ productions: PRODUCTIONS(), evaluations: COPIES(), pratiques, active });
        expect(pdf('A').rangee).toContain('Obligatoires (2 productions) (35 %) : Travail 5 (M, 50 %) Travail 6 (M, 100 %)');
        expect(pdf('B').rangee).toContain('Obligatoires (2 productions) (35 %) : Travail 1 (M, 90 %) Travail 2 (M, 60 %)');
        expect(pdf('A').details.portfolio.moyenne).toBe(NOTE_D_AVANT);
        expect(pdf('B').details.portfolio.moyenne).toBeCloseTo(84.75, 10);
    });
});

describe('G · le lecteur unique', () => {
    const fichiers = (dossier) => readdirSync(path.join(racine, dossier)).filter(f => f.endsWith('.js')).map(f => path.posix.join(dossier, f));
    const LIT_LA_CATEGORIE = /categorie\s*[!=]==\s*'(?:obligatoire|selection)'|'(?:obligatoire|selection)'\s*[!=]==\s*\w+\.categorie/;
    it('aucun fichier de js/ ne compare la catégorie d\'une production à un bloc, sauf le registre', () => {
        const fautifs = fichiers('js').concat(fichiers('js/pratiques'))
            .filter(f => f !== 'js/pratiques/pratique-registre.js')
            .filter(f => readFileSync(path.join(racine, f), 'utf8').split('\n').some(l => !/^\s*(\/\/|\*)/.test(l) && LIT_LA_CATEGORIE.test(l)));
        expect(fautifs).toEqual([]);
    });
    it('TÉMOIN · le détecteur voit une lecture directe', () => {
        expect(LIT_LA_CATEGORIE.test("if (p.categorie === 'obligatoire') {")).toBe(true);
        expect(LIT_LA_CATEGORIE.test("r.categorie !== 'obligatoire'")).toBe(true);
        expect(LIT_LA_CATEGORIE.test("window.blocDeLaProduction(config, p) === 'obligatoire'")).toBe(false);
    });
    it('aucun geste de la fiche n\'écrit plus la catégorie d\'une production', () => {
        const gestion = readFileSync(path.join(racine, 'js', 'pratiques-gestion.js'), 'utf8');
        expect(gestion).not.toMatch(/\.categorie\s*=[^=]/);
        expect(gestion).toContain('config.categories.rangement = Object.assign({}, rangement);');
    });
});
