/**
 * BANC (22 déc. 2026) — « PAR STANDARDS » : LA RÈGLE DU NIVEAU RETENU, CIBLE PAR CIBLE (lot A), ET LES CIBLES JUMELÉES,
 * TRIMESTRE ET FINALE (lot B). Relevé par cible remis à l'élève.
 *
 * Rapport : plans de travail/RAPPORT-2026-12-22-releve-par-cible.md.
 *
 * Sur les modules RÉELS (`note-cibles.js`, `inscriptions-cibles.js`, `ensembles-cibles.js`), l'ordre des niveaux et la
 * valeur ponctuelle tirés du code réel (`_helpers/moteur-cibles.js`), sur l'échelle 0-IDME (0, 40, 60, 75, 100) :
 *   A0  une cible sans réglage suit la règle de la pratique : les notes d'une pratique existante sont identiques ;
 *   A1  le réglage d'une cible l'emporte sur celui de la pratique, dans les deux sens ;
 *   A2  « deuxième meilleur niveau » : les cinq cas du cadrage ;
 *   A3  le niveau « sans donnée » ne compte pas comme un résultat (0 puis M) ;
 *   A4  un seul résultat : « À confirmer », en attente pour la note, y compris à l'arrêt des notes (jamais 0 % en silence) ;
 *   A5  annuler l'un des deux résultats fait revenir « À confirmer » ;
 *   A6  confirmer : le niveau est retenu ; retirer la confirmation ; un deuxième résultat rend la confirmation sans effet ;
 *       une confirmation n'est pas une inscription (aucune occasion de plus) ;
 *   A7  la forme rangée : le réglage voyage, une valeur inconnue est écartée, une cible sans réglage garde sa forme ;
 *   A8  l'orthopédagogie : `retenirParCible` avec « recent », inchangé ;
 *   B1  finale plus haute : le trimestre prend son niveau, et la note monte des deux parts ;
 *   B2  finale égale, plus basse, absente : le trimestre garde le sien ;
 *   B3  jamais l'inverse : un trimestre plus haut ne relève pas la finale ;
 *   B4  trimestre sans donnée, finale inscrite : le trimestre prend la finale ;
 *   B5  les liens qui ne tiennent pas sont retirés (soi-même, cible absente, chaîne, seconde finale) ;
 *   E1  les écrans : la case « À confirmer », le geste « Confirmer ce niveau » (jamais au profil), la phrase du
 *       remplacement par la finale ;
 *   E2  l'éditeur des cibles : les deux listes se lisent et se relisent ; la fiche de la pratique les dit ; les refus.
 *
 * Données fictives (Zoé Fictive). BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const echapperHtml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const ZOE = '2100001';
const ENS = 'ENS1';
const ECHELLE = { id: 'ECH-idme', nom: '0-IDME (banc)', niveaux: [
    { code: '0', nom: 'Sans donnée', min: 0, max: 19.99, valeurCalcul: 0 }, { code: 'I', nom: 'Insuffisant', min: 20, max: 49.99, valeurCalcul: 40 },
    { code: 'D', nom: 'En développement', min: 50, max: 67.49, valeurCalcul: 60 }, { code: 'M', nom: 'Maîtrisé', min: 67.5, max: 87.49, valeurCalcul: 75 },
    { code: 'E', nom: 'Étendu', min: 87.5, max: 100, valeurCalcul: 100 }] };
const cible = (id, extra) => Object.assign({ id, etiquette: 'Cible ' + id, enonce: '', poids: 1, terminale: false, criteres: [] }, extra || {});
const CONF = { type: 'cibles', ensembleCiblesId: ENS, echelleId: ECHELLE.id, niveauSansDonnee: '0' };
const RECENT = Object.assign({}, CONF, { niveauRetenu: 'recent' });
const FINALES = Object.assign({}, CONF, { notesFinales: true });

let n = 0;
const I = (cibleId, niveau, date, extra) => Object.assign({ id: 'I' + (++n), type: 'inscription', da: ZOE, ensembleId: ENS, cibleId, niveau,
    echelleId: niveau === null ? null : ECHELLE.id, date, horodatage: date + 'T12:00:00.000Z', productionId: null,
    noteBreve: niveau === null ? 'une remarque' : '', criteres: [] }, extra || {});
const A = (visee, date = '2027-02-15') => ({ id: 'A' + (++n), type: 'annulation', inscriptionId: visee.id, da: visee.da,
    ensembleId: ENS, cibleId: visee.cibleId, date, horodatage: date + 'T13:00:00.000Z', raison: '' });
const C = (inscription, date = '2027-05-10') => ({ id: 'C' + (++n), type: 'confirmation', inscriptionId: inscription.id, da: inscription.da,
    ensembleId: ENS, cibleId: inscription.cibleId, date, horodatage: date + 'T14:00:00.000Z' });

function monter({ inscriptions = [], cibles = [] } = {}) {
    const store = { test_ensemblesCibles: [{ id: ENS, coursId: null, cibles: clone(cibles) }], test_echellesTemplates: [clone(ECHELLE)],
        test_inscriptionsCibles: clone(inscriptions) };
    const db = { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync: () => {}, get: async () => null, set: async () => {} };
    const win = { echapperHtml };
    // `modifierEtAnnoncer` du banc : applique le mutateur au magasin témoin, comme la file d'écriture.
    const modifierEtAnnoncer = async (k, mutateur, defaut) => {
        const suite = mutateur(k in store ? clone(store[k]) : defaut);
        if (suite === undefined) return undefined;
        store[k] = suite;
        return suite;
    };
    const globaux = { db, cle: (k) => 'test_' + k, echapperHtml, modifierEtAnnoncer, ...fonctionsDeLEchelle(),
        obtenirEchelleResolue: (id) => clone((store.test_echellesTemplates || []).find(e => e.id === id) || null) };
    chargerScript('js/pratiques/ensembles-cibles.js', globaux, win);
    chargerScript('js/pratiques/inscriptions-cibles.js', globaux, win);
    chargerScript('js/pratiques/note-cibles.js', globaux, win);
    return { win, globaux, NC: win.NoteCibles, IC: win.InscriptionsCibles, EC: win.EnsemblesCibles, store, eleve: (c = CONF) => win.NoteCibles.lireEleve(c, ZOE) };
}
const ligne = (eleve, cibleId) => eleve.retenue.lignes.find(l => l.cible.id === cibleId);
const DEUX = cible('c3', { niveauRetenu: 'deuxieme' });
describe('E3 · la règle de la pratique dit ses exceptions (vérification du 22 déc. 2026)', () => {
    it('aucune phrase sans réglage par cible ; sinon le compte des cibles qui ont le leur (règle ou jumelle)', () => {
        const { NC } = monter({ cibles: [cible('a')] });
        expect(NC.phraseDesExceptions([cible('a'), cible('b')])).toBe('');
        expect(NC.phraseDesExceptions(null)).toBe('');
        expect(NC.phraseDesExceptions([cible('a', { niveauRetenu: 'deuxieme' }), cible('b')]))
            .toBe('Exception : 1\u00a0cible a son propre réglage (niveau retenu ou évaluation finale). Il se lit dans les cibles de la pratique.');
        expect(NC.phraseDesExceptions([cible('a', { niveauRetenu: 'recent' }), cible('b'), cible('c', { jumelleId: 'b' }), cible('d', { niveauRetenu: 'inconnu' })]))
            .toBe('Exception : 2\u00a0cibles ont leur propre réglage (niveau retenu ou évaluation finale). Il se lit dans les cibles de la pratique.');
    });
});

/** Le niveau retenu de la cible « deuxième meilleur » pour une suite de résultats, un par semaine. */
function retenuPour(niveaux) {
    const m = monter({ cibles: [DEUX], inscriptions: niveaux.map((v, k) => I('c3', v, `2027-02-${String(1 + k * 7).padStart(2, '0')}`)) });
    return ligne(m.eleve(), 'c3');
}

/* ================================================================ Lot A */
describe('A0 · une cible sans réglage suit la règle de la pratique : aucune note existante ne change', () => {
    const cibles = [cible('a'), cible('b'), cible('c', { poids: 2, terminale: true })];
    const insc = () => [I('a', 'E', '2027-02-01'), I('a', 'D', '2027-03-01'), I('b', 'M', '2027-02-01'), I('c', 'M', '2027-02-01'), I('c', 'I', '2027-03-01')];
    it('sous « meilleur » et sous « recent » : les niveaux et la note d\'avant', () => {
        const m = monter({ cibles, inscriptions: insc() });
        expect(m.eleve().retenue.lignes.map(l => l.retenu.niveau)).toEqual(['E', 'M', 'M']);
        expect(m.eleve().note.note).toBe((100 + 75 + 75 * 2) / 4);
        expect(m.eleve(RECENT).retenue.lignes.map(l => l.retenu.niveau)).toEqual(['D', 'M', 'I']);
        expect(m.eleve(RECENT).note.note).toBe((60 + 75 + 40 * 2) / 4);
        // La forme d'une ligne d'avant ne gagne aucun des champs neufs.
        const l = ligne(m.eleve(), 'a');
        for (const champ of ['aConfirmer', 'provisoire', 'confirme', 'jumelle', 'propre', 'remplaceParFinale']) expect(champ in l, champ).toBe(false);
    });
    it('regleDeLaCible : sans réglage, vide ou inconnu → la règle de la pratique', () => {
        const { NC } = monter();
        for (const c of [undefined, null, {}, { niveauRetenu: '' }, { niveauRetenu: 'DEUXIEME' }, { niveauRetenu: '<b>' }]) {
            expect(NC.regleDeLaCible(c, 'meilleur')).toBe('meilleur');
            expect(NC.regleDeLaCible(c, 'recent')).toBe('recent');
        }
        expect(NC.regleDeLaCible({ niveauRetenu: 'deuxieme' }, 'recent')).toBe('deuxieme');
        expect(NC.lireRegleRetenu({ niveauRetenu: 'deuxieme' }), '« deuxieme » n\'est jamais la règle de toute une pratique').toBe('meilleur');
    });
});

describe('A1 · le réglage d\'une cible l\'emporte sur celui de la pratique', () => {
    it('pratique « meilleur », cible « recent » ; pratique « recent », cible « meilleur »', () => {
        const cibles = [cible('a', { niveauRetenu: 'recent' }), cible('b', { niveauRetenu: 'meilleur' }), cible('c')];
        const insc = ['a', 'b', 'c'].flatMap(id => [I(id, 'E', '2027-02-01'), I(id, 'D', '2027-03-01')]);
        const m = monter({ cibles, inscriptions: insc });
        expect(m.eleve().retenue.lignes.map(l => l.retenu.niveau)).toEqual(['D', 'E', 'E']);
        expect(m.eleve(RECENT).retenue.lignes.map(l => l.retenu.niveau)).toEqual(['D', 'E', 'D']);
        expect(m.eleve().retenue.lignes.map(l => l.regle)).toEqual(['recent', 'meilleur', 'meilleur']);
    });
    it('changer la règle de la pratique ne change pas la note d\'une cible qui porte la sienne', () => {
        const cibles = [cible('a', { niveauRetenu: 'meilleur' })];
        const m = monter({ cibles, inscriptions: [I('a', 'E', '2027-02-01'), I('a', 'D', '2027-03-01')] });
        expect(m.NC.notesQuiChangent(CONF, 'recent').nombre).toBe(0);
    });
});

describe('A1 bis · le compte des notes qui changent quand le réglage d\'une cible change', () => {
    const anciennes = [cible('a'), cible('t5'), cible('f5')];
    const insc = () => [I('a', 'E', '2027-02-01'), I('a', 'D', '2027-03-01'), I('t5', 'D', '2027-03-01'), I('f5', 'M', '2027-05-20')];
    it('une règle changée, une jumelle ajoutée : la note change ; les mêmes réglages : rien', () => {
        const m = monter({ cibles: anciennes, inscriptions: insc() });
        expect(m.NC.notesQuiChangentParCible(CONF, anciennes).nombre).toBe(0);
        expect(m.NC.notesQuiChangentParCible(CONF, [cible('a', { niveauRetenu: 'recent' }), cible('t5'), cible('f5')])).toEqual({ nombre: 1, das: [ZOE] });
        expect(m.NC.notesQuiChangentParCible(CONF, [cible('a'), cible('t5'), cible('f5', { jumelleId: 't5' })]).nombre).toBe(1);
        expect(m.NC.notesQuiChangentParCible(CONF, [cible('a', { niveauRetenu: 'meilleur' }), cible('t5'), cible('f5')]).nombre, '« meilleur » dit ce que la pratique dit déjà').toBe(0);
    });
    it('un poids changé, une cible ajoutée ou retirée ne sont pas comptés ici ; sans inscription, rien', () => {
        const m = monter({ cibles: anciennes, inscriptions: insc() });
        expect(m.NC.notesQuiChangentParCible(CONF, [cible('a', { poids: 5 }), cible('t5'), cible('neuve')]).nombre).toBe(0);
        expect(monter({ cibles: anciennes }).NC.notesQuiChangentParCible(CONF, [cible('a', { niveauRetenu: 'recent' }), cible('t5'), cible('f5')]).nombre).toBe(0);
    });
});

describe('A2 · « deuxième meilleur niveau » : les cinq cas du cadrage', () => {
    it('D seul : aucun niveau retenu, « À confirmer » (D)', () => {
        const l = retenuPour(['D']);
        expect(l.retenu).toBe(null);
        expect(l.aConfirmer).toBe(true);
        expect(l.provisoire.niveau).toBe('D');
        expect(l.provisoireNiveau.nom).toBe('En développement');
        expect(l.sansDonnee, 'en attente pour la note').toBe(true);
        expect(l.regle).toBe('deuxieme');
    });
    it.each([[['D', 'M'], 'D'], [['D', 'M', 'M'], 'M'], [['I', 'D', 'M'], 'D'], [['M', 'M', 'I'], 'M']])('%j → %s', (niveaux, attendu) => {
        const l = retenuPour(niveaux);
        expect(l.retenu.niveau).toBe(attendu);
        expect(l.aConfirmer).toBe(false);
        expect(l.sansDonnee).toBe(false);
    });
    it('l\'ordre de stockage et l\'ordre des dates n\'y font rien : M, D → D ; E, I, M → M', () => {
        expect(retenuPour(['M', 'D']).retenu.niveau).toBe('D');
        expect(retenuPour(['E', 'I', 'M']).retenu.niveau).toBe('M');
    });
    it('un niveau plus élevé obtenu une seule fois se dit (`plusHautUneFois`) ; deux fois le même : non', () => {
        expect(retenuPour(['D', 'M']).plusHautUneFois).toBe(true);
        expect(retenuPour(['D', 'M']).plusHaut.niveau).toBe('M');
        expect(retenuPour(['M', 'M']).plusHautUneFois).toBe(false);
    });
    it('une remarque sans niveau et un code hors échelle ne sont pas des résultats', () => {
        const m = monter({ cibles: [DEUX], inscriptions: [I('c3', 'M', '2027-02-01'), I('c3', null, '2027-02-08'), I('c3', 'Z', '2027-02-15')] });
        const l = ligne(m.eleve(), 'c3');
        expect(l.aConfirmer).toBe(true);
        expect(l.remarques).toBe(1);
        expect(l.horsEchelle).toBe(1);
    });
});

describe('A3 · le niveau « sans donnée » ne compte pas comme un résultat', () => {
    it('0 puis M : « À confirmer » (M), pas 0', () => {
        const l = retenuPour(['0', 'M']);
        expect(l.retenu).toBe(null);
        expect(l.aConfirmer).toBe(true);
        expect(l.provisoire.niveau).toBe('M');
    });
    it('0, M, D : D ; 0 seul : une cible sans donnée, rien à confirmer', () => {
        expect(retenuPour(['0', 'M', 'D']).retenu.niveau).toBe('D');
        const l = retenuPour(['0']);
        expect(l.retenu).toBe(null);
        expect(l.aConfirmer).toBe(false);
        expect(l.sansDonnee).toBe(true);
    });
});

describe('A4 · « À confirmer » : en attente pour la note, y compris à l\'arrêt des notes', () => {
    const cibles = [cible('a'), DEUX];
    const insc = () => [I('a', 'M', '2027-02-01'), I('c3', 'E', '2027-02-01')];
    it('pendant la session : en attente, la cible nommée, le motif dit « un seul résultat »', () => {
        const note = monter({ cibles, inscriptions: insc() }).eleve().note;
        expect(note.etat).toBe('attente');
        expect(note.note).toBe(null);
        expect(note.enAttente.map(c => c.id)).toEqual(['c3']);
        expect(note.aConfirmer.map(c => c.id)).toEqual(['c3']);
        expect(note.motif).toContain('qu’un seul résultat');
        expect(note.motif).not.toContain('sans donnée');
        expect(note.provisoire.note).toBe(75);
    });
    it('à l\'arrêt des notes : la note reste en attente, la cible ne vaut PAS 0 % en silence', () => {
        const note = monter({ cibles, inscriptions: insc() }).eleve(FINALES).note;
        expect(note.etat).toBe('attente');
        expect(note.note).toBe(null);
        expect(note.aConfirmer.map(c => c.id)).toEqual(['c3']);
        expect(note.lignes.find(l => l.cible.id === 'c3').compte).toBe('attente');
    });
    it('à l\'arrêt des notes, une AUTRE cible sans donnée compte pour 0 % dans la note provisoire', () => {
        const note = monter({ cibles: [cible('a'), cible('b'), DEUX], inscriptions: insc() }).eleve(FINALES).note;
        expect(note.etat).toBe('attente');
        expect(note.enAttente.map(c => c.id)).toEqual(['c3']);
        expect(note.lignes.find(l => l.cible.id === 'b').compte).toBe('zero-arret');
        expect(note.provisoire.note).toBe(37.5);   // (75 + 0) / 2
    });
    it('une cible sans donnée ET une cible à confirmer : le motif dit les deux', () => {
        const note = monter({ cibles: [cible('a'), DEUX], inscriptions: [I('c3', 'E', '2027-02-01')] }).eleve().note;
        expect(note.motif).toContain('est sans donnée');
        expect(note.motif).toContain('qu’un seul résultat');
    });
});

describe('A5 · annuler l\'un des deux résultats fait revenir « À confirmer »', () => {
    it('D, M puis M annulé : « À confirmer » (D) ; D annulé : « À confirmer » (M)', () => {
        const d = I('c3', 'D', '2027-02-01'), mm = I('c3', 'M', '2027-02-08');
        let l = ligne(monter({ cibles: [DEUX], inscriptions: [d, mm, A(mm)] }).eleve(), 'c3');
        expect([l.retenu, l.aConfirmer, l.provisoire.niveau, l.annulees]).toEqual([null, true, 'D', 1]);
        l = ligne(monter({ cibles: [DEUX], inscriptions: [d, mm, A(d)] }).eleve(), 'c3');
        expect([l.retenu, l.aConfirmer, l.provisoire.niveau]).toEqual([null, true, 'M']);
    });
});

describe('A6 · confirmer ce niveau : daté, annulable, sans occasion de plus', () => {
    it('un seul résultat, confirmé : il est retenu, et la note se calcule', () => {
        const d = I('c3', 'D', '2027-02-01');
        const m = monter({ cibles: [DEUX], inscriptions: [d, C(d)] });
        const l = ligne(m.eleve(), 'c3');
        expect(l.retenu.niveau).toBe('D');
        expect(l.aConfirmer).toBe(false);
        expect(l.confirme.date).toBe('2027-05-10');
        expect(l.actives, 'la confirmation n\'est pas une occasion').toBe(1);
        expect(l.historique.length).toBe(1);
        expect(m.eleve(FINALES).note.note).toBe(60);
    });
    it('la confirmation retirée (une annulation la désigne) : « À confirmer » de nouveau', () => {
        const d = I('c3', 'D', '2027-02-01'), c = C(d);
        const l = ligne(monter({ cibles: [DEUX], inscriptions: [d, c, A(c)] }).eleve(), 'c3');
        expect([l.retenu, l.aConfirmer, l.annulees]).toEqual([null, true, 0]);
    });
    it('un deuxième résultat arrive : la règle s\'applique seule, la confirmation ne joue plus', () => {
        const mm = I('c3', 'M', '2027-02-01');
        const l = ligne(monter({ cibles: [DEUX], inscriptions: [mm, C(mm), I('c3', 'D', '2027-03-01')] }).eleve(), 'c3');
        expect(l.retenu.niveau).toBe('D');
        expect(l.confirme).toBe(null);
    });
    it('l\'inscription confirmée puis annulée : rien n\'est retenu', () => {
        const d = I('c3', 'D', '2027-02-01');
        const l = ligne(monter({ cibles: [DEUX], inscriptions: [d, C(d), A(d)] }).eleve(), 'c3');
        expect([l.retenu, !!l.aConfirmer, l.sansDonnee]).toEqual([null, false, true]);
    });
    it('une confirmation ne joue que sous « deuxième meilleur » : la même liste sous « meilleur » se lit comme avant', () => {
        const d = I('c3', 'D', '2027-02-01');
        const l = ligne(monter({ cibles: [cible('c3')], inscriptions: [d, C(d)] }).eleve(), 'c3');
        expect(l.retenu.niveau).toBe('D');
        expect('confirme' in l).toBe(false);
    });
    it('les gestes : confirmer écrit une entrée datée ; deux fois : refusé ; retirer ; reconfirmer', async () => {
        const d = I('c3', 'D', '2027-02-01');
        const m = monter({ cibles: [DEUX], inscriptions: [d] });
        const avant = m.store.test_inscriptionsCibles.length;
        const r = await m.IC.confirmer(d.id);
        expect(r.ok).toBe(true);
        expect(r.entree).toMatchObject({ type: 'confirmation', inscriptionId: d.id, da: ZOE, ensembleId: ENS, cibleId: 'c3' });
        expect(r.entree.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(m.store.test_inscriptionsCibles.length, 'une entrée de plus, rien de réécrit').toBe(avant + 1);
        expect(m.store.test_inscriptionsCibles[0]).toEqual(d);
        expect(ligne(m.eleve(), 'c3').retenu.niveau).toBe('D');
        expect((await m.IC.confirmer(d.id)).motif).toBe(m.IC.MOTIFS.DEJA_CONFIRMEE);
        expect((await m.IC.retirerConfirmation(r.entree.id)).ok).toBe(true);
        expect(ligne(m.eleve(), 'c3').aConfirmer).toBe(true);
        expect((await m.IC.retirerConfirmation(r.entree.id)).motif).toBe(m.IC.MOTIFS.CONFIRMATION_INTROUVABLE);
        expect((await m.IC.confirmer(d.id)).ok).toBe(true);
        expect(ligne(m.eleve(), 'c3').retenu.niveau).toBe('D');
    });
    it('confirmer une remarque, une inscription annulée ou inconnue : refusé, rien d\'écrit', async () => {
        const rem = I('c3', null, '2027-02-01'), d = I('c3', 'D', '2027-02-08');
        const m = monter({ cibles: [DEUX], inscriptions: [rem, d, A(d)] });
        const avant = clone(m.store.test_inscriptionsCibles);
        for (const id of [rem.id, d.id, 'inconnue']) expect((await m.IC.confirmer(id)).motif).toBe(m.IC.MOTIFS.CONFIRMER_INTROUVABLE);
        expect(m.store.test_inscriptionsCibles).toEqual(avant);
    });
    it('les lecteurs d\'inscriptions ne comptent pas une confirmation', () => {
        const d = I('c3', 'D', '2027-02-01');
        const { IC } = monter();
        const liste = [d, C(d)];
        expect(IC.compterParCible(liste, ENS).c3.inscriptions).toBe(1);
        expect(IC.historiqueDeLaCase(liste, ZOE, ENS, 'c3').length).toBe(1);
        expect(IC.dejaInscritALaDate(liste, ZOE, ENS, 'c3', '2027-05-10').inscriptions).toBe(0);
    });
});

describe('A7 · la forme rangée d\'une cible', () => {
    it('le réglage est gardé ; une valeur inconnue est écartée ; une cible sans réglage garde sa forme d\'avant', () => {
        const { EC } = monter();
        expect(EC.normaliserCible(cible('a', { niveauRetenu: 'deuxieme' })).niveauRetenu).toBe('deuxieme');
        expect(EC.normaliserCible(cible('a', { niveauRetenu: 'recent' })).niveauRetenu).toBe('recent');
        for (const v of ['', 'autre', null, 3, '<img>']) expect('niveauRetenu' in EC.normaliserCible(cible('a', { niveauRetenu: v })), String(v)).toBe(false);
        expect(Object.keys(EC.normaliserCible(cible('a')))).toEqual(['id', 'etiquette', 'enonce', 'criteres', 'poids', 'terminale']);
    });
    it('enregistrer puis relire : le réglage et le jumelage sont là ; emporter les fait voyager', async () => {
        const m = monter({ cibles: [] });
        const cibles = [cible('t5'), cible('f5', { jumelleId: 't5' }), DEUX];
        expect(await m.EC.enregistrer({ id: ENS, coursId: null, cibles })).toBe(true);
        const lues = m.EC.lireParId(ENS).cibles;
        expect(lues.find(c => c.id === 'f5').jumelleId).toBe('t5');
        expect(lues.find(c => c.id === 'c3').niveauRetenu).toBe('deuxieme');
        const emportee = m.EC.emporter({ id: 'P1', configuration: clone(CONF) });
        expect(emportee.configuration.ciblesEmportees.cibles.map(c => [c.id, c.niveauRetenu || null, c.jumelleId || null]))
            .toEqual([['t5', null, null], ['f5', null, 't5'], ['c3', 'deuxieme', null]]);
    });
});

describe('A8 · l\'orthopédagogie : `retenirParCible` avec « recent », inchangé', () => {
    it('une cible seule, « recent », sans code « sans donnée » : le dernier niveau, comme avant', () => {
        const m = monter();
        const liste = [I('p1', 'E', '2027-02-01'), I('p1', 'D', '2027-03-01')];
        const r = m.NC.retenirParCible({ liste, da: ZOE, ensembleId: ENS, cibles: [cible('p1')], echelle: ECHELLE, codeSansDonnee: '', regle: m.NC.REGLES_RETENU.RECENT });
        expect(r.lignes[0].retenu.niveau).toBe('D');
        expect(r.lignes[0].plusHautDemontre).toBe(true);
        expect(r.regle).toBe('recent');
    });
});

/* ================================================================ Lot B */
describe('B · les cibles jumelées, trimestre et finale', () => {
    const cibles = [cible('t5'), cible('f5', { jumelleId: 't5' }), cible('a')];
    const lire = (inscriptions, conf) => monter({ cibles, inscriptions }).eleve(conf);
    it('B1 · finale plus haute : le trimestre prend son niveau ; la note monte des deux parts', () => {
        const e = lire([I('t5', 'D', '2027-03-01'), I('f5', 'M', '2027-05-20'), I('a', 'M', '2027-03-01')]);
        const t = ligne(e, 't5'), f = ligne(e, 'f5');
        expect(t.retenu.niveau).toBe('M');
        expect(t.remplaceParFinale).toBe(true);
        expect(t.propre.retenu.niveau, 'ce que le trimestre retenait seul').toBe('D');
        expect(t.jumelle).toEqual({ role: 'trimestre', cibleId: 'f5' });
        expect(f.jumelle).toEqual({ role: 'finale', cibleId: 't5' });
        expect(f.retenu.niveau).toBe('M');
        expect(e.note.note).toBe(75);   // (75 + 75 + 75) / 3 ; sans le remplacement : (60 + 75 + 75) / 3 = 70
    });
    it('B2 · finale égale, plus basse ou absente : le trimestre garde le sien', () => {
        for (const finale of ['D', 'I', null]) {
            const insc = [I('t5', 'D', '2027-03-01'), I('a', 'M', '2027-03-01')].concat(finale ? [I('f5', finale, '2027-05-20')] : []);
            const t = ligne(lire(insc), 't5');
            expect(t.retenu.niveau, String(finale)).toBe('D');
            expect(t.remplaceParFinale, String(finale)).toBe(false);
        }
        const e = lire([I('t5', 'D', '2027-03-01'), I('a', 'M', '2027-03-01')]);
        expect(e.note.etat, 'finale absente : en attente').toBe('attente');
        expect(e.note.enAttente.map(c => c.id)).toEqual(['f5']);
    });
    it('B3 · jamais l\'inverse : un trimestre plus haut ne relève pas la finale', () => {
        const e = lire([I('t5', 'E', '2027-03-01'), I('f5', 'D', '2027-05-20'), I('a', 'M', '2027-03-01')]);
        expect(ligne(e, 'f5').retenu.niveau).toBe('D');
        expect(ligne(e, 't5').retenu.niveau).toBe('E');
        expect(e.note.note).toBeCloseTo((100 + 60 + 75) / 3, 9);
    });
    it('B4 · trimestre sans donnée (ou « sans donnée » inscrit), finale inscrite : le trimestre prend la finale', () => {
        for (const avant of [[], [I('t5', '0', '2027-03-01')]]) {
            const t = ligne(lire(avant.concat([I('f5', 'M', '2027-05-20')])), 't5');
            expect([t.retenu.niveau, t.sansDonnee, t.remplaceParFinale]).toEqual(['M', false, true]);
        }
        const t = ligne(lire([I('f5', '0', '2027-05-20')]), 't5');
        expect([t.retenu, t.sansDonnee], 'une finale « sans donnée » ne remplace rien').toEqual([null, true]);
    });
    it('B4 bis · annuler la finale : le trimestre revient au sien', () => {
        const f = I('f5', 'M', '2027-05-20');
        const t = ligne(lire([I('t5', 'D', '2027-03-01'), f, A(f)]), 't5');
        expect([t.retenu.niveau, t.remplaceParFinale]).toEqual(['D', false]);
    });
    it('B4 ter · un trimestre « à confirmer » : une finale plus haute le remplace ; plus basse ou égale, il reste à confirmer', () => {
        const jumelles = [cible('t3', { niveauRetenu: 'deuxieme' }), cible('f3', { jumelleId: 't3' })];
        let t = ligne(monter({ cibles: jumelles, inscriptions: [I('t3', 'D', '2027-03-01'), I('f3', 'M', '2027-05-20')] }).eleve(), 't3');
        expect([t.retenu.niveau, t.aConfirmer, t.remplaceParFinale, t.propre.aConfirmer]).toEqual(['M', false, true, true]);
        t = ligne(monter({ cibles: jumelles, inscriptions: [I('t3', 'M', '2027-03-01'), I('f3', 'M', '2027-05-20')] }).eleve(), 't3');
        expect([t.retenu, t.aConfirmer, t.remplaceParFinale]).toEqual([null, true, false]);
    });
    it('B5 · les liens qui ne tiennent pas sont retirés à la normalisation', () => {
        const { EC } = monter();
        const lus = (liste) => EC.normaliserCibles(liste).map(c => c.jumelleId || null);
        expect(lus([cible('a', { jumelleId: 'a' })]), 'vers soi-même').toEqual([null]);
        expect(lus([cible('a', { jumelleId: 'absente' })]), 'vers une cible absente').toEqual([null]);
        expect(lus([cible('a', { jumelleId: 'b' }), cible('b', { jumelleId: 'c' }), cible('c')]), 'une chaîne').toEqual([null, 'c', null]);
        expect(lus([cible('a', { jumelleId: 'b' }), cible('b', { jumelleId: 'a' })]), 'l\'une vers l\'autre').toEqual([null, null]);
        expect(lus([cible('t'), cible('f1', { jumelleId: 't' }), cible('f2', { jumelleId: 't' })]), 'une seconde finale').toEqual([null, 't', null]);
    });
    it('des cibles non jumelées ne portent aucun champ du jumelage', () => {
        const l = ligne(lire([I('a', 'M', '2027-03-01')]), 'a');
        for (const champ of ['jumelle', 'propre', 'remplaceParFinale']) expect(champ in l, champ).toBe(false);
    });
});

/* ================================================================ Les écrans */
function monterEcran({ inscriptions = [], cibles = [], conf = CONF } = {}) {
    const dom = new JSDOM('<!doctype html><body><div id="hote"></div></body>');
    const doc = dom.window.document;
    const m = monter({ inscriptions, cibles });
    const win = m.win;
    const etudiants = [{ da: ZOE, nom: 'Fictive', prenom: 'Zoé' }];
    const designation = { etat: 'ok', id: 'cib-banc', donnees: { id: 'cib-banc', nom: 'Par standards du banc', configuration: clone(conf) } };
    const globaux = Object.assign({}, m.globaux, { document: doc, Event: dom.window.Event, CSS: { escape: (x) => String(x).replace(/["\\]/g, '\\$&') },
        genererBadgePratiqueHTML: () => '<span class="badge-type-pratique">STD</span>',
        obtenirDonneesSelonMode: (k) => (k === 'groupeEtudiants' ? etudiants : []), arrondirNoteAuDixieme: (x) => Math.round(x * 10) / 10 });
    win.TableauNotation = { MOTS: { reglages: 'Réglages de la pratique', aucunEleve: 'Aucun·e étudiant·e.' },
        couleurSure: (c) => (c || 'var(--accent-primaire)'), rafraichirSiAffiche() {} };
    win.designerPratiqueActive = () => clone(designation);
    win.dateEnLettres = (d) => d.toISOString().slice(0, 10);
    win.formaterNombre = (x) => String(x).replace('.', ',');
    win.formaterPourcentage = (x) => String(x).replace('.', ',') + '\u00a0%';
    chargerScript('js/tableau-cibles.js', globaux, win);
    chargerScript('js/profil-cibles.js', globaux, win);
    chargerScript('js/pratiques/editeur-cibles.js', globaux, win);
    const ctx = { etat: 'cibles', pratiqueId: 'cib-banc', pratiqueNom: 'Par standards du banc', donnees: designation.donnees, etudiants, productions: [] };
    const hote = doc.getElementById('hote');
    hote.innerHTML = win.TableauCibles.construireHTML(ctx);
    return Object.assign(m, { TC: win.TableauCibles, PC: win.ProfilCibles, ED: win.EditeurCibles, doc, hote, ctx });
}
const html = (e, texte) => { const d = e.doc.createElement('div'); d.innerHTML = texte; return d; };

describe('E1 · les écrans du tableau des cibles', () => {
    it('« À confirmer » : la case montre le niveau et le dit, la légende l\'explique, la note attend', () => {
        const e = monterEcran({ cibles: [cible('a'), DEUX], inscriptions: [I('a', 'M', '2027-02-01'), I('c3', 'D', '2027-02-01')] });
        const c = e.hote.querySelector('.tc-case[data-cible="c3"]');
        expect(c.classList.contains('tc-case--a-confirmer')).toBe(true);
        expect(c.querySelector('.tc-case-niveau').textContent).toBe('D');
        expect(c.textContent).toContain('À confirmer');
        expect(c.getAttribute('aria-label')).toContain('à confirmer, un seul résultat');
        expect(e.hote.querySelector('.tn-legende').textContent).toContain(e.TC.MOTS.legendeAConfirmer);
        expect(e.hote.querySelector('.tc-cellule-note').textContent).toContain('En attente');
        // Sans cible « à confirmer », la légende n'en parle pas.
        const sans = monterEcran({ cibles: [cible('a')], inscriptions: [I('a', 'M', '2027-02-01')] });
        expect(sans.hote.querySelector('.tn-legende').textContent).not.toContain('À confirmer');
    });
    it('le niveau retenu en clair : le geste « Confirmer ce niveau » désigne le seul résultat ; jamais au profil', () => {
        const d = I('c3', 'D', '2027-02-01');
        const e = monterEcran({ cibles: [DEUX], inscriptions: [d] });
        const ctx = e.TC.completerContexte(e.ctx);
        const l = e.TC.eleveDuContexte(ctx, ZOE).parCible.get('c3');
        const bloc = html(e, e.TC.retenuHTML(ctx, l));
        expect(bloc.textContent).toContain('À confirmer : un seul résultat, D · En développement');
        expect(bloc.querySelector('[data-tc="confirmer"]').dataset.id).toBe(d.id);
        expect(bloc.querySelector('[data-tc="confirmer"]').textContent).toBe('Confirmer ce niveau');
        expect(html(e, e.TC.retenuHTML(ctx, l, { details: true })).querySelector('[data-tc]')).toBe(null);
        expect(html(e, e.PC.panneau(ZOE)).querySelector('[data-tc="confirmer"]'), 'le profil est en lecture seule').toBe(null);
    });
    it('confirmé : la phrase datée, et « Retirer la confirmation » désigne la confirmation', () => {
        const d = I('c3', 'D', '2027-02-01'), c = C(d);
        const e = monterEcran({ cibles: [DEUX], inscriptions: [d, c] });
        const ctx = e.TC.completerContexte(e.ctx);
        const bloc = html(e, e.TC.retenuHTML(ctx, e.TC.eleveDuContexte(ctx, ZOE).parCible.get('c3')));
        expect(bloc.querySelector('.tc-retenu-niveau').textContent).toBe('D · En développement');
        expect(bloc.textContent).toContain('Tu as confirmé ce niveau le');
        expect(bloc.querySelector('[data-tc="retirer-confirmation"]').dataset.id).toBe(c.id);
        expect(e.hote.querySelector('.tc-case[data-cible="c3"] .tc-case-compte').textContent, 'une seule occasion').toBe('1');
    });
    it('D, M sous « deuxième meilleur » : la phrase dit le niveau plus élevé obtenu une seule fois', () => {
        const e = monterEcran({ cibles: [DEUX], inscriptions: [I('c3', 'D', '2027-02-01'), I('c3', 'M', '2027-02-08')] });
        const ctx = e.TC.completerContexte(e.ctx);
        const bloc = html(e, e.TC.retenuHTML(ctx, e.TC.eleveDuContexte(ctx, ZOE).parCible.get('c3')));
        expect(bloc.querySelector('.tc-retenu-niveau').textContent).toBe('D · En développement');
        expect(bloc.textContent).toContain('M · Maîtrisé');
        expect(bloc.textContent).toContain('a été obtenu une seule fois');
        expect(bloc.textContent).not.toContain('ne redescend pas');
    });
    it('jumelées : le trimestre dit que son niveau vient de la finale ; la finale dit ce qu\'elle peut remplacer', () => {
        const cibles = [cible('t5', { etiquette: 'Cible 5' }), cible('f5', { etiquette: 'Cible 5, finale', jumelleId: 't5' })];
        const e = monterEcran({ cibles, inscriptions: [I('t5', 'D', '2027-03-01'), I('f5', 'M', '2027-05-20')] });
        const ctx = e.TC.completerContexte(e.ctx);
        const lignes = e.TC.eleveDuContexte(ctx, ZOE).parCible;
        expect(e.hote.querySelector('.tc-case[data-cible="t5"] .tc-case-niveau').textContent).toBe('M');
        const t = html(e, e.TC.retenuHTML(ctx, lignes.get('t5'))).querySelector('.tc-retenu-jumelle').textContent;
        expect(t).toContain('vient de l’évaluation finale (« Cible 5, finale »)');
        expect(t).toContain('(D · En développement)');
        expect(html(e, e.TC.retenuHTML(ctx, lignes.get('f5'))).querySelector('.tc-retenu-jumelle').textContent).toContain('Évaluation finale de « Cible 5 »');
    });
});

describe('E2 · l\'éditeur des cibles et la fiche de la pratique', () => {
    const cibles = [cible('t5', { etiquette: 'Cible 5' }), cible('f5', { etiquette: 'Cible 5, finale', jumelleId: 't5' }), cible('c3', { etiquette: 'Cible 3', niveauRetenu: 'deuxieme' })];
    it('les deux listes : ce qui est rangé s\'y lit, et se relit tel quel', () => {
        const e = monterEcran({ cibles });
        e.ED.poserStandards(e.hote, cibles);
        const li = (id) => e.hote.querySelector(`[data-cible-id="${id}"]`);
        expect(li('c3').querySelector('.editeur-cibles-regle').value).toBe('deuxieme');
        expect(li('t5').querySelector('.editeur-cibles-regle').value).toBe('');
        expect(li('f5').querySelector('.editeur-cibles-jumelle').value).toBe('t5');
        expect(Array.from(li('f5').querySelectorAll('.editeur-cibles-jumelle option')).map(o => o.value), 'jamais soi-même').toEqual(['', 't5', 'c3']);
        expect(li('c3').querySelector('.editeur-cibles-aide-regle').classList.contains('u-hide')).toBe(false);
        expect(li('t5').querySelector('.editeur-cibles-aide-regle').classList.contains('u-hide')).toBe(true);
        const lues = e.EC.normaliserCibles(e.ED.lireStandards(e.hote));
        expect(lues.map(c => [c.id, c.niveauRetenu || null, c.jumelleId || null])).toEqual([['t5', null, null], ['f5', null, 't5'], ['c3', 'deuxieme', null]]);
        expect(e.EC.motifsRefusCibles(e.ED.lireStandards(e.hote))).toEqual([]);
    });
    it('une cible retirée : le lien vers elle tombe à l\'écran et à la lecture', () => {
        const e = monterEcran({ cibles });
        e.ED.poserStandards(e.hote, cibles);
        e.ED.retirer(e.hote.querySelector('[data-cible-id="t5"] [data-action="EditeurCibles.retirer"]'));
        expect(e.hote.querySelector('[data-cible-id="f5"] .editeur-cibles-jumelle').value).toBe('');
        expect(e.EC.normaliserCibles(e.ED.lireStandards(e.hote)).some(c => 'jumelleId' in c)).toBe(false);
    });
    it('une étiquette piégée dans la liste des jumelles est échappée', () => {
        const e = monterEcran();
        const texte = e.ED.rendreStandards([cible('x', { etiquette: '<img src=x onerror=1>' }), cible('y')]);
        expect(texte).not.toContain('<img src=x');
        expect(texte).toContain('&lt;img src=x onerror=1&gt;');
    });
    it('les refus : une chaîne, deux finales pour la même cible', () => {
        const { EC } = monter();
        const chaine = EC.motifsRefusCibles([cible('a', { jumelleId: 'b' }), cible('b', { jumelleId: 'c' }), cible('c')]);
        expect(chaine.length).toBe(1);
        expect(chaine[0]).toContain('est déjà l\'évaluation finale d\'une autre cible');
        const double = EC.motifsRefusCibles([cible('t'), cible('f1', { jumelleId: 't' }), cible('f2', { jumelleId: 't' })]);
        expect(double.length).toBe(1);
        expect(double[0]).toContain('a deux évaluations finales');
        expect(EC.motifsRefusCibles([cible('a', { jumelleId: 'absente' })])).toEqual([]);
    });
    it('la fiche de la pratique dit la règle propre à une cible et sa jumelle ; une cible sans réglage ne dit rien', () => {
        const e = monterEcran({ cibles });
        const fiche = html(e, e.EC.rendreFiche(CONF));
        const lignes = Array.from(fiche.querySelectorAll('.cibles-fiche-cible'));
        expect(lignes[0].querySelector('.cibles-fiche-regle, .cibles-fiche-jumelle')).toBe(null);
        expect(lignes[1].querySelector('.cibles-fiche-jumelle').textContent).toBe('Évaluation finale de « Cible 5 »');
        expect(lignes[2].querySelector('.cibles-fiche-regle').textContent).toBe('Niveau retenu : le deuxième meilleur');
    });
});

/*
 * BREAK-TEST (22 déc. 2026), chaque fois sur le code réel, puis remis :
 *   1. `_retenirLeDeuxieme` : `resultats[1]` → `resultats[0]` (le meilleur) : A2 rouge (4 cas), A3, A6.
 *   2. le filtre du « sans donnée » retiré de `_retenirLeDeuxieme` : A3 rouge (« 0 puis M » retient 0).
 *   3. `_lignesDeLaNote` : la branche `aConfirmer` retirée : A4 « à l'arrêt des notes » rouge (la cible vaut 0 %).
 *   4. `_appliquerLesJumelles` : `finale.rang <= rangDuTrimestre` → `<` : B2 rouge (finale égale marquée remplacée).
 *   5. `normaliserCible` sans `niveauRetenu` : A7 rouge (le réglage se perd à l'enregistrement).
 */
