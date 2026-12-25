/**
 * LOT A DE LA 1.293 (23 déc. 2026) — TROIS AFFICHAGES QUI DISENT LA MÊME CHOSE QUE LEUR SOURCE. Aucune note ne bouge.
 *
 *   #1178 (b)  la ligne « Performance (P) » de la méthodologie dit l'indice P que la carte montre ;
 *   #1366      l'aperçu PDF de « Exporter et archiver » montre l'évaluation que l'export envoie ;
 *   #1086 A.36 sans pratique assignée, la synthèse CSV écrit un tiret, comme le profil et le Suivi.
 *
 * #1178 (c) (l'astérisque de la pondération) est tenu par `sentinelle-par-standards-lots-3-4` (R14) ; #1178 (a) et le
 * parcours entier de #1366, par les bancs Playwright `1178-panneau-sans-conteneur` et `1366-apercu-evaluation-exportee`.
 *
 *   cd tests && npx vitest run unit/resultats-justes-lot-a-affichages-2026-12-23.test.js
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');

/** Le texte d'une fonction nommée, accolades équilibrées. */
function fonction(source, nom) {
    const debut = source.indexOf('function ' + nom + '(');
    if (debut < 0) throw new Error('fonction introuvable : ' + nom);
    let i = source.indexOf('{', debut), profondeur = 0;
    for (; i < source.length; i++) {
        if (source[i] === '{') profondeur++;
        else if (source[i] === '}' && --profondeur === 0) break;
    }
    return source.slice(debut, i + 1);
}

/* ================================================================ #1178 (b) */
describe('#1178 (b) · la méthodologie de l\'indice P dit le chiffre de la carte', () => {
    const src = lire('js/profil-etudiant-sections-affichage.js');
    const notes = chargerScript('js/note-pourcentage.js', {});
    const pourcent = () => notes.formaterPourcentage;
    const ligne = new Function('formaterPourcentage', 'arrondirNoteAuDixieme', 'accordTermeProduction', 'obtenirTermeProduction',
        fonction(src, '_methodologieIndicePDeLaCarte') + '\nreturn _methodologieIndicePDeLaCarte;')(
        pourcent(), notes.arrondirNoteAuDixieme, (mot, n) => (n > 1 ? 'meilleures' : 'meilleure'), () => 'productions');

    it('l\'indice EST la moyenne des retenues : la phrase d\'avant, mot pour mot', () => {
        expect(ligne(86.7, 86.67, 3, false)).toBe('Indice P = ' + pourcent()(86.7) + ' — Moyenne des 3 meilleures productions');
    });

    it('l\'indice est la note pondérée (terminale, deux blocs) : il est nommé, la moyenne des retenues reste à côté', () => {
        const texte = ligne(84.8, 86.67, 3, false);
        expect(texte).toBe('Indice P = ' + pourcent()(84.8) + ' — Note du cours à ce jour, pondérée selon la pratique (moyenne des 3 meilleures productions : ' + pourcent()(86.67) + ')');
        expect(texte.startsWith('Indice P = ' + pourcent()(86.67))).toBe(false);   // le défaut : la moyenne à la place de l'indice
    });

    it('la note ne se construit pas : un tiret, jamais 0 ni la moyenne à la place de l\'indice', () => {
        expect(ligne(0, 72, 2, true)).toBe('Indice P = — (moyenne des 2 meilleures productions : ' + pourcent()(72) + ')');
        expect(ligne(undefined, 72, 2, false)).toMatch(/^Indice P = — \(/);
    });

    it('la carte et la ligne lisent le même indice (`indicesPAN.P`), et la ligne ne s\'écrit plus avec la moyenne', () => {
        expect(src).toContain('_methodologieIndicePDeLaCarte(indicesPAN.P, moyenneP, nbRetenus, indices.noteConstructible === false)');
        expect(src).not.toContain('`Indice P = ${formaterPourcentage(moyenneP)}');
    });
});

/* ================================================================ #1366 */
describe('#1366 · l\'aperçu PDF lit l\'évaluation que l\'export retient', () => {
    const src = lire('js/travaux-export-pdf.js');
    const VERROUILLEE = { id: 'EV-verrouillee', noteFinale: 72, verrouillee: true };
    const RECENTE = { id: 'EV-recente', noteFinale: 85, verrouillee: false };
    const monter = ({ fichier, selection, sansArchivage }) => {
        const appels = [];
        const fn = new Function('travauxStockage', 'travauxArchivage', fonction(src, 'evaluationRetenueParLExport') + '\nreturn evaluationRetenueParLExport;')(
            { obtenirFichierParId: () => fichier },
            sansArchivage ? undefined : { selectionnerEvaluationsLea: (...a) => { appels.push(a); return selection; } });
        return { fn, appels };
    };
    const FICHIER = { id: 'F1', etudiantDA: '2000001', productionId: 'P1' };

    it('deux évaluations actives : celle que l\'export rattache au fichier, pas la plus récente', () => {
        const { fn, appels } = monter({ fichier: FICHIER, selection: { evaluations: [VERROUILLEE], evaluationDuFichier: new Map([['F1', VERROUILLEE]]) } });
        expect(fn('F1')).toBe(VERROUILLEE);
        expect(appels).toEqual([['P1', '2000001', false]]);   // la même question que l'export, verrouillées seulement
    });

    it('le fichier n\'est rattaché à aucune : la première que l\'export retient pour cette production', () => {
        expect(monter({ fichier: FICHIER, selection: { evaluations: [VERROUILLEE, RECENTE], evaluationDuFichier: new Map() } }).fn('F1')).toBe(VERROUILLEE);
    });

    it('rien de retenu par l\'export, fichier inconnu ou module absent : null, l\'aperçu garde sa recherche d\'avant', () => {
        expect(monter({ fichier: FICHIER, selection: { evaluations: [], evaluationDuFichier: new Map() } }).fn('F1')).toBeNull();
        expect(monter({ fichier: null, selection: null }).fn('F1')).toBeNull();
        expect(monter({ fichier: { id: 'F1', productionId: 'P1' }, selection: null }).fn('F1')).toBeNull();
        expect(monter({ fichier: FICHIER, sansArchivage: true }).fn('F1')).toBeNull();
    });

    it('`previsualiserPDF` la passe à `genererDocPDF` ; `trouverEvaluationPourFichier` n\'est pas touchée', () => {
        const previsu = fonction(src, 'previsualiserPDF');
        expect(previsu).toContain('await genererDocPDF(fichierId, undefined, evaluationRetenueParLExport(fichierId) || undefined)');
        expect(fonction(src, 'evaluationRetenueParLExport')).not.toContain('trouverEvaluationPourFichier');
    });
});

/* ================================================================ #1086, A.36 */
describe('#1086 (A.36) · sans pratique assignée, la synthèse écrit un tiret', () => {
    const w = chargerScript('js/export-resultats-finaux.js', { db: { getSync: () => ({}) }, cle: (k) => k });
    const { construireLignesSynthese, construireCSV, echapperCelluleCSV, TIRET_SANS_PRATIQUE } = w._exportResultats;
    const ELEVES = [{ da: '2000001', nom: 'Fictive', prenom: 'Zoé' }];
    const nonConstructible = () => ({ P: 0, noteConstructible: false, causeNonConstructible: 'aucune pratique assignée' });   // la cause est celle du banc, pas un texte de l'application
    const NOTE = 8, STATUT = 9, CALCULEE = 12;

    it('sans pratique : « Note finale » et « Note calculée » portent le tiret long du profil, « non constructible » reste', () => {
        const l = construireLignesSynthese(ELEVES, {}, nonConstructible)[0];
        expect(TIRET_SANS_PRATIQUE).toBe('\u2014');
        expect([l[NOTE], l[STATUT], l[CALCULEE]]).toEqual(['\u2014', 'non constructible – aucune pratique assignée', '\u2014']);
    });

    it('le tiret sort tel quel du CSV : ni apostrophe (comme un trait d\'union), ni guillemets', () => {
        expect(echapperCelluleCSV(TIRET_SANS_PRATIQUE)).toBe('\u2014');
        expect(echapperCelluleCSV('-')).toBe("'-");   // témoin : c'est pourquoi le trait d'union n'a pas été retenu
        const csv = construireCSV(['a', 'b'], [['x', TIRET_SANS_PRATIQUE]]);
        expect(csv.split(/\r?\n/)[1]).toBe('x,\u2014');
    });

    it('sans pratique mais une note retenue : la note retenue en « Note finale », le tiret en « Note calculée »', () => {
        const l = construireLignesSynthese(ELEVES, { notesRetenues: { '2000001': { note: 61 } } }, nonConstructible)[0];
        expect([l[NOTE], l[STATUT], l[CALCULEE]]).toEqual([61, 'fixée par toi', '\u2014']);
    });

    it('AVEC une pratique dont la note ne se construit pas encore : la cellule reste vide (le tiret dit « sans pratique »)', () => {
        const l = construireLignesSynthese(ELEVES, { pratiqueId: 'pratique-banc' }, nonConstructible)[0];
        expect([l[NOTE], l[STATUT], l[CALCULEE]]).toEqual(['', 'non constructible – aucune pratique assignée', '']);
    });

    it('une note calculée n\'est jamais remplacée par le tiret, avec ou sans pratique au contexte ; 0 est une note', () => {
        const calculee = (p) => () => ({ P: p, noteConstructible: true });
        expect(construireLignesSynthese(ELEVES, {}, calculee(72.4))[0][NOTE]).toBe(72.4);
        expect(construireLignesSynthese(ELEVES, {}, calculee(0))[0][NOTE]).toBe(0);
    });

    it('l\'export pour la recherche garde `null` : une donnée, pas un affichage', () => {
        expect(lire('js/trimestres.js')).not.toContain('TIRET_SANS_PRATIQUE');
    });
});
