import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// LES CARTES DE L'ENSEIGNEMENT SELON LE MOMENT (25 déc. 2026, lot B des cartes de l'accueil, visé pour la 1.304).
//  1. La leçon d'une séance vient de la carte d'alignement OUVERTE de ce cours, sinon de la plus récente (#1393) :
//     avant, la première de l'index, donc l'ancienne version.
//  2. « À surveiller cette semaine » : seulement des faits datés des sept derniers jours, un·e élève par ligne.
//  3. « Tes productions », le temps par jour, « Notes à regarder avant la remise ».
//  4. Les trois cartes de chaque moment ; `entre` et `inconnu` gardent les cartes d'avant.
// Données fictives.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sourceAccueil = readFileSync(path.join(racine, 'js', 'accueil-aujourdhui.js'), 'utf8');
const echapperHtml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const AccueilMoment = chargerScript('js/accueil-moment.js', {}).AccueilMoment;
const Rythme = { formaterDureeTexte: (ms) => { const m = Math.round(ms / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? String(m % 60).padStart(2, '0') : ''); } };
const Cartes = chargerScript('js/accueil-cartes-enseignement.js', { echapperHtml, formaterNotePourcentage: (n) => String(n).replace('.', ',') + ' %' }, { AccueilMoment, Rythme }).AccueilCartesEnseignement;

const GC = { id: 'GC_fictif_A', groupeNum: '00042', coursId: 'C1', actif: true };
const jour = (s, h = 10) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, h, 0); };
const texte = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function chargerAccueil(store = {}, globaux = {}) {
    const window = Object.assign({ AccueilMoment, AccueilCartesEnseignement: Cartes, Rythme, obtenirSeancesCompletesDuGroupe: () => store.seances || {} }, globaux);
    const db = { getSync: (k, d) => (k in store ? store[k] : d) };
    new Function('window', 'db', 'document', 'cle', 'echapperHtml', sourceAccueil)(window, db, { getElementById: () => null }, (k) => 'a2026_' + k, echapperHtml);
    return window.AccueilAujourdhui;
}

/* ------------------------------------------------------------------ 1. La carte d'alignement */
describe('la leçon d’une séance : la carte d’alignement ouverte de ce cours, sinon la plus récente (#1393)', () => {
    const lecon = (titre) => ({ noeuds: [{ type: 'lecon', titre, metadata: { semaine: 9, rangSeance: 1 } }] });
    const contenus = { ancienne: lecon('Leçon de l’ancienne version'), nouvelle: lecon('Leçon de la nouvelle version'), autre: lecon('Leçon d’un autre cours') };
    const SEANCE = { date: '2026-10-28', debut: '13:00', nom: 'A', numeroSemaine: 9 };
    const CARTES = [
        { id: 'ancienne', coursId: 'C1', dateCreation: '2026-08-10T12:00:00.000Z' },
        { id: 'nouvelle', coursId: 'C1', dateCreation: '2026-10-20T12:00:00.000Z' },
        { id: 'autre', coursId: 'C2', dateCreation: '2026-11-01T12:00:00.000Z' }
    ];
    const lue = (active, cartes = CARTES) => {
        const planificationDonnees = { getIndex: () => ({ active, cartes }), chargerCarte: (id) => contenus[id] };
        const l = chargerAccueil({}, { planificationDonnees })._leconDeLaSeance(GC, SEANCE);
        return l ? l.titre : null;
    };

    it('la nouvelle carte est ouverte : ses leçons (rouge avant le 25 déc. 2026 : la première de l’index)', () => {
        expect(lue('nouvelle')).toBe('Leçon de la nouvelle version');
    });

    it('l’ancienne carte est rouverte : l’accueil la suit', () => {
        expect(lue('ancienne')).toBe('Leçon de l’ancienne version');
    });

    it('la carte ouverte est celle d’un AUTRE cours : la plus récente de ce cours (rouge avant le 25 déc. 2026)', () => {
        expect(lue('autre')).toBe('Leçon de la nouvelle version');
    });

    it('sans date de création : la dernière de l’index ; une carte datée passe devant une carte sans date', () => {
        const sansDate = CARTES.map((c) => ({ id: c.id, coursId: c.coursId }));
        expect(lue('autre', sansDate)).toBe('Leçon de la nouvelle version');
        expect(lue('autre', [CARTES[0], { id: 'nouvelle', coursId: 'C1' }])).toBe('Leçon de l’ancienne version');
    });

    it('aucune carte pour ce cours : aucune leçon, même si une autre carte est ouverte', () => {
        expect(lue('autre', [CARTES[2]])).toBeNull();
    });
});

/* ------------------------------------------------------------------ Le jeu fictif */
const AUJ = '2026-10-28';   // un mercredi
const E = (i, prenom) => ({ da: '900000' + i, prenom, nom: 'Lefictif' });
const SURICATE = E(1, 'Suricate');
const CASTOR = E(2, 'Castor');
const MESANGE = E(3, 'Mésange');
const LOUTRE = E(4, 'Loutre');
const HIBOU = E(5, 'Hibou');
const P4 = { id: 'P4', titre: 'Artefact 4', dateEcheance: '2026-10-26' };
const P5 = { id: 'P5', titre: 'Artefact 5', echeancesParGroupe: { [GC.id]: { date: '2026-10-30' } } };
const P2 = { id: 'P2', titre: 'Artefact 2', dateEcheance: '2026-09-28' };
const absent = (e, date, periodes = 0) => ({ da: e.da, date, periodesPresentes: periodes });
const nonRecu = (e, p) => ({ da: e.da, productionId: p.id, _workflow: 'non-recu' });
const evaluee = (e, p, note, plus = {}) => Object.assign({ da: e.da, productionId: p.id, evaluationId: 'EV_' + e.da + '_' + p.id, _workflow: 'evalue', statut: 'evalue', noteChiffree: note }, plus);
const evaluation = (e, p, quand) => ({ id: 'EV_' + e.da + '_' + p.id, dateEvaluation: jour(quand, 15).toISOString() });

function lu(plus = {}) {
    return Object.assign({
        isoAuj: AUJ, lundi: '2026-10-26', gcId: GC.id, groupe: 'Gr. 00042',
        etudiants: [SURICATE, CASTOR, MESANGE, LOUTRE, HIBOU], productions: [P2, P4, P5],
        lignes: [], presences: [], evaluations: [], attente: [], seuil: 60, notePassage: 60, seances: [], lecon: () => null,
        moment: { moment: 'cours', lundi: '2026-10-26' }
    }, plus);
}
const noms = (liste) => liste.map((x) => x.eleve.prenom);
const faits = (liste, prenom) => liste.find((x) => x.eleve.prenom === prenom).faits.map((f) => f.texte);

/* ------------------------------------------------------------------ 2. À surveiller */
describe('« À surveiller cette semaine » : des faits datés des sept derniers jours', () => {
    it('absences aux deux derniers cours saisis, le dernier datant de sept jours ou moins', () => {
        const presences = [absent(SURICATE, '2026-10-21'), absent(SURICATE, '2026-10-26'), absent(CASTOR, '2026-10-21'), absent(CASTOR, '2026-10-26', 2)];
        const liste = Cartes._aSurveiller(lu({ presences }));
        expect(noms(liste)).toEqual(['Suricate']);
        expect(faits(liste, 'Suricate')).toEqual(['Absences aux deux derniers cours']);
    });

    it('les deux derniers cours saisis datent de plus de sept jours : muet (avant, signalé même ancien)', () => {
        const presences = [absent(SURICATE, '2026-10-14'), absent(SURICATE, '2026-10-19')];
        expect(Cartes._aSurveiller(lu({ presences }))).toEqual([]);
        // La borne : le dernier cours saisi il y a sept jours exactement compte encore.
        expect(noms(Cartes._aSurveiller(lu({ presences: [absent(SURICATE, '2026-10-19'), absent(SURICATE, '2026-10-21')] })))).toEqual(['Suricate']);
    });

    it('travail non remis : échéance passée depuis sept jours ou moins, dite par son jour', () => {
        const liste = Cartes._aSurveiller(lu({ lignes: [nonRecu(CASTOR, P4), nonRecu(CASTOR, P2), nonRecu(CASTOR, P5)] }));
        // P2 : échéance vieille d'un mois ; P5 : échéance à venir. Seul P4 ressort.
        expect(faits(liste, 'Castor')).toEqual(['Artefact 4 non remis, attendu lundi']);
    });

    it('échéance passée il y a sept jours exactement : la date, pas le jour (il porterait le nom d’aujourd’hui)', () => {
        const p = { id: 'P3', titre: 'Artefact 3', dateEcheance: '2026-10-21' };
        expect(faits(Cartes._aSurveiller(lu({ productions: [p], lignes: [nonRecu(CASTOR, p)] })), 'Castor')).toEqual(['Artefact 3 non remis, attendu le 21 octobre']);
        const huit = { id: 'P3', titre: 'Artefact 3', dateEcheance: '2026-10-20' };
        expect(Cartes._aSurveiller(lu({ productions: [huit], lignes: [nonRecu(CASTOR, huit)] }))).toEqual([]);
    });

    it('copie évaluée depuis sept jours ou moins, note sous le seuil minimal de réussite', () => {
        const lignes = [evaluee(MESANGE, P4, 52), evaluee(LOUTRE, P4, 60), evaluee(HIBOU, P4, 40)];
        const evaluations = [evaluation(MESANGE, P4, '2026-10-27'), evaluation(LOUTRE, P4, '2026-10-27'), evaluation(HIBOU, P4, '2026-10-12')];
        const liste = Cartes._aSurveiller(lu({ lignes, evaluations }));
        // Loutre : à 60, pas SOUS le seuil. Hibou : évaluée il y a seize jours.
        expect(noms(liste)).toEqual(['Mésange']);
        expect(faits(liste, 'Mésange')).toEqual(['Artefact 4 : résultat sous le seuil minimal de réussite']);
    });

    it('muettes : la copie sans note, la diagnostique, la copie remplacée par une reprise, la non enregistrée, la non recevable', () => {
        const eleves = [SURICATE, CASTOR, MESANGE, LOUTRE, HIBOU];
        const lignes = [
            evaluee(SURICATE, P4, null), evaluee(CASTOR, P4, 30, { diagnostique: true }), evaluee(MESANGE, P4, 30, { remplacee: true }),
            evaluee(LOUTRE, P4, 30, { nonEnregistree: true }), evaluee(HIBOU, P4, 30, { statut: 'non-recevable' })
        ];
        expect(Cartes._aSurveiller(lu({ lignes, evaluations: eleves.map((e) => evaluation(e, P4, '2026-10-27')) }))).toEqual([]);
    });

    it('sans seuil lisible, le fait de la note se tait ; les autres restent', () => {
        const liste = Cartes._aSurveiller(lu({ seuil: null, lignes: [evaluee(MESANGE, P4, 20), nonRecu(CASTOR, P4)], evaluations: [evaluation(MESANGE, P4, '2026-10-27')] }));
        expect(noms(liste)).toEqual(['Castor']);
    });

    it('un·e élève = une ligne, même avec deux faits ; plus d’un fait d’abord, puis le plus récent', () => {
        const liste = Cartes._aSurveiller(lu({
            presences: [absent(SURICATE, '2026-10-21'), absent(SURICATE, '2026-10-23'), absent(CASTOR, '2026-10-21'), absent(CASTOR, '2026-10-23')],
            lignes: [nonRecu(CASTOR, P4), evaluee(MESANGE, P4, 45)],
            evaluations: [evaluation(MESANGE, P4, '2026-10-28')]
        }));
        // Castor : deux faits. Mésange : un fait d'aujourd'hui. Suricate : un fait du 23.
        expect(noms(liste)).toEqual(['Castor', 'Mésange', 'Suricate']);
        expect(faits(liste, 'Castor')).toEqual(['Absences aux deux derniers cours', 'Artefact 4 non remis, attendu lundi']);
    });

    it('un fait sur un·e élève qui n’est plus dans le groupe ne fait pas de ligne', () => {
        expect(Cartes._aSurveiller(lu({ lignes: [{ da: '9999999', productionId: 'P4', _workflow: 'non-recu' }] }))).toEqual([]);
    });

    it('la carte : trois lignes au plus, puis « et N autres » ; vide, elle le dit ; jamais « difficulté »', () => {
        const tous = [SURICATE, CASTOR, MESANGE, LOUTRE, HIBOU];
        const pleine = texte(Cartes.construire(lu({ lignes: tous.map((e) => nonRecu(e, P4)) }))[2]);
        expect(pleine).toContain('À surveiller cette semaine');
        expect(pleine.match(/non remis, attendu lundi/g)).toHaveLength(3);
        expect(pleine).toContain('et 2 autres');
        expect(pleine).not.toMatch(/difficult/i);
        expect(texte(Cartes.construire(lu())[2])).toBe('À surveiller cette semaine Rien de particulier dans les sept derniers jours.');
    });
});

/* ------------------------------------------------------------------ 3. Productions, temps, notes */
describe('« Tes productions » : ce qui s’en vient cette semaine, ce qui attend', () => {
    it('s’en vient : d’aujourd’hui au vendredi de la semaine regardée, échéance du groupe', () => {
        const autreGroupe = { id: 'P6', titre: 'Artefact 6', dateEcheance: '2026-10-29', echeancesParGroupe: { GC_fictif_B: { date: '2026-10-29' } } };
        const semaineProchaine = { id: 'P7', titre: 'Artefact 7', dateEcheance: '2026-11-02' };
        const viennent = Cartes._productionsQuiViennent(lu({ productions: [P2, P4, P5, autreGroupe, semaineProchaine] }), false);
        expect(viennent).toEqual([{ titre: 'Artefact 5', date: '2026-10-30' }]);
    });

    it('en semaine sans cours, sans échéance cette semaine : la prochaine échéance ; en semaine de cours : rien', () => {
        const p7 = { id: 'P7', titre: 'Artefact 7', dateEcheance: '2026-11-09' };
        const p8 = { id: 'P8', titre: 'Artefact 8', dateEcheance: '2026-11-23' };
        expect(Cartes._productionsQuiViennent(lu({ productions: [p8, p7] }), true)).toEqual([{ titre: 'Artefact 7', date: '2026-11-09' }]);
        expect(Cartes._productionsQuiViennent(lu({ productions: [p8, p7] }), false)).toEqual([]);
    });

    it('la carte en semaine de cours : « S’en vient » puis « À évaluer », avec le temps lu', () => {
        const carte = texte(Cartes.construire(lu({ attente: [{ n: 11, titre: 'Artefact 4', ms: 99 * 60000 }] }))[1]);
        expect(carte).toBe('Tes productions S’en vient Artefact 5 À remettre vendredi 30 octobre Voir À évaluer 11 travaux · Artefact 4 Environ 1h39 d’évaluation Évaluer');
    });

    it('une échéance aujourd’hui se dit « aujourd’hui » ; un travail sans temps connu garde ses mots d’avant', () => {
        const p = { id: 'P9', titre: 'Artefact 9', dateEcheance: AUJ };
        const carte = texte(Cartes.construire(lu({ productions: [p], attente: [{ n: 1, titre: 'Artefact 4', ms: 0 }] }))[1]);
        expect(carte).toContain('À remettre aujourd’hui');
        expect(carte).toContain('1 travail · Artefact 4 Reçus, pas encore évalués');
    });

    it('vide, la carte le dit', () => {
        expect(texte(Cartes.construire(lu({ productions: [] }))[1])).toBe('Tes productions Rien à remettre cette semaine, et aucun travail reçu n’attend d’évaluation.');
    });
});

describe('le temps par jour d’ici la remise', () => {
    const h = (n) => n * 3600000;
    it('temps total ÷ jours restants, arrondi aux cinq minutes', () => {
        expect(Cartes._tempsParJour([{ ms: h(7) }], 6)).toBe(70 * 60000);          // 7 h sur 6 jours : 1h10
        expect(Cartes._tempsParJour([{ ms: h(1) }, { ms: h(1) }], 7)).toBe(15 * 60000);   // 17,1 min : 15
        expect(Cartes._tempsParJour([{ ms: 60000 }], 6)).toBe(5 * 60000);          // jamais zéro
    });
    it('muet si une production n’a pas de temps connu, s’il reste zéro jour, ou si rien n’attend', () => {
        expect(Cartes._tempsParJour([{ ms: h(7) }, { ms: 0 }], 6)).toBeNull();
        expect(Cartes._tempsParJour([{ ms: h(7) }], 0)).toBeNull();
        expect(Cartes._tempsParJour([], 6)).toBeNull();
    });
});

describe('« Notes à regarder avant la remise »', () => {
    const FIN = { moment: 'fin', lundi: '2026-12-14', joursRestants: 6, limite: '2026-12-22', natureLimite: 'remise' };
    const notes = { [SURICATE.da]: 80, [CASTOR.da]: 59.6, [MESANGE.da]: 63, [LOUTRE.da]: 63.1, [HIBOU.da]: null };
    const enFin = (plus = {}) => lu(Object.assign({ isoAuj: '2026-12-16', lundi: '2026-12-14', moment: FIN, noteDuCours: (da) => notes[da] }, plus));

    it('non remis de tout le trimestre, et note à trois points ou moins du seuil, de part et d’autre', () => {
        const liste = Cartes._notesARegarder(enFin({ lignes: [nonRecu(SURICATE, P2), nonRecu(SURICATE, P4), nonRecu(HIBOU, P4)] }));
        // Mésange (63) est à trois points : elle y est. Loutre (63,1) n'y est pas. Hibou : sans note affichée, mais un non-remis.
        expect(noms(liste).sort()).toEqual(['Castor', 'Hibou', 'Mésange', 'Suricate']);
        expect(faits(liste, 'Suricate')).toEqual(['2 productions non remises']);
        expect(faits(liste, 'Hibou')).toEqual(['Une production non remise']);
        expect(faits(liste, 'Castor')).toEqual(['59,6 %, tout près du seuil de réussite']);
    });

    it('un·e élève = une ligne ; deux faits d’abord, puis la note la plus près du seuil', () => {
        const liste = Cartes._notesARegarder(enFin({ lignes: [nonRecu(MESANGE, P4)] }));
        expect(noms(liste)).toEqual(['Mésange', 'Castor']);
        expect(faits(liste, 'Mésange')).toEqual(['Une production non remise', '63 %, tout près du seuil de réussite']);
    });

    it('le repère est la NOTE DE PASSAGE, pas le seuil minimal de réussite de l’échelle (Grégoire, 25 déc. 2026)', () => {
        // Échelle au seuil de 65, passage à 60 : 59,6 est tout près ; 66 (à un point du seuil de l'échelle) ne l'est pas.
        const liste = Cartes._notesARegarder(enFin({ seuil: 65, notePassage: 60, noteDuCours: (da) => (da === CASTOR.da ? 59.6 : 66) }));
        expect(noms(liste)).toEqual(['Castor']);
        expect(Cartes._notesARegarder(enFin({ notePassage: null }))).toEqual([]);   // sans note de passage lisible : muet
    });

    it('une note qui ne s’affiche pas ailleurs ne fait aucune ligne', () => {
        expect(Cartes._notesARegarder(enFin({ noteDuCours: () => null }))).toEqual([]);
    });

    it('les trois cartes de la fin : les jours restants, ce qu’il reste à évaluer et son temps par jour, les notes', () => {
        const [a, b, c] = Cartes.construire(enFin({ attente: [{ n: 28, titre: 'Évaluation terminale', ms: 7 * 3600000 }] })).map(texte);
        expect(a).toBe('Tes cours sont terminés. Il reste 6 jours avant la remise des notes, le mardi 22 décembre.');
        expect(b).toBe('Ce qu’il reste à évaluer 28 travaux · Évaluation terminale Environ 7h d’évaluation Évaluer Soit environ 1h10 par jour d’ici la remise.');
        expect(c).toBe('Notes à regarder avant la remise Castor L. 59,6 %, tout près du seuil de réussite Voir Mésange L. 63 %, tout près du seuil de réussite Voir Voir mes résultats');
    });

    it('sans date de remise des notes, la carte parle de la fin du trimestre ; le dernier jour, elle le dit', () => {
        const fin = Object.assign({}, FIN, { natureLimite: 'fin', joursRestants: 1 });
        const [a, , c] = Cartes.construire(enFin({ moment: fin })).map(texte);
        expect(a).toContain('Il reste 1 jour avant la fin du trimestre, le mardi 22 décembre.');
        expect(c).toContain('Notes à regarder avant la fin du trimestre');
        const dernier = Object.assign({}, FIN, { joursRestants: 0 });
        expect(texte(Cartes.construire(enFin({ moment: dernier }))[0])).toBe('Tes cours sont terminés. La remise des notes, c’est aujourd’hui.');
    });

    it('vides, les deux cartes de la fin le disent', () => {
        const [, b, c] = Cartes.construire(enFin({ noteDuCours: () => 80 })).map(texte);
        expect(b).toBe('Ce qu’il reste à évaluer Aucun travail reçu n’attend d’évaluation.');
        expect(c).toBe('Notes à regarder avant la remise Aucune production non remise, et aucune note tout près du seuil de réussite. Voir mes résultats');
    });
});

/* ------------------------------------------------------------------ 4. Les cartes de chaque moment */
describe('la première carte et « Pour le retour »', () => {
    const SEANCES = [
        { date: '2026-10-26', debut: '13:00', nom: 'A', numeroSemaine: 9 }, { date: '2026-10-28', debut: '13:00', local: '1709', nom: 'B', numeroSemaine: 9 },
        { date: '2026-11-02', debut: '13:00', nom: 'A', numeroSemaine: 10 }, { date: '2026-11-04', debut: '08:30', nom: 'B', numeroSemaine: 10 }
    ];
    const LECONS = { '2026-10-28': { titre: 'Relever les procédés <d’écriture>', metadata: { objectifs: [{ id: 'o1', texte: ' ' }, { id: 'o2', texte: 'lier un procédé à son effet sur le lecteur' }] } }, '2026-11-02': { titre: 'Le narrateur et son point de vue' } };
    const avecSeances = (plus = {}) => lu(Object.assign({ seances: SEANCES, lecon: (s) => LECONS[s.date] || null }, plus));

    it('un jour de cours : l’heure, le groupe, le local ; « Au programme », le rang de la séance et le premier objectif écrit', () => {
        const html = Cartes.construire(avecSeances())[0];
        expect(texte(html)).toBe('13 h · Gr. 00042 · local 1709 Au programme Relever les procédés &lt;d’écriture&gt; Séance 2 sur 4. Objectif : lier un procédé à son effet sur le lecteur. Saisir les présences Voir la leçon');
        expect(html).not.toContain('<d’écriture>');   // un titre saisi est échappé
    });

    it('un jour de cours sans leçon prévue : « Rien n’est encore prévu », et « Préparer »', () => {
        expect(texte(Cartes.construire(avecSeances({ lecon: () => null }))[0])).toBe('13 h · Gr. 00042 · local 1709 Au programme Rien n’est encore prévu Séance 2 sur 4. Saisir les présences Préparer');
    });

    it('une semaine de cours, un jour sans cours : le prochain cours et sa leçon', () => {
        expect(texte(Cartes.construire(avecSeances({ isoAuj: '2026-10-29' }))[0])).toBe('Pas de cours aujourd’hui. Prochain cours : lundi 2 novembre, 13 h. Leçon du lundi 2 Le narrateur et son point de vue Séance 3 sur 4. Voir la leçon');
    });

    it('un congé : son motif, puis la date et l’heure du retour ; « Pour le retour », les deux prochaines leçons', () => {
        const moment = { moment: 'sans-cours', lundi: '2026-10-26', conge: { motif: 'Action de grâce' }, semaine: { nature: 'cours' } };
        const [a, , c] = Cartes.construire(avecSeances({ isoAuj: '2026-10-29', moment })).map(texte);
        expect(a).toBe('Congé : Action de grâce. Tes cours reprennent lundi 2 novembre, à 13 h .');
        expect(c).toBe('Pour le retour Leçon du lundi 2 Le narrateur et son point de vue Voir Leçon du mercredi 4 Rien n’est encore prévu Préparer');
    });

    it('une semaine sans cours, sans congé ce jour-là : la semaine est nommée ; sans séance à venir, « Pour le retour » le dit', () => {
        const moment = { moment: 'sans-cours', lundi: '2026-10-12', conge: null, semaine: { lundi: '2026-10-12', nature: 'sans-cours' } };
        const [a, , c] = Cartes.construire(lu({ isoAuj: '2026-10-13', moment })).map(texte);
        expect(a).toBe('Semaine sans cours.');
        expect(c).toBe('Pour le retour Aucune séance à venir dans l’horaire de ce groupe.');
    });

    it('`inconnu`, et `entre` sans trimestre terminé : ce module ne rend rien, l’accueil garde ses cartes d’avant (lot D : `entre` a ses cartes, voir accueil-entre-deux-trimestres-2026-12-27)', () => {
        expect(Cartes.construire(lu({ moment: { moment: 'entre' } }))).toBeNull();
        expect(Cartes.construire(lu({ moment: { moment: 'inconnu' } }))).toBeNull();
        expect(['cours', 'sans-cours', 'fin', 'entre', 'inconnu'].map(Cartes.couvre)).toEqual([true, true, true, true, false]);
    });
});

describe('l’accueil choisit ses cartes selon le moment, en lecture seule', () => {
    const cadre = { dateDebut: '2026-08-24', finCours: '2026-12-11', finTrimestre: '2026-12-22', remiseNotes: '2026-12-22' };
    const cours = (n) => ({ statut: 'cours', numeroSemaine: n });
    const seances = { '2026-10-26': [{ debut: '13:00', fin: '15:50', nom: 'A', numeroSemaine: 9 }], '2026-10-28': [{ debut: '13:00', fin: '15:50', local: '1709', nom: 'B', numeroSemaine: 9 }] };
    const store = (plus = {}) => Object.assign({
        seances, a2026_groupesCours: [GC], a2026_cadreCalendrier: cadre,
        a2026_calendrierComplet: { '2026-10-26': cours(9), '2026-10-28': cours(9) },
        a2026_productions: [P4, P5], a2026_presences: [absent(SURICATE, '2026-10-21'), absent(SURICATE, '2026-10-26')]
    }, plus);
    const globaux = (lignes) => ({
        _construireLignesEvaluations: () => lignes, _calculerStatutWorkflow: (l) => l._workflow,
        ligneDeReussite: () => 65, reperesPerformance: () => ({ passage: 60, suffisance: 65 }), calculerTousLesIndices: () => ({ P: 59.6 }), noteDuCoursAffichee: (da, i) => i.P
    });
    // Aucun `setSync` sur ce faux `db` : une écriture de l'accueil jetterait.
    const cartes = (s, quand, lignes = [], plus = {}, gc = GC) => {
        const donnees = { lignes, productions: s.a2026_productions, etudiants: [SURICATE, CASTOR] };
        return chargerAccueil(s, Object.assign(globaux(lignes), plus))._cartesDuMoment(gc, s.seances, donnees, jour(quand));
    };

    it('en semaine de cours : les trois cartes neuves, avec la tête d’« Aujourd’hui »', () => {
        const [a, b, c] = cartes(store(), '2026-10-28', [nonRecu(CASTOR, P4)]).map(texte);
        expect(a).toContain('Aujourd’hui Mercredi 28 octobre 13 h · Gr. 00042 · local 1709 Au programme');
        expect(b).toContain('Tes productions S’en vient Artefact 5 À remettre vendredi 30 octobre');
        expect(c).toBe('À surveiller cette semaine Suricate L. Absences aux deux derniers cours Voir Castor L. Artefact 4 non remis, attendu lundi Voir');
    });

    it('de la fin des cours à la remise : la note du cours lue telle qu’elle s’affiche, la note retenue d’abord', () => {
        const [a, , c] = cartes(store(), '2026-12-16').map(texte);
        expect(a).toContain('Il reste 6 jours avant la remise des notes, le mardi 22 décembre.');
        expect(c).toContain('Suricate L. 59,6 %, tout près du seuil de réussite Voir Castor L. 59,6 %, tout près du seuil de réussite');
        // Une note retenue (fixée par l'enseignant·e) prime sur la note calculée.
        const NoteRetenue = { pour: (da) => (da === SURICATE.da ? { retenue: true, note: 75 } : { retenue: false, note: null }) };
        const avecRetenue = texte(cartes(store(), '2026-12-16', [], { NoteRetenue })[2]);
        expect(avecRetenue).not.toContain('Suricate');
        expect(avecRetenue).toContain('Castor L. 59,6 %');
    });

    it('entre deux trimestres sans trimestre terminé au registre, sans dates, sans groupe ou sans horaire : null, les cartes d’avant restent', () => {
        expect(cartes(store(), '2027-01-05')).toBeNull();                                   // entre, le registre des trimestres est vide
        expect(cartes(store({ a2026_cadreCalendrier: {} }), '2026-10-28')).toBeNull();      // inconnu
        expect(cartes(store({ seances: {} }), '2026-10-28')).toBeNull();                    // horaire pas calculé
        expect(cartes(store(), '2026-10-28', [], {}, null)).toBeNull();                      // aucun groupe actif
    });
});
