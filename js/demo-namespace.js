/**
 * demo-namespace.js
 * Chargement permanent des données démo dans le namespace demo_*
 *
 * Plan 1 Phase 1 du chantier PLAN-AUTONOMISATION-UTILISATEUR.md (21 avril 2026).
 * Source : js/pack-demo-10.js (PACK_DEMARRAGE).
 * Cible  : clés localStorage/IDB préfixées demo_*.
 * Flag version : localStorage.demo-version-installee (lit PACK._metadata.version).
 *
 * Principe : la démo vit en permanence dans demo_* dès le premier run, parallèle
 * aux namespaces trimestre réels (h2026_*, a2025_*). Le toggle « Données démo »
 * de l'accueil V3 active/désactive le mode démo via js/demo-activation.js
 * (Phase 5.B/5.C) sans toucher aux clés demo_* permanentes.
 *
 * Contraintes respectées :
 *  - AUCUNE écriture sur les clés globales (trimestres, listeCours, cours,
 *    enseignants, grillesTemplates, echellesTemplates, cartouches_*, etc.)
 *  - AUCUNE écriture sur les namespaces trimestre réels (h2026_*, a2025_*)
 *  - Idempotent via flag de version
 *  - Attribution « Demo Labo Codex » posée dès l'init sur chaque entité
 *    structurante (pour préparer Phase 3)
 */
(function() {
'use strict';

const CLE_VERSION = 'demo-version-installee';

// ============================================
// CARTE MENTALE DÉMO (alignement pédagogique)
// Écrite dans demo_planification_mindmap par peuplerNamespace.
//
// #970 (9 oct. 2026) — la carte enseigne le geste d'aujourd'hui : chaque leçon
// porte un objectif, l'activité le sert et l'évaluation le COCHE
// (`metadata.objectifsServis`). Les deux liens « se vérifie par » vers une
// évaluation sont retirés : ce geste n'existe plus depuis #964. Les textes des
// objectifs reprennent l'idée maîtresse qui se concrétise dans chaque leçon.
// Une démo déjà installée garde l'ancienne carte jusqu'au prochain pack.
// ============================================

const CARTE_DEMO_ALIGNEMENT = {
    metadata_cc: {
        licence: "CC BY-NC-SA 4.0",
        licence_url: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
        licence_resume: "Attribution - Pas d'utilisation commerciale - Partage dans les mêmes conditions 4.0 International",
        auteur_original: "Grégoire Bédard",
        email_auteur: "labo@codexnumeris.org",
        site_auteur: "https://codexnumeris.org",
        type: "alignement_pedagogique",
        nom: "Écriture et littérature (démo)",
        date_creation: "2026-02-07",
        date_modification: "2026-02-17",
        version: "2.0",
        description_courte: "Carte démo d'alignement pédagogique pour le cours Écriture et littérature"
    },
    index: {
        active: 'carte_1',
        compteurCartes: 1,
        cartes: [{ id: 'carte_1', nom: 'Écriture et littérature (démo)', dateCreation: '2026-02-07T15:18:14.105Z' }]
    },
    cartes: {
        'carte_1': {
            compteur: 26,
            compteurLiens: 45,
            noeuds: [
                { id: 'planif-noeud_1', type: 'competence', titre: 'Analyser un texte littéraire', description: '', x: -1374.739362305048, y: -167.13476902957674, parent: null, enfants: [], metadata: { niveauCognitif: 'analyser' }, cloneSourceId: null },
                { id: 'planif-noeud_2', type: 'idee-maitresse', titre: 'Mettre en œuvre une posture analytique', description: '', x: -1403.0123338130581, y: 7.585377465095772, parent: null, enfants: [], metadata: { niveauCognitif: 'appliquer' }, cloneSourceId: null },
                { id: 'planif-noeud_19', type: 'idee-maitresse', titre: 'Appliquer différentes stratégies de lecture', description: '', x: -1039.9693420352505, y: 51.23377180784709, parent: null, enfants: [], metadata: { niveauCognitif: 'appliquer' }, cloneSourceId: null },
                { id: 'planif-noeud_20', type: 'idee-maitresse', titre: 'Mettre en œuvre une méthode d’annotation', description: '', x: -1750.4115500096973, y: 52.816054087974415, parent: null, enfants: [], metadata: { niveauCognitif: 'appliquer' }, cloneSourceId: null },
                { id: 'planif-noeud_11', type: 'sequence', titre: 'Semaine 1 (introduction)', description: 'description\n', x: -1626.3487399504672, y: 197.32957752851541, parent: null, enfants: ['planif-noeud_10', 'planif-noeud_9'], metadata: {}, cloneSourceId: null },
                { id: 'planif-noeud_9', type: 'lecon', titre: 'Séance 1 (2 périodes)', description: '', x: -1596.3487399504672, y: 272.3295775285154, parent: 'planif-noeud_11', enfants: ['planif-noeud_7', 'planif-noeud_26', 'planif-noeud_17', 'planif-noeud_12', 'planif-noeud_24'], metadata: { enseignementExplicite: false, objectifs: [{ id: 'obj_demo_1', texte: 'Mettre en œuvre une méthode d’annotation' }] }, cloneSourceId: null },
                { id: 'planif-noeud_10', type: 'lecon', titre: 'Séance 2 (2 périodes)', description: '', x: -1284.9499182684067, y: 278.46050312184747, parent: 'planif-noeud_11', enfants: ['planif-noeud_8', 'planif-noeud_18', 'planif-noeud_3', 'planif-noeud_13', 'planif-noeud_22'], metadata: { objectifs: [{ id: 'obj_demo_2', texte: 'Appliquer différentes stratégies de lecture' }] }, cloneSourceId: null },
                { id: 'planif-noeud_7', type: 'factuelle', titre: 'Distinguer différentes postures de lecture', description: '', x: -1566.3487399504672, y: 347.3295775285154, parent: 'planif-noeud_9', enfants: [], metadata: { prealable: true }, cloneSourceId: null },
                { id: 'planif-noeud_26', type: 'procedurale', titre: 'Appliquer une méthode d’annotation efficace', description: '', x: -1566.3487399504672, y: 492.3295775285154, parent: 'planif-noeud_9', enfants: [], metadata: {}, cloneSourceId: null },
                { id: 'planif-noeud_17', type: 'procedurale', titre: 'Noter ses réactions spontanées', description: '', x: -1558.3487399504672, y: 637.3295775285154, parent: 'planif-noeud_9', enfants: [], metadata: {}, cloneSourceId: null },
                { id: 'planif-noeud_12', type: 'activite', titre: 'Analyser «Pour que nous puissions vivre»', description: '', x: -1566.3487399504672, y: 762.3295775285154, parent: 'planif-noeud_9', enfants: [], metadata: { objectifsServis: ['obj_demo_1'] }, cloneSourceId: null },
                { id: 'planif-noeud_24', type: 'evaluation', titre: 'Rétroaction formative', description: '', x: -1526.8487399504672, y: 907.3295775285154, parent: 'planif-noeud_9', enfants: [], metadata: { visee: 'formative', objectifsServis: ['obj_demo_1'] }, cloneSourceId: null },
                { id: 'planif-noeud_8', type: 'factuelle', titre: 'Reconnaitre différents procédés littéraires (insistance et opposition)', description: '', x: -1254.9499182684067, y: 353.46050312184747, parent: 'planif-noeud_10', enfants: [], metadata: { prealable: true }, cloneSourceId: null },
                { id: 'planif-noeud_18', type: 'procedurale', titre: 'Observer le paratexte', description: '', x: -1215.4499182684067, y: 518.4605031218475, parent: 'planif-noeud_10', enfants: [], metadata: {}, cloneSourceId: null },
                { id: 'planif-noeud_3', type: 'procedurale', titre: 'Observer les motifs et les contrastes', description: '', x: -1254.9499182684067, y: 643.4605031218475, parent: 'planif-noeud_10', enfants: [], metadata: {}, cloneSourceId: null },
                { id: 'planif-noeud_13', type: 'activite', titre: 'Annoter le texte «Marine»', description: '', x: -1229.4499182684067, y: 788.4605031218475, parent: 'planif-noeud_10', enfants: [], metadata: { objectifsServis: ['obj_demo_2'] }, cloneSourceId: null },
                { id: 'planif-noeud_22', type: 'evaluation', titre: 'Rétroaction formative', description: '', x: -1215.4499182684067, y: 913.4605031218475, parent: 'planif-noeud_10', enfants: [], metadata: { visee: 'formative', objectifsServis: ['obj_demo_2'] }, cloneSourceId: null }
            ],
            liens: [
                { id: 'planif-lien_38', source: 'planif-noeud_1', cible: 'planif-noeud_2', type: 'se_decline_en' },
                { id: 'planif-lien_18', source: 'planif-noeud_2', cible: 'planif-noeud_19', type: 's_appuie_sur' },
                { id: 'planif-lien_41', source: 'planif-noeud_2', cible: 'planif-noeud_20', type: 's_appuie_sur' },
                { id: 'planif-lien_28', source: 'planif-noeud_2', cible: 'planif-noeud_11', type: 'se_concretise_dans' },
                { id: 'planif-lien_26', source: 'planif-noeud_20', cible: 'planif-noeud_9', type: 'se_concretise_dans' },
                { id: 'planif-lien_27', source: 'planif-noeud_19', cible: 'planif-noeud_10', type: 'se_concretise_dans' },
                { id: 'planif-lien_43', source: 'planif-noeud_7', cible: 'planif-noeud_26', type: 'complete' },
                { id: 'planif-lien_42', source: 'planif-noeud_26', cible: 'planif-noeud_17', type: 'conduit_a' },
                { id: 'planif-lien_32', source: 'planif-noeud_17', cible: 'planif-noeud_12', type: 's_acquiert_par' },
                { id: 'planif-lien_45', source: 'planif-noeud_8', cible: 'planif-noeud_18', type: 'complete' },
                { id: 'planif-lien_35', source: 'planif-noeud_18', cible: 'planif-noeud_3', type: 'complete' },
                { id: 'planif-lien_44', source: 'planif-noeud_3', cible: 'planif-noeud_13', type: 's_acquiert_par' }
            ]
        }
    }
};

/**
 * Helper : retourne une clé du namespace demo.
 * Exemple : cleDemo('groupeEtudiants') → 'demo_groupeEtudiants'.
 */
function cleDemo(nomCollection) {
    return 'demo_' + nomCollection;
}

/**
 * Jeton anti-cache des chargements dynamiques (#825) : le build courant, ou
 * l'instant si `version.js` n'a pas été chargé.
 * @returns {string}
 */
function jetonAntiCache() {
    const v = window.__VERSION__;
    return (v && v.build) ? String(v.build) : String(Date.now());
}

/**
 * Lazy-load du pack démo si PACK_DEMARRAGE n'est pas en mémoire.
 * Retourne l'objet pack ou null en cas d'échec.
 */
function chargerPackDemarrage() {
    return new Promise(function(resolve) {
        if (typeof PACK_DEMARRAGE !== 'undefined' && PACK_DEMARRAGE) {
            resolve(PACK_DEMARRAGE);
            return;
        }
        const script = document.createElement('script');
        // #825 (11 sept. 2026) — le dossier `js/` est servi IMMUABLE un an : une URL
        // sans jeton ne changerait plus jamais de contenu chez qui l'a déjà
        // reçue. Ce chemin n'est dans aucune balise <script> d'index.html,
        // donc ni release.mjs ni le garde #547 ne le voient : le jeton est le
        // BUILD courant (version.js, chargé en premier). Il change à chaque
        // release même si le pack n'a pas bougé — 0,6 Mo, seulement chez qui
        // active la démo ; assumé, contre un régime de lecture de plus dans
        // release.mjs. Repli `Date.now()` si version.js manque : jamais une
        // URL nue. La sentinelle #825 refuse un chargement dynamique sans `?v=`.
        script.src = 'js/pack-demo-10.js?v=' + jetonAntiCache();
        script.onload = function() {
            resolve(typeof PACK_DEMARRAGE !== 'undefined' ? PACK_DEMARRAGE : null);
        };
        script.onerror = function() {
            console.error('[DEMO-INIT] Échec chargement pack-demo-10.js');
            resolve(null);
        };
        document.head.appendChild(script);
    });
}

/**
 * Le troisième groupe de la démo, en « Par standards » (22 nov. 2026) : ce que son bloc du pack
 * (`pack.groupeParStandards`) ajoute à chaque collection. Le bloc vit à part des collections du
 * premier groupe (leurs sentinelles ne le voient pas) ; il les rejoint ici, à l'écriture de `demo_*`.
 * Son `histoire` n'en fait PAS partie : c'est le matériel du futur parcours, absent de l'état de départ.
 * Pure : ne lit que le pack.
 * @param {Object} pack
 * @returns {{collections: Object<string, Array>, groupeCours: (Object|null), horaire: (Object|null)}}
 */
function ajoutsDuGroupeParStandards(pack) {
    const bloc = pack && pack.groupeParStandards;
    if (!bloc || typeof bloc !== 'object') return { collections: {}, groupeCours: null, horaire: null };
    const liste = (v) => (Array.isArray(v) ? v : (v ? [v] : []));
    return {
        collections: {
            groupeEtudiants: liste(bloc.groupeEtudiants),
            productions: liste(bloc.productions),
            echellesTemplates: liste(bloc.echelle),
            pratiquesConfigurables: liste(bloc.pratique),
            ensemblesCibles: liste(bloc.ensembleCibles),
            inscriptionsCibles: liste(bloc.inscriptions)
        },
        groupeCours: bloc.groupeCours || null,
        horaire: bloc.horaire || null
    };
}

/**
 * Le service d'orthopédagogie fictif de la démo (14 déc. 2026) : ce que son bloc du pack (`pack.serviceOrthopedagogie`)
 * ajoute. Son cours est dans `pack.listeCours` (comme celui du troisième groupe : la sortie de la démo le retire par son
 * id). Le groupe-cours n'a pas d'horaire, comme un service créé par Suivi › Rencontres. `dossiers` : le stock entier de
 * `demo_dossiersService`, ou null.
 * Pure : ne lit que le pack.
 * @param {Object} pack
 * @returns {{groupeEtudiants: Array, groupeCours: (Object|null), dossiers: (Object|null)}}
 */
function ajoutsDuServiceOrtho(pack) {
    const bloc = pack && pack.serviceOrthopedagogie;
    if (!bloc || typeof bloc !== 'object') return { groupeEtudiants: [], groupeCours: null, dossiers: null };
    return {
        groupeEtudiants: Array.isArray(bloc.groupeEtudiants) ? bloc.groupeEtudiants : [],
        groupeCours: bloc.groupeCours || null,
        dossiers: (bloc.dossiersService && typeof bloc.dossiersService === 'object') ? bloc.dossiersService : null
    };
}

/**
 * Peuple le namespace demo_* avec toutes les données du pack.
 * Écrit uniquement dans demo_*, ne touche aucune clé globale.
 */
function peuplerNamespace(pack) {
    if (!pack) return;
    const troisieme = ajoutsDuGroupeParStandards(pack);
    const ortho = ajoutsDuServiceOrtho(pack);

    // Collections directement issues du pack.
    // Note : 'presences' est traité séparément plus bas — le pack le stocke
    // en objet {date: {da: data}} mais tous les lecteurs (indices, aperçu)
    // attendent un tableau [{date, da, ...}]. Le legacy fusionnerDonneesDemo
    // convertissait ; Phase 1 doit le faire aussi.
    const collectionsDuPack = [
        'listeCours',
        'cadreCalendrier',
        'horaireHebdo',
        'groupeEtudiants',
        'productions',
        'evaluationsSauvegardees',
        'grillesTemplates',
        'echellesTemplates',
        'modalitesEvaluation',
        'dureePeriode',
        'pratiquesConfigurables',
        // Le troisième groupe (« Par standards ») : ses cibles et ses inscriptions de départ.
        'ensemblesCibles',
        'inscriptionsCibles'
    ];

    for (let i = 0; i < collectionsDuPack.length; i++) {
        const nom = collectionsDuPack[i];
        let valeur = pack[nom];
        if (troisieme.collections[nom] && troisieme.collections[nom].length) {
            valeur = (Array.isArray(valeur) ? valeur : []).concat(troisieme.collections[nom]);
        }
        if (nom === 'groupeEtudiants' && ortho.groupeEtudiants.length) {
            valeur = (Array.isArray(valeur) ? valeur : []).concat(ortho.groupeEtudiants);
        }
        if (valeur !== undefined) {
            // 🆕 #464/CO-02 (21 août 2026) : estampiller isDemo:true sur chaque item
            // du pack À L'ÉCRITURE du namespace démo. Sans le flag, estItemDemo()
            // rendait false pour les modèles du pack (aucun item ne portait isDemo,
            // 2 seulement portaient l'auteur « Demo Labo Codex ») — la moitié
            // « lookup » de la garde anti-référence-démo était inerte. Patron
            // « identité + flag » du retrait démo (skill integrite-globaux §3.3).
            if (Array.isArray(valeur)) {
                valeur = valeur.map(item =>
                    (item && typeof item === 'object' && item.id) ? Object.assign({}, item, { isDemo: true }) : item
                );
            }
            db.setSync(cleDemo(nom), valeur);
        }
    }

    // Présences : conversion objet → tableau (comme le legacy)
    if (pack.presences !== undefined) {
        let presencesArr = [];
        if (Array.isArray(pack.presences)) {
            presencesArr = pack.presences;
        } else if (typeof pack.presences === 'object' && pack.presences !== null) {
            Object.keys(pack.presences).forEach(function(date) {
                const parDA = pack.presences[date] || {};
                Object.keys(parDA).forEach(function(da) {
                    presencesArr.push(Object.assign({ date: date, da: da }, parDA[da]));
                });
            });
        }
        db.setSync(cleDemo('presences'), presencesArr);
    }

    // Trimestre démo : une entrée dans demo_trimestres (parallèle à la liste
    // globale `trimestres`, qui reste exclusivement pour les trimestres réels).
    db.setSync(cleDemo('trimestres'), [{
        id: 'demo',
        nom: 'Démonstration',
        session: 'D',
        annee: '2025',
        actif: false,
        isDemo: true,
        auteur: 'Demo Luciole'
    }]);

    // Enseignant démo : une entrée dans demo_enseignants.
    db.setSync(cleDemo('enseignants'), [{
        id: 'ENS_DEMO',
        prenom: 'Primo',
        nom: 'Primavera',
        courriel: '',
        isDemo: true,
        auteur: 'Demo Luciole'
    }]);

    // Horaire démo.
    db.setSync(cleDemo('horaires'), [{
        id: 'HOR_DEMO',
        nom: 'Lun-AM / Mer-PM',
        groupeAssocie: '0demo',
        periodesParSeance: 2,
        seances: [
            { id: 'SEANCE_DEMO_A', lettre: 'A', jour: 'Lundi',    heureDebut: '11:00', heureFin: '12:40', nombrePeriodes: 2, duree: 2, local: '2309' },
            { id: 'SEANCE_DEMO_B', lettre: 'B', jour: 'Mercredi', heureDebut: '13:00', heureFin: '14:40', nombrePeriodes: 2, duree: 2, local: '1709' }
        ],
        isDemo: true,
        auteur: 'Demo Luciole',
        dateCreation: (pack._metadata && pack._metadata.date) || '2026-02-06'
    }].concat(troisieme.horaire ? [Object.assign({}, troisieme.horaire, { isDemo: true })] : []));

    // Groupe-cours démo.
    const premierCoursDemo = (pack.listeCours || [])[0];
    if (premierCoursDemo) {
        db.setSync(cleDemo('groupesCours'), [{
            id: 'GC_DEMO',
            nom: 'DEMO-' + (premierCoursDemo.sigle || '601-101') + '-MQ-0demo (Lun-AM / Mer-PM)',
            trimestreId: 'demo',
            coursId: premierCoursDemo.id,
            groupeNum: '0demo',
            horaireId: 'HOR_DEMO',
            enseignantId: 'ENS_DEMO',
            pratiqueId: 'demo-std-litt',
            actif: true,
            isDemo: true,
            auteur: 'Demo Luciole',
            dateCreation: (pack._metadata && pack._metadata.date) || '2026-02-06'
        }].concat(troisieme.groupeCours ? [Object.assign({}, troisieme.groupeCours, { isDemo: true })] : [])
            .concat(ortho.groupeCours ? [Object.assign({}, ortho.groupeCours, { isDemo: true })] : []));
    }

    // Le service d'orthopédagogie fictif : ses dossiers, dans la clé de la démo (jamais la clé réelle).
    if (ortho.dossiers) db.setSync(cleDemo('dossiersService'), ortho.dossiers);

    // Carte mentale démo (alignement pédagogique).
    // Constante définie plus haut dans ce module depuis Phase 5.A.
    db.setSync(cleDemo('planification_mindmap'), CARTE_DEMO_ALIGNEMENT);
}

/**
 * Ajout seulement, par identité (skill integrite-globaux, § 3.2, « push sans replace ») : un item n'entre que si aucun
 * item de même id n'est dans la clé ; aucun item existant n'est réécrit ni retiré. Marqué `isDemo`. Commun aux deux
 * versements dans une démo déjà installée (le troisième groupe, le service d'orthopédagogie fictif).
 */
function ajouterSansRemplacer(nomCle, items) {
    const actuel = db.getSync(nomCle, null);
    const liste = Array.isArray(actuel) ? actuel.slice() : [];
    let ajoute = false;
    items.forEach(function(item) {
        if (!item || !item.id || liste.some(function(x) { return x && x.id === item.id; })) return;
        liste.push(Object.assign({}, item, { isDemo: true }));
        ajoute = true;
    });
    if (ajoute) db.setSync(nomCle, liste);
}

/**
 * LA DÉMO DÉJÀ OUVERTE (publication des parcours, 23 nov. 2026 ; décision de Cowork, règle de Grégoire : jamais
 * d'effacement irréversible). La version du pack reste 21.3 : une démo installée avant le troisième groupe n'est pas
 * réécrite au chargement (`initialiserDemoNamespace`), et c'est voulu, car ce qu'on y a fait (le deuxième groupe de la
 * Modélisation, la grille et l'évaluation d'« Évaluer »…) y vit. Elle reçoit ici le SEUL bloc `groupeParStandards`,
 * quand il manque : son cours (de `listeCours`), son horaire, son groupe-cours et ses collections.
 *   · « Quand il manque » : `demo_groupesCours` existe (la démo est installée) et n'a pas `GC_DEMO_STD`. Déjà là, rien.
 *   · Ajout seulement, par identité (skill integrite-globaux, § 3.2, « push sans replace ») : un item n'entre que si
 *     aucun item de même id n'est dans la clé ; aucun item existant n'est réécrit ni retiré ; aucune clé n'est retirée.
 *   · Marqué `isDemo`, comme `peuplerNamespace` (les détecteurs des parcours le reconnaissent ainsi, `duPack`).
 *   · L'histoire de Marmotte Pétillante n'entre pas : elle n'est pas dans l'état de départ.
 *   · La démo ouverte au chargement (`demo-actif`) : son cours rejoint aussi `cours`, comme à l'entrée
 *     (`fusionnerDemoVersGlobaux`, même règle) ; la sortie l'en retire (son id est dans le pack, il porte `isDemo`) ;
 *     l'en-tête est repeuplé.
 * Idempotente : un second appel ne trouve rien à faire. Jugée par tests/unit/demo-deja-ouverte-troisieme-groupe.test.js
 * et tests/integration/demo-deja-ouverte-troisieme-groupe-2026-11-23.spec.js.
 * @param {Object} pack
 * @returns {boolean} true si le bloc a été versé
 */
function verserGroupeParStandardsSiAbsent(pack) {
    const bloc = pack && pack.groupeParStandards;
    if (!bloc || !bloc.groupeCours || !bloc.groupeCours.id) return false;
    const groupes = db.getSync(cleDemo('groupesCours'), null);
    if (!Array.isArray(groupes)) return false;   // démo jamais installée : peuplerNamespace la versera entière
    if (groupes.some(function(g) { return g && g.id === bloc.groupeCours.id; })) return false;

    const troisieme = ajoutsDuGroupeParStandards(pack);
    const coursDuGroupe = (pack.listeCours || []).filter(function(c) { return c && c.id === bloc.groupeCours.coursId; });
    const ajouts = Object.assign({}, troisieme.collections, {
        listeCours: coursDuGroupe,
        horaires: troisieme.horaire ? [troisieme.horaire] : [],
        groupesCours: [troisieme.groupeCours]
    });
    Object.keys(ajouts).forEach(function(nom) { ajouterSansRemplacer(cleDemo(nom), ajouts[nom]); });
    if (db.getSync('demo-actif', null) === 'true') {
        // `cours` seul : `listeCours`, clé d'héritage, est vidée dans `cours` à chaque démarrage (trimestre-v2-cours.js).
        ajouterSansRemplacer('cours', coursDuGroupe);
        // L'en-tête a pu se peupler avant ce versement (initialiserDemoNamespace n'est pas attendu au démarrage) : il
        // offre maintenant le troisième groupe, comme à l'entrée dans la démo (demo-activation.js).
        if (typeof window.peuplerDropdownGroupeCoursActif === 'function') window.peuplerDropdownGroupeCoursActif();
    }
    console.warn('[DEMO-INIT] Le troisième groupe (« Par standards ») ajouté à la démo déjà installée');
    return true;
}

/**
 * LE SERVICE D'ORTHOPÉDAGOGIE FICTIF, DANS UNE DÉMO DÉJÀ INSTALLÉE (14 déc. 2026). Même règle que le troisième groupe
 * (`verserGroupeParStandardsSiAbsent`) : la version du pack ne change pas, rien de ce qu'on a fait dans la démo n'est
 * réécrit, et le bloc arrive seul quand il manque.
 *   · « Quand il manque » : `demo_groupesCours` existe et n'a pas le groupe-cours du service. Déjà là, rien.
 *   · Ajout seulement, par identité : son cours, son groupe-cours, ses élèves.
 *   · Ses dossiers : le stock entier si `demo_dossiersService` est absent ; sinon, s'il est lisible (même format, version
 *     pas plus récente) et n'a pas ce service, le service s'y ajoute, et rien d'autre n'y change. Illisible : rien.
 *   · La démo ouverte au chargement : son cours rejoint aussi `cours`, et l'en-tête est repeuplé.
 * Idempotente. Jugée par tests/unit/demo-service-ortho-2026-12-14.test.js.
 * @param {Object} pack
 * @returns {boolean} true si le bloc a été versé
 */
/** Le stock de `demo_dossiersService` est-il lisible et pas plus récent que celui du pack ? (règle d'`etatDuStock`) */
function stockDeDossiersLisible(actuel, stock) {
    return !!actuel && typeof actuel === 'object' && !Array.isArray(actuel) && actuel.format === stock.format
        && !!actuel.services && typeof actuel.services === 'object' && !Array.isArray(actuel.services)
        && typeof actuel.version === 'number' && actuel.version <= stock.version;
}

/**
 * Les dossiers du service fictif, dans une démo déjà installée : le stock entier si `demo_dossiersService` est absent ;
 * sinon chaque service du pack qui manque s'y ajoute, et rien d'autre n'y change. Illisible : rien.
 */
function verserDossiersDuPack(stock) {
    if (!stock || !stock.services) return;
    const actuel = db.getSync(cleDemo('dossiersService'), null);
    if (actuel === null || actuel === undefined) { db.setSync(cleDemo('dossiersService'), stock); return; }
    if (!stockDeDossiersLisible(actuel, stock)) return;
    const manquants = Object.keys(stock.services).filter(function(id) { return !actuel.services[id]; });
    if (!manquants.length) return;
    const services = Object.assign({}, actuel.services);
    manquants.forEach(function(id) { services[id] = stock.services[id]; });
    db.setSync(cleDemo('dossiersService'), Object.assign({}, actuel, { services: services }));
}

function verserServiceOrthoSiAbsent(pack) {
    const ortho = ajoutsDuServiceOrtho(pack);
    const gc = ortho.groupeCours;
    if (!gc || !gc.id) return false;
    const groupes = db.getSync(cleDemo('groupesCours'), null);
    if (!Array.isArray(groupes)) return false;   // démo jamais installée : peuplerNamespace la versera entière
    if (groupes.some(function(g) { return g && g.id === gc.id; })) return false;

    const coursDuService = (pack.listeCours || []).filter(function(c) { return c && c.id === gc.coursId; });
    ajouterSansRemplacer(cleDemo('listeCours'), coursDuService);
    ajouterSansRemplacer(cleDemo('groupesCours'), [gc]);
    ajouterSansRemplacer(cleDemo('groupeEtudiants'), ortho.groupeEtudiants);

    verserDossiersDuPack(ortho.dossiers);

    if (db.getSync('demo-actif', null) === 'true') {
        ajouterSansRemplacer('cours', coursDuService);
        if (typeof window.peuplerDropdownGroupeCoursActif === 'function') window.peuplerDropdownGroupeCoursActif();
    }
    console.warn('[DEMO-INIT] Le service d\'orthopédagogie fictif ajouté à la démo déjà installée');
    return true;
}

/**
 * Initialisation idempotente du namespace demo_*.
 * - Au premier run : charge le pack et peuple demo_*
 * - Aux runs suivants : compare la version du pack au flag demo-version-installee ;
 *   refresh si différent, no-op sinon
 * - Ne touche JAMAIS les clés globales ou les namespaces trimestre réels
 */
async function initialiserDemoNamespace() {
    try {
        let versionInstallee = null;
        try { versionInstallee = localStorage.getItem(CLE_VERSION); } catch (e) { /* storage indisponible */ }

        let pack = null;
        if (typeof PACK_DEMARRAGE !== 'undefined' && PACK_DEMARRAGE) {
            pack = PACK_DEMARRAGE;
        } else {
            pack = await chargerPackDemarrage();
        }

        if (!pack) {
            console.warn('[DEMO-INIT] Pack démo indisponible, namespace demo_* non initialisé');
            return;
        }

        const versionPack = (pack._metadata && pack._metadata.version) || '0';

        if (versionInstallee === versionPack) {
            // Déjà à jour, rien à refresh — sauf le troisième groupe, s'il manque (ajout seulement).
            verserGroupeParStandardsSiAbsent(pack);
            verserServiceOrthoSiAbsent(pack);   // 14 déc. 2026 : le service d'orthopédagogie fictif, s'il manque
            return;
        }

        peuplerNamespace(pack);

        try { localStorage.setItem(CLE_VERSION, versionPack); } catch (e) { /* storage indisponible */ }

        const message = versionInstallee
            ? 'rafraîchi depuis ' + versionInstallee
            : 'première installation';
        console.warn('[DEMO-INIT] Namespace demo_* initialisé (version ' + versionPack + ', ' + message + ')');
    } catch (e) {
        console.error('[DEMO-INIT] Erreur:', e);
    }
}

/**
 * « Remettre la démo à neuf » (lot « deux temps », 12 nov. 2026) : toutes les clés `demo_*` sont
 * effacées, puis le pack les réécrit. Rien hors de ce préfixe n'est lu ni écrit. Si le pack ne se
 * charge pas, rien n'est effacé. L'appelant (`remettreDemoANeuf`, js/demo-activation.js) referme
 * d'abord la démo.
 * @returns {Promise<boolean>} true si la démo a été réécrite
 */
async function reinstallerDemoDuPack() {
    const pack = await chargerPackDemarrage();
    if (!pack) return false;
    (await db.keys()).filter(function(c) { return c.indexOf('demo_') === 0; })
        .forEach(function(c) { db.removeSync(c); });
    peuplerNamespace(pack);
    try { localStorage.setItem(CLE_VERSION, (pack._metadata && pack._metadata.version) || '0'); } catch (e) { /* storage indisponible */ }
    return true;
}

// ============================================
// Les trois groupes à comparer (#1425, dépistage, lot 6)
// ============================================

/**
 * Trois groupes fictifs, une même classe, trois pratiques (js/pack-demo-trois-groupes.js), AJOUTÉS À LA DEMANDE. Hors de l'état
 * de départ : la démo installée, son pack et sa version ne les connaissent pas.
 *   · Ajout seulement, par identité, comme les deux versements ci-dessus ; marqué `isDemo` : les parcours assistés écartent ainsi
 *     ces groupes de « ce que la personne a créé » (`duPack`, js/parcours-classe.js).
 *   · Retrait par identité : les id de l'ensemble (`TROIS_…`), et ce qu'on y a fait (cours, groupe ou élève de l'ensemble). Les
 *     productions importées restent : « Retirer les productions importées » s'en charge, fichiers compris.
 *   · Les cours sont aussi dans `cours`, clé globale : leurs id sont écrits ICI, pour que la sortie de la démo les en retire même
 *     quand le fichier n'est pas chargé.
 */
const COURS_DES_TROIS_GROUPES = Object.freeze(['TROIS_COURS_CUM', 'TROIS_COURS_HYB', 'TROIS_COURS_STD']);
const LISTES_DE_FICHIERS = ['fichiersTravaux', 'corbeilleFichiers', 'annotationsTravaux', 'fichiersModelisation', 'imagesTableauBlanc'];

function chargerLesTroisGroupes() {
    return new Promise(function(resolve) {
        const lu = function() { resolve(window.PACK_TROIS_GROUPES || null); };
        if (window.PACK_TROIS_GROUPES) { lu(); return; }
        const script = document.createElement('script');
        script.src = 'js/pack-demo-trois-groupes.js?v=' + jetonAntiCache();
        script.onload = lu;
        script.onerror = lu;
        document.head.appendChild(script);
    });
}

const _deLaDemo = (nom) => { const v = db.getSync(cleDemo(nom), []); return Array.isArray(v) ? v : []; };
const _duCours = (x) => !!x && COURS_DES_TROIS_GROUPES.indexOf(x.coursId) !== -1;

function lesTroisGroupesSontLa() {
    return _deLaDemo('groupesCours').some(_duCours);
}

/** @returns {Promise<boolean>} true si l'ensemble vient d'être ajouté */
async function ajouterLesTroisGroupes() {
    const pack = await chargerLesTroisGroupes();
    if (!pack || !Array.isArray(db.getSync(cleDemo('groupesCours'), null)) || lesTroisGroupesSontLa()) return false;
    const ajouts = pack.construire();
    db.setSync(cleDemo('presences'), _deLaDemo('presences').concat(ajouts.presences));   // sans id : l'ensemble est absent, rien ne se double
    delete ajouts.presences;
    Object.keys(ajouts).forEach(function(nom) { ajouterSansRemplacer(cleDemo(nom), ajouts[nom]); });
    if (db.getSync('demo-actif', null) === 'true') ajouterSansRemplacer('cours', ajouts.listeCours);
    return true;
}

/** @returns {Promise<boolean>} true si l'ensemble vient d'être retiré */
async function retirerLesTroisGroupes() {
    if (!lesTroisGroupesSontLa()) return false;
    const groupes = _deLaDemo('groupesCours').filter(_duCours).map(function(g) { return g.id; });
    const das = new Set(_deLaDemo('groupeEtudiants').filter(_duCours).map(function(e) { return String(e.da); }));
    const deLEnsemble = function(x) {
        if (!x || typeof x !== 'object') return false;
        const eleves = [x.da, x.etudiantDA].concat(x.etudiants || []).filter(Boolean);
        return String(x.id).indexOf('TROIS_') === 0 || _duCours(x) || groupes.indexOf(x.groupeCoursId) !== -1
            || eleves.some(function(da) { return das.has(String(da)); });
    };
    groupes.forEach(function(gc) {
        db.removeSync(cleDemo('snapshots_' + gc));
        db.removeSync('seancesCompletes_gc_' + gc);
    });
    (await db.keys()).filter(function(c) { return c.indexOf('demo_') === 0 && LISTES_DE_FICHIERS.indexOf(c.slice(5)) === -1; }).forEach(function(c) {
        const liste = db.getSync(c, null);
        if (!Array.isArray(liste)) return;
        const reste = liste.filter(function(x) { return !deLEnsemble(x); });
        if (reste.length !== liste.length) db.setSync(c, reste);
    });
    const indices = db.getSync(cleDemo('indicesCP'), null);   // un objet par DA, pas une liste
    if (indices) db.setSync(cleDemo('indicesCP'), Object.fromEntries(Object.entries(indices).filter(function(e) { return !das.has(e[0]); })));
    if (db.getSync('demo-actif', null) === 'true') {
        db.setSync('cours', (db.getSync('cours', []) || []).filter(function(c) { return !(c && c.isDemo === true && COURS_DES_TROIS_GROUPES.indexOf(c.id) !== -1); }));
    }
    return true;
}

// ============================================
// Exports
// ============================================

window.COURS_DES_TROIS_GROUPES = COURS_DES_TROIS_GROUPES;
window.lesTroisGroupesSontLa = lesTroisGroupesSontLa;
window.ajouterLesTroisGroupes = ajouterLesTroisGroupes;
window.retirerLesTroisGroupes = retirerLesTroisGroupes;
window.reinstallerDemoDuPack = reinstallerDemoDuPack;
window.ajoutsDuGroupeParStandards = ajoutsDuGroupeParStandards;
window.ajoutsDuServiceOrtho = ajoutsDuServiceOrtho;
// Le parcours 9 l'appelle avant sa première bulle (une démo déjà ouverte reçoit le troisième groupe s'il lui manque).
window.verserGroupeParStandardsSiAbsent = async function() {
    const pack = await chargerPackDemarrage();
    return pack ? verserGroupeParStandardsSiAbsent(pack) : false;
};
window.cleDemo = cleDemo;
window.initialiserDemoNamespace = initialiserDemoNamespace;
window.CARTE_DEMO_ALIGNEMENT = CARTE_DEMO_ALIGNEMENT;

})();
