/**
 * LE PDF DE L'ÉLÈVE ET LA CARTE DE LA NOTE, MONTÉS SUR LE VRAI CALCUL (29 nov. 2026, décision 3 du calcul hybride unique).
 *
 * Les bancs du PDF d'avant fabriquent un faux résultat de `calculerDetailsNoteFinale` : ils ne peuvent pas voir une
 * ligne de calcul qui contredit la note. Ce harnais charge le vrai registre, la vraie résolution, portfolio.js,
 * profil-etudiant-actions.js, puis synthese-retroaction-data.js et synthese-retroaction-rendu.js par-dessus.
 * Aucune valeur attendue ici. Élève fictif : DA 2000001.
 */
import { chargerScript } from './charger-script.js';
import { pontsResolution } from './ponts-resolution.js';

export const DA = '2000001';
const ID_PRATIQUE = 'P-pdf';

/** Une copie verrouillée, recevable, de portée complète. */
export function copie(id, productionId, noteFinale, extra) {
    return Object.assign({
        id, etudiantDA: DA, productionId, noteFinale, niveauFinal: 'M', verrouillee: true, ponderationCouverte: 100,
        statutIntegrite: 'recevable', remplaceeParId: null, grilleId: 'G1', echelleId: 'ECH',
        criteres: [{ critereId: 'c1', critereNom: 'Structure', niveauSelectionne: 'M', ponderation: 100 }]
    }, extra || {});
}

/**
 * @param {object} cas - { productions, evaluations, configuration }
 * @returns {{win: object, details: object, rangee: string, note: object}} `rangee` : le texte de la rangée de la note du
 *   PDF, balises et entités retirées ; `note` : l'objet que le module de données passe au rendu.
 */
export function monterLePdf(cas) {
    const store = {
        productions: cas.productions,
        evaluationsSauvegardees: cas.evaluations,
        groupeEtudiants: [{ da: DA }],
        pratiquesConfigurables: [{ id: ID_PRATIQUE, nom: 'Pratique du banc', type: 'standards', configuration: cas.configuration }],
        modalitesEvaluation: {}
    };
    const db = {
        getSync: (k, d) => (k in store ? store[k] : (d !== undefined ? d : null)),
        setSync: (k, v) => { store[k] = v; },
        get: async (k, d) => (k in store ? store[k] : (d !== undefined ? d : null)),
        set: async (k, v) => { store[k] = v; }
    };
    const cle = (k) => k;
    const obtenirDonneesSelonMode = (k) => (k in store ? store[k] : null);
    const win = { addEventListener() {}, removeEventListener() {} };
    const ponts = {
        db, cle, obtenirDonneesSelonMode,
        estEtudiantExclu: () => false,
        contexteImposeNoteProvisoire: () => false,
        obtenirTypePratiqueActive: () => 'standards',
        obtenirPratiqueActiveGroupeCours: () => ID_PRATIQUE,
        ...pontsResolution(win, () => ID_PRATIQUE),
        obtenirPratiqueParId: (...a) => win.obtenirPratiqueParId(...a),
        obtenirConfigPratiqueActive: (...a) => win.obtenirConfigPratiqueActive(...a),
        obtenirConfigCategories: (...a) => win.obtenirConfigCategories(...a),
        calculerDetailsNoteFinale: (...a) => win.calculerDetailsNoteFinale(...a),
        PratiqueConfigurable: function () {}
    };
    ['js/entites/production-diagnostique.js', 'js/pratiques/pratique-registre.js', 'js/pratiques/pratique-pan-standards.js',
        'js/portfolio.js', 'js/profil-etudiant-actions.js'].forEach(script => chargerScript(script, ponts, win));

    const winData = chargerScript('js/synthese-retroaction-data.js', {
        db, cle, obtenirDonneesSelonMode,
        obtenirEchelleResolue: () => null,
        obtenirTrimestreActif: () => ({ id: 'T1', nom: 'A2026' }),
        obtenirEtudiantsCoursActif: () => [],
        obtenirGroupesCours: () => [],
        travauxStockage: { obtenirAnnotationFichier: () => null },
        travauxOutils: { AUTOCOLLANTS: [] },
        obtenirPreference: () => null,
        obtenirConfigPratiqueActive: (...a) => win.obtenirConfigPratiqueActive(...a),
        obtenirConfigCategories: (...a) => win.obtenirConfigCategories(...a),
        calculerDetailsNoteFinale: (...a) => win.calculerDetailsNoteFinale(...a)
    }, { ProductionDiagnostique: win.ProductionDiagnostique, obtenirIdsPoolStdDuCorpus: win.obtenirIdsPoolStdDuCorpus,
        evaluationNonRecevable: win.evaluationNonRecevable, libelleCopieNonRecevable: win.libelleCopieNonRecevable });
    const winRendu = chargerScript('js/synthese-retroaction-rendu.js', {
        db, cle, echapperHtml: (s) => String(s)
    });
    const feedback = winData.syntheseRetroactionData.construireFeedback(cas.evaluations[0], { id: 'F1' }, null);
    const html = winRendu.syntheseRetroactionRendu.rendreSyntheseHTML(feedback);
    const titre = cas.configuration.notesFinales ? 'Note finale' : 'Note provisoire';
    const i = html.indexOf(titre);
    const rangee = i < 0 ? '' : html.slice(i).replace(/<[^>]+>/g, ' ').replace(/&divide;/g, '÷').replace(/&times;/g, '×')
        .replace(/&[a-z]+;/g, ' ').replace(/ /g, ' ').replace(/\s+/g, ' ').replace(/CC BY-NC-SA.*$/, '').trim();
    return { win, details: win.calculerDetailsNoteFinale(DA), rangee, note: feedback.bilan.note };
}
