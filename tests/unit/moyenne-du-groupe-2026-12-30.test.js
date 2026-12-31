/**
 * LA MOYENNE DU GROUPE ET LA PROGRESSION REPLIÉE (30 déc. 2026, dépistage lot 5, #1423).
 * Consigne : plans de travail/CONSIGNE-2026-12-29-lot-5-moyenne-du-groupe.md. Données fictives.
 */
import { describe, it, expect } from 'vitest';
import { ALICE, BOREAL, CHLOE, I, prod, copie, banc, texte } from './_helpers/banc-profil-familles.js';

/** Le banc, la case à l'état voulu. */
function monter(type, options = {}, prefs = {}) {
    const lire = (nom) => (nom in prefs ? prefs[nom] : nom === 'afficherMoyenneDuGroupe' ? true : undefined);
    return banc(type, Object.assign({}, options, { globaux: Object.assign({ obtenirPreference: lire, noteDiffereeActive: () => prefs.noteDifferee === true }, options.globaux) }));
}
const moyennes = (b) => Object.fromEntries(Array.from(b.win.MoyenneDuGroupe.parTravail(), ([id, v]) => [id, Math.round(v * 10) / 10]));
const productions = (b, da) => texte(b.interne.genererSectionProductions(da));
const accompagnement = (b, da) => texte(b.interne.genererSectionAccompagnement(da));
const statut = (b, da, s) => { b.store.test_groupeEtudiants.find((e) => e.da === da).statut = s; };

describe('1 · la moyenne par travail', () => {
    const deux = [copie(ALICE, 1, 80), copie(BOREAL, 1, 61)];
    for (const type of ['sommative', 'standards', 'cibles']) {
        it(type + ' : la case éteinte, rien ; allumée, sous la note et à côté de « Non remis »', () => {
            const eteint = monter(type, { copies: deux }, { afficherMoyenneDuGroupe: false });
            expect(moyennes(eteint)).toEqual({});
            const allume = monter(type, { copies: deux });
            for (const da of [ALICE, CHLOE]) {
                expect(eteint.interne.genererSectionProductions(da)).not.toContain('groupe :');
                const html = allume.interne.genererSectionProductions(da);
                expect(texte(html).match(/groupe : 70,5 %/g)).toHaveLength(1);
                // Rien d'autre ne bouge, au caractère près.
                expect(html.replace(/<div class="u-texte-petit u-texte-gris">groupe : [^<]*<\/div>/g, '')).toBe(eteint.interne.genererSectionProductions(da));
            }
            expect(productions(allume, CHLOE)).toMatch(/Non remis groupe : 70,5 %/);
        });
    }
    it('au moins la moitié des élèves actifs : deux sur quatre oui, une sur trois non', () => {
        expect(moyennes(monter('sommative', { copies: [copie(ALICE, 1, 80)] }))).toEqual({});
        const quatre = monter('sommative', { copies: deux });
        quatre.store.test_groupeEtudiants.push(Object.assign({}, quatre.store.test_groupeEtudiants[0], { da: '2000004' }));
        expect(moyennes(quatre)).toEqual({ P1: 70.5 });
        quatre.store.test_groupeEtudiants.push(Object.assign({}, quatre.store.test_groupeEtudiants[0], { da: '2000005' }));
        expect(moyennes(quatre)).toEqual({});
    });
    it('un élève exclu ne compte ni dans la moyenne ni dans la moitié', () => {
        const b = monter('sommative', { copies: [...deux, copie(CHLOE, 1, 10)] });
        expect(moyennes(b)).toEqual({ P1: 50.3 });
        statut(b, CHLOE, 'abandon');
        expect(moyennes(b)).toEqual({ P1: 70.5 });
        const seule = monter('sommative', { copies: [copie(ALICE, 1, 80)] });
        statut(seule, CHLOE, 'abandon');
        expect(moyennes(seule)).toEqual({ P1: 80 });
    });
    it('ni brouillon, ni non recevable, ni non remis ; la reprise à la place de l’original', () => {
        const avec = (extra, note = 0) => moyennes(monter('sommative', { copies: [...deux, copie(CHLOE, 1, note, extra)] }));
        expect(avec({ verrouillee: false }, 20)).toEqual({ P1: 70.5 });
        expect(avec({ statutIntegrite: 'plagiat' })).toEqual({ P1: 70.5 });
        expect(avec({ statutRemise: 'non-remis' })).toEqual({ P1: 70.5 });
        const reprise = [copie(ALICE, 1, 80), copie(BOREAL, 1, 40, { remplaceeParId: 'R1' }), copie(BOREAL, 1, 90, { id: 'R1', repriseDeId: `E-${BOREAL}-1` })];
        expect(moyennes(monter('sommative', { copies: reprise }))).toEqual({ P1: 85 });
    });
    it('un travail diagnostique n’a pas de moyenne ; un niveau inscrit aux cibles non plus', () => {
        const b = monter('sommative', { copies: deux });
        b.win.ProductionDiagnostique.filtrerEvaluations = () => [];
        expect(moyennes(b)).toEqual({});
        expect(moyennes(monter('cibles', { copies: [], inscriptions: [ALICE, BOREAL].map((da) => I(da, 'cib-a', '3')) }))).toEqual({});
    });
    it('« note différée » : aucune moyenne par travail', () => {
        expect(moyennes(monter('sommative', { copies: deux }, { noteDifferee: true }))).toEqual({});
    });
});

describe('2 · la moyenne générale, dans le contexte d’apprentissage', () => {
    const copies = [copie(ALICE, 1, 81), copie(BOREAL, 1, 60), copie(BOREAL, 2, 52)];
    const enTete = (b) => { b.win.afficherListeEtudiantsConsultation(); return b.document.getElementById('moy-p').textContent.replace('moy=', ''); };
    const ligne = (b, da) => (accompagnement(b, da).match(/Performance \(P\) : \S+ % · groupe : (\S+ %)/) || [])[1];
    for (const type of ['sommative', 'standards']) {
        it(type + ' : égale à l’en-tête de la liste, qu’elle ait été ouverte, filtrée ou non', () => {
            const b = monter(type, { copies });
            const avant = ligne(b, ALICE);
            expect(avant).toBeTruthy();
            expect(avant).toBe(enTete(b).replace(/\s/g, ' '));
            b.document.getElementById('recherche-nom-liste').value = 'zzz';
            b.win.afficherListeEtudiantsConsultation();
            expect(ligne(b, ALICE)).toBe(avant);
            statut(b, BOREAL, 'abandon');
            b.win.calculerEtStockerIndicesCP();
            expect(ligne(b, ALICE)).toBe('81 %');
        });
    }
    it('« Par standards » : la note tirée des cibles ; sans note, pas de ligne', () => {
        const inscriptions = [I(ALICE, 'cib-a', '4'), I(ALICE, 'cib-b', '3'), I(BOREAL, 'cib-a', '1'), I(BOREAL, 'cib-b', '3'), I(CHLOE, 'cib-a', '3')];
        const b = monter('cibles', { copies: [], inscriptions });
        expect(accompagnement(b, ALICE)).toContain('Performance (P) : 87,5 % · groupe : 69 %');
        expect(accompagnement(b, CHLOE)).not.toContain('groupe :');
    });
    it('éteinte : rien ; élève sans note : pas de ligne ; note différée : la ligne reste', () => {
        expect(accompagnement(monter('sommative', { copies }, { afficherMoyenneDuGroupe: false }), ALICE)).not.toContain('groupe :');
        expect(accompagnement(monter('sommative', { copies }), CHLOE)).not.toContain('groupe :');
        expect(ligne(monter('sommative', { copies }, { noteDifferee: true }), ALICE)).toBeTruthy();
    });
    it('un contexte seulement : la case ne change ni la RàI, ni la qualification, ni les constats', () => {
        const lire = (oui) => { const b = monter('sommative', { copies }, { afficherMoyenneDuGroupe: oui });
            return JSON.stringify([ALICE, BOREAL, CHLOE].map((da) => [b.win.determinerNiveauRaiPedagogique(da), b.win.determinerAlerteContextuelle(da), b.win.Constats.lire(da), b.indices(da)])); };
        expect(lire(true)).toBe(lire(false));
    });
});

describe('3 · « Progression temporelle ACP » au bas d’« Engagement ACP »', () => {
    it('fermée au départ, avec un bouton ; ↻ #1424 : sa case est retirée, un ancien « éteint » ne la cache plus ; elle disparaît avec l’onglet', () => {
        const html = monter('sommative').interne._progressionRepliee(ALICE);
        expect(html).toMatch(/<button type="button" class="section-collapsible-header"[^>]*aria-expanded="false">/);
        expect(html).toMatch(/id="content-progression-acp" hidden>/);
        expect(texte(html)).toContain('Progression temporelle ACP');
        expect(monter('sommative', {}, { afficherGraphiques: false }).interne._progressionRepliee(ALICE)).toBe(html);
        expect(monter('sommative', {}, { depistageAcp: false }).interne._progressionRepliee(ALICE)).toBe('');
    });
    it('plus d’onglet à part ; « Engagement ACP » la rend à la fin', () => {
        const b = monter('sommative');
        const visibles = Array.from(b.interne._sectionsProfilVisibles(b.interne._lirePrefsProfil()));
        expect(visibles.map((d) => d.id)).not.toContain('progression');
        expect(visibles.find((d) => d.id === 'mobilisation').contenu(ALICE).endsWith(b.interne._progressionRepliee(ALICE))).toBe(true);
    });
});
