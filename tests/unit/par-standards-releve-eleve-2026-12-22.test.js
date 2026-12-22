/**
 * BANC (22 déc. 2026) — « PAR STANDARDS » : LE RELEVÉ PAR CIBLE REMIS À L'ÉLÈVE (lot C).
 *
 * Rapport : plans de travail/RAPPORT-2026-12-22-releve-par-cible.md.
 *
 * Sur les modules RÉELS (`releve-cibles.js`, `note-cibles.js`, `inscriptions-cibles.js`, `ensembles-cibles.js`,
 * `tableau-cibles.js`, `export-pdf.js`), un VRAI PDF (jsPDF du dépôt, non compressé), sur l'échelle 0-IDME :
 *   R1  une ligne par cible ; le niveau retenu, « Pas encore évaluée », « À confirmer » ;
 *   R2  les occasions passées : la production (ou l'observation), la date, le niveau ; jamais une annulée ni une remarque ;
 *   R3  les occasions à venir : la cible cochée, l'échéance non passée, aucun niveau inscrit ; sans date : « date à venir » ;
 *   R4  deux cibles jumelées tiennent sur UNE ligne, avec leurs deux niveaux ; l'élève voit douze cibles, pas dix-huit ;
 *   R5  la phrase d'exemple de Grégoire, mot pour mot avec l'échelle 0-IDME ;
 *   R6  un·e élève sans aucune donnée : douze « Pas encore évaluée », rien qui ressemble à un échec ;
 *   R7  le relevé ne contient ni « % », ni poids, ni valeur, ni note, ni le nom d'un·e autre élève (aperçu ET PDF) ;
 *   R8  le commentaire part avec le relevé ; tout texte est échappé dans l'aperçu ;
 *   R9  le PDF : un vrai document, le nom de l'enseignant·e au pied, pas de licence ; un fichier par élève pour le groupe.
 *
 * Données fictives (Zoé Fictive, Yan Inventé). BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const require = createRequire(import.meta.url);
const { jsPDF } = require('../../libs/jspdf.umd.min.js');

const clone = (x) => JSON.parse(JSON.stringify(x));
const echapperHtml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const ZOE = '2100001';
const YAN = '2100002';
const ENS = 'ENS1';
const AUJOURDHUI = '2027-02-12';
const ECHELLE = { id: 'ECH-idme', nom: '0-IDME (banc)', niveaux: [
    { code: '0', nom: 'Aucune trace', min: 0, max: 19.99, valeurCalcul: 0 }, { code: 'I', nom: 'Insuffisant', min: 20, max: 49.99, valeurCalcul: 40 },
    { code: 'D', nom: 'En développement', min: 50, max: 67.49, valeurCalcul: 60 }, { code: 'M', nom: 'Maîtrisé', min: 67.5, max: 87.49, valeurCalcul: 75 },
    { code: 'E', nom: 'Étendu', min: 87.5, max: 100, valeurCalcul: 100 }] };
const cible = (id, etiquette, extra) => Object.assign({ id, etiquette, enonce: '', poids: 7, terminale: false, criteres: [] }, extra || {});
/** Les douze cibles du plan de cours, telles que rangées : 5 et 7 à 11 dédoublées (dix-huit cibles dans l'application). */
const JUMELEES = [5, 7, 8, 9, 10, 11];
const DOUZE = [];
for (let k = 1; k <= 12; k++) {
    DOUZE.push(cible('c' + k, 'Lire ' + k, (k === 3 || k === 4) ? { niveauRetenu: 'deuxieme' } : {}));
    if (JUMELEES.indexOf(k) !== -1) DOUZE.push(cible('f' + k, 'Lire ' + k + ' (finale)', { jumelleId: 'c' + k }));
}
const CONF = { type: 'cibles', ensembleCiblesId: ENS, echelleId: ECHELLE.id, niveauSansDonnee: '0' };
const PRODUCTIONS = [
    { id: 'P1', titre: 'Artefact 1', dateEcheance: '2027-02-05', ciblesRenseignees: ['c1', 'c3'] },
    { id: 'P2', titre: 'Artefact 2', dateEcheance: '2027-03-05', ciblesRenseignees: ['c1', 'c3', 'c5'] },
    { id: 'P3', titre: 'Artefact 3', dateEcheance: null, ciblesRenseignees: ['c3'] },
    { id: 'P4', titre: 'Évaluation finale', dateEcheance: '2027-05-20', ciblesRenseignees: ['f5', 'f7'] },
    { id: 'P5', titre: 'Journal de bord', dateEcheance: '2027-04-01', ciblesRenseignees: [] },
    { id: 'P6', titre: 'Artefact passé sans niveau', dateEcheance: '2027-01-29', ciblesRenseignees: ['c2'] }];

let n = 0;
const I = (da, cibleId, niveau, date, extra) => Object.assign({ id: 'I' + (++n), type: 'inscription', da, ensembleId: ENS, cibleId, niveau,
    echelleId: niveau === null ? null : ECHELLE.id, date, horodatage: date + 'T12:00:00.000Z', productionId: null, origine: 'observation',
    noteBreve: niveau === null ? 'une remarque' : '', criteres: [] }, extra || {});
const A = (visee) => ({ id: 'A' + (++n), type: 'annulation', inscriptionId: visee.id, da: visee.da, ensembleId: ENS, cibleId: visee.cibleId,
    date: '2027-02-10', horodatage: '2027-02-10T13:00:00.000Z', raison: '' });

function monter({ inscriptions = [], cibles = DOUZE, productions = PRODUCTIONS, anonyme = false } = {}) {
    const dom = new JSDOM('<!doctype html><html><body></body></html>');
    const doc = dom.window.document;
    const store = { test_ensemblesCibles: [{ id: ENS, coursId: null, cibles: clone(cibles) }], test_echellesTemplates: [clone(ECHELLE)],
        test_inscriptionsCibles: clone(inscriptions), groupeCoursActif: { id: 'GC1' },
        trimestres: [{ id: 'h2027', nom: 'Hiver 2027', actif: true }] };
    const db = { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync: () => {}, get: async (k) => (k in store ? clone(store[k]) : null), set: async () => {} };
    const etudiants = [{ da: ZOE, nom: 'Fictive', prenom: 'Zoé' }, { da: YAN, nom: 'Inventé', prenom: 'Yan' }];
    const designation = { etat: 'ok', id: 'cib-banc', donnees: { id: 'cib-banc', nom: 'Par standards du banc', configuration: clone(CONF) } };
    const win = { echapperHtml };
    const globaux = { db, cle: (k) => 'test_' + k, echapperHtml, document: doc, Event: dom.window.Event, ...fonctionsDeLEchelle(),
        obtenirEchelleResolue: (id) => clone((store.test_echellesTemplates || []).find(e => e.id === id) || null),
        obtenirDonneesSelonMode: (k) => (k === 'groupeEtudiants' ? etudiants : (k === 'productions' ? clone(productions) : [])),
        obtenirEcheanceEffective: (p) => ({ date: p.dateEcheance || null, assignee: true }),
        arrondirNoteAuDixieme: (x) => Math.round(x * 10) / 10, toggleDisplay: () => {}, alert: () => {},
        genererBadgePratiqueHTML: () => '', estModeAnonymisation: () => anonyme, URL: dom.window.URL, setTimeout };
    chargerScript('js/pratiques/ensembles-cibles.js', globaux, win);
    chargerScript('js/pratiques/inscriptions-cibles.js', globaux, win);
    chargerScript('js/pratiques/note-cibles.js', globaux, win);
    win.TableauNotation = { MOTS: { reglages: 'Réglages' }, couleurSure: (c) => c || '', rafraichirSiAffiche() {} };
    win.designerPratiqueActive = () => clone(designation);
    chargerScript('js/tableau-cibles.js', globaux, win);
    chargerScript('js/export-pdf.js', globaux, win);
    const docs = [];
    win.jspdf = { jsPDF: function (opts) { const d = new jsPDF(Object.assign({}, opts, { compress: false })); docs.push(d); return d; } };
    chargerScript('js/pratiques/releve-cibles.js', globaux, win);
    // La date du jour du banc : le relevé lit `InscriptionsCibles.dateDuJour`.
    win.InscriptionsCibles.dateDuJour = () => AUJOURDHUI;
    return { win, RC: win.ReleveCibles, doc, docs, store, html: (t) => { const d = doc.createElement('div'); d.innerHTML = t; return d; } };
}
const ligne = (releve, id) => releve.lignes.find(l => l.id === id);
/** Tout le texte posé dans un PDF non compressé, décodé (les parenthèses et l'octal de jsPDF). */
function texteDuPDF(d) {
    const sortie = d.output();
    const morceaux = [];
    const re = /\(((?:\\.|[^\\)])*)\) Tj/g;
    let m;
    while ((m = re.exec(sortie)) !== null) morceaux.push(m[1].replace(/\\(\d{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\(.)/g, '$1'));
    return morceaux.join('\n');
}

const INSCRIPTIONS = () => {
    const annulee = I(ZOE, 'c1', 'I', '2027-01-20', { productionId: 'P1', origine: 'production' });
    return [
        annulee, A(annulee),
        I(ZOE, 'c1', 'D', '2027-02-05', { productionId: 'P1', origine: 'production' }),
        I(ZOE, 'c1', null, '2027-02-06'),
        I(ZOE, 'c1', 'M', '2027-02-09', { origine: 'conversation' }),
        I(ZOE, 'c3', 'D', '2027-02-05', { productionId: 'P1', origine: 'production' }),
        I(ZOE, 'c5', 'D', '2027-02-08'),
        I(YAN, 'c1', 'E', '2027-02-05', { productionId: 'P1', origine: 'production', noteBreve: 'Bravo Yan' }),
        I(YAN, 'c2', 'I', '2027-02-01')];
};

describe('R1 · une ligne par cible, et ce qu\'elle dit du niveau', () => {
    it('douze lignes pour dix-huit cibles rangées, numérotées de 1 à 12, dans l\'ordre', () => {
        const r = monter({ inscriptions: INSCRIPTIONS() }).RC.lire(ZOE);
        expect(r.lignes.length).toBe(12);
        expect(r.lignes.map(l => l.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        expect(r.lignes.map(l => l.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12']);
        expect(r.lignes.map(l => l.nom).slice(0, 2)).toEqual(['1. Lire 1', '2. Lire 2']);
        expect(r.eleve).toBe('Zoé Fictive');
        expect(r.date).toBe(AUJOURDHUI);
    });
    it('le niveau retenu ; « Pas encore évaluée » ; « À confirmer » et son seul résultat', () => {
        const m = monter({ inscriptions: INSCRIPTIONS() });
        const r = m.RC.lire(ZOE);
        expect([ligne(r, 'c1').etat, ligne(r, 'c1').niveau]).toEqual(['retenu', 'M · Maîtrisé']);
        expect([ligne(r, 'c2').etat, ligne(r, 'c2').niveau]).toEqual(['pas-encore', null]);
        expect([ligne(r, 'c3').etat, ligne(r, 'c3').niveau]).toEqual(['a-confirmer', 'D · En développement']);
        const t = m.RC.texteDeLaLigne(ligne(r, 'c3'));
        expect(t.niveaux).toEqual([{ libelle: 'Niveau retenu', texte: 'À confirmer. Tu as un seul résultat (D · En développement) : il m’en faut un deuxième pour retenir un niveau.' }]);
        expect(m.RC.texteDeLaLigne(ligne(r, 'c2')).niveaux[0].texte).toBe('aucun pour l’instant (cible pas encore évaluée)');
    });
    it('une étiquette qui porte déjà un numéro n\'en reçoit pas un second', () => {
        const { RC } = monter();
        expect(RC.nomDeLaCible('3. Rédiger', 3)).toBe('3. Rédiger');
        expect(RC.nomDeLaCible('Cible 4 : réviser', 4)).toBe('Cible 4 : réviser');
        expect(RC.nomDeLaCible('Réviser', 12)).toBe('12. Réviser');
    });
    it('le niveau « sans donnée » inscrit se lit par son nom, comme un niveau', () => {
        const r = monter({ inscriptions: [I(ZOE, 'c6', '0', '2027-02-05')] }).RC.lire(ZOE);
        expect([ligne(r, 'c6').etat, ligne(r, 'c6').niveau]).toEqual(['retenu', '0 · Aucune trace']);
    });
});

describe('R2 · les occasions passées', () => {
    it('la production ou l\'origine, la date, le niveau, de la plus ancienne à la plus récente ; ni annulée ni remarque', () => {
        const m = monter({ inscriptions: INSCRIPTIONS() });
        const l = ligne(m.RC.lire(ZOE), 'c1');
        expect(l.passees).toEqual([
            { quoi: 'Artefact 1', date: '2027-02-05', niveau: 'D · En développement', partie: '' },
            { quoi: 'Conversation', date: '2027-02-09', niveau: 'M · Maîtrisé', partie: '' }]);
        expect(m.RC.texteDeLaLigne(l).passees[0]).toBe('Artefact 1, 5 février 2027 : D · En développement');
        expect(ligne(m.RC.lire(ZOE), 'c5').passees[0].quoi).toBe('Observation en classe');
    });
});

describe('R3 · les occasions à venir', () => {
    it('la cible cochée, l\'échéance non passée, aucun niveau inscrit ; sans date : « date à venir », en dernier', () => {
        const m = monter({ inscriptions: INSCRIPTIONS() });
        const r = m.RC.lire(ZOE);
        expect(ligne(r, 'c1').aVenir).toEqual([{ quoi: 'Artefact 2', date: '2027-03-05', partie: '' }]);
        expect(ligne(r, 'c3').aVenir).toEqual([{ quoi: 'Artefact 2', date: '2027-03-05', partie: '' }, { quoi: 'Artefact 3', date: '', partie: '' }]);
        expect(m.RC.texteDeLaLigne(ligne(r, 'c3')).aVenir[1]).toBe('Artefact 3, date à venir');
        expect(ligne(r, 'c2').aVenir, 'une échéance passée sans niveau n\'est ni passée ni à venir').toEqual([]);
        expect(m.RC.texteDeLaLigne(ligne(r, 'c2')).aVenir).toEqual([]);
    });
    it('une échéance aujourd\'hui est encore à venir ; un niveau inscrit pour la production l\'en retire', () => {
        const productions = [{ id: 'PA', titre: 'Aujourd\'hui', dateEcheance: AUJOURDHUI, ciblesRenseignees: ['c1'] },
            { id: 'PB', titre: 'Déjà faite', dateEcheance: '2027-03-01', ciblesRenseignees: ['c1'] }];
        const r = monter({ productions, inscriptions: [I(ZOE, 'c1', 'D', '2027-02-11', { productionId: 'PB', origine: 'production' })] }).RC.lire(ZOE);
        expect(ligne(r, 'c1').aVenir.map(o => o.quoi)).toEqual(['Aujourd\'hui']);
        expect(ligne(r, 'c1').passees.map(o => o.quoi)).toEqual(['Déjà faite']);
    });
    it('une production où aucune cible n\'est cochée n\'apparaît dans aucune ligne ; l\'enseignant·e en est averti·e', () => {
        const m = monter({ inscriptions: INSCRIPTIONS() });
        const r = m.RC.lire(ZOE);
        expect(r.sansCible).toEqual(['Journal de bord']);
        expect(JSON.stringify(r.lignes)).not.toContain('Journal de bord');
        expect(m.RC.versHTML(r), 'jamais dans ce que l\'élève lit').not.toContain('Journal de bord');
    });
});

describe('R4 · deux cibles jumelées, une seule ligne', () => {
    it('le niveau du trimestre et celui de la finale ; les occasions des deux, la finale nommée', () => {
        const m = monter({ inscriptions: [I(ZOE, 'c5', 'D', '2027-02-08'), I(ZOE, 'f5', 'M', '2027-05-20', { productionId: 'P4', origine: 'production' })] });
        const l = ligne(m.RC.lire(ZOE), 'c5');
        expect(l.jumelee).toBe(true);
        expect([l.trimestre.niveau, l.finale.niveau, l.finaleRemplace]).toEqual(['D · En développement', 'M · Maîtrisé', true]);
        const t = m.RC.texteDeLaLigne(l);
        expect(t.niveaux).toEqual([{ libelle: 'Pendant le trimestre', texte: 'D · En développement' }, { libelle: 'À l’évaluation finale', texte: 'M · Maîtrisé' }]);
        expect(t.notes).toEqual(['Ton niveau à l’évaluation finale est plus haut : c’est lui que je retiens.']);
        expect(l.passees.map(o => [o.quoi, o.partie])).toEqual([['Observation en classe', ''], ['Évaluation finale', 'évaluation finale']]);
        expect(t.regle.join(' ')).toContain('Si ton niveau à l’évaluation finale est plus haut que celui du trimestre, il le remplace.');
    });
    it('avant la finale : « Pas encore évaluée » pour elle, et l\'évaluation finale parmi les occasions à venir', () => {
        const m = monter({ inscriptions: [I(ZOE, 'c5', 'D', '2027-02-08')] });
        const l = ligne(m.RC.lire(ZOE), 'c5');
        expect([l.trimestre.etat, l.finale.etat, l.finaleRemplace]).toEqual(['retenu', 'pas-encore', false]);
        expect(l.aVenir).toEqual([{ quoi: 'Artefact 2', date: '2027-03-05', partie: '' }, { quoi: 'Évaluation finale', date: '2027-05-20', partie: 'évaluation finale' }]);
        expect(m.RC.texteDeLaLigne(l).notes).toEqual([]);
    });
    it('une finale plus basse : les deux niveaux se lisent, rien n\'est remplacé', () => {
        const l = ligne(monter({ inscriptions: [I(ZOE, 'c7', 'M', '2027-02-08'), I(ZOE, 'f7', 'D', '2027-05-20')] }).RC.lire(ZOE), 'c7');
        expect([l.trimestre.niveau, l.finale.niveau, l.finaleRemplace]).toEqual(['M · Maîtrisé', 'D · En développement', false]);
    });
});

describe('R5 · la phrase d\'exemple du « deuxième meilleur niveau »', () => {
    it('avec l\'échelle 0-IDME, la phrase de Grégoire, mot pour mot', () => {
        const m = monter();
        expect(m.RC.codesDeLExemple(ECHELLE, '0')).toEqual({ bas: 'D', haut: 'M' });
        const t = m.RC.texteDeLaLigne(ligne(m.RC.lire(ZOE), 'c3'));
        expect(t.regle).toEqual(['Je retiens le plus haut niveau que tu as atteint ou dépassé au moins deux fois.',
            'Par exemple, si tu obtiens D, puis M, je retiens D. Si tu obtiens M une deuxième fois, je retiens M.']);
        expect(m.RC.texteDeLaLigne(ligne(m.RC.lire(ZOE), 'c1')).regle).toEqual(['Je retiens ton meilleur niveau.']);
    });
    it('une autre échelle : ses deux niveaux du milieu ; une échelle illisible : pas d\'exemple', () => {
        const { RC } = monter();
        const cinq = { niveaux: [0, 1, 2, 3, 4].map(k => ({ code: String(k), nom: 'N' + k, min: k * 20, max: k * 20 + 19.99, valeurCalcul: k * 25 })) };
        expect(RC.codesDeLExemple(cinq, '0')).toEqual({ bas: '2', haut: '3' });
        expect(RC.codesDeLExemple(null, '0')).toBe(null);
    });
});

describe('R6 · un·e élève sans aucune donnée', () => {
    it('douze « Pas encore évaluée », aucune occasion passée, rien qui ressemble à un échec', () => {
        const m = monter({ inscriptions: [] });
        const r = m.RC.lire(ZOE);
        expect(r.lignes.length).toBe(12);
        r.lignes.forEach(l => {
            const t = m.RC.texteDeLaLigne(l);
            t.niveaux.forEach(nv => expect(nv.texte).toBe(l.jumelee ? 'Pas encore évaluée' : 'aucun pour l’instant (cible pas encore évaluée)'));
            expect(t.passees).toEqual([]);
        });
        const texte = m.html(m.RC.versHTML(r)).textContent;
        for (const mot of ['Aucune trace', 'sans donnée', 'Insuffisant', 'échec', '0 ·']) expect(texte, mot).not.toContain(mot);
        expect(texte).toContain('Aucune pour l’instant.');
    });
    it('une pratique sans cible : le relevé le dit, sans planter', () => {
        const m = monter({ cibles: [] });
        const r = m.RC.lire(ZOE);
        expect(r.lignes).toEqual([]);
        expect(m.html(m.RC.versHTML(r)).textContent).toContain('Ce cours n’a pas encore de cible.');
        expect(() => m.RC.versPDF(r)).not.toThrow();
    });
});

describe('R7 · ni note, ni pourcentage, ni poids, ni un·e autre élève', () => {
    const interdits = (texte) => {
        expect(texte).not.toMatch(/%/);
        expect(texte).not.toMatch(/\d+\s*(pour cent|sur 100)/i);
        for (const mot of ['Yan', 'Inventé', 'Bravo', YAN, 'Poids', 'poids', 'Valeur', 'Note', 'note ', 'Moyenne', 'moyenne', 'groupe']) expect(texte, mot).not.toContain(mot);
        for (const valeur of ['40', '60', '75', '100']) expect(texte, 'la valeur ' + valeur).not.toMatch(new RegExp('(^|[^0-9])' + valeur + '([^0-9]|$)'));
    };
    it('l\'aperçu de Zoé', () => {
        const m = monter({ inscriptions: INSCRIPTIONS() });
        const texte = m.html(m.RC.versHTML(m.RC.lire(ZOE))).textContent.replace(/2027-\d\d-\d\d/g, '');
        interdits(texte.replace('ne donne pas de note', ''));
        expect(texte).toContain('Zoé Fictive');
    });
    it('le PDF de Zoé', () => {
        const m = monter({ inscriptions: INSCRIPTIONS() });
        const texte = texteDuPDF(m.RC.versPDF(m.RC.lire(ZOE))).replace(/2027-\d\d-\d\d/g, '');
        interdits(texte.replace('ne donne pas de note', '').replace(/Page \d+ \/ \d+/g, '').replace('Hiver 2027', ''));
        expect(texte).toContain('Zoé Fictive');
        expect(texte).toContain('Relevé de tes cibles');
    });
    it('le modèle ne porte ni poids, ni valeur ponctuelle, ni DA', () => {
        const r = monter({ inscriptions: INSCRIPTIONS() }).RC.lire(ZOE);
        const brut = JSON.stringify(r);
        for (const champ of ['"poids"', '"valeurCalcul"', '"valeur"', '"da"', ZOE, '"noteBreve"']) expect(brut, champ).not.toContain(champ);
    });
});

describe('R8 · les commentaires et l\'échappement', () => {
    it('le commentaire d\'une cible et le mot général partent avec le relevé ; vides, ils ne laissent rien', () => {
        const m = monter({ inscriptions: INSCRIPTIONS() });
        const r = m.RC.lire(ZOE, { general: '  Continue ainsi.  ', parCible: { c1: 'Tes citations sont bien choisies.', c2: '   ' } });
        expect(r.general).toBe('Continue ainsi.');
        expect(ligne(r, 'c1').commentaire).toBe('Tes citations sont bien choisies.');
        expect(ligne(r, 'c2').commentaire).toBe('');
        const d = m.html(m.RC.versHTML(r));
        expect(d.querySelector('.rc-general').textContent).toBe('Un mot de ton enseignant·e : Continue ainsi.');
        expect(d.querySelectorAll('.rc-commentaire-lu').length).toBe(1);
        expect(texteDuPDF(m.RC.versPDF(r))).toContain('Commentaire : Tes citations sont bien choisies.');
    });
    it('les rétroactions déjà inscrites ne vont pas au relevé', () => {
        const m = monter({ inscriptions: [I(ZOE, 'c1', 'D', '2027-02-05', { noteBreve: 'Note pour moi seulement' })] });
        expect(m.RC.versHTML(m.RC.lire(ZOE))).not.toContain('Note pour moi seulement');
    });
    it('une étiquette, un titre de production et un commentaire piégés sont échappés', () => {
        const piege = '<img src=x onerror=1>';
        const m = monter({ cibles: [cible('c1', piege)], productions: [{ id: 'P1', titre: piege, dateEcheance: '2027-03-01', ciblesRenseignees: ['c1'] }] });
        const texte = m.RC.versHTML(m.RC.lire(ZOE, { general: piege, parCible: { c1: piege } })) + m.RC.versHTML(m.RC.lire(ZOE, { parCible: { c1: piege } }), { champs: true });
        expect(texte).not.toContain('<img');
        expect(texte).toContain('&lt;img src=x onerror=1&gt;');
    });
    it('la fenêtre de l\'enseignant·e : une zone de commentaire par ligne du relevé', () => {
        const m = monter({ inscriptions: INSCRIPTIONS() });
        const d = m.html(m.RC.versHTML(m.RC.lire(ZOE), { champs: true }));
        expect(Array.from(d.querySelectorAll('.rc-commentaire')).map(z => z.dataset.cible).length).toBe(12);
        expect(d.querySelector('.rc-general')).toBe(null);
    });
});

describe('R9 · le PDF', () => {
    it('un vrai document : le titre, les douze cibles, le nom de l\'enseignant·e absent du banc, aucune image de licence', () => {
        const m = monter({ inscriptions: INSCRIPTIONS() });
        const d = m.RC.versPDF(m.RC.lire(ZOE));
        const sortie = d.output();
        expect(sortie.slice(0, 5)).toBe('%PDF-');
        expect(sortie, 'la licence est une option, éteinte').not.toContain('/Subtype /Image');
        const texte = texteDuPDF(d);
        for (let k = 1; k <= 12; k++) expect(texte, 'cible ' + k).toContain(k + '. Lire ' + k);
        expect(texte).toContain('Par exemple, si tu obtiens D, puis M, je retiens D.');
        expect(texte).toContain('Occasions à venir');
        expect(d.internal.getNumberOfPages()).toBeGreaterThan(1);
    });
    it('les relevés du groupe : un fichier par élève, chacun avec ses seules données, le mot général à tous', () => {
        const m = monter({ inscriptions: INSCRIPTIONS() });
        const releves = m.RC.relevesDuGroupe({ general: 'Bonne relâche.' });
        expect(releves.map(r => r.nom)).toEqual(['releve-cibles-Zoe-Fictive-2027-02-12.pdf', 'releve-cibles-Yan-Invente-2027-02-12.pdf']);
        expect(releves.map(r => r.releve.eleve)).toEqual(['Zoé Fictive', 'Yan Inventé']);
        const zoe = texteDuPDF(m.RC.versPDF(releves[0].releve)), yan = texteDuPDF(m.RC.versPDF(releves[1].releve));
        expect(zoe).not.toContain('Yan');
        expect(yan).not.toContain('Zoé');
        expect(yan).toContain('E · Étendu');
        expect(zoe).not.toContain('E · Étendu');
        for (const t of [zoe, yan]) expect(t).toContain('Bonne relâche.');
    });
    it('deux élèves du même nom : deux fichiers distincts, sans DA dans le nom', () => {
        const m = monter();
        m.win.designerPratiqueActive = ((avant) => () => avant())(m.win.designerPratiqueActive);
        const RC = m.RC;
        const noms = (() => {
            // Le même prénom et le même nom, deux DA : le harnais rend la liste ; on la double ici par le contexte.
            const ctxAvant = m.win.TableauCibles.completerContexte;
            m.win.TableauCibles.completerContexte = (base) => ctxAvant(Object.assign({}, base, { etudiants: [{ da: ZOE, nom: 'Fictive', prenom: 'Zoé' }, { da: YAN, nom: 'Fictive', prenom: 'Zoé' }] }));
            return RC.relevesDuGroupe().map(r => r.nom);
        })();
        expect(noms).toEqual(['releve-cibles-Zoe-Fictive-2027-02-12.pdf', 'releve-cibles-Zoe-Fictive-2027-02-12-2.pdf']);
    });
});

describe('R10 · les retouches de la vérification (22 déc. 2026)', () => {
    it('sous « le deuxième meilleur », une cible qui n\'a que le niveau 0 inscrit dit ce niveau, comme sous les autres règles', () => {
        const m = monter({ inscriptions: [I(ZOE, 'c3', '0', '2027-02-05'), I(ZOE, 'c6', '0', '2027-02-05'), I(ZOE, 'c4', '0', '2027-02-01'), I(ZOE, 'c4', '0', '2027-02-08')] });
        const r = m.RC.lire(ZOE);
        for (const id of ['c3', 'c4', 'c6']) expect([id, ligne(r, id).etat, ligne(r, id).niveau]).toEqual([id, 'retenu', '0 · Aucune trace']);
        expect(ligne(r, 'c3').passees.length).toBe(1);
    });
    it('un 0 puis un vrai résultat sous « le deuxième meilleur » : toujours « À confirmer »', () => {
        const r = monter({ inscriptions: [I(ZOE, 'c3', '0', '2027-02-01'), I(ZOE, 'c3', 'M', '2027-02-05')] }).RC.lire(ZOE);
        expect([ligne(r, 'c3').etat, ligne(r, 'c3').niveau]).toEqual(['a-confirmer', 'M · Maîtrisé']);
    });
    it('en mode anonymisé, les deux fenêtres préviennent l\'enseignant·e ; hors de ce mode, rien ; jamais dans le relevé', () => {
        const AVIS = 'Le mode anonymisé est actif : les PDF porteront les noms d’emprunt, pas les vrais noms.';
        const a = monter({ inscriptions: INSCRIPTIONS(), anonyme: true });
        expect(a.RC.ouvrir(ZOE).querySelector('.rc-avis-anonyme').textContent).toBe(AVIS);
        a.RC.fermer();
        expect(a.RC.ouvrirGroupe().querySelector('.rc-avis-anonyme').textContent).toBe(AVIS);
        expect(a.RC.versHTML(a.RC.lire(ZOE))).not.toContain('anonymisé');
        const b = monter({ inscriptions: INSCRIPTIONS() });
        expect(b.RC.ouvrir(ZOE).querySelector('.rc-avis-anonyme')).toBe(null);
    });
    it('le .zip du groupe part par le téléchargement commun (FichierSortant), qui garde l\'URL pour Safari', async () => {
        const m = monter({ inscriptions: INSCRIPTIONS() });
        m.win.JSZip = require('../../libs/jszip.min.js');
        const partis = [];
        m.win.FichierSortant = { telecharger: (blob, nom) => { partis.push([nom, blob && blob.size > 0]); return {}; } };
        const overlay = m.RC.ouvrirGroupe();
        overlay.querySelector('[data-rc="telecharger-groupe"]').click();
        await vi.waitFor(() => expect(partis.length).toBe(1), { timeout: 10000 });
        expect(partis[0]).toEqual(['releves-cibles-2027-02-12.zip', true]);
        expect(overlay.querySelector('.rc-annonce').textContent).toBe('2 relevés téléchargés.');
        const source = require('fs').readFileSync(require('path').resolve(__dirname, '../../js/pratiques/releve-cibles.js'), 'utf8');
        expect(source, 'aucune URL libérée à la main dans le relevé').not.toMatch(/revokeObjectURL|createObjectURL/);
    });
});
