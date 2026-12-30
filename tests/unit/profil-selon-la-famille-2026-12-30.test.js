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
