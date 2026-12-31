/**
 * LES CONSTATS — dépistage, lot 4 (30 déc. 2026, #1422)
 * Consigne : plans de travail/CONSIGNE-2026-12-29-lot-4-constats.md. Neuf constats et leurs nombres : Grégoire, 29 déc. 2026 ;
 * un dixième, F5, le 30 déc. (#1425, consigne du lot 6).
 *
 * Un constat est un fait compté : ni adjectif, ni conseil, ni comparaison au groupe. Rien n'est enregistré ; aucune note, aucun
 * niveau RàI ne le lit. Sans donnée, il ne paraît pas.
 *
 * `calculer` est PURE : elle reçoit les faits lus et rend les constats. `lire(da)` lit le stockage, la classe une fois par lot
 * de calculs (`jetonCacheLecture`) ; la liste et le profil passent tous deux par elle.
 */
(function () {
    'use strict';

    /** Les nombres de départ, à UN endroit. Ils se règlent dans Suivi › Dépistage (#1424) : `nombresRegles`. */
    const VALEURS_DE_DEPART = Object.freeze({
        travauxNonRemis: 1,          // D1
        travauxTousRemis: 1,         // F1 : au moins un travail
        resultatsConcernes: 2,       // D2, F2
        resultatsPrecedents: 2,      // D3, F3 : chacun des deux précédents
        ecartEnPoints: 5,            // D3, F3
        seancesRegardees: 5,         // D4, F4
        absences: 2,                 // D4
        seancesSansTrace: 3          // D5
    });

    /**
     * #1424 : les nombres réglables et leurs bornes. `resultatsRegardes` est la fenêtre d'analyse commune à la RàI, aux profils et aux
     * constats (`seuilsInterpretation.nombreProductionsAnalyse`) ; les autres vivent dans `seuilsInterpretation.constats`, où une clé
     * absente vaut le départ. F1 à F5 lisent les nombres de D1 à D5 et la fenêtre.
     */
    const BORNES = Object.freeze({
        travauxNonRemis: [1, 10], resultatsRegardes: [3, 12], resultatsConcernes: [1, 12], ecartEnPoints: [1, 30],
        seancesRegardees: [3, 15], absences: [1, 15], seancesSansTrace: [1, 15]
    });
    const departs = () => Object.assign({}, VALEURS_DE_DEPART, { resultatsRegardes: window.SEUILS_PAR_DEFAUT.nombreProductionsAnalyse });

    /** Ramène chaque nombre dans ses bornes ; vide ou illisible, il reprend le départ. Le concerné ne dépasse jamais le regardé. */
    function ajuster(nombres) {
        const v = departs();
        Object.entries(BORNES).forEach(([nom, [min, max]]) => {
            const n = parseInt(nombres[nom], 10);
            if (Number.isFinite(n)) v[nom] = Math.min(max, Math.max(min, n));
        });
        v.resultatsConcernes = Math.min(v.resultatsConcernes, v.resultatsRegardes);
        v.absences = Math.min(v.absences, v.seancesRegardees);
        return v;
    }

    /** Les nombres en vigueur : ceux que l'enseignant·e a choisis, sinon le départ. */
    function nombresRegles() {
        const fenetre = window.obtenirNombreProductionsPourPatterns();
        const v = ajuster(Object.assign({}, window.chargerSeuilsInterpretation().constats, { resultatsRegardes: fenetre }));
        // Une fenêtre enregistrée hors bornes avant ce lot : telle que la RàI la lit, jusqu'au prochain changement de la carte.
        v.resultatsRegardes = fenetre;
        v.resultatsConcernes = Math.min(v.resultatsConcernes, fenetre);
        return v;
    }

    /** Ce qui s'enregistre : seulement les nombres qui s'écartent du départ ; `null` quand aucun ne s'en écarte. */
    function aEnregistrer(nombres) {
        const choisis = Object.entries(nombres).filter(([nom, n]) => nom !== 'resultatsRegardes' && nom in BORNES && n !== VALEURS_DE_DEPART[nom]);
        return choisis.length ? Object.fromEntries(choisis) : null;
    }

    /** L'ordre d'affichage : les boutons, les symboles de la liste, les phrases du profil. */
    const CODES = Object.freeze({ defis: ['D1', 'D2', 'D3', 'D4', 'D5'], forces: ['F1', 'F2', 'F3', 'F5', 'F4'] });

    const pluriel = (n, un, plusieurs) => (n > 1 ? plusieurs : un);

    /* ------------------------------------------------------------------ Les constats, un par un */

    /** `tri` : le plus grand passe devant dans la liste filtrée. */
    const constat = (code, nombre, tri, phrases) => ({ code, nombre: String(nombre), tri, phrases });

    /** K1, K6. `travaux` : `{ remis, total }` ; `mots` : les mots réglés par l'enseignant·e (S1). */
    function desTravaux(travaux, mots, v) {
        if (!travaux || travaux.total < v.travauxTousRemis) return [];
        const { remis, total } = travaux;
        const manquants = total - remis;
        if (manquants >= v.travauxNonRemis) return [constat('D1', manquants, manquants, [`${manquants} ${mots.nonRemis(manquants)} sur ${total}.`])];
        if (manquants > 0) return [];
        return [constat('F1', total, total, [total > 1 ? `Les ${total} ${mots.pluriel} sont ${mots.remis(total)}.` : `${total} ${mots.singulier} ${mots.remis(1)} sur ${total}.`])];
    }

    /** K2, K7. Tant des derniers résultats, d'un côté ou de l'autre. */
    function desDerniers(resultats, seuils, v) {
        const derniers = resultats.slice(-v.resultatsRegardes);
        const compte = (code, test, fin) => {
            const n = derniers.filter((r) => test(r.valeur)).length;
            return n >= v.resultatsConcernes ? [constat(code, n, n, [`${derniers.length > 1 ? `${n} des ${derniers.length} derniers résultats` : 'Dernier résultat'} ${fin}.`])] : [];
        };
        return compte('D2', (x) => x < seuils.reussite, 'sous le seuil minimal de réussite')
            .concat(seuils.maitrise === null ? [] : compte('F2', (x) => x >= seuils.maitrise, 'au seuil de maîtrise ou au-dessus'));
    }

    /** -1 : le dernier est plus bas que CHACUN des précédents regardés, d'au moins `ecart` ; 1 : plus haut ; 0 : ni l'un ni l'autre. */
    function sensDuDernier(valeurs, ecart, v) {
        if (valeurs.length <= v.resultatsPrecedents) return 0;
        const dernier = valeurs[valeurs.length - 1];
        const ecarts = valeurs.slice(-1 - v.resultatsPrecedents, -1).map((x) => Math.round((dernier - x) * 10) / 10);
        if (ecarts.every((e) => e <= -ecart)) return -1;
        return ecarts.every((e) => e >= ecart) ? 1 : 0;
    }

    /** « 75 et 78 », du plus récent au plus ancien. */
    const precedents = (liste, v) => liste.slice(-1 - v.resultatsPrecedents, -1).reverse().join(' et ');

    /** K3. */
    function duDernierResultat(resultats, v) {
        const valeurs = resultats.map((r) => r.valeur);
        const sens = sensDuDernier(valeurs, v.ecartEnPoints, v);
        if (sens === 0) return [];
        const lus = valeurs.map((n) => window.formaterNombre(n));
        const dernier = lus[lus.length - 1];
        return [constat(sens < 0 ? 'D3' : 'F3', dernier, sens * valeurs[valeurs.length - 1], [`Dernier résultat : ${dernier}. Précédents : ${precedents(lus, v)}.`])];
    }

    /** #1425. Les derniers résultats, autant que la fenêtre, chacun plus haut que le précédent, sans écart minimal ; `null` sinon. */
    function dernieresEnHausse(valeurs, v) {
        const dernieres = valeurs.slice(-v.resultatsRegardes);
        return dernieres.length === v.resultatsRegardes && dernieres.every((x, i) => i === 0 || x > dernieres[i - 1]) ? dernieres : null;
    }

    /** F5 (#1425). F3 l'emporte : une seule force pour un même fait. Par cible, c'est l'inverse (`desCibles`). */
    function deLaHausse(resultats, mots, v) {
        const valeurs = dernieresEnHausse(resultats.map((r) => r.valeur), v);
        if (!valeurs || sensDuDernier(valeurs, v.ecartEnPoints, v) === 1) return [];
        const lus = valeurs.map((n) => window.formaterNombre(n));
        const dernier = lus.pop();
        return [constat('F5', dernier, valeurs[valeurs.length - 1], [`En hausse depuis ${valeurs.length} ${mots.pluriel} : ${lus.join(', ')} et ${dernier}.`])];
    }

    /** K4, K8. Moins de séances saisies que de séances regardées : ni l'un ni l'autre. Une absence en partie n'est pas une absence ; elle empêche F4. */
    function desSeances(seances, v) {
        const dernieres = seances.slice(-v.seancesRegardees);
        if (dernieres.length < v.seancesRegardees) return [];
        const absences = dernieres.filter((s) => s.periodesPresentes <= 0).length;
        const n = dernieres.length;
        if (absences >= v.absences) return [constat('D4', absences, absences, [`${pluriel(absences, 'Absence', 'Absences')} à ${absences} des ${n} dernières séances.`])];
        return dernieres.every((s) => s.periodesPresentes >= s.periodesSeance) ? [constat('F4', n, n, [`Présence aux ${n} dernières séances.`])] : [];
    }

    /** K5. */
    function deLAbsenceDeTrace(nombre, v) {
        return nombre >= v.seancesSansTrace ? [constat('D5', nombre, nombre, [`Aucune trace depuis ${nombre} ${pluriel(nombre, 'séance', 'séances')}, malgré sa présence.`])] : [];
    }

    /* « Par standards » : les mêmes constats, cible par cible (K9). Le nombre est celui des cibles, sauf D3, F3 et F5 sur une
       seule cible : le code du dernier niveau. Trois niveaux qui montent sont toujours aussi un F3, où le moindre écart suffit : F5
       l'emporte donc, cible par cible (Grégoire, 30 déc. 2026). */
    function desCibles(cibles, v) {
        const parNiveaux = (code, lire, fin) => {
            const phrases = cibles.filter((c) => lire(c)).map((c) => `${c.nom} : ${lire(c).lus > 1 ? `${lire(c).nombre} des ${lire(c).lus} derniers niveaux` : 'dernier niveau'} ${fin}.`);
            return phrases.length ? [constat(code, phrases.length, phrases.length, phrases)] : [];
        };
        const valeursDe = (c) => c.niveaux.map((n) => n.valeur);
        const enHausse = cibles.filter((c) => dernieresEnHausse(valeursDe(c), v));
        // Un niveau d'écart : deux niveaux d'une échelle n'ont pas la même valeur, le moindre écart en est un.
        const quiVont = (sens) => cibles.filter((c) => !enHausse.includes(c) && sensDuDernier(valeursDe(c), 0.1, v) === sens);
        const dire = (codes) => `dernier niveau ${codes[codes.length - 1]}. Précédents : ${precedents(codes, v)}.`;
        const duDernier = (code, sens, lues, phrase) => {
            if (lues.length === 0) return [];
            const codes = lues.map((c) => c.niveaux.map((n) => String(n.code)));
            const phrases = lues.map((c, i) => `${c.nom} : ${phrase(codes[i])}`);
            const valeur = lues[0].niveaux[lues[0].niveaux.length - 1].valeur;
            return [constat(code, lues.length > 1 ? lues.length : codes[0][codes[0].length - 1], lues.length * 1000 + sens * valeur, phrases)];
        };
        return [...parNiveaux('D2', (c) => c.sousLeSeuil, 'sous le seuil minimal de réussite'), ...duDernier('D3', -1, quiVont(-1), dire),
            ...parNiveaux('F2', (c) => c.auSeuilDeMaitrise, 'au seuil de maîtrise ou au-dessus'), ...duDernier('F3', 1, quiVont(1), dire),
            ...duDernier('F5', 1, enHausse, () => `en hausse depuis ${v.resultatsRegardes} niveaux.`)];
    }

    /**
     * Les constats d'un·e élève. Pure.
     * @param {Object} faits
     * @param {?{remis:number, total:number}} faits.travaux
     * @param {Array<{date:string, valeur:number}>} faits.resultats - du plus ancien au plus récent ; ignorés quand `cibles` est donné
     * @param {?Array} faits.cibles - `ciblesPourLesConstats` ; null hors « Par standards »
     * @param {{reussite:number, maitrise:(number|null)}} faits.seuils
     * @param {Array<{date:string, periodesSeance:number, periodesPresentes:number}>} faits.seances - la présence saisie, dans l'ordre
     * @param {number} faits.seancesSansTrace
     * @param {Object} faits.mots
     * @param {Object} v - les nombres (`nombresRegles`)
     * @returns {{defis:Array, forces:Array}}
     */
    function calculer(faits, v) {
        const tous = [
            ...desTravaux(faits.travaux, faits.mots, v),
            ...(faits.cibles ? desCibles(faits.cibles, v) : [...desDerniers(faits.resultats, faits.seuils, v), ...duDernierResultat(faits.resultats, v), ...deLaHausse(faits.resultats, faits.mots, v)]),
            ...desSeances(faits.seances, v),
            ...deLAbsenceDeTrace(faits.seancesSansTrace, v)
        ];
        const duCote = (cote) => CODES[cote].map((code) => tous.find((c) => c.code === code)).filter(Boolean);
        return { defis: duCote('defis'), forces: duCote('forces') };
    }

    /**
     * D5 : les séances où l'élève est présent·e depuis sa dernière trace. 0 quand, sur la même période, le groupe n'a eu ni
     * travail dû ni trace : le silence est alors celui du cours, pas celui de l'élève. Pure.
     */
    function compterSeancesSansTrace(seances, traces, tracesDuGroupe, echeances, aujourdhui) {
        const passees = (liste) => liste.filter((d) => d <= aujourdhui);
        const derniere = passees(traces).sort().pop() || '';
        const depuis = (d) => d > derniere;
        if (!passees(tracesDuGroupe).some(depuis) && !passees(echeances).some(depuis)) return 0;
        return seances.filter((s) => depuis(s.date) && s.periodesPresentes > 0).length;
    }

    /* ------------------------------------------------------------------ La lecture du stockage */

    const _fondsParLot = new WeakMap();

    /** Le jour local d'une date ISO ou « AAAA-MM-JJ » ; '' quand elle est illisible. */
    function _jour(date) {
        const texte = String(date || '');
        if (/^\d{4}-\d{2}-\d{2}$/.test(texte)) return texte;
        const lue = new Date(texte);
        return isNaN(lue.getTime()) ? '' : window.dateLocaleYMD(lue);
    }

    const _dateDe = (e) => e.dateEvaluation || e.dateCreation || '';

    /** Les jours où chaque élève a laissé une trace : copie reçue ou évaluée, inscription, observation, conversation. */
    function _tracesParEleve(evaluations) {
        const parEleve = new Map();
        const poser = (da, date) => {
            const jour = _jour(date);
            if (!da || !jour) return;
            if (!parEleve.has(String(da))) parEleve.set(String(da), []);
            parEleve.get(String(da)).push(jour);
        };
        evaluations.filter((e) => window.evaluationCompteEnSpecifications(e) && !window.evaluationNonRemise(e)).forEach((e) => poser(e.etudiantDA, _dateDe(e)));
        (obtenirDonneesSelonMode('fichiersTravaux') || []).filter((f) => f && f.productionId).forEach((f) => poser(f.etudiantDA, f.dateImport));
        const IC = window.InscriptionsCibles;
        const inscriptions = IC ? IC.lireToutes() : [];
        const annulees = IC ? IC.annulationsParInscription(inscriptions) : new Map();
        inscriptions.filter((i) => i && i.type === 'inscription' && !annulees.has(i.id)).forEach((i) => poser(i.da, i.date));
        return parEleve;
    }

    /** Les résultats qui comptent dans la note, par élève et par date : sans le diagnostique, les non remis ni les non recevables. */
    function _resultatsParEleve(evaluations, productions) {
        const regle = window.sortCopieNonRecevableDeLaPratiqueActive();
        const connues = new Set(productions.map((p) => p.id));
        const parEleve = new Map();
        window.ProductionDiagnostique.filtrerEvaluations(evaluations, productions)
            .filter((e) => connues.has(e.productionId) && window.evaluationEntreDansLaNote(e, evaluations) && !window.evaluationNonRemise(e) && !window.evaluationNonRecevable(e))
            .forEach((e) => {
                const valeur = window.noteRetenueParLeCalcul(e, regle);
                if (typeof valeur !== 'number' || !isFinite(valeur)) return;
                const da = String(e.etudiantDA);
                if (!parEleve.has(da)) parEleve.set(da, []);
                parEleve.get(da).push({ date: _dateDe(e), productionId: e.productionId, valeur: arrondirNoteAuDixieme(valeur) });
            });
        parEleve.forEach((liste) => liste.sort((a, b) => new Date(a.date) - new Date(b.date)));
        return parEleve;
    }

    /** Ce qui se lit pour toute la classe, une fois par lot de calculs ; hors lot, relu à chaque appel. */
    function _fondsDeLaClasse() {
        const lot = typeof jetonCacheLecture === 'function' ? jetonCacheLecture() : null;
        if (lot && _fondsParLot.has(lot)) return _fondsParLot.get(lot);
        const productions = obtenirDonneesSelonMode('productions') || [];
        const evaluations = obtenirDonneesSelonMode('evaluationsSauvegardees') || [];
        const groupeCours = obtenirIdContexteActif(db.getSync('infoCours', null));
        const reperes = window.reperesPerformance();
        const traces = _tracesParEleve(evaluations);
        const fonds = {
            echeances: new Map(productions.map((p) => [p.id, window.obtenirEcheanceEffective(p, groupeCours)]).filter(([, e]) => e.assignee && e.date).map(([id, e]) => [id, _jour(e.date)])),
            resultats: _resultatsParEleve(evaluations, productions),
            seances: window.seancesSaisiesParEleve(),
            notees: new Set(evaluations.filter((e) => e && window.evaluationCompteCommeRemise(Object.assign({}, e, { verrouillee: true }), evaluations)).map((e) => `${e.etudiantDA}|${e.productionId}`)),
            traces,
            tracesDuGroupe: obtenirEtudiantsCoursActif().flatMap((e) => traces.get(String(e.da)) || []),
            seuils: { reussite: window.ligneDeReussite(reperes), maitrise: reperes.maitrise },
            mots: _motsDuCours(),
            nombres: nombresRegles(),
            aujourdhui: window.dateLocaleYMD(),
            exclus: new Set(obtenirEtudiantsCoursActif().filter((e) => estEtudiantExclu(e)).map((e) => String(e.da)))
        };
        if (lot) _fondsParLot.set(lot, fonds);
        return fonds;
    }

    /** S1 : « production » ou « artefact », selon le cours. */
    function _motsDuCours() {
        const terme = (n) => window.obtenirTermeProduction(n > 1 ? 'pluriel' : 'singulier');
        const remis = (n) => window.accordTermeProduction('remis', n);
        return { singulier: terme(1), pluriel: terme(2), remis, nonRemis: (n) => `${terme(n)} non ${remis(n)}`,
            tousRemis: `${window.accordTermeProduction('tous', 2, true)} les ${terme(2)} ${remis(2)}` };
    }

    /**
     * Le détail même de l'indice C (`obtenirDetailsCompletion`), sans les travaux dont l'échéance n'est pas passée : ils ne sont
     * pas « non remis ». L'indice C, lui, ne change pas. Un travail noté sans être verrouillé est remis (31 déc. 2026) : dire
     * « non remis » d'une copie qui porte une note serait faux.
     */
    function _travauxDe(da, fonds) {
        const details = window.obtenirDetailsCompletion(da);
        if (!details || !Array.isArray(details.productions)) return null;
        const remis = (p) => p.remis || fonds.notees.has(`${da}|${p.id}`);
        const dus = details.productions.filter((p) => remis(p) || !(fonds.echeances.get(p.id) > fonds.aujourdhui));
        return { remis: dus.filter(remis).length, total: dus.length };
    }

    /**
     * Les constats d'un·e élève, pour la liste et pour le profil. Hors des calculs du groupe (abandon, inactivité) : aucun.
     * @param {string} da
     * @returns {{defis:Array, forces:Array, exclu:boolean}}
     */
    function lire(da) {
        const fonds = _fondsDeLaClasse();
        const id = String(da);
        if (fonds.exclus.has(id)) return { defis: [], forces: [], exclu: true };
        const seances = fonds.seances.get(id) || [];
        return Object.assign({ exclu: false }, calculer({
            travaux: _travauxDe(da, fonds),
            resultats: fonds.resultats.get(id) || [],
            cibles: window.ciblesPourLesConstats(da, fonds.nombres),
            seuils: fonds.seuils,
            seances,
            seancesSansTrace: compterSeancesSansTrace(seances, fonds.traces.get(id) || [], fonds.tracesDuGroupe, Array.from(fonds.echeances.values()), fonds.aujourdhui),
            mots: fonds.mots
        }, fonds.nombres));
    }

    /** Les résultats qui comptent dans la note, par élève et par date ; lus aussi par la moyenne du groupe (#1423). */
    const resultatsQuiComptent = () => _resultatsParEleve(obtenirDonneesSelonMode('evaluationsSauvegardees') || [], obtenirDonneesSelonMode('productions') || []);

    window.Constats = { VALEURS_DE_DEPART, BORNES, CODES, ajuster, nombresRegles, aEnregistrer, calculer, compterSeancesSansTrace, lire, resultatsQuiComptent, motsDuCours: _motsDuCours };
})();
