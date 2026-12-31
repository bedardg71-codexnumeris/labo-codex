/**
 * LES QUESTIONS D'UNE PRATIQUE DE NOTATION (31 déc. 2026) : UNE SEULE SOURCE pour la démarche « Construire une note » et,
 * en 1.320, pour l'assistant du parcours « Choisir ta pratique de notation ».
 * Grégoire, 31 déc., 12 h 54 : « Il faudrait que les questions soient les mêmes dans les deux et que les conséquences
 * soient les mêmes dans les deux. » 13 h 07 : « on ne doit rien coder en dur, évidemment. C'est l'utilisateur qui fait le
 * choix des paramètres. »
 * Donc : aucune valeur de départ ici. `manquantes` nomme les questions sans réponse. `lire` rend ce que le calcul fait déjà
 * d'une pratique ; `poser` n'écrit que les réponses reçues. Ce module ne lit ni n'écrit aucun magasin et ne dessine rien.
 * Les clés des réponses sont celles de l'assistant (js/wizard-pratique-v2.js).
 */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        reprise: 'Une production peut-elle être reprise ?',
        resultats: 'Quels résultats comptent dans la note ?',
        nonRecevable: 'Quand tu marques une production non recevable (plagiat, IA non autorisée), que devient-elle dans la note\u00a0?',
        nonRemis: 'Quand tu inscris qu\'un travail n\'a pas été remis, que devient-il dans la note\u00a0?',
        verrou: 'Une évaluation doit-elle être réussie\u00a0?',
        verrouOui: 'Oui, une évaluation doit être réussie', verrouOuiAide: 'Sous ton seuil, la note finale ne dépasse pas un maximum que tu fixes.',
        verrouNon: 'Non, aucune', verrouNonAide: 'La note finale reste celle que le cumul donne.',
        verrouNom: 'Nom de l\'évaluation à réussir', verrouNomAide: 'Écris le nom exact que cette production porte dans ton tableau.',
        verrouSeuil: 'Seuil minimum requis (%)', verrouPlafond: 'Note maximale si seuil non atteint (%)',
        acceptable: 'À partir de quel pourcentage une production est-elle acceptable\u00a0?',
        acceptableAide: 'De 50 à 100. À 100\u00a0%, toutes les exigences doivent être respectées.',
        reussite: 'Seuil minimal de réussite (%)', reussiteAide: 'Sous ce seuil, les travaux qui manquent pour réussir passent en priorité dans le suivi. Aucun effet sur la note.',
        maitrise: 'Seuil de maîtrise (%)', maitriseAide: 'Une note à ce seuil ou au-dessus se lit comme une maîtrise dans le suivi. Aucun effet sur la note.',
        echelle: 'Quelle échelle emploies-tu\u00a0?', echelleAide: 'Elle fixe la valeur de chaque niveau.',
        sansDonnee: 'Quel niveau veut dire « sans donnée »\u00a0?', sansDonneeAide: 'Seuls les niveaux qui valent 0\u00a0% peuvent dire « sans donnée ».',
        poids: 'Tes cibles ont-elles le même poids dans la note\u00a0?',
        poidsEgaux: 'Oui, le même poids', poidsEgauxAide: 'Chaque cible compte autant que les autres.',
        poidsDistincts: 'Non, j\'écris le poids de chacune', poidsDistinctsAide: 'Une cible de poids 2 compte deux fois plus qu\'une cible de poids 1.',
        grille: 'Quelle grille emploies-tu\u00a0? (facultatif)', grilleAide: 'Elle ne change pas la note.'
    });

    /** Le nom court de chaque question, pour dire laquelle attend une réponse. */
    const COURTS = Object.freeze({
        resultatsQuiComptent: 'les résultats qui comptent', nbArtefactsRetenus: 'le nombre de productions retenues', repriseCompte: 'le résultat qui compte après une reprise',
        inscription: 'la façon d\'inscrire les résultats', echelleId: 'l\'échelle', niveauSansDonnee: 'le niveau « sans donnée »', sortCopieNonRecevable: 'la production non recevable',
        sortNonRemis: 'le travail non remis', evaluationAReussir: 'l\'évaluation à réussir', nomEvalVerrouillee: 'le nom de l\'évaluation à réussir', seuilVerrou: 'son seuil',
        plafondVerrou: 'la note maximale sous ce seuil', seuilAcceptabilite: 'le pourcentage d\'une production acceptable', seuilReussiteSpe: 'le seuil minimal de réussite',
        seuilExcellenceSpe: 'le seuil de maîtrise', niveauRetenuCibles: 'le niveau qui compte pour chaque cible', poidsEgaux: 'le poids des cibles', poidsCibles: 'le poids de chaque cible'
    });

    /** Le titre d'une règle dans une pratique existante, quand la question serait longue à relire : ceux de l'assistant. */
    const TITRES = Object.freeze({ sortCopieNonRecevable: 'Une production non recevable', sortNonRemis: 'Un travail non remis', seuilAcceptabilite: 'Une production est acceptable à partir de' });

    const motsDeLaDemarche = () => (window.VueSimple && window.VueSimple.MOTS) || null;
    const choix = (valeur, libelle, description) => ({ valeur, libelle, description: description || '' });

    /** #1176 : textes validés par Grégoire, mot pour mot (9 nov. 2026) ; égaux à `optionsSortCopieNonRecevable` (sentinelle). */
    const EFFETS_NON_RECEVABLE = {
        sommative: ['Elle n\'entre pas dans la moyenne, comme une production non remise.', 'Elle compte pour 0 dans la moyenne.'],
        specifications: ['Elle compte comme un travail non remis.', 'Elle compte comme un travail non satisfaisant.'],
        standards: ['Elle manque au portfolio, comme une production non remise. Une terminale écartée laisse la note provisoire, puis vaut 0 une fois les notes finales cochées.',
            'Elle entre au portfolio avec 0 ; en « N meilleures », ce 0 ne compte que s\'il te manque des productions. Une terminale vaut 0.']
    };

    const pourcent = (question, aide, min) => () => ({ type: 'nombre', question, aide, min, max: 100 });

    /** Chaque question, dite pour ces réponses. Les textes qui existaient déjà sont lus là où ils vivent. */
    const CATALOGUE = {
        repriseOfferte: () => ({ type: 'oui-non', question: MOTS.reprise, libelle: motsDeLaDemarche().hybride.reprise, aide: motsDeLaDemarche().hybride.repriseAide }),
        resultatsQuiComptent: () => ({ type: 'choix', question: MOTS.resultats, choix: motsDeLaDemarche().hybride.selections.map((s) => choix(s.methode, s.mot, s.aide)) }),
        nbArtefactsRetenus: () => ({ type: 'nombre', question: motsDeLaDemarche().regleNombre, aide: '', min: 1, max: 99 }),
        repriseCompte: () => { const R = motsDeLaDemarche().repriseCompte; return { type: 'choix', question: R.question, choix: [choix('meilleur', R.meilleur), choix('reprise', R.reprise)] }; },
        inscription: () => { const I = motsDeLaDemarche().inscription; return { type: 'choix', question: I.question, choix: [choix('points', I.points), choix('niveaux', I.niveaux)] }; },
        echelleId: () => ({ type: 'echelle', question: MOTS.echelle, aide: MOTS.echelleAide }),
        niveauSansDonnee: () => ({ type: 'sans-donnee', question: MOTS.sansDonnee, aide: MOTS.sansDonneeAide }),
        sortCopieNonRecevable: (type) => {
            const effets = EFFETS_NON_RECEVABLE[type] || EFFETS_NON_RECEVABLE.sommative;
            return { type: 'choix', question: MOTS.nonRecevable, choix: [choix('ecarter', 'L\'écarter', effets[0]), choix('zero', 'Lui mettre 0', effets[1])] };
        },
        sortNonRemis: () => ({ type: 'choix', question: MOTS.nonRemis, choix: [choix('zero', 'Il compte pour 0', 'Il entre dans la moyenne avec 0.'),
            choix('ecarter', 'Il sort du calcul', 'Il n\'entre pas dans la moyenne, comme un travail pas encore évalué. Il reste non remis dans la complétion.')] }),
        evaluationAReussir: () => ({ type: 'choix', question: MOTS.verrou, choix: [choix('non', MOTS.verrouNon, MOTS.verrouNonAide), choix('oui', MOTS.verrouOui, MOTS.verrouOuiAide)] }),
        nomEvalVerrouillee: () => ({ type: 'texte', question: MOTS.verrouNom, aide: MOTS.verrouNomAide }),
        seuilVerrou: pourcent(MOTS.verrouSeuil, '', 1),
        plafondVerrou: pourcent(MOTS.verrouPlafond, '', 0),
        seuilAcceptabilite: pourcent(MOTS.acceptable, MOTS.acceptableAide, 50),
        seuilReussiteSpe: pourcent(MOTS.reussite, MOTS.reussiteAide, 1),
        seuilExcellenceSpe: pourcent(MOTS.maitrise, MOTS.maitriseAide, 1),
        niveauRetenuCibles: () => {
            const T = window.NoteCibles.TEXTES_REGLE;
            return { type: 'choix', question: T.question, choix: ['meilleur', 'recent'].map((v) => choix(v, T.choix[v].libelle, T.choix[v].description)) };
        },
        poidsEgaux: () => ({ type: 'choix', question: MOTS.poids, choix: [choix('oui', MOTS.poidsEgaux, MOTS.poidsEgauxAide), choix('non', MOTS.poidsDistincts, MOTS.poidsDistinctsAide)] }),
        poidsCibles: () => ({ type: 'poids', question: '', aide: '' }),
        grilleId: () => ({ type: 'grille', question: MOTS.grille, aide: MOTS.grilleAide, facultatif: true })
    };

    /**
     * Le type que le calcul suit : en niveaux, ou dès qu'une règle retient des résultats, le moteur « standards » ; sinon le
     * moteur cumulatif. null tant que les réponses ne le disent pas.
     */
    function typeDe(famille, r) {
        if (famille === 'specifications') return 'specifications';
        if (famille === 'standards') return 'cibles';
        if (r.inscription === 'niveaux' || r.resultatsQuiComptent === 'recents' || r.resultatsQuiComptent === 'meilleurs') return 'standards';
        return r.inscription === 'points' && (famille === 'cumulative' || r.resultatsQuiComptent === 'tous') ? 'sommative' : null;
    }

    const VERROU = ['nomEvalVerrouillee', 'seuilVerrou', 'plafondVerrou'];
    const avecVerrou = (r) => ['evaluationAReussir'].concat(r.evaluationAReussir === 'oui' ? VERROU : []);

    /** Les règles qui n'ont pas leur propre réglage dans la démarche, selon le type. */
    const reglesDuType = (type, r) => ({
        sommative: ['sortCopieNonRecevable', 'sortNonRemis'].concat(avecVerrou(r)),
        standards: ['sortCopieNonRecevable'],
        specifications: ['seuilAcceptabilite', 'sortCopieNonRecevable', 'seuilReussiteSpe', 'seuilExcellenceSpe']
    }[type] || []);

    /** Les clés des questions à poser pour créer une pratique de cette famille, d'après les réponses déjà données. */
    function aPoser(famille, r) {
        if (famille === 'standards') return ['echelleId'].concat(r.echelleId ? ['niveauSansDonnee'] : [], ['niveauRetenuCibles', 'poidsEgaux'], r.poidsEgaux === 'non' ? ['poidsCibles'] : []);
        if (famille === 'specifications') return reglesDuType('specifications', r);
        const cumul = famille === 'hybride' ? ['repriseOfferte', 'resultatsQuiComptent'].concat(r.resultatsQuiComptent && r.resultatsQuiComptent !== 'tous' ? ['nbArtefactsRetenus'] : [], r.repriseOfferte === 'oui' ? ['repriseCompte'] : []) : [];
        return cumul.concat(['inscription'], r.inscription === 'niveaux' ? ['echelleId'] : [], reglesDuType(typeDe(famille, r), r));
    }

    const question = (cleQuestion, type) => { const q = CATALOGUE[cleQuestion](type); return Object.assign({ cle: cleQuestion, court: COURTS[cleQuestion] || '', titre: TITRES[cleQuestion] || q.question }, q); };

    const entier = (v, min, max) => { const t = String(v == null ? '' : v).trim(); return /^\d+$/.test(t) && Number(t) >= min && Number(t) <= max; };

    const VALIDES = {
        'choix': (q, v) => q.choix.some((c) => c.valeur === v),
        'oui-non': () => true,   // une case : décochée, elle dit non
        'nombre': (q, v) => entier(v, q.min, q.max),
        'texte': (q, v) => !!String(v == null ? '' : v).trim(),
        'echelle': (q, v) => !!v, 'sans-donnee': (q, v) => v !== undefined && v !== null && v !== '',
        'poids': (q, v, c) => (c.cibles || []).every((nom, i) => Number(String((v || [])[i] == null ? '' : v[i]).trim().replace(',', '.')) > 0),
        'grille': () => true
    };
    /** @param {{cibles: ?Array<string>}} [contexte] - les noms des cibles, pour leurs poids */
    const repondue = (q, r, contexte) => VALIDES[q.type](q, r[q.cle], contexte || {});

    /** Les questions encore sans réponse valide, dans l'ordre de l'écran. */
    const manquantes = (cles, r, type, contexte) => cles.map((c) => question(c, type)).filter((q) => !repondue(q, r, contexte));

    /* ============================ Lire et poser ============================ */

    const conf = (p) => (p && (p.configuration || p.config)) || {};
    const verrousDe = (p) => (conf(p).conditions_speciales || []).filter((c) => c && c.type === 'double_verrou');

    /** Une seule évaluation à réussir se règle ici ; une forme que la démarche n'écrit pas reste à la vue détaillée. */
    const verrouReglable = (p) => verrousDe(p).length < 2 && !((p.calcul_note || {}).conditions_speciales);

    /** Ce que le calcul fait DÉJÀ d'une pratique, réponse par réponse. Lecture seule. */
    function lire(p, type) {
        const c = conf(p), [verrou] = verrousDe(p);
        const texte = (v, defaut) => String(typeof v === 'number' ? v : defaut);
        const r = { sortCopieNonRecevable: window.sortCopieNonRecevableDeLaPratique(c, type), grilleId: c.grilleId || '', echelleId: c.echelleId || '', niveauSansDonnee: c.niveauSansDonnee == null ? '' : String(c.niveauSansDonnee) };
        if (type === 'sommative') Object.assign(r, { sortNonRemis: window.sortNonRemisDeLaPratique(c, type), evaluationAReussir: verrou ? 'oui' : 'non' },
            verrou ? { nomEvalVerrouillee: verrou.condition.evaluation, seuilVerrou: String(verrou.condition.seuil), plafondVerrou: String(verrou.consequence.note_max) } : {});
        // Sans réglage, le moteur des spécifications lit 100, 60 et 80 (pratique-pan-specifications.js).
        if (type === 'specifications') Object.assign(r, { seuilAcceptabilite: texte(c.seuilAcceptable, texte(c.seuilAcceptabilite, 100)), seuilReussiteSpe: texte(c.seuilReussite, 60), seuilExcellenceSpe: texte(c.seuilExcellence, 80) });
        return r;
    }

    function poserLeVerrou(p, r) {
        const c = p.configuration;
        const autres = (c.conditions_speciales || []).filter((x) => !x || x.type !== 'double_verrou');
        const oui = r.evaluationAReussir === 'oui';
        const neuves = oui ? [{ type: 'double_verrou', condition: { evaluation: String(r.nomEvalVerrouillee).trim(), comparateur: '<', seuil: Number(r.seuilVerrou) }, consequence: { action: 'echec', note_max: Number(r.plafondVerrou) } }] : [];
        if (autres.length || neuves.length) c.conditions_speciales = autres.concat(neuves); else delete c.conditions_speciales;
        const regles = (p.reglesSpeciales || []).filter((x) => x !== 'double_verrou' && x !== 'aucune');
        p.reglesSpeciales = regles.concat(oui ? ['double_verrou'] : (regles.length ? [] : ['aucune']));
    }

    const NOMBRES = { seuilAcceptabilite: 'seuilAcceptable', seuilReussiteSpe: 'seuilReussite', seuilExcellenceSpe: 'seuilExcellence' };
    const TELLES_QUELLES = { sortCopieNonRecevable: 'sortCopieNonRecevable', sortNonRemis: 'sortNonRemis', niveauRetenuCibles: 'niveauRetenu', niveauSansDonnee: 'niveauSansDonnee' };

    /** Une pratique neuve où les réponses reçues sont écrites, aux champs que l'assistant et la fiche écrivent. Une clé absente n'écrit rien. */
    function poser(pratique, r) {
        const p = JSON.parse(JSON.stringify(pratique));
        const c = p.configuration;
        Object.keys(TELLES_QUELLES).forEach((k) => { if (r[k]) c[TELLES_QUELLES[k]] = r[k]; });
        Object.keys(NOMBRES).forEach((k) => { if (r[k] !== undefined) c[NOMBRES[k]] = Number(r[k]); });
        if (r.grilleId !== undefined) c.grilleId = r.grilleId || null;
        if (r.evaluationAReussir) poserLeVerrou(p, r);
        return p;
    }

    window.QuestionsPratique = { MOTS, typeDe, aPoser, reglesDuType, question, repondue, manquantes, lire, poser, verrouReglable };
})();
