/**
 * BANC (30 déc. 2026, #1420) — LE PROFIL SELON LA FAMILLE DE PRATIQUE (dépistage, lot 2).
 *
 * Rapport : plans de travail/RAPPORT-2026-12-30-profil-selon-la-famille.md. Données fictives, modules réels.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RACINE } from './_helpers/bac-suivi.js';
import { ALICE, BOREAL, CHLOE, PRATIQUES, I, annuler, copie, prod, banc, texte } from './_helpers/banc-profil-familles.js';

const toutVrai = new Proxy({}, { get: () => true });
const ids = (b, prefs = toutVrai) => Array.from(b.interne._sectionsProfilVisibles(prefs), (d) => d.id);
const DE_LA_TABLE = ['productions', 'jugement', 'cibles', 'mobilisation', 'progression', 'performance', 'traces', 'accompagnement', 'travaux', 'rapport'];
const REPRISES = { configuration: { jetons: { actif: true, reprise: { nombre: 2 } } }, globaux: { configJetonsDeclareeDeLaPratique: (p) => (p.configuration || {}).jetons || null } };

describe('1 · l\'ordre des onglets et l\'onglet ouvert', () => {
    const HYBRIDE = ['productions', 'performance', 'jugement', 'cibles', 'mobilisation', 'progression', 'traces', 'accompagnement', 'travaux', 'rapport'];
    it.each([
        ['cumulative : l\'ordre de la table', 'sommative', {}, DE_LA_TABLE],
        ['hybride : Productions, puis Développement des habiletés', 'standards', {}, HYBRIDE],
        ['une cumulative dont les jetons offrent une reprise est hybride à l\'écran', 'sommative', REPRISES, HYBRIDE],
        ['« Par standards » : Cibles, Développement, Traces, Productions', 'cibles', {},
            ['cibles', 'performance', 'traces', 'productions', 'jugement', 'mobilisation', 'progression', 'accompagnement', 'travaux', 'rapport']]
    ])('%s', (_, type, options, ordre) => {
        const b = banc(type, options);
        expect(ids(b)).toEqual(ordre);
        expect(b.interne._resoudreSectionProfil(null, toutVrai).id).toBe(ordre[0]);
    });
    it('aucun onglet perdu ni ajouté ; une préférence en cache un, les autres gardent leur rang', () => {
        const b = banc('cibles');
        expect(ids(b).slice().sort()).toEqual(DE_LA_TABLE.slice().sort());
        const sansPreference = Array.from(b.interne._sectionsProfilVisibles(toutVrai)).find((d) => d.id === 'performance').pref;
        const prefs = new Proxy({}, { get: (o, k) => k !== sansPreference });
        expect(ids(b, prefs).slice(0, 3)).toEqual(['cibles', 'traces', 'productions']);
    });
    it('la section cliquée reste ; celle qui n\'existe pas ici retombe sur la première de la famille', () => {
        const cib = banc('cibles');
        expect(cib.interne._resoudreSectionProfil('rapport', toutVrai).id).toBe('rapport');
        expect(cib.interne._resoudreSectionProfil('disparue', toutVrai).id).toBe('cibles');
        expect(banc('standards').interne._resoudreSectionProfil('disparue', toutVrai).id).toBe('productions');
    });
});

describe('2 · « Forces et défis », puis « Évolution »', () => {
    const rendre = (stock) => {
        const b = banc('standards');
        Object.assign(b.store, stock);
        // eslint-disable-next-line no-new-func
        new Function('window', 'db', 'document', 'echapperHtml', 'setTimeout', readFileSync(path.join(RACINE, 'js/profil-etudiant-diagnostics.js'), 'utf8'))(
            b.win, { getSync: (k, d) => (k in b.store ? b.store[k] : d), setSync: (k, v) => { b.store[k] = v; } },
            { querySelector: () => ({ querySelectorAll: () => [] }) }, (t) => t, () => 0);
        return { b, html: () => b.win.genererOngletsDeveloppement(ALICE, { criteres: 'EVOLUTION', forcesDefis: 'FORCES' }) };
    };
    const lire = (html) => ({ libelles: ['Forces et défis', 'Évolution', 'Critères'].filter((l) => html.includes(l)).sort((x, y) => html.indexOf(x) - html.indexOf(y)),
        cache: /hidden[^>]*>\s*FORCES/.test(html) ? 'forces-defis' : (/hidden[^>]*>\s*EVOLUTION/.test(html) ? 'criteres' : null) });
    it('« Forces et défis » est le premier et s\'ouvre d\'office ; le mot « Critères » n\'est plus un onglet', () => {
        expect(lire(rendre({}).html())).toEqual({ libelles: ['Forces et défis', 'Évolution'], cache: 'criteres' });
    });
    it('S3 : le choix d\'avant ce lot est oublié une fois ; le choix suivant est gardé', () => {
        const { b, html } = rendre({ profilOngletDeveloppementActif: 'criteres' });
        expect(lire(html()).cache).toBe('criteres');
        b.win.changerOngletDeveloppement('criteres', ALICE);
        expect(lire(html()).cache).toBe('forces-defis');
    });
});

describe('3 · « Évolution » se trace à partir de trois valeurs', () => {
    const crit = (nom, niveau, extra) => Object.assign({ critereId: nom, critereNom: nom, niveauSelectionne: niveau }, extra || {});
    const evals = (...criteres) => criteres.map((c, i) => copie(ALICE, i + 1, 80, { grilleId: 'G1', criteres: c }));
    const lire = (type, options) => {
        const b = banc(type, { productions: [1, 2, 3, 4].map((i) => prod(i)), ...options, globaux: { genererBandeauContexteProfil: () => '', ...(options.globaux || {}) } });
        const chart = [];
        b.win.creerGraphiqueCriteres = (...a) => chart.push(a);
        const donnees = b.win.obtenirDonneesCriteres(ALICE);
        const html = b.interne._genererGraphiqueCriteresHTML(ALICE);
        b.avancer(1000);
        return { b, donnees, html, dit: texte(html), appels: chart.length };
    };
    const enAttente = (r, regle, comptes) => {
        expect(r.dit).toContain(regle);
        expect(r.dit).toContain(comptes);
        expect(r.html).not.toContain('<canvas');
        expect(r.appels).toBe(0);
    };
    const P1 = 'L’évolution se trace à partir de trois évaluations d’un même critère ou objectif.';
    const P1b = 'L’évolution se trace à partir de trois niveaux inscrits à une même cible.';

    it('deux évaluations : la règle et le compte, aucun graphique', () => {
        enAttente(lire('standards', { copies: evals([crit('Structure', '2'), crit('Style', '3')], [crit('Structure', '3')]) }), P1, 'Structure : 2 sur 3 · Style : 1 sur 3');
    });
    it('trois : le critère se trace ; l\'autre est nommé dessous, hors de la légende', () => {
        const r = lire('standards', { copies: evals([crit('Structure', '2'), crit('Style', '3')], [crit('Structure', '3')], [crit('Structure', '4')]) });
        expect(r.donnees.traces).toEqual(['Structure']);
        expect(r.donnees.criteres.Structure).toEqual([50, 75, 100]);
        expect(r.html.match(/data-critere="/g)).toHaveLength(1);
        expect(r.dit).toMatch(/Critères : Structure .*Style : 1 sur 3/);
        expect(r.html.indexOf('<canvas')).toBeLessThan(r.html.indexOf('data-evolution-comptes'));
        expect(r.appels).toBe(1);
    });
    it('une valeur illisible ou une copie non recevable ne compte pas dans les trois', () => {
        const illisible = lire('standards', { copies: evals([crit('Structure', '2')], [crit('Structure', '3')], [crit('Structure', 'Z')]) });
        enAttente(illisible, P1, 'Structure : 2 sur 3');
        expect(illisible.dit).toContain('1 évaluation sans valeur convertible dans cette échelle');
        const copies = evals([crit('Structure', '2')], [crit('Structure', '3')], [crit('Structure', '3')]);
        copies[2].statutIntegrite = 'plagiat';
        enAttente(lire('sommative', { copies }), P1, 'Structure : 2 sur 3');
    });
    it('un objectif : les critères reliés n\'ont plus leur courbe ; dans une production, le plus bas compte, une fois', () => {
        const lien = { source: 'carte', carteId: 'carte_1', noeudId: 'n1', texte: 'Analyser' };
        const grille = { id: 'G1', nom: 'Grille', criteres: [{ id: 'Thèse', nom: 'Thèse', objectifs: [lien] }, { id: 'Preuve', nom: 'Preuve', objectifs: [lien] }, { id: 'Plan', nom: 'Plan' }] };
        const monte = (n) => {
            const copies = evals([crit('Thèse', '4'), crit('Preuve', '2'), crit('Plan', '3')], [crit('Preuve', '3'), crit('Thèse', '1')], [crit('Thèse', '3')]).slice(0, n);
            const b = banc('standards', { copies, globaux: { genererBandeauContexteProfil: () => '' } });
            b.store.test_grillesTemplates = [grille];
            b.win.planificationDonnees = { lireCartes: () => ({ carte_1: { noeuds: [{ id: 'n1', type: 'competence', titre: 'Analyser' }] } }) };
            return { d: b.win.obtenirDonneesCriteres(ALICE), dit: texte(b.interne._genererGraphiqueCriteresHTML(ALICE)), suivis: b.win.lireObjetSuivi(ALICE).objets.map((o) => o.nom) };
        };
        const trois = monte(3);
        expect(trois.d.criteres).toEqual({ Analyser: [50, 25, 75], Plan: [75, null, null] });
        expect(trois.suivis.slice().sort()).toEqual(Object.keys(trois.d.criteres));   // les mêmes objets que « Forces et défis »
        expect(trois.dit).toMatch(/Critères et objectifs : Analyser .*Plan : 1 sur 3/);
        expect(monte(2).dit).toContain('Analyser : 2 sur 3');   // deux critères dans une production : une valeur, pas deux
    });

    const jour = (j, extra) => ({ date: '2026-03-0' + j, horodatage: `2026-03-0${j}T12:00:00.000Z`, productionId: null, origine: 'observation', ...extra });
    it('« Par standards » : chaque niveau inscrit, dans l\'ordre, avec sa date et son origine ; une baisse se voit', () => {
        const inscriptions = [I(ALICE, 'cib-a', '1', jour(5)), I(ALICE, 'cib-a', '3', jour(1, { origine: 'production', productionId: 'P1' })), I(ALICE, 'cib-a', '4', jour(3, { origine: 'conversation' })),
            I(ALICE, 'cib-b', '2', jour(1, { origine: 'production', productionId: 'P1' })), I(BOREAL, 'cib-a', '1', jour(2))];
        const r = lire('cibles', { copies: [copie(ALICE, 1)], inscriptions });
        expect(r.donnees.criteres['La lecture analytique']).toEqual([75, 100, 25]);
        expect(r.donnees.labels.map((l) => Array.from(l))).toEqual([['1er mars', 'production'], ['3 mars', 'conversation'], ['5 mars', 'observation']]);
        expect(r.donnees.traces).toEqual(['La lecture analytique']);
        expect(r.dit).toMatch(/Cibles : La lecture analytique .*La structure : 1 sur 3/);
        expect(r.appels).toBe(1);
    });
    it('deux niveaux le même jour, de la même origine, comptent pour deux', () => {
        const r = lire('cibles', { inscriptions: [1, 1, 2].map((j, i) => I(ALICE, 'cib-a', String(i + 1), jour(j, { horodatage: `2026-03-0${j}T1${i}:00:00.000Z` }))) });
        expect(r.donnees.criteres['La lecture analytique']).toEqual([25, 50, 75]);
    });
    it.each([
        ['annulée', (i) => { const x = i({}); return [x, annuler(x)]; }],
        ['sans niveau (une remarque)', (i) => [i({ niveau: null })]],
        ['au niveau « sans donnée »', (i) => [i({ niveau: '0' })]]
    ])('une inscription %s ne compte pas dans les trois', (_, faire) => {
        const inscriptions = [I(ALICE, 'cib-a', '1', jour(1)), I(ALICE, 'cib-a', '2', jour(2)), ...faire((x) => I(ALICE, 'cib-a', '3', { ...jour(3), ...x }))];
        enAttente(lire('cibles', { inscriptions }), P1b, 'La lecture analytique : 2 sur 3 · La structure : 0 sur 3');
    });
    it('sans évaluation ni cible, les textes du lot 1 restent', () => {
        expect(lire('standards', { copies: [] }).dit).toContain('dans la note du cours');
        const sansCible = banc('cibles', { copies: [] });
        sansCible.store.test_ensemblesCibles[0].cibles = [];
        expect(texte(sansCible.interne._genererGraphiqueCriteresHTML(ALICE))).toContain('quand la pratique du groupe a des cibles');
    });
});

describe('4 · la carte « Contexte d\'apprentissage » décrit, elle ne suggère rien', () => {
    it('les quatre paliers : aucune phrase d\'action, la qualification reste', () => {
        const { win } = banc('standards');
        for (const [A, C] of [[1, 1], [0.8, 0.8], [0.7, 0.7], [0.2, 0.2]]) {
            const q = win.qualifierContexteApprentissage(A, C);
            expect(Object.keys(q).sort()).toEqual(['A', 'C', 'badgeClasse', 'label', 'niveau']);
            expect(JSON.stringify(q)).not.toMatch(/pourrai|À la lumière/);
        }
    });
    it('ce qui manque pour qualifier se lit encore', () => {
        const b = banc('standards', { copies: [] });
        const alerte = b.win.determinerAlerteContextuelle(ALICE);
        expect(b.interne._ligneCeQuiManqueAuContexte(alerte)).toMatch(/après les premières remises/);
        expect(b.interne._ligneCeQuiManqueAuContexte({})).toBe('');
        expect(texte(b.interne.genererSectionAccompagnement(ALICE))).toMatch(/après les premières remises/);
    });
});

describe('6 · les mots de la sélection', () => {
    const PF = { id: 'PF', titre: 'Mon portfolio', type: 'portfolio', ponderation: 0 };
    const TERME = { production: { genreTermeProduction: () => 'f', obtenirTermeProduction: (c, maj) => { const t = c === 'pluriel' ? 'productions' : 'production'; return maj ? 'P' + t.slice(1) : t; },
        accordTermeProduction: (mot, nb) => ({ meilleur: 'meilleure', recent: 'récente', tous: 'toute', retenu: 'retenue', evalue: 'évaluée' }[mot] || mot) + (nb > 1 ? 's' : '') } }.production;
    const rendre = ({ methode = 'meilleurs', n = 2, conteneur = false, extra = {}, productions = [], copies = [1, 2, 3], configuration = {} } = {}) => {
        const b = banc('standards', { globaux: { ...TERME, genererBandeauContexteProfil: () => '' }, copies: copies.map((i) => copie(ALICE, i, 60 + 10 * i)),
            productions: [prod(1, extra), prod(2, extra), prod(3, extra && { ...extra, ponderation: extra.ponderation ? 30 : 10 }), ...(conteneur ? [PF] : []), ...productions],
            configuration: { ...configuration, portfolio: { ...PRATIQUES.standards.portfolio, methodeSelection: methode, nombreARetenir: n } } });
        return { engagement: texte(b.interne.genererSectionMobilisationEngagement(ALICE)), carte: texte(b.interne.genererSectionProductions(ALICE)), note: b.win.calculerDetailsNoteFinale(ALICE) };
    };
    const JARGON = /[Pp]ortfolio|maîtrise de standards|niveau terminal|moyenne complète/;

    it.each([
        ['P4', 'meilleurs', 2, 'Moyenne des 2 meilleures productions', 'Productions retenues (2 meilleures sur 3 évaluées)'],
        ['P5', 'recents', 2, 'Moyenne des 2 productions les plus récentes', 'Productions retenues (2 plus récentes sur 3 évaluées)'],
        ['P6', 'recents-meilleurs', 2, 'Moyenne de 2 productions récentes parmi les meilleures', 'Productions retenues (2 récentes parmi les meilleures sur 3 évaluées)'],
        ['P7', 'tous', 2, 'Moyenne de toutes les productions', 'Productions retenues (3 sur 3 évaluées)'],
        ['une seule', 'meilleurs', 1, 'Meilleure production', 'Productions retenues (1 meilleure sur 3 évaluées)'],
        ['la plus récente', 'recents', 1, 'Production la plus récente', 'Productions retenues (1 plus récente sur 3 évaluées)']
    ])('%s, sans production « Portfolio » au cours', (_, methode, n, phrase, titre) => {
        const r = rendre({ methode, n });
        expect(r.engagement).toContain('• ' + phrase + ' ');
        expect(r.carte).toContain(titre);
        expect(r.carte).toContain('(productions retenues à 100 %)');
        expect(r.engagement + r.carte).not.toMatch(JARGON);
    });
    it('avec une production « Portfolio », le mot reste ; le jargon part', () => {
        const r = rendre({ conteneur: true });
        expect(r.engagement).toContain('Performance du portfolio actuel (moyenne des 2 meilleures productions)');
        expect(r.carte).toContain('Portfolio (2 meilleures sur 3 évaluées)');
        expect(r.engagement + r.carte).not.toMatch(/maîtrise de standards|niveau terminal/);
    });
    it('une terminale à venir : « basée uniquement sur les productions retenues »', () => {
        expect(rendre({ productions: [prod(9, { type: 'terminale', ponderation: 40 })] }).carte)
            .toContain('Basée uniquement sur les productions retenues (évaluation terminale non complétée)');
    });
    it('en points, le calcul pondère : la phrase le dit', () => {
        const r = rendre({ configuration: { inscription: 'points' }, extra: { ponderation: 10 } });
        expect(r.note.portfolio.blocs.selection.repartition).toBe('ponderation');
        expect(r.engagement).toContain('Moyenne pondérée des 2 meilleures productions');
    });
});

describe('7 · « Progression par critère » : pas de titre au-dessus de rien', () => {
    const rendre = (criteres, message) => banc('standards')
        .interne._progressionParCritereHTML(ALICE, criteres, { message }, null);
    it('sans critère : la cause seule, ou rien', () => {
        expect(rendre([], '')).toBe('');
        expect(rendre([], 'Aucune grille <b>')).toContain("Aucune grille &lt;b&gt;");
        expect(rendre([], 'Aucune grille')).not.toContain('Progression par critère');
    });
    it('avec des critères : le titre et une ligne chacun', () => {
        const html = rendre([{ nom: 'Structure', cleNormalisee: 'structure', valeur: 0.8 }], '');
        expect(html).toContain('Progression par critère');
        expect(html.match(/<li>/g)).toHaveLength(1);
    });
});

describe('5 · la complétion en « Par standards » : un niveau tiré d\'une production vaut une évaluation', () => {
    const fraction = (b, da) => { const d = b.win.obtenirDetailsCompletion(da); return d && `${d.remis}/${d.total}`; };
    const tous = (inscriptions, options = {}, type = 'cibles') => { const b = banc(type, { copies: [], inscriptions, ...options }); return [ALICE, BOREAL, CHLOE].map((da) => fraction(b, da)); };
    const RIEN = [null, null, null];

    it('la production entre au dénominateur de tout le groupe, et l\'élève qui a le niveau l\'a remise', () => {
        expect(tous([I(BOREAL, 'cib-a', '3')])).toEqual(['0/1', '1/1', '0/1']);
        expect(tous([I(BOREAL, 'cib-a', '3'), I(BOREAL, 'cib-b', '1'), I(CHLOE, 'cib-a', '2', { productionId: 'P2' })])).toEqual(['0/2', '1/2', '1/2']);
        expect(tous([I(BOREAL, 'cib-a', '3')], { copies: [copie(ALICE, 1), copie(ALICE, 2)] })).toEqual(['2/2', '1/2', '0/2']);
    });
    it('l\'indice rangé suit la fraction', () => {
        expect([ALICE, BOREAL].map((da) => banc('cibles', { copies: [], inscriptions: [I(BOREAL, 'cib-a', '3')] }).indices(da).C)).toEqual([0, 100]);
    });
    it.each([
        ['une observation', (i) => [i({ productionId: null, origine: 'observation' })]],
        ['une conversation', (i) => [i({ productionId: null, origine: 'conversation' })]],
        ['une observation qui porterait une production', (i) => [i({ origine: 'observation' })]],
        ['une remarque sans niveau', (i) => [i({ niveau: null })]],
        ['le niveau « sans donnée »', (i) => [i({ niveau: '0' })]],
        ['un autre ensemble de cibles', (i) => [i({ ensembleId: 'AUTRE' })]],
        ['une inscription annulée', (i) => { const x = i({}); return [x, annuler(x)]; }]
    ])('ne compte pas : %s', (_, faire) => {
        expect(tous(faire((extra) => I(BOREAL, 'cib-a', '3', extra)))).toEqual(RIEN);
    });
    it('une production facultative ou diagnostique reste exclue', () => {
        for (const extra of [{ facultatif: true }, { type: 'diagnostique', diagnostique: true }]) {
            expect(tous([I(BOREAL, 'cib-a', '3')], { productions: [prod(1, extra), prod(2)] })).toEqual(RIEN);
        }
    });
    it('« non remise » ou « non recevable », enregistrée, l\'emporte sur le niveau ; un brouillon, non', () => {
        const avec = (extra) => tous([I(BOREAL, 'cib-a', '3')], { copies: [copie(ALICE, 1), copie(BOREAL, 1, 0, extra)] })[1];
        expect(avec({ statutRemise: 'non-remis' })).toBe('0/1');
        expect(avec({ statutIntegrite: 'plagiat' })).toBe('0/1');
        expect(avec({ statutRemise: 'non-remis', verrouillee: false })).toBe('1/1');
    });
    it('hybride et cumulative : rien ne change, même avec des inscriptions', () => {
        for (const type of ['standards', 'sommative']) {
            const copies = [copie(ALICE, 1)];
            expect(tous([I(BOREAL, 'cib-a', '3')], { copies }, type)).toEqual(tous([], { copies }, type));
        }
    });
    it('« Niveau inscrit », dans Productions, nomme les mêmes productions que la complétion', () => {
        const b = banc('cibles', { copies: [], inscriptions: [I(BOREAL, 'cib-a', '3'), I(BOREAL, 'cib-b', '2', { productionId: 'P2', origine: 'observation' })] });
        const remises = b.win.obtenirDetailsCompletion(BOREAL).productions.filter((p) => p.remis).map((p) => p.id);
        expect(['P1', 'P2'].filter((p) => b.win.ProfilCibles.niveauInscrit(BOREAL, p))).toEqual(Array.from(remises));
    });
    it('à une date passée : les seules inscriptions datées au plus tard de ce jour', () => {
        const { win } = banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '3', { date: '2026-03-01' }), I(CHLOE, 'cib-a', '3', { date: '2026-03-10' })] });
        const pratique = { config: { configuration: PRATIQUES.cibles } };
        const das = (jour) => Array.from((win.niveauxTiresDesProductions(pratique, jour) || new Map()).get('P1') || []);
        expect([das('2026-02-28'), das('2026-03-01'), das('2026-03-10'), das()]).toEqual([[], [BOREAL], [BOREAL, CHLOE], [BOREAL, CHLOE]]);
        expect(win.niveauxTiresDesProductions({ config: { configuration: PRATIQUES.standards } })).toBe(null);
        // La capture : P1 et P2 dues le 1er et le 2 février, un niveau tiré de P1 inscrit le 1er mars.
        expect(['2026-02-28', '2026-03-01'].map((jour) => win.calculerIndicesHistoriques(BOREAL, jour).C)).toEqual([0, 50]);
    });
});
