/**
 * Le bac du bilan d'une page (#333) : le module de l'export chargé dans le bac du calcul réel (banc #738), un faux
 * `ExportPDF` réduit à ce que le bilan lit, et la relecture du texte d'un PDF. Partagé par le banc du 23 déc. 2026
 * (la page) et celui du 25 déc. (le calcul sous la phrase).
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { RACINE } from './bac-suivi.js';
import { banc } from './banc-non-recu-evaluee-738.js';

const require = createRequire(import.meta.url);
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');

/** Rend `{ b, B, X, ctx(plus), simuler }` : le bac, `BilanFinDeTrimestre`, `_exportResultats`, le contexte de la synthèse. */
export function monter({ pratique, productions, evaluations }) {
    const b = banc({ pratique, productions, evaluations });
    const pourcent = new Function('window', lire('js/note-pourcentage.js') + '\nreturn window;')({});
    Object.assign(b.win, { formaterPourcentage: pourcent.formaterPourcentage, arrondirNoteAuDixieme: pourcent.arrondirNoteAuDixieme });
    new Function('window', 'db', 'cle', 'simulerIndices', 'formaterPourcentage', 'formaterNombre', 'arrondirNoteAuDixieme', 'echapperHtml',
        lire('js/export-resultats-finaux.js'))(b.win, { getSync: () => ({}) }, (k) => k, b.win.simulerIndices,
        pourcent.formaterPourcentage, pourcent.formaterNombre, pourcent.arrondirNoteAuDixieme, (t) => String(t));
    const ctx = (plus) => Object.assign({ cours: 'Écriture et littérature', trimestre: 'Automne 2026', pratiqueId: pratique.id,
        pratiqueNom: pratique.nom, notesFinales: !!(pratique.configuration && pratique.configuration.notesFinales),
        cumulative: b.win.familleDeduiteParId(pratique.id).type === 'sommative' }, plus || {});
    return { b, B: b.win.BilanFinDeTrimestre, X: b.win._exportResultats, ctx, simuler: b.win.simulerIndices };
}

/** Un faux `ExportPDF` : mêmes marges et couleurs que l'outil, sans le logo ; le document est un vrai jsPDF. */
export function fauxExportPDF() {
    const { jsPDF } = require(path.join(RACINE, 'libs/jspdf.umd.min.js'));
    return {
        config: { marges: { haut: 20, bas: 20, gauche: 20, droite: 20 }, couleurs: { titreSection: [3, 46, 92], textePrincipal: [30, 30, 30], texteSecondaire: [90, 90, 90], bordure: [200, 200, 200] } },
        creerDocument: () => new jsPDF({ unit: 'mm', format: 'letter', compress: false }),
        ajouterEntete: (doc, titre) => { doc.setFontSize(16); doc.text(titre, 20, 28); return 40; },
        finaliser: (doc, o) => { doc.setFontSize(8); doc.text(o.enseignant, 20, 270); },
        nomEnseignant: () => 'Enseignante Fictive'
    };
}

/** Le texte écrit dans un PDF non compressé, morceau par morceau, dans l'ordre d'écriture. */
export function morceauxDuPDF(doc) {
    const morceaux = [];
    doc.output().replace(/\(((?:\\.|[^\\)])*)\)\s*Tj/g, (_, t) => { morceaux.push(t.replace(/\\([()\\])/g, '$1').replace(/\u00a0|\\240/g, ' ')); return ''; });
    return morceaux;
}
export const texteDuPDF = (doc) => morceauxDuPDF(doc).join(' ');

/** Le PDF du bilan d'un·e élève, par le faux `ExportPDF`. */
export function pdfDe(m, eleve, ctx) {
    m.b.win.ExportPDF = fauxExportPDF();
    return m.B.versPDF(m.B.construire(eleve, ctx || m.ctx({ groupe: '01' }), m.simuler));
}
