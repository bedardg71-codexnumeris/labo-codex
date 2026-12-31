/**
 * LES CONSTATS (30 déc. 2026, dépistage lot 4, #1422).
 * Consigne : plans de travail/CONSIGNE-2026-12-29-lot-4-constats.md. Données fictives.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { tranche } from './_helpers/tranche.js';
import { clone, ECHELLE, ALICE, BOREAL, CHLOE, prod, copie, I, annuler, banc, texte } from './_helpers/banc-profil-familles.js';

const C = banc('sommative').win.Constats;
const mots = { singulier: 'production', pluriel: 'productions', remis: (n) => (n > 1 ? 'remises' : 'remise'), nonRemis: (n) => (n > 1 ? 'productions non remises' : 'production non remise') };
const res = (...valeurs) => valeurs.map((valeur, i) => ({ date: '2026-02-0' + (i + 1), valeur }));
/** Des séances de deux périodes : le nombre de périodes où l'élève est là. */
const seances = (...presentes) => presentes.map((periodesPresentes, i) => ({ date: '2026-02-0' + (i + 1), periodesSeance: 2, periodesPresentes }));
const DEPART = Object.assign({ resultatsRegardes: 3 }, C.VALEURS_DE_DEPART);   // ↻ #1424 : la fenêtre d'analyse, à part
const calculer = (faits) => C.calculer(Object.assign({ travaux: null, resultats: [], cibles: null, seuils: { reussite: 60, maitrise: 75 }, seances: [], seancesSansTrace: 0, mots }, faits), DEPART);
const tous = (r) => [...r.defis, ...r.forces];
const codes = (faits) => tous(calculer(faits)).map((c) => c.code);
const phrases = (faits, code) => tous(calculer(faits)).filter((c) => c.code === code).flatMap((c) => c.phrases);

describe('1 · chaque constat à sa borne et juste dessous', () => {
    it('aucune donnée : aucun constat', () => { expect(calculer({})).toEqual({ defis: [], forces: [] }); });

    it('D1 et F1 : un travail non remis, zéro ; aucun travail', () => {
        expect(phrases({ travaux: { remis: 9, total: 10 } }, 'D1')).toEqual(['1 production non remise sur 10.']);
        expect(phrases({ travaux: { remis: 8, total: 10 } }, 'D1')).toEqual(['2 productions non remises sur 10.']);
        expect(calculer({ travaux: { remis: 10, total: 10 } })).toMatchObject({ defis: [], forces: [{ code: 'F1', nombre: '10', phrases: ['Les 10 productions sont remises.'] }] });
        expect(phrases({ travaux: { remis: 1, total: 1 } }, 'F1')).toEqual(['1 production remise sur 1.']);
        expect(codes({ travaux: { remis: 0, total: 0 } })).toEqual([]);
    });

    it('D2 : deux des trois derniers sous le seuil, un seul non ; au seuil n’est pas dessous ; seuls les trois derniers comptent', () => {
        expect(phrases({ resultats: res(59.9, 70, 59) }, 'D2')).toEqual(['2 des 3 derniers résultats sous le seuil minimal de réussite.']);
        expect(codes({ resultats: res(59, 60, 62) })).not.toContain('D2');
        expect(codes({ resultats: res(20, 20, 70, 61, 59) })).not.toContain('D2');
    });
    it('F2 : deux des trois derniers au seuil de maîtrise ; sans ce seuil, le constat n’existe pas', () => {
        expect(phrases({ resultats: res(75, 74.9, 76) }, 'F2')).toEqual(['2 des 3 derniers résultats au seuil de maîtrise ou au-dessus.']);
        expect(codes({ resultats: res(74.9, 74, 76) })).not.toContain('F2');
        expect(codes({ resultats: res(90, 90, 90), seuils: { reussite: 60, maitrise: null } })).toEqual([]);
    });
    it('S5 : deux résultats seulement, D2 et F2 peuvent paraître, D3 et F3 non', () => {
        expect(phrases({ resultats: res(50, 40) }, 'D2')).toEqual(['2 des 2 derniers résultats sous le seuil minimal de réussite.']);
        expect(codes({ resultats: res(90, 40) })).toEqual([]);
        expect(codes({ resultats: res(40) })).toEqual([]);
    });

    it('D3 et F3 : cinq points d’écart avec CHACUN des deux précédents, 4,9 non', () => {
        expect(phrases({ resultats: res(78, 75, 62) }, 'D3')).toEqual(['Dernier résultat : 62. Précédents : 75 et 78.']);
        expect(codes({ resultats: res(72, 67.1, 62.1) })).toContain('D3');
        expect(codes({ resultats: res(72, 67, 62.1) })).not.toContain('D3');
        expect(codes({ resultats: res(60, 80, 62) })).not.toContain('D3');
        expect(calculer({ resultats: res(61, 60, 66.5) }).forces).toMatchObject([{ code: 'F3', nombre: '66,5', phrases: ['Dernier résultat : 66,5. Précédents : 60 et 61.'] }]);
        expect(codes({ resultats: res(61.6, 60, 66.5) })).not.toContain('F3');
    });

    it('F5 (#1425) : autant de résultats que la fenêtre, chacun plus haut que le précédent, sans écart minimal ; F3 l’emporte', () => {
        expect(phrases({ resultats: res(52, 55, 58) }, 'F5')).toEqual(['En hausse depuis 3 productions : 52, 55 et 58.']);
        expect(calculer({ resultats: res(80, 52, 55, 55.1) }).forces).toMatchObject([{ code: 'F5', nombre: '55,1' }]);
        expect(codes({ resultats: res(55, 58) })).not.toContain('F5');            // un résultat de moins
        expect(codes({ resultats: res(52, 55, 55) })).not.toContain('F5');        // une égalité
        expect(codes({ resultats: res(55, 52, 58) })).not.toContain('F5');
        expect(codes({ resultats: res(50, 52, 57) })).toEqual(['D2', 'F3']);      // la même hausse, assez grande pour F3
    });
    it('F5 : la fenêtre à 4', () => {
        const a4 = (...v) => tous(C.calculer({ travaux: null, resultats: res(...v), cibles: null, seuils: { reussite: 60, maitrise: 75 }, seances: [], seancesSansTrace: 0, mots },
            Object.assign({}, DEPART, { resultatsRegardes: 4 }))).filter((c) => c.code === 'F5').flatMap((c) => c.phrases);
        expect(a4(61, 63, 65)).toEqual([]);
        expect(a4(64, 63, 65, 67)).toEqual([]);
        expect(a4(61, 63, 65, 67)).toEqual(['En hausse depuis 4 productions : 61, 63, 65 et 67.']);
    });

    it('D4 et F4 : deux absences des cinq dernières séances, une non ; moins de cinq séances : ni l’un ni l’autre', () => {
        expect(phrases({ seances: seances(2, 0, 2, 0, 2) }, 'D4')).toEqual(['Absences à 2 des 5 dernières séances.']);
        expect(codes({ seances: seances(2, 0, 2, 2, 2) })).toEqual([]);
        expect(codes({ seances: seances(0, 0, 2, 2, 2, 2, 2) })).toEqual(['F4']);
        expect(phrases({ seances: seances(2, 2, 2, 2, 2) }, 'F4')).toEqual(['Présence aux 5 dernières séances.']);
        expect(codes({ seances: seances(0, 0, 0, 0) })).toEqual([]);
        expect(codes({ seances: seances(2, 2, 2, 2) })).toEqual([]);
    });
    it('une absence en partie n’est pas une absence, mais elle empêche F4', () => {
        expect(codes({ seances: seances(1, 1, 1, 0, 2) })).toEqual([]);
        expect(codes({ seances: seances(2, 2, 2, 2, 1) })).toEqual([]);
    });

    it('D5 : trois séances, deux non', () => {
        expect(phrases({ seancesSansTrace: 3 }, 'D5')).toEqual(['Aucune trace depuis 3 séances, malgré sa présence.']);
        expect(codes({ seancesSansTrace: 2 })).toEqual([]);
    });
    it('D5, le compte : depuis la dernière trace, présent·e ; muet quand personne du groupe n’a laissé de trace depuis', () => {
        const s = seances(2, 2, 0, 1, 2);      // du 1er au 5 février
        const compter = (traces, groupe) => C.compterSeancesSansTrace(s, traces, groupe, '2026-02-10');
        expect(compter([], ['2026-02-02'])).toBe(4);
        expect(compter(['2026-02-02', '2026-02-01'], ['2026-02-03'])).toBe(2);
        expect(compter([], [])).toBe(0);
        expect(compter([], ['2026-03-01'])).toBe(0);                    // une trace datée de plus tard
        expect(compter(['2026-02-01'], ['2026-02-01'])).toBe(0);   // rien au groupe depuis
    });

    it('l’ordre des constats est celui de la consigne, et les nombres vivent dans un seul objet', () => {
        expect(codes({ travaux: { remis: 1, total: 2 }, resultats: res(58, 57, 40), seances: seances(0, 0, 2, 2, 2), seancesSansTrace: 3 })).toEqual(['D1', 'D2', 'D3', 'D4', 'D5']);
        const v = Object.assign({}, C.VALEURS_DE_DEPART, { ecartEnPoints: 10, absences: 1, seancesRegardees: 3, seancesSansTrace: 6, resultatsConcernes: 3, resultatsRegardes: 4 });
        const faits = { travaux: null, resultats: res(80, 78, 70), cibles: null, seuils: { reussite: 85, maitrise: null }, seances: seances(0, 2, 2), seancesSansTrace: 5, mots };
        expect(tous(C.calculer(faits, v)).map((c) => c.phrases[0])).toEqual(['3 des 3 derniers résultats sous le seuil minimal de réussite.', 'Absence à 1 des 3 dernières séances.']);
    });
});

/* ------------------------------------------------------------------ Le stockage, dans les trois familles */

const jours = (n) => Array.from({ length: n }, (_, i) => `2026-03-${String(i + 2).padStart(2, '0')}`);
/** Des séances de deux périodes aux dates données ; `presences` : par élève, les périodes de chaque séance (null : pas saisie). */
function avecSeances(type, options, presences) {
    const dates = jours(Math.max(...Object.values(presences).map((l) => l.length)));
    const b = banc(type, Object.assign({}, options, { globaux: Object.assign({ obtenirNombrePeriodesSeance: () => 2 }, options.globaux) }));
    b.store.test_seancesCompletes = Object.fromEntries(dates.map((d) => [d, [{ nombrePeriodes: 2 }]]));
    b.store.test_presences = Object.entries(presences).flatMap(([da, liste]) => liste.map((p, i) => (p === null ? null : { da, date: dates[i], periodesPresentes: p, coursId: 'GC1' })).filter(Boolean));
    return b;
}
const lus = (b, da) => tous(b.win.Constats.lire(da)).map((c) => c.code + ' ' + c.nombre);
const cinq = [1, 2, 3, 4, 5].map((i) => prod(i));

describe('2 · ce qui est lu', () => {
    for (const type of ['sommative', 'standards']) {
        it(type + ' : non remis, brouillon, diagnostique, facultative, reprise', () => {
            const copies = [1, 2, 3, 4].map((i) => copie(ALICE, i, 80)).concat([copie(BOREAL, 1, 80), copie(BOREAL, 2, 50), copie(BOREAL, 3, 40, { verrouillee: false }), copie(BOREAL, 4, 0, { statutRemise: 'non-remis' })]);
            const lire = (extra = {}, da = BOREAL) => lus(banc(type, { productions: cinq, copies, ...extra }), da);
            expect(lire().some((c) => /^D[1]/.test(c))).toBe(true);
            expect(lire().some((c) => /^(D2|D3|F2|F3)/.test(c))).toBe(false);              // deux résultats : 80 et 50 ; ni brouillon ni non remis
            // Le brouillon enregistré : deux des trois derniers sous le seuil, et le dernier plus bas que les deux autres.
            const enregistre = copies.map((c) => (c.id === `E-${BOREAL}-3` ? { ...c, verrouillee: true } : c));
            expect(lire({ copies: enregistre })).toEqual(expect.arrayContaining(['D3 40']));
            // La production facultative n'est pas un travail dû.
            const nb = (l) => Number((l.find((c) => c.startsWith('D1')) || 'D1 0').slice(3));
            expect(nb(lire({ productions: cinq.map((p) => (p.id === 'P4' ? { ...p, facultatif: true } : p)) }))).toBe(nb(lire()) - 1);
        });
        it(type + ' : une reprise remplace l’original, à sa date', () => {
            const base = [copie(BOREAL, 1, 80), copie(BOREAL, 2, 78), copie(BOREAL, 3, 70)];
            expect(lus(banc(type, { productions: cinq, copies: base }), BOREAL)).toContain('D3 70');
            const reprise = [copie(BOREAL, 1, 80, { remplaceeParId: 'R1' }), ...base.slice(1), copie(BOREAL, 1, 90, { id: 'R1', dateEvaluation: '2026-04-01T12:00:00.000Z' })];
            expect(lus(banc(type, { productions: cinq, copies: reprise }), BOREAL)).toContain('F3 90');
        });
    }

    it('les résultats se lisent par date d’évaluation, quel que soit l’ordre d’enregistrement', () => {
        const suite = [copie(BOREAL, 1, 80), copie(BOREAL, 2, 78), copie(BOREAL, 3, 70)];
        expect(lus(banc('sommative', { productions: cinq, copies: suite.reverse() }), BOREAL)).toContain('D3 70');
    });

    it('un travail dont l’échéance n’est pas passée n’est pas « non remis »', () => {
        const futur = [prod(1), prod(2, { dateEcheance: '2026-12-01' })];
        const b = banc('sommative', { productions: futur, copies: [copie(ALICE, 1), copie(ALICE, 2), copie(BOREAL, 1)] });
        expect(lus(b, BOREAL)).toContain('F1 1');
        expect(lus(banc('sommative', { productions: [prod(1), prod(2)], copies: [copie(ALICE, 1), copie(ALICE, 2), copie(BOREAL, 1)] }), BOREAL)).toContain('D1 1');
    });

    it('un travail noté sans être verrouillé n’est pas « non remis » ; marqué non remis, il l’est', () => {
        const deux = [prod(1), prod(2)], alice = [copie(ALICE, 1), copie(ALICE, 2), copie(BOREAL, 1)];
        const avec = (extra) => lus(banc('sommative', { productions: deux, copies: [...alice, copie(BOREAL, 2, 70, { verrouillee: false, ...extra })] }), BOREAL);
        expect(avec({})).toContain('F1 2');
        expect(avec({ statutRemise: 'non-remis' })).toContain('D1 1');
    });

    it('les présences : la fiche de l’élève seulement ; non saisie n’est pas une absence ; une compensation comble', () => {
        const b = avecSeances('sommative', {}, { [ALICE]: [2, 2, 2, 2, 2, 2], [BOREAL]: [2, 2, 2, 2, null, null], [CHLOE]: [2, 0, 2, 2, 0, 2] });
        expect(lus(b, ALICE)).toContain('F4 5');
        expect(lus(b, BOREAL).filter((c) => /^(D4|F4)/.test(c))).toEqual([]);
        expect(lus(b, CHLOE)).toContain('D4 2');
        b.store.test_presences.push({ da: CHLOE, date: jours(5)[4], periodesPresentes: 2, facultatif: true, interventionId: 'INT1', coursId: 'GC1' });
        expect(lus(b, CHLOE).filter((c) => /^D4/.test(c))).toEqual([]);
    });
    it('les séances d’avant l’arrivée et celles à venir n’entrent pas', () => {
        const b = avecSeances('sommative', {}, { [CHLOE]: [0, 0, 2, 2, 2, 2] });
        expect(lus(b, CHLOE)).not.toContain('D4 2');
        const tot = avecSeances('sommative', {}, { [CHLOE]: [0, 0, 2, 2, 2] });
        expect(lus(tot, CHLOE)).toContain('D4 2');
        tot.store.test_groupeEtudiants.find((e) => e.da === CHLOE).dateArrivee = jours(3)[2];
        expect(lus(tot, CHLOE).filter((c) => /^(D4|F4)/.test(c))).toEqual([]);
        const futur = avecSeances('sommative', {}, { [CHLOE]: [2, 2, 2, 2] });
        futur.store.test_seancesCompletes['2026-06-01'] = [{ nombrePeriodes: 2 }];
        futur.store.test_presences.push({ da: CHLOE, date: '2026-06-01', periodesPresentes: 2, coursId: 'GC1' });
        expect(lus(futur, CHLOE).filter((c) => /^F4/.test(c))).toEqual([]);
    });

    it('D5 : une copie reçue, une observation ou une conversation est une trace ; une inscription annulée, non', () => {
        const presences = { [ALICE]: [2, 2, 2, 2], [BOREAL]: [2, 2, 2, 2] };
        const copies = [copie(ALICE, 1, 80, { dateEvaluation: jours(4)[3] + 'T15:00:00.000Z' })];
        const d5 = (b) => lus(b, BOREAL).filter((c) => /^D5/.test(c));
        expect(d5(avecSeances('sommative', { copies }, presences))).toEqual(['D5 4']);
        const recue = avecSeances('sommative', { copies }, presences);
        recue.store.test_fichiersTravaux = [{ id: 'F1', etudiantDA: BOREAL, productionId: 'P1', dateImport: jours(2)[1] + 'T15:00:00.000Z', coursId: 'GC1' }];
        expect(d5(recue)).toEqual([]);
        const observee = I(BOREAL, 'critere', null, { ensembleId: 'criteres:GC1', origine: 'observation', productionId: null, date: jours(2)[1] });
        expect(d5(avecSeances('sommative', { copies, inscriptions: [observee] }, presences))).toEqual([]);
        expect(d5(avecSeances('sommative', { copies, inscriptions: [observee, annuler(observee)] }, presences))).toEqual(['D5 4']);
    });
    it('début de trimestre : des séances, aucun travail dû ni trace dans le groupe, aucun D5', () => {
        const b = avecSeances('sommative', { copies: [], productions: [prod(1, { dateEcheance: '2026-12-01' })] }, { [BOREAL]: [2, 2, 2, 2, 2] });
        expect(lus(b, BOREAL)).toEqual(['F4 5']);
    });

    it('un travail dû, rien de reçu dans tout le groupe : aucun D5 ; dès qu’une personne a une trace, D5 paraît chez les autres', () => {
        const presences = { [ALICE]: [2, 2, 2, 2, 2], [BOREAL]: [2, 2, 2, 2, 2] }, productions = [prod(1, { dateEcheance: jours(1)[0] })];
        const d5 = (b) => lus(b, BOREAL).filter((c) => c.startsWith('D5'));
        expect(d5(avecSeances('sommative', { copies: [], productions }, presences))).toEqual([]);
        const b = avecSeances('sommative', { copies: [], productions }, presences);
        b.store.test_fichiersTravaux = [{ id: 'F1', etudiantDA: ALICE, productionId: 'P1', dateImport: jours(2)[1] + 'T15:00:00.000Z', coursId: 'GC1' }];
        expect(d5(b)).toEqual(['D5 5']);
    });

    it('hors des calculs du groupe : aucun constat, aucune carte', () => {
        const b = banc('sommative', { productions: cinq, copies: [copie(ALICE, 1), copie(ALICE, 2)] });
        expect(b.win.Constats.lire(BOREAL).defis.length).toBe(1);
        b.store.test_groupeEtudiants.find((e) => e.da === BOREAL).statut = 'abandon';
        expect(b.win.Constats.lire(BOREAL)).toEqual({ defis: [], forces: [], exclu: true });
        expect(b.win.ConstatsAffichage.carte(BOREAL)).toBe('');
    });
});

describe('3 · « Par standards » : cible par cible', () => {
    const CINQ = ['La lecture', 'Le plan', 'La rédaction'].map((etiquette, i) => ({ id: 'c' + i, etiquette, enonce: '', poids: 1, terminale: false, criteres: [] }));
    const suite = (cible, ...niveaux) => niveaux.map((n, j) => I(BOREAL, 'c' + cible, n, { date: `2026-03-0${j + 1}`, horodatage: `2026-03-0${j + 1}T12:00:00.000Z` }));
    const monter = (inscriptions, echelle = ECHELLE) => banc('cibles', { cibles: CINQ, inscriptions, echelle });
    const de = (b, code) => tous(b.win.Constats.lire(BOREAL)).find((c) => c.code === code);

    it('D2 est la difficulté persistante de la RàI : les deux disent la même cible', () => {
        const b = monter([...suite(0, '1', '3', '1'), ...suite(1, '3', '3', '1')]);
        expect(de(b, 'D2')).toMatchObject({ nombre: '1', phrases: ['La lecture : 2 des 3 derniers niveaux sous le seuil minimal de réussite.'] });
        expect(b.win.determinerNiveauRaiPedagogique(BOREAL)).toMatchObject({ pattern: 'Difficulté persistante', defi: 'La lecture' });
        expect(de(monter(suite(0, '3', '3', '1')), 'D2')).toBeUndefined();
    });
    it('F2 : deux des trois derniers au seuil de maîtrise ; sans ce seuil, rien', () => {
        expect(de(monter([...suite(0, '3', '4'), ...suite(1, '3', '1', '3')]), 'F2')).toMatchObject({ nombre: '2',
            phrases: ['La lecture : 2 des 2 derniers niveaux au seuil de maîtrise ou au-dessus.', 'Le plan : 2 des 3 derniers niveaux au seuil de maîtrise ou au-dessus.'] });
        const sans = clone(ECHELLE); delete sans.seuilMaitrise;
        expect(de(monter(suite(0, '3', '4'), sans), 'F2')).toBeUndefined();
    });
    it('D3 et F3 : un niveau d’écart avec chacun des deux précédents ; le code, ou le nombre de cibles', () => {
        expect(de(monter(suite(0, '3', '4', '2')), 'D3')).toMatchObject({ nombre: '2', phrases: ['La lecture : dernier niveau 2. Précédents : 4 et 3.'] });
        expect(de(monter(suite(0, '2', '4', '2')), 'D3')).toBeUndefined();
        const deux = monter([...suite(0, '3', '3', '1'), ...suite(1, '4', '4', '3'), ...suite(2, '1', '1', '4')]);
        expect(de(deux, 'D3')).toMatchObject({ nombre: '2' });
        expect(de(deux, 'D3').phrases).toHaveLength(2);
        expect(de(deux, 'F3')).toMatchObject({ nombre: '4', phrases: ['La rédaction : dernier niveau 4. Précédents : 1 et 1.'] });
    });
    it('F5 (#1425) : par cible, il l’emporte sur F3, qui reste aux autres cibles ; le code, ou le nombre de cibles', () => {
        const b = monter([...suite(0, '1', '2', '3'), ...suite(1, '1', '1', '2')]);
        expect(de(b, 'F5')).toMatchObject({ nombre: '3', phrases: ['La lecture : en hausse depuis 3 niveaux.'] });
        expect(de(b, 'F3')).toMatchObject({ nombre: '2', phrases: ['Le plan : dernier niveau 2. Précédents : 1 et 1.'] });
        const deux = monter([...suite(0, '1', '2', '3'), ...suite(1, '4', '2', '3', '4')]);
        expect(de(deux, 'F5')).toMatchObject({ nombre: '2', phrases: ['La lecture : en hausse depuis 3 niveaux.', 'Le plan : en hausse depuis 3 niveaux.'] });
        expect(de(deux, 'F3')).toBeUndefined();
        expect(de(monter(suite(0, '1', '3')), 'F5')).toBeUndefined();         // un niveau de moins
        expect(de(monter(suite(0, '1', '3', '3')), 'F5')).toBeUndefined();    // une égalité
    });
    it('F5 par cible suit la fenêtre d’analyse', () => {
        const a4 = (...codes) => {
            const faits = { travaux: null, resultats: [], cibles: [{ nom: 'Le plan', niveaux: codes.map((n) => ({ code: String(n), valeur: n * 20 })) }], seances: [], seancesSansTrace: 0 };
            return monter([]).win.Constats.calculer(faits, Object.assign({}, DEPART, { resultatsRegardes: 4 })).forces.map((c) => [c.code, ...c.phrases]);
        };
        expect(a4(1, 2, 3, 4)).toEqual([['F5', 'Le plan : en hausse depuis 4 niveaux.']]);
        expect(a4(4, 2, 3, 4).map(([code]) => code)).toEqual(['F3']);
    });
    it('les résultats des copies par grille n’y entrent pas ; la complétion suit la règle du lot 2', () => {
        const copies = [1, 2, 3].map((i) => copie(BOREAL, i, 40));
        const b = banc('cibles', { cibles: CINQ, copies: copies.concat(copie(ALICE, 4)), productions: cinq, inscriptions: [I(BOREAL, 'c0', '3', { productionId: 'P4' })] });
        expect(de(b, 'D2')).toBeUndefined();
        expect(de(b, 'F1')).toMatchObject({ nombre: '4' });
    });
});

describe('4 · à l’écran', () => {
    it('la carte du profil : en haut du premier onglet de la famille, les deux côtés, un côté vide sans titre', () => {
        for (const [type, premier] of [['sommative', 'productions'], ['standards', 'productions'], ['cibles', 'cibles']]) {
            const b = banc(type, { productions: cinq, copies: [copie(ALICE, 1), copie(ALICE, 2), copie(BOREAL, 1)] });
            b.win.ProfilCibles = { estActive: () => type === 'cibles' };
            const html = b.interne._carteDesConstats({ id: premier }, BOREAL);
            expect(texte(html), type).toMatch(/Constats Défis 1 production non remise sur 2\./);
            expect(html, type).not.toContain('Forces');
            expect(b.interne._carteDesConstats({ id: 'performance' }, BOREAL), type).toBe('');
        }
    });
    it('rien à dire : la phrase K10 ; le nom d’une cible est échappé', () => {
        expect(texte(banc('sommative', { copies: [] }).win.ConstatsAffichage.carte(CHLOE))).toContain('Les constats paraissent avec les premiers résultats, les travaux remis et les présences saisies.');
        const b = banc('cibles', { cibles: [{ id: 'c0', etiquette: '<img src=x>', enonce: '', poids: 1, terminale: false, criteres: [] }], inscriptions: ['1', '1'].map((n, j) => I(BOREAL, 'c0', n, { date: '2026-03-0' + (j + 1) })) });
        const html = b.win.ConstatsAffichage.carte(BOREAL);
        expect(html).toContain('&lt;img src=x&gt; : 2 des 2');
        expect(html).not.toContain('<img');
    });
    it('la cellule : un nom accessible, un dessin sans couleur propre ; la barre : un choix marqué, les comptes', () => {
        const { ConstatsAffichage: A } = banc('sommative').win;
        expect(A.cellule([])).toBe('');
        const html = A.cellule([{ code: 'D1', nombre: '2' }]);
        expect(html).toContain('role="img" aria-label="Productions non remises : 2"');
        expect(html).toContain('aria-hidden="true"');
        expect(html).not.toMatch(/style=|#[0-9a-f]{3,6}/i);
        const barre = A.barre({ cote: 'forces', choisi: 'F2', total: 3, comptes: { F2: 1 } });
        expect(barre.match(/aria-pressed="true"/g)).toHaveLength(1);
        expect(barre).toMatch(/data-param="F2" aria-pressed="true"/);
        expect(texte(barre)).toContain('Tout le groupe 3');
        expect(barre).not.toContain('data-param="D');
    });
    it('les dessins suivent les normes de icons/luciole/ : grille 24, trait de 2, aucune couleur', () => {
        const source = readFileSync(new URL('../../js/constats-affichage.js', import.meta.url), 'utf8');
        expect(source).toContain('viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"');
        const dessins = tranche(source, 'const DESSINS', '/** K10. */');
        expect(dessins.match(/^ +[DF]\d: '</gm)).toHaveLength(10);
        expect(dessins).not.toMatch(/#[0-9a-f]{3,6}|rgb/i);
    });
});
