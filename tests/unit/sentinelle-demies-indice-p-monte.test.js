import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { pontsResolution } from './_helpers/ponts-resolution.js';   // lot N1a (21 sept. 2026)

// SENTINELLE (21 sept. 2026, décision de Grégoire) — UNE NOTE EXACTEMENT EN ,5 MONTE : 57,5 → 58.
// ↻ #1076 (Grégoire, 8 déc. 2026, 17 h 11, « Au dixième partout, maintenant ») : l'indice P est AU DIXIÈME. La règle
// reste demi vers le haut, un cran plus bas : 57,25 → 57,3 ; 57,35 → 57,4 (573,4999… en binaire : le piège revient au
// dixième, d'où le nettoyage au millionième) ; 59,5 reste 59,5, et c'est un échec (Léa l'accepte au dixième). La
// complétion (C) reste à l'entier. Le reste de l'histoire ci-dessous parle de l'entier d'avant.
//
// Trouvaille de 1.152.2 (#723) : l'indice P passait par `Math.round(noteFinale / 100 * 100)`, et
// l'aller-retour perd quatre demies à la virgule flottante — 57,5 / 100 * 100 rend 57,49999999999999.
// Mesuré sous node sur les 1 001 valeurs à une décimale de 0 à 100 : 14,5 → 14, 28,5 → 28, 56,5 → 56,
// 57,5 → 57, et rien d'autre. Le fichier d'export pour Léa, le profil et le Comparateur lisent cet entier
// (`simulerIndices`) ; l'indice P stocké du trimestre en cours vient du site jumeau
// (`calculerEtStockerIndicesCP`). Les DEUX passent désormais par `arrondirIndiceSurCent` (js/portfolio.js),
// la même expression que le niveau imprimé de 1.150.0 (`niveauDuPourcentage`, #701).
//
// BREAK-TESTS attendus, un à la fois, tous rouges : un seul des deux sites corrigé (l'un, puis l'autre) ;
// l'ancien aller-retour remis dans la fonction ; `Math.floor` ; demi vers le pair (14,5 → 14 le dénonce,
// 57,5 → 58 ne le verrait pas seul). ; nettoyage au millième au lieu du millionième (59,4996 → 59 le dénonce).

const DA = '1234567';

/* Chaîne complète du banc #394 / #723 : registre → instance STD → portfolio → profil → export.
   Sans terminale, le portfolio vaut 100 % : la note finale EST la moyenne des artefacts retenus. */
function chaine(notesArtefacts, terminale) {
    const productions = [{ id: 'PF', type: 'portfolio', ponderation: terminale === undefined ? 100 : 60, titre: 'Portfolio' }];
    const evaluationsSauvegardees = [];
    if (terminale !== undefined) {
        productions.push({ id: 'TERM', type: 'terminale', ponderation: 40, numero: 9, titre: 'Analyse finale' });
        evaluationsSauvegardees.push({ etudiantDA: DA, productionId: 'TERM', noteFinale: terminale, ponderationCouverte: 100, verrouillee: true, remplaceeParId: null });
    }
    for (let i = 0; i < notesArtefacts.length; i++) {
        productions.push({ id: 'A' + (i + 1), type: 'artefact-portfolio', numero: i + 1, titre: 'Artefact ' + (i + 1) });
    }
    notesArtefacts.forEach((n, i) => {
        evaluationsSauvegardees.push({ etudiantDA: DA, productionId: 'A' + (i + 1), noteFinale: n, ponderationCouverte: 100, verrouillee: true, remplaceeParId: null });
    });
    const store = {
        productions, evaluationsSauvegardees,
        groupeEtudiants: [{ da: DA, nom: 'Test', prenom: 'Étudiant' }],
        pratiquesConfigurables: [{ id: 'standards', nom: 'STD de test',
            configuration: { type: 'standards', portfolio: { nombreARetenir: notesArtefacts.length, minimumCompletion: 1, methodeSelection: 'tous' } } }]
    };
    const db = {
        getSync: (k, d) => (k in store ? store[k] : (d !== undefined ? d : null)),
        setSync: (k, v) => { store[k] = v; }
    };
    const cle = (k) => k;
    const win = chargerScript('js/pratiques/pratique-registre.js', { db, cle });
    const ponts = {
        db, cle, obtenirDonneesSelonMode: (k) => (k in store ? store[k] : null),
        estEtudiantExclu: () => false,
        obtenirTypePratiqueActive: () => 'standards',
        obtenirPratiqueActiveGroupeCours: () => 'standards', ...pontsResolution(win, () => 'standards'),
        obtenirPratiqueParId: (...a) => win.obtenirPratiqueParId(...a),
        obtenirConfigPratiqueActive: (...a) => win.obtenirConfigPratiqueActive(...a),
        calculerDetailsNoteFinale: (...a) => win.calculerDetailsNoteFinale(...a)
    };
    chargerScript('js/pratiques/pratique-pan-standards.js', ponts, win);
    chargerScript('js/portfolio.js', ponts, win);
    chargerScript('js/profil-etudiant-actions.js', ponts, win);
    chargerScript('js/export-resultats-finaux.js', {}, win);
    return { win, store };
}

/* Les trois lectures de la note : ce que lisent le profil et le Comparateur (`simulerIndices().P`),
   ce que l'export écrit dans sa 9e colonne, ce que l'écrivain stocke dans `indicesCP`. */
function lesTroisNotes({ win, store }) {
    const simule = win.simulerIndices(DA, 'standards').P;
    const exporte = win._exportResultats.construireLignesSynthese(
        [{ da: DA, nom: 'Test', prenom: 'Étudiant' }], { pratiqueId: 'standards' }, win.simulerIndices)[0][8];
    win.calculerEtStockerIndicesCP();
    const stocke = store.indicesCP[DA].actuel.P;
    return { simule, exporte, stocke };
}
const fr = (n) => String(n).replace('.', ',');

describe('demies · une note exactement au demi-dixième monte au dixième, aux trois lectures, sur le vrai moteur (#1076)', () => {
    // La moyenne de deux dixièmes voisins vaut exactement le demi-dixième : (57,2 + 57,3) / 2 = 57,25.
    [[57.2, 57.3, 57.3], [57.3, 57.4, 57.4], [78.4, 78.5, 78.5], [14.4, 14.5, 14.5], [59.4, 59.5, 59.5]].forEach(([a, b, attendu]) => {
        it(`${fr((a + b) / 2)} → ${fr(attendu)} au profil, à l'export et dans l'indice stocké`, () => {
            const banc = chaine([a, b]);
            expect(banc.win.calculerDetailsNoteFinale(DA).noteFinale).toBeCloseTo((a + b) / 2, 9);
            expect(lesTroisNotes(banc)).toEqual({ simule: attendu, exporte: attendu, stocke: attendu });
        });
    });

    it('une note déjà au dixième ne bouge plus : 57,5 reste 57,5 ; 59,5 reste 59,5 (avant : 58 et 60)', () => {
        expect(lesTroisNotes(chaine([57, 58]))).toEqual({ simule: 57.5, exporte: 57.5, stocke: 57.5 });
        expect(lesTroisNotes(chaine([59, 60]))).toEqual({ simule: 59.5, exporte: 59.5, stocke: 59.5 });
    });

    it('une note qui n\'est pas au demi-dixième ne bouge pas : 57,24 → 57,2 ; 57,26 → 57,3', () => {
        expect(lesTroisNotes(chaine([57.24]))).toEqual({ simule: 57.2, exporte: 57.2, stocke: 57.2 });
        expect(lesTroisNotes(chaine([57.26]))).toEqual({ simule: 57.3, exporte: 57.3, stocke: 57.3 });
    });
});

describe('demies · le nettoyage reste au MILLIONIÈME : une note juste sous un demi-dixième ne monte pas', () => {
    // Un nettoyage au millième ferait de 59,44996 (594,4996 dixièmes) un 594,5, donc 59,5.
    [[59.44996, 59.4], [57.24996, 57.2], [14.44996, 14.4], [59.45004, 59.5]].forEach(([note, attendu]) => {
        it(`${fr(note)} → ${fr(attendu)} aux trois lectures`, () => {
            const banc = chaine([note]);
            expect(banc.win.calculerDetailsNoteFinale(DA).noteFinale).toBeCloseTo(note, 9);
            expect(lesTroisNotes(banc)).toEqual({ simule: attendu, exporte: attendu, stocke: attendu });
        });
    });
});

describe('demies · le seuil de 60 : une note qui VAUT 59,5 se lit 59,5, même abîmée par la virgule flottante', () => {
    // Le montage du 21 sept. (portfolio 60, terminale 40) : le moteur sort 59,4999…, qui VAUT 59,5. Avant #1076 : 60 (une
    // réussite, tranchée le 21 sept.). Depuis #1076 (8 déc. 2026, 17 h 11) : 59,5 au dixième, sous le seuil ; Grégoire l'a
    // accepté en choisissant « Au dixième partout », et la note retenue (le même jour) lui laisse fixer la note finale.
    it('32,3 et 99,1 au portfolio, 50,2 à la terminale : le moteur sort 59,4999…, les trois lectures disent 59,5', () => {
        const banc = chaine([32.3, 99.1], 50.2);
        const note = banc.win.calculerDetailsNoteFinale(DA).noteFinale;
        expect(note).toBeLessThan(59.5);
        expect(note).toBeGreaterThan(59.4999999);
        expect(lesTroisNotes(banc)).toEqual({ simule: 59.5, exporte: 59.5, stocke: 59.5 });
    });
});

describe('demies · contre-épreuve sur les valeurs au centième, de 55 à 65 (le seuil et ses abords)', () => {
    it('la note rendue par les deux sites = le demi vers le haut calculé EN ENTIERS (centièmes), 1 001 valeurs', () => {
        const banc = chaine([0]);
        const ecarts = [];
        for (let centiemes = 5500; centiemes <= 6500; centiemes++) {
            banc.store.evaluationsSauvegardees[0].noteFinale = centiemes / 100;
            const attendu = Math.floor((centiemes + 5) / 10) / 10; // aucun flottant avant la division : 5725 → 57,3
            const note = banc.win.calculerDetailsNoteFinale(DA).noteFinale;
            if (Math.abs(note - centiemes / 100) > 1e-9) ecarts.push(`montage : ${centiemes / 100} lu ${note}`);
            const { simule, exporte, stocke } = lesTroisNotes(banc);
            if (simule !== attendu || exporte !== attendu || stocke !== attendu) {
                ecarts.push(`${centiemes / 100} → profil ${simule}, export ${exporte}, stocké ${stocke} (attendu ${attendu})`);
            }
        }
        expect(ecarts).toEqual([]);
    });

    it('la fonction seule, sur 0-1 : les 10 001 valeurs au centième passées par l\'aller-retour ÷ 100, et C à l\'entier (23 / 40)', () => {
        const { win, store } = chaine([0]);
        // La fonction n'est pas exportée : on la juge par le repli `calculerPerformance` d'une pratique
        // factice, qui rend un indice sur 0-1 comme le font les familles SOM / SPE / DEN.
        let decimalP = 0, decimalC = 0;
        const factice = { obtenirCode: () => 'SOM', calculerCompletion: () => decimalC, calculerPerformance: () => decimalP };
        const vrai = win.obtenirPratiqueParId;
        const vraieResolution = win.resoudrePratiqueActive;
        const ecarts = [];
        try {
            win.obtenirPratiqueParId = (id) => (id === 'factice' ? factice : vrai(id));
            for (let centiemes = 0; centiemes <= 10000; centiemes++) {
                decimalP = (centiemes / 100) / 100;
                const P = win.simulerIndices(DA, 'factice').P;
                const attendu = Math.floor((centiemes + 5) / 10) / 10;
                if (P !== attendu) ecarts.push(`${centiemes / 100} → ${P} (attendu ${attendu})`);
            }
            decimalC = 23 / 40; // 57,5 % de remises : la complétion n'est pas une note, elle reste à l'entier (58)
            expect(win.simulerIndices(DA, 'factice').C).toBe(58);
            win.resoudrePratiqueActive = () => ({ etat: 'ok', idBrut: 'factice', id: 'factice', donnees: null, configuration: null, pratique: factice });
            win.calculerEtStockerIndicesCP();
            expect(store.indicesCP[DA].actuel.C).toBe(58);
        } finally {
            win.obtenirPratiqueParId = vrai;
            win.resoudrePratiqueActive = vraieResolution;
        }
        expect(ecarts).toEqual([]);
    });
});
