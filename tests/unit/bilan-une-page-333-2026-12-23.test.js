/**
 * #333, LOT 3 (lot B de la 1.293, 23 déc. 2026) — LE BILAN D'UNE PAGE REMIS À L'ÉLÈVE.
 *
 * Décidé le 15 oct. 2026 : une page, nominative ; le nom de la pratique (sans sa description), la note, la phrase de
 * construction ; ni détail par production, ni indices A, C ou P.
 *
 * L'ESSAI OBLIGATOIRE DE LA CONSIGNE : LE PDF ET LE CSV NE SE CONTREDISENT PAS. Sur les modules RÉELS du calcul (le
 * bac du banc #738 : cumulative, hybride, spécifications), la note et le statut du bilan sont ceux de la ligne de la
 * synthèse CSV du même élève, dans chaque cas : note calculée, provisoire ou finale, note retenue, note absente.
 *
 * Le PDF est un vrai document jsPDF (la bibliothèque de l'application), dont le texte est relu.
 * ⚠ Ce banc ne fige pas les mots lus par l'élève au-delà de ce que le rapport soumet à Grégoire : il les lit dans
 * `BilanFinDeTrimestre.MOTS`.
 *
 *   cd tests && npx vitest run unit/bilan-une-page-333-2026-12-23.test.js
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { tranche } from './_helpers/tranche.js';
import { DA, banc, marquer, PRODUCTIONS_SOM, COPIES_SOM, pratiqueSOM, PRODUCTIONS_SPE, COPIES_SPE, PRATIQUE_SPE,
    productionsSTD, COPIES_STD, pratiqueSTD, CATEGORIES } from './_helpers/banc-non-recu-evaluee-738.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const require = createRequire(import.meta.url);
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');

const ALICE = { da: DA.ALICE, nom: 'Assidue', prenom: 'Alice', groupe: '01' };
const BOREAL = { da: DA.BOREAL, nom: 'Boréal', prenom: 'Bruno', groupe: '01' };
const NOTE = 8, STATUT = 9, FIXEE = 11;

/** Le module de l'export chargé dans le bac du calcul réel ; rend `{ B, X, ctx(plus) }`. */
function monter({ pratique, productions, evaluations }) {
    const b = banc({ pratique, productions, evaluations });
    const pourcent = new Function('window', lire('js/note-pourcentage.js') + '\nreturn window;')({});
    Object.assign(b.win, { formaterPourcentage: pourcent.formaterPourcentage, arrondirNoteAuDixieme: pourcent.arrondirNoteAuDixieme });
    new Function('window', 'db', 'cle', 'simulerIndices', 'formaterPourcentage', 'arrondirNoteAuDixieme', 'echapperHtml',
        lire('js/export-resultats-finaux.js'))(b.win, { getSync: () => ({}) }, (k) => k, b.win.simulerIndices,
        pourcent.formaterPourcentage, pourcent.arrondirNoteAuDixieme, (t) => String(t));
    const ctx = (plus) => Object.assign({ cours: 'Écriture et littérature', trimestre: 'Automne 2026', pratiqueId: pratique.id,
        pratiqueNom: pratique.nom, notesFinales: !!(pratique.configuration && pratique.configuration.notesFinales),
        cumulative: b.win.familleDeduiteParId(pratique.id).type === 'sommative' }, plus || {});
    return { b, B: b.win.BilanFinDeTrimestre, X: b.win._exportResultats, ctx, simuler: b.win.simulerIndices };
}

const JEUX = {
    cumulative: () => ({ pratique: pratiqueSOM(null), productions: PRODUCTIONS_SOM, evaluations: COPIES_SOM }),
    hybride: () => ({ pratique: pratiqueSTD(), productions: productionsSTD(), evaluations: COPIES_STD }),
    hybrideFinale: () => ({ pratique: pratiqueSTD({ notesFinales: true }), productions: productionsSTD(), evaluations: COPIES_STD }),
    deuxBlocs: () => ({ pratique: pratiqueSTD({ hybride: true, notesFinales: true }), productions: productionsSTD(CATEGORIES), evaluations: COPIES_STD }),
    specifications: () => ({ pratique: PRATIQUE_SPE, productions: PRODUCTIONS_SPE, evaluations: COPIES_SPE })
};

describe('#333 · le bilan et la synthèse CSV disent la même note et le même statut (essai obligatoire)', () => {
    for (const [nom, jeu] of Object.entries(JEUX)) {
        it(nom + ' : pour chaque élève, la note du bilan est la cellule « Note finale » du CSV, au caractère près', () => {
            const m = monter(jeu());
            for (const eleve of [ALICE, BOREAL]) {
                const ligne = m.X.construireLignesSynthese([eleve], m.ctx(), m.simuler)[0];
                const bilan = m.B.construire(eleve, m.ctx(), m.simuler);
                expect(typeof ligne[NOTE], nom).toBe('number');
                expect(bilan.note).toBe(ligne[NOTE]);
                expect(bilan.texteNote).toBe(m.b.win.formaterPourcentage(ligne[NOTE]));
                expect(bilan.statut).toBe(ligne[STATUT]);
                expect(bilan.titreNote).toBe(ligne[STATUT] === 'final' ? 'Ta note finale' : (nom === 'cumulative' ? 'Ta note du cours à ce jour' : 'Ta note provisoire'));
            }
        });
    }

    it('les deux statuts sont joués : « provisoire » sans la case « Notes finales », « final » avec', () => {
        const provisoire = monter(JEUX.hybride()); const finale = monter(JEUX.hybrideFinale());
        expect(provisoire.B.construire(ALICE, provisoire.ctx(), provisoire.simuler)).toMatchObject({ statut: 'provisoire', titreNote: 'Ta note provisoire' });
        expect(finale.B.construire(ALICE, finale.ctx(), finale.simuler)).toMatchObject({ statut: 'final', titreNote: 'Ta note finale' });
    });

    it('« note provisoire » reste aux pratiques alternatives (principe du 30 oct.) : une cumulative non finale dit « à ce jour »', () => {
        const som = monter(JEUX.cumulative());
        expect(som.ctx().cumulative).toBe(true);
        expect(som.B.construire(ALICE, som.ctx(), som.simuler)).toMatchObject({ statut: 'provisoire', titreNote: 'Ta note du cours à ce jour' });
        expect(som.B.construire(ALICE, som.ctx({ notesFinales: true }), som.simuler)).toMatchObject({ statut: 'final', titreNote: 'Ta note finale' });
        const spe = monter(JEUX.specifications());
        expect(spe.ctx().cumulative).toBe(false);
        expect(spe.B.construire(ALICE, spe.ctx(), spe.simuler).titreNote).toBe('Ta note provisoire');
    });

    it('la note retenue par l\'enseignant·e prime, comme dans le CSV, et la phrase le dit', () => {
        const m = monter(JEUX.cumulative());
        const ctx = m.ctx({ notesRetenues: { [DA.ALICE]: { note: 61 } } });
        const ligne = m.X.construireLignesSynthese([ALICE], ctx, m.simuler)[0];
        const bilan = m.B.construire(ALICE, ctx, m.simuler);
        expect([ligne[NOTE], ligne[FIXEE]]).toEqual([61, 'oui']);
        expect(bilan.note).toBe(61);
        expect(bilan.construction).toBe(m.B.MOTS.fixee);
        // L'autre élève garde sa note calculée et sa phrase.
        expect(m.B.construire(BOREAL, ctx, m.simuler).construction).toBe(m.B.MOTS.cumulative(2));
    });

    it('la note qui ne se construit pas : ni chiffre ni phrase de construction, la cause du calcul, « provisoire »', () => {
        // Hybride, un·e élève sans aucune copie : le calcul déclare sa cause, la même qu'au Statut du CSV.
        const m = monter(JEUX.hybrideFinale());
        const SANS_COPIE = { da: '2000099', nom: 'Sanscopie', prenom: 'Camille', groupe: '01' };
        const ligne = m.X.construireLignesSynthese([SANS_COPIE], m.ctx(), m.simuler)[0];
        const bilan = m.B.construire(SANS_COPIE, m.ctx(), m.simuler);
        const cause = m.simuler(SANS_COPIE.da, m.ctx().pratiqueId).causeNonConstructible;
        expect(cause).toBeTruthy();
        expect(ligne[NOTE]).toBe('');
        expect(ligne[STATUT]).toBe('non constructible – ' + cause);
        expect(bilan).toMatchObject({ note: null, construction: '', titreNote: 'Ta note provisoire' });
        expect(bilan.texteNote).toBe(m.B.MOTS.sansNote(cause));
        expect(bilan.texteNote).toMatch(/^Ta note ne peut pas encore être calculée\. [A-ZÀ-Ü].+[.!?…] Parles-en à ton enseignant·e\.$/);
        expect(m.B.MOTS.sansNote('aucune copie')).toBe('Ta note ne peut pas encore être calculée. Aucune copie. Parles-en à ton enseignant·e.');
        expect(m.B.MOTS.sansNote('Déjà une phrase.')).toBe('Ta note ne peut pas encore être calculée. Déjà une phrase. Parles-en à ton enseignant·e.');
    });

    it('la note absente sans cause déclarée (spécifications, aucune copie) : les deux phrases seules', () => {
        const m = monter({ pratique: PRATIQUE_SPE, productions: PRODUCTIONS_SPE, evaluations: marquer(COPIES_SPE, DA.BOREAL, 'D1') });
        const ligne = m.X.construireLignesSynthese([BOREAL], m.ctx(), m.simuler)[0];
        const cause = m.simuler(DA.BOREAL, PRATIQUE_SPE.id).causeNonConstructible;
        expect(ligne[NOTE]).toBe('');
        expect(m.B.construire(BOREAL, m.ctx(), m.simuler).texteNote).toBe(m.B.MOTS.sansNote(cause || null));
        expect(m.B.MOTS.sansNote(null)).toBe('Ta note ne peut pas encore être calculée. Parles-en à ton enseignant·e.');
    });

    it('une note fixée là où le calcul ne se construit pas : la note fixée, finale seulement si « Notes finales » est cochée', () => {
        const m = monter({ pratique: PRATIQUE_SPE, productions: PRODUCTIONS_SPE, evaluations: marquer(COPIES_SPE, DA.BOREAL, 'D1') });
        const fixe = { notesRetenues: { [DA.BOREAL]: { note: 62 } } };
        expect(m.B.construire(BOREAL, m.ctx(fixe), m.simuler)).toMatchObject({ note: 62, statut: 'fixée par toi', titreNote: 'Ta note provisoire', construction: m.B.MOTS.fixee });
        expect(m.B.construire(BOREAL, m.ctx(Object.assign({ notesFinales: true }, fixe)), m.simuler).titreNote).toBe('Ta note finale');
    });

    it('sans pratique assignée : pas de note, la phrase sans cause, et le bloc de la pratique le dit', () => {
        const m = monter(JEUX.cumulative());
        const bilan = m.B.construire(ALICE, { cours: 'Écriture et littérature' }, () => ({ P: 0, noteConstructible: false }));
        expect(bilan).toMatchObject({ note: null, construction: '', pratique: m.B.MOTS.sansPratique, texteNote: m.B.MOTS.sansNote(null) });
    });
});

describe('#333 · la phrase de construction suit ce que le calcul a fait', () => {
    it('cumulative : le nombre d\'évaluations COMPTÉES par le récit', () => {
        const m = monter(JEUX.cumulative());
        expect(m.B.construire(ALICE, m.ctx(), m.simuler).construction).toBe('Ta note est la moyenne pondérée de tes 2 évaluations.');
        expect(m.B.MOTS.cumulative(1)).toBe('Ta note est celle de ta seule évaluation comptée.');
    });

    it('hybride avec terminale : les deux pourcentages du calcul (60 % et 40 %), et « ton portfolio »', () => {
        const m = monter(JEUX.hybride());
        const d = m.b.win.calculerDetailsNoteFinale(DA.ALICE);
        expect([d.portfolio.ponderationNormalisee, d.terminal.ponderationNormalisee, d.portfolio.avecArtefacts]).toEqual(['60', '40', true]);
        expect(m.B.construire(ALICE, m.ctx(), m.simuler).construction.replace(/\u00a0/g, ' ')).toBe('Ta note combine ton portfolio (60 %) et ta production terminale (40 %).');
    });

    it('hybride à deux blocs : les trois parts nommées, sans pourcentage inventé', () => {
        const m = monter(JEUX.deuxBlocs());
        expect(m.B.construire(ALICE, m.ctx(), m.simuler).construction).toBe('Ta note combine tes productions retenues, tes productions obligatoires et ta production terminale.');
    });

    it('spécifications : le palier que le calcul a atteint', () => {
        const m = monter(JEUX.specifications());
        const palier = m.simuler(DA.ALICE, PRATIQUE_SPE.id).recit.synthese.palier;
        expect(palier).toBeTruthy();
        expect(m.B.construire(ALICE, m.ctx(), m.simuler).construction).toBe(m.B.MOTS.specifications(palier));
    });

    it('dénotation et « Par standards » : la phrase de la famille du récit', () => {
        const m = monter(JEUX.cumulative());
        const avec = (famille) => m.B.construire(ALICE, m.ctx(), () => ({ P: 80, noteConstructible: true, recit: { famille, resultats: [], synthese: {} } })).construction;
        expect(avec('DEN')).toBe(m.B.MOTS.denotation);
        expect(avec('CIB')).toBe(m.B.MOTS.cibles);
        expect(avec('???')).toBe('');   // une famille inconnue : aucune phrase plutôt qu'une phrase fausse
    });
});

describe('#333 · ce que la page contient, et ce qu\'elle ne contient pas', () => {
    const { jsPDF } = require(path.join(RACINE, 'libs/jspdf.umd.min.js'));
    /** Un faux `ExportPDF` réduit à ce que le bilan lit : mêmes marges et couleurs que l'outil, sans le logo. */
    const fauxExportPDF = () => ({
        config: { marges: { haut: 20, bas: 20, gauche: 20, droite: 20 }, couleurs: { titreSection: [3, 46, 92], textePrincipal: [30, 30, 30], texteSecondaire: [90, 90, 90], bordure: [200, 200, 200] } },
        creerDocument: () => new jsPDF({ unit: 'mm', format: 'letter', compress: false }),
        ajouterEntete: (doc, titre) => { doc.setFontSize(16); doc.text(titre, 20, 28); return 40; },
        finaliser: (doc, o) => { doc.setFontSize(8); doc.text(o.enseignant, 20, 270); },
        nomEnseignant: () => 'Enseignante Fictive'
    });
    const texteDuPDF = (doc) => {
        const brut = doc.output();
        const morceaux = [];
        brut.replace(/\(((?:\\.|[^\\)])*)\)\s*Tj/g, (_, t) => { morceaux.push(t.replace(/\\([()\\])/g, '$1')); return ''; });
        return morceaux.join(' ');
    };
    const pdfDe = (m, eleve, ctx) => {
        m.b.win.ExportPDF = fauxExportPDF();
        return m.B.versPDF(m.B.construire(eleve, ctx || m.ctx({ groupe: '01' }), m.simuler));
    };

    it('une seule page, pour chaque famille et pour la note absente', () => {
        for (const jeu of Object.values(JEUX)) { const m = monter(jeu()); expect(pdfDe(m, ALICE).getNumberOfPages()).toBe(1); }
        const m = monter({ pratique: PRATIQUE_SPE, productions: PRODUCTIONS_SPE, evaluations: marquer(COPIES_SPE, DA.BOREAL, 'D1') });
        expect(pdfDe(m, BOREAL).getNumberOfPages()).toBe(1);
    });

    it('le nom de l\'élève, son DA, le groupe, le trimestre, le nom de la pratique, la note et la phrase', () => {
        const m = monter(JEUX.hybride());
        const texte = texteDuPDF(pdfDe(m, ALICE)).replace(/\u00a0|\\240/g, ' ');
        for (const attendu of ['Bilan de fin de trimestre', 'Alice Assidue', 'DA ' + DA.ALICE, 'Groupe 01', 'Automne 2026',
            'Comment tu es', pratiqueSTD().nom, 'Ta note provisoire', '84,8', 'Comment ta note est construite', 'Ta note combine ton portfolio']) {
            expect(texte, attendu).toContain(attendu);
        }
    });

    it('ni détail par production, ni indice A, C ou P, ni description de la pratique', () => {
        const jeu = JEUX.hybride();
        jeu.pratique.description = 'DESCRIPTION-ECRITE-PAR-L-ENSEIGNANTE';
        const m = monter(jeu);
        const texte = texteDuPDF(pdfDe(m, ALICE));
        for (const p of productionsSTD()) expect(texte, p.titre).not.toContain(p.titre);
        expect(texte).not.toMatch(/Indice|Assiduit|Compl[ée]tion|Performance/);
        expect(texte).not.toContain('DESCRIPTION-ECRITE');
        expect(Object.keys(m.B.construire(ALICE, m.ctx(), m.simuler)).sort()).toEqual(
            ['construction', 'da', 'eleve', 'note', 'pratique', 'sousTitre', 'statut', 'texteNote', 'titre', 'titreNote']);
    });

    it('le pied porte le nom de l\'enseignant·e, sans la licence (le document d\'un·e élève)', () => {
        const m = monter(JEUX.cumulative());
        m.b.win.ExportPDF = fauxExportPDF();
        let recu = null;
        m.b.win.ExportPDF.finaliser = (doc, o) => { recu = o; };
        m.B.versPDF(m.B.construire(ALICE, m.ctx(), m.simuler));
        expect(recu).toEqual({ inclureEnseignant: true, enseignant: 'Enseignante Fictive', inclureLicence: false });
    });
});

describe('#333 · construire un bilan n\'écrit rien, et le bouton est là où la synthèse s\'exporte', () => {
    it('aucune écriture au stockage pendant la construction', () => {
        const m = monter(JEUX.hybride());
        const avant = m.b.journal.length;
        m.B.construire(ALICE, m.ctx(), m.simuler);
        expect(m.b.journal.length).toBe(avant);
    });

    it('SB1 : le bouton suit « Exporter la synthèse (CSV) » dans la carte « Résultats finaux », sans handler inline', () => {
        const html = lire('index.html');
        const carte = tranche(html, 'id="carte-resultats-finaux"', 'id="tdb-horodatage"');
        expect(tranche(carte, 'data-action="exporterSyntheseResultatsCSV"')).toContain('data-action="ouvrirBilansFinDeTrimestre"');
        expect(carte).not.toMatch(/onclick=/);
    });

    it('mode anonymisé : comme le relevé par cible, la liste lue est celle du mode (noms d\'emprunt) et la fenêtre porte son avis', () => {
        const src = lire('js/export-resultats-finaux.js');
        const groupe = tranche(src, 'function bilansDuGroupe', 'function _nomDuZipDesBilans');
        expect(groupe).toContain('_collecterContexteActif()');   // `obtenirEtudiantsCoursActif`, la liste de la synthèse CSV
        expect(groupe).toContain('window.ReleveCibles.nomDeFichier');
        expect(groupe).not.toMatch(/getSync|groupeEtudiants/);   // aucune lecture directe qui contournerait le mode
        expect(tranche(src, 'function ouvrirBilansFinDeTrimestre', '// EXPORTS')).toContain('R.avisAnonymeHTML()');
    });

    it('deux élèves du même nom : le fichier du second porte un rang, jamais le DA', () => {
        const m = monter(JEUX.cumulative());
        const src = lire('js/export-resultats-finaux.js');
        const corps = tranche(src, 'function bilansDuGroupe', 'function _nomDuZipDesBilans');
        const duGroupe = new Function('_collecterContexteActif', 'simulerIndices', 'construireBilan', 'window', corps + '\nreturn bilansDuGroupe;')(
            () => ({ etudiants: [ALICE, Object.assign({}, ALICE, { da: '2000077' }), BOREAL], contexte: m.ctx() }), m.simuler, m.B.construire,
            { ReleveCibles: { nomDeFichier: (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-') } });
        expect(duGroupe().map(b => b.nom)).toEqual(['bilan-Alice-Assidue.pdf', 'bilan-Alice-Assidue-2.pdf', 'bilan-Bruno-Boreal.pdf']);
    });

    it('la fenêtre échappe les noms des élèves', () => {
        const src = lire('js/export-resultats-finaux.js');
        const fenetre = tranche(src, 'function ouvrirBilansFinDeTrimestre', '// EXPORTS');
        expect(fenetre).toContain("esc(((e.nom || '') + ', ' + (e.prenom || ''))");
        expect(fenetre).toContain('esc(String(e.da))');
    });
});
