/**
 * TABLEAU DE NOTATION — les données (lot 1, 9 nov. 2026)
 *
 * Plan : `plans de travail/PLAN-2026-11-09-tableau-de-notation.md`. Ébauches :
 * `plans de travail/EBAUCHE-2026-11-09-tableau-standards.dc.html` et `…-specifications.dc.html`.
 *
 * UN RÉSULTAT SANS GRILLE. Pour reporter trente résultats évalués ailleurs, l'enseignant·e saisit,
 * production par production, ce que sa pratique demande (décision de Grégoire, 9 nov.) :
 *   - Standards : un NIVEAU de l'échelle de la pratique. La copie porte `niveauFinal` (le code) et
 *     `noteFinale` (la valeur ponctuelle du niveau, `valeurNumeriqueDuNiveau`) : la conversion code → note
 *     qu'une grille holistique fait déjà. Le calcul des standards la lit telle quelle.
 *   - Spécifications : ACCEPTABLE ou NON ACCEPTABLE (`acceptable`, booléen), sans pourcentage et sans
 *     seuil (point ouvert du plan, proposé : pas de seuil dans cette voie). `noteFinale` reste `null` : aucun
 *     chiffre n'est fabriqué. Le registre dit quand une telle copie compte (`evaluationCompteEnSpecifications`).
 * La copie porte `sansGrille: true`, `grilleId: null`, `criteres: []` : pas de critères, donc ni forces ni
 * défis par critère, ni rétroaction par critère, ni dépistage par critère (plan, « Ce que le résultat sans
 * grille ne donnera pas »). Elle naît verrouillée : elle compte dès qu'elle est saisie.
 *
 * Une case tient UNE copie : celle qui n'est pas remplacée (une reprise remplace l'originale). Une copie
 * évaluée avec une grille se lit au tableau mais ne s'y modifie pas (décidé par Cowork) : la toucher ouvre
 * l'évaluation. Une copie remplacée non plus. Vider une case retire le résultat sans grille qu'elle portait ;
 * rien d'autre. Un résultat sans grille n'a pas de reprise (`appliquerJetonReprise` le refuse).
 *
 * Ce module est PUR : il reçoit des tableaux et rend des tableaux neufs ou des objets. L'écriture, la
 * lecture du stockage et l'écran vivent dans `tableau-notation.js`.
 */
(function () {
    'use strict';

    const FAMILLES_DU_TABLEAU = ['STD', 'SPE'];
    const ACCEPTABLE = 'A';
    const NON_ACCEPTABLE = 'N';
    const CYCLE_SPE = Object.freeze(['', ACCEPTABLE, NON_ACCEPTABLE]);

    /** Le niveau et sa valeur ponctuelle ; null quand le niveau n'en a pas (il ne pourrait pas compter). */
    function _valeurDuNiveau(niveau) {
        if (!niveau || niveau.code == null || String(niveau.code) === '') return null;
        const lire = window.valeurNumeriqueDuNiveau;
        const valeur = typeof lire === 'function' ? lire(niveau) : null;
        return (typeof valeur === 'number' && !isNaN(valeur)) ? valeur : null;
    }

    /**
     * Les niveaux qu'une case de standards peut porter, dans l'ordre de l'échelle. Un niveau sans valeur
     * ponctuelle en est absent : saisi, il ne compterait pas (`evaluationEntreDansLaNote` exige une note).
     * @param {Object} echelle - `{ niveaux: [...] }`
     * @returns {Array<{code:string, nom:string, valeur:number, couleur:string|null}>}
     */
    function niveauxSaisissables(echelle) {
        const niveaux = (echelle && Array.isArray(echelle.niveaux)) ? echelle.niveaux : [];
        return niveaux
            .map(n => ({ niveau: n, valeur: _valeurDuNiveau(n) }))
            .filter(x => x.valeur !== null)
            .map(x => ({ code: String(x.niveau.code), nom: x.niveau.nom || String(x.niveau.code), valeur: x.valeur, couleur: x.niveau.couleur || null }));
    }

    /** Le cycle d'une case : la case vide, puis chaque valeur. */
    function cycleDeLaFamille(famille, echelle) {
        if (famille === 'SPE') return CYCLE_SPE.slice();
        return [''].concat(niveauxSaisissables(echelle).map(n => n.code));
    }

    /**
     * La valeur qui suit au toucher. Une valeur que le cycle ne porte pas (un niveau saisi sous une autre échelle, la
     * production ayant reçu la sienne depuis) repart du PREMIER NIVEAU, jamais de la case vide : un toucher n'efface pas
     * un résultat qu'il ne sait pas lire (relecture neuve, 9 nov. 2026).
     */
    function valeurSuivante(cycle, actuelle) {
        const i = cycle.indexOf(actuelle == null ? '' : String(actuelle));
        if (i === -1) return cycle.length > 1 ? cycle[1] : '';
        return cycle[(i + 1) % cycle.length];
    }

    /**
     * La valeur qu'une touche du clavier désigne : la lettre initiale d'une seule valeur du cycle, ou
     * Retour arrière / Supprimer pour vider. null : la touche ne dit rien au tableau.
     */
    function valeurParTouche(cycle, touche) {
        if (touche === 'Backspace' || touche === 'Delete') return '';
        if (typeof touche !== 'string' || touche.length !== 1) return null;
        const t = touche.toUpperCase();
        const candidates = cycle.filter(v => v !== '' && v.charAt(0).toUpperCase() === t);
        return candidates.length === 1 ? candidates[0] : null;
    }

    /** Vrai pour une copie saisie au tableau, sans grille. */
    function estResultatSansGrille(evaluation) {
        return !!evaluation && evaluation.sansGrille === true;
    }

    /**
     * La copie qu'une case montre : celle de l'élève pour cette production qui n'est pas remplacée ; s'il
     * en reste plusieurs (doublons d'avant), la plus récente.
     */
    function copieDeLaCase(evaluations, da, productionId) {
        const candidates = (evaluations || []).filter(e => e && e.etudiantDA === da && e.productionId === productionId);
        if (candidates.length === 0) return null;
        const actives = candidates.filter(e => !e.remplaceeParId);
        const pool = actives.length ? actives : candidates;
        return pool.slice().sort((a, b) => String(b.dateEvaluation || '').localeCompare(String(a.dateEvaluation || '')))[0];
    }

    /** La valeur que montre une case de spécifications pour une copie sans grille. */
    function _valeurSpe(evaluation) {
        if (evaluation.acceptable === true) return ACCEPTABLE;
        if (evaluation.acceptable === false) return NON_ACCEPTABLE;
        return '';
    }

    /**
     * L'état d'une case, pour l'écran.
     * @param {Object|null} evaluation - `copieDeLaCase`
     * @param {string} famille - 'STD' | 'SPE'
     * @param {boolean} compte - la copie entre dans la note (retenue en standards, compte en spécifications)
     * @returns {{valeur:string, forme:'vide'|'plein'|'contour', modifiable:boolean, evaluationId:string|null}}
     */
    function etatDeLaCase(evaluation, famille, compte) {
        if (!evaluation) return { valeur: '', forme: 'vide', modifiable: true, evaluationId: null };
        const valeur = (famille === 'SPE' && evaluation.sansGrille === true) ? _valeurSpe(evaluation) : String(evaluation.niveauFinal || '');
        return {
            valeur: valeur,
            forme: valeur === '' ? 'vide' : (compte ? 'plein' : 'contour'),
            modifiable: _modifiable(evaluation),
            evaluationId: evaluation.id || null
        };
    }

    /** Le tableau ne touche qu'un résultat sans grille qui n'est pas remplacé (relecture neuve, 9 nov. 2026). */
    function _modifiable(evaluation) {
        return estResultatSansGrille(evaluation) && !evaluation.remplaceeParId;
    }

    /* ============================== EN POINTS (29 nov. 2026, lot « la vue simple note aussi en points ») ==============================
       Dans une pratique EN POINTS (`configuration.inscription === 'points'`), une case reçoit un NOMBRE : le résultat sur les
       points de la production (sa pondération). La copie porte ce résultat en POURCENTAGE dans `noteFinale` (15 sur 20 : 75),
       pour que le moteur le lise sans changement, et garde les points tels qu'ils ont été écrits (`pointsInscrits`, sur
       `pointsSur`), pour les réafficher sans erreur d'arrondi. */

    /** Les points d'une production : sa pondération, un entier de 1 à 100 ; null quand elle n'en a pas. */
    function pointsDeLaProduction(production) {
        const brute = production ? production.ponderation : null;
        const n = (brute === null || brute === undefined || brute === '') ? NaN : Number(brute);
        return (Number.isFinite(n) && n > 0) ? n : null;
    }

    /** Les points d'une production, tels que son formulaire les écrit : un entier de 1 à 100 ; null sinon. */
    function lirePointsDeProduction(texte) {
        const t = String(texte == null ? '' : texte).trim();
        return (/^\d+$/.test(t) && Number(t) >= 1 && Number(t) <= 100) ? Number(t) : null;
    }

    /**
     * Ce qui est écrit dans le champ d'une case : `{ vide: true }` (le champ vidé retire le résultat), `{ points }` (un
     * nombre de 0 à `sur`, au plus une décimale, la virgule acceptée), ou `{ refus: true }` (rien n'est inscrit).
     */
    function lireResultatEnPoints(texte, sur) {
        const t = String(texte == null ? '' : texte).trim().replace(',', '.');
        if (t === '') return { vide: true };
        if (!/^\d+(\.\d)?$/.test(t)) return { refus: true };
        const points = Number(t);
        return (points >= 0 && points <= sur) ? { points } : { refus: true };
    }

    /** Un nombre de points, à la française : au plus une décimale, la virgule (22,5 ; 15). Le formateur commun
     *  (`formaterNoteNombre`, js/note-pourcentage.js) : la virgule ne se pose qu'à ce module. */
    function formaterPoints(n) {
        return window.formaterNoteNombre(n);
    }

    /** Les champs d'un résultat en points : le pourcentage que le calcul lit, et les points tels qu'écrits. */
    function champsDesPoints(points, sur) {
        return { niveauFinal: '', noteFinale: (points / sur) * 100, echelleId: null, pointsInscrits: points, pointsSur: sur };
    }

    /**
     * Les points qu'une copie montre, sur les points de sa production AUJOURD'HUI. Écrits sur ce même nombre de points, ils
     * se relisent tels quels ; sinon (les points de la production ont changé, ou la copie vient d'ailleurs), le pourcentage
     * est ramené sur les points d'aujourd'hui : chaque résultat garde la même proportion (15 sur 20 devient 22,5 sur 30).
     * null : la copie n'a pas de résultat chiffré.
     */
    function pointsDeLaCopie(evaluation, sur) {
        if (!evaluation || typeof evaluation.noteFinale !== 'number' || !sur) return null;
        if (typeof evaluation.pointsInscrits === 'number' && evaluation.pointsSur === sur) return evaluation.pointsInscrits;
        return Math.round((evaluation.noteFinale * sur / 100) * 10) / 10;
    }

    /** Les champs du résultat selon la famille ; null quand la valeur n'appartient pas au cycle. */
    function _champsDuResultat(famille, valeur, echelle) {
        if (famille === 'SPE') {
            if (valeur !== ACCEPTABLE && valeur !== NON_ACCEPTABLE) return null;
            return { acceptable: valeur === ACCEPTABLE, niveauFinal: '', noteFinale: null, echelleId: null };
        }
        const niveau = niveauxSaisissables(echelle).find(n => n.code === valeur);
        if (!niveau) return null;
        return { niveauFinal: niveau.code, noteFinale: niveau.valeur, echelleId: (echelle && (echelle.id || echelle.echelle_id)) || null };
    }

    /**
     * Une copie neuve, sans grille. `contexte` : { etudiant, production, coursId, groupeCoursId, id, maintenant }.
     */
    function construireResultatSansGrille(contexte, champs) {
        const { etudiant, production, coursId, groupeCoursId, id, maintenant } = contexte;
        return Object.assign({
            id: id,
            etudiantDA: etudiant.da,
            etudiantNom: `${etudiant.prenom || ''} ${etudiant.nom || ''}`.trim(),
            groupe: etudiant.groupe || '',
            coursId: coursId || null,
            groupeCoursId: groupeCoursId || null,
            productionId: production.id,
            productionNom: production.titre || production.nom || '',
            grilleId: null,
            grilleNom: '',
            cartoucheId: '',
            criteres: [],
            sansGrille: true,
            statutRemise: 'evalue',
            statutIntegrite: 'recevable',
            retroactionFinale: '',
            verrouillee: true,
            dateEvaluation: maintenant.toISOString()
        }, champs);
    }

    /**
     * Applique une saisie du tableau à la liste des évaluations, sans la modifier.
     * @param {Array} evaluations - le stock brut
     * @param {Object} saisie - { famille, valeur, echelle, contexte } ; `contexte` comme `construireResultatSansGrille`
     * @returns {{evaluations:Array, action:'cree'|'modifie'|'retire'|'inchange'|'refuse', evaluation:Object|null}}
     */
    function appliquerSaisie(evaluations, saisie) {
        const { famille, valeur, echelle, contexte } = saisie;
        const liste = Array.isArray(evaluations) ? evaluations : [];
        const existante = copieDeLaCase(liste, contexte.etudiant.da, contexte.production.id);
        if (existante && !_modifiable(existante)) return { evaluations: liste, action: 'refuse', evaluation: existante };
        if (valeur === '') return _retirer(liste, existante);
        // En points : `saisie.points` porte le nombre lu et le nombre de points de la production (`{ points, sur }`).
        const champs = saisie.points ? champsDesPoints(saisie.points.points, saisie.points.sur) : _champsDuResultat(famille, valeur, echelle);
        if (!champs) return { evaluations: liste, action: 'refuse', evaluation: existante };
        if (!existante) {
            const neuve = construireResultatSansGrille(contexte, champs);
            return { evaluations: liste.concat([neuve]), action: 'cree', evaluation: neuve };
        }
        // Le verrou reposé à chaque saisie : un résultat du tableau compte toujours (relecture neuve, 9 nov. 2026).
        const modifiee = Object.assign({}, existante, champs, { verrouillee: true, dateModification: contexte.maintenant.toISOString() });
        return { evaluations: liste.map(e => (e === existante ? modifiee : e)), action: 'modifie', evaluation: modifiee };
    }

    function _retirer(liste, existante) {
        if (!existante) return { evaluations: liste, action: 'inchange', evaluation: null };
        return { evaluations: liste.filter(e => e !== existante), action: 'retire', evaluation: existante };
    }

    /**
     * DÉFAIT LE DERNIER GESTE DU TABLEAU (décision de Grégoire, 9 nov. 2026, 15 h 38 : « Annuler » et ⌘Z ; aucun toucher
     * de trop ne fait perdre un résultat). `geste` : { da, productionId, avant, apresId } — `avant` est la copie telle
     * qu'elle était (null : la case était vide), `apresId` l'id de la copie que le geste a laissée (null : il l'a retirée).
     * Ne touche qu'un résultat sans grille, et seulement si la case est encore dans l'état que le geste a laissé : tout
     * autre état (une évaluation faite depuis, une reprise) fait refuser, sans rien écrire.
     * @returns {{evaluations:Array, action:'defait'|'refuse'}}
     */
    function defaireSaisie(evaluations, geste) {
        const liste = Array.isArray(evaluations) ? evaluations : [];
        const refus = { evaluations: liste, action: 'refuse' };
        if (!geste || (geste.avant && !_modifiable(geste.avant))) return refus;
        const duCouple = liste.filter(e => e && e.etudiantDA === geste.da && e.productionId === geste.productionId);
        if (geste.apresId === null) {
            // Le geste avait vidé la case : elle doit être encore vide.
            if (duCouple.length > 0 || !geste.avant) return refus;
            return { evaluations: liste.concat([geste.avant]), action: 'defait' };
        }
        const courante = duCouple.find(e => e.id === geste.apresId);
        if (!courante || duCouple.length !== 1 || !_modifiable(courante)) return refus;
        return {
            evaluations: geste.avant ? liste.map(e => (e === courante ? geste.avant : e)) : liste.filter(e => e !== courante),
            action: 'defait'
        };
    }

    /* ============================== LA REPRISE GARDE LES DEUX RÉSULTATS (29 nov. 2026) ==============================
       Quand la pratique offre la reprise, une case peut porter DEUX copies sans grille : le premier résultat, et sa reprise
       (`repriseDeId`). C'est le mécanisme des copies remplacées, celui des jetons de reprise de la vue étendue : celle des
       deux qui ne compte pas porte `remplaceeParId`, et tous les calculs l'écartent déjà (`evaluationEntreDansLaNote`). Le
       réglage de la pratique décide laquelle compte : `'meilleur'` (le meilleur des deux résultats ; à égalité, la reprise)
       ou `'reprise'` (le résultat de la reprise). Une reprise par production et par étudiant·e. */

    /** Le premier résultat et sa reprise, quand la case porte les deux ; null sinon. */
    function paireDeLaCase(evaluations, da, productionId) {
        const copies = (evaluations || []).filter(e => e && e.etudiantDA === da && e.productionId === productionId && estResultatSansGrille(e));
        const reprise = copies.find(e => e.repriseDeId && copies.some(o => o.id === e.repriseDeId));
        return reprise ? { premiere: copies.find(o => o.id === reprise.repriseDeId), reprise } : null;
    }

    /** Les deux copies, marquées : celle qui ne compte pas porte `remplaceeParId` ; l'autre ne le porte pas. */
    function _marquerLaPaire(premiere, reprise, compte) {
        const p = Object.assign({}, premiere);
        const r = Object.assign({}, reprise);
        delete p.remplaceeParId;
        delete r.remplaceeParId;
        const repriseCompte = compte === 'reprise' || Number(r.noteFinale) >= Number(p.noteFinale);
        if (repriseCompte) p.remplaceeParId = r.id; else r.remplaceeParId = p.id;
        return { premiere: p, reprise: r };
    }

    function _remplacerLaPaire(liste, ancienne, neuve) {
        return liste.map(e => (e === ancienne.premiere ? neuve.premiere : (e === ancienne.reprise ? neuve.reprise : e)));
    }

    /**
     * « Inscrire une reprise » : le premier résultat est GARDÉ, la reprise s'y ajoute. Refusé si la case est vide, porte
     * une copie évaluée avec une grille, ou a déjà sa reprise.
     * @param {Object} saisie - { contexte, champs, compte } ; `champs` : ceux du résultat de la reprise
     * @returns {{evaluations:Array, action:'reprise'|'refuse', evaluation:Object|null}}
     */
    function inscrireReprise(evaluations, saisie) {
        const liste = Array.isArray(evaluations) ? evaluations : [];
        const { contexte, champs, compte } = saisie;
        const da = contexte.etudiant.da, productionId = contexte.production.id;
        const existante = copieDeLaCase(liste, da, productionId);
        if (!champs || !existante || !_modifiable(existante) || paireDeLaCase(liste, da, productionId)) return { evaluations: liste, action: 'refuse', evaluation: existante };
        const neuve = Object.assign(construireResultatSansGrille(contexte, champs), { repriseDeId: existante.id });
        const paire = _marquerLaPaire(existante, neuve, compte);
        return { evaluations: liste.map(e => (e === existante ? paire.premiere : e)).concat([paire.reprise]), action: 'reprise', evaluation: paire.reprise };
    }

    /**
     * Un des deux résultats d'une case, modifié (`champs`). `saisie.lequel` : `'premiere'` (le premier résultat) ou, par
     * défaut, `'reprise'`. L'autre résultat n'est jamais touché, sauf sa marque. `champs` null : la REPRISE est retirée, la
     * case revient à son premier résultat ; le premier résultat, lui, ne se retire pas tant que sa reprise est là (refusé).
     * @returns {{evaluations:Array, action:'modifie'|'retire'|'refuse', evaluation:Object|null}}
     */
    function modifierReprise(evaluations, saisie) {
        const liste = Array.isArray(evaluations) ? evaluations : [];
        const paire = paireDeLaCase(liste, saisie.da, saisie.productionId);
        if (!paire) return { evaluations: liste, action: 'refuse', evaluation: null };
        if (saisie.lequel === 'premiere') {
            if (!saisie.champs) return { evaluations: liste, action: 'refuse', evaluation: paire.premiere };
            const premiere = Object.assign({}, paire.premiere, saisie.champs, { verrouillee: true, dateModification: saisie.maintenant.toISOString() });
            const marquee = _marquerLaPaire(premiere, paire.reprise, saisie.compte);
            return { evaluations: _remplacerLaPaire(liste, paire, marquee), action: 'modifie', evaluation: marquee.premiere };
        }
        if (!saisie.champs) {
            const premiere = Object.assign({}, paire.premiere);
            delete premiere.remplaceeParId;
            return { evaluations: liste.filter(e => e !== paire.reprise).map(e => (e === paire.premiere ? premiere : e)), action: 'retire', evaluation: premiere };
        }
        const reprise = Object.assign({}, paire.reprise, saisie.champs, { verrouillee: true, dateModification: saisie.maintenant.toISOString() });
        const neuve = _marquerLaPaire(paire.premiere, reprise, saisie.compte);
        return { evaluations: _remplacerLaPaire(liste, paire, neuve), action: 'modifie', evaluation: neuve.reprise };
    }

    /**
     * Le réglage « Quel résultat compte après une reprise ? » a changé : chaque paire concernée est marquée de nouveau.
     * Aucune copie n'est créée ni retirée ; seules les marques bougent.
     * @param {function(Object): boolean} estConcernee - la copie est-elle d'un groupe qui a cette pratique ?
     * @returns {{evaluations:Array, paires:number}} `paires` : le nombre de paires dont la marque a changé
     */
    function remarquerLesPaires(evaluations, estConcernee, compte) {
        let liste = Array.isArray(evaluations) ? evaluations : [];
        let paires = 0;
        liste.filter(e => e && e.repriseDeId && estResultatSansGrille(e) && estConcernee(e)).forEach((r) => {
            const paire = paireDeLaCase(liste, r.etudiantDA, r.productionId);
            if (!paire) return;
            const neuve = _marquerLaPaire(paire.premiere, paire.reprise, compte);
            if (!!neuve.premiere.remplaceeParId === !!paire.premiere.remplaceeParId) return;
            liste = _remplacerLaPaire(liste, paire, neuve);
            paires++;
        });
        return { evaluations: liste, paires };
    }

    /**
     * Défait un geste qui a touché une case à deux copies (une reprise inscrite, modifiée ou retirée). `geste.avant` : les
     * copies de la case avant le geste ; `geste.apresIds` : celles qu'il a laissées. Refusé si la case a changé depuis.
     */
    function defairePaire(evaluations, geste) {
        const liste = Array.isArray(evaluations) ? evaluations : [];
        const duCouple = liste.filter(e => e && e.etudiantDA === geste.da && e.productionId === geste.productionId);
        const ids = duCouple.map(e => e.id).sort().join('|');
        if (ids !== (geste.apresIds || []).slice().sort().join('|') || duCouple.some(e => !estResultatSansGrille(e))) return { evaluations: liste, action: 'refuse' };
        return { evaluations: liste.filter(e => duCouple.indexOf(e) < 0).concat(geste.avant || []), action: 'defait' };
    }

    window.TableauNotationDonnees = {
        pointsDeLaProduction, lirePointsDeProduction, lireResultatEnPoints, formaterPoints, champsDesPoints, pointsDeLaCopie,
        paireDeLaCase, inscrireReprise, modifierReprise, remarquerLesPaires, defairePaire, champsDuResultat: _champsDuResultat,
        FAMILLES_DU_TABLEAU,
        ACCEPTABLE,
        NON_ACCEPTABLE,
        niveauxSaisissables,
        cycleDeLaFamille,
        valeurSuivante,
        valeurParTouche,
        copieDeLaCase,
        etatDeLaCase,
        appliquerSaisie,
        defaireSaisie
    };
})();
