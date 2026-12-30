/**
 * LA RàI LIT LES CIBLES EN « PAR STANDARDS » (30 déc. 2026, dépistage lot 3, #1421).
 * Consigne : plans de travail/CONSIGNE-2026-12-29-lot-3-rai-lit-les-cibles.md. Données fictives.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { clone, CIBLES, ECHELLE, ALICE, BOREAL, CHLOE, copie, I, annuler, banc, texte } from './_helpers/banc-profil-familles.js';

const echapperHtml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

describe('1 · « Cible essentielle » : une case, gardée partout', () => {
    const monterEditeur = () => {
        const dom = new JSDOM('<!doctype html><div id="hote"></div>');
        const win = { echapperHtml };
        chargerScript('js/pratiques/ensembles-cibles.js', { echapperHtml }, win);
        chargerScript('js/pratiques/editeur-cibles.js', { document: dom.window.document, Event: dom.window.Event, echapperHtml }, win);
        chargerScript('js/vue-simple-donnees.js', { document: dom.window.document }, win);
        return { win, hote: dom.window.document.getElementById('hote') };
    };
    const essentielle = () => { const c = clone(CIBLES); c[0].essentielle = true; return c; };

    it('écrite seulement quand elle est vraie : la forme des cibles existantes ne change pas', () => {
        const { win } = monterEditeur();
        const lues = win.EnsemblesCibles.normaliserCibles(essentielle());
        expect(lues[0].essentielle).toBe(true);
        expect(Object.keys(lues[1])).toEqual(['id', 'etiquette', 'enonce', 'criteres', 'poids', 'terminale']);
        expect('essentielle' in win.EnsemblesCibles.normaliserCible(Object.assign(clone(CIBLES[0]), { essentielle: 'oui' }))).toBe(false);
    });

    it('l’éditeur la montre, la rend, et ne la confond pas avec « Cible terminale »', () => {
        const { win, hote } = monterEditeur();
        win.EditeurCibles.poserStandards(hote, essentielle());
        expect(hote.textContent).toContain('Sans cible cochée, toutes comptent.');
        const cases = Array.from(hote.querySelectorAll('[data-cible-essentielle]'));
        expect(cases.map((c) => c.checked)).toEqual([true, false]);
        cases[1].checked = true;
        const lues = win.EditeurCibles.lireStandards(hote);
        expect(lues.map((c) => [c.essentielle, c.terminale])).toEqual([[true, false], [true, false]]);
    });

    it('la vue simple la garde quand elle réécrit les cibles', () => {
        const { win } = monterEditeur();
        const VSD = win.VueSimpleDonnees;
        const brouillon = VSD.brouillonDesCibles(essentielle());
        brouillon.cibles[0].etiquette = 'Lire';
        const ecrites = win.EnsemblesCibles.normaliserCibles(VSD.ciblesReglees(essentielle(), brouillon));
        expect(ecrites.map((c) => [c.etiquette, c.essentielle])).toEqual([['Lire', true], ['La structure', undefined]]);
    });
});

/* Cinq cibles, une échelle à 0, 25, 50, 75 et 100 % ; seuil minimal au niveau 2 (à partir de 37,5 %), maîtrise au niveau 3. */
const NOMS = ['La lecture', 'Le plan', 'La rédaction', 'La révision', 'Le débat'];
const cinq = (essentielles = []) => NOMS.map((etiquette, i) => Object.assign({ id: 'c' + i, etiquette, enonce: '', poids: 1, terminale: false, criteres: [] },
    essentielles.includes(i) ? { essentielle: true } : {}));
/** Les niveaux d'une cible, à raison d'un par jour : `suite(0, '1', '1', '3')`. */
const suite = (cible, ...niveaux) => niveaux.map((niveau, j) => I(BOREAL, 'c' + cible, niveau, { date: `2026-03-0${j + 1}`, horodatage: `2026-03-0${j + 1}T12:00:00.000Z` }));
const juger = (inscriptions, options = {}) => banc('cibles', { cibles: cinq(options.essentielles), inscriptions, ...options });
const lire = (inscriptions, options) => juger(inscriptions, options).win.determinerNiveauRaiPedagogique(BOREAL);

describe('2 · le classement, ligne par ligne (§ 2 de la consigne)', () => {
    const BASSE = [suite(1, '1'), suite(2, '1')].flat();      // avec une troisième cible, la note est sous le seuil
    const HAUTE = [suite(1, '4'), suite(2, '4')].flat();

    it('niveau 3 : note sous le seuil et difficulté persistante sur une cible essentielle', () => {
        expect(lire([...suite(0, '1', '1'), ...BASSE], { essentielles: [0] })).toMatchObject({ niveau: 3, motif: 'sous-la-ligne-cible', label: 'Niveau 3 - Intensif',
            pattern: 'Difficulté persistante', defi: 'La lecture', noteAffichee: true, noteProvisoire: true,
            description: 'Note du cours à ce jour sous le seuil minimal de réussite, avec une difficulté persistante sur une cible essentielle : La lecture.' });
    });
    it('aucune cible cochée : toutes comptent, et le mot « essentielle » ne s’écrit pas (R9)', () => {
        const r = lire([...suite(0, '1', '1'), ...suite(1, '1', '1'), ...suite(2, '1')]);
        expect(r.niveau).toBe(3);
        expect(r.description).toBe('Note du cours à ce jour sous le seuil minimal de réussite, avec une difficulté persistante sur des cibles : La lecture, Le plan.');
    });
    it('niveau 2 : la même difficulté sur une cible qui n’est pas essentielle, et elle est nommée', () => {
        expect(lire([...suite(0, '1', '1'), ...BASSE], { essentielles: [4] })).toMatchObject({ niveau: 2, motif: 'sous-la-ligne', pattern: 'Difficulté persistante',
            description: 'Note du cours à ce jour sous le seuil minimal de réussite. La lecture : les deux derniers niveaux sous ce seuil.' });
    });
    it('niveau 2 : note sous le seuil, aucune persistance ; jamais « Stable », la cible la plus basse est nommée', () => {
        expect(lire([...suite(0, '2'), ...BASSE])).toMatchObject({ niveau: 2, motif: 'sous-la-ligne', pattern: 'Difficulté émergente', defi: 'La rédaction' });   // à égalité, l'ordre de « Forces et défis »
    });
    it('niveau 2 : persistante, note au-dessus du seuil (R4)', () => {
        expect(lire([...suite(0, '3', '1', '1'), ...HAUTE])).toMatchObject({ niveau: 2, motif: 'persistante',
            description: 'Note du cours à ce jour au seuil minimal de réussite ou au-dessus. La lecture : deux des trois derniers niveaux sous ce seuil.' });
    });
    it('niveau 2 : persistante, avant la note (R5)', () => {
        expect(lire(suite(0, '1', '1', '1'))).toMatchObject({ niveau: 2, motif: 'persistante-avant-la-note', noteAffichee: false,
            description: 'La lecture : les trois derniers niveaux sous le seuil minimal de réussite. La note se lit à partir de trois cibles évaluées.' });
    });
    it('niveau 1 : note au seuil ou au-dessus, rien de persistant', () => {
        expect(lire([...suite(0, '3'), ...HAUTE])).toMatchObject({ niveau: 1, motif: 'au-dessus-de-la-ligne', pattern: 'Stable', defi: 'Aucun' });
        expect(lire([...suite(0, '1'), ...HAUTE])).toMatchObject({ niveau: 1, pattern: 'Défi spécifique', defi: 'La lecture' });
    });
    it('en attente : des niveaux, moins de trois cibles (R6) ; sans rien (R7)', () => {
        expect(lire([...suite(0, '1'), ...suite(1, '1')])).toMatchObject({ niveau: 0, motif: 'en-attente', pattern: 'Données insuffisantes',
            description: 'La RàI lit la note à partir de trois cibles évaluées : 2 sur 3.' });
        expect(lire([], { copies: [] })).toMatchObject({ niveau: 0, label: 'En attente', description: 'Aucun niveau inscrit aux cibles.' });
    });
});

describe('3 · la note lue', () => {
    it('provisoire à trois cibles ; toutes, dans un ensemble de deux ou d’une', () => {
        expect(lire([...suite(0, '1'), ...suite(1, '1'), ...suite(2, '1')])).toMatchObject({ niveau: 2, noteProvisoire: true });
        const deux = cinq().slice(0, 2);
        expect(lire(suite(0, '1'), { cibles: deux }).description).toBe('La RàI lit la note à partir de deux cibles évaluées : 1 sur 2.');
        expect(lire([...suite(0, '1'), ...suite(1, '1')], { cibles: deux })).toMatchObject({ niveau: 2, noteProvisoire: false });
        expect(lire(suite(0, '4'), { cibles: cinq().slice(0, 1) })).toMatchObject({ niveau: 1 });
    });
    it('le seuil est celui de l’échelle de la pratique ; sans seuil, la note de passage', () => {
        const cinquante = [...suite(0, '2'), ...suite(1, '2'), ...suite(2, '2')];   // note : 50 %
        const sansSeuil = Object.assign(clone(ECHELLE), { seuilSuffisance: undefined, seuilMaitrise: undefined });
        expect(lire(cinquante, { copies: [] }).niveau).toBe(1);
        expect(lire(cinquante, { copies: [], echelle: sansSeuil })).toMatchObject({ niveau: 2, pattern: 'Difficulté émergente', defi: 'La lecture' });
        const b = juger(cinquante, { copies: [] });
        expect([b.win.reperesDeLaRai().suffisance, b.win.reperesPerformance().suffisance, b.win.ceQueTesSeuilsDonnent().ligne]).toEqual([37.5, null, 37.5]);
    });
    it('« Notes finales » : une cible sans donnée vaut 0, la note se lit tout de suite', () => {
        expect(lire(suite(0, '4'), { configuration: { notesFinales: true } })).toMatchObject({ niveau: 2, noteProvisoire: false });
    });
    it('S7 : le second seuil, allumé, plafonne la note que la RàI lit', () => {
        const cibles = cinq().slice(0, 3); cibles[0].terminale = true;
        const doubleSeuil = { actif: true, seuil: 60, plafond: 30 };
        const niveaux = [...suite(0, '2'), ...suite(1, '4'), ...suite(2, '4')];
        expect(lire(niveaux, { cibles }).niveau).toBe(1);
        expect(lire(niveaux, { cibles, configuration: { doubleSeuil } }).niveau).toBe(2);
    });
    it('S4 : une copie évaluée par grille n’y entre pas', () => {
        expect(lire([], { copies: [copie(ALICE, 1), copie(BOREAL, 1, 20)] })).toMatchObject({ niveau: 0, description: 'Aucun niveau inscrit aux cibles.' });
    });
    it('une note non calculable dit pourquoi', () => {
        const cibles = cinq(); cibles[1].poids = 0;
        expect(lire(suite(0, '3'), { cibles }).description).toContain('n’a pas de poids plus grand que zéro');
    });
});

describe('4 · la difficulté persistante se lit dans l’historique', () => {
    const persiste = (inscriptions, options) => lire(inscriptions, options).pattern === 'Difficulté persistante';
    it('deux des trois derniers, à deux dates ; deux suffisent (S3) ; un seul, non', () => {
        expect([['1', '1', '3'], ['1', '3', '1'], ['1', '1'], ['1'], ['1', '3', '3'], ['1', '1', '3', '3']].map((n) => persiste(suite(0, ...n)))).toEqual([true, true, true, false, false, false]);
    });
    it('au seuil n’est pas sous le seuil', () => { expect(persiste(suite(0, '2', '2'))).toBe(false); });
    it('un niveau dont la valeur est exactement le seuil n’est pas sous le seuil', () => {
        const echelle = clone(ECHELLE);
        echelle.niveaux.find((n) => n.code === '2').min = 50;      // sa valeur est 50 aussi
        expect(lire(suite(0, '2', '2'), { echelle }).pattern).not.toBe('Difficulté persistante');
    });
    it('S2 : deux niveaux le même jour ne font pas deux dates', () => {
        const jour = { date: '2026-03-01' };
        expect(persiste([I(BOREAL, 'c0', '1', jour), I(BOREAL, 'c0', '1', jour)])).toBe(false);
    });
    it('S1 : une observation ou une conversation compte ; une remarque, une inscription annulée, « sans donnée », un autre ensemble, non', () => {
        const [a, b] = suite(0, '1', '1');
        expect(persiste([a, Object.assign({}, b, { origine: 'observation', productionId: null })])).toBe(true);
        expect(persiste([a, b, annuler(b)])).toBe(false);
        for (const extra of [{ niveau: null }, { niveau: '0' }, { ensembleId: 'AUTRE' }]) expect(persiste([a, Object.assign({}, b, extra)])).toBe(false);
    });
    it('avec la règle « le meilleur niveau », une baisse récente se voit', () => {
        const r = lire([...suite(0, '4', '1', '1'), ...suite(1, '4'), ...suite(2, '4')]);
        expect([r.niveau, r.defi]).toEqual([2, 'La lecture']);
    });
    it('une cible essentielle passe devant, dans la phrase et dans le défi', () => {
        expect(lire([...suite(0, '1', '1'), ...suite(3, '1', '1')], { essentielles: [3] })).toMatchObject({ defi: 'La révision' });
    });
});

describe('5 · la non-participation et les autres lecteurs', () => {
    it('ni production évaluée ni niveau inscrit (R8) ; une trace d’une autre personne ne l’en sort pas', () => {
        expect(lire([I(CHLOE, 'c0', '3')])).toMatchObject({ niveau: 3, motif: 'non-participation',
            description: 'Présent·e en classe, mais aucune production remise et aucun niveau inscrit aux cibles.' });
    });
    it('un niveau tiré d’une production rend le groupe jugeable, comme une copie ; une observation, non', () => {
        const possible = (extra) => juger([I(CHLOE, 'c0', '3', extra)], { copies: [] }).win.depistagePeutJugerLaNonParticipation().possible;
        expect([possible({}), possible({ origine: 'observation', productionId: null }), possible({ productionId: 'ailleurs' })]).toEqual([true, false, false]);
        const b = juger([I(CHLOE, 'c0', '3')], { copies: [] });
        expect([b.win.determinerNiveauRaiPedagogique(BOREAL).motif, b.alerte(BOREAL)]).toEqual(['non-participation', 1]);
    });
    it('la cible d’intervention : le palier et le nom de la carte, dans chaque cas', () => {
        for (const [niveaux, cible] of [
            [[...suite(0, '1', '1'), ...suite(1, '1'), ...suite(2, '1')], 'Difficulté persistante — La lecture'],
            [[...suite(0, '4'), ...suite(1, '4'), ...suite(2, '4')], 'Stable'], [suite(0, '4'), 'En attente'], [[], 'Non-participation']]) {
            const b = juger(niveaux);
            const carte = b.win.determinerNiveauRaiPedagogique(BOREAL);
            expect(b.win.determinerCibleIntervention(BOREAL)).toMatchObject({ cible, niveau: carte.niveau, pattern: carte.pattern });
        }
    });
    it('des niveaux inscrits, sans présence ni production : la carte paraît, elle n’est plus « En attente de données »', () => {
        const b = juger(suite(0, '1', '1').map((i) => Object.assign(i, { origine: 'observation', productionId: null })), { copies: [], productions: [] });
        expect(b.win.aucuneDonneeDeSuivi(BOREAL, { A: null, C: null, P: 0 })).toBe(false);
        expect(b.win.aucuneDonneeDeSuivi(CHLOE, { A: null, C: null, P: 0 })).toBe(true);
    });
    it('le réglage des seuils : la source nommée, et la sensibilité suit le seuil simulé', () => {
        const b = juger([...suite(0, '1', '1'), ...suite(1, '1'), ...suite(2, '1')]);
        expect(b.win.ceQueTesSeuilsDonnent().sources[3]).toMatchObject({ 'sous-la-ligne-cible': 1 });
        expect(b.win.determinerNiveauRaiPedagogique(BOREAL, 20)).toMatchObject({ niveau: 1 });
    });
    it('la carte écrit la note provisoire comme telle, et échappe le nom d’une cible', () => {
        const cibles = cinq(); cibles[0].etiquette = 'Lire <b>vite</b>';
        const b = juger([...suite(0, '1', '1'), ...suite(1, '1'), ...suite(2, '1')], { cibles });
        b.win.TableauCibles = { phraseProvisoire: (n) => `Provisoire : ${n.provisoire.note} % sur ${n.provisoire.evaluees} cibles de ${n.provisoire.total}` };
        const html = b.interne.genererSectionAccompagnement(BOREAL);
        expect(html).not.toContain('<b>vite');
        expect(texte(html)).toContain('Provisoire : 25 % sur 3 cibles de 5');
    });
});

describe('6 · les autres familles ne lisent rien des cibles', () => {
    it.each(['standards', 'sommative'])('%s : la même carte, avec ou sans inscriptions', (type) => {
        const carte = (inscriptions, da) => banc(type, { cibles: cinq([0]), inscriptions, copies: [copie(ALICE, 1), copie(BOREAL, 1, 40)] }).win.determinerNiveauRaiPedagogique(da);
        for (const da of [ALICE, BOREAL, CHLOE]) expect(carte([...suite(0, '1', '1'), I(CHLOE, 'c0', '1')], da)).toEqual(carte([], da));
    });
});
