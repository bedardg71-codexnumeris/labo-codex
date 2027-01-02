/**
 * LES ÉCRANS ALLÉGÉS — les fonctions pures (nés avec la « vue simple », consigne de Cowork du 9 nov. 2026)
 *
 * Rapport et mesure : `plans de travail/RAPPORT-2026-11-09-vue-simple.md`.
 * Les étapes de la démarche « Construire une note » : passer de résultats non sommatifs à une note chiffrée finale. Les
 * données sont celles des écrans complets, aux mêmes clés. Et la règle de l'accueil de départ (`accueilAllege`).
 *
 * Ici : rien ne lit le DOM ni `db` ; tout se teste sous Vitest (tests/unit/vue-simple.test.js).
 * L'écran : `vue-simple.js`.
 */
(function () {
    'use strict';

    /* L'ACCUEIL UNIQUE (lot C, 30 déc. 2026 ; plans de travail/CADRAGE-2026-12-29-accueil-unique.md) : la vue simple et la vue
       étendue ne sont plus deux endroits. Les deux clés qui suivent disaient laquelle ouvrir ; elles ne sont plus que LUES,
       une fois, pour reconnaître qui vivait dans la vue simple (`accueilAllege`). Rien ne les efface : une version
       précédente, sur un autre appareil, les lit encore. */

    /** Le choix de vue fait sur l'appareil avant l'accueil unique, dans `localStorage`, hors de `db`. */
    const CLE_CHOIX = 'laboCodex.vue';

    /** La marque d'un fichier enregistré avant l'accueil unique : la vue d'où il l'a été. */
    const CLE_MARQUE = 'vueDuFichier';

    /** Les quatre écrans allégés, dans l'ordre des étapes. */
    const ECRANS = Object.freeze(['classe', 'pratique', 'resultats', 'note']);

    /* ============================== L'ACCUEIL DE DÉPART ============================== */

    function _estDemo(trimestre) {
        return !trimestre || trimestre.id === 'demo' || trimestre.isDemo === true;
    }

    /**
     * L'application est-elle vide sur cet appareil ? Vide : aucun trimestre hors démonstration (décision de Cowork du
     * 9 nov. 2026, 19 h 40, sur la recommandation du rapport : qui a bâti un trimestre, même sans étudiant·es, a des
     * données). La démonstration ne compte pas ; un codex ouvert ou importé compte (ses trimestres sont là).
     * @param {Array} trimestres - la liste `trimestres`
     */
    function applicationVide(trimestres) {
        return !(trimestres || []).some((t) => !_estDemo(t) && !!t.id);
    }

    /**
     * Qui n'a encore rien choisi pour son accueil reçoit-il l'accueil allégé (la démarche ouverte et deux outils) ? Oui : une
     * première ouverture, et qui vivait dans la vue simple. Non : qui a choisi la vue étendue ou y a bâti ses données ;
     * son accueil ne bouge pas. C'est la règle de l'ancienne vue au démarrage, dans le même ordre.
     */
    function accueilAllege({ choix, vide, pilote, marque }) {
        if (choix === 'simple') return true;
        if (choix === 'etendue') return false;
        // PILOTÉ PAR UN BANC (`navigator.webdriver`) : l'accueil d'avant. Les quelque 340 bancs Playwright du projet ouvrent
        // une application vide et y cherchent l'accueil complet ; les bancs de la première ouverture éteignent ce drapeau.
        if (pilote) return false;
        return marque === 'simple' || !!vide;
    }

    /* ============================== LA LISTE COLLÉE ============================== */

    const DA_RE = /^\d{7}$/;
    const RAISONS = Object.freeze({
        // PROPOSÉ (textes neufs, à valider par Grégoire) — rapport, liste des textes.
        da: 'le DA doit compter 7 chiffres',
        incomplet: 'il manque le nom ou le prénom',
        double: 'ce DA est déjà dans la liste collée'
    });

    /** La valeur « Inactif » d'une colonne de statut (liste exportée de Léa, colonne « Statut du cours »). */
    const INACTIF_RE = /^inactif$/i;

    /**
     * Les cellules d'une ligne : la lecture de la vue étendue (`decouperLigneCollee`, trimestre-v2-etudiants.js : séparateur
     * détecté, `="…"` et guillemets retirés), pas une seconde. Les cellules vides sont GARDÉES : elles tiennent la place
     * des colonnes repérées par leur titre.
     */
    function _cellules(ligne) {
        return window.decouperLigneCollee(ligne);
    }

    /** Un titre sans accents ni casse : « Prénom de l'étudiant » → « prenom de l'etudiant ». */
    function _titre(c) {
        return String(c || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    }

    /** Les colonnes d'une ligne de titres (DA, nom, prénom, et le statut s'il y en a un), ou null si ce n'en est pas une. */
    function _colonnesParTitre(cellules) {
        if (cellules.some((c) => DA_RE.test(c.replace(/\s/g, '')))) return null;
        const t = cellules.map(_titre);
        const trouver = (re) => t.findIndex((x) => re.test(x));
        const col = { da: trouver(/\bda\b|matricule/), nom: trouver(/^nom\b/), prenom: trouver(/^prenom/), statut: trouver(/^statut/) };
        return (col.da >= 0 && col.nom >= 0 && col.prenom >= 0) ? col : null;
    }

    /** Une première ligne de titres qu'on ne sait pas répartir (« DA ; Nom » seul) : sautée quand même, comme avant. */
    function _estEntete(cellules) {
        return !/\d/.test(cellules[0] || '') && cellules.some((c) => /^(da|matricule|nom|pr[ée]nom)$/i.test(c));
    }

    /**
     * Sans titres : « DA, nom, prénom » par position. Les cellules vides ne comptent pas ; une deuxième colonne qui est un
     * numéro de groupe (Omnivox, Léa) est écartée ; une ligne sans séparateur se lit par les espaces (« 1234567 Tremblay
     * Alice » : le DA, le nom en un mot, le reste est le prénom).
     * @returns {{da: string, nom: string, prenom: string, autres: string[]}}
     */
    function _parPosition(cellules) {
        let c = cellules.filter((s) => s !== '');
        if (c.length === 1) {
            const mots = c[0].split(/\s+/);
            c = mots.length >= 3 ? [mots[0], mots[1], mots.slice(2).join(' ')] : mots;
        }
        const groupe = c.length >= 4 && /^\d{1,6}$/.test(c[1]) && !DA_RE.test(c[1]);
        const [da, nom, prenom, ...autres] = groupe ? [c[0]].concat(c.slice(2)) : c;
        return { da: da || '', nom: nom || '', prenom: prenom || '', autres };
    }

    /**
     * Lit une liste collée, telle que l'utilisateur l'a, sans rien à nettoyer : « DA, nom, prénom » une ligne par
     * étudiant·e (tabulation, point-virgule, virgule ou espaces), ou la liste exportée de Léa (valeurs `="…"`, point-virgule,
     * point-virgule final, ligne de titres). Quand une ligne de titres nomme le DA, le nom et le prénom, les colonnes sont
     * prises par leur titre et les autres ignorées. Une ligne dont le statut dit « Inactif » est mise de côté et nommée
     * (la vue étendue n'a pas de règle à l'import : PROPOSÉ par Cowork, à confirmer par Grégoire, 10 nov. 2026).
     * Rien n'est inventé : une ligne sans DA de 7 chiffres est refusée et nommée.
     * @returns {{fiches: Array<{da,nom,prenom}>, refusees: Array<{ligne: string, raison: string}>, inactifs: Array<{da,nom,prenom}>}}
     */
    function analyserListeCollee(texte) {
        const fiches = [];
        const refusees = [];
        const inactifs = [];
        const vus = new Set();
        let colonnes = null;
        let premiere = true;
        String(texte || '').split(/\r?\n/).forEach((brute) => {
            const ligne = brute.trim();
            if (!ligne) return;
            const cellules = _cellules(ligne);
            if (premiere) {
                premiere = false;
                colonnes = _colonnesParTitre(cellules);
                if (colonnes || _estEntete(cellules.filter((s) => s !== ''))) return;
            }
            const lue = colonnes ? _parTitre(cellules, colonnes) : _parPosition(cellules);
            const da = lue.da.replace(/\s/g, '');
            const raison = _raisonDuRefus(da, lue, vus);
            if (raison) { refusees.push({ ligne, raison }); return; }
            vus.add(da);
            const fiche = { da, nom: lue.nom, prenom: lue.prenom };
            (lue.autres.some((a) => INACTIF_RE.test(a.trim())) ? inactifs : fiches).push(fiche);
        });
        return { fiches, refusees, inactifs };
    }

    /** Avec titres : les colonnes repérées ; le statut, s'il y en a un, est la seule autre cellule lue. */
    function _parTitre(cellules, col) {
        const val = (i) => (i >= 0 && cellules[i]) || '';
        return { da: val(col.da), nom: val(col.nom), prenom: val(col.prenom), autres: col.statut >= 0 ? [val(col.statut)] : [] };
    }

    /** Pourquoi une ligne n'est pas lue (DA, nom ou prénom manquant, DA déjà collé), ou null. */
    function _raisonDuRefus(da, lue, vus) {
        if (!DA_RE.test(da)) return RAISONS.da;
        if (!lue.nom || !lue.prenom) return RAISONS.incomplet;
        return vus.has(da) ? RAISONS.double : null;
    }

    /**
     * Les refus regroupés par cause, dans l'ordre où chaque cause paraît : le nombre de lignes et la première, en exemple.
     * Quand aucune ligne n'est lue, l'écran dit chaque cause UNE fois au lieu de la répéter à chaque ligne.
     * @returns {Array<{raison: string, nombre: number, exemple: string}>}
     */
    function refusParCause(refusees) {
        const parCause = new Map();
        (refusees || []).forEach((r) => {
            const c = parCause.get(r.raison);
            if (c) c.nombre++;
            else parCause.set(r.raison, { raison: r.raison, nombre: 1, exemple: r.ligne });
        });
        return Array.from(parCause.values());
    }

    /* ============================== LE RETRAIT D'UN GROUPE ============================== */

    /**
     * Les clés du trimestre qui portent ce qu'on ne retire jamais en retirant un groupe : résultats, présences, copies et
     * leurs annotations, corbeille, portfolios, interventions, jugements, notes des rapports (registre docs/DATA-OWNERSHIP.md).
     * Pas `<trim>_resultatsUlterieurs` : un stock sans écrivain depuis #915 (sentinelle-913), qu'un groupe né en vue simple
     * ne peut pas porter. Limite de Grégoire (20 sept. 2026) : aucun geste n'efface un résultat de façon irréversible.
     */
    const CLES_DE_RESULTATS = Object.freeze(['evaluationsSauvegardees', 'presences', 'fichiersTravaux', 'annotationsTravaux',
        'corbeilleFichiers', 'portfoliosEleves', 'interventions', 'jugementsDenotation', 'notesRapport',
        'inscriptionsCibles',   // lot 2 « Par standards » (21 nov. 2026) : les niveaux inscrits
        'notesRetenues',   // la note retenue (8 déc. 2026)
        'notesLivrees']);   // les notes livrées, inscrites à « Clore » (24 déc. 2026)
    /** Les clés composées d'un groupe-cours (`<trim>_<préfixe><id>`) : présentes et non vides, elles portent des données. */
    const PREFIXES_DU_GROUPE = Object.freeze(['snapshots_', 'etudiantsSuivis_gc_', 'datesVerrouillees_gc_']);
    const CHAMPS_DA = ['etudiantDA', 'etudiantDa', 'da'];

    function _numeroDeGroupe(g) { return String(g == null ? '' : g).trim().replace(/^0+(?=.)/, ''); }

    /**
     * Les étudiant·es d'un groupe, par la règle de `obtenirEtudiantsCoursActif` (modes.js) : le même cours ; et le même
     * numéro de groupe, sauf pour un groupe sans numéro, en mode « tous groupes » ou dans un service.
     */
    function elevesDuGroupe(groupe, etudiants, { service } = {}) {
        const tous = !groupe.groupeNum || groupe.modeCours || service;
        return (etudiants || []).filter((e) => e && e.coursId === groupe.coursId
            && (tous || _numeroDeGroupe(e.groupeReel || e.groupe) === _numeroDeGroupe(groupe.groupeNum)));
    }

    function _nommeUnDa(objet, das) {
        return CHAMPS_DA.some((c) => objet[c] != null && das.has(String(objet[c])));
    }

    /** Une entrée nomme-t-elle un de ces DA ou une de ces productions, à son niveau ou dans une liste qu'elle porte ? */
    function _touche(it, das, productions) {
        if (!it || typeof it !== 'object') return das.has(String(it));
        if (_nommeUnDa(it, das) || productions.has(it.productionId)) return true;
        return Object.values(it).some((v) => Array.isArray(v) && v.some((x) => (x && typeof x === 'object') ? _nommeUnDa(x, das) : das.has(String(x))));
    }

    /**
     * Ce que les magasins portent de ces étudiant·es et de ces productions, compté par clé. FERMÉE dans le doute : une entrée
     * qui nomme un de ces DA dans un champ de DA (ou dans une liste), ou une de ces productions, compte. Un magasin rangé par
     * DA (un objet) compte ses clés.
     * @returns {Object<string, number>} vide : rien ne s'oppose au retrait
     */
    function porteursDeResultats(magasins, das, productionIds) {
        const D = new Set((das || []).map(String));
        const P = new Set(productionIds || []);
        const porteurs = {};
        Object.keys(magasins || {}).forEach((k) => {
            const v = magasins[k];
            let n = 0;
            if (Array.isArray(v)) n = v.filter((it) => _touche(it, D, P)).length;
            else if (v && typeof v === 'object') n = Object.keys(v).filter((x) => D.has(x)).length + Object.values(v).filter((it) => _touche(it, D, P)).length;
            if (n) porteurs[k] = n;
        });
        return porteurs;
    }

    /** Le nom de cours par défaut d'un nouveau groupe : « Mon cours », puis « Mon cours 2 », « Mon cours 3 »… (PROPOSÉ) */
    function nomCoursParDefaut(defaut, nomsPris) {
        const pris = new Set((nomsPris || []).map((n) => String(n || '').trim().toLowerCase()));
        if (!pris.has(defaut.toLowerCase())) return defaut;
        let i = 2;
        while (pris.has(`${defaut} ${i}`.toLowerCase())) i++;
        return `${defaut} ${i}`;
    }

    const _nomCompare = (n) => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase();

    /** Le cours déjà nommé ainsi (son nom ou son code, sans égard aux accents ni aux majuscules), ou null. Un service n'en est pas un. */
    function coursDuNom(nom, cours) {
        const cherche = _nomCompare(nom);
        return (cherche && (cours || []).find((c) => c && c.nature !== 'service' && [c.nomCours, c.codeCours].some((n) => _nomCompare(n) === cherche))) || null;
    }

    /** Le numéro du prochain groupe d'un cours, ce trimestre : « 1 », puis le suivant du plus grand. */
    function numeroDuProchainGroupe(coursId, groupes) {
        const pris = (groupes || []).filter((g) => g && g.coursId === coursId).map((g) => parseInt(g.groupeNum, 10) || 0);
        return pris.length ? String(Math.max(...pris) + 1) : GROUPE_SIMPLE;
    }

    /**
     * « Créer un groupe d'essai » (22 nov. 2026, décision de Grégoire, 9 h 39) : quatre personnes fictives, rien à coller.
     * Les noms reprennent la façon de la démo (un animal, une qualité : ses totems), sans reprendre les siens. Le DA porte
     * des lettres, « ESSAI-<série>-<rang> » : aucun DA réel n'a de lettres (sept chiffres, `analyserListeCollee`), et aucune
     * liste collée ne peut en produire un. La série est la plus petite dont aucun DA n'est pris ce trimestre : deux groupes
     * d'essai ne se heurtent jamais à la règle « une personne, une inscription par trimestre ».
     */
    const ELEVES_D_ESSAI = Object.freeze([['Agile', 'Renard'], ['Curieuse', 'Loutre'], ['Patient', 'Hibou'], ['Tenace', 'Tortue']]);   // par nom : l'ordre du tableau suit celui des DA

    function elevesDEssai(dasPris) {
        const pris = new Set((dasPris || []).map((d) => String(d)));
        const da = (serie, i) => `ESSAI-${serie}-${String(i + 1).padStart(2, '0')}`;
        let serie = 1;
        while (ELEVES_D_ESSAI.some((_, i) => pris.has(da(serie, i)))) serie++;
        return ELEVES_D_ESSAI.map(([nom, prenom], i) => ({ da: da(serie, i), nom, prenom }));
    }

    /* ============================== CE QUI NAÎT EN COULISSE ============================== */

    /** Le trimestre d'une date : janvier à mai, hiver ; juin et juillet, été ; août à décembre, automne (règle de rencontres.js). */
    function trimestreDeLaDate(date) {
        const mois = date.getMonth() + 1;
        const session = mois <= 5 ? 'H' : (mois <= 7 ? 'E' : 'A');
        return { session, annee: String(date.getFullYear()), id: session.toLowerCase() + date.getFullYear() };
    }

    const SESSIONS = ['H', 'E', 'A'];   // l'ordre de l'année civile

    /** Les trimestres à offrir quand aucun n'est actif : celui de la date et les deux suivants ; un trimestre clos ne se reprend pas. */
    function trimestresOfferts(date, trimestres) {
        const clos = new Set((trimestres || []).filter((t) => t && t.archive).map((t) => t.id));
        const premier = trimestreDeLaDate(date);
        const rang = SESSIONS.indexOf(premier.session);
        return [0, 1, 2].map((i) => {
            const session = SESSIONS[(rang + i) % 3];
            const annee = String(Number(premier.annee) + Math.floor((rang + i) / 3));
            return { session, annee, id: session.toLowerCase() + annee };
        }).filter((t) => !clos.has(t.id));
    }

    /** Le groupe de la classe née en vue simple. */
    const GROUPE_SIMPLE = '1';

    /** La fiche d'un élève, à la forme de `groupeEtudiants` (les champs que l'enseignant·e n'a pas donnés restent vides). */
    function ficheEleve(fiche, coursId) {
        return { da: fiche.da, nom: fiche.nom, prenom: fiche.prenom, groupe: GROUPE_SIMPLE, programme: '', sa: '', coursId };
    }

    /** Le groupe-cours né en coulisse : sans horaire (comme celui d'un service), sans pratique encore. */
    function groupeCoursLeger({ id, trimestre, cours, enseignantId, maintenant, groupeNum = GROUPE_SIMPLE }) {
        const nomCours = cours.nomCours || cours.codeCours || '';
        return {
            id, nom: `${trimestre.nom || trimestre.id} - ${nomCours} - ${groupeNum}`,
            trimestreId: trimestre.id, coursId: cours.id, groupeNum,
            horaireId: null, enseignantId, pratiqueId: null, dateCreation: maintenant, actif: false
        };
    }

    /**
     * La production la plus légère que le tableau, le calcul de la note et les listes acceptent (mesuré, rapport § 6) :
     * un nom et une date. En standards, le type « autre » entre dans la note ; en spécifications, le type est un de ceux
     * de la pratique (sans quoi la production ne serait pas une colonne).
     */
    function productionLegere({ id, titre, date, coursId, type, maintenant }) {
        return {
            id, titre: String(titre || '').trim(), type: type || 'autre', description: '',
            dateEcheance: date || '', coursId, dansBibliotheque: true,
            dateCreation: maintenant, dateModification: maintenant
        };
    }

    /**
     * Le rang d'une production, tel que « les plus récentes » le lit (`creerComparateurRecenceStd`, registre) : son numéro,
     * sinon les chiffres qui terminent son identifiant. Une production neuve prend le rang suivant du cours.
     */
    function rangDeProduction(production) {
        const fin = String((production || {}).id || '').match(/(\d+)$/);
        return Number((production || {}).numero) || (fin ? parseInt(fin[1], 10) : 0) || 0;
    }

    /* ============================== LA PRATIQUE ============================== */

    // CIBLES : la pratique « Par standards » (21 nov. 2026, à l'essai), famille `cibles`. La clé ne reprend pas le code interne
    // de la famille, qui ne s'écrit qu'aux places mesurées (sentinelle des sigles, C).
    const FAMILLES = Object.freeze({ STD: 'standards', SPE: 'specifications', CIBLES: 'cibles' });

    /**
     * La famille d'une pratique, lue à son TYPE rangé, jamais à son nom (21 nov. 2026). Depuis le 10 nov., l'ancien modèle
     * de la vue simple a nommé « Par standards » des pratiques de la famille « Par sélection de productions » : elles restent
     * de cette famille, avec leur comportement, et ne sont pas réécrites. 'standards', 'specifications', 'cibles', ou 'autre'
     * (une autre famille, ou rien de lisible).
     */
    function familleDeLaPratique(p) {
        const type = p ? String((p.configuration && p.configuration.type) || p.type || (p.config && p.config.type) || '') : '';
        if (type === FAMILLES.CIBLES) return FAMILLES.CIBLES;
        if (/standard/i.test(type)) return FAMILLES.STD;
        if (/sp[ée]cification/i.test(type)) return FAMILLES.SPE;
        // EN POINTS (29 nov. 2026) : une pratique cumulative née en vue simple (`configuration.inscription === 'points'`) se
        // suit ici, avec les écrans des pratiques qui cumulent. Toute autre pratique cumulative (née en vue étendue, évaluée
        // avec des grilles) reste « autre » : elle se suit en vue étendue, comme avant.
        if (/sommati/i.test(type) && enPoints(p)) return FAMILLES.STD;
        return 'autre';
    }

    /* ============================== EN POINTS (29 nov. 2026, lot « la vue simple note aussi en points ») ==============================
       « La cumulative est généralement par points. […] la pratique hybride est vraiment hybride parce qu'elle permet à la
       fois les points et les niveaux » (Grégoire, 29 nov. 2026). Une pratique EN POINTS le dit dans sa configuration
       (`inscription: 'points'`) : ses productions portent des points (leur pondération), une case reçoit un nombre, et la
       copie porte ce résultat en pourcentage.
       DEUX MOTEURS EXISTANTS, AUCUN MODIFIÉ (mesuré dans le navigateur le 29 nov. 2026) :
         · « Tous les résultats comptent » : le moteur CUMULATIF (type `sommative`) — chaque production pèse ses points ;
         · une sélection (« les plus récents », « les meilleurs ») : le moteur PAR NIVEAUX (type `standards`), qui trie les
           pourcentages et fait compter les résultats retenus À PARTS ÉGALES (règle acceptée par Grégoire, 13 h 44).
       Le TYPE d'une pratique en points suit donc sa règle ; la famille que l'écran dit, elle, se déduit toujours des réglages. */

    function enPoints(pratique) {
        return !!(pratique && pratique.configuration && pratique.configuration.inscription === 'points');
    }

    /** Pose le type (et le code de la fiche) que le calcul suit. */
    function _poserType(p, type) {
        p.type = type;
        p.pratiques = [type === 'sommative' ? 'SOM' : 'STD'];
        p.configuration.type = type;
        if (type === 'sommative' && !p.configuration.methodeCalcul) p.configuration.methodeCalcul = 'moyenne-ponderee';
        return p;
    }

    /** Le type d'une pratique en points, selon sa règle : cumulatif quand tout compte, par niveaux (à parts égales) quand elle retient. */
    function _typeEnPoints(pratique) {
        return regleStd(pratique).methode === 'tous' ? 'sommative' : 'standards';
    }

    /**
     * La pratique cumulative en points, née du modèle cumulatif fourni : tout compte, jetons refusés. Elle porte déjà la
     * sélection « toutes » (que le moteur cumulatif ne lit pas), pour que la règle se lise et se règle comme ailleurs.
     */
    function pratiqueEnPoints(modeleCumulatif, { id, nom, maintenant }) {
        const p = pratiqueDepuisModele(modeleCumulatif, { id, nom, echelleId: null, maintenant });
        p.configuration.inscription = 'points';
        p.configuration.notesFinales = false;
        p.configuration.portfolio = { actif: true, utiliser: true, methodeSelection: 'tous' };
        return _poserType(p, 'sommative');
    }

    /** La règle d'une pratique en points : la sélection, puis le type que cette sélection demande. */
    function poserRegleEnPoints(pratique, regle) {
        const p = poserRegleStd(pratique, regle);
        return _poserType(p, _typeEnPoints(p));
    }

    /**
     * LE CHAMP de l'inscription, et lui seul : `configuration.inscription` vaut 'points', ou n'existe pas (en niveaux). Son
     * seul écrivain, pour l'écran simple (`poserInscription`) et pour la fiche de la vue étendue (2 déc. 2026). Mute et rend
     * la configuration.
     */
    function ecrireInscription(configuration, inscription) {
        if (inscription === 'points') configuration.inscription = 'points'; else delete configuration.inscription;
        return configuration;
    }

    /** « En points » ou « En niveaux » : en niveaux, le moteur par niveaux, comme avant ce lot ; en points, le type suit la règle.
     *  (L'écran simple n'a pas de menu du type : il le pose ici. La fiche, qui en a un, n'écrit que le champ.) */
    function poserInscription(pratique, inscription) {
        const p = _copie(pratique);
        p.configuration.portfolio = Object.assign({ actif: true, utiliser: true }, p.configuration.portfolio || {});
        ecrireInscription(p.configuration, inscription);
        return _poserType(p, inscription === 'points' ? _typeEnPoints(p) : 'standards');
    }

    /**
     * LE VERROU DE L'INSCRIPTION (29 nov. 2026) : la façon d'inscrire un résultat ne change plus dès qu'un résultat existe
     * dans un groupe qui a cette pratique (par son groupe, sinon par son cours), avec ou sans grille. Pure : l'écran simple
     * et la fiche de la vue étendue lisent ce seul prédicat.
     * @param {Object} pratique @param {Array} groupes - `groupesCours` du trimestre @param {Array} evaluations
     */
    function estDeLaPratique(pratique, groupes) {
        const siens = (groupes || []).filter((g) => g && pratique && g.pratiqueId === pratique.id);
        const ids = siens.map((g) => g.id), cours = siens.map((g) => g.coursId);
        return (e) => !!e && (e.groupeCoursId ? ids.indexOf(e.groupeCoursId) >= 0 : cours.indexOf(e.coursId) >= 0);
    }

    function aDesResultats(pratique, groupes, evaluations) {
        return (evaluations || []).some(estDeLaPratique(pratique, groupes));
    }

    /** Une pratique cumulative qui n'inscrit pas en points : ses résultats viennent d'évaluations avec une grille ; le
     *  tableau ne la reçoit pas (2 déc. 2026). Lue à son type rangé, comme `familleDeLaPratique`. */
    function cumulativeSansPoints(p) {
        const type = p ? String((p.configuration && p.configuration.type) || p.type || (p.config && p.config.type) || '') : '';
        return /sommati/i.test(type) && !enPoints(p);
    }

    /** « Quel résultat compte après une reprise ? » : 'meilleur' (le meilleur des deux, au départ) ou 'reprise'. */
    function repriseCompte(pratique) {
        return ((pratique || {}).configuration || {}).repriseCompte === 'reprise' ? 'reprise' : 'meilleur';
    }

    function poserRepriseCompte(pratique, compte) {
        const p = _copie(pratique);
        if (compte === 'reprise') p.configuration.repriseCompte = 'reprise'; else delete p.configuration.repriseCompte;
        return p;
    }

    /** Le total des points des productions (celles qui en ont). */
    function totalDesPoints(productions) {
        return (productions || []).reduce((total, p) => { const n = Number(p && p.ponderation); return total + ((Number.isFinite(n) && n > 0) ? n : 0); }, 0);
    }

    /** Les règles des standards offertes en vue simple : celles des deux modèles existants, et « toutes ». */
    const REGLES_STD = Object.freeze(['meilleurs', 'recents', 'tous']);

    function _copie(objet) { return JSON.parse(JSON.stringify(objet)); }

    /**
     * La pratique installée depuis un modèle existant (`MODELES_PRATIQUES_PREDEFINIS`) : ses valeurs de départ sont celles
     * du modèle, rien n'est inventé. Elle reçoit un identifiant neuf et la forme d'une pratique du trimestre.
     */
    function pratiqueDepuisModele(modele, { id, nom, echelleId, maintenant }) {
        const p = _copie(modele);
        const famille = p.type;
        // Le nom du modèle dit sa règle de départ (« N meilleures évaluations ») ; la règle se change ici, le nom dit donc la famille.
        if (nom) p.nom = nom;
        p.description = '';   // celle du modèle décrit sa règle de départ (« Garde les 7 meilleures… »), que l'enseignant·e change
        p.inspireDe = { sourceId: modele.id, nom: modele.nom };
        p.id = id;
        delete p.estGabarit;
        // « Demo Labo Codex » est l'auteur du MODÈLE : gardé sur la copie, il la ferait passer pour un item de démonstration,
        // que Conception › Pratiques masque hors démo (`BibliothequeUI.estItemDemo`) — la pratique de l'utilisateur y serait invisible.
        delete p.auteur;
        p.dansBibliotheque = true;
        p.dateAjout = maintenant;
        p.configuration = Object.assign({ type: famille }, p.configuration || {});
        if (famille === FAMILLES.STD) {
            p.configuration.echelleId = echelleId || null;
            p.configuration.notesFinales = false;
            p.configuration.portfolio = Object.assign({ actif: true, utiliser: true }, p.configuration.portfolio || {});
            // Décision de Grégoire (9 nov. 2026, 19 h 35) : en vue simple, la règle arrive sur « Toutes les productions »,
            // pas sur les « 7 meilleures » du modèle. Le nombre du modèle reste, pour qui choisit ensuite « N meilleures ».
            p.configuration.portfolio.methodeSelection = 'tous';
        }
        return p;
    }

    /** La règle des standards, lue dans une pratique. `derniers` est l'ancien nom de `recents`. */
    function regleStd(pratique) {
        const pf = ((pratique || {}).configuration || {}).portfolio || {};
        // Sans méthode écrite : « meilleurs », le défaut du calcul par sélection. Une CUMULATIVE sans méthode (mise en points
        // dans la fiche de la vue étendue, 2 déc. 2026) compte tout : c'est ce que son calcul fait.
        const type = String((((pratique || {}).configuration || {}).type) || (pratique || {}).type || '');
        const defaut = /sommati/i.test(type) ? 'tous' : 'meilleurs';
        const methode = pf.methodeSelection === 'derniers' ? 'recents' : (pf.methodeSelection || defaut);
        return { methode: REGLES_STD.indexOf(methode) >= 0 ? methode : 'autre', nombre: Number(pf.nombreARetenir) || 0 };
    }

    /** Pose la règle des standards (la méthode et le nombre retenu), sans toucher au reste de la pratique. */
    function poserRegleStd(pratique, { methode, nombre }) {
        const p = _copie(pratique);
        const pf = p.configuration.portfolio = Object.assign({ actif: true, utiliser: true }, p.configuration.portfolio || {});
        if (REGLES_STD.indexOf(methode) >= 0) pf.methodeSelection = methode;
        const n = Math.max(1, Math.min(99, parseInt(nombre, 10) || pf.nombreARetenir || 1));
        // Le minimum d'évaluations (lu par le Suivi) suit le nombre retenu SEULEMENT s'il le suivait déjà, comme dans les deux
        // modèles (7 et 7, 5 et 5). Un minimum réglé à part en vue étendue n'est pas touché (relecture neuve, 9 nov. 2026).
        if (pf.minimumCompletion === undefined || pf.minimumCompletion === pf.nombreARetenir) pf.minimumCompletion = n;
        pf.nombreARetenir = n;
        return p;
    }

    /* ============================== LES TROIS FAMILLES (29 nov. 2026) ==============================
       L'écran « Pratique de notation » fait choisir une FAMILLE (cumulative, hybride, alternative), puis le modèle ou le
       réglage. « Choisir la cumulative » et « Choisir l'hybride » installent le MÊME modèle (`STD-n-meilleurs`) avec des
       réglages différents. La famille que l'écran dit n'est jamais décidée ici : elle se déduit de ces réglages par la
       règle du registre (`familleDeduiteDeLaPratique`, lot du 28 nov. 2026), que `vue-simple.js` interroge. */

    /**
     * LA REPRISE DÉCLARÉE (amendement 4, 29 nov. 2026, décision de Grégoire après l'essai sur l'iPad) : le bloc plat que la
     * fiche de la vue étendue lit et écrit (`lireBlocJetonsMat`, pratiques-gestion.js), la reprise ciblée active comme dans
     * une fiche qu'on vient de cocher.
     * ↻ JETONS SÉPARÉS (décision de Grégoire, 4 déc. 2026, 19 h 05) : elle n'offre QUE des reprises. `nombreDelai: 0` :
     * aucun jeton de délai (il n'existe que s'il est activé dans la fiche, « sans déclaration, pas de jetons »). Avant, le
     * bloc n'avait qu'UN nombre (`nombre: 1`), qui donnait aussi un délai de deux jours. `nombreReprise: null` : une reprise
     * offerte SANS COMPTER, qui n'a pas de maximum ; la vue simple ne compte pas les jetons, le PDF dit le nombre de reprises
     * faites, sans « sur N ». La fiche montre le champ vide et reste modifiable.
     */
    function blocRepriseDeclaree() {
        return { actif: true, nombreDelai: 0, nombreReprise: null, delaiDuree: 2, delaiSurReprise: false, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' };
    }

    /** Le bloc porte-t-il déjà un réglage de nombres (l'ancien `nombre` unique, ou les deux nombres séparés) ? */
    function _blocRegle(bloc) {
        return !!bloc && (bloc.nombre !== undefined || bloc.nombreDelai !== undefined || bloc.nombreReprise !== undefined);
    }

    /** Les jetons de la pratique sont-ils réglés AILLEURS que dans le bloc plat de la fiche (`configuration.jetons`,
     *  `config.jetons` : l'assistant, un import) ? Le moteur les lit d'abord ; le bloc plat serait ignoré (règle de
     *  `jetonsReglesAilleurs`, pratiques-gestion.js). La reprise ne se règle alors pas ici. */
    function jetonsReglesAilleurs(pratique) {
        return !!(pratique && ((pratique.configuration && pratique.configuration.jetons) || (pratique.config && pratique.config.jetons)));
    }

    /**
     * Offre ou retire la reprise, dans le bloc plat que la fiche lit et écrit. OFFRIR : un bloc déjà réglé (il porte un
     * nombre, l'ancien unique ou les deux séparés : `_blocRegle`) est rallumé tel quel ; sinon, le bloc de départ (`blocRepriseDeclaree`). RETIRER : le bloc est éteint, ses
     * valeurs gardées, comme quand la fiche décoche « Activer ». Rien d'autre ne bouge : aucun résultat, aucune reprise déjà
     * faite (elles se lisent sur les évaluations, pas ici). Pure.
     */
    function poserReprise(pratique, offerte) {
        const p = _copie(pratique);
        const bloc = (p.jetons && typeof p.jetons === 'object') ? p.jetons : null;
        if (offerte) p.jetons = _blocRegle(bloc) ? Object.assign({}, bloc, { actif: true }) : blocRepriseDeclaree();
        else p.jetons = Object.assign({}, bloc || {}, { actif: false });
        return p;
    }

    /* ---------- LES JETONS, RÉGLÉS DANS « CONSTRUIRE UNE NOTE » (31 déc. 2026) ----------
       Le même bloc plat que la fiche. `config` est ce que le moteur en résout (`configJetonsResolueDeLaPratique`). */

    /** Ce que les champs montrent : `delai` et `nombre` en texte ('' : aucun délai ; '' : reprises sans compter). */
    function jetonsAuBrouillon(config, reprise) {
        const actif = !!(config && config.actif);
        const max = actif && config.reprise ? config.reprise.nombre : null;
        return {
            delai: actif && config.delai.nombre > 0 ? String(config.delai.nombre) : '',
            duree: actif && config.delai.nombre > 0 ? String(config.delai.dureeJours) : '',   // aucune durée proposée (31 déc. 2026)
            surReprise: !!(config && config.delai && config.delai.surReprise === true),
            reprise: !!reprise,
            nombre: reprise && Number.isFinite(max) ? String(max) : ''
        };
    }

    const _entierDe = (v, min, max) => { const t = String(v == null ? '' : v).trim(); return /^\d+$/.test(t) && Number(t) >= min && Number(t) <= max; };
    const _vide = (v) => !String(v == null ? '' : v).trim();

    /** Ce qui empêche d'enregistrer les jetons, ou null. De 0 à 20, comme dans la fiche. */
    function refusDesJetons(j) {
        if (!_vide(j.delai) && !_entierDe(j.delai, 0, 20)) return { refus: 'nombreDeJetons' };
        if (Number(j.delai) > 0 && !_entierDe(j.duree, 1, 60)) return { refus: 'dureeDuDelai' };
        if (j.reprise && !_vide(j.nombre) && !_entierDe(j.nombre, 0, 20)) return { refus: 'nombreDeJetons' };
        return null;
    }

    /** Ce que `j` demande, et si c'est autre chose que ce que la pratique dit déjà. */
    function _jetonsVoulus(j, config) {
        const offerte = j.offerte === true;   // ce que la pratique offre aujourd'hui
        const avant = jetonsAuBrouillon(config, offerte);
        const veut = j.reprise === undefined ? offerte : !!j.reprise;
        const nombre = String(j.nombre === undefined ? avant.nombre : j.nombre).trim();
        const delai = Number(j.delai) || 0;
        const duree = delai ? Number(j.duree) : Number(avant.duree);
        const surReprise = j.surReprise === undefined ? avant.surReprise : j.surReprise === true;
        const change = surReprise !== avant.surReprise || veut !== offerte || delai !== Number(avant.delai) || duree !== Number(avant.duree) || (veut && nombre !== avant.nombre);
        return { veut, nombre, delai, duree, surReprise, change };
    }

    /**
     * Pose les jetons. Rien n'a changé : la pratique reçue, telle quelle (un ancien bloc n'est pas récrit sans geste). Aucun jeton : le
     * bloc est éteint, ses valeurs gardées (`poserReprise`). Un délai seul éteint la reprise ciblée, qui rendrait la pratique hybride.
     * `j.reprise` absent (« Par standards » ne règle que le délai) : ce que la pratique dit déjà des reprises reste.
     */
    function poserJetons(pratique, j, config) {
        const { veut, nombre, delai, duree, surReprise, change } = _jetonsVoulus(j, config);
        if (!change) return pratique;
        if (!delai && !veut) return poserReprise(pratique, false);
        const p = _copie(pratique);
        const bloc = _blocRegle(p.jetons) ? p.jetons : blocRepriseDeclaree();
        delete bloc.nombre;
        p.jetons = Object.assign(bloc, {
            actif: true, nombreDelai: delai, delaiDuree: delai ? duree : bloc.delaiDuree, delaiSurReprise: surReprise,
            nombreReprise: !veut ? 0 : (_vide(nombre) ? null : Number(nombre)),
            cibleeActif: veut && bloc.cibleeActif === true
        });
        return p;
    }

    /** Le nombre de productions retenues, tel qu'il est écrit dans son champ : un entier, 1 à 99. Un champ vide n'en est pas un. */
    function nombreRetenuValide(v) {
        const t = String(v == null ? '' : v).trim();
        return /^\d+$/.test(t) && Number(t) >= 1 && Number(t) <= 99;
    }

    /**
     * La pratique hybride : la pratique née du modèle (`pratiqueDepuisModele`), avec la sélection choisie (`tous`, `recents`
     * ou `meilleurs`, et le nombre retenu) et, si une reprise est offerte, la reprise déclarée. Sans reprise, le refus de
     * jetons du modèle (`jetons: { actif: false }`) reste tel quel. Pure : rend une pratique neuve.
     * @param {Object} pratique - `pratiqueDepuisModele(...)`
     * @param {{reprise: boolean, methode: string, nombre: (number|string)}} choix
     */
    function pratiqueHybride(pratique, choix) {
        const c = choix || {};
        const regle = { methode: c.methode, nombre: c.methode === 'tous' ? undefined : c.nombre };
        const p = enPoints(pratique) ? poserRegleEnPoints(pratique, regle) : poserRegleStd(pratique, regle);
        return c.reprise ? poserReprise(p, true) : p;
    }

    /** Un objet en texte, ses clés en ordre : deux réglages écrits dans un autre ordre sont pareils. */
    function _stable(v) {
        if (Array.isArray(v)) return `[${v.map(_stable).join(',')}]`;
        if (!v || typeof v !== 'object') return JSON.stringify(v === undefined ? null : v);
        return `{${Object.keys(v).sort().map((k) => `${k}:${_stable(v[k])}`).join(',')}}`;
    }

    /**
     * Une pratique libre (qu'aucun groupe n'emploie) porte-t-elle exactement les réponses de la pratique qu'on allait créer ?
     * Elle est alors reprise telle quelle. Ne comptent pas : l'échelle qui serait née avec la neuve, ni les types et les
     * paliers, que la personne a réglés après coup et qu'aucune question ne demande.
     */
    function memesReponses(libre, neuve) {
        const vue = (p) => {
            const c = Object.assign({}, p.configuration);
            ['typesTravaux', 'forfaits'].concat(neuve.configuration.echelleId ? [] : ['echelleId']).forEach((k) => delete c[k]);
            return _stable([p.type, c, p.jetons]);
        };
        return !!(libre && libre.configuration) && vue(libre) === vue(neuve);
    }

    /* ============================== LA PRATIQUE SE RÈGLE (principe de Grégoire, 9 nov. 2026, 19 h 39) ==============================
       « Ma pratique ne doit pas être codée en dur. […] Dans Excel, un utilisateur peut mettre les valeurs qu'il veut. »
       La vue simple convertit la notation DE L'UTILISATEUR en note : ses niveaux (nom, lettre, valeur, ordre), ses types,
       ses paliers. Le BROUILLON est ce que l'écran « Pratique » montre et modifie ; rien n'est écrit avant « Enregistrer ». */

    function _valeurDuNiveau(n) {
        const v = (n && n.valeurCalcul != null && n.valeurCalcul !== '') ? Number(n.valeurCalcul) : NaN;
        return isNaN(v) ? '' : v;
    }

    /** Le brouillon d'une pratique : sa règle, et ses niveaux (standards) ou ses types et paliers (spécifications). */
    function brouillonDeLaPratique(pratique, echelle) {
        const c = (pratique && pratique.configuration) || {};
        const regle = regleStd(pratique);
        return {
            pratiqueId: pratique ? pratique.id : null,
            methode: regle.methode, nombre: regle.nombre || 1,
            // `origine` : la lettre que le niveau porte dans l'échelle enregistrée (null pour un niveau ajouté ici).
            niveaux: ((echelle && echelle.niveaux) || []).map((n) => ({ origine: String(n.code), code: String(n.code), nom: n.nom || '', valeur: _valeurDuNiveau(n) })),
            types: (c.typesTravaux || []).map((t) => ({ id: t.id, nom: t.nom || '' })),
            paliers: (c.forfaits || []).map((f) => ({ id: f.id, lettre: f.lettre || '', note: f.note, travaux: Object.assign({}, f.travaux || {}) })),
            // Les identifiants déjà portés : un type ou un palier ajouté après un retrait ne reprend JAMAIS l'identifiant du
            // retiré (il hériterait de ses champs que l'écran ne montre pas, et de ses productions).
            idsTypes: (c.typesTravaux || []).map((t) => t.id),
            idsPaliers: (c.forfaits || []).map((f) => f.id)
        };
    }

    function _deplacer(liste, index, pas) {
        const cible = index + pas;
        if (index < 0 || index >= liste.length || cible < 0 || cible >= liste.length) return liste;
        const copie = liste.slice();
        copie.splice(cible, 0, copie.splice(index, 1)[0]);
        return copie;
    }

    function _idSuivant(ids) {
        return (ids || []).reduce((max, id) => Math.max(max, parseInt(id, 10) || 0), 0) + 1;
    }

    const MIN_NIVEAUX = 2;
    const MIN_TYPES = 1;
    const MIN_PALIERS = 1;

    /** Les gestes du brouillon. Chacun rend un brouillon neuf (l'ancien n'est pas muté), ou `{ refus }` avec sa raison. */
    const gestes = {
        niveauAjouter: (b) => Object.assign({}, b, { niveaux: b.niveaux.concat([{ origine: null, code: '', nom: '', valeur: '' }]) }),
        niveauDeplacer: (b, index, pas) => Object.assign({}, b, { niveaux: _deplacer(b.niveaux, index, pas) }),
        /** @param {function(string): number} compterResultats - le nombre de résultats du tableau qui portent cette lettre */
        niveauRetirer: (b, index, compterResultats) => {
            const niveau = b.niveaux[index];
            if (!niveau) return b;
            if (b.niveaux.length <= MIN_NIVEAUX) return { refus: 'minimumNiveaux' };
            const n = niveau.origine ? compterResultats(niveau.origine) : 0;
            if (n > 0) return { refus: 'niveauUtilise', n, nom: niveau.nom || niveau.code };
            return Object.assign({}, b, { niveaux: b.niveaux.filter((_, i) => i !== index) });
        },
        typeAjouter: (b) => { const id = _idSuivant(b.idsTypes); return Object.assign({}, b, { types: b.types.concat([{ id, nom: '', neuf: true }]), idsTypes: (b.idsTypes || []).concat([id]) }); },
        /** @param {function(Object): number} compterProductions - le nombre de productions de ce type */
        typeRetirer: (b, index, compterProductions) => {
            const type = b.types[index];
            if (!type) return b;
            if (b.types.length <= MIN_TYPES) return { refus: 'minimumTypes' };
            const n = type.neuf ? 0 : compterProductions(type);
            if (n > 0) return { refus: 'typeUtilise', n, nom: type.nom };
            const paliers = b.paliers.map((p) => { const t = Object.assign({}, p.travaux); delete t[type.id]; return Object.assign({}, p, { travaux: t }); });
            return Object.assign({}, b, { types: b.types.filter((_, i) => i !== index), paliers });
        },
        palierAjouter: (b) => { const id = _idSuivant(b.idsPaliers); return Object.assign({}, b, { paliers: b.paliers.concat([{ id, lettre: '', note: '', travaux: {} }]), idsPaliers: (b.idsPaliers || []).concat([id]) }); },
        palierRetirer: (b, index) => {
            if (!b.paliers[index]) return b;
            if (b.paliers.length <= MIN_PALIERS) return { refus: 'minimumPaliers' };
            return Object.assign({}, b, { paliers: b.paliers.filter((_, i) => i !== index) });
        }
    };

    function _nombreEntre(v, min, max) {
        if (v === '' || v === null || v === undefined) return null;
        const n = Number(String(v).replace(',', '.'));
        return (isNaN(n) || n < min || n > max) ? null : n;
    }

    function _doublon(valeurs) {
        const vus = new Set();
        return valeurs.some((v) => { const k = String(v).trim().toLowerCase(); if (vus.has(k)) return true; vus.add(k); return false; });
    }

    /**
     * Ce qui empêche d'enregistrer les niveaux, ou null. Une lettre déjà inscrite dans des résultats ne se change pas :
     * les résultats la portent, ils ne seraient plus lus.
     * @param {function(string): number} compterResultats
     */
    function refusDesNiveaux(b, compterResultats) {
        const n = b.niveaux;
        if (n.length < MIN_NIVEAUX) return { refus: 'minimumNiveaux' };
        if (n.some((x) => !String(x.code).trim() || !String(x.nom).trim())) return { refus: 'niveauIncomplet' };
        if (n.some((x) => valeurDeNiveau(x.valeur) === null)) return { refus: 'valeurNiveau' };
        if (_doublon(n.map((x) => x.code))) return { refus: 'lettreEnDouble' };
        const change = n.find((x) => x.origine && String(x.code).trim() !== x.origine && compterResultats(x.origine) > 0);
        if (change) return { refus: 'lettreUtilisee', n: compterResultats(change.origine), nom: change.origine };
        return null;
    }

    /** La note d'un palier : un nombre, zéro ou plus, SANS PLAFOND — la règle des niveaux (décision de Cowork, 9 nov. 2026, 21 h 43). */
    function notePalier(v) { return _nombreEntre(v, 0, Infinity); }

    /** Ce qui empêche d'enregistrer les types et les paliers, ou null. */
    function refusDesSpecifications(b) {
        if (b.types.length < MIN_TYPES) return { refus: 'minimumTypes' };
        if (b.types.some((t) => !String(t.nom).trim())) return { refus: 'typeSansNom' };
        if (_doublon(b.types.map((t) => t.nom))) return { refus: 'typeEnDouble' };
        if (b.paliers.length < MIN_PALIERS) return { refus: 'minimumPaliers' };
        if (b.paliers.some((p) => !String(p.lettre).trim())) return { refus: 'palierSansNom' };
        if (b.paliers.some((p) => notePalier(p.note) === null)) return { refus: 'notePalier' };
        // Un palier sans exigence est le PLANCHER : le calcul le donne à qui n'atteint rien d'autre. Deux planchers, ou un
        // plancher qui n'est pas la note la plus basse, donneraient la note haute à qui n'a rien d'acceptable.
        const ids = b.types.map((t) => String(t.id));
        const sansExigence = (p) => !ids.some((id) => _nombreEntre((p.travaux || {})[id], 0, 99) > 0);
        const planchers = b.paliers.filter(sansExigence);
        if (planchers.length > 1) return { refus: 'deuxPlanchers' };
        const notes = b.paliers.map((p) => notePalier(p.note));
        if (planchers.length === 1 && notePalier(planchers[0].note) > Math.min.apply(null, notes)) return { refus: 'plancherTropHaut', nom: String(planchers[0].lettre).trim() };
        return null;
    }

    /** La valeur d'un niveau : un nombre, zéro ou plus, SANS PLAFOND (décision de Grégoire, 9 nov. 2026, 20 h 55 : un niveau peut valoir plus de 100). */
    function valeurDeNiveau(v) { return _nombreEntre(v, 0, Infinity); }

    /**
     * Les niveaux d'une échelle, tels que le brouillon les règle : la lettre, le nom, la valeur, l'ordre.
     * LES SEUILS NE BOUGENT PAS (décision de Grégoire, 9 nov. 2026, 20 h 49). La valeur dit ce que le niveau pèse dans la
     * note ; le seuil (`min`, `max`) dit à partir de quel pourcentage une copie évaluée avec une grille le reçoit : ce sont
     * deux idées. Un niveau gardé conserve donc ses seuils, sa couleur et sa description, quelle que soit sa valeur.
     * Un niveau AJOUTÉ ici n'a pas de seuils : la conversion d'un pourcentage en niveau (`niveauDuPourcentage`,
     * evaluation-calcul.js) écarte un niveau sans seuils — il se saisit au tableau, et ne sert à une évaluation avec grille
     * que le jour où ses seuils sont donnés en vue étendue. Il n'a pas non plus de couleur à lui (couleur neutre au tableau).
     */
    function niveauxRegles(anciens, brouillon) {
        const parLettre = new Map((anciens || []).map((n) => [String(n.code), n]));
        return brouillon.map((x) => Object.assign({}, (x.origine && parLettre.get(x.origine)) || {},
            { code: String(x.code).trim(), nom: String(x.nom).trim(), valeurCalcul: valeurDeNiveau(x.valeur) }));
    }

    /* ---------- le geste de mise à jour (voulu par Grégoire, 9 nov. 2026, 20 h 49) ----------
       Comme dans un tableur, changer une valeur doit pouvoir faire suivre les notes. Le geste ne touche QUE les résultats
       saisis au tableau (sans grille) des groupes qui ont cette pratique ; il n'écrit que la valeur (`noteFinale`) : le niveau
       inscrit reste, aucun résultat n'est créé ni effacé, aucune copie évaluée avec une grille n'est touchée. */

    /**
     * Les résultats saisis avec une ancienne valeur.
     * @param {Array} evaluations - le stock du trimestre
     * @param {{idsEchelle: string[], niveaux: Array, groupes: string[], cours: string[], colonnesAEchellePropre: string[]}} c -
     *        l'échelle de la pratique (et celles dont elle est la copie), ses niveaux d'aujourd'hui, les groupes qui ont
     *        cette pratique et leurs cours, et les productions qui ont LEUR échelle (leurs résultats ne suivent pas celle de
     *        la pratique, même si elles portent le même identifiant d'origine)
     * @returns {Array<{id: string, niveau: string, avant: number, apres: number}>}
     */
    function resultatsAMettreAJour(evaluations, c) {
        const valeurs = new Map((c.niveaux || []).map((n) => [String(n.code), Number(n.valeurCalcul)]));
        const duGroupe = (e) => (e.groupeCoursId ? c.groupes.indexOf(e.groupeCoursId) >= 0 : c.cours.indexOf(e.coursId) >= 0);
        const propres = c.colonnesAEchellePropre || [];
        return (evaluations || []).filter((e) => e && e.sansGrille === true && !e.remplaceeParId && typeof e.noteFinale === 'number'
            && c.idsEchelle.indexOf(e.echelleId) >= 0 && propres.indexOf(e.productionId) < 0 && duGroupe(e)
            && valeurs.has(String(e.niveauFinal)) && valeurs.get(String(e.niveauFinal)) !== e.noteFinale)
            .map((e) => ({ id: e.id, niveau: String(e.niveauFinal), avant: e.noteFinale, apres: valeurs.get(String(e.niveauFinal)) }));
    }

    /** Écrit la valeur d'aujourd'hui dans ces résultats, et rien d'autre. Un résultat qui a changé depuis le compte (sa valeur, ou son niveau) n'est pas touché. */
    function appliquerMiseAJour(evaluations, lot) {
        const parId = new Map((lot || []).map((x) => [x.id, x]));
        return (evaluations || []).map((e) => {
            const x = e && parId.get(e.id);
            return (x && e.sansGrille === true && e.noteFinale === x.avant && String(e.niveauFinal) === x.niveau) ? Object.assign({}, e, { noteFinale: x.apres }) : e;
        });
    }

    /* ---------- les colonnes du tableau ---------- */

    /** Une colonne renommée, redatée, retypée : ces trois champs et la date de modification ; le reste de la production ne bouge pas. */
    function colonneModifiee(production, { titre, date, type, maintenant }) {
        const p = Object.assign({}, production, { titre: String(titre || '').trim(), dateModification: maintenant });
        if (date !== undefined) p.dateEcheance = date || '';   // `undefined` : la date ne se règle pas ici (échéances par groupe)
        if (type !== undefined && type !== null && type !== '') p.type = type;   // `undefined` : le type n'a pas été changé
        return p;
    }

    /** La marque « compte dans la note » : le champ de la vue étendue (`configuration.productionsExclues`, une liste d'exclusions). */
    function poserCompte(pratique, productionId, compte) {
        const p = _copie(pratique);
        const exclues = new Set(Array.isArray(p.configuration.productionsExclues) ? p.configuration.productionsExclues : []);
        if (compte) exclues.delete(productionId); else exclues.add(productionId);
        if (exclues.size) p.configuration.productionsExclues = Array.from(exclues); else delete p.configuration.productionsExclues;
        return p;
    }

    /** Le nom de l'échelle née avec une pratique de la vue simple. PROPOSÉ (ni « IDME », ni « de départ »). */
    const NOM_ECHELLE = 'Mes niveaux';
    // 27 nov. 2026 (fiche 5 du lot « Suivi ») : l'échelle de départ (echelles.js) et ses deux seuils d'office.
    const ID_ECHELLE_DE_DEPART = 'ECHELLE_IDME_DEPART';
    const SEUILS_DE_L_ECHELLE_DE_DEPART = Object.freeze({ seuilSuffisance: 'D', seuilMaitrise: 'M' });

    /**
     * L'échelle de la pratique, réglée. Elle APPARTIENT à la pratique (`pratiqueId`) : née avec elle en vue simple, ou
     * copiée ici à la première modification quand la pratique lisait une échelle du trimestre (que d'autres pratiques,
     * des productions ou des grilles peuvent lire aussi : elle n'est jamais modifiée).
     * @returns {{echelle: Object, copiee: boolean}}
     */
    function echelleReglee(echelle, pratique, niveauxDuBrouillon, { idNeuf, maintenant, lueAilleurs, naissance }) {
        // À ELLE SEULE : née avec cette pratique ET lue par personne d'autre (`lueAilleurs` : une autre pratique — une
        // copie faite en vue étendue garde le même identifiant d'échelle —, ou une production). Sinon, on copie.
        const propre = !!echelle && echelle.pratiqueId === pratique.id && !lueAilleurs;
        // `origines` : les échelles d'où celle-ci a été COPIÉE AU RÉGLAGE, de la plus ancienne à la plus récente. Les résultats
        // de la pratique saisis avant la copie portent encore leur identifiant : c'est par elles que le tableau pose le signe
        // « ≠ », que le retrait d'un niveau utilisé reste refusé et que « Mettre à jour » les retrouve. À la NAISSANCE d'une
        // pratique, aucune origine : aucun résultat ne peut la précéder, et l'échelle de départ est celle d'autres colonnes.
        const origines = (naissance || !echelle) ? [] : (Array.isArray(echelle.origines) ? echelle.origines : []).concat([echelle.id]);
        const niveaux = niveauxRegles(echelle ? echelle.niveaux : [], niveauxDuBrouillon);
        const base = propre ? _copie(echelle) : Object.assign({ id: idNeuf, nom: NOM_ECHELLE, pratiqueId: pratique.id, origines, dansBibliotheque: true, verrouille: false, dateCreation: maintenant },
            _seuilsDeLaCopie(echelle, niveaux, naissance));
        base.niveaux = niveaux;
        base.dateModification = maintenant;
        return { echelle: base, copiee: !propre };
    }

    /**
     * Ce qu'une copie garde des deux seuils et de l'origine (fiche 5 du lot « Suivi », 27 nov. 2026 ; tranché par Cowork).
     * Née d'une échelle de départ, elle porte la marque d'origine et ses deux seuils : ceux de l'échelle de départ, ou D et
     * M quand elle, semée avant ce jour, n'en a pas (comme une échelle de départ neuve, `echelles.js`). Copiée au réglage,
     * elle garde les seuils de l'échelle copiée dont le niveau existe encore, et sa marque. Un seuil dont le niveau a
     * disparu n'est pas gardé.
     */
    function _seuilsDeLaCopie(echelle, niveaux, naissance) {
        const nee = !!naissance && !!echelle && echelle.id === ID_ECHELLE_DE_DEPART;
        const avecSeuils = !!echelle && !!(echelle.seuilSuffisance || echelle.seuilMaitrise);
        const source = avecSeuils ? echelle : (nee ? SEUILS_DE_L_ECHELLE_DE_DEPART : {});
        const codes = new Set(niveaux.map((n) => String(n.code)));
        const r = {};
        ['seuilSuffisance', 'seuilMaitrise'].forEach((champ) => { if (source[champ] && codes.has(String(source[champ]))) r[champ] = source[champ]; });
        const origine = nee ? ID_ECHELLE_DE_DEPART : (echelle && echelle.origine);
        if (origine) r.origine = origine;
        return r;
    }

    /** L'échelle a-t-elle changé ? (une règle changée sans toucher aux niveaux ne copie ni n'écrit aucune échelle) */
    function niveauxChanges(echelle, niveauxDuBrouillon) {
        const avant = ((echelle && echelle.niveaux) || []).map((n) => [String(n.code), n.nom || '', _valeurDuNiveau(n)]);
        const apres = niveauxDuBrouillon.map((x) => [String(x.code).trim(), String(x.nom).trim(), valeurDeNiveau(x.valeur)]);
        return JSON.stringify(avant) !== JSON.stringify(apres);
    }

    /** Pose les types et les paliers du brouillon. Un palier sans aucune exigence est le palier plancher (lecture du calcul). */
    function poserSpecifications(pratique, brouillon) {
        const p = _copie(pratique);
        const avant = new Map((p.configuration.typesTravaux || []).map((t) => [String(t.id), t]));
        p.configuration.typesTravaux = brouillon.types.map((t) => Object.assign({}, avant.get(String(t.id)) || {}, { id: t.id, nom: String(t.nom).trim() }));
        const ids = new Set(brouillon.types.map((t) => String(t.id)));
        const forfaits = new Map((p.configuration.forfaits || []).map((f) => [String(f.id), f]));
        p.configuration.forfaits = brouillon.paliers.map((x) => {
            const travaux = {};
            Object.keys(x.travaux || {}).forEach((id) => { const n = _nombreEntre(x.travaux[id], 0, 99); if (ids.has(String(id)) && n) travaux[id] = Math.round(n); });
            return Object.assign({}, forfaits.get(String(x.id)) || {}, { id: x.id, lettre: String(x.lettre).trim(), note: notePalier(x.note), travaux });
        }).sort((a, b) => b.note - a.note);
        return p;
    }

    /* ============================== « PAR STANDARDS », À L'ESSAI (21 nov. 2026) ==============================
       Mandat du 21 nov. (décision de Grégoire, 14 h 19 : « il faut que la vue simple soit fonctionnelle avant la release »).
       En vue simple, une cible n'a qu'une étiquette : ni énoncé, ni critère, ni « terminale » ; les poids sont égaux d'office.
       Tout ce que la vue étendue y ajoute (énoncés, critères, poids réglés, cibles terminales) est GARDÉ tel quel. */

    const LONGUEUR_ETIQUETTE = 80;

    /** Les étiquettes écrites, une par ligne : les lignes vides ne comptent pas, les espaces autour sont retirés. */
    function etiquettesDepuisLignes(texte) {
        return String(texte || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => l.slice(0, LONGUEUR_ETIQUETTE));
    }

    /** Ce qui empêche d'enregistrer des étiquettes : aucune cible ; une étiquette vide ; deux pareilles (sans casse). */
    function refusDesCibles(etiquettes) {
        const liste = etiquettes || [];
        if (!liste.length) return { refus: 'aucuneCible' };
        if (liste.some((e) => !String(e).trim())) return { refus: 'cibleSansEtiquette' };
        if (_doublon(liste)) return { refus: 'cibleEnDouble' };
        return null;
    }

    /**
     * Le poids d'une cible neuve : la règle de l'assistant (`EditeurCibles`, « égaux d'office ») — le poids commun si toutes
     * les cibles ont le même, sinon 1. Des poids égaux n'ont rien à recalculer : la part de chaque cible (son poids sur le
     * total) suit leur nombre. Des poids réglés en vue étendue (inégaux) ne sont jamais touchés.
     */
    function poidsDUneCibleNeuve(poids) {
        const p = (poids || []).map(Number);
        return (p.length && p.every((x) => x > 0 && x === p[0])) ? p[0] : 1;
    }

    /** Une cible née en vue simple : une étiquette, le poids donné ; ni énoncé, ni critère, ni « terminale ». */
    function cibleSimple(id, etiquette, poids) {
        return { id: String(id), etiquette: String(etiquette || '').trim(), enonce: '', criteres: [], poids, terminale: false };
    }

    /** Les cibles d'une pratique neuve : une par étiquette, poids égaux (1). */
    function ciblesNeuves(etiquettes, idNeuf) {
        return (etiquettes || []).map((e) => cibleSimple(idNeuf(), e, 1));
    }

    /** Les critères d'une cible au brouillon : identité, texte, « essentiel » (la forme de la vue étendue, sans plus). */
    function _criteresAuBrouillon(criteres) {
        return (criteres || []).filter((k) => k && k.id).map((k) => ({ id: String(k.id), texte: String(k.texte == null ? '' : k.texte), essentiel: k.essentiel === true }));
    }

    /** Un poids tel que le champ le montre. Laissé tel quel, il ne change pas la cible (`ciblesReglees`). */
    const _poidsMontre = (v) => (v == null || v === '' ? '' : window.formaterNombre(v));

    /** Le brouillon des cibles : l'identité, l'étiquette et les critères de chacune, dans l'ordre. */
    function brouillonDesCibles(cibles) {
        return { cibles: (cibles || []).filter((c) => c && c.id).map((c) => ({ id: String(c.id), etiquette: c.etiquette || '', enonce: c.enonce || '', poids: _poidsMontre(c.poids), terminale: c.terminale === true, criteres: _criteresAuBrouillon(c.criteres) })) };
    }

    /** Un brouillon neuf où la cible `index` a reçu `change(critères)` ; une cible absente laisse le brouillon tel quel. */
    function _avecCriteres(b, index, change) {
        if (!b.cibles[index]) return b;
        return Object.assign({}, b, { cibles: b.cibles.map((c, i) => (i === index ? Object.assign({}, c, { criteres: change(c.criteres || []) }) : c)) });
    }

    /** Les gestes du brouillon des cibles (un brouillon neuf ; l'ancien n'est pas muté). Le retrait ne refuse rien ici :
     *  une cible qui porte des inscriptions pose la question à l'enregistrement, comme dans l'assistant. Retirer un critère
     *  ne pose aucune question : chaque inscription garde le texte des critères qu'elle a jugés (`etatDesCriteres`). */
    const gestesCibles = {
        ajouter: (b, id) => Object.assign({}, b, { cibles: b.cibles.concat([{ id: String(id), etiquette: '', enonce: '', poids: '', terminale: false, criteres: [], neuve: true }]) }),
        retirer: (b, index) => (b.cibles[index] ? Object.assign({}, b, { cibles: b.cibles.filter((_, i) => i !== index) }) : b),
        critereAjouter: (b, index, id) => _avecCriteres(b, index, (ks) => ks.concat([{ id: String(id), texte: '', essentiel: false }])),
        critereRetirer: (b, index, rang) => _avecCriteres(b, index, (ks) => ks.filter((_, j) => j !== rang))
    };

    /** Les critères à écrire : le texte rogné ; une ligne vide n'est pas un critère (règle de `normaliserCible`). */
    function _criteresAEcrire(criteres) {
        return _criteresAuBrouillon(criteres).map((k) => Object.assign(k, { texte: k.texte.trim() })).filter((k) => k.texte);
    }

    /**
     * Les cibles à écrire. Une cible gardée est l'ANCIENNE, entière (énoncé, poids, « terminale » de la vue étendue), avec
     * l'étiquette et les critères du brouillon (qui les a reçus de l'ancienne, identités comprises) ; une cible neuve prend
     * le poids de l'assistant, calculé sur les cibles gardées. Un brouillon sans critères (`criteres` absent) garde ceux de
     * l'ancienne.
     */
    function ciblesReglees(anciennes, brouillon) {
        const parId = new Map((anciennes || []).filter((c) => c && c.id).map((c) => [String(c.id), c]));
        const gardees = brouillon.cibles.filter((x) => parId.has(x.id)).map((x) => parId.get(x.id).poids);
        const poidsNeuf = poidsDUneCibleNeuve(gardees);
        return brouillon.cibles.map((x) => {
            const ancienne = parId.get(x.id);
            const criteres = Array.isArray(x.criteres) ? _criteresAEcrire(x.criteres) : (ancienne ? ancienne.criteres : []);
            const poids = ancienne && x.poids === _poidsMontre(ancienne.poids) ? ancienne.poids : poidsLu(x.poids);
            const regle = Object.assign({ criteres }, x.enonce === undefined ? {} : { enonce: String(x.enonce).trim() }, poids > 0 ? { poids } : {}, x.terminale === undefined ? {} : { terminale: x.terminale === true });
            return ancienne
                ? Object.assign({}, ancienne, { etiquette: String(x.etiquette).trim() }, regle)
                : Object.assign(cibleSimple(x.id, x.etiquette, poidsNeuf), regle);
        });
    }

    /** Un poids écrit, à la virgule ou au point ; NaN sans nombre. */
    function poidsLu(v) {
        const t = String(v == null ? '' : v).trim().replace(',', '.');
        return t ? Number(t) : NaN;
    }

    /** Un poids écrit doit être plus grand que zéro ; une cible neuve peut laisser le sien vide (elle prend celui des autres). */
    function refusDesPoids(cibles) {
        return cibles.some((c) => (String(c.poids == null ? '' : c.poids).trim() || !c.neuve) && !(poidsLu(c.poids) > 0)) ? { refus: 'poidsDeCible' } : null;
    }

    /** Les poids sont-ils égaux ? (sinon, ils ont été réglés en vue étendue : la vue simple le dit et n'y touche pas) */
    function poidsEgaux(cibles) {
        const p = (cibles || []).map((c) => Number(c && c.poids));
        return p.length > 0 && p.every((x) => x === p[0]);
    }

    /* ============================== LA RÈGLE « NE NOMME RIEN QUI N'EXISTE PAS » ============================== */

    /** Le matériel que l'application sème d'elle-même dans un trimestre (import-export.js, `IDS_MATERIEL_SEME`). */
    const IDS_GRILLES_SEMEES = Object.freeze(['GRILLE_GENERIQUE']);

    /**
     * Une grille existe-t-elle dans les données de l'utilisateur ? La règle lit les données, pas qui les a créées.
     * SUPPOSÉ : la grille de départ que l'application sème d'elle-même n'est pas « une grille de l'utilisateur » ; sans
     * quoi un novice, qui n'en a jamais vu, lirait le mot « critères ».
     */
    function aUneGrille(grilles) {
        return (grilles || []).some((g) => g && g.id && g.dansBibliotheque !== false && IDS_GRILLES_SEMEES.indexOf(g.id) < 0);
    }

    window.VueSimpleDonnees = {
        CLE_CHOIX, CLE_MARQUE, ECRANS, FAMILLES, REGLES_STD, GROUPE_SIMPLE, RAISONS,
        applicationVide, accueilAllege,
        analyserListeCollee, refusParCause, CLES_DE_RESULTATS, PREFIXES_DU_GROUPE, elevesDuGroupe, porteursDeResultats, nomCoursParDefaut, coursDuNom, numeroDuProchainGroupe, elevesDEssai,
        trimestreDeLaDate, trimestresOfferts, ficheEleve, groupeCoursLeger, productionLegere,
        pratiqueDepuisModele, regleStd, poserRegleStd, familleDeLaPratique, enPoints, pratiqueEnPoints, poserRegleEnPoints, poserInscription, ecrireInscription, estDeLaPratique, aDesResultats, cumulativeSansPoints, repriseCompte, poserRepriseCompte, totalDesPoints,
        blocRepriseDeclaree, jetonsReglesAilleurs, poserReprise, jetonsAuBrouillon, refusDesJetons, poserJetons, nombreRetenuValide, pratiqueHybride, memesReponses,
        etiquettesDepuisLignes, refusDesCibles, poidsDUneCibleNeuve, cibleSimple, ciblesNeuves, brouillonDesCibles, gestesCibles, ciblesReglees, poidsEgaux, poidsLu, refusDesPoids,
        brouillonDeLaPratique, gestes, refusDesNiveaux, refusDesSpecifications, niveauxRegles, echelleReglee, niveauxChanges, poserSpecifications, NOM_ECHELLE,
        resultatsAMettreAJour, appliquerMiseAJour, colonneModifiee, poserCompte,
        aUneGrille, rangDeProduction
    };
})();
