// Portrait de fin de trimestre, lots 2 et 3 (24 déc. 2026) — UN TRIMESTRE FICTIF POUR LE PORTRAIT DU GROUPE.
//
// Le dépôt est public : TOUT ICI EST INVENTÉ (élèves, DA, notes, rétroactions, commentaires, enseignante).
// Deux trimestres : a2031 (celui du portrait, deux groupes-cours) et h2032 (l'actif, qui ne doit jamais
// paraître). Les noms sont choisis pour leurs pièges : « Rose » et « Olivier » sont aussi des mots courants,
// « Éloïse » porte des accents, « Marc-Antoine » est composé. Une rétroaction et le bilan nomment une élève.
//
// Quatre variantes de pratique (`VARIANTES`) : cumulative, hybride, par standards, spécifications. Les mêmes
// données servent aux essais Vitest (`lecture`), aux essais Playwright (`clesEnBase`) et aux PDF d'exemple.

export const T = 'a2031';
export const ACTIF = 'h2032';
export const GC1 = 'GC_A1';
export const GC2 = 'GC_A2';
export const VARIANTES = ['cumulative', 'hybride', 'standards', 'specifications'];

export const ELEVES = [
    { id: 1, da: '2031001', prenom: 'Rose', nom: 'Latulipe', groupe: '00001', coursId: 'C1' },
    { id: 2, da: '2031002', prenom: 'Éloïse', nom: 'Tremblay', groupe: '00001', coursId: 'C1' },
    { id: 3, da: '2031003', prenom: 'Marc-Antoine', nom: 'Roy', groupe: '00001', coursId: 'C1' },
    { id: 4, da: '2031004', prenom: 'Olivier', nom: 'Lapierre', groupe: '00001', coursId: 'C1' },
    { id: 5, da: '2031005', prenom: 'Jade', nom: 'Morin', groupe: '00001', coursId: 'C1' },
    { id: 6, da: '2031006', prenom: 'Maude', nom: 'Caron', groupe: '00001', coursId: 'C1' },
    { id: 7, da: '2031007', prenom: 'Xavier', nom: 'Pelletier', groupe: '00002', coursId: 'C1' },
    { id: 8, da: '2031008', prenom: 'Florence', nom: 'Gauthier', groupe: '00002', coursId: 'C1' }
];
export const ELEVES_ACTIFS = [
    { id: 21, da: '2032021', prenom: 'Zacharie', nom: 'Bouchard', groupe: '00001', coursId: 'C1' },
    { id: 22, da: '2032022', prenom: 'Léonie', nom: 'Fortin', groupe: '00001', coursId: 'C1' }
];
export const DAS = ELEVES.concat(ELEVES_ACTIFS).map((e) => e.da);
// Ce qui ne doit jamais sortir avec une majuscule dans un portrait.
export const NOMS = ['Rose', 'Latulipe', 'Éloïse', 'Eloise', 'Tremblay', 'Marc-Antoine', 'Roy', 'Olivier', 'Lapierre', 'Jade', 'Morin',
    'Maude', 'Caron', 'Xavier', 'Pelletier', 'Florence', 'Gauthier', 'Zacharie', 'Bouchard', 'Léonie', 'Fortin', 'Camille', 'Bergeron'];
export const TEMOIN_ACTIF = 'TEMOIN_DU_TRIMESTRE_ACTIF';
export const TEMOIN_AUTRE_GROUPE = 'TEMOIN_DE_L_AUTRE_GROUPE';

export const ECHELLE = {
    id: 'E1', nom: 'IDME', seuilSuffisance: 'D', seuilMaitrise: 'M',
    niveaux: [
        { code: 'I', nom: 'Insuffisant', min: 0, max: 59, valeurCalcul: 40 },
        { code: 'D', nom: 'En développement', min: 60, max: 74, valeurCalcul: 67 },
        { code: 'M', nom: 'Maîtrisé', min: 75, max: 84, valeurCalcul: 80 },
        { code: 'E', nom: 'Étendu', min: 85, max: 100, valeurCalcul: 95 }
    ]
};
export const GRILLE = {
    id: 'G1', nom: 'Grille de l\u2019analyse littéraire',
    criteres: [
        { id: 'CR1', nom: 'Structure', ponderation: 30 },
        { id: 'CR2', nom: 'Rigueur', ponderation: 30 },
        // Un critère dont les codes d'annotation sont les sous-critères (la forme que l'éditeur de grille range).
        { id: 'CR3', nom: 'Français écrit', ponderation: 40, type: 'algorithmique', codesSousCriteresSeulement: true,
            sousCriteres: [{ id: 'SC12', code: '12', nom: 'Accord du participe passé', ponderation: 1, retroaction: 'Vérifie l\u2019auxiliaire.' }] }
    ]
};
export const PRODUCTIONS = [
    { id: 'PDIAG', titre: 'Texte de départ', type: 'formative', ponderation: 0, grilleId: 'G1', echelleId: 'E1', diagnostique: true },
    { id: 'P1', titre: 'Analyse d\u2019un conte', type: 'sommative', ponderation: 40, grilleId: 'G1', echelleId: 'E1' },
    { id: 'P2', titre: 'Dissertation critique', type: 'sommative', ponderation: 60, grilleId: 'G1', echelleId: 'E1' }
];
export const ENSEMBLE_CIBLES = {
    id: 'ENS1', coursId: 'C1', nom: 'Cibles du cours',
    cibles: [
        { id: 'CB1', etiquette: 'Analyser un texte littéraire', enonce: '', poids: 2, criteres: [] },
        { id: 'CB2', etiquette: 'Rédiger un texte structuré', enonce: '', poids: 2, criteres: [] },
        { id: 'CB3', etiquette: 'Réviser sa langue', enonce: '', poids: 1, criteres: [] }
    ]
};

const PRATIQUES = {
    cumulative: { id: 'PR-CUM', nom: 'Ma pratique cumulative', type: 'sommative', auteur: 'Camille Bergeron', pratiques: ['SOM'],
        configuration: { type: 'sommative', methodeCalcul: 'moyenne-ponderee' } },
    hybride: { id: 'PR-HYB', nom: 'Mes deux meilleures productions', type: 'standards', auteur: 'Camille Bergeron', pratiques: ['STD'],
        // ↻ 27 déc. 2026 : la pratique nomme son échelle, comme l'adoption d'un modèle Standards l'exige depuis #898. Sans elle,
        // « Exploration » (redevenue la page qui s'ouvre avec Labo, « Animation » étant partie) signalait une pratique non constructible.
        configuration: { type: 'standards', echelleId: 'E1', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 2, minimumCompletion: 2 } } },
    standards: { id: 'PR-CIB', nom: 'Mes cibles du cours', type: 'cibles', auteur: 'Camille Bergeron', pratiques: ['CIB'],
        configuration: { type: 'cibles', ensembleCiblesId: 'ENS1', echelleId: 'E1', niveauRetenu: 'meilleur', niveauSansDonnee: '' } },
    specifications: { id: 'PR-SPE', nom: 'Mes ensembles de travaux', type: 'specifications', auteur: 'Camille Bergeron', pratiques: ['SPE'],
        configuration: { type: 'specifications', seuilAcceptable: 75,
            typesTravaux: [{ id: 1, nom: 'Analyse', description: '' }, { id: 2, nom: 'Dissertation', description: '' }],
            forfaits: [{ id: 1, lettre: 'Excellence', note: 90, travaux: { 1: 1, 2: 1 } }, { id: 2, lettre: 'Réussite', note: 70, travaux: { 1: 1 } }] } }
};
export const pratiqueDe = (variante) => JSON.parse(JSON.stringify(PRATIQUES[variante]));

// Les niveaux par élève : [P1 : Structure, Rigueur, Français], [P2 : idem], note P1, note P2.
const COPIES = {
    '2031001': [['D', 'D', 'I'], ['M', 'M', 'D'], 64, 78],
    '2031002': [['M', 'E', 'M'], ['E', 'E', 'M'], 84, 91],
    '2031003': [['I', 'D', 'I'], ['D', 'D', 'I'], 52, 61],
    '2031004': [['M', 'M', 'D'], ['M', 'E', 'D'], 76, 82],
    '2031005': [['E', 'M', 'M'], ['E', 'M', 'E'], 88, 90],
    '2031006': [['D', 'I', 'I'], null, 48, null],
    '2031007': [['M', 'M', 'M'], ['M', 'M', 'M'], 80, 80],
    '2031008': [['D', 'D', 'D'], ['D', 'M', 'D'], 68, 71]
};
const eleve = (da) => ELEVES.find((e) => e.da === da);

function copie(da, productionId, niveaux, note, date) {
    const e = eleve(da);
    return {
        id: 'EVAL_' + da + '_' + productionId, etudiantDA: da, etudiantNom: e.prenom + ' ' + e.nom, groupe: e.groupe,
        productionId, productionNom: PRODUCTIONS.find((p) => p.id === productionId).titre, grilleId: 'G1', echelleId: 'E1',
        dateEvaluation: date, noteFinale: note, niveauFinal: niveaux[0],
        criteres: GRILLE.criteres.map((c, i) => ({ critereId: c.id, critereNom: c.nom, niveauSelectionne: niveaux[i], ponderation: c.ponderation })),
        retroactionFinale: ''
    };
}

export function evaluations() {
    const liste = [];
    Object.keys(COPIES).forEach((da) => {
        const [p1, p2, n1, n2] = COPIES[da];
        if (p1) liste.push(copie(da, 'P1', p1, n1, '2031-10-15'));
        if (p2) liste.push(copie(da, 'P2', p2, n2, '2031-12-05'));
    });
    // Une rétroaction qui nomme l'élève : elle ne va pas au portrait, et le nom ne sort nulle part.
    liste[0].retroactionFinale = 'Rose, ta structure progresse. Relis l\u2019accord du participe passé.';
    // Une copie diagnostique (ne compte pas) et une copie non recevable (vidée par l'anonymisation).
    liste.push(copie('2031002', 'PDIAG', ['I', 'I', 'I'], 35, '2031-09-05'));
    liste.push(Object.assign(copie('2031006', 'P2', ['E', 'E', 'E'], 97, '2031-12-05'), { statutIntegrite: 'plagiat' }));
    return liste;
}

// Les tampons : deux identifiants du jeu fourni avec l'application. Leurs mots sont FIGÉS sur chaque copie
// (`tamponsFiges`, ce que l'élève a reçu) : le banc Vitest les passe par `LECTEURS`, l'application les relit du figé.
export const TAMPON_LIE = 'action-liaison';        // déclare le critère « Structure » (`personnalisationObservations`)
export const TAMPON_LIBRE = 'action-reperage';     // ne déclare aucun critère
export const CODE = 'errfr_12';                    // sous-critère 12 de « Français écrit »
export const MOTS_TAMPONS = {
    [TAMPON_LIE]: { nom: 'Plan à revoir', phrase: 'Annonce ton plan dès l\u2019introduction.', nomCategorie: 'Structure' },
    [TAMPON_LIBRE]: { nom: 'Bravo', phrase: 'Beau passage.', nomCategorie: 'Encouragements' }
};
export const LECTEURS = {
    tampons: () => MOTS_TAMPONS,
    code: (grille, id) => (id === CODE ? { numero: '12', nom: 'Accord du participe passé', retroaction: 'Vérifie l\u2019auxiliaire.' } : null)
};
export const critereDuTampon = (id) => (id === TAMPON_LIE ? 'Structure' : '');

function annotation(da, productionId, tampons, codes, texte) {
    return {
        id: 'ANN_' + da + '_' + productionId, fichierId: 'F_' + da + '_' + productionId, etudiantDA: da, productionId,
        pages: { 0: {
            strokes: [], textAnnotations: texte ? [{ id: 'TXT_' + da, x: 0.1, y: 0.1, text: texte }] : [],
            stickers: tampons.map((id, i) => ({ id: 'STK_' + da + '_' + i, autocollantId: id, x: 0.2, y: 0.1 * (i + 1) })),
            shapes: Array.from({ length: codes }, (_, i) => ({ id: 'SHP_' + da + '_' + i, type: CODE, x: 0.4, y: 0.1 * (i + 1) }))
        } }
    };
}

export function annotations() {
    return [
        annotation('2031001', 'P1', [TAMPON_LIE, TAMPON_LIBRE], 3, 'Bien vu, Rose !'),
        annotation('2031002', 'P1', [TAMPON_LIBRE], 1, ''),
        annotation('2031003', 'P1', [TAMPON_LIE, TAMPON_LIE], 4, ''),
        annotation('2031004', 'P2', [TAMPON_LIBRE], 0, ''),
        annotation('2031007', 'P1', [TAMPON_LIE], 2, TEMOIN_AUTRE_GROUPE)
    ];
}

/** Les copies déposées : chacune garde les mots de ses tampons tels que posés. */
export function fichiers() {
    return annotations().map((a) => ({
        id: a.fichierId, etudiantDA: a.etudiantDA, productionId: a.productionId, nomFichier: 'copie-' + a.fichierId + '.pdf',
        groupeCoursId: eleve(a.etudiantDA).groupe === '00001' ? GC1 : GC2,
        tamponsFiges: { date: '2031-10-16T10:00:00.000Z', tampons: JSON.parse(JSON.stringify(MOTS_TAMPONS)) }
    }));
}

export function inscriptions() {
    const liste = [];
    const ordre = ['CB1', 'CB2', 'CB3'];
    Object.keys(COPIES).forEach((da) => {
        const [p1, p2] = COPIES[da];
        [[p1, '2031-10-15', 'P1'], [p2, '2031-12-05', 'P2']].forEach(([niveaux, date, productionId]) => {
            if (!niveaux) return;
            niveaux.forEach((niveau, i) => liste.push({
                id: 'INS_' + da + '_' + productionId + '_' + ordre[i], type: 'inscription', da, ensembleId: 'ENS1', cibleId: ordre[i],
                cibleNom: ENSEMBLE_CIBLES.cibles[i].etiquette, niveau, echelleId: 'E1', date, horodatage: date + 'T10:00:00.000Z',
                productionId, origine: 'production'
            }));
        });
    });
    return liste;
}

// Les notes finales livrées : une note `null` (Maude Caron, jamais livrée), une note fixée par l'enseignante.
export const NOTES_LIVREES = {
    '2031001': { note: 72, retenue: false }, '2031002': { note: 88, retenue: false }, '2031003': { note: 57, retenue: false },
    '2031004': { note: 80, retenue: true }, '2031005': { note: 89, retenue: false }, '2031006': { note: null, retenue: false },
    '2031007': { note: 80, retenue: false }, '2031008': { note: 70, retenue: false }
};

export const RETENU = 'Un groupe curieux, lent à démarrer.\nRose a beaucoup progressé en structure après la mi-session.';

export const PARCOURS = { activites: [{ id: 'ACT1', titre: 'Cercle de lecture' }, { id: 'ACT2', titre: 'Atelier de révision' }] };
export const REFLEXION = {
    etat: 'apres',
    blocA: { actif: true, questions: [
        { id: 'A1', texte: 'Mes consignes étaient claires.', actif: true, reponses: { avant: 4, apres: 3 }, commentaire: 'Moins claires pour la dissertation.' },
        { id: 'A2', texte: 'Mes rétroactions arrivaient à temps.', actif: true, reponses: { avant: 3, apres: null }, commentaire: '' },
        { id: 'A3', texte: 'Question laissée sans réponse.', actif: true, reponses: { avant: null, apres: null }, commentaire: '' },
        { id: 'A4', texte: 'QUESTION_DESACTIVEE_TEMOIN', actif: false, reponses: { avant: 4, apres: 4 }, commentaire: '' }
    ] },
    blocB: { actif: true,
        questionsParDefaut: [{ id: 'B1', texte: 'Qu\u2019est-ce qui a bien fonctionné ?', type: 'texte', actif: true }],
        reponses: { ACT1: { B1: { avant: 'Les échanges en petits groupes.', apres: 'À refaire plus tôt dans le trimestre.' } } } },
    blocC: { actif: false, questions: [{ id: 'C1', texte: 'BLOC_DESACTIVE_TEMOIN', actif: true, reponses: { avant: 'x', apres: 'y' } }] }
};

// L'appréciation gardée à l'import (lot 1) : des comptes, quatre choix et « ne s'applique pas », des commentaires relus.
export const COMMENTAIRE_EMOJI = 'Merci pour le cours \u{1F600}\u{1F389} c\u2019était clair.';
export function appreciation(groupeCoursId) {
    return {
        version: 1, groupeCoursId, dateImport: '2031-12-18T15:00:00.000Z', source: 'appreciation-fictive.csv',
        nbBulletins: 6, nbBulletinsSansAvis: 1,
        echelle: [
            { valeur: '4', libelle: 'Total accord', sens: 'accord' }, { valeur: '3', libelle: 'Accord', sens: 'accord' },
            { valeur: '2', libelle: 'Désaccord', sens: 'desaccord' }, { valeur: '1', libelle: 'Total désaccord', sens: 'desaccord' },
            { valeur: '0', libelle: 'S\u2019applique pas', sens: 'na' }
        ],
        sections: [
            { id: '1', titre: 'Mon engagement', questions: [
                { numero: '1.1', texte: 'J\u2019ai assisté aux séances du cours', comptes: { 4: 3, 3: 2, 0: 1 }, nbSansReponse: 0 } ] },
            { id: '2', titre: 'L\u2019enseignement', questions: [
                { numero: '2.1', texte: 'Les consignes des travaux sont claires', comptes: { 4: 2, 3: 1, 2: 1, 1: 1, 0: 1 }, nbSansReponse: 0 },
                { numero: '2.2', texte: 'Les rétroactions m\u2019aident à progresser', comptes: { 4: 1, 3: 3, 0: 1 }, nbSansReponse: 1 } ] }
        ],
        commentaires: {
            question: 'Avez-vous des commentaires sur ce cours ?',
            textes: ['Le cours était bien structuré.', 'Plus de temps en classe pour les travaux. […]', COMMENTAIRE_EMOJI],
            nbRecus: 4, nbEcartes: 1
        },
        forme: { separateur: ';' }
    };
}

const GROUPES_COURS = (variante) => [
    { id: GC1, coursId: 'C1', groupeNum: '00001', nom: 'A2031-601-101-MQ-00001', pratiqueId: PRATIQUES[variante].id },
    { id: GC2, coursId: 'C1', groupeNum: '00002', nom: 'A2031-601-101-MQ-00002', pratiqueId: PRATIQUES[variante].id }
];

/**
 * Tout ce qui se pose en base (`db.set`) pour le banc Playwright : le trimestre du portrait, l'actif, les globales.
 * @param {string} variante - l'une de `VARIANTES`
 * @param {Object} [sans] - { notes: true } retire `notesLivrees` ; { appreciation: true } ; { bilan: true } ; { retenu: true }
 */
export function clesEnBase(variante, sans) {
    const s = sans || {};
    const cles = {
        trimestres: [{ id: ACTIF, nom: 'Hiver 2032', annee: 2032, session: 'H', actif: true }, { id: T, nom: 'Automne 2031', annee: 2031, session: 'A' }],
        trimestreActif: ACTIF,
        cours: [{ id: 'C1', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature' }],
        profilEnseignant: { prenom: 'Camille', nom: 'Bergeron', institution: 'Cégep fictif des Érables' },
        [T + '_groupesCours']: GROUPES_COURS(variante),
        [T + '_groupeEtudiants']: ELEVES,
        [T + '_productions']: PRODUCTIONS,
        [T + '_grillesTemplates']: [GRILLE],
        [T + '_echellesTemplates']: [ECHELLE],
        [T + '_pratiquesConfigurables']: [pratiqueDe(variante)],
        [T + '_evaluationsSauvegardees']: evaluations(),
        [T + '_annotationsTravaux']: annotations(),
        [T + '_fichiersTravaux']: fichiers(),
        personnalisationObservations: { [TAMPON_LIE]: { critere: 'Structure' } },
        [ACTIF + '_groupesCours']: [{ id: 'GC_H1', coursId: 'C1', groupeNum: '00001', nom: 'H2032-601-101-MQ-00001', pratiqueId: PRATIQUES[variante].id }],
        [ACTIF + '_groupeEtudiants']: ELEVES_ACTIFS,
        [ACTIF + '_productions']: [{ id: 'P9', titre: TEMOIN_ACTIF + ' production', type: 'sommative', ponderation: 100, grilleId: 'G9' }],
        [ACTIF + '_grillesTemplates']: [{ id: 'G9', nom: TEMOIN_ACTIF + ' grille', criteres: [{ id: 'CR9', nom: TEMOIN_ACTIF + ' critère' }] }],
        [ACTIF + '_echellesTemplates']: [ECHELLE],
        [ACTIF + '_pratiquesConfigurables']: [pratiqueDe(variante)],
        [ACTIF + '_evaluationsSauvegardees']: [{ id: 'EV9', etudiantDA: '2032021', etudiantNom: 'Zacharie Bouchard', productionId: 'P9', noteFinale: 99, criteres: [], retroactionFinale: TEMOIN_ACTIF }],
        [ACTIF + '_notesLivrees']: { '2032021': { note: 99, retenue: false } },
        [ACTIF + '_autoreflexionBilan']: { blocA: { actif: true, questions: [{ id: 'A1', texte: TEMOIN_ACTIF + ' question', actif: true, reponses: { avant: 4, apres: 4 }, commentaire: TEMOIN_ACTIF }] } },
        [ACTIF + '_portraitGroupe_gc_GC_H1']: { version: 1, retenu: TEMOIN_ACTIF, dateModification: '2032-01-10T10:00:00.000Z' }
    };
    if (variante === 'standards') {
        cles[T + '_ensemblesCibles'] = [ENSEMBLE_CIBLES];
        cles[T + '_inscriptionsCibles'] = inscriptions();
    }
    if (!s.notes) cles[T + '_notesLivrees'] = NOTES_LIVREES;
    if (!s.bilan) { cles[T + '_parcoursBilan'] = PARCOURS; cles[T + '_autoreflexionBilan'] = REFLEXION; }
    if (!s.retenu) cles[T + '_portraitGroupe_gc_' + GC1] = { version: 1, retenu: RETENU, dateModification: '2031-12-19T10:00:00.000Z' };
    if (!s.appreciation) {
        cles[T + '_appreciationEnseignement_gc_' + GC1] = appreciation(GC1);
        cles[T + '_appreciationEnseignement_gc_' + GC2] = Object.assign(appreciation(GC2), { commentaires: null });
    }
    return cles;
}

/**
 * La lecture d'UN groupe-cours, comme `Reserve.lireGroupeCoursEnBase` la rend (le banc Vitest n'a pas de base) :
 * les fiches, les copies et les annotations de ce groupe seulement, et les clés composées de son groupe-cours.
 */
export function lecture(variante, sans, groupeCoursId) {
    const gc = groupeCoursId || GC1;
    const numero = gc === GC1 ? '00001' : '00002';
    const cles = clesEnBase(variante, sans);
    const siens = ELEVES.filter((e) => e.groupe === numero).map((e) => e.da);
    const duGroupe = (liste, champ) => liste.filter((x) => siens.includes(String(x[champ])));
    const donnees = {
        profilEnseignant: cles.profilEnseignant,
        cours: cles.cours,
        [T + '_groupeEtudiants']: ELEVES.filter((e) => e.groupe === numero),
        [T + '_groupesCours']: cles[T + '_groupesCours'].filter((g) => g.id === gc)
    };
    ['productions', 'grillesTemplates', 'echellesTemplates', 'pratiquesConfigurables', 'ensemblesCibles', 'parcoursBilan', 'autoreflexionBilan'].forEach((nom) => {
        if (cles[T + '_' + nom] !== undefined) donnees[T + '_' + nom] = cles[T + '_' + nom];
    });
    donnees[T + '_evaluationsSauvegardees'] = duGroupe(cles[T + '_evaluationsSauvegardees'], 'etudiantDA');
    donnees[T + '_annotationsTravaux'] = duGroupe(cles[T + '_annotationsTravaux'], 'etudiantDA');
    donnees[T + '_fichiersTravaux'] = duGroupe(cles[T + '_fichiersTravaux'], 'etudiantDA');
    if (cles[T + '_inscriptionsCibles']) donnees[T + '_inscriptionsCibles'] = duGroupe(cles[T + '_inscriptionsCibles'], 'da');
    if (cles[T + '_notesLivrees']) {
        donnees[T + '_notesLivrees'] = Object.fromEntries(Object.entries(cles[T + '_notesLivrees']).filter(([da]) => siens.includes(da)));
    }
    [T + '_portraitGroupe_gc_' + gc, T + '_appreciationEnseignement_gc_' + gc].forEach((k) => { if (cles[k] !== undefined) donnees[k] = cles[k]; });
    return {
        dossier: T + '-601-101-MQ-gr' + numero,
        meta: { uuid: 'uuid-fictif-' + numero, trimestre: T, cours: '601-101-MQ', groupe: numero, date_archive: '2031-12-20T10:00:00.000Z' },
        donnees
    };
}

export const ENTETE = { cours: '601-101-MQ', nomCours: 'Écriture et littérature', groupe: '00001', trimestre: 'Automne 2031', date: '20 décembre 2031' };
