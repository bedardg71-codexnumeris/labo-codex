/**
 * PRÉPARER LA COMPARAISON, LES RÈGLES (29 déc. 2026) — js/pratiques/preparation-comparaison.js, le module RÉEL.
 * Consigne : plans de travail/CONSIGNE-2026-12-29-comparaison-parcours-guide.md (§ 2). Données fictives seulement.
 * CONTRE-ÉPREUVES : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const fenetre = chargerScript('js/pratiques/preparation-comparaison.js');
const R = chargerScript('js/pratiques/resume-cohorte.js').ResumeCohorte;
fenetre.ResumeCohorte = R;
fenetre.ordonnerNiveauxParPlage = (l) => (l || []).filter((n) => typeof n.min === 'number').slice().sort((a, b) => a.min - b.min).map((n, i) => ({ code: String(n.code).toUpperCase(), nom: n.nom, min: n.min, rang: i }));
const P = fenetre.PreparationComparaison;

const niveaux = () => [{ code: 'I', nom: 'Insuffisant', min: 0 }, { code: 'D', nom: 'Développement', min: 60 }, { code: 'M', nom: 'Maîtrisé', min: 75 }];
const echelle = (id, plus) => Object.assign({ id, nom: 'Échelle ' + id, niveaux: niveaux() }, plus || {});
const doc = (echelles, pratiques) => ({ bibliotheques: { echelles, pratiques: pratiques || [] } });
const copies = (...ids) => ids.map((echelleId) => ({ echelleId }));

describe('les échelles citées et leur état', () => {
    const d = doc([
        echelle('SANS'), echelle('DEUX', { seuilSuffisance: 'D', seuilMaitrise: 'M' }), echelle('UN', { seuilSuffisance: 'D' }),
        echelle('JAMAIS'), echelle('LOCALE', { idOriginal: 'ORIGINE' }), echelle('VIDE', { niveaux: [{ code: 'A', nom: 'Sans plage' }] })
    ], [{ id: 'p1', config: { echelle: { nom: 'Dans la pratique', niveaux: niveaux() } } }]);

    it('seules les échelles citées paraissent, de la plus citée à la moins citée, avec leur compte', () => {
        const r = P.echellesCitees(d, copies('SANS', 'DEUX', 'DEUX'));
        expect(r.map((f) => [f.id, f.nombre, f.etat])).toEqual([['DEUX', 2, 'complete'], ['SANS', 1, 'sans-seuils']]);
    });
    it('l’ordre ne dépend pas de celui des copies', () => {
        const ordre = (...ids) => P.echellesCitees(d, copies(...ids)).map((f) => f.id);
        expect(ordre('UN', 'SANS')).toEqual(ordre('SANS', 'UN'));
    });
    it('un seul seuil, aucune plage, absente, sans échelle citée, écrite dans la pratique : chacune a son état', () => {
        const etat = (id) => P.echellesCitees(d, copies(id))[0].etat;
        expect(etat('UN')).toBe('partielle');
        expect(etat('VIDE')).toBe('illisible');
        expect(etat('NULLE_PART')).toBe('introuvable');
        expect(etat('')).toBe('non-designee');
        expect(etat('pratique-p1')).toBe('dans-la-pratique');
    });
    it('une copie qui cite l’identifiant d’origine compte pour l’échelle du trimestre, sous l’identifiant de celle-ci', () => {
        const r = P.echellesCitees(d, copies('ORIGINE', 'LOCALE'));
        expect(r.map((f) => [f.id, f.nombre])).toEqual([['LOCALE', 2]]);
    });
    it('sans échelle citée, la seule échelle du trimestre est la bonne', () => {
        expect(P.echellesCitees(doc([echelle('SEULE')]), copies('', ''))[0]).toMatchObject({ id: 'SEULE', nombre: 2 });
    });
    it('la plus citée : ni une échelle absente, ni celle d’une pratique', () => {
        const r = P.echellesCitees(d, copies('NULLE_PART', 'NULLE_PART', 'NULLE_PART', 'pratique-p1', 'pratique-p1', 'SANS'));
        expect(P.plusCitee(r).id).toBe('SANS');
        expect(P.plusCitee([])).toBeNull();
    });
});

describe('une seule réponse par lot', () => {
    const memes = (a, b) => JSON.stringify(a.niveaux) === JSON.stringify(b.niveaux);
    const fiche = (id, nombre, plus) => ({ id, nom: id, nombre, echelle: echelle(id, plus), etat: 'sans-seuils' });
    it('mêmes niveaux, même réponse : un lot ; niveaux différents : un autre', () => {
        const autre = fiche('C', 1, { niveaux: niveaux().slice(1) });
        const l = P.lotsSansSeuils([fiche('A', 3), fiche('B', 2), autre], () => ({}), memes);
        expect(l.map((x) => [x.echelles.map((f) => f.id), x.nombre, x.regle])).toEqual([[['A', 'B'], 5, false], [['C'], 1, false]]);
    });
    it('une échelle dont le frère a déjà sa réponse n’en hérite pas', () => {
        const l = P.lotsSansSeuils([fiche('A', 3), fiche('B', 2)], (f) => (f.id === 'A' ? { suffisance: 'D', maitrise: 'M' } : {}), memes);
        expect(l.map((x) => [x.echelles[0].id, x.pose, x.regle])).toEqual([['A', true, true], ['B', false, false]]);
    });
    it('laisser sans repère règle le lot sans le poser ; un seul seuil ne règle rien', () => {
        expect(P.lotsSansSeuils([fiche('A', 3)], () => ({ laissee: true }), memes)[0]).toMatchObject({ pose: false, regle: true });
        expect(P.lotsSansSeuils([fiche('A', 3)], () => ({ suffisance: 'D' }), memes)[0]).toMatchObject({ pose: false, regle: false });
    });
    it('une échelle qui a déjà ses seuils n’entre dans aucun lot', () => {
        expect(P.lotsSansSeuils([Object.assign(fiche('A', 3), { etat: 'complete' })], () => ({}), memes)).toEqual([]);
    });
});

describe('les paires à demander', () => {
    const crit = (id, nom) => ({ id, nom, genre: 'critere', origines: [id], ponderations: [], descriptions: [], comptes: {} });
    const colonnes = (n) => Array.from({ length: n }, (_, i) => ({ cle: 't' + i, objets: [crit('s' + i, 'Structure')] }));
    const demander = (cols, gardees, refusees) => P.pairesADemander(R.aligner(cols, {}), gardees || {}, refusees || {});
    it('deux colonnes : une paire, cochée, pas encore gardée', () => {
        const r = demander(colonnes(2));
        expect(r.paires.map((p) => [p.nom, p.cochee, p.gardee])).toEqual([['Structure', true, false]]);
        expect(r.groupes.length).toBe(1);
    });
    it('trois colonnes : la paire que deux autres entraînent n’est pas demandée, et le critère fait une seule ligne', () => {
        const r = demander(colonnes(3));
        expect(r.paires.length).toBe(2);
        expect(r.groupes.map((g) => g.colonnes)).toEqual([[true, true, true]]);
    });
    it('une paire décochée reste montrée, et rien ne la refait par un autre chemin', () => {
        const toutes = R.aligner(colonnes(3), {}).propositions;
        const r = demander(colonnes(3), {}, { [toutes[0].cle]: true });
        expect(r.paires.filter((p) => !p.cochee).map((p) => p.cle)).toEqual([toutes[0].cle]);
        expect(r.groupes.length).toBe(2);
    });
    it('ce qui est confirmé donne au tableau les lignes annoncées', () => {
        const r = demander(colonnes(4));
        const paires = Object.fromEntries(r.paires.filter((p) => p.cochee).map((p) => [p.cle, {}]));
        expect(R.aligner(colonnes(4), paires).lignes.length).toBe(r.groupes.length);
    });
    it('deux critères de même nom dans une colonne : jamais deux dans la même case', () => {
        const cols = [{ cle: 'a', objets: [crit('x', 'Structure')] }, { cle: 'b', objets: [crit('y', 'Structure'), crit('z', 'Structure')] }];
        const r = demander(cols);
        expect(r.paires.length).toBe(1);
        expect(r.groupes.length).toBe(2);
    });
});

it('le nom d’un trimestre se lit de son identifiant ; un autre identifiant ne donne rien', () => {
    expect(['a2025', 'h2026', 'e2026', 'demo', ''].map(P.nomDuTrimestre)).toEqual(['Automne 2025', 'Hiver 2026', 'Été 2026', '', '']);
});

/*
 * CONTRE-ÉPREUVES (29 déc. 2026, jouées dans une copie du dépôt ; chacune a rougi)
 * 1. `echelleParId` sans `idOriginal` : « une copie qui cite l'identifiant d'origine ».
 * 2. `retenir` sans `contredit` : « une paire décochée reste montrée ».   3. Sans `seGenent` : « deux critères de même nom ».
 * 4. `echellesCitees` sans son tri : « de la plus citée à la moins citée » et « l'ordre ne dépend pas de celui des copies ».
 */
