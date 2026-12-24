/**
 * LE NIVEAU RETENU ET LA NOTE — la pratique « Par standards », lots 3 et 4 (21 nov. 2026)
 *
 * Plan : plans de travail/PLAN-2026-11-20-moteur-par-objectifs.md (§ 4, § 5, lots 3 et 4 ; décisions du mandat en tête).
 * Fiche des règles : plans de travail/CONCEPTION-2026-11-20-pratique-par-standards.md (T2, T3, F1 à F4, F7).
 *
 * LECTURE SEULE. Ce module ne lit que trois clés, par leurs propriétaires : l'ensemble de cibles (`EnsemblesCibles`),
 * l'échelle de la pratique, les inscriptions (`InscriptionsCibles.lireToutes`). Il n'écrit RIEN, et il ne lit jamais
 * `evaluationsSauvegardees` ni `indicesCP` : une évaluation saisie par habitude ne change pas cette note (plan, § 6,
 * point 3). Les coches des critères ne sont lues par aucun calcul (choix de Grégoire, 21 nov. 2026, 8 h 38).
 *
 * LE NIVEAU RETENU D'UNE CIBLE (geste 3) :
 *   0. LA RÈGLE EST UN RÉGLAGE DE LA PRATIQUE (`configuration.niveauRetenu`, 30 nov. 2026 ; Grégoire, 24 et 29 nov. :
 *      retenir le meilleur niveau est le choix d'un·e enseignant·e, pas la définition de la notation par standards) :
 *      « meilleur » (règles 1 et 2) ou « recent ». Une pratique qui ne le porte pas, ou qui porte une valeur inconnue,
 *      se lit « meilleur » (`lireRegleRetenu`) : rien n'est écrit chez personne tant que l'enseignant·e n'y touche pas.
 *      « recent » : le niveau de la DERNIÈRE inscription non annulée qui porte un niveau lu (règles 3 et 6 inchangées) ;
 *      « dernière » : la date de la trace, puis le moment de l'écriture (l'ordre de la règle d'égalité, lu à l'envers).
 *      Annuler la dernière fait revenir la précédente. Les règles 7 à 12 et 15 ne changent pas.
 *   1. Le meilleur niveau parmi les inscriptions NON ANNULÉES qui PORTENT un niveau. Il ne redescend jamais : un niveau
 *      plus bas inscrit plus tard ne le change pas. (R, p. 103 ; T2, T3 ; confirmé par le cas A, courriel du 21 nov.)
 *   2. Seule une annulation peut le faire baisser (une trace invalidée). (Choix de Grégoire : rien ne s'efface.)
 *   3. Une inscription sans niveau (une remarque, `niveau: null`) n'y entre jamais. Une cible qui n'a que des remarques,
 *      ou rien, est « sans donnée » : elle porte le NOM du niveau « sans donnée » de l'échelle, jamais un vide ni un zéro.
 *   6. L'ordre des niveaux vient de `ordonnerNiveauxParPlage` (profil-etudiant-calculs.js), seule source. Ordre
 *      illisible : rien n'est retenu, et le motif se dit en clair. Un code absent de l'échelle n'est pas lu.
 *   Entre deux inscriptions du même meilleur niveau, celle qui est retenue (sa date, son origine, sa rétroaction) est la
 *   PREMIÈRE à l'avoir démontré : la date de la trace, puis le moment de l'écriture. (Supposé, dit au rapport.)
 *
 * LA NOTE (geste 4) :
 *   7. La moyenne pondérée des valeurs ponctuelles (`valeurNumeriqueDuNiveau`, echelles.js : `valeurCalcul`, jamais le
 *      milieu de la plage) des niveaux retenus, au poids de chaque cible. (R, p. 103 ; F1, F2.)
 *   8. Le double seuil : un réglage de la pratique, ÉTEINT au départ (choix de Grégoire, 21 nov. 2026, 12 h 20 ; cas A,
 *      courriel du 21 nov.). Allumé : la note est plafonnée (55 % d'office) si la moyenne des cibles TERMINALES est
 *      INFÉRIEURE au seuil (60 % d'office) ; « inférieure » est strict, 60 % pile n'est pas plafonné (supposé par Cowork,
 *      à confirmer). La moyenne des terminales est pondérée par leurs poids (supposé ici, à confirmer). Sans cible
 *      terminale, il ne s'allume pas.
 *   9. Pendant la session, aucune note chiffrée tant qu'une cible est sans donnée : la liste des cibles en attente, à la
 *      place. (Choix de Grégoire, 20 nov. 2026, sans source ; le cas A ne le confirme ni ne l'infirme : F7.)
 *  10. À l'arrêt des notes (« Notes finales » cochée dans la fiche de la pratique : `configuration.notesFinales`),
 *      une cible sans donnée compte pour 0 %. (R, p. 103 ; F3 ; confirmé par le cas A, courriel du 21 nov.)
 *  11. Une cible dont le niveau retenu EST le niveau « sans donnée » (inscrit explicitement) se traite comme une cible
 *      sans inscription : en attente pendant la session, 0 % à l'arrêt. (Tranché par Cowork, supposé.)
 *  12. Une valeur ponctuelle manquante : « non calculable », avec son motif, jamais un chiffre.
 *  15. Une reprise n'est jamais plafonnée : le niveau inscrit depuis une reprise est un niveau comme un autre.
 *  16. En attente (règle 9), une note PROVISOIRE s'ajoute à côté, sans remplacer l'attente : `_noteProvisoire` (8 déc. 2026).
 *
 * LA RÈGLE PAR CIBLE ET LES CIBLES JUMELÉES (22 déc. 2026, relevé par cible, lots A et B ; cadrage approuvé par Grégoire,
 * 13 h 29 : /mnt/project-files/releve-par-cible/CADRAGE-2026-12-22-releve-par-cible.md, repris au rapport du lot) :
 *  17. LA RÈGLE EST AUSSI UN RÉGLAGE DE CHAQUE CIBLE (`cible.niveauRetenu`, lu par `EnsemblesCibles.lireRegleDeLaCible`).
 *      Une cible qui ne le porte pas suit la règle de la pratique (règle 0) : aucune note existante ne change. Trois
 *      valeurs : « meilleur », « recent », et « deuxieme », LE DEUXIÈME MEILLEUR NIVEAU (un niveau atteint inclut les
 *      niveaux inférieurs : c'est le plus haut niveau atteint au moins deux fois ; D, M → D ; D, M, M → M ; I, D, M → D ;
 *      M, M, I → M). Sous « deuxieme » :
 *        a. le niveau « sans donnée » inscrit ne compte pas comme un résultat (sinon 0 puis M retiendrait 0) ;
 *        b. UN SEUL résultat : aucun niveau retenu, la cible est « À CONFIRMER » (`aConfirmer`, et `provisoire` porte
 *           ce résultat). Elle est en attente pour la note (règle 9), ET ELLE LE RESTE À L'ARRÊT DES NOTES : elle ne
 *           vaut pas 0 % en silence (la règle 10 ne s'y applique pas), la note attend que l'enseignant·e décide ;
 *        c. décider, c'est CONFIRMER ce niveau (`InscriptionsCibles.confirmer`) : tant que la cible n'a qu'un résultat,
 *           un résultat confirmé est retenu (`confirme` porte la confirmation). Un deuxième résultat arrive : la règle
 *           s'applique d'elle-même, et la confirmation ne joue plus.
 *  18. LES CIBLES JUMELÉES : la cible de l'évaluation FINALE désigne sa jumelle du TRIMESTRE (`cible.jumelleId`). Si le
 *      niveau retenu de la finale est PLUS HAUT que celui du trimestre (ou si le trimestre n'en a pas), le trimestre
 *      prend celui de la finale (`remplaceParFinale`), jamais l'inverse. Chacune garde son poids : une finale plus
 *      haute relève donc aussi la part du trimestre (conséquence assumée au cadrage). La ligne du trimestre garde ce
 *      qu'elle aurait retenu seule dans `propre` (le relevé de l'élève dit les deux niveaux).
 *
 * Mots de l'écran : PROPOSÉS (plans de travail/TEXTES-2026-11-21-par-standards-lots-3-4.md).
 */
(function () {
    'use strict';

    const ETATS = Object.freeze({ NOTE: 'note', ATTENTE: 'attente', NON_CALCULABLE: 'non-calculable' });
    const DOUBLE_SEUIL_DEFAUT = Object.freeze({ actif: false, seuil: 60, plafond: 55 });
    /** Règle 0 : les deux valeurs du réglage ; l'absence se lit « meilleur ». */
    const REGLES_RETENU = Object.freeze({ MEILLEUR: 'meilleur', RECENT: 'recent' });
    /** Règle 17 : les règles qu'une CIBLE peut porter ; « deuxieme » n'existe que là (jamais pour toute la pratique). */
    const REGLES_CIBLE = Object.freeze({ MEILLEUR: 'meilleur', RECENT: 'recent', DEUXIEME: 'deuxieme' });

    /*
     * Les mots du réglage, pour la fiche de la pratique et la vue simple (une seule source). La question et les deux
     * réponses : textes ACCEPTÉS par Grégoire le 30 nov. 2026, 15 h 34, posés mot pour mot. La confirmation : texte
     * PROPOSÉ par Cowork, à relire (le nom de la règle entre guillemets français : le texte proposé les imbriquait).
     */
    const TEXTES_REGLE = Object.freeze({
        question: 'Quels résultats comptent dans la note ?',
        choix: Object.freeze({
            meilleur: Object.freeze({ libelle: 'Le meilleur niveau de chaque cible',
                description: 'Pour chaque cible, la note retient le niveau le plus élevé que l’étudiant·e a démontré. Un niveau plus bas inscrit ensuite ne change pas la note.' }),
            recent: Object.freeze({ libelle: 'Le niveau le plus récent de chaque cible',
                description: 'Pour chaque cible, la note retient le dernier niveau que tu as inscrit. Un niveau plus bas inscrit ensuite fait baisser la note.' })
        }),
        confirmation: Object.freeze({
            titre: 'Changer la règle change des notes',
            texte: (nomRegle, n) => `Avec la règle « ${nomRegle} », la note de ${n}\u00a0${n > 1 ? 'étudiant·es' : 'étudiant·e'} change. `
                + 'Aucun niveau inscrit n’est effacé : tu peux revenir à la règle précédente.',
            changer: 'Changer la règle',
            garder: 'Garder la règle actuelle'
        }),
        // 22 déc. 2026, règles 17 et 18 : la même question quand le réglage d'une CIBLE (sa règle, sa jumelle) change des
        // notes. Mots PROPOSÉS (TEXTES-2026-12-22-releve-par-cible.md), calqués sur la confirmation ci-dessus.
        confirmationCibles: Object.freeze({
            titre: 'Changer le réglage d’une cible change des notes',
            texte: (n) => `Avec ces réglages, la note de ${n}\u00a0${n > 1 ? 'étudiant·es' : 'étudiant·e'} change. `
                + 'Aucun niveau inscrit n’est effacé : tu peux revenir aux réglages précédents.',
            changer: 'Changer les réglages',
            garder: 'Garder les réglages actuels'
        }),
        // 22 déc. 2026 : la règle de la pratique n'est plus la seule quand une cible porte la sienne ou a une jumelle.
        // Mots PROPOSÉS (TEXTES-2026-12-22-releve-par-cible.md, E8).
        exceptions: (n) => `Exception : ${n}\u00a0${n > 1 ? 'cibles ont leur propre réglage' : 'cible a son propre réglage'} `
            + '(niveau retenu ou évaluation finale). Il se lit dans les cibles de la pratique.'
    });

    /* ------------------------------------------------------------------ Les motifs, en mots (propositions) */
    const MOTIFS = Object.freeze({
        ECHELLE_INTROUVABLE: 'L’échelle de cette pratique est introuvable dans ce trimestre : aucun niveau ne peut être retenu. Rouvre la pratique dans l’assistant pour la choisir.',
        ECHELLE_VIDE: 'L’échelle de cette pratique n’a aucun niveau : aucun niveau ne peut être retenu.',
        ORDRE_SANS_BORNE: (noms) => `L’ordre des niveaux est illisible : ${noms} n’${noms.indexOf(' et ') !== -1 ? 'ont' : 'a'} pas de borne « Min ». `
            + 'Aucun niveau n’est retenu tant que l’échelle ne dit pas l’ordre de ses niveaux (Conception › Échelles de performance).',
        ORDRE_EGALITE: (a, b) => `L’ordre des niveaux est illisible : « ${a} » et « ${b} » ont la même plage. `
            + 'Aucun niveau n’est retenu tant que l’échelle ne dit pas lequel est le plus haut (Conception › Échelles de performance).',
        ORDRE_CODE_DOUBLE: (code) => `L’ordre des niveaux est illisible : deux niveaux portent le code « ${code} ». `
            + 'Aucun niveau n’est retenu tant que chaque niveau n’a pas son propre code (Conception › Échelles de performance).',
        ORDRE_SANS_OUTIL: 'L’ordre des niveaux ne peut pas être lu : aucun niveau n’est retenu.',
        AUCUNE_CIBLE: 'Cette pratique n’a aucune cible. Rouvre-la dans l’assistant pour dire les cibles du cours.',
        POIDS: (cible) => `Note non calculable : la cible « ${cible} » n’a pas de poids plus grand que zéro. Rouvre la pratique dans l’assistant pour lui en donner un.`,
        VALEUR_MANQUANTE: (niveau, cible) => `Note non calculable : le niveau « ${niveau} », retenu pour la cible « ${cible} », n’a pas de valeur ponctuelle. `
            + 'Donne-lui une valeur dans Conception › Échelles de performance.',
        ATTENTE: (etiquettes) => `Pas encore de note : ${etiquettes.length > 1 ? 'les cibles' : 'la cible'} ${etiquettes.map(e => '« ' + e + ' »').join(', ')} `
            + `${etiquettes.length > 1 ? 'sont' : 'est'} sans donnée. La note se calcule quand chaque cible a un niveau retenu, ou à l’arrêt des notes.`,
        // 22 déc. 2026, règle 17 : mots PROPOSÉS (TEXTES-2026-12-22-releve-par-cible.md).
        A_CONFIRMER: (etiquettes) => `Pas encore de note : ${etiquettes.length > 1 ? 'les cibles' : 'la cible'} ${etiquettes.map(e => '« ' + e + ' »').join(', ')} `
            + `${etiquettes.length > 1 ? 'n’ont' : 'n’a'} qu’un seul résultat. Confirme ce niveau dans la case de la cible, ou inscris un deuxième résultat.`
    });

    /* ------------------------------------------------------------------ Outils */

    function codeNorme(code) {
        return (code === undefined || code === null) ? '' : String(code).trim().toUpperCase();
    }

    function _ordonner(niveaux) {
        if (typeof ordonnerNiveauxParPlage === 'function') return ordonnerNiveauxParPlage(niveaux);   // eslint-disable-line no-undef
        if (typeof window !== 'undefined' && typeof window.ordonnerNiveauxParPlage === 'function') return window.ordonnerNiveauxParPlage(niveaux);
        return null;
    }

    function _valeurPonctuelle(niveau) {
        const f = (typeof valeurNumeriqueDuNiveau === 'function') ? valeurNumeriqueDuNiveau   // eslint-disable-line no-undef
            : ((typeof window !== 'undefined' && typeof window.valeurNumeriqueDuNiveau === 'function') ? window.valeurNumeriqueDuNiveau : null);
        if (!f || !niveau) return null;
        // La valeur PONCTUELLE seule, par la seule source (#527 : jamais le milieu de la plage).
        const v = f(niveau);
        return (typeof v === 'number' && Number.isFinite(v)) ? v : null;
    }

    function _lirePoids(p) {
        if (typeof p === 'number') return p;
        if (p === null || p === undefined) return NaN;
        const t = String(p).trim().replace(',', '.');
        return t === '' ? NaN : Number(t);
    }

    function _nomDuNiveau(n) {
        return n ? String(n.nom || n.code || '') : '';
    }

    /* ------------------------------------------------------------------ L'ordre de l'échelle (règle 6) */

    /**
     * L'ordre des niveaux d'une échelle, par `ordonnerNiveauxParPlage` (seule source). Illisible : un niveau codé sans
     * borne « Min » (l'ordre l'écarte), deux niveaux de même plage (rien ne départage), deux niveaux de même code.
     * @param {Object} echelle
     * @returns {{ok:true, parCode:Map<string,{rang:number, niveau:Object}>, rangMax:number} | {ok:false, motif:string}}
     */
    /** Le motif d'un code porté par deux niveaux, ou null. */
    function _motifCodeDouble(codes) {
        const vus = new Set();
        const double = codes.find(n => { const c = codeNorme(n.code); const deja = vus.has(c); vus.add(c); return deja; });
        return double ? MOTIFS.ORDRE_CODE_DOUBLE(String(double.code).trim()) : null;
    }

    /** Le motif des niveaux que l'ordre écarte (sans borne « Min »), ou null. */
    function _motifSansBorne(codes, ordre) {
        if (ordre.length >= codes.length) return null;
        const ranges = new Set(ordre.map(o => o.code));
        const ecartes = codes.filter(n => !ranges.has(codeNorme(n.code))).map(n => `« ${_nomDuNiveau(n)} »`);
        return MOTIFS.ORDRE_SANS_BORNE(ecartes.length > 1 ? ecartes.slice(0, -1).join(', ') + ' et ' + ecartes[ecartes.length - 1] : ecartes[0]);
    }

    /** Le motif de deux niveaux de même plage (rien ne les départage), ou null. */
    function _motifEgalite(ordre) {
        const borneHaute = (o) => (Number.isFinite(o.max) ? o.max : Infinity);
        const i = ordre.findIndex((b, k) => k > 0 && ordre[k - 1].min === b.min && borneHaute(ordre[k - 1]) === borneHaute(b));
        return i > 0 ? MOTIFS.ORDRE_EGALITE(ordre[i - 1].nom || ordre[i - 1].code, ordre[i].nom || ordre[i].code) : null;
    }

    function ordreDeLEchelle(echelle) {
        if (!echelle || !Array.isArray(echelle.niveaux)) return { ok: false, motif: MOTIFS.ECHELLE_INTROUVABLE };
        const codes = echelle.niveaux.filter(n => n && codeNorme(n.code) !== '');
        if (codes.length === 0) return { ok: false, motif: MOTIFS.ECHELLE_VIDE };
        const double = _motifCodeDouble(codes);
        if (double) return { ok: false, motif: double };
        const ordre = _ordonner(codes);
        if (!Array.isArray(ordre)) return { ok: false, motif: MOTIFS.ORDRE_SANS_OUTIL };
        const illisible = _motifSansBorne(codes, ordre) || _motifEgalite(ordre);
        if (illisible) return { ok: false, motif: illisible };
        const parCode = new Map();
        ordre.forEach(o => {
            const niveau = codes.find(n => codeNorme(n.code) === o.code);
            parCode.set(o.code, { rang: o.rang, niveau });
        });
        return { ok: true, parCode, rangMax: ordre.length };
    }

    /* ------------------------------------------------------------------ Le niveau retenu (règles 1, 2, 3, 6) */

    function _plusAncienneDAbord(a, b) {
        return String(a.date || '').localeCompare(String(b.date || ''))
            || String(a.horodatage || '').localeCompare(String(b.horodatage || ''));
    }

    /** Règle 0 : la règle que porte une configuration ; absente ou inconnue, « meilleur ». */
    function lireRegleRetenu(configuration) {
        return (configuration && configuration.niveauRetenu === REGLES_RETENU.RECENT) ? REGLES_RETENU.RECENT : REGLES_RETENU.MEILLEUR;
    }

    /** Règle 17 : la règle d'UNE cible ; sans réglage (ou inconnu), celle de la pratique (`reglePratique`, règle 0). */
    function regleDeLaCible(cible, reglePratique) {
        const v = cible ? cible.niveauRetenu : null;
        if (v === REGLES_CIBLE.DEUXIEME || v === REGLES_CIBLE.RECENT || v === REGLES_CIBLE.MEILLEUR) return v;
        return reglePratique === REGLES_RETENU.RECENT ? REGLES_RETENU.RECENT : REGLES_RETENU.MEILLEUR;
    }

    /**
     * Le niveau retenu d'UNE case, à partir de son historique (`InscriptionsCibles.historiqueDeLaCase`).
     * @param {Array<{inscription, annulation}>} historique
     * @param {Object} ordre - le résultat de `ordreDeLEchelle`
     * @param {string} [regle] - `REGLES_CIBLE` ; absente ou inconnue : « meilleur » (règle 0)
     * @param {{codeSansDonnee?:string, confirmations?:Map}} [options] - règle 17, lues seulement sous « deuxieme » : le
     *   code du niveau « sans donnée » (il ne compte pas comme un résultat) et les niveaux confirmés
     *   (`InscriptionsCibles.confirmationsParInscription`). Sous « deuxieme », la ligne porte aussi `aConfirmer`,
     *   `provisoire`, `provisoireNiveau`, `provisoireRang`, `confirme` et `plusHautUneFois`.
     * @returns {{retenu:Object|null, niveau:Object|null, rang:number|null, dernier:Object|null, dernierNiveau:Object|null,
     *            dernierPlusBas:boolean, plusHaut:Object|null, plusHautNiveau:Object|null, plusHautDemontre:boolean,
     *            regle:string, actives:number, remarques:number, annulees:number, horsEchelle:number}}
     *   `dernierPlusBas` : le dernier niveau lu est plus bas que le retenu (seulement sous « meilleur ») ;
     *   `plusHautDemontre` : un niveau plus élevé que le retenu a déjà été démontré (`plusHaut`, la première inscription
     *   qui l'a démontré ; seulement sous « recent »).
     */
    function retenirDansLHistorique(historique, ordre, regle, options) {
        const r = regle === REGLES_CIBLE.DEUXIEME ? REGLES_CIBLE.DEUXIEME
            : (regle === REGLES_RETENU.RECENT ? REGLES_RETENU.RECENT : REGLES_RETENU.MEILLEUR);
        const h = Array.isArray(historique) ? historique : [];
        const actives = h.filter(x => x && x.inscription && !x.annulation).map(x => x.inscription);
        const IC = (typeof window !== 'undefined') ? window.InscriptionsCibles : null;
        const lireNiveau = (v) => (IC ? IC.lireNiveau(v) : ((v === undefined || v === null || String(v) === '') ? null : String(v)));
        const avecNiveau = actives.filter(i => lireNiveau(i.niveau) !== null);
        const base = { retenu: null, niveau: null, rang: null, dernier: null, dernierNiveau: null, dernierPlusBas: false,
            plusHaut: null, plusHautNiveau: null, plusHautDemontre: false, regle: r,
            actives: actives.length, remarques: actives.length - avecNiveau.length, annulees: h.length - actives.length, horsEchelle: 0 };
        if (!ordre || !ordre.ok) return base;
        // Règle 6 : un code absent de l'échelle n'est pas lu.
        const lues = avecNiveau.map(i => ({ i, o: ordre.parCode.get(codeNorme(i.niveau)) })).filter(x => !!x.o);
        base.horsEchelle = avecNiveau.length - lues.length;
        if (lues.length === 0) return base;
        if (r === REGLES_CIBLE.DEUXIEME) return _retenirLeDeuxieme(base, lues, options);
        // Règle 1 : le meilleur ; entre deux du même niveau, la première qui l'a démontré.
        const rangMax = Math.max.apply(null, lues.map(x => x.o.rang));
        const meilleur = lues.filter(x => x.o.rang === rangMax).sort((a, b) => _plusAncienneDAbord(a.i, b.i))[0];
        // Le dernier niveau inscrit (lu) : la date de la trace, puis le moment de l'écriture, le plus tard d'abord.
        const dernier = lues.slice().sort((a, b) => _plusAncienneDAbord(b.i, a.i))[0];
        // Règle 0 : le retenu est le meilleur, ou le dernier.
        const retenu = r === REGLES_RETENU.RECENT ? dernier : meilleur;
        return Object.assign(base, { retenu: retenu.i, niveau: retenu.o.niveau, rang: retenu.o.rang,
            dernier: dernier.i, dernierNiveau: dernier.o.niveau, dernierPlusBas: dernier.o.rang < retenu.o.rang,
            plusHaut: meilleur.i, plusHautNiveau: meilleur.o.niveau, plusHautDemontre: rangMax > retenu.o.rang });
    }

    /**
     * Règle 17, « le deuxième meilleur niveau ». `lues` : les inscriptions non annulées dont le niveau est dans l'échelle.
     * Les résultats sont rangés du plus haut au plus bas (entre deux du même niveau, le plus ancien d'abord) : le retenu
     * est le DEUXIÈME. Un seul résultat : rien n'est retenu, sauf s'il est confirmé.
     */
    function _retenirLeDeuxieme(base, lues, options) {
        const o = options || {};
        const sansDonnee = codeNorme(o.codeSansDonnee);
        const resultats = lues.filter(x => sansDonnee === '' || codeNorme(x.i.niveau) !== sansDonnee)
            .sort((a, b) => (b.o.rang - a.o.rang) || _plusAncienneDAbord(a.i, b.i));
        Object.assign(base, { aConfirmer: false, provisoire: null, provisoireNiveau: null, provisoireRang: null, confirme: null, plusHautUneFois: false });
        if (resultats.length === 0) return base;   // seulement du « sans donnée » inscrit : une cible sans donnée
        const dernier = resultats.slice().sort((a, b) => _plusAncienneDAbord(b.i, a.i))[0];
        const lu = { dernier: dernier.i, dernierNiveau: dernier.o.niveau, plusHaut: resultats[0].i, plusHautNiveau: resultats[0].o.niveau };
        if (resultats.length === 1) {
            const seul = resultats[0];
            const confirmation = (o.confirmations && typeof o.confirmations.get === 'function') ? (o.confirmations.get(seul.i.id) || null) : null;
            if (!confirmation) return Object.assign(base, lu, { aConfirmer: true, provisoire: seul.i, provisoireNiveau: seul.o.niveau, provisoireRang: seul.o.rang });
            return Object.assign(base, lu, { retenu: seul.i, niveau: seul.o.niveau, rang: seul.o.rang, confirme: confirmation });
        }
        const retenu = resultats[1];
        return Object.assign(base, lu, { retenu: retenu.i, niveau: retenu.o.niveau, rang: retenu.o.rang, plusHautUneFois: resultats[0].o.rang > retenu.o.rang });
    }

    /**
     * Règle 18 : la cible du TRIMESTRE prend le niveau de sa jumelle de la FINALE s'il est plus haut, jamais l'inverse.
     * Chaque ligne jumelée dit son rôle (`jumelle`) ; celle du trimestre garde ce qu'elle retenait seule (`propre`).
     */
    function _appliquerLesJumelles(lignes) {
        const parId = new Map(lignes.map(l => [l.cible.id, l]));
        lignes.forEach(finale => {
            const trimestre = finale.cible.jumelleId ? parId.get(finale.cible.jumelleId) : null;
            if (!trimestre || trimestre === finale || trimestre.jumelle) return;
            finale.jumelle = { role: 'finale', cibleId: trimestre.cible.id };
            trimestre.jumelle = { role: 'trimestre', cibleId: finale.cible.id };
            trimestre.propre = { retenu: trimestre.retenu, niveau: trimestre.niveau, rang: trimestre.rang, sansDonnee: trimestre.sansDonnee,
                sansDonneeInscrit: trimestre.sansDonneeInscrit, aConfirmer: trimestre.aConfirmer === true, confirme: trimestre.confirme || null };
            trimestre.remplaceParFinale = false;
            if (!finale.retenu || finale.sansDonnee) return;
            // Ce que le trimestre porte déjà : son niveau retenu ; sinon son seul résultat, à confirmer ; sinon rien.
            const rangDuTrimestre = (trimestre.retenu && !trimestre.sansDonnee) ? trimestre.rang
                : (trimestre.aConfirmer ? trimestre.provisoireRang : null);
            if (rangDuTrimestre !== null && finale.rang <= rangDuTrimestre) return;
            Object.assign(trimestre, { retenu: finale.retenu, niveau: finale.niveau, rang: finale.rang, sansDonnee: false,
                sansDonneeInscrit: false, aConfirmer: false, confirme: null, remplaceParFinale: true });
        });
        return lignes;
    }

    /**
     * Le niveau retenu de chaque cible pour un·e étudiant·e. Pure.
     * @param {{liste:Array, da:string, ensembleId:string, cibles:Array, echelle:Object, codeSansDonnee:string, regle:string}} p
     *   `regle` : la règle 0 (`lireRegleRetenu(configuration)`) ; absente, « meilleur ». Chaque cible peut porter la
     *   sienne (règle 17) ; les cibles jumelées se lisent ensemble (règle 18).
     * @returns {{ordre:Object, regle:string, lignes:Array<Object>}} une ligne par cible, dans l'ordre de l'ensemble :
     *   { cible, historique, retenu, niveau, rang, dernier, dernierNiveau, dernierPlusBas, plusHaut, plusHautNiveau,
     *     plusHautDemontre, regle, actives, remarques, annulees, horsEchelle, sansDonnee, sansDonneeInscrit }
     */
    /** Combien de cibles portent leur propre réglage (règle 17 ou 18) ; la phrase qui le dit, ou '' s'il n'y en a pas. */
    function phraseDesExceptions(cibles) {
        const n = (Array.isArray(cibles) ? cibles : []).filter(c => c && (Object.values(REGLES_CIBLE).indexOf(c.niveauRetenu) !== -1 || c.jumelleId)).length;
        return n > 0 ? TEXTES_REGLE.exceptions(n) : '';
    }

    function retenirParCible(p) {
        const q = p || {};
        const IC = window.InscriptionsCibles;
        const ordre = ordreDeLEchelle(q.echelle);
        const regle = q.regle === REGLES_RETENU.RECENT ? REGLES_RETENU.RECENT : REGLES_RETENU.MEILLEUR;
        const sansDonneeCode = codeNorme(q.codeSansDonnee);
        let confirmations = null;
        const lignes = (Array.isArray(q.cibles) ? q.cibles : []).map(cible => {
            const historique = IC.historiqueDeLaCase(q.liste, q.da, q.ensembleId, cible.id);
            const regleCible = regleDeLaCible(cible, regle);
            // Les confirmations ne se lisent que sous « deuxieme » (règle 17) : une seule lecture de la liste, au besoin.
            if (regleCible === REGLES_CIBLE.DEUXIEME && !confirmations) {
                confirmations = (typeof IC.confirmationsParInscription === 'function') ? IC.confirmationsParInscription(q.liste) : new Map();
            }
            const r = retenirDansLHistorique(historique, ordre, regleCible, { codeSansDonnee: sansDonneeCode, confirmations });
            const sansDonneeInscrit = !!r.retenu && sansDonneeCode !== '' && codeNorme(r.retenu.niveau) === sansDonneeCode;
            return Object.assign({ cible, historique }, r, { sansDonnee: !r.retenu || sansDonneeInscrit, sansDonneeInscrit });
        });
        return { ordre, regle, lignes: _appliquerLesJumelles(lignes) };
    }

    /* ------------------------------------------------------------------ Le double seuil (règle 8) */

    function _borne(v, defaut) {
        const n = (typeof v === 'number') ? v : Number(String(v == null ? '' : v).trim().replace(',', '.'));
        return (String(v == null ? '' : v).trim() !== '' && Number.isFinite(n) && n >= 0 && n <= 100) ? n : defaut;
    }

    /** Le réglage du double seuil d'une configuration : éteint d'office, 60 et 55 d'office. */
    function lireDoubleSeuil(configuration) {
        const d = (configuration && configuration.doubleSeuil) || {};
        return { actif: d.actif === true, seuil: _borne(d.seuil, DOUBLE_SEUIL_DEFAUT.seuil), plafond: _borne(d.plafond, DOUBLE_SEUIL_DEFAUT.plafond) };
    }

    /** Vrai si au moins une cible est terminale : sans elle, le double seuil ne peut pas s'allumer. */
    function aDesCiblesTerminales(cibles) {
        return (Array.isArray(cibles) ? cibles : []).some(c => c && c.terminale === true);
    }

    /* ------------------------------------------------------------------ La note (règles 7 à 12) */

    function _moyennePonderee(lignes) {
        const poids = lignes.reduce((s, l) => s + l.poids, 0);
        return poids > 0 ? lignes.reduce((s, l) => s + l.valeur * l.poids, 0) / poids : null;
    }

    /**
     * La note d'un·e étudiant·e à partir des niveaux retenus. Pure.
     * @param {{retenue:{ordre, lignes}, notesFinales:boolean, doubleSeuil:{actif, seuil, plafond}}} p
     * @returns {{etat:string, note:number|null, moyenne:number|null, motif:string|null, enAttente:Array, lignes:Array,
     *            terminales:{moyenne:number|null, nombre:number}, doubleSeuil:Object, plafonnement:Object|null, notesFinales:boolean,
     *            provisoire:{note, moyenne, evaluees, total, plafonnement}|null}}
     *   `lignes` : { cible, niveau, valeur, poids, part, compte: 'retenu' | 'zero-arret' | 'attente' }
     */
    function calculerNote(p) {
        const q = p || {};
        const retenue = q.retenue || { ordre: { ok: false, motif: MOTIFS.ECHELLE_INTROUVABLE }, lignes: [] };
        const notesFinales = q.notesFinales === true;
        const ds = Object.assign({}, DOUBLE_SEUIL_DEFAUT, q.doubleSeuil || {});
        const resultat = { etat: ETATS.NON_CALCULABLE, note: null, moyenne: null, motif: null, enAttente: [], lignes: [],
            terminales: { moyenne: null, nombre: 0 }, doubleSeuil: ds, plafonnement: null, notesFinales, provisoire: null, aConfirmer: [] };
        if (!retenue.ordre || !retenue.ordre.ok) { resultat.motif = (retenue.ordre && retenue.ordre.motif) || MOTIFS.ECHELLE_INTROUVABLE; return resultat; }
        if (retenue.lignes.length === 0) { resultat.motif = MOTIFS.AUCUNE_CIBLE; return resultat; }
        const lu = _lignesDeLaNote(retenue.lignes, notesFinales);
        resultat.lignes = lu.lignes;
        resultat.enAttente = lu.enAttente;
        resultat.aConfirmer = lu.aConfirmer;
        if (lu.motifPoids) { resultat.lignes = []; resultat.motif = lu.motifPoids; return resultat; }
        // Règle 12 : une valeur ponctuelle manquante l'emporte sur l'attente — la note ne pourrait pas se faire non plus.
        const manquante = resultat.lignes.find(l => l.compte === 'retenu' && l.valeur === null);
        if (manquante) { resultat.motif = MOTIFS.VALEUR_MANQUANTE(_nomDuNiveau(manquante.niveau), manquante.cible.etiquette); return resultat; }
        if (resultat.enAttente.length) {
            resultat.etat = ETATS.ATTENTE;
            resultat.motif = _motifDeLAttente(resultat.enAttente, resultat.aConfirmer);
            resultat.provisoire = _noteProvisoire(resultat.lignes, ds);
            return resultat;
        }
        resultat.moyenne = _moyennePonderee(resultat.lignes);
        const terminales = resultat.lignes.filter(l => l.cible.terminale === true);
        resultat.terminales = { moyenne: terminales.length ? _moyennePonderee(terminales) : null, nombre: terminales.length };
        resultat.plafonnement = _secondSeuil(ds, resultat.moyenne, resultat.terminales);
        resultat.etat = ETATS.NOTE;
        resultat.note = (resultat.plafonnement && resultat.plafonnement.sousLeSeuil) ? Math.min(resultat.moyenne, ds.plafond) : resultat.moyenne;
        return resultat;
    }

    /** Le motif d'une note en attente : les cibles sans donnée (règle 9), puis celles qui sont à confirmer (règle 17). */
    function _motifDeLAttente(enAttente, aConfirmer) {
        const sansDonnee = enAttente.filter(c => aConfirmer.indexOf(c) === -1);
        if (sansDonnee.length === 0) return MOTIFS.A_CONFIRMER(aConfirmer.map(c => c.etiquette));
        if (aConfirmer.length === 0) return MOTIFS.ATTENTE(sansDonnee.map(c => c.etiquette));
        return MOTIFS.ATTENTE(sansDonnee.map(c => c.etiquette)) + ' ' + MOTIFS.A_CONFIRMER(aConfirmer.map(c => c.etiquette));
    }

    /**
     * Règle 16, LA NOTE PROVISOIRE (8 déc. 2026, décisions de Grégoire, 21 h 48 à 21 h 50 ; fiche
     * FICHE-2026-12-08-note-provisoire-par-standards.md). La règle 9 (F7) reste : l'état demeure « en attente » et `note`
     * reste null. À côté, pour les écrans de l'enseignant·e seulement (ni export ni rétroaction) : la moyenne pondérée des
     * SEULES cibles qui ont un niveau retenu, avec leur nombre et le nombre de cibles. Le double seuil s'y applique sur les
     * terminales déjà évaluées ; aucune terminale évaluée, aucun plafond (règle 8, inchangée). Aucune cible évaluée : null.
     * @returns {{note:number, moyenne:number, evaluees:number, total:number, plafonnement:Object|null}|null}
     */
    function _noteProvisoire(lignes, ds) {
        // Règle 17 : à l'arrêt des notes, une cible « à confirmer » garde la note en attente ; les cibles sans donnée y
        // comptent déjà pour 0 % (règle 10), et la note provisoire les compte de même. Pendant la session, aucune ligne
        // n'est « zero-arret » : rien ne change.
        const evaluees = lignes.filter(l => l.compte === 'retenu' || l.compte === 'zero-arret');
        if (!evaluees.some(l => l.compte === 'retenu')) return null;
        const moyenne = _moyennePonderee(evaluees);
        if (moyenne === null) return null;
        const terminales = evaluees.filter(l => l.cible.terminale === true);
        const lues = { moyenne: terminales.length ? _moyennePonderee(terminales) : null, nombre: terminales.length };
        const plafonnement = _secondSeuil(ds, moyenne, lues);
        const note = (plafonnement && plafonnement.sousLeSeuil) ? Math.min(moyenne, ds.plafond) : moyenne;
        return { note, moyenne, evaluees: evaluees.length, total: lignes.length, plafonnement };
    }

    /**
     * Les lignes de la note : chaque cible, sa valeur ponctuelle et son poids. Règles 9, 10, 11 : une cible sans donnée est
     * en attente pendant la session, 0 % à l'arrêt des notes. Un poids qui n'est pas plus grand que zéro rend son motif.
     * Règle 17 : une cible « à confirmer » est en attente, et le reste à l'arrêt des notes (jamais 0 % en silence).
     * @returns {{lignes:Array, enAttente:Array, aConfirmer:Array, motifPoids:string|null}}
     */
    function _lignesDeLaNote(lignesRetenues, notesFinales) {
        const lignes = [], enAttente = [], aConfirmer = [];
        for (const l of lignesRetenues) {
            const poids = _lirePoids(l.cible.poids);
            if (!(poids > 0)) return { lignes, enAttente, aConfirmer, motifPoids: MOTIFS.POIDS(l.cible.etiquette) };
            const base = { cible: l.cible, niveau: l.niveau, poids };
            if (!l.sansDonnee) lignes.push(Object.assign(base, { valeur: _valeurPonctuelle(l.niveau), compte: 'retenu' }));
            else if (l.aConfirmer === true) { lignes.push(Object.assign(base, { valeur: null, compte: 'attente' })); enAttente.push(l.cible); aConfirmer.push(l.cible); }
            else if (notesFinales) lignes.push(Object.assign(base, { valeur: 0, compte: 'zero-arret' }));
            else { lignes.push(Object.assign(base, { valeur: null, compte: 'attente' })); enAttente.push(l.cible); }
        }
        const total = lignes.reduce((s, l) => s + l.poids, 0);
        lignes.forEach(l => { l.part = total > 0 ? l.poids / total * 100 : null; });
        return { lignes, enAttente, aConfirmer, motifPoids: null };
    }

    /** Règle 8 : le second seuil, allumé ET au moins une terminale ; « inférieure » est strict. Sinon null. */
    function _secondSeuil(ds, moyenne, terminales) {
        if (!ds.actif || terminales.nombre === 0) return null;
        const sous = terminales.moyenne < ds.seuil;
        return { seuil: ds.seuil, plafond: ds.plafond, moyenneTerminales: terminales.moyenne, sousLeSeuil: sous, applique: sous && moyenne > ds.plafond };
    }

    /* ------------------------------------------------------------------ Lire le stockage (la pratique d'un·e étudiant·e) */

    function _echelleDe(id) {
        if (!id) return null;
        const resolue = (typeof obtenirEchelleResolue === 'function') ? obtenirEchelleResolue(id) : null;   // eslint-disable-line no-undef
        if (resolue && Array.isArray(resolue.niveaux)) return resolue;
        const liste = (typeof db !== 'undefined' && typeof cle === 'function') ? (db.getSync(cle('echellesTemplates'), []) || []) : [];   // eslint-disable-line no-undef
        return (Array.isArray(liste) ? liste : []).find(e => e && e.id === id) || null;
    }

    /**
     * Tout ce que la pratique dit d'un·e étudiant·e : les cibles, l'échelle, le niveau retenu de chaque cible, la note.
     * Lecture seule. `liste` : les inscriptions déjà lues (un rendu qui boucle sur la classe les lit une fois).
     * @param {Object} configuration - `pratique.configuration` ({ type: 'cibles', ensembleCiblesId, echelleId, niveauSansDonnee,
     *   notesFinales, doubleSeuil, niveauRetenu })
     * @param {string} da
     * @param {Array} [liste]
     * @param {{ensembles?:Object, inscriptions?:Object, echelle?:function(string):Object}} [magasins] - 2 déc. 2026, lot 1
     *   de l'orthopédagogie : où lire l'ensemble, les inscriptions et l'échelle. Absent, ou une pièce absente : le
     *   trimestre, comme toujours.
     */
    function lireEleve(configuration, da, liste, magasins) {
        const conf = configuration || {};
        const m = magasins || {};
        const EC = window.EnsemblesCibles;
        const ensemble = EC ? EC.lireParId(conf.ensembleCiblesId, m.ensembles) : null;
        const cibles = ensemble ? EC.normaliserCibles(ensemble.cibles) : [];
        const echelle = (typeof m.echelle === 'function') ? (m.echelle(conf.echelleId) || null) : _echelleDe(conf.echelleId);
        const codeSansDonnee = conf.niveauSansDonnee == null ? '' : String(conf.niveauSansDonnee);
        const niveauSansDonnee = (echelle && Array.isArray(echelle.niveaux))
            ? (echelle.niveaux.find(n => n && codeSansDonnee !== '' && codeNorme(n.code) === codeNorme(codeSansDonnee)) || null) : null;
        const doubleSeuil = lireDoubleSeuil(conf);
        const notesFinales = conf.notesFinales === true;
        const regle = lireRegleRetenu(conf);
        const base = { ensemble, cibles, echelle, codeSansDonnee, niveauSansDonnee, doubleSeuil, notesFinales, regle };
        if (!ensemble) {
            const motif = EC ? EC.MOTIFS.INTROUVABLE : MOTIFS.AUCUNE_CIBLE;
            return Object.assign(base, { retenue: { ordre: { ok: false, motif }, regle, lignes: [] },
                note: { etat: ETATS.NON_CALCULABLE, note: null, motif, enAttente: [], aConfirmer: [], lignes: [], plafonnement: null, notesFinales, doubleSeuil } });
        }
        const inscriptions = Array.isArray(liste) ? liste : (window.InscriptionsCibles ? window.InscriptionsCibles.lireToutes(m.inscriptions) : []);
        const retenue = retenirParCible({ liste: inscriptions, da, ensembleId: ensemble.id, cibles, echelle, codeSansDonnee, regle });
        const note = calculerNote({ retenue, notesFinales, doubleSeuil });
        return Object.assign(base, { retenue, note });
    }

    /** Deux notes sont-elles la même ? Le même état, et le même nombre (ou aucun). */
    function _memeNote(a, b) {
        if (!a || !b || a.etat !== b.etat) return false;
        if (typeof a.note !== 'number' || typeof b.note !== 'number') return a.note === b.note;
        return Math.abs(a.note - b.note) < 1e-9;
    }

    /**
     * Règle 0, au moment de changer le réglage : les étudiant·es dont la NOTE change si la pratique passe à `regle`. Le
     * compte se fait par le calcul lui-même (`lireEleve`, une fois avec la règle actuelle, une fois avec l'autre), sur
     * chaque étudiant·e qui porte au moins une inscription dans l'ensemble de cibles de la pratique : sans inscription, rien
     * n'est retenu sous l'une ni sous l'autre règle. Une note « change » quand son état change (une note, en attente, non
     * calculable) ou quand son nombre change. Lecture seule.
     * @param {Object} configuration - la configuration enregistrée
     * @param {string} regle - la règle visée
     * @param {Array} [liste] - les inscriptions déjà lues
     * @returns {{nombre:number, das:Array<string>}}
     */
    function notesQuiChangent(configuration, regle, liste) {
        const conf = configuration || {};
        const visee = regle === REGLES_RETENU.RECENT ? REGLES_RETENU.RECENT : REGLES_RETENU.MEILLEUR;
        if (visee === lireRegleRetenu(conf) || !conf.ensembleCiblesId) return { nombre: 0, das: [] };
        const inscriptions = Array.isArray(liste) ? liste : (window.InscriptionsCibles ? window.InscriptionsCibles.lireToutes() : []);
        const das = [];
        (Array.isArray(inscriptions) ? inscriptions : []).forEach(e => {
            if (e && e.ensembleId === conf.ensembleCiblesId && e.da != null && das.indexOf(String(e.da)) < 0) das.push(String(e.da));
        });
        const autre = Object.assign({}, conf, { niveauRetenu: visee });
        const changent = das.filter(da => !_memeNote(lireEleve(conf, da, inscriptions).note, lireEleve(autre, da, inscriptions).note));
        return { nombre: changent.length, das: changent };
    }

    /**
     * Règles 17 et 18, au moment d'enregistrer les cibles : les étudiant·es dont la NOTE change si les cibles DÉJÀ RANGÉES
     * prennent la règle et la jumelle que `nouvelles` leur donne. Rien d'autre n'est comparé (ni un poids, ni une cible
     * ajoutée ou retirée : ces changements ont leurs propres questions, ou n'en ont jamais eu). Le compte se fait par le
     * calcul lui-même, comme `notesQuiChangent`. Lecture seule.
     * @param {Object} configuration - la configuration enregistrée
     * @param {Array} nouvelles - les cibles à écrire
     * @param {Array} [liste] - les inscriptions déjà lues
     * @returns {{nombre:number, das:Array<string>}}
     */
    function notesQuiChangentParCible(configuration, nouvelles, liste) {
        const conf = configuration || {};
        const EC = window.EnsemblesCibles;
        const ensemble = (EC && conf.ensembleCiblesId) ? EC.lireParId(conf.ensembleCiblesId) : null;
        if (!ensemble) return { nombre: 0, das: [] };
        const anciennes = EC.normaliserCibles(ensemble.cibles);
        const parId = new Map(EC.normaliserCibles(nouvelles).map(c => [c.id, c]));
        const visees = EC.normaliserCibles(anciennes.map(c => {
            const n = parId.get(c.id);
            if (!n) return c;
            const copie = Object.assign({}, c);
            delete copie.niveauRetenu;
            delete copie.jumelleId;
            if (n.niveauRetenu) copie.niveauRetenu = n.niveauRetenu;
            if (n.jumelleId) copie.jumelleId = n.jumelleId;
            return copie;
        }));
        const reglages = (cibles) => JSON.stringify(cibles.map(c => [c.id, c.niveauRetenu || '', c.jumelleId || '']));
        if (reglages(anciennes) === reglages(visees)) return { nombre: 0, das: [] };
        const inscriptions = Array.isArray(liste) ? liste : (window.InscriptionsCibles ? window.InscriptionsCibles.lireToutes() : []);
        const das = [];
        (Array.isArray(inscriptions) ? inscriptions : []).forEach(e => {
            if (e && e.type === 'inscription' && e.ensembleId === ensemble.id && e.da != null && das.indexOf(String(e.da)) < 0) das.push(String(e.da));
        });
        const echelle = _echelleDe(conf.echelleId);
        const noteAvec = (cibles, da) => calculerNote({ retenue: retenirParCible({ liste: inscriptions, da, ensembleId: ensemble.id, cibles, echelle,
            codeSansDonnee: conf.niveauSansDonnee == null ? '' : String(conf.niveauSansDonnee), regle: lireRegleRetenu(conf) }),
            notesFinales: conf.notesFinales === true, doubleSeuil: lireDoubleSeuil(conf) });
        const changent = das.filter(da => !_memeNote(noteAvec(anciennes, da), noteAvec(visees, da)));
        return { nombre: changent.length, das: changent };
    }

    /** Le nom à montrer pour une cible sans donnée : celui du niveau « sans donnée » de l'échelle (règle 3). */
    function nomSansDonnee(eleve) {
        return (eleve && eleve.niveauSansDonnee) ? _nomDuNiveau(eleve.niveauSansDonnee) : 'sans donnée';
    }

    window.NoteCibles = {
        ETATS,
        MOTIFS,
        DOUBLE_SEUIL_DEFAUT,
        REGLES_RETENU,
        REGLES_CIBLE,
        regleDeLaCible,
        TEXTES_REGLE,
        codeNorme,
        ordreDeLEchelle,
        lireRegleRetenu,
        retenirDansLHistorique,
        retenirParCible,
        notesQuiChangent,
        notesQuiChangentParCible, phraseDesExceptions: phraseDesExceptions,
        lireDoubleSeuil,
        aDesCiblesTerminales,
        calculerNote,
        lireEleve,
        nomSansDonnee
    };
})();
