/* ===================================
   LES CARTES DE L'ENSEIGNEMENT, SELON LE MOMENT (25 déc. 2026, lot B des cartes de l'accueil, visé pour la 1.304)

   Consigne : plans de travail/CONSIGNE-2026-12-25-cartes-de-l-accueil.md (§ 3 et § 4, lot B).

   Les trois cartes sous l'agenda, pour les trois premiers moments du trimestre (`AccueilMoment`) :
     cours       « Aujourd'hui » et « Au programme » · « Tes productions » · « À surveiller cette semaine » ;
     sans-cours  le congé et la date de retour · « Tes productions » · « Pour le retour » (les deux prochaines leçons) ;
     fin         les jours qui restent · « Ce qu'il reste à évaluer » · « Notes à regarder avant la remise ».
     entre       (lot D, 27 déc. 2026) le trimestre terminé et le début du suivant · « Pour terminer l'automne »
                 (bilan, appréciation, clore) · « Pour préparer l'hiver » (créer le trimestre, productions, pratique).
                 Un geste fait se marque « Fait » quand une donnée le prouve ; aucun bouton ne clôt ni ne crée :
                 chacun ouvre l'écran concerné.
   `inconnu` garde les cartes d'avant (accueil-aujourdhui.js), et `entre` aussi avant le tout premier trimestre.

   Module SANS LECTURE : il ne touche ni `db` ni le document. L'accueil (accueil-aujourdhui.js) lit, et lui passe
   ce qu'il a lu (`lu`) ; ce module trie, compte et écrit le HTML. Il n'écrit aucune donnée, ne recalcule aucune
   note et n'allume aucun outil éteint (règle 1).

   « À surveiller » : seulement des faits datés des sept derniers jours, dits tels quels (règle 2). Jamais le mot
   « difficulté », jamais un pronostic (règle 4). Un·e élève = une ligne (règle 3). Une carte vide le dit (règle 5).
   =================================== */

(function () {
    'use strict';

    const MAX_LIGNES = 3;
    const JOURS_RECENTS = 7;      // « cette semaine », pour ce qui s'est passé : les sept derniers jours (S1)
    const MARGE_DU_SEUIL = 3;     // « tout près du seuil » : trois points ou moins de la note de passage, de part et d'autre (S3)
    const PAS_EN_MINUTES = 5;     // le temps par jour, arrondi aux cinq minutes

    const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
        'septembre', 'octobre', 'novembre', 'décembre'];

    /* Les mots des cartes (E4, E5, E7 à E14 de la consigne), PROPOSÉS, à relire par Grégoire. */
    const MOTS = {
        aujourdhui: 'aujourd’hui',
        auProgramme: 'Au programme',
        seanceSur: (rang, total) => `Séance ${rang} sur ${total}.`,
        objectif: (texte) => `Objectif : ${texte}`,
        rienDePrevu: 'Rien n’est encore prévu',
        saisirLesPresences: 'Saisir les présences',
        voirLaLecon: 'Voir la leçon',
        preparer: 'Préparer',
        voir: 'Voir',
        evaluer: 'Évaluer',
        pasDeCours: 'Pas de cours aujourd’hui.',
        prochainCours: (quand) => `Prochain cours : ${quand}.`,
        leconDu: (jour) => `Leçon du ${jour}`,
        conge: (motif) => (motif ? `Congé : ${motif}.` : 'Congé.'),
        coursReprennent: 'Tes cours reprennent ',
        coursTermines: 'Tes cours sont terminés.',
        ilReste: (n) => (n > 1 ? `${n} jours` : '1 jour'),
        avantLaLimite: { remise: ' avant la remise des notes, le ', fin: ' avant la fin du trimestre, le ' },
        limiteAujourdhui: { remise: 'La remise des notes, c’est aujourd’hui.', fin: 'Le trimestre finit aujourd’hui.' },
        tesProductions: 'Tes productions',
        senVient: 'S’en vient',
        aRemettre: (quand) => `À remettre ${quand}`,
        aEvaluer: 'À évaluer',
        travaux: (n, titre) => `${n} ${n > 1 ? 'travaux' : 'travail'} · ${titre}`,
        environ: (duree) => `Environ ${duree} d’évaluation`,
        recus: 'Reçus, pas encore évalués',
        rienDuCoteDesProductions: 'Rien à remettre cette semaine, et aucun travail reçu n’attend d’évaluation.',
        voirTout: (n) => `Voir tout (${n})`,
        aSurveiller: 'À surveiller cette semaine',
        absences: 'Absences aux deux derniers cours',
        nonRemis: (titre, quand) => `${titre} non remis, attendu ${quand}`,
        sousLeSeuil: (titre) => `${titre} : résultat sous le seuil minimal de réussite`,
        rienASurveiller: 'Rien de particulier dans les sept derniers jours.',
        etAutres: (n) => (n > 1 ? `et ${n} autres` : 'et 1 autre'),
        pourLeRetour: 'Pour le retour',
        aucuneSeanceAVenir: 'Aucune séance à venir dans l’horaire de ce groupe.',
        resteAEvaluer: 'Ce qu’il reste à évaluer',
        rienAEvaluer: 'Aucun travail reçu n’attend d’évaluation.',
        parJour: { remise: (duree) => `Soit environ ${duree} par jour d’ici la remise.`, fin: (duree) => `Soit environ ${duree} par jour d’ici la fin du trimestre.` },
        notesARegarder: { remise: 'Notes à regarder avant la remise', fin: 'Notes à regarder avant la fin du trimestre' },
        productionsNonRemises: (n) => (n > 1 ? `${n} productions non remises` : 'Une production non remise'),
        presDuSeuil: (note) => `${note}, tout près du seuil de réussite`,
        aucuneNoteARegarder: 'Aucune production non remise, et aucune note tout près du seuil de réussite.',
        voirMesResultats: 'Voir mes résultats',
        /* Entre deux trimestres (lot D ; E6, E15 à E20 de la consigne), PROPOSÉS, à relire par Grégoire. */
        trimestreTermine: (deSaison) => (deSaison ? `Ton trimestre ${deSaison} est terminé.` : 'Ton trimestre est terminé.'),
        commenceDans: (saison) => `${saison || 'Le prochain trimestre'} commence dans `,
        commenceAujourdhui: (saison) => `${saison || 'Le prochain trimestre'} commence aujourd’hui.`,
        pourTerminer: (saison) => `Pour terminer ${saison || 'le trimestre'}`,
        pourPreparer: (saison) => `Pour préparer ${saison || 'le prochain trimestre'}`,
        fait: 'Fait',
        ouvrir: 'Ouvrir', importer: 'Importer', clore: 'Clore', creer: 'Créer',
        faireTonBilan: 'Faire ton bilan', bilanSous: 'Ce qui a bien été, ce qui a moins bien été',
        ajouterAppreciation: 'Ajouter l’appréciation', appreciationSous: 'Les réponses de tes élèves sur ton enseignement',
        appreciationPartielle: (faites, groupes) => `Faite pour ${faites} groupe${faites > 1 ? 's' : ''} sur ${groupes}`,
        dansCeTrimestre: 'Se fait dans ce trimestre, à rouvrir dans Cadre › Trimestre',
        cloreLeTrimestre: 'Clore le trimestre', cloreSous: 'À faire en dernier',
        cloreApres: (saison) => `Possible une fois ${saison || 'le prochain trimestre'} créé et activé`,
        creerLeTrimestre: 'Créer le trimestre', creerSous: 'Dates, congés, horaire et groupes',
        revoirProductions: 'Revoir tes productions', productionsSous: 'Celles à garder, à changer ou à retirer',
        revoirPratique: 'Revoir ta pratique', pratiqueSous: 'La façon dont la note se construit'
    };

    const pad = (n) => String(n).padStart(2, '0');
    const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const dateDe = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };
    const plus = (s, n) => { const d = dateDe(s); d.setDate(d.getDate() + n); return iso(d); };
    const esc = (s) => (typeof echapperHtml === 'function' ? echapperHtml(String(s == null ? '' : s)) : String(s == null ? '' : s));
    const jourDuMois = (d) => (window.dateEnLettres ? window.dateEnLettres.jourEnLettres(d.getDate()) : String(d.getDate()));
    /** « vendredi 30 octobre » */
    const jourEtMois = (s) => { const d = dateDe(s); return JOURS[d.getDay()] + ' ' + jourDuMois(d) + ' ' + MOIS[d.getMonth()]; };
    /** « lundi 19 » */
    const jourEtNumero = (s) => { const d = dateDe(s); return JOURS[d.getDay()] + ' ' + jourDuMois(d); };
    const heure = (h) => { if (!h) return ''; const [hh, mm] = String(h).split(':'); return parseInt(hh, 10) + ' h' + (mm && mm !== '00' ? ' ' + mm : ''); };
    const titreDe = (p) => (p && (p.titre || p.nom)) || 'Production';
    const nomCourt = (e) => (e.prenom || '') + (e.nom ? ' ' + e.nom.charAt(0) + '.' : '');
    const dureeTexte = (ms) => (window.Rythme && typeof window.Rythme.formaterDureeTexte === 'function' ? window.Rythme.formaterDureeTexte(ms) : Math.round(ms / 60000) + ' min');
    const echeanceDe = (p, gcId) => (window.AccueilMoment ? window.AccueilMoment.echeanceStricte(p, gcId) : null);

    /* ---------------------------- Le HTML commun ---------------------------- */
    const NAV = {
        presences: 'suivi|suivi-saisie', carte: 'conception|conception-carte', productions: 'conception|conception-productions',
        evaluer: 'evaluations|evaluations-liste', profil: 'suivi|suivi-profil', groupe: 'suivi|suivi-groupe', resultats: 'evaluations|evaluations-tableau',
        bilan: 'labo|labo-bilan', trimestre: 'calendrier|calendrier-trimestre', pratique: 'conception|conception-pratiques-notation'
    };
    const bouton = (mot, param, classes) => `<button type="button" class="btn ${classes || 'btn-neutre'}" data-action="naviguerAccueilCarte" data-param="${param}">${esc(mot)}</button>`;

    /**
     * Une ligne de carte : { sur, titre, sous, bouton, param } ; tout est échappé ici. `fait` (lot D) : la marque
     * « Fait » à la place du bouton ; sans `bouton` ni `fait`, la ligne n'a pas de geste.
     */
    function ligne(l) {
        const geste = l.fait ? `<span class="auj-fait">${esc(MOTS.fait)}</span>` : (l.bouton ? bouton(l.bouton, l.param, 'btn-neutre auj-ligne-bouton') : '');
        return `<li class="auj-ligne"><div class="auj-ligne-texte">${l.sur ? `<div class="auj-attenue auj-ligne-sur">${esc(l.sur)}</div>` : ''}<div class="auj-ligne-titre">${esc(l.titre)}</div><div class="auj-attenue">${esc(l.sous)}</div></div>
            ${geste}</li>`;
    }

    const titreDeCarte = (id, mot) => `<h3 class="auj-bloc-titre" id="${id}">${esc(mot)}</h3>`;
    const liste = (lignes) => `<ul class="auj-liste">${lignes.map(ligne).join('')}</ul>`;
    const lien = (mot, param) => `<p class="auj-voir"><button type="button" class="auj-lien" data-action="naviguerAccueilCarte" data-param="${param}">${esc(mot)}</button></p>`;

    /** Trois lignes au plus, puis « et N autres » (règle 3). `vide` : la phrase d'une carte sans ligne (règle 5). */
    function carteDeLignes(id, mot, lignes, vide, suite) {
        const tete = titreDeCarte(id, mot);
        if (!lignes.length) return tete + `<p class="auj-attenue">${esc(vide)}</p>`;
        const reste = lignes.length - MAX_LIGNES;
        return tete + liste(lignes.slice(0, MAX_LIGNES)) + (reste > 0 && suite ? lien(suite.mot(reste, lignes.length), suite.param) : '');
    }

    /* ---------------------------- Les productions ---------------------------- */
    /**
     * Les productions qui s'en viennent pour ce groupe : échéance d'aujourd'hui au vendredi de la semaine regardée (S1).
     * `sinonLaProchaine` (semaine sans cours) : si rien cette semaine, la ou les productions de la prochaine échéance.
     * @returns {Array<{titre, date}>} triées par date
     */
    function productionsQuiViennent(lu, sinonLaProchaine) {
        const aVenir = (lu.productions || [])
            .map((p) => ({ titre: titreDe(p), date: echeanceDe(p, lu.gcId) }))
            .filter((x) => x.date && x.date >= lu.isoAuj)
            .sort((a, b) => a.date.localeCompare(b.date));
        const vendredi = plus(lu.lundi, 4);
        const cetteSemaine = aVenir.filter((x) => x.date <= vendredi);
        if (cetteSemaine.length || !sinonLaProchaine || !aVenir.length) return cetteSemaine;
        return aVenir.filter((x) => x.date === aVenir[0].date);
    }

    const ligneQuiVient = (lu) => (x) => ({
        sur: MOTS.senVient, titre: x.titre,
        sous: MOTS.aRemettre(x.date === lu.isoAuj ? MOTS.aujourdhui : jourEtMois(x.date)),
        bouton: MOTS.voir, param: NAV.productions
    });

    /** `lu.attente` : [{ n, titre, ms }], les travaux reçus et pas encore évalués, par production (lus par l'accueil). */
    const ligneAEvaluer = (sur) => (it) => ({
        sur, titre: MOTS.travaux(it.n, it.titre),
        sous: it.ms > 0 ? MOTS.environ(dureeTexte(it.ms)) : MOTS.recus,
        bouton: MOTS.evaluer, param: NAV.evaluer
    });

    /** « Tes productions » : ce qui s'en vient et ce qui attend. En semaine sans cours, ce qui attend passe devant. */
    function carteProductions(lu, sansCours) {
        const viennent = productionsQuiViennent(lu, sansCours).map(ligneQuiVient(lu));
        const attendent = (lu.attente || []).map(ligneAEvaluer(MOTS.aEvaluer));
        const lignes = sansCours ? attendent.concat(viennent) : viennent.concat(attendent);
        return carteDeLignes('auj-b2', MOTS.tesProductions, lignes, MOTS.rienDuCoteDesProductions,
            { mot: (reste, total) => MOTS.voirTout(total), param: NAV.evaluer });
    }

    /**
     * Le temps par jour d'ici la limite : temps total ÷ jours restants, arrondi aux cinq minutes. null (muet) si une
     * production n'a pas de temps connu, s'il ne reste aucun jour, ou si rien n'attend.
     */
    function tempsParJour(attente, joursRestants) {
        const items = attente || [];
        if (!items.length || !(joursRestants >= 1) || items.some((it) => !(it.ms > 0))) return null;
        const minutes = items.reduce((s, it) => s + it.ms, 0) / 60000 / joursRestants;
        return Math.max(PAS_EN_MINUTES, Math.round(minutes / PAS_EN_MINUTES) * PAS_EN_MINUTES) * 60000;
    }

    function carteResteAEvaluer(lu) {
        const nature = lu.moment.natureLimite === 'remise' ? 'remise' : 'fin';
        const parJour = tempsParJour(lu.attente, lu.moment.joursRestants);
        return carteDeLignes('auj-b2', MOTS.resteAEvaluer, (lu.attente || []).map(ligneAEvaluer('')), MOTS.rienAEvaluer,
            { mot: (reste, total) => MOTS.voirTout(total), param: NAV.evaluer })
            + (parJour ? `<p class="auj-attenue auj-total">${esc(MOTS.parJour[nature](dureeTexte(parJour)))}</p>` : '');
    }

    /* ---------------------------- À surveiller cette semaine ---------------------------- */
    /** Les faits d'un·e élève s'empilent : Map da → [{ texte, date }]. */
    const ajouter = (parDA, da, fait) => { if (!parDA.has(da)) parDA.set(da, []); parDA.get(da).push(fait); };

    /** (a) Absences aux deux derniers cours saisis, le dernier datant de sept jours ou moins. */
    function faitsAbsences(lu, depuis, parDA) {
        const presences = lu.presences || [];
        const dates = [...new Set(presences.map((p) => p.date))].sort().slice(-2);
        if (dates.length < 2 || dates[1] < depuis) return;
        (lu.etudiants || []).forEach((e) => {
            const deux = dates.map((d) => presences.find((p) => p.da === e.da && p.date === d));
            if (deux.every((p) => p && Number(p.periodesPresentes) === 0)) ajouter(parDA, e.da, { texte: MOTS.absences, date: dates[1] });
        });
    }

    const quandAttendu = (ech, isoAuj) => (ech > plus(isoAuj, -JOURS_RECENTS) ? JOURS[dateDe(ech).getDay()] : 'le ' + jourEtMois(ech).split(' ').slice(1).join(' '));

    /** Les productions non remises de ce groupe dont l'échéance est passée, depuis `depuis` (ou toutes) : [{ da, titre, date }]. */
    function nonRemises(lu, depuis) {
        const parId = new Map((lu.productions || []).map((p) => [p.id, p]));
        return (lu.lignes || []).filter((l) => l._workflow === 'non-recu' && parId.has(l.productionId))
            .map((l) => ({ da: l.da || l.etudiantDA, titre: titreDe(parId.get(l.productionId)), date: echeanceDe(parId.get(l.productionId), lu.gcId) }))
            .filter((x) => x.date && x.date < lu.isoAuj && (!depuis || x.date >= depuis));
    }

    /** Le jour (local) où une copie a été évaluée ; '' si la date manque. */
    function jourEvalue(evaluation) {
        const d = evaluation && evaluation.dateEvaluation ? new Date(evaluation.dateEvaluation) : null;
        return d && !isNaN(d.getTime()) ? iso(d) : '';
    }

    /* Une copie qui entre dans le fait (c) : évaluée et enregistrée, chiffrée, ni diagnostique ni remplacée par une reprise. */
    const copieJugee = (l) => l._workflow === 'evalue' && l.statut === 'evalue' && !l.remplacee && !l.diagnostique
        && !l.nonEnregistree && typeof l.noteChiffree === 'number';

    /** (c) Copie évaluée depuis sept jours ou moins, note sous le seuil minimal de réussite. Sans seuil lu : muet. */
    function faitsSousLeSeuil(lu, depuis, parDA) {
        if (typeof lu.seuil !== 'number') return;
        const parId = new Map((lu.evaluations || []).map((e) => [e.id, e]));
        const titres = new Map((lu.productions || []).map((p) => [p.id, titreDe(p)]));
        (lu.lignes || []).filter((l) => copieJugee(l) && l.noteChiffree < lu.seuil).forEach((l) => {
            const date = jourEvalue(parId.get(l.evaluationId));
            if (date >= depuis && date <= lu.isoAuj) ajouter(parDA, l.da, { texte: MOTS.sousLeSeuil(titres.get(l.productionId) || 'Production'), date });
        });
    }

    /**
     * Les élèves à surveiller : un·e élève = une entrée, avec tous ses faits. Plus d'un fait d'abord, puis le plus récent.
     * @returns {Array<{eleve, faits: Array<{texte, date}>}>}
     */
    function aSurveiller(lu) {
        const depuis = plus(lu.isoAuj, -JOURS_RECENTS);
        const parDA = new Map();
        faitsAbsences(lu, depuis, parDA);
        nonRemises(lu, depuis).forEach((x) => ajouter(parDA, x.da, { texte: MOTS.nonRemis(x.titre, quandAttendu(x.date, lu.isoAuj)), date: x.date }));
        faitsSousLeSeuil(lu, depuis, parDA);
        return trier(lu, parDA, (a, b) => b.recent.localeCompare(a.recent));
    }

    /** Les entrées par élève du groupe, plus d'un fait d'abord, puis selon `ensuite`. */
    function trier(lu, parDA, ensuite) {
        const eleves = new Map((lu.etudiants || []).map((e) => [e.da, e]));
        return [...parDA.entries()].filter(([da]) => eleves.has(da))
            .map(([da, faits]) => ({ eleve: eleves.get(da), faits, recent: faits.map((f) => f.date || '').sort().pop(), ecart: Math.min(...faits.map((f) => (typeof f.ecart === 'number' ? f.ecart : Infinity))) }))
            .sort((a, b) => (Math.min(b.faits.length, 2) - Math.min(a.faits.length, 2)) || ensuite(a, b));
    }

    const ligneEleve = (x) => ({ titre: nomCourt(x.eleve), sous: x.faits.map((f) => f.texte).join(' · '), bouton: MOTS.voir, param: NAV.profil });
    const suiteEleves = { mot: (reste) => MOTS.etAutres(reste), param: NAV.groupe };

    const carteASurveiller = (lu) => carteDeLignes('auj-b3', MOTS.aSurveiller, aSurveiller(lu).map(ligneEleve), MOTS.rienASurveiller, suiteEleves);

    /* ---------------------------- Notes à regarder avant la remise ---------------------------- */
    /**
     * Non remis de tout le trimestre, et note du cours à trois points ou moins de la NOTE DE PASSAGE, de part et
     * d'autre (`lu.notePassage` ; Grégoire, 25 déc. 2026, 10 h 35 : c'est elle qui décide de la réussite du cours, pas
     * le seuil minimal de réussite de l'échelle, qui sert aux copies dans « À surveiller »).
     * `lu.noteDuCours(da)` : la note retenue si elle existe, sinon la note affichée ; null → aucune ligne de note.
     */
    function notesARegarder(lu) {
        const parDA = new Map();
        const comptes = new Map();
        nonRemises(lu, null).forEach((x) => comptes.set(x.da, (comptes.get(x.da) || 0) + 1));
        comptes.forEach((n, da) => ajouter(parDA, da, { texte: MOTS.productionsNonRemises(n) }));
        if (typeof lu.notePassage === 'number' && typeof lu.noteDuCours === 'function') {
            (lu.etudiants || []).forEach((e) => {
                const note = lu.noteDuCours(e.da);
                if (typeof note !== 'number' || Math.abs(note - lu.notePassage) > MARGE_DU_SEUIL) return;
                // La note s'écrit par le seul formateur de l'app (note-pourcentage.js, #1137) : au dixième, à la virgule.
                ajouter(parDA, e.da, { texte: MOTS.presDuSeuil(formaterNotePourcentage(note)), ecart: Math.abs(note - lu.notePassage) });
            });
        }
        return trier(lu, parDA, (a, b) => a.ecart - b.ecart);
    }

    function carteNotesARegarder(lu) {
        const nature = lu.moment.natureLimite === 'remise' ? 'remise' : 'fin';
        return carteDeLignes('auj-b3', MOTS.notesARegarder[nature], notesARegarder(lu).map(ligneEleve), MOTS.aucuneNoteARegarder, suiteEleves)
            + `<div class="auj-boutons">${bouton(MOTS.voirMesResultats, NAV.resultats)}</div>`;
    }

    /* ---------------------------- Les leçons ---------------------------- */
    const premierObjectif = (lecon) => {
        const objectifs = (lecon && lecon.metadata && Array.isArray(lecon.metadata.objectifs)) ? lecon.metadata.objectifs : [];
        const premier = objectifs.find((o) => o && typeof o.texte === 'string' && o.texte.trim());
        return premier ? premier.texte.trim() : '';
    };
    const titreDeLecon = (lecon) => (lecon ? (lecon.titre || 'leçon sans titre') : '');

    /** « Au programme » (ou « Leçon du jeudi 29 ») : la leçon de la séance, son rang, son premier objectif. */
    function programme(lu, seance, motDuTitre) {
        const lecon = lu.lecon(seance);
        const rang = lu.seances.findIndex((x) => x.date === seance.date && x.debut === seance.debut) + 1;
        const objectif = premierObjectif(lecon);
        const details = [rang ? MOTS.seanceSur(rang, lu.seances.length) : '', objectif ? MOTS.objectif(objectif) + (/[.!?…]$/.test(objectif) ? '' : '.') : ''].filter(Boolean).join(' ');
        return `<h3 class="auj-bloc-titre auj-bloc-titre--suite">${esc(motDuTitre)}</h3>
            ${lecon ? `<p class="auj-texte"><strong>${esc(titreDeLecon(lecon))}</strong></p>` : `<p class="auj-texte">${esc(MOTS.rienDePrevu)}</p>`}
            ${details ? `<p class="auj-attenue">${esc(details)}</p>` : ''}`;
    }

    const boutonDeLecon = (lu, seance) => bouton(lu.lecon(seance) ? MOTS.voirLaLecon : MOTS.preparer, NAV.carte);
    const quandSeance = (s) => jourEtMois(s.date) + (s.debut ? ', ' + heure(s.debut) : '');

    /** « Pour le retour » : les deux prochaines séances du groupe et leur leçon. */
    function cartePourLeRetour(lu) {
        const lignes = lu.seances.filter((s) => s.date > lu.isoAuj).slice(0, 2).map((s) => {
            const lecon = lu.lecon(s);
            return { titre: MOTS.leconDu(jourEtNumero(s.date)), sous: lecon ? titreDeLecon(lecon) : MOTS.rienDePrevu, bouton: lecon ? MOTS.voir : MOTS.preparer, param: NAV.carte };
        });
        return carteDeLignes('auj-b3', MOTS.pourLeRetour, lignes, MOTS.aucuneSeanceAVenir, null);
    }

    /* ---------------------------- La première carte, selon le moment ---------------------------- */
    /** Une semaine de cours. Avec une séance aujourd'hui : elle, et « Au programme » ; sinon le prochain cours et sa leçon. */
    function aujourdhuiEnCours(lu) {
        const s = lu.seances.find((x) => x.date === lu.isoAuj);
        if (s) {
            const ou = [lu.groupe, s.local ? 'local ' + s.local : ''].filter(Boolean).join(' · ');
            return `<p class="auj-texte"><strong>${esc(heure(s.debut))}</strong>${ou ? ' · ' + esc(ou) : ''}</p>
                ${programme(lu, s, MOTS.auProgramme)}
                <div class="auj-boutons">${bouton(MOTS.saisirLesPresences, NAV.presences, 'btn-principal')}${boutonDeLecon(lu, s)}</div>`;
        }
        const prochaine = lu.seances.find((x) => x.date > lu.isoAuj);
        return `<p class="auj-attenue">${esc(MOTS.pasDeCours)}</p>`
            + (prochaine ? `<p class="auj-texte">${esc(MOTS.prochainCours(quandSeance(prochaine)))}</p>
                ${programme(lu, prochaine, MOTS.leconDu(jourEtNumero(prochaine.date)))}
                <div class="auj-boutons">${boutonDeLecon(lu, prochaine)}</div>` : '');
    }

    /** Un congé ou une semaine sans cours : ce qu'est le jour (ou la semaine), puis la date du retour. */
    function aujourdhuiSansCours(lu) {
        const m = lu.moment;
        const titre = (!m.conge && m.semaine && m.semaine.nature !== 'cours' && window.AccueilMoment) ? window.AccueilMoment.titreDeSemaine(m.semaine, m) : null;
        const quoi = m.conge ? MOTS.conge(m.conge.motif) : (titre ? titre.fort + '.' : MOTS.pasDeCours);
        const prochaine = lu.seances.find((x) => x.date > lu.isoAuj);
        return `<p class="auj-texte">${esc(quoi)}</p>`
            + (prochaine ? `<p class="auj-texte">${esc(MOTS.coursReprennent)}<strong>${esc(jourEtMois(prochaine.date) + (prochaine.debut ? ', à ' + heure(prochaine.debut) : ''))}</strong>.</p>` : '');
    }

    /** Après le dernier cours : les jours qui restent avant la remise des notes (ou la fin du trimestre). */
    function aujourdhuiEnFin(lu) {
        const m = lu.moment;
        const nature = m.natureLimite === 'remise' ? 'remise' : 'fin';
        const reste = m.joursRestants >= 1
            ? `Il reste <strong>${esc(MOTS.ilReste(m.joursRestants))}</strong>${esc(MOTS.avantLaLimite[nature] + jourEtMois(m.limite))}.`
            : esc(MOTS.limiteAujourdhui[nature]);
        return `<p class="auj-texte">${esc(MOTS.coursTermines)}</p><p class="auj-texte">${reste}</p>`;
    }

    /* ---------------------------- Entre deux trimestres (lot D) ---------------------------- */
    const majuscule = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
    /** « d’automne », « de printemps », depuis « l’automne », « le printemps » ; '' sans saison reconnue. */
    const deSaison = (saison) => (saison ? (saison.startsWith('le ') ? 'de ' + saison.slice(3) : 'd’' + saison.slice(2)) : '');
    const jours = (n) => (n > 1 ? `${n} jours` : '1 jour');

    /** Le trimestre est terminé ; le suivant commence dans N jours (E15, E6). Un congé saisi ce jour-là est nommé. */
    function aujourdhuiEntre(lu) {
        const m = lu.moment;
        const s = m.suivant;
        const debut = !s ? '' : (s.dansJours >= 1
            ? `<p class="auj-texte">${esc(MOTS.commenceDans(majuscule(s.saison)))}<strong>${esc(jours(s.dansJours))}</strong>, le ${esc(jourEtMois(s.dateDebut))}.</p>`
            : `<p class="auj-texte">${esc(MOTS.commenceAujourdhui(majuscule(s.saison)))}</p>`);
        return (m.conge ? `<p class="auj-texte">${esc(MOTS.conge(m.conge.motif))}</p>` : '')
            + `<p class="auj-texte">${esc(MOTS.trimestreTermine(deSaison(m.termine.saison)))}</p>` + debut;
    }

    /**
     * Un geste qui se fait DANS le trimestre terminé (bilan, appréciation) : « Fait » si une donnée le prouve ; son
     * bouton tant que ce trimestre est l'actif ; ensuite (l'hiver est activé), la ligne dit où il se fait encore.
     */
    function gesteDuTrimestre(termine, fait, titre, sous, mot) {
        if (fait) return { titre, sous, fait: true };
        if (termine.actif) return { titre, sous, bouton: mot, param: NAV.bilan };
        return { titre, sous: MOTS.dansCeTrimestre, bouton: MOTS.voir, param: NAV.trimestre };
    }

    /**
     * « Clore le trimestre » : on ne clôt jamais un trimestre actif (`archiverTrimestre`). Tant qu'il l'est, la ligne
     * dit ce qu'elle attend, sans bouton (E19, S6) ; ensuite son bouton ouvre Cadre › Trimestre, où se trouve « Clore ».
     */
    function ligneClore(m) {
        if (m.termine.archive) return { titre: MOTS.cloreLeTrimestre, sous: MOTS.cloreSous, fait: true };
        if (m.termine.actif) return { titre: MOTS.cloreLeTrimestre, sous: MOTS.cloreApres(m.suivant && m.suivant.saison) };
        return { titre: MOTS.cloreLeTrimestre, sous: MOTS.cloreSous, bouton: MOTS.clore, param: NAV.trimestre };
    }

    /** « Pour terminer l'automne » : le bilan, l'appréciation, la clôture. `lu.entre` : { bilanFait, appreciation: { faites, groupes } }. */
    function cartePourTerminer(lu) {
        const m = lu.moment;
        const a = lu.entre.appreciation || { faites: 0, groupes: 0 };
        const toutes = a.groupes > 0 && a.faites >= a.groupes;
        const appreciation = gesteDuTrimestre(m.termine, toutes, MOTS.ajouterAppreciation, MOTS.appreciationSous, MOTS.importer);
        if (!toutes && a.faites > 0 && m.termine.actif) appreciation.sous = MOTS.appreciationPartielle(a.faites, a.groupes);
        return titreDeCarte('auj-b2', MOTS.pourTerminer(m.termine.saison)) + liste([
            gesteDuTrimestre(m.termine, !!lu.entre.bilanFait, MOTS.faireTonBilan, MOTS.bilanSous, MOTS.ouvrir),
            appreciation, ligneClore(m)]);
    }

    /** « Pour préparer l'hiver » : créer le trimestre (« Fait » dès qu'un trimestre à venir existe), les productions, la pratique. */
    function cartePourPreparer(lu) {
        const s = lu.moment.suivant;
        return titreDeCarte('auj-b3', MOTS.pourPreparer(s && s.saison)) + liste([
            s ? { titre: MOTS.creerLeTrimestre, sous: MOTS.creerSous, fait: true }
                : { titre: MOTS.creerLeTrimestre, sous: MOTS.creerSous, bouton: MOTS.creer, param: NAV.trimestre },
            { titre: MOTS.revoirProductions, sous: MOTS.productionsSous, bouton: MOTS.voir, param: NAV.productions },
            { titre: MOTS.revoirPratique, sous: MOTS.pratiqueSous, bouton: MOTS.voir, param: NAV.pratique }]);
    }

    /** Entre deux trimestres ; null avant le tout premier trimestre (rien n'est terminé) : les cartes d'avant restent. */
    const cartesEntre = (lu) => ((lu.entre && lu.moment.termine) ? [aujourdhuiEntre(lu), cartePourTerminer(lu), cartePourPreparer(lu)] : null);

    const CARTES = {
        'cours': (lu) => [aujourdhuiEnCours(lu), carteProductions(lu, false), carteASurveiller(lu)],
        'sans-cours': (lu) => [aujourdhuiSansCours(lu), carteProductions(lu, true), cartePourLeRetour(lu)],
        'fin': (lu) => [aujourdhuiEnFin(lu), carteResteAEvaluer(lu), carteNotesARegarder(lu)],
        'entre': cartesEntre
    };

    /**
     * Les trois cartes du moment, en HTML : [aujourd'hui (sans sa tête : salutation, titre et date), deuxième, troisième].
     * null pour un moment que ce module ne couvre pas (`inconnu`, et `entre` avant le tout premier trimestre) : l'accueil
     * garde alors ses cartes d'avant.
     * @param {Object} lu - ce que l'accueil a lu : { moment, isoAuj, lundi, gcId, groupe, seances, lecon(seance),
     *   productions, lignes, etudiants, attente, presences, evaluations, seuil, notePassage, noteDuCours(da) } ;
     *   entre deux trimestres : { moment, isoAuj, entre: { bilanFait, appreciation: { faites, groupes } } }
     */
    function construire(lu) {
        const faire = lu && lu.moment ? CARTES[lu.moment.moment] : null;
        return faire ? faire(lu) : null;
    }

    window.AccueilCartesEnseignement = Object.freeze({
        MOTS, construire, couvre: (moment) => Object.prototype.hasOwnProperty.call(CARTES, moment),
        _aSurveiller: aSurveiller, _notesARegarder: notesARegarder, _productionsQuiViennent: productionsQuiViennent, _tempsParJour: tempsParJour
    });
})();
