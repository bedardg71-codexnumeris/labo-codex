import { describe, it, expect } from 'vitest';
import { chargerCodex } from './_helpers/charger-codex.js';

// #1395 (28 déc. 2026, lot B de janvier) — « FUSIONNER » : LES PRÉSENCES SE RÉUNISSENT FICHE PAR FICHE.
//
// Avant (mesuré le 28 déc. sur `_analyserFusion`) : deux listes de présences différentes du même trimestre étaient UNE
// rangée, à prendre en bloc d'un côté ou de l'autre ; les séances saisies sur l'autre appareil se perdaient ou
// écrasaient celles d'ici. Les séances verrouillées (`datesVerrouillees_gc_<id>`) aussi.
// Décision de Grégoire (28 déc. 2026, carte) : réunir, et montrer chaque séance en désaccord pour qu'il choisisse. Une
// présence ne porte aucune date de saisie : « la plus récente gagne » est impossible.
// Suppositions dites à Grégoire : une saisie retirée d'un seul côté revient ; une séance verrouillée d'un côté le reste.
// Break-test (28 déc. 2026) : la branche `_estListeDePresences` de `_comparerLesListes` retirée → la rangée en bloc
// revient, quatorze cas rougissent ; `_estCompensation` retiré de `_identDeLaPresence` → deux cas de la compensation rougissent ;
// la règle des verrous retirée de `_regleParContenu` → deux cas des verrous rougissent.
// Données fictives.

const Codex = chargerCodex().Codex;
const TR = [{ id: 'h2031', nom: 'Hiver 2031', actif: true }];
const K = 'h2031_presences';
const V = 'h2031_datesVerrouillees_gc_GC1';
const E = 'h2031_groupeEtudiants';
const p = (da, date, periodes, plus) => Object.assign({ date, da, periodesPresentes: periodes, facultatif: false, notes: '', coursId: 'GC1' }, plus || {});
const ELEVES = [{ da: '9000001', nom: 'Fictif', prenom: 'Alix' }, { da: '9000002', nom: 'Fictif', prenom: 'Bao' }, { da: '9000003', nom: 'Fictif', prenom: 'Camille' }];
const monde = (presences, plus) => Object.assign({ trimestres: TR, [E]: ELEVES, [K]: presences }, plus || {});

// Ici : séances du 10 et du 12 janvier. Là-bas : le 10 (pareil), le 12 (Bao et Camille diffèrent), le 14 (neuve).
const ICI = monde([p('9000001', '2031-01-10', 2), p('9000002', '2031-01-10', 2),
    p('9000001', '2031-01-12', 2), p('9000002', '2031-01-12', 0), p('9000003', '2031-01-12', 2)]);
const AUTRE = monde([p('9000001', '2031-01-10', 2), p('9000002', '2031-01-10', 2),
    p('9000001', '2031-01-12', 2), p('9000002', '2031-01-12', 2), p('9000003', '2031-01-12', 1, { notes: 'Parti tôt' }),
    p('9000001', '2031-01-14', 2), p('9000002', '2031-01-14', 0)]);
const S12 = '2031-01-12|GC1';
const ecrire = (ici, autre, choix, cle) => {
    const k = cle || K;
    const analyse = Codex._analyserFusion(ici, autre);
    const v = Codex._valeurApresFusion(k, ici[k], autre, analyse, choix || {}, {});
    return v === undefined ? ici[k] : v;
};
const dire = (liste) => liste.map((x) => x.da.slice(-1) + '@' + x.date.slice(-2) + '=' + x.periodesPresentes + (x.interventionId ? 'c' : '')).sort();

describe('#1395 — deux listes de présences se comparent fiche par fiche', () => {
    it('la liste n\'est plus une rangée en bloc ; la séance saisie seulement là-bas vient', () => {
        const a = Codex._analyserFusion(ICI, AUTRE);
        expect(a.conflits.filter((c) => c.cle === K && c.id === undefined), 'plus de rangée pour la liste entière').toEqual([]);
        expect(dire(a.ajouts[K])).toEqual(['1@14=2', '2@14=0']);
    });
    it('deux saisies pareilles n\'en font qu\'une ; deux listes identiques : rien à dire', () => {
        expect(dire(ecrire(ICI, AUTRE)).filter((x) => x.indexOf('@10') !== -1)).toEqual(['1@10=2', '2@10=2']);
        const a = Codex._analyserFusion(ICI, ICI);
        expect(a.conflits).toEqual([]);
        expect(a.ajouts[K]).toBeUndefined();
    });
    it('deux saisies qui se contredisent : UNE rangée pour la séance, même si deux élèves diffèrent', () => {
        expect(Codex._analyserFusion(ICI, AUTRE).conflits.filter((c) => c.cle === K)).toEqual([{ cle: K, id: S12 }]);
    });
    it('la rangée dit la date et, pour chaque élève, ce que dit chaque côté, en mots d\'utilisateur', () => {
        const d = Codex._decrireLeConflit({ cle: K, id: S12 }, ICI, AUTRE);
        expect(d.titre).toBe('Présences du 12 janvier 2031');
        expect(d.qui).toBe('2 élèves n\'ont pas la même saisie des deux côtés.');
        expect(d.ici).toEqual({ texte: 'La saisie d\'ici', detail: 'Bao Fictif : 0 période ; Camille Fictif : 2 périodes' });
        expect(d.autre).toEqual({ texte: 'La saisie de l\'autre codex', detail: 'Bao Fictif : 2 périodes ; Camille Fictif : 1 période, avec une note' });
        expect(d.cle).toBe(K + '\n' + S12);
        expect([d.titre, d.qui, d.ici.detail, d.autre.detail].join(' ')).not.toContain('presences');
    });
    it('une fiche sans date : la liste reste une rangée en bloc, comme avant (rien n\'est deviné)', () => {
        const a = Codex._analyserFusion(monde([{ da: '9000001', periodesPresentes: 2 }]), monde([p('9000001', '2031-01-10', 2)]));
        expect(a.conflits).toEqual([{ cle: K }]);
    });
});

describe('#1395 — ce que la fusion écrit', () => {
    it('sans choix pour l\'autre codex : la séance en désaccord reste celle d\'ici, la séance neuve s\'ajoute, l\'ordre d\'ici est gardé', () => {
        const liste = ecrire(ICI, AUTRE, {});
        expect(liste.slice(0, 5)).toEqual(ICI[K]);
        expect(dire(liste)).toEqual(['1@10=2', '1@12=2', '1@14=2', '2@10=2', '2@12=0', '2@14=0', '3@12=2']);
    });
    it('la séance tranchée pour l\'autre codex : ses fiches en désaccord sont remplacées, pas les autres séances', () => {
        const liste = ecrire(ICI, AUTRE, { [K + '\n' + S12]: 'externe' });
        expect(dire(liste)).toEqual(['1@10=2', '1@12=2', '1@14=2', '2@10=2', '2@12=2', '2@14=0', '3@12=1']);
        expect(liste.find((x) => x.da === '9000003' && x.date === '2031-01-12').notes).toBe('Parti tôt');
        expect(liste.length, 'aucun doublon').toBe(7);
    });
    it('une saisie faite ici pendant la fusion n\'est pas écrasée : l\'écriture repart de la liste LUE', () => {
        const analyse = Codex._analyserFusion(ICI, AUTRE);
        const lue = ICI[K].concat([p('9000003', '2031-01-10', 2)]);
        const v = Codex._valeurApresFusion(K, lue, AUTRE, analyse, {}, {});
        expect(dire(v)).toContain('3@10=2');
        expect(v.length).toBe(8);
    });
    it('dans les deux sens, les mêmes présences ; une deuxième fois, plus rien ne vient', () => {
        const choixIci = { [K + '\n' + S12]: 'local' };
        const choixLabas = { [K + '\n' + S12]: 'externe' };   // vu de l'autre appareil, garder « ici » = prendre l'autre
        const unSens = ecrire(ICI, AUTRE, choixIci);
        const lAutreSens = ecrire(AUTRE, ICI, choixLabas);
        expect(dire(unSens)).toEqual(dire(lAutreSens));
        const reuni = monde(unSens);
        const encore = Codex._analyserFusion(reuni, AUTRE);
        expect(encore.ajouts[K], 'deuxième réunion : rien de neuf').toBeUndefined();
        expect(Codex._valeurApresFusion(K, unSens, AUTRE, encore, choixIci, {}), 'rien à écrire').toBeUndefined();
        expect(Codex._analyserFusion(monde(ecrire(ICI, AUTRE, choixLabas)), AUTRE).conflits, 'tranchée pour l\'autre : plus de désaccord ensuite').toEqual([]);
    });
    it('une saisie retirée d\'un seul côté REVIENT (rien ne garde la trace d\'un retrait)', () => {
        const ici = monde(ICI[K].filter((x) => x.date !== '2031-01-10'));
        expect(dire(ecrire(ici, ICI))).toEqual(dire(ICI[K]));
    });
    it('un élève absent de la liste d\'ici : ses présences viennent quand même, la rangée le nomme par la liste de l\'autre', () => {
        const ici = Object.assign({}, ICI, { [E]: ELEVES.slice(0, 1) });
        expect(dire(ecrire(ici, AUTRE))).toContain('2@14=0');
        expect(Codex._decrireLeConflit({ cle: K, id: S12 }, ici, AUTRE).ici.detail).toContain('Bao Fictif');
    });
});

describe('#1395 — la compensation d\'une absence garde sa propre identité', () => {
    const comp = p('9000002', '2031-01-12', 2, { facultatif: true, interventionId: 'INT_1' });
    it('elle vient à côté de la présence de la séance, sans la remplacer ni la contredire', () => {
        const autre = monde(ICI[K].concat([comp]));
        const a = Codex._analyserFusion(ICI, autre);
        expect(a.conflits).toEqual([]);
        const liste = ecrire(ICI, autre);
        expect(dire(liste)).toContain('2@12=0');
        expect(dire(liste)).toContain('2@12=2c');
        expect(liste.length).toBe(6);
    });
    it('présente des deux côtés et pareille : une seule ; retirée d\'un seul côté : elle revient', () => {
        const avec = monde(ICI[K].concat([comp]));
        expect(Codex._analyserFusion(avec, monde(ICI[K].concat([Object.assign({}, comp)]))).conflits).toEqual([]);
        expect(ecrire(avec, avec).length).toBe(6);
        expect(dire(ecrire(ICI, avec))).toContain('2@12=2c');
    });
    it('la rangée d\'une compensation en désaccord la nomme', () => {
        const ici = monde([comp]);
        const autre = monde([Object.assign({}, comp, { periodesPresentes: 1 })]);
        const d = Codex._decrireLeConflit({ cle: K, id: S12 }, ici, autre);
        expect(d.autre.detail).toBe('Bao Fictif : 1 période, compensation d\'une absence');
    });
});

describe('#1395 — une fiche d\'avant le groupe-cours (sans coursId)', () => {
    const vieille = (da, date, n) => { const f = p(da, date, n); delete f.coursId; return f; };
    it('pareille à celle qui porte un groupe-cours : une seule présence, aucune question, celle d\'ici gardée', () => {
        const ici = monde([vieille('9000001', '2031-01-10', 2)]);
        const autre = monde([p('9000001', '2031-01-10', 2)]);
        expect(Codex._analyserFusion(ici, autre).conflits).toEqual([]);
        expect(ecrire(ici, autre)).toEqual(ici[K]);
        expect(ecrire(autre, ici)).toEqual(autre[K]);
    });
    it('différente : la séance est montrée ; prise de l\'autre codex, elle garde le groupe-cours connu ici', () => {
        const ici = monde([p('9000001', '2031-01-10', 2)]);
        const autre = monde([vieille('9000001', '2031-01-10', 0)]);
        expect(Codex._analyserFusion(ici, autre).conflits).toEqual([{ cle: K, id: '2031-01-10|GC1' }]);
        expect(ecrire(ici, autre, { [K + '\n2031-01-10|GC1']: 'externe' })).toEqual([p('9000001', '2031-01-10', 0)]);
    });
    it('deux groupes-cours différents le même jour : deux présences, pas un désaccord', () => {
        const ici = monde([p('9000001', '2031-01-10', 2)]);
        const autre = monde([p('9000001', '2031-01-10', 0, { coursId: 'GC2' })]);
        const a = Codex._analyserFusion(ici, autre);
        expect(a.conflits).toEqual([]);
        expect(a.ajouts[K].length).toBe(1);
    });
});

describe('#1395 — une séance verrouillée d\'un côté le reste', () => {
    const ici = monde(ICI[K], { [V]: ['2031-01-10'] });
    const autre = monde(ICI[K], { [V]: ['2031-01-12', '2031-01-10'] });
    it('les deux listes de verrous se réunissent sans question ; aucun verrou d\'ici ne tombe', () => {
        const a = Codex._analyserFusion(ici, autre);
        expect(a.conflits).toEqual([]);
        expect(a.parContenu[V]).toEqual({ ajouts: 1 });
        expect(ecrire(ici, autre, {}, V)).toEqual(['2031-01-10', '2031-01-12']);
        expect(ecrire(autre, ici, {}, V)).toEqual(['2031-01-12', '2031-01-10']);
    });
    it('le haut de la fenêtre le dit en mots d\'utilisateur', () => {
        const fort = Codex._phrasesDeLaFusion(Codex._analyserFusion(ici, autre), autre).fort;
        expect(fort).toBe('Viendront de l\'autre codex, sans question : 1 séance verrouillée.');
    });
    it('les présences venues et la séance tranchée se comptent en mots d\'utilisateur', () => {
        const a = Codex._analyserFusion(ICI, AUTRE);
        expect(Codex._phrasesDeLaFusion(a, AUTRE).fort).toBe('Viendront de l\'autre codex, sans question : 2 présences.');
        const fin = Codex._direLaFinDeLaFusion('Autre', a, AUTRE, { [K + '\n' + S12]: 'externe' }, { importes: 0, erreurs: [] }, true);
        expect(fin).toContain('De l\'autre codex : 2 présences.');
        expect(fin).toContain('Versions de l\'autre codex retenues : 1 séance de présences.');
    });
});
