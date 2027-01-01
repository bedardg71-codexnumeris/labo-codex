/**
 * LE RÉSUMÉ D'UNE COHORTE RELUE (28 déc. 2026) — js/pratiques/resume-cohorte.js, le module RÉEL.
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-28-ecran-comparaison-des-trimestres.md (§ 1, points 1, 4 et 5).
 * Décisions de Grégoire (28 déc. 2026) : D4 (réunion), D5 (trois étages), D7 et D10 (alignement), D6 (écart de seuils).
 *
 * Données fictives seulement : aucun nom, des identifiants de fichier inventés.
 * CONTRE-ÉPREUVES : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const R = chargerScript('js/pratiques/resume-cohorte.js').ResumeCohorte;

const objet = (id, nom, etat, plus) => Object.assign({ id, nom, etat }, plus || {});
const critere = (critereId, nom, ponderation) => ({ critereId, nom, ponderation, type: 'holistique' });
/** Un élève tel que le rend la relecture : ses objets, les critères de ses évaluations, sa note. */
function eleve(da, objets, o) {
    const q = o || {};
    return {
        da,
        objetsSuivis: { mode: q.mode || 'criteres', objets },
        jugement: { forme: q.forme || 'criteres', valeur: q.criteres ? [{ criteres: q.criteres }] : [] },
        note: { valeur: q.note === undefined ? null : q.note, constructible: q.note !== undefined && q.note !== null, position: { etat: q.zone || 'sansRepere', raison: q.raison || null } }
    };
}
const relecture = (coursId, pratiqueId, eleves) => ({ ok: true, groupe: { coursId }, pratique: { id: pratiqueId }, eleves });

describe('réunion de groupes (D4)', () => {
    it('même cours et même pratique : la réunion se fait', () => {
        expect(R.reunionPossible([relecture('c1', 'p1', []), relecture('c1', 'p1', [])])).toEqual({ ok: true, raison: null });
    });
    it('deux pratiques : refusée, et la raison le dit', () => {
        expect(R.reunionPossible([relecture('c1', 'p1', []), relecture('c1', 'p2', [])])).toEqual({ ok: false, raison: 'pratiques-differentes' });
    });
    it('deux cours : refusée, et la raison le dit', () => {
        expect(R.reunionPossible([relecture('c1', 'p1', []), relecture('c2', 'p1', [])])).toEqual({ ok: false, raison: 'cours-differents' });
    });
    it('un groupe sans pratique désignée ne se réunit pas à un groupe qui en a une', () => {
        const sans = { groupe: { coursId: 'c1', pratiqueDuGroupe: null }, pratique: null };
        expect(R.reunionPossible([relecture('c1', 'p1', []), sans]).raison).toBe('pratiques-differentes');
    });
});

describe('les trois étages (D5)', () => {
    const eleves = [
        eleve('E-A', [objet('structure', 'Structure', 'force'), objet('nuance', 'Nuance', 'defi')], { note: 82, zone: 'force', criteres: [critere('g1-c1', 'Structure', 30)] }),
        eleve('E-B', [objet('structure', 'Structure', 'progression'), objet('nuance', 'Nuance', 'defi')], { note: 61, zone: 'defi', criteres: [critere('g1-c1', 'Structure', 30), critere('g2-c1', 'STRUCTURE ', 30)] }),
        eleve('E-C', [objet('structure', 'Structure', 'sansRepere')], { note: 70, zone: 'progression' }),
        eleve('E-D', [objet('structure', 'Structure', 'force')], {})   // note non constructible
    ];
    const r = R.resumer([relecture('c1', 'p1', eleves.slice(0, 2)), relecture('c1', 'p1', eleves.slice(2))], {
        grilles: [{ id: 'g1', criteres: [{ id: 'g1-c1', description: 'Le plan du texte' }, { id: 'autre', description: 'Hors sujet' }] }]
    });

    it('1er janv. 2027 : ce que les fichiers ont laissé et que le calcul lit se réunit sans doublon ; rien, sinon', () => {
        expect(r.champsEcartesLus).toEqual([]);
        const a = Object.assign(relecture('c1', 'p1', eleves.slice(0, 2)), { champsEcartesLus: ['evaluationsSauvegardees.acceptable'] });
        const b = Object.assign(relecture('c1', 'p1', eleves.slice(2)), { champsEcartesLus: ['bibliotheques.pratiques.seuils', 'evaluationsSauvegardees.acceptable'] });
        expect(R.resumer([a, b]).champsEcartesLus).toEqual(['evaluationsSauvegardees.acceptable', 'bibliotheques.pratiques.seuils']);
    });
    it('les groupes réunis font une seule cohorte', () => {
        expect(r.eleves).toBe(4);
        expect(r.mode).toBe('criteres');
    });
    it('étage 1 : chaque objet compte ses élèves par état ; l’élève dont la lecture ne le porte pas est « sans repère »', () => {
        const [structure, nuance] = r.objets;
        expect(structure.comptes).toEqual({ defi: 0, progression: 1, force: 2, sansRepere: 1 });
        expect(nuance.comptes).toEqual({ defi: 2, progression: 0, force: 0, sansRepere: 2 });
        r.objets.forEach((o) => expect(o.comptes.defi + o.comptes.progression + o.comptes.force + o.comptes.sansRepere).toBe(4));
    });
    it('un critère garde ses origines : les identifiants de ses critères de grille, lus par le nom', () => {
        expect(r.objets[0].origines).toEqual(['g1-c1', 'g2-c1']);
        expect(r.objets[0].ponderations).toEqual([30]);
        expect(r.objets[0].descriptions).toEqual(['Le plan du texte']);
        expect(r.objets[1].origines).toEqual([]);
    });
    it('étage 2 : les zones se comptent sur les notes constructibles', () => {
        expect(r.zones.comptes).toEqual({ defi: 1, progression: 1, force: 1, sansRepere: 0 });
    });
    it('étage 3 : médiane et étendue ; la note non constructible est comptée à part, jamais comme 0', () => {
        expect(r.notes).toEqual({ constructibles: 3, nonConstructibles: 1, mediane: 70, min: 61, max: 82 });
    });
    it('un nombre pair de notes : la médiane est le milieu des deux du centre', () => {
        const pair = R.resumer([relecture('c', 'p', [eleve('a', [], { note: 60 }), eleve('b', [], { note: 71 })])]);
        expect(pair.notes.mediane).toBe(65.5);
    });
    it('aucune note constructible : ni médiane ni étendue', () => {
        const vide = R.resumer([relecture('c', 'p', [eleve('a', [], {})])]);
        expect(vide.notes).toEqual({ constructibles: 0, nonConstructibles: 1, mediane: null, min: null, max: null });
    });
    it('le résumé ne porte aucun identifiant d’élève', () => {
        expect(JSON.stringify(r)).not.toMatch(/E-[A-D]/);
    });
});

describe('alignement des objets (D7, D10)', () => {
    const col = (cle, objets) => ({ cle, objets });
    const crit = (id, nom, origines, plus) => Object.assign({ id, nom, genre: 'critere', origines, ponderations: [25], descriptions: ['d'], comptes: {} }, plus || {});

    it('même identifiant et mêmes origines : une seule ligne, d’office', () => {
        const a = R.aligner([col('t1', [crit('structure', 'Structure', ['x1'])]), col('t2', [crit('structure', 'Structure', ['x1'])])]);
        expect(a.lignes.length).toBe(1);
        expect(a.lignes[0].cellules.every(Boolean)).toBe(true);
        expect(a.propositions).toEqual([]);
    });
    it('même nom, origines différentes : deux lignes sans vis-à-vis, et une proposition avec ses signaux', () => {
        const a = R.aligner([
            col('t1', [crit('structure', 'Structure', ['x1'])]),
            col('t2', [crit('structure', 'Structure', ['y9'], { ponderations: [40], descriptions: ['autre'] })])
        ]);
        expect(a.lignes.map((l) => l.cellules.map(Boolean))).toEqual([[true, false], [false, true]]);
        expect(a.propositions.length).toBe(1);
        expect(a.propositions[0].signaux).toEqual({ identifiants: true, description: true, ponderation: true });
    });
    it('la paire confirmée réunit les deux objets sur une ligne ; la proposition disparaît', () => {
        const colonnes = [col('t1', [crit('structure', 'Structure', ['x1'])]), col('t2', [crit('structure', 'Structure', ['y9'])])];
        const proposee = R.aligner(colonnes).propositions[0];
        const a = R.aligner(colonnes, { [proposee.cle]: true });
        expect(a.lignes.length).toBe(1);
        expect(a.lignes[0].confirmee).toBe(true);
        expect(a.propositions).toEqual([]);
    });
    it('des noms différents ne sont jamais proposés', () => {
        const a = R.aligner([col('t1', [crit('structure', 'Structure', ['x1'])]), col('t2', [crit('rigueur', 'Rigueur', ['x2'])])]);
        expect(a.lignes.length).toBe(2);
        expect(a.propositions).toEqual([]);
    });
    it('un critère et une cible de même nom ne sont pas proposés (la table critères et cibles est un autre lot)', () => {
        const cible = { id: 'c1', nom: 'Structure', genre: 'cible', origines: [], ponderations: [], descriptions: [], comptes: {} };
        const a = R.aligner([col('t1', [crit('structure', 'Structure', ['x1'])]), col('t2', [cible])]);
        expect(a.propositions).toEqual([]);
    });
    it('une ligne ne porte qu’un objet par colonne, même si deux paires confirmées le voudraient', () => {
        const colonnes = [
            col('t1', [crit('structure', 'Structure', ['x1'])]),
            col('t2', [crit('structure', 'Structure', ['y9']), crit('plan', 'Plan', ['y8'])])
        ];
        const paires = { [R.clePaire('t1|structure', 't2|structure')]: true, [R.clePaire('t1|structure', 't2|plan')]: true };
        const a = R.aligner(colonnes, paires);
        a.lignes.forEach((l) => expect(l.cellules.length).toBe(2));
        expect(a.lignes.length).toBe(2);
    });
    it('quatre colonnes : les cibles de même identifiant s’alignent, une colonne vide garde sa case vide', () => {
        const cible = (id) => ({ id, nom: 'Lire', genre: 'cible', origines: [], ponderations: [], descriptions: [], comptes: {} });
        const a = R.aligner([col('t1', [cible('c1')]), col('t2', []), col('t3', [cible('c1')]), col('t4', [cible('c1')])]);
        expect(a.lignes.length).toBe(1);
        expect(a.lignes[0].cellules.map(Boolean)).toEqual([true, false, true, true]);
    });
});

describe('seuils d’une échelle et écart entre colonnes (D6)', () => {
    const niveaux = [{ code: 'I', nom: 'Insuffisant', min: 0 }, { code: 'D', nom: 'Développement', min: 65 }, { code: 'M', nom: 'Maîtrisé', min: 75 }];
    it('les deux seuils, chacun avec le bas de sa plage', () => {
        expect(R.seuilsDeLEchelle({ niveaux, seuilSuffisance: 'd', seuilMaitrise: 'M' })).toEqual({
            suffisance: { code: 'D', nom: 'Développement', min: 65 }, maitrise: { code: 'M', nom: 'Maîtrisé', min: 75 }
        });
    });
    it('une échelle sans seuils : rien', () => {
        expect(R.seuilsDeLEchelle({ niveaux })).toBe(null);
        expect(R.seuilsDeLEchelle(null)).toBe(null);
    });
    it('écart : seulement entre deux colonnes qui portent des seuils différents', () => {
        const a = R.seuilsDeLEchelle({ niveaux, seuilSuffisance: 'D', seuilMaitrise: 'M' });
        const b = R.seuilsDeLEchelle({ niveaux, seuilSuffisance: 'I', seuilMaitrise: 'M' });
        expect(R.ecartDeSeuils([a, a])).toBe(false);
        expect(R.ecartDeSeuils([a, null])).toBe(false);
        expect(R.ecartDeSeuils([a, null, b])).toBe(true);
    });
});

/* CONTRE-ÉPREUVES (28 déc. 2026), chacune jouée puis défaite sur js/pratiques/resume-cohorte.js :
 *   1. `_compterLesNotes` : `else nonConstructibles++` retiré, la note absente poussée comme 0
 *      → « étage 3 : … jamais comme 0 » ROUGE (médiane 65,5 au lieu de 70).
 *   2. `_identiques` : `&& _memesOrigines(a, b)` retiré
 *      → « même nom, origines différentes… » ROUGE (une seule ligne, aucune proposition).
 *   3. `reunionPossible` : le test des pratiques retiré
 *      → « deux pratiques : refusée… » ROUGE.
 */
