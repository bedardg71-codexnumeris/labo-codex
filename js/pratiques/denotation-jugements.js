/**
 * DÉNOTATION (DEN) — couche 2 : modèle de données du jugement saisi (#318, lot DEN-0).
 *
 * Module PROPRIÉTAIRE (SSOT, voir docs/DATA-OWNERSHIP.md) de la collection
 * `jugementsDenotation`. Une pratique DEN ne CALCULE pas la note depuis les
 * artefacts : l'enseignant la SAISIT (jugement certificatif), elle est GARDÉE
 * par la confirmation que chaque cible d'apprentissage est atteinte (garde-fou
 * d'équité Dyer, natif), et ANCRÉE par une suggestion statistique optionnelle.
 *
 * Responsabilités :
 *  - reconnaissance d'une pratique DEN + validation du schéma de config « éliminée » (DEN-0) ;
 *  - lecture namespacée (window.cle) de la saisie d'un jugement (DEN-0) ;
 *  - écriture de la saisie (DEN-2) — SEUL point d'écriture de la collection.
 * Le CALCUL (lot DEN-1, pratique-configurable.js) ne fait que LIRE cette collection ;
 * l'écriture n'est déclenchée que par le geste de saisie de l'UI de profil (DEN-2).
 *
 * Garde-fous (cf. NOTE-COWORK-modele-DEN.md / SPEC_DEN_couche2.md) :
 *  - RREC : DEN abandonne la fonction de TRI mais garde la CERTIFICATION — le
 *    moteur produit TOUJOURS un chiffre (59 ou la note saisie), jamais « pas de note ».
 *  - SSOT / namespacing : `jugementsDenotation` est rangée par trimestre ET par groupe-cours (#1043,
 *    10 déc. 2026) ; aucune autre source de la note DEN.
 *
 * #1043 — OÙ VIT UN JUGEMENT (règle de Grégoire, 9 déc. 2026 : rien ne passe d'un trimestre à l'autre ni d'un cours
 * à l'autre). Mesuré le 8 oct. 2026 : `cle('jugementsDenotation')` rendait la clé NUE (absente du registre), donc
 * une seule liste pour tous les trimestres et tous les cours. Depuis le lot :
 *   · ÉCRITURE : `<trim>_jugementsDenotation_gc_<groupeCoursId>` (le groupe-cours actif, comme `etudiantsSuivis` et
 *     `datesVerrouillees` ; décision de Grégoire du 10 déc. 2026, « plus simple pour les distinguer ») ;
 *     `<trim>_jugementsDenotation` sans groupe-cours actif ;
 *   · LECTURE d'un couple (pratique, élève) : la clé du groupe-cours, puis celle du COURS
 *     (`<trim>_jugementsDenotation_c_<coursId>`, le stock écrit pendant la 1.272, plus jamais écrit), puis celle du
 *     trimestre, puis L'ANCIENNE clé nue ;
 *   · l'ancienne clé n'est JAMAIS écrite ni effacée (décision du 15 oct. 2026). Le repli se fait saisie par saisie.
 *     RÈGLE B (décision du 10 déc. 2026) : une saisie de l'ancienne liste n'est lue que dans le trimestre de sa date
 *     (`regleDuStockAncien`, trimestres.js). Elle ne passe donc plus d'un trimestre à l'autre ; entre deux groupes du
 *     même trimestre, elle reste lue tant que le groupe n'a rien écrit pour l'élève (on ne sait pas où elle a été saisie).
 * La forme d'une clé ne change pas : `{ [pratiqueId]: { [da]: saisie } }`.
 *  - Taxonomie : badge « PAN » conservé en UI, mais DEN = PRÉN académiquement.
 *
 * @module denotation-jugements
 */
(function () {
    'use strict';

    // Nom de la clé au registre des trimestres (`window.cle` → `<trim>_jugementsDenotation`) ; c'est aussi le nom de
    // l'ANCIENNE clé nue, lue en repli (#1043).
    const CLE_JUGEMENTS = 'jugementsDenotation';
    // #1043 : `<trim>_jugementsDenotation` + ce suffixe + l'id du groupe-cours ; nommé par la Réserve et par CorrectionDA.
    const SUFFIXE_GC = '_gc_';
    // Le stock de la 1.272 (clé par cours) : lu, plus jamais écrit.
    const SUFFIXE_COURS = '_c_';

    // Méthodes de suggestion statistique réutilisées de STD (mode/médiane/moyenne).
    const METHODES_SUGGESTION = ['mode', 'mediane', 'moyenne'];

    // Seul mode offert au premier lot ; 'reduite' viendra plus tard (décision DEN-A).
    const MODE_PREMIER_LOT = 'eliminee';

    /**
     * Reconnaît une config de pratique DEN (couche 2).
     * Accepte aussi bien une config normalisée (`construireConfigComplete` :
     * `type` + `calcul_note.methode`) qu'une config brute (`configuration.type`).
     *
     * @param {object} config - config de pratique (normalisée ou brute)
     * @returns {boolean} vrai si la pratique relève de la Dénotation
     */
    function estPratiqueDenotation(config) {
        if (!config) return false;
        const type = config.type || (config.configuration && config.configuration.type);
        const methode = config.calcul_note && config.calcul_note.methode;
        return type === 'denotation' || methode === 'jugement_global';
    }

    /**
     * Valide le schéma d'une config DEN « éliminée » (premier lot).
     * Exigences : type 'denotation', modeDEN 'eliminee', au moins une cible
     * (objectif) nommée — la trace explicite EXIGÉE par Dyer (jamais de « note
     * nue ») — et une méthode de suggestion connue.
     *
     * @param {object} config - config de pratique (normalisée ou brute)
     * @returns {boolean}
     */
    function estConfigDenotationValide(config) {
        if (!config) return false;
        const conf = config.configuration || config;
        if (conf.type !== 'denotation') return false;
        if (conf.modeDEN !== MODE_PREMIER_LOT) return false;
        if (!Array.isArray(conf.objectifs) || conf.objectifs.length === 0) return false;
        const suggestion = conf.suggestion || {};
        if (METHODES_SUGGESTION.indexOf(suggestion.methode) === -1) return false;
        return true;
    }

    /**
     * L'id du cours actif, ou null : `infoCours.id`, lu au stockage (l'id que la sauvegarde pose sur une évaluation,
     * et celui que compare le filtre de cours des lectures). `obtenirContexteCoursActif` (modes.js) n'est pas exposé
     * sur `window` : ne pas s'y fier ici (mesuré le 10 déc. 2026 sous Chromium).
     */
    function _coursActifId() {
        const infoCours = db.getSync('infoCours', null);
        return (infoCours && infoCours.id) ? String(infoCours.id) : null;
    }

    /** L'id du groupe-cours actif, ou null : `groupeCoursActif.id`, lu au stockage (patron de `cleEtudiantsSuivis`). */
    function _groupeCoursActifId() {
        const gc = db.getSync('groupeCoursActif', null);
        return (gc && gc.id) ? String(gc.id) : null;
    }

    /**
     * #1043 — la clé où S'ÉCRIVENT les jugements d'un groupe-cours du trimestre actif. Sans groupe-cours : la clé du
     * trimestre. SANS TRIMESTRE ACTIF (un espace où rien n'est encore créé), `cle()` rend le nom nu : tout se lit et
     * s'écrit là, comme avant le lot, sans suffixe. Il n'y a alors ni trimestre ni ancienne liste à protéger.
     * @param {string|null} [groupeCoursId] - absent : le groupe-cours actif
     */
    function cleDuGroupeCours(groupeCoursId) {
        const base = cle(CLE_JUGEMENTS);
        if (base === CLE_JUGEMENTS) return base;
        const id = (groupeCoursId === undefined) ? _groupeCoursActifId() : groupeCoursId;
        return id ? base + SUFFIXE_GC + id : base;
    }

    /**
     * #1043 — la clé du COURS, le stock écrit pendant la 1.272 : LECTURE SEULE depuis le rangement par groupe-cours.
     * @param {string|null} [coursId] - absent : le cours actif
     */
    function cleDuCours(coursId) {
        const base = cle(CLE_JUGEMENTS);
        if (base === CLE_JUGEMENTS) return base;
        const id = (coursId === undefined) ? _coursActifId() : coursId;
        return id ? base + SUFFIXE_COURS + id : base;
    }

    function _lireObjet(k) {
        const v = db.getSync(k, null);
        return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
    }

    /**
     * L'ANCIENNE clé nue, en lecture seule, réduite à ce que le trimestre actif a le droit d'en lire (règle B : la
     * date de la saisie tombe dans ce trimestre). Sans trimestre actif, `cle()` la rend déjà : rien de plus ancien.
     * @returns {object} `{ [pratiqueId]: { [da]: saisie } }`
     */
    function ancienneDuTrimestre() {
        if (cle(CLE_JUGEMENTS) === CLE_JUGEMENTS) return {};
        const ancienne = _lireObjet(CLE_JUGEMENTS);
        const estDuTrimestre = (typeof window.regleDuStockAncien === 'function') ? window.regleDuStockAncien() : () => true;
        const vue = {};
        Object.keys(ancienne).forEach((pratiqueId) => {
            const parDA = ancienne[pratiqueId];
            if (!parDA || typeof parDA !== 'object') return;
            Object.keys(parDA).forEach((da) => {
                if (!parDA[da] || !estDuTrimestre(parDA[da].date)) return;
                if (!vue[pratiqueId]) vue[pratiqueId] = {};
                vue[pratiqueId][da] = parDA[da];
            });
        });
        return vue;
    }

    /** Les sources d'une lecture, de la plus proche à la plus ancienne (groupe-cours, cours, trimestre, ancienne). Lecture seule. */
    function _sources() {
        const cles = [];
        [cleDuGroupeCours(), cleDuCours(), cle(CLE_JUGEMENTS)].forEach((k) => { if (cles.indexOf(k) === -1) cles.push(k); });
        const sources = cles.map(_lireObjet);
        sources.push(ancienneDuTrimestre());
        return sources;
    }

    /**
     * Les jugements DEN que LIT le groupe-cours actif : les siens, puis ceux du cours (stock de la 1.272), puis ceux du
     * trimestre, puis l'ancienne liste (règle B), saisie par saisie (la plus proche gagne). Lecture seule.
     * @returns {object} `{ [pratiqueId]: { [da]: saisie } }` (objet vide si rien)
     */
    function lireTousLesJugements() {
        const vue = {};
        _sources().reverse().forEach((source) => {
            Object.keys(source).forEach((pratiqueId) => {
                const parDA = source[pratiqueId];
                if (!parDA || typeof parDA !== 'object') return;
                vue[pratiqueId] = Object.assign(vue[pratiqueId] || {}, parDA);
            });
        });
        return vue;
    }

    /**
     * Lit le jugement saisi pour un couple (pratique, étudiant) dans le groupe-cours actif. Lecture seule.
     *
     * @param {string} pratiqueId - identifiant de la pratique DEN
     * @param {string} da - DA de l'étudiant
     * @returns {object|null} `{ ciblesAtteintes, noteFinale, justification, date }`
     *   ou `null` si aucune saisie (→ le moteur DEN-1 traitera ce cas en « non
     *   encore jugé », pas en zéro)
     */
    function lireJugementDenotation(pratiqueId, da) {
        if (!pratiqueId || !da) return null;
        const sources = _sources();
        for (let i = 0; i < sources.length; i++) {
            const parPratique = sources[i][pratiqueId];
            if (parPratique && parPratique[da]) return parPratique[da];
        }
        return null;
    }

    /**
     * #1043 — TOUTES les saisies d'une pratique que porte le trimestre actif, groupe par groupe (et cours par cours
     * pour le stock de la 1.272), plus ce que le trimestre lit de l'ancienne liste. Une pratique appartient au
     * trimestre, pas à un groupe : l'éditeur des cibles (une cible retirée est-elle cochée pour quelqu'un ?) les
     * regarde toutes. Lecture seule.
     * @returns {Array<{da:string, source:string, saisie:object}>} `source` : l'id du groupe-cours ou du cours,
     *   'trimestre' ou 'ancienne'
     */
    function saisiesDeLaPratique(pratiqueId) {
        if (!pratiqueId) return [];
        const base = cle(CLE_JUGEMENTS);
        const prefixes = [base + SUFFIXE_GC, base + SUFFIXE_COURS];
        const prefixeDe = (k) => prefixes.filter((p) => k.indexOf(p) === 0)[0];
        const cles = (typeof db.keysSync === 'function')
            ? db.keysSync().filter((k) => k === base || prefixeDe(k)).sort()
            : Array.from(new Set([cleDuGroupeCours(), cleDuCours(), base]));
        const saisies = [];
        const verser = (objet, source) => {
            const parDA = objet[pratiqueId];
            if (!parDA || typeof parDA !== 'object') return;
            Object.keys(parDA).forEach((da) => { if (parDA[da]) saisies.push({ da: da, source: source, saisie: parDA[da] }); });
        };
        cles.forEach((k) => verser(_lireObjet(k), k === base ? 'trimestre' : k.substring(prefixeDe(k).length)));
        verser(ancienneDuTrimestre(), 'ancienne');
        return saisies;
    }

    /**
     * Date du jour au format YYYY-MM-DD (horodatage de la saisie).
     */
    function _aujourdhui() {
        return new Date().toISOString().slice(0, 10);
    }

    /**
     * Écrit le jugement saisi pour un couple (pratique, étudiant), dans la clé du
     * GROUPE-COURS actif du trimestre actif (#1043). C'est le SEUL point d'écriture de la
     * collection (le calcul DEN-1 ne fait que lire). Appelé par l'UI de saisie du
     * profil (DEN-2). Dès qu'un trimestre est actif, l'ancienne clé nue n'est
     * plus jamais écrite (voir `cleDuGroupeCours` pour l'espace sans trimestre).
     *
     * @param {string} pratiqueId
     * @param {string} da
     * @param {object} saisie - `{ ciblesAtteintes, noteFinale, justification }`
     * @returns {boolean|null} vrai si écrit ; null si le trimestre est clos (#1140, le témoin l'a dit)
     */
    function ecrireJugementDenotation(pratiqueId, da, saisie) {
        if (!pratiqueId || !da) return false;
        const cleCible = cleDuGroupeCours();
        // #1140 (14 déc. 2026) : trimestre clos, refusé à voix haute ; `null` dit le refus à l'appelant.
        if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cleCible, 'Enregistrer le jugement')) return null;
        const tout = _lireObjet(cleCible);
        if (!tout[pratiqueId]) tout[pratiqueId] = {};
        tout[pratiqueId][da] = {
            ciblesAtteintes: (saisie && saisie.ciblesAtteintes) || {},
            noteFinale: (saisie && typeof saisie.noteFinale === 'number') ? saisie.noteFinale : null,
            justification: (saisie && typeof saisie.justification === 'string') ? saisie.justification : '',
            date: (saisie && saisie.date) || _aujourdhui()
        };
        db.setSync(cleCible, tout);
        if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(cleCible);   // lot F : geste hors témoin (ecrireJugementDenotation)
        return true;
    }

    // Export public (SSOT de jugementsDenotation).
    window.denotationJugements = {
        CLE: CLE_JUGEMENTS,
        SUFFIXE_GC: SUFFIXE_GC,
        SUFFIXE_COURS: SUFFIXE_COURS,
        cleDuGroupeCours: cleDuGroupeCours,
        cleDuCours: cleDuCours,
        ancienneDuTrimestre: ancienneDuTrimestre,
        saisiesDeLaPratique: saisiesDeLaPratique,
        METHODES_SUGGESTION: METHODES_SUGGESTION,
        estPratiqueDenotation: estPratiqueDenotation,
        estConfigDenotationValide: estConfigDenotationValide,
        lireTousLesJugements: lireTousLesJugements,
        lireJugementDenotation: lireJugementDenotation,
        ecrireJugementDenotation: ecrireJugementDenotation
    };
})();
