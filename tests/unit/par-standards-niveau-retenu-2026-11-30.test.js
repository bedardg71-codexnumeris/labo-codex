/**
 * BANC (30 nov. 2026) — « PAR STANDARDS » : LE NIVEAU RETENU DEVIENT UN CHOIX (LE MEILLEUR OU LE PLUS RÉCENT).
 *
 * Rapport : plans de travail/RAPPORT-2026-11-30-par-standards-niveau-retenu.md.
 *
 * Sur les modules RÉELS (`note-cibles.js`, `inscriptions-cibles.js`, `ensembles-cibles.js`, `tableau-cibles.js`,
 * `profil-cibles.js`, `pratique-configurable.js`, le registre, `construction-attributs.js`, `pratiques-bibliotheque.js`,
 * `import-export.js`), l'ordre des niveaux et la valeur ponctuelle tirés du code réel (`_helpers/moteur-cibles.js`) :
 *   N0  sans réglage, avec « meilleur » ou une valeur inconnue : la lecture d'avant, identique ;
 *   N1  « le plus récent » : un niveau plus bas inscrit après un plus haut est retenu, et la note baisse ;
 *   N2  « dernière » : la date de la trace, puis le moment de l'écriture (deux du même jour ; une trace datée d'avant mais
 *       écrite après) ; l'ordre de stockage n'y fait rien ;
 *   N3  annuler la dernière fait revenir la précédente ; une remarque sans niveau en dernier n'y entre pas ; un code absent
 *       de l'échelle en dernier n'est pas lu ;
 *   N4  le niveau « sans donnée » en dernier : la règle 11 telle quelle (en attente pendant la session, 0 % à l'arrêt) ;
 *   N5  le double seuil allumé ; l'arrêt des notes ;
 *   N6  le compte des notes qui changent, par le calcul lui-même ;
 *   N7  les lecteurs suivent : la pratique (`calculerPerformance`, le récit), le tableau (la case, la légende,
 *       l'historique qui dit qu'un niveau plus élevé a déjà été démontré), le profil, le Comparateur ;
 *   N8  le voyage : emporter puis déposer, la bibliothèque, la liste blanche d'un fichier ; une pratique sans le réglage
 *       arrive sans lui ;
 *   N9  les textes du réglage, mot pour mot.
 *
 * Données fictives (Zoé Fictive, Yan Inventé, Léa Imaginaire). BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const echapperHtml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const ZOE = '2100001';
const YAN = '2100002';
const LEA = '2100003';
const ENS = 'ENS1';
const ECHELLE = { id: 'ECH-banc', nom: 'Échelle du banc', niveaux: [
    { code: '0', nom: 'Données insuffisantes', min: 0, max: 12.49, valeurCalcul: 0 }, { code: '1', nom: 'En apprentissage', min: 12.5, max: 37.49, valeurCalcul: 25 },
    { code: '2', nom: 'Ça y est presque', min: 37.5, max: 62.49, valeurCalcul: 50 }, { code: '3', nom: 'Acquis', min: 62.5, max: 87.49, valeurCalcul: 75 },
    { code: '4', nom: 'Avancé', min: 87.5, max: 100, valeurCalcul: 100 }] };
const CIBLES = [
    { id: 'cib-a', etiquette: 'Analyser', enonce: 'Analyser un texte.', poids: 1, terminale: false, criteres: [] },
    { id: 'cib-b', etiquette: 'Structurer', enonce: 'Organiser un propos.', poids: 1, terminale: false, criteres: [] },
    { id: 'cib-c', etiquette: 'Dissertation', enonce: 'Rédiger une dissertation.', poids: 2, terminale: true, criteres: [] }];
const CONF = { type: 'cibles', ensembleCiblesId: ENS, echelleId: ECHELLE.id, niveauSansDonnee: '0' };
const RECENT = Object.assign({}, CONF, { niveauRetenu: 'recent' });
const MEILLEUR = Object.assign({}, CONF, { niveauRetenu: 'meilleur' });

let n = 0;
/** Une inscription ; `ecrite` : le moment de l'écriture (par défaut, midi de sa date). */
const I = (da, cibleId, niveau, date, extra) => Object.assign({ id: 'I' + (++n), type: 'inscription', da, ensembleId: ENS, cibleId, niveau,
    echelleId: niveau === null ? null : ECHELLE.id, date, horodatage: date + 'T12:00:00.000Z', productionId: null,
    noteBreve: niveau === null ? 'une remarque' : '', criteres: [] }, extra || {});
const A = (inscription, date = '2026-11-15', raison = '') => ({ id: 'A' + (++n), type: 'annulation', inscriptionId: inscription.id, da: inscription.da,
    ensembleId: ENS, cibleId: inscription.cibleId, date, horodatage: date + 'T13:00:00.000Z', raison });

/* ================================================================ Le moteur, sur un magasin témoin */
function monter({ inscriptions = [], cibles = CIBLES, echelle = ECHELLE, autres = {} } = {}) {
    const store = Object.assign({ test_ensemblesCibles: [{ id: ENS, coursId: null, cibles: clone(cibles) }], test_echellesTemplates: [clone(echelle)],
        test_inscriptionsCibles: clone(inscriptions) }, autres);
    const ecrites = [];
    const db = { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)),
        setSync: (k) => { ecrites.push(k); }, get: async () => null, set: async (k) => { ecrites.push(k); } };
    const win = { echapperHtml };
    const globaux = { db, cle: (k) => 'test_' + k, echapperHtml, ...fonctionsDeLEchelle(),
        obtenirEchelleResolue: (id) => clone((store.test_echellesTemplates || []).find(e => e.id === id) || null) };
    chargerScript('js/pratiques/ensembles-cibles.js', globaux, win);
    chargerScript('js/pratiques/inscriptions-cibles.js', globaux, win);
    chargerScript('js/pratiques/note-cibles.js', globaux, win);
    return { win, NC: win.NoteCibles, store, ecrites, globaux, eleve: (da, c = CONF) => win.NoteCibles.lireEleve(c, da) };
}
const ligne = (eleve, cibleId) => eleve.retenue.lignes.find(l => l.cible.id === cibleId);
const retenu = (m, da, cibleId, c) => { const l = ligne(m.eleve(da, c), cibleId); return l.retenu ? l.retenu.niveau : null; };

/* ================================================================ N0 — l'équivalence */
describe('N0 · sans le réglage, avec « meilleur » ou une valeur inconnue : la lecture d\'avant, identique', () => {
    it('lireRegleRetenu : absent, vide, « meilleur », inconnu, une chaîne piégée → « meilleur » ; seul « recent » → « recent »', () => {
        const { NC } = monter();
        for (const c of [undefined, null, {}, { niveauRetenu: '' }, { niveauRetenu: 'meilleur' }, { niveauRetenu: 'RECENT' },
            { niveauRetenu: '<img src=x>' }, { niveauRetenu: ['recent'] }]) expect(NC.lireRegleRetenu(c)).toBe('meilleur');
        expect(NC.lireRegleRetenu({ niveauRetenu: 'recent' })).toBe('recent');
    });
    it('les mêmes inscriptions : sans réglage, « meilleur » et une valeur inconnue rendent les mêmes niveaux, les mêmes notes', () => {
        const insc = [I(ZOE, 'cib-a', '4', '2026-10-01'), I(ZOE, 'cib-a', '2', '2026-11-10'), I(ZOE, 'cib-b', '3', '2026-10-01'),
            I(ZOE, 'cib-c', '3', '2026-10-01'), I(ZOE, 'cib-c', '1', '2026-11-01')];
        const m = monter({ inscriptions: insc });
        const sans = m.eleve(ZOE, CONF);
        for (const c of [MEILLEUR, Object.assign({}, CONF, { niveauRetenu: 'autre' })]) {
            const e = m.eleve(ZOE, c);
            expect(e.retenue.lignes.map(l => l.retenu && l.retenu.id)).toEqual(sans.retenue.lignes.map(l => l.retenu && l.retenu.id));
            expect(e.note.note).toBe(sans.note.note);
        }
        expect(sans.note.note).toBe(81.25);   // (100 + 75 + 75 × 2) / 4, la valeur des bancs d'avant
        expect(sans.regle).toBe('meilleur');
    });
});

/* ================================================================ N1 — le plus récent */
describe('N1 · « le plus récent » : un niveau plus bas inscrit après un plus haut est retenu', () => {
    it('« Avancé » le 1er oct., « Ça y est presque » le 10 nov. : le retenu est 2 ; sous « meilleur », 4', () => {
        const m = monter({ inscriptions: [I(ZOE, 'cib-a', '4', '2026-10-01'), I(ZOE, 'cib-a', '2', '2026-11-10')] });
        expect(retenu(m, ZOE, 'cib-a', CONF)).toBe('4');
        const l = ligne(m.eleve(ZOE, RECENT), 'cib-a');
        expect(l.retenu.niveau).toBe('2');
        expect(l.niveau.nom).toBe('Ça y est presque');
        expect(l.regle).toBe('recent');
        expect(l.plusHautDemontre, 'un niveau plus élevé a déjà été démontré').toBe(true);
        expect(l.plusHaut.niveau).toBe('4');
        expect(l.dernierPlusBas, 'le dernier EST le retenu').toBe(false);
    });
    it('la note suit : 2 cibles complètes, la plus récente plus basse fait baisser la note', () => {
        const insc = [I(ZOE, 'cib-a', '4', '2026-10-01'), I(ZOE, 'cib-a', '2', '2026-11-10'), I(ZOE, 'cib-b', '3', '2026-10-01'), I(ZOE, 'cib-c', '3', '2026-10-01')];
        const m = monter({ inscriptions: insc });
        expect(m.eleve(ZOE, CONF).note.note).toBe(81.25);    // (100 + 75 + 150) / 4
        expect(m.eleve(ZOE, RECENT).note.note).toBe(68.75);  // (50 + 75 + 150) / 4
    });
    it('un niveau plus haut inscrit après : retenu sous les deux règles ; rien de « plus élevé » à dire', () => {
        const m = monter({ inscriptions: [I(ZOE, 'cib-a', '2', '2026-10-01'), I(ZOE, 'cib-a', '3', '2026-11-10')] });
        const l = ligne(m.eleve(ZOE, RECENT), 'cib-a');
        expect(l.retenu.niveau).toBe('3');
        expect(l.plusHautDemontre).toBe(false);
        expect(retenu(m, ZOE, 'cib-a', CONF)).toBe('3');
    });
});

/* ================================================================ N2 — « dernière » */
describe('N2 · « dernière » : la date de la trace, puis le moment de l\'écriture ; l\'ordre de stockage n\'y fait rien', () => {
    it('deux inscriptions du même jour : celle écrite plus tard est retenue, dans les deux ordres de stockage', () => {
        const matin = I(ZOE, 'cib-a', '4', '2026-11-10', { horodatage: '2026-11-10T09:00:00.000Z' });
        const soir = I(ZOE, 'cib-a', '1', '2026-11-10', { horodatage: '2026-11-10T17:00:00.000Z' });
        expect(retenu(monter({ inscriptions: [matin, soir] }), ZOE, 'cib-a', RECENT)).toBe('1');
        expect(retenu(monter({ inscriptions: [soir, matin] }), ZOE, 'cib-a', RECENT)).toBe('1');
    });
    it('une trace datée d\'avant mais écrite après : la date de la trace l\'emporte sur le moment de l\'écriture', () => {
        const recente = I(ZOE, 'cib-a', '1', '2026-11-10', { horodatage: '2026-11-10T12:00:00.000Z' });
        const tardive = I(ZOE, 'cib-a', '3', '2026-11-01', { horodatage: '2026-11-20T12:00:00.000Z' });   // saisie le 20, datée du 1er
        for (const ordre of [[recente, tardive], [tardive, recente]]) {
            const m = monter({ inscriptions: ordre });
            expect(retenu(m, ZOE, 'cib-a', RECENT), 'la plus récente PAR SA DATE').toBe('1');
            expect(retenu(m, ZOE, 'cib-a', CONF), 'sous « meilleur »').toBe('3');
        }
    });
});

/* ================================================================ N3 — annulation, remarque, code étranger */
describe('N3 · annuler la dernière fait revenir la précédente ; une remarque ou un code étranger en dernier n\'y entrent pas', () => {
    // Chaque cas commence par un « Avancé » plus ancien : sous « meilleur », il serait retenu ; le banc départage les règles.
    it('la dernière annulée : la précédente revient (pas la meilleure) ; l\'annulée reste dans l\'historique', () => {
        const avant = I(ZOE, 'cib-a', '2', '2026-10-01');
        const derniere = I(ZOE, 'cib-a', '1', '2026-11-10');
        const m = monter({ inscriptions: [I(ZOE, 'cib-a', '4', '2026-09-01'), avant, derniere, A(derniere, '2026-11-11', 'mauvaise copie')] });
        const l = ligne(m.eleve(ZOE, RECENT), 'cib-a');
        expect(l.retenu.id).toBe(avant.id);
        expect(l.annulees).toBe(1);
        expect(retenu(m, ZOE, 'cib-a', CONF)).toBe('4');
    });
    it('une remarque sans niveau en dernier : la dernière inscription qui PORTE un niveau est retenue', () => {
        const m = monter({ inscriptions: [I(ZOE, 'cib-a', '4', '2026-09-01'), I(ZOE, 'cib-a', '2', '2026-10-01'), I(ZOE, 'cib-a', null, '2026-11-20')] });
        const l = ligne(m.eleve(ZOE, RECENT), 'cib-a');
        expect(l.retenu.niveau).toBe('2');
        expect(l.remarques).toBe(1);
    });
    it('un code absent de l\'échelle en dernier n\'est pas lu (règle 6) : la précédente est retenue', () => {
        const m = monter({ inscriptions: [I(ZOE, 'cib-a', '4', '2026-09-01'), I(ZOE, 'cib-a', '2', '2026-10-01'), I(ZOE, 'cib-a', '9', '2026-11-20')] });
        const l = ligne(m.eleve(ZOE, RECENT), 'cib-a');
        expect(l.retenu.niveau).toBe('2');
        expect(l.horsEchelle).toBe(1);
    });
});

/* ================================================================ N4 — le niveau « sans donnée » en dernier */
describe('N4 · le niveau « sans donnée » en dernier : la règle 11 telle quelle', () => {
    const INSC = () => [I(ZOE, 'cib-a', '4', '2026-10-01'), I(ZOE, 'cib-a', '0', '2026-11-20'), I(ZOE, 'cib-b', '3', '2026-10-01'), I(ZOE, 'cib-c', '3', '2026-10-01')];
    it('pendant la session : la cible est en attente, pas de note ; sous « meilleur », la note se fait (4 retenu)', () => {
        const m = monter({ inscriptions: INSC() });
        const e = m.eleve(ZOE, RECENT);
        expect(ligne(e, 'cib-a')).toMatchObject({ sansDonnee: true, sansDonneeInscrit: true });
        expect(e.note).toMatchObject({ etat: 'attente', note: null });
        expect(e.note.enAttente.map(c => c.id)).toEqual(['cib-a']);
        expect(m.eleve(ZOE, CONF).note.note).toBe(81.25);
    });
    it('à l\'arrêt des notes : la cible compte pour 0 %', () => {
        const m = monter({ inscriptions: INSC() });
        const e = m.eleve(ZOE, Object.assign({}, RECENT, { notesFinales: true }));
        expect(e.note.etat).toBe('note');
        expect(e.note.note).toBe(56.25);   // (0 + 75 + 150) / 4
    });
});

/* ================================================================ N5 — double seuil, arrêt des notes */
describe('N5 · le double seuil et l\'arrêt des notes ne changent pas ; ils jouent sur le niveau retenu par la règle', () => {
    it('double seuil allumé : la terminale la plus récente est à 1 (25 %), sous le seuil de 60 → note plafonnée à 55', () => {
        const insc = [I(ZOE, 'cib-a', '4', '2026-10-01'), I(ZOE, 'cib-b', '4', '2026-10-01'),
            I(ZOE, 'cib-c', '4', '2026-10-01'), I(ZOE, 'cib-c', '1', '2026-11-20')];
        const m = monter({ inscriptions: insc });
        const ds = { doubleSeuil: { actif: true, seuil: 60, plafond: 55 } };
        const meilleur = m.eleve(ZOE, Object.assign({}, CONF, ds)).note;
        expect(meilleur).toMatchObject({ note: 100, plafonnement: { sousLeSeuil: false } });
        const recent = m.eleve(ZOE, Object.assign({}, RECENT, ds)).note;
        expect(recent.moyenne).toBe(62.5);   // (100 + 100 + 25 × 2) / 4
        expect(recent.plafonnement).toMatchObject({ moyenneTerminales: 25, sousLeSeuil: true, applique: true });
        expect(recent.note).toBe(55);
    });
    it('arrêt des notes : une cible sans donnée compte pour 0 % sous « le plus récent » comme avant', () => {
        const m = monter({ inscriptions: [I(ZOE, 'cib-a', '4', '2026-10-01'), I(ZOE, 'cib-a', '2', '2026-11-01')] });
        const session = m.eleve(ZOE, RECENT).note;
        expect(session.etat).toBe('attente');
        const arret = m.eleve(ZOE, Object.assign({}, RECENT, { notesFinales: true })).note;
        expect(arret.note).toBe(12.5);   // (50 + 0 + 0) / 4
    });
});

/* ================================================================ N6 — le compte des notes qui changent */
describe('N6 · le compte des notes qui changent se fait par le calcul lui-même', () => {
    const INSC = () => [
        // Zoé : 4 puis 2 sur « Analyser » ; ses trois cibles ont un niveau → sa note change.
        I(ZOE, 'cib-a', '4', '2026-10-01'), I(ZOE, 'cib-a', '2', '2026-11-10'), I(ZOE, 'cib-b', '3', '2026-10-01'), I(ZOE, 'cib-c', '3', '2026-10-01'),
        // Yan : des niveaux qui ne font que monter → la même note sous les deux règles.
        I(YAN, 'cib-a', '2', '2026-10-01'), I(YAN, 'cib-a', '3', '2026-11-10'), I(YAN, 'cib-b', '3', '2026-10-01'), I(YAN, 'cib-c', '3', '2026-10-01'),
        // Léa : 4 puis 1 sur « Analyser », mais deux cibles sans donnée → en attente sous les deux règles : pas de note qui change.
        I(LEA, 'cib-a', '4', '2026-10-01'), I(LEA, 'cib-a', '1', '2026-11-10')];
    it('« recent » : 1 (Zoé) ; la règle déjà en place : 0, sans calcul', () => {
        const m = monter({ inscriptions: INSC() });
        expect(m.NC.notesQuiChangent(CONF, 'recent')).toEqual({ nombre: 1, das: [ZOE] });
        expect(m.NC.notesQuiChangent(CONF, 'meilleur')).toEqual({ nombre: 0, das: [] });
        expect(m.NC.notesQuiChangent(RECENT, 'meilleur')).toEqual({ nombre: 1, das: [ZOE] });
    });
    it('un passage d\'une note à « en attente » compte (le niveau « sans donnée » en dernier)', () => {
        const m = monter({ inscriptions: [I(ZOE, 'cib-a', '4', '2026-10-01'), I(ZOE, 'cib-a', '0', '2026-11-10'), I(ZOE, 'cib-b', '3', '2026-10-01'), I(ZOE, 'cib-c', '3', '2026-10-01')] });
        expect(m.NC.notesQuiChangent(CONF, 'recent').nombre).toBe(1);
    });
    it('lecture seule : aucune écriture', () => {
        const m = monter({ inscriptions: INSC() });
        m.NC.notesQuiChangent(CONF, 'recent');
        expect(m.ecrites).toEqual([]);
    });
});

/* ================================================================ N7 — les lecteurs */
function monterEcran({ inscriptions = [], conf = CONF } = {}) {
    const dom = new JSDOM('<!doctype html><body><div id="hote"></div></body>');
    const doc = dom.window.document;
    const m = monter({ inscriptions });
    const win = m.win;
    const etudiants = [{ da: ZOE, nom: 'Fictive', prenom: 'Zoé' }, { da: YAN, nom: 'Inventé', prenom: 'Yan' }];
    const designation = { etat: 'ok', id: 'cib-banc', donnees: { id: 'cib-banc', nom: 'Par standards du banc', configuration: clone(conf) } };
    const globaux = Object.assign({}, m.globaux, { document: doc, Event: dom.window.Event, CSS: { escape: (s) => String(s).replace(/["\\]/g, '\\$&') },
        genererBadgePratiqueHTML: () => '<span class="badge-type-pratique">STD</span>',
        obtenirDonneesSelonMode: (k) => (k === 'groupeEtudiants' ? etudiants : []) });
    win.TableauNotation = { MOTS: { reglages: 'Réglages de la pratique', aucunEleve: 'Aucun·e étudiant·e.' },
        couleurSure: (c) => (c || 'var(--accent-primaire)'), rafraichirSiAffiche() {} };
    win.designerPratiqueActive = () => clone(designation);
    win.arrondirIndiceSurCent = (d) => Math.round(Math.round(d * 100 * 1e6) / 1e6);
    win.dateEnLettres = (d) => d.toISOString().slice(0, 10);
    chargerScript('js/tableau-cibles.js', globaux, win);
    chargerScript('js/profil-cibles.js', globaux, win);
    const ctx = { etat: 'cibles', pratiqueId: 'cib-banc', pratiqueNom: 'Par standards du banc', donnees: designation.donnees, etudiants, productions: [] };
    const hote = doc.getElementById('hote');
    hote.innerHTML = win.TableauCibles.construireHTML(ctx);
    win.TableauCibles.apresRendu(hote, ctx);
    return Object.assign(m, { TC: win.TableauCibles, PC: win.ProfilCibles, doc, hote, ctx });
}
const caseDe = (e, da, cibleId) => e.hote.querySelector(`.tc-case[data-da="${da}"][data-cible="${cibleId}"]`);

function monterPratique(inscriptions, conf) {
    const m = monter({ inscriptions, autres: { test_pratiquesConfigurables: [{ id: 'cib-banc', nom: 'Par standards du banc', type: 'cibles',
        calcul_note: { methode: 'niveaux_par_cible' }, dansBibliotheque: true, configuration: clone(conf) }] } });
    const win = m.win;
    win.PratiqueManager = {};
    const globaux = Object.assign({}, m.globaux, { resoudreModeleParId: () => null, PratiqueConfigurable: function (config) { return new win.PratiqueConfigurable(config); } });
    chargerScript('js/pratiques/pratique-configurable.js', globaux, win);
    chargerScript('js/pratiques/pratique-registre.js', globaux, win);
    return Object.assign(m, { p: win.obtenirPratiqueParId('cib-banc') });
}

describe('N7 · les lecteurs suivent le réglage', () => {
    const INSC = () => [I(ZOE, 'cib-a', '4', '2026-10-01'), I(ZOE, 'cib-a', '2', '2026-11-10'), I(ZOE, 'cib-b', '3', '2026-10-01'), I(ZOE, 'cib-c', '3', '2026-10-01')];
    it('la pratique : `calculerPerformance` et le récit rendent la note de la règle (la source de l\'export, du Comparateur, de l\'indice P)', () => {
        expect(monterPratique(INSC(), CONF).p.calculerPerformance(ZOE)).toBe(0.8125);
        const p = monterPratique(INSC(), RECENT).p;
        expect(p.calculerPerformance(ZOE)).toBe(0.6875);
        expect(p.decrireCalcul(ZOE).synthese.noteFinale).toBe(68.75);
    });
    it('le tableau : la case montre 2 ; la légende dit « le dernier niveau inscrit » ; la note de la rangée suit', () => {
        const e = monterEcran({ inscriptions: INSC(), conf: RECENT });
        expect(caseDe(e, ZOE, 'cib-a').querySelector('.tc-case-niveau').textContent).toBe('2');
        const legendes = [...e.hote.querySelectorAll('.tc-legende')].map(x => x.textContent);
        expect(legendes).toContain('Une case montre le niveau retenu : le dernier niveau inscrit. Le petit nombre dit combien d’inscriptions elle porte.');
        expect(legendes.join(' ')).not.toMatch(/ne redescend pas/);
        const rangee = [...e.hote.querySelectorAll('tbody tr')].find(tr => tr.querySelector('.tn-eleve').textContent === 'Zoé Fictive');
        expect(rangee.querySelector('.tc-note-valeur').textContent).toBe('68,8\u00a0%');
    });
    it('sans réglage, le tableau d\'avant : la case montre 4, la légende d\'avant', () => {
        const e = monterEcran({ inscriptions: INSC(), conf: CONF });
        expect(caseDe(e, ZOE, 'cib-a').querySelector('.tc-case-niveau').textContent).toBe('4');
        expect([...e.hote.querySelectorAll('.tc-legende')].map(x => x.textContent)).toContain(e.TC.MOTS.legende);
    });
    it('l\'historique : sous « le plus récent », il dit qu\'un niveau plus élevé a déjà été démontré ; plus jamais « ne redescend pas »', () => {
        const e = monterEcran({ inscriptions: INSC(), conf: RECENT });
        e.TC.ouvrirInscription(ZOE, 'cib-a', null);
        const f = e.doc.querySelector('.tc-fenetre');
        expect(f.querySelector('.tc-retenu').textContent).toContain('Niveau retenu : 2 · Ça y est presque, inscrit le');
        expect(f.querySelector('.tc-retenu-plus-bas')).toBeNull();
        expect(f.querySelector('.tc-retenu-plus-haut').textContent)
            .toBe('Un niveau plus élevé, 4 · Avancé (le 2026-10-01), a déjà été démontré : le niveau retenu est le plus récent.');
    });
    it('le profil : la note et la cible suivent la règle', () => {
        const e = monterEcran({ inscriptions: INSC(), conf: RECENT });
        const d = new JSDOM('<!doctype html><body>' + e.PC.panneau(ZOE) + '</body>').window.document;
        expect(d.querySelector('.pc-note-valeur strong').textContent).toBe('68,8\u00a0%');
        expect(d.querySelector('.pc-recit tbody tr th').textContent).toBe('Analyser');
        expect(d.querySelector('.pc-recit tbody tr td').textContent).toBe('2 · Ça y est presque');
        expect(d.querySelector('.pc-cible .tc-retenu-plus-haut')).not.toBeNull();
    });
    it('le Comparateur : la ligne « Reprises » dit la règle de la pratique', () => {
        const win = chargerScript('js/pratiques/construction-attributs.js', { formaterNombre: String, formaterPourcentage: (x) => x + ' %' }, {});
        const ligneReprises = (conf, contexte) => win.ConstructionAttributs.extraire({ type: 'cibles', calcul_note: { methode: 'niveaux_par_cible' },
            echelle: { niveaux: ECHELLE.niveaux }, configuration: conf }, contexte).attributs.find(r => r.axe === 'reprises').valeur;
        expect(ligneReprises(CONF, { cibles: CIBLES })).toBe('Le meilleur niveau démontré est retenu pour chaque cible ; une reprise ne le fait jamais baisser');
        expect(ligneReprises(RECENT, { cibles: CIBLES })).toBe('Le niveau le plus récent de chaque cible est retenu ; un niveau plus bas inscrit ensuite fait baisser la note');
        expect(ligneReprises(CONF, { cibles: CIBLES, regleRetenu: 'recent' }), 'la lecture du moteur, passée par le Comparateur, l\'emporte')
            .toBe('Le niveau le plus récent de chaque cible est retenu ; un niveau plus bas inscrit ensuite fait baisser la note');
    });
});

/* ================================================================ N8 — le voyage */
describe('N8 · le réglage voyage avec la pratique ; sans lui, elle arrive sans lui', () => {
    const PRAT = (conf) => ({ id: 'p-std', nom: 'Par standards fictive', calcul_note: { methode: 'niveaux_par_cible' }, jetons: { actif: false }, configuration: clone(conf) });
    function monterVoyage() {
        const store = { src_ensemblesCibles: [{ id: ENS, coursId: null, cibles: clone(CIBLES) }], src_echellesTemplates: [clone(ECHELLE)] };
        const db = dbBanc(store, []);
        let k = 0;
        const globaux = { db, cle: (c) => 'act_' + c, cleSource: (c, t) => t + '_' + c, genererIdUnique: (p) => p + 'neuf' + (++k),
            modifierEtAnnoncer: async (c, mutateur, defaut) => db.modifier(c, mutateur, defaut), echapperHtml };
        return chargerScript('js/pratiques/ensembles-cibles.js', globaux, {}).EnsemblesCibles;
    }
    it('emporter puis déposer (exporter, garder dans la bibliothèque, utiliser dans un autre trimestre) : « recent » revient', async () => {
        const EC = monterVoyage();
        const emportee = EC.emporter(PRAT(RECENT), 'src');
        expect(emportee.configuration.niveauRetenu).toBe('recent');
        const deposee = await EC.deposer(clone(emportee));
        expect(deposee.configuration.niveauRetenu).toBe('recent');
        expect(deposee.configuration.ensembleCiblesId).not.toBe(ENS);
    });
    it('sans le réglage : il n\'apparaît nulle part en chemin, et la pratique se lit « meilleur » à l\'arrivée', async () => {
        const EC = monterVoyage();
        const deposee = await EC.deposer(clone(EC.emporter(PRAT(CONF), 'src')));
        expect('niveauRetenu' in deposee.configuration).toBe(false);
        expect(monter().NC.lireRegleRetenu(deposee.configuration)).toBe('meilleur');
    });
    it('un fichier reçu (la liste blanche de l\'import) garde le réglage ; la bibliothèque aussi', async () => {
        const wie = chargerScript('js/import-export.js');
        expect(wie.SCHEMAS_IMPORT.pratique.configuration).toEqual({ type: 'object' });   // copiée brute : le réglage passe
        const recue = wie.assainirObjet(PRAT(RECENT), wie.SCHEMAS_IMPORT.pratique);
        expect(recue.configuration.niveauRetenu).toBe('recent');
        const store = {};
        const win = { assainirObjet: wie.assainirObjet, SCHEMAS_IMPORT: wie.SCHEMAS_IMPORT };
        chargerScript('js/pratiques-bibliotheque.js', { db: dbBanc(store, []), cle: (c) => c, echapperHtml,
            notifications: { info() {}, succes() {}, erreur() {} } }, win);
        await win.importerPratiquesDansBibliotheque([PRAT(RECENT)], {});
        expect(store[win.CLE_BIBLIOTHEQUE_PRATIQUES][0].configuration.niveauRetenu).toBe('recent');
    });
});

/* ================================================================ N9 — les mots du réglage */
describe('N9 · les textes du réglage, mot pour mot (acceptés par Grégoire, 30 nov., 15 h 34)', () => {
    it('la question, les deux réponses et leurs descriptions', () => {
        const T = monter().NC.TEXTES_REGLE;
        expect(T.question).toBe('Quels résultats comptent dans la note ?');
        expect(T.choix.meilleur.libelle).toBe('Le meilleur niveau de chaque cible');
        expect(T.choix.meilleur.description).toBe('Pour chaque cible, la note retient le niveau le plus élevé que l’étudiant·e a démontré. Un niveau plus bas inscrit ensuite ne change pas la note.');
        expect(T.choix.recent.libelle).toBe('Le niveau le plus récent de chaque cible');
        expect(T.choix.recent.description).toBe('Pour chaque cible, la note retient le dernier niveau que tu as inscrit. Un niveau plus bas inscrit ensuite fait baisser la note.');
    });
    it('la confirmation (PROPOSÉE par Cowork, à relire) : titre, texte avec le nom de la règle et le compte, deux boutons', () => {
        const C = monter().NC.TEXTES_REGLE.confirmation;
        expect(C.titre).toBe('Changer la règle change des notes');
        expect(C.texte('Le niveau le plus récent de chaque cible', 3)).toBe('Avec la règle « Le niveau le plus récent de chaque cible », la note de 3\u00a0étudiant·es change. '
            + 'Aucun niveau inscrit n’est effacé : tu peux revenir à la règle précédente.');
        expect(C.texte('Le meilleur niveau de chaque cible', 1)).toMatch(/la note de 1\u00a0étudiant·e change\./);
        expect([C.changer, C.garder]).toEqual(['Changer la règle', 'Garder la règle actuelle']);
    });
});

/*
 * BREAK-TESTS (30 nov. 2026) — chaque fois, `note-cibles.js` altéré, le banc relancé, puis le fichier rétabli (vert, 28) :
 *   BT1 `retenirDansLHistorique` ignore la règle (`const retenu = meilleur;`) : 17 sur 28 ROUGISSENT — N1 (2), N2 (2),
 *       N3 (3), N4 (2), N5 (2), N6 (2), N7 (la pratique, le tableau, l'historique, le profil). Restent verts, comme il se
 *       doit : N0 (2), le niveau plus haut inscrit après (N1), le tableau sans réglage et le Comparateur (N7, qui lisent
 *       la configuration sans le moteur du niveau retenu), N8 (3), N9 (2).
 *   BT2 « dernière » lue par le seul moment de l'écriture (tri sur `horodatage`) : 1 ROUGIT, le cas qu'il vise (N2, une
 *       trace datée d'avant mais écrite après).
 */
