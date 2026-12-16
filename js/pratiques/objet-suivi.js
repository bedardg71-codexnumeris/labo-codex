/**
 * L'OBJET SUIVI — lot C des traces d'apprentissage, 1.278 (16 déc. 2026)
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-16-traces-lot-C-objet-suivi-1.278.md (§ 2 et § 3, C1).
 * Décisions de Grégoire : Q7 (14 déc., 9 h 14), QC1 à QC5 (14 déc.), QD1 à QD3 (16 déc.).
 *
 * CE QUE C'EST. Un seul lecteur pour « où en est cet·te étudiant·e sur ce qu'on suit ». Ce qu'on suit : les CRITÈRES du
 * cours (cumulative, hybride, spécifications, sommative) ou les CIBLES de la pratique (« Par standards »). Forces et défis
 * du profil, le pattern et le palier de la RàI, la cible d'intervention et le compte « en défi » des interventions lisent
 * tous ce lecteur. Il ne lit aucun stockage : on lui donne ce qu'on a lu (comme `CriteresDuCours`).
 *
 * LES RÈGLES (dites au rapport du lot) :
 *   1. Q7, LES TROIS ÉTATS. Force : le niveau retenu est au seuil de maîtrise de l'échelle, ou au-dessus. Défi : sous le
 *      seuil minimal de réussite. En progression : entre les deux. Une trace sans niveau ne pèse pas.
 *   2. QC1, LE NIVEAU RETENU D'UN CRITÈRE : celui de la copie LA PLUS RÉCENTE qui porte pour ce critère un code lisible
 *      dans SA PROPRE échelle (chaque copie a la sienne, #529). La zone se lit dans cette échelle-là. Un critère noté en
 *      points porte le niveau que ses points ont donné (`niveauSelectionne`, déduit quand l'échelle se résout).
 *   3. « PAR STANDARDS » : un objet par cible ; le niveau retenu est celui de la pratique, tel quel (`NoteCibles`, règle
 *      « meilleur » ou « récent »), situé dans l'échelle de la pratique.
 *   4. QC5, « SANS REPÈRE » : aucun niveau lu, échelle introuvable, code étranger à l'échelle, ou échelle sans ses seuils.
 *      Ni classement ni défi. Aucun repli sur un pourcentage.
 *   5. UN SEUL SEUIL SUR DEUX (§ 3.2, SUPPOSÉ) : la lecture stricte de Q7, plus stricte que `zoneDuCodeDansNiveaux`.
 *      Seuil de maîtrise seul : force au-dessus, sans repère en dessous (on ne sait pas où commence le défi). Seuil minimal
 *      seul : défi en dessous, sans repère au-dessus (on ne sait pas où commence la force).
 *   6. LES OBSERVATIONS d'un critère (lot B, jamais de niveau) se comptent dans les traces et donnent la date de la
 *      dernière trace ; elles ne changent jamais le niveau retenu.
 *   7. #740 : un critère que le dépistage ne lit pas (réglé « Aucun » au menu SOLO, observation SOLO activée) garde sa
 *      ligne et son état, mais porte `horsDepistage` : `classer(..., { pourDepistage: true })` le range « sans repère ».
 *      La règle n'est PAS écrite ici : l'appelant donne le prédicat (`estCritereSurveilleParDepistage`, helpers), son
 *      seul endroit.
 *   8. L'ORDRE dans un état (§ 3.3, SUPPOSÉ) : les défis du rang le plus bas au plus haut, les forces du plus haut au plus
 *      bas ; puis la pondération du critère dans la grille de la copie retenue (la plus lourde d'abord) ; puis le nom.
 */
(function () {
    'use strict';

    const ETATS = Object.freeze({ FORCE: 'force', PROGRESSION: 'progression', DEFI: 'defi', SANS_REPERE: 'sansRepere' });
    const RAISONS = Object.freeze({
        AUCUN_NIVEAU: 'aucun-niveau',
        ECHELLE_SANS_REPERES: 'echelle-sans-reperes',
        CODE_HORS_ECHELLE: 'code-hors-echelle',
        ECHELLE_INTROUVABLE: 'echelle-introuvable'
    });
    const MODES = Object.freeze({ CRITERES: 'criteres', CIBLES: 'cibles' });
    const SOLO_DEFAUT = 'multistructurel';

    function codeNorme(v) { return (v === undefined || v === null) ? '' : String(v).trim().toUpperCase(); }

    /** La règle de la clé d'un nom : celle qu'on reçoit, sinon `cleCritere` (profil-etudiant-helpers.js). */
    function _cleDe(option) {
        if (typeof option === 'function') return option;
        if (typeof window !== 'undefined' && typeof window.cleCritere === 'function') return window.cleCritere;
        return null;
    }

    /** L'ordre des niveaux : la fonction qu'on reçoit, sinon `ordonnerNiveauxParPlage` (profil-etudiant-calculs.js). */
    function _ordonner(option) {
        if (typeof option === 'function') return option;
        if (typeof window !== 'undefined' && typeof window.ordonnerNiveauxParPlage === 'function') return window.ordonnerNiveauxParPlage;
        return null;
    }

    /**
     * Règles 1, 4 et 5 : l'état d'un rang devant les deux seuils de son échelle. Pure.
     * @param {number} rang - le rang du niveau retenu dans son échelle
     * @param {number|null} rangMaitrise - le rang du seuil de maîtrise ; null : l'échelle ne le porte pas
     * @param {number|null} rangSuffisance - le rang du seuil minimal de réussite ; null : l'échelle ne le porte pas
     * @returns {{etat:string, raison:(string|null)}}
     */
    function situer(rang, rangMaitrise, rangSuffisance) {
        const sansRepere = { etat: ETATS.SANS_REPERE, raison: RAISONS.ECHELLE_SANS_REPERES };
        if (typeof rang !== 'number') return { etat: ETATS.SANS_REPERE, raison: RAISONS.CODE_HORS_ECHELLE };
        if (rangMaitrise == null && rangSuffisance == null) return sansRepere;
        if (rangMaitrise != null && rang >= rangMaitrise) return { etat: ETATS.FORCE, raison: null };
        if (rangSuffisance != null && rang < rangSuffisance) return { etat: ETATS.DEFI, raison: null };
        if (rangMaitrise != null && rangSuffisance != null) return { etat: ETATS.PROGRESSION, raison: null };
        return sansRepere;
    }

    /** Une échelle lue une fois : ses niveaux par code (rang et nom) et le rang de ses deux seuils ; null si elle n'a aucun niveau rangé. */
    function _lireEchelle(echelle, ordonner) {
        if (!echelle || !Array.isArray(echelle.niveaux) || typeof ordonner !== 'function') return null;
        const ranges = ordonner(echelle.niveaux);
        if (!Array.isArray(ranges) || ranges.length === 0) return null;
        const parCode = new Map();
        ranges.forEach(n => { if (n && !parCode.has(codeNorme(n.code))) parCode.set(codeNorme(n.code), { rang: n.rang, nom: n.nom || String(n.code) }); });
        const rangDe = (code) => { const n = parCode.get(codeNorme(code)); return n ? n.rang : null; };
        return { parCode, rangMaitrise: rangDe(echelle.seuilMaitrise), rangSuffisance: rangDe(echelle.seuilSuffisance) };
    }

    function _instant(e) {
        const t = Date.parse((e && (e.dateEvaluation || e.dateCreation)) || '');
        return Number.isFinite(t) ? t : 0;
    }

    /** Le jour (AAAA-MM-JJ) d'une copie, pour la date de la dernière trace ; '' si elle n'en porte pas. */
    function _jour(e) {
        const brut = String((e && (e.dateEvaluation || e.dateCreation)) || '');
        return /^\d{4}-\d{2}-\d{2}/.test(brut) ? brut.slice(0, 10) : '';
    }

    /** Les inscriptions non annulées d'un·e étudiant·e dans les pseudo-ensembles de critères donnés, par clé de critère. */
    function _observationsParCritere(inscriptions, da, ensembles) {
        const parCle = new Map();
        const liste = Array.isArray(inscriptions) ? inscriptions : [];
        const dans = new Set((Array.isArray(ensembles) ? ensembles : []).filter(Boolean));
        if (dans.size === 0) return parCle;
        const annulees = new Set(liste.filter(e => e && e.type === 'annulation' && e.inscriptionId).map(e => e.inscriptionId));
        liste.forEach(e => {
            if (!e || e.type !== 'inscription' || !e.id || annulees.has(e.id)) return;
            if (String(e.da) !== String(da) || !dans.has(e.ensembleId) || !e.cibleId) return;
            const c = parCle.get(e.cibleId) || { observations: 0, conversations: 0, derniere: '' };
            if (e.origine === 'conversation') c.conversations++; else c.observations++;
            if (String(e.date || '') > c.derniere) c.derniere = String(e.date || '');
            parCle.set(e.cibleId, c);
        });
        return parCle;
    }

    /** Le critère d'une grille par la clé de son nom, ou null. */
    function _critereDeLaGrille(grille, id, cleDe) {
        if (!grille || !Array.isArray(grille.criteres)) return null;
        return grille.criteres.find(c => c && c.nom && cleDe(String(c.nom).replace(/\s+/g, ' ').trim()) === id) || null;
    }

    /**
     * Mode « critères » : un objet par critère du cours.
     * @param {Object} q
     * @param {string} q.da
     * @param {Array<{id:string, etiquette:string}>} q.criteres - `CriteresDuCours.lister(...)` (QC4)
     * @param {Array} q.evaluations - les copies de l'étudiant·e QUI COMPTENT (l'appelant applique la règle des moyennes :
     *   enregistrées, non remplacées, recevables, hors production diagnostique)
     * @param {Array} [q.productions] - `{ id, grilleId }`
     * @param {Array} [q.grilles] - `{ id, criteres: [{ nom, niveauSOLO, ponderation }] }`
     * @param {function(string): Object} q.echelleDe - l'échelle d'un `echelleId` (résolue par l'appelant), ou null
     * @param {Array} [q.inscriptions] - la clé `inscriptionsCibles`, telle que lue
     * @param {Array<string>} [q.ensemblesCriteres] - les pseudo-ensembles du cours (`ObserverCriteres.ensemblesDuCours()`)
     * @param {function(string): (Object|null)} [q.critereDeReference] - le critère de la grille de dépistage qui porte ce nom (clé), s'il y en a un :
     *   il donne la complexité SOLO et la pondération, avant la grille de la copie
     * @param {function(Object): boolean} [q.estSurveille] - le dépistage lit-il ce critère de grille ? (`estCritereSurveilleParDepistage`,
     *   #740 et #1117). Absente : tous les critères sont lus.
     * @param {function} [q.cleDe] - absente : `cleCritere`
     * @param {function} [q.ordonner] - absente : `ordonnerNiveauxParPlage`
     */
    function _lireCriteres(q) {
        const cleDe = _cleDe(q.cleDe);
        const ordonner = _ordonner(q.ordonner);
        if (!cleDe) return [];
        const cleDuNom = (nom) => cleDe(String(nom == null ? '' : nom).replace(/\s+/g, ' ').trim());
        const copies = (Array.isArray(q.evaluations) ? q.evaluations : [])
            .filter(e => e && Array.isArray(e.criteres))
            .map((e, i) => ({ e, i })).sort((a, b) => (_instant(b.e) - _instant(a.e)) || (b.i - a.i)).map(x => x.e);
        const productions = new Map();
        (Array.isArray(q.productions) ? q.productions : []).forEach(p => { if (p && p.id != null) productions.set(String(p.id), p); });
        const grilles = new Map();
        (Array.isArray(q.grilles) ? q.grilles : []).forEach(g => { if (g && g.id != null && !grilles.has(String(g.id))) grilles.set(String(g.id), g); });
        const echelles = new Map();
        const echelleLue = (id) => {
            const cleId = id == null ? '' : String(id);
            if (!echelles.has(cleId)) {
                const echelle = (typeof q.echelleDe === 'function') ? (q.echelleDe(cleId || null) || null) : null;
                echelles.set(cleId, echelle ? _lireEchelle(echelle, ordonner) : null);
            }
            return echelles.get(cleId);
        };
        const grilleDeLaCopie = (e) => {
            const production = productions.get(String(e.productionId));
            return grilles.get(String(e.grilleId || '')) || (production ? grilles.get(String(production.grilleId || '')) : null) || null;
        };
        const observations = _observationsParCritere(q.inscriptions, q.da, q.ensemblesCriteres);
        const estSurveille = (typeof q.estSurveille === 'function') ? q.estSurveille : null;
        const critereDeReference = (typeof q.critereDeReference === 'function') ? q.critereDeReference : null;

        return (Array.isArray(q.criteres) ? q.criteres : []).filter(c => c && c.id).map(c => {
            let nCopies = 0, derniereCopie = '', retenu = null, situation = null, raison = RAISONS.AUCUN_NIVEAU, copieRetenue = null;
            copies.forEach(e => {
                const entree = e.criteres.find(x => x && x.critereNom && cleDuNom(x.critereNom) === c.id);
                if (!entree) return;
                nCopies++;
                if (_jour(e) > derniereCopie) derniereCopie = _jour(e);
                if (retenu) return;
                const code = codeNorme(entree.niveauSelectionne);
                if (!code) return;   // en points sans niveau déduit, ou critère non noté : cette copie ne dit aucun niveau
                const echelle = echelleLue(e.echelleId);
                if (!echelle) { if (raison === RAISONS.AUCUN_NIVEAU) raison = RAISONS.ECHELLE_INTROUVABLE; return; }
                const niveau = echelle.parCode.get(code);
                if (!niveau) { if (raison === RAISONS.AUCUN_NIVEAU) raison = RAISONS.CODE_HORS_ECHELLE; return; }
                situation = situer(niveau.rang, echelle.rangMaitrise, echelle.rangSuffisance);
                retenu = { code, nom: niveau.nom, rang: niveau.rang, date: _jour(e), source: 'copie', evaluationId: e.id || null, productionId: e.productionId || null, echelleId: e.echelleId || null };
                copieRetenue = e;
            });

            // Le critère dans une grille. D'abord celle que l'appelant désigne pour ce critère (`critereDeReference` : la
            // grille de dépistage de l'enseignant·e, quand elle porte un critère du même nom ; c'est là qu'il a réglé la
            // complexité SOLO, et une grille bâtie par l'assistant met « Aucun » partout, #1117). Sinon celle de la copie
            // retenue ; sans copie retenue, ou si sa grille ne se retrouve pas (copie sans `grilleId`, grille supprimée),
            // la première grille qui le porte.
            const critereDeGrille = (critereDeReference && critereDeReference(c.id))
                || (copieRetenue && _critereDeLaGrille(grilleDeLaCopie(copieRetenue), c.id, cleDe))
                || _premierCritereDeGrille(grilles, c.id, cleDe);
            const niveauSOLO = (critereDeGrille && critereDeGrille.niveauSOLO) || SOLO_DEFAUT;
            const ponderation = critereDeGrille ? (Number(critereDeGrille.ponderation) || 0) : 0;
            const obs = observations.get(c.id) || { observations: 0, conversations: 0, derniere: '' };
            const derniere = [derniereCopie, obs.derniere].filter(Boolean).sort().pop() || null;
            return {
                id: c.id,
                nom: c.etiquette,
                etat: situation ? situation.etat : ETATS.SANS_REPERE,
                raison: situation ? situation.raison : raison,
                retenu,
                traces: { copies: nCopies, observations: obs.observations, conversations: obs.conversations },
                derniere,
                niveauSOLO,
                ponderation,
                horsDepistage: !!(estSurveille && critereDeGrille && !estSurveille(critereDeGrille))
            };
        });
    }

    /** Le critère de ce nom dans la première grille qui le porte ; `null` si aucune. */
    function _premierCritereDeGrille(grilles, id, cleDe) {
        for (const g of grilles.values()) {
            const critere = _critereDeLaGrille(g, id, cleDe);
            if (critere) return critere;
        }
        return null;
    }

    /** L'origine d'une inscription : celle qu'elle porte ; sinon une copie si elle nomme une production, une observation autrement. */
    function _origineDe(inscription) {
        return inscription.origine || (inscription.productionId ? 'production' : 'observation');
    }

    /** Le compte des traces d'une cible par origine, et le jour de la plus récente. */
    function _tracesDesInscriptions(inscriptions) {
        const traces = { copies: 0, observations: 0, conversations: 0 };
        let derniere = '';
        inscriptions.forEach(i => {
            const origine = _origineDe(i);
            if (origine === 'production') traces.copies++; else if (origine === 'conversation') traces.conversations++; else traces.observations++;
            if (String(i.date || '') > derniere) derniere = String(i.date || '');
        });
        return { traces, derniere };
    }

    /**
     * Mode « cibles » (« Par standards ») : un objet par cible, au niveau retenu de la pratique.
     * @param {Object} q
     * @param {Object} q.lectureCibles - le résultat de `NoteCibles.lireEleve(configuration, da, inscriptions)`
     */
    function _lireCibles(q) {
        const lecture = q.lectureCibles;
        const retenue = lecture && lecture.retenue;
        if (!retenue || !Array.isArray(retenue.lignes)) return [];
        const ordre = retenue.ordre;
        const echelle = lecture.echelle || {};
        const rangDe = (code) => {
            const n = (ordre && ordre.ok && codeNorme(code)) ? ordre.parCode.get(codeNorme(code)) : null;
            return n ? n.rang : null;
        };
        const rangMaitrise = rangDe(echelle.seuilMaitrise);
        const rangSuffisance = rangDe(echelle.seuilSuffisance);
        return retenue.lignes.filter(l => l && l.cible && l.cible.id).map(l => {
            const actives = (Array.isArray(l.historique) ? l.historique : []).filter(h => h && h.inscription && !h.annulation).map(h => h.inscription);
            const { traces, derniere } = _tracesDesInscriptions(actives);
            let situation, retenu = null;
            if (!ordre || !ordre.ok) situation = { etat: ETATS.SANS_REPERE, raison: RAISONS.ECHELLE_INTROUVABLE };
            else if (l.sansDonnee || !l.retenu) situation = { etat: ETATS.SANS_REPERE, raison: RAISONS.AUCUN_NIVEAU };
            else {
                situation = situer(l.rang, rangMaitrise, rangSuffisance);
                const origine = _origineDe(l.retenu);
                retenu = { code: codeNorme(l.retenu.niveau), nom: (l.niveau && (l.niveau.nom || l.niveau.code)) || codeNorme(l.retenu.niveau),
                    rang: l.rang, date: l.retenu.date || '', source: origine === 'production' ? 'copie' : origine,
                    evaluationId: null, productionId: l.retenu.productionId || null, echelleId: echelle.id || null };
            }
            return {
                id: l.cible.id,
                nom: l.cible.etiquette,
                etat: situation.etat,
                raison: situation.raison,
                retenu,
                traces,
                derniere: derniere || null,
                niveauSOLO: null,       // une cible n'a pas de niveau SOLO (QD1)
                ponderation: 0,
                horsDepistage: false
            };
        });
    }

    /**
     * L'objet suivi d'un·e étudiant·e. Pure.
     * @param {Object} q - `mode` ('criteres' d'office, ou 'cibles'), puis les pièces de `_lireCriteres` ou de `_lireCibles`
     * @returns {{mode:string, objets:Array<{id, nom, etat, raison, retenu, traces, derniere, niveauSOLO, ponderation, horsDepistage}>}}
     */
    function lire(q) {
        const p = q || {};
        if (p.mode === MODES.CIBLES) return { mode: MODES.CIBLES, objets: _lireCibles(p) };
        return { mode: MODES.CRITERES, objets: _lireCriteres(p) };
    }

    /**
     * Les objets rangés par état, dans l'ordre de la règle 8. Pure.
     * @param {Array} objets - `lire(...).objets`
     * @param {{pourDepistage?:boolean}} [options] - vrai : un objet `horsDepistage` (#740) passe à « sans repère »
     * @returns {{forces:Array, progression:Array, defis:Array, sansRepere:Array}}
     */
    function classer(objets, options) {
        const pourDepistage = !!(options && options.pourDepistage);
        const liste = (Array.isArray(objets) ? objets : []).filter(Boolean);
        const etatDe = (o) => ((pourDepistage && o.horsDepistage) ? ETATS.SANS_REPERE : o.etat);
        const rang = (o) => ((o.retenu && typeof o.retenu.rang === 'number') ? o.retenu.rang : 0);
        const parNom = (a, b) => String(a.nom).localeCompare(String(b.nom), 'fr');
        const parPoids = (a, b) => (b.ponderation || 0) - (a.ponderation || 0);
        const de = (etat) => liste.filter(o => etatDe(o) === etat);
        return {
            forces: de(ETATS.FORCE).sort((a, b) => (rang(b) - rang(a)) || parPoids(a, b) || parNom(a, b)),
            progression: de(ETATS.PROGRESSION).sort((a, b) => (rang(a) - rang(b)) || parPoids(a, b) || parNom(a, b)),
            defis: de(ETATS.DEFI).sort((a, b) => (rang(a) - rang(b)) || parPoids(a, b) || parNom(a, b)),
            sansRepere: de(ETATS.SANS_REPERE).sort(parNom)
        };
    }

    window.ObjetSuivi = { ETATS, RAISONS, MODES, situer, lire, classer };
})();
