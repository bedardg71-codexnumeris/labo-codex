/* ===================================
   LE MOMENT DU TRIMESTRE (25 déc. 2026, lot A des cartes de l'accueil, visé pour la 1.304)

   Consigne : plans de travail/CONSIGNE-2026-12-25-cartes-de-l-accueil.md (§ 2 et § 3).

   Module PUR : il reçoit la date, le cadre du calendrier, les jours du calendrier et la liste des
   trimestres ; il rend le moment et ses dates. Il n'écrit rien, ne lit ni `db` ni le document :
   l'accueil de l'enseignement (accueil-aujourdhui.js) et celui des services (accueil-ortho.js) lui
   passent ce qu'ils ont lu. Aucune date n'est devinée, aucune liste de fériés n'est inscrite ici :
   un congé n'est nommé que s'il est saisi dans les dates du trimestre.

   Les cinq moments :
     cours       de `dateDebut` à `finCours`, une semaine où il y a au moins un jour de cours ou de
                 reprise, et aujourd'hui n'est pas un congé ;
     sans-cours  entre ces dates, un jour de congé, ou une semaine sans aucun jour de cours ;
     fin         de `finCours` (exclu) à `remiseNotes` en enseignement, à `finTrimestre` dans les services ;
     entre       après cette date, ou avant `dateDebut` ; `termine` nomme alors le trimestre que l'on vient de finir ;
     inconnu     aucune date saisie.

   Samedi et dimanche, on regarde la semaine qui vient.
   =================================== */

(function () {
    'use strict';

    const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
        'septembre', 'octobre', 'novembre', 'décembre'];

    /* Les mots communs aux trois accueils (E1 à E3 de la consigne), PROPOSÉS, à relire par Grégoire. */
    const MOTS = {
        poserLesDates: 'Pose les dates de ton trimestre pour que ces cartes suivent le calendrier.',
        semaineSansCours: 'Semaine sans cours',
        semaineExamens: 'Semaine d’examens',
        entreLesSemaines: (avant, apres) => `entre les semaines ${avant} et ${apres}`,
        entre: (a, b) => `Entre ${a} et ${b}`,
        semaineDu: (jour, mois) => `Semaine du ${jour} ${mois}`,
        semaineDuBas: (jour, mois) => `semaine du ${jour} ${mois}`,
        conge: 'Congé',
        sansCours: 'Sans cours',
        sansSeance: 'Sans séance',
        examens: 'Examens',
        horaireDu: (jour) => `Horaire du ${jour}`,
        remiseDesNotes: 'Remise des notes',
        finDuTrimestre: 'Fin du trimestre',
        aRemettre: (titre) => `À remettre : ${titre}`
    };

    const pad = (n) => String(n).padStart(2, '0');
    const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const estIso = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
    const dateDe = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };
    const plus = (s, n) => { const d = dateDe(s); d.setDate(d.getDate() + n); return iso(d); };
    /** Jours entiers de `a` à `b` (b - a), sans dépendre de l'heure d'été. */
    const enUTC = (s) => { const [a, m, j] = s.split('-').map(Number); return Date.UTC(a, m - 1, j); };
    const ecartEnJours = (a, b) => Math.round((enUTC(b) - enUTC(a)) / 86400000);
    const jourDuMois = (d) => (window.dateEnLettres ? window.dateEnLettres.jourEnLettres(d.getDate()) : String(d.getDate()));
    const estJourDeCours = (info) => !!info && (info.statut === 'cours' || info.statut === 'reprise');

    /** Les dates du cadre, sans rien deviner. `debutTrimestre` : l'ancien nom de `dateDebut`, encore lu ailleurs. */
    function datesDuCadre(cadre, type) {
        const c = cadre || {};
        const d = (v) => (estIso(v) ? v : null);
        const dateDebut = d(c.dateDebut) || d(c.debutTrimestre);
        const finCours = d(c.finCours);
        const finTrimestre = d(c.finTrimestre);
        const remiseNotes = d(c.remiseNotes);
        // Sans `remiseNotes` : `finTrimestre`. Sans `finTrimestre` : `finCours`.
        const limite = type === 'service' ? (finTrimestre || finCours) : (remiseNotes || finTrimestre || finCours);
        const natureLimite = (type !== 'service' && remiseNotes) ? 'remise' : 'fin';
        const derniere = [finCours, finTrimestre, remiseNotes].filter(Boolean).sort().pop() || null;
        return { dateDebut, finCours, finTrimestre, remiseNotes, limite, natureLimite, derniere, connu: !!(dateDebut && finCours) };
    }

    /** Le lundi de la semaine regardée : celle du jour ; samedi et dimanche, celle qui vient. */
    function lundiRegarde(isoJour) {
        const d = dateDe(isoJour);
        const rang = (d.getDay() + 6) % 7;            // lundi = 0 … dimanche = 6
        return plus(isoJour, rang >= 5 ? 7 - rang : -rang);
    }

    /**
     * Une semaine du lundi au vendredi, lue dans le calendrier.
     * @returns {{lundi, jours: [{date, statut, motif, jourRemplace}], nature, numeroSemaine, semaineAvant, semaineApres}}
     *   nature : 'cours' | 'sans-cours' | 'examens' | 'fin' | 'entre' | 'inconnu'
     */
    function decrireSemaine(lundi, contexte) {
        const c = contexte || {};
        const calendrier = c.jours || {};
        const dates = datesDuCadre(c.cadre, c.type);
        const jours = [0, 1, 2, 3, 4].map((i) => {
            const date = plus(lundi, i);
            const info = calendrier[date] || {};
            return { date, statut: info.statut || null, motif: info.motif || '', jourRemplace: info.jourRemplace || '', numeroSemaine: info.numeroSemaine || null };
        });
        const vendredi = jours[4].date;
        let nature;
        let numeroSemaine = null;
        if (!dates.connu) nature = 'inconnu';
        else if (jours.some(estJourDeCours)) {
            nature = 'cours';
            const porteur = jours.find((j) => j.numeroSemaine);
            numeroSemaine = porteur ? porteur.numeroSemaine : null;
        }
        else if (vendredi < dates.dateDebut || lundi > dates.derniere) nature = 'entre';
        else if (jours.some((j) => j.statut === 'semaine-examens')) nature = 'examens';
        else if (lundi <= dates.finCours) nature = 'sans-cours';
        else nature = 'fin';

        // « entre les semaines 7 et 8 » : les numéros des jours de cours les plus proches, de part et d'autre.
        let semaineAvant = null;
        let semaineApres = null;
        if (nature === 'sans-cours') {
            const cles = Object.keys(calendrier).filter((k) => estJourDeCours(calendrier[k]) && calendrier[k].numeroSemaine).sort();
            const avant = cles.filter((k) => k < lundi).pop();
            const apres = cles.find((k) => k > vendredi);
            semaineAvant = avant ? calendrier[avant].numeroSemaine : null;
            semaineApres = apres ? calendrier[apres].numeroSemaine : null;
        }
        return { lundi, jours, nature, numeroSemaine, semaineAvant, semaineApres };
    }

    /** « l'automne », « l'hiver », « l'été » : seulement pour une saison reconnue dans le nom du trimestre ; sinon ''. */
    function nomDeSaison(trimestre) {
        const nom = String((trimestre && trimestre.nom) || '').trim().toLowerCase();
        const saison = ['automne', 'hiver', 'été', 'printemps'].find((s) => nom.split(/\s+/)[0] === s);
        if (!saison) return '';
        return saison === 'printemps' ? 'le printemps' : 'l’' + saison;
    }

    /**
     * Le trimestre suivant : le plus proche dont `dateDebut` est à venir (l'actif compris). null s'il n'existe pas.
     * Le trimestre à terminer : l'actif s'il est fini ; sinon le plus récent non clos dont la fin est passée.
     * `trimestres` : [{ id, nom, actif, archive, cadre }], le cadre de chacun lu par l'appelant.
     */
    function autourDuTrimestre(isoJour, trimestres, type) {
        const liste = (Array.isArray(trimestres) ? trimestres : []).filter(Boolean)
            .map((t) => ({ t, dates: datesDuCadre(t.cadre, type) }));
        const aVenir = liste.filter((x) => x.dates.dateDebut && x.dates.dateDebut > isoJour)
            .sort((a, b) => a.dates.dateDebut.localeCompare(b.dates.dateDebut))[0] || null;
        const finis = liste.filter((x) => !x.t.archive && x.dates.limite && x.dates.limite < isoJour);
        const actifFini = finis.find((x) => x.t.actif) || null;
        const dernierFini = finis.slice().sort((a, b) => a.dates.limite.localeCompare(b.dates.limite)).pop() || null;
        const aTerminer = actifFini || dernierFini;
        const forme = (x) => (x ? { id: x.t.id, nom: x.t.nom || '', saison: nomDeSaison(x.t), actif: !!x.t.actif, archive: !!x.t.archive, dateDebut: x.dates.dateDebut, limite: x.dates.limite } : null);
        const suivant = forme(aVenir);
        if (suivant) suivant.dansJours = ecartEnJours(isoJour, suivant.dateDebut);
        // Le dernier trimestre fini, clos ou non (lot D) : une fois clos, il n'est plus « à terminer », mais la carte
        // « Pour terminer » le montre encore, avec ses gestes faits.
        const dernier = liste.filter((x) => x.dates.limite && x.dates.limite < isoJour)
            .sort((a, b) => a.dates.limite.localeCompare(b.dates.limite)).pop() || null;
        return { suivant, aTerminer: forme(aTerminer), dernierFini: forme(dernier), actif: forme(liste.find((x) => x.t.actif) || null) };
    }

    /**
     * Le trimestre que l'on vient de finir, entre deux trimestres (lot D des cartes de l'accueil) : l'actif s'il est
     * fini (sa date limite est passée, ou ses notes livrées sont rangées) ; sinon le dernier trimestre fini, clos ou
     * non (l'hiver est déjà activé). null hors du moment `entre`, et avant le tout premier trimestre.
     */
    function trimestreTermine(moment, jour, dates, autour) {
        if (moment !== 'entre') return null;
        const actifFini = !!dates.dateDebut && jour >= dates.dateDebut;
        return (actifFini && autour.actif) || autour.dernierFini;
    }

    /** Lequel des cinq moments, à ce jour ('AAAA-MM-JJ'), pour ces dates (`datesDuCadre`). */
    function quelMoment(jour, dates, lu) {
        if (!dates.connu) return 'inconnu';
        if (jour < dates.dateDebut) return 'entre';
        if (jour <= dates.finCours) return (!lu.conge && lu.semaine.nature === 'cours') ? 'cours' : 'sans-cours';
        if (jour <= dates.limite) return lu.notesLivrees ? 'entre' : 'fin';
        return 'entre';
    }

    /**
     * Le moment du trimestre.
     * @param {Object} p
     * @param {Date}   p.aujourdhui
     * @param {string} [p.type]          'enseignement' (défaut) ou 'service'
     * @param {Object} [p.cadre]         le cadre du calendrier du trimestre actif
     * @param {Object} [p.jours]         le calendrier complet du trimestre actif ({ 'AAAA-MM-JJ': { statut, motif… } })
     * @param {Array}  [p.trimestres]    [{ id, nom, actif, archive, cadre }]
     * @param {boolean} [p.notesLivrees] les notes livrées du trimestre actif sont déjà rangées
     */
    function calculer(p) {
        const q = p || {};
        const type = q.type === 'service' ? 'service' : 'enseignement';
        const jour = iso(q.aujourdhui || new Date());
        const calendrier = q.jours || {};
        const dates = datesDuCadre(q.cadre, type);
        const finDeSemaine = (dateDe(jour).getDay() + 6) % 7 >= 5;
        const lundi = lundiRegarde(jour);
        const semaine = decrireSemaine(lundi, { cadre: q.cadre, jours: calendrier, type });
        const infoDuJour = calendrier[jour] || {};
        const conge = infoDuJour.statut === 'conge' ? { motif: infoDuJour.motif || '' } : null;
        const moment = quelMoment(jour, dates, { conge, semaine, notesLivrees: type === 'enseignement' && !!q.notesLivrees });

        // Le retour : le premier jour de cours ou de reprise après aujourd'hui.
        const retour = Object.keys(calendrier).filter((k) => k > jour && estJourDeCours(calendrier[k])).sort()[0] || null;
        const autour = autourDuTrimestre(jour, q.trimestres, type);
        return {
            moment, type, aujourdhui: jour, finDeSemaine, lundi, semaine, conge, retour,
            dateDebut: dates.dateDebut, finCours: dates.finCours, limite: dates.limite, natureLimite: dates.natureLimite,
            joursRestants: (moment === 'fin' && dates.limite) ? ecartEnJours(jour, dates.limite) : null,
            suivant: autour.suivant, aTerminer: autour.aTerminer, termine: trimestreTermine(moment, jour, dates, autour)
        };
    }

    /**
     * Le titre de la semaine quand elle n'est pas une semaine de cours : { fort, suite } ; null pour une semaine de
     * cours (chaque accueil garde son « Semaine N sur M »). `autour` : { suivant, aTerminer } du moment.
     */
    function titreDeSemaine(semaine, autour) {
        const d = dateDe(semaine.lundi);
        const semaineDu = [jourDuMois(d), MOIS[d.getMonth()]];
        if (semaine.nature === 'cours') return null;
        if (semaine.nature === 'sans-cours') {
            return { fort: MOTS.semaineSansCours, suite: (semaine.semaineAvant && semaine.semaineApres && semaine.semaineAvant !== semaine.semaineApres) ? ', ' + MOTS.entreLesSemaines(semaine.semaineAvant, semaine.semaineApres) : '' };
        }
        if (semaine.nature === 'examens') return { fort: MOTS.semaineExamens, suite: '' };
        const saisons = semaine.nature === 'entre' ? saisonsAutour(semaine, autour) : null;
        if (saisons) return { fort: MOTS.entre(...saisons), suite: ', ' + MOTS.semaineDuBas(...semaineDu) };
        return { fort: MOTS.semaineDu(...semaineDu), suite: '' };
    }

    /** [« l'automne », « l'hiver »] si la semaine tombe entre deux trimestres dont la saison est connue ; sinon null. */
    function saisonsAutour(semaine, autour) {
        const avant = autour && autour.aTerminer;
        const apres = autour && autour.suivant;
        if (!avant || !apres || !avant.saison || !apres.saison || avant.id === apres.id) return null;
        // Seulement si la semaine tombe bien entre les deux : avant le début du suivant.
        return semaine.lundi < apres.dateDebut ? [avant.saison, apres.saison] : null;
    }

    /**
     * Ce qu'un jour de l'agenda dit de lui-même : les congés et les journées particulières, nommés. [] si rien.
     * `sansSeance` : dans les services, un jour d'une semaine sans cours se dit « Sans séance ».
     */
    function notesDuJour(jour, contexte) {
        const c = contexte || {};
        const dates = datesDuCadre(c.cadre, c.type);
        const notes = [];
        if (jour.statut === 'conge') notes.push(jour.motif || MOTS.conge);
        else if (jour.statut === 'semaine-examens') notes.push(MOTS.examens);
        else if (jour.statut === 'semaine-planification') notes.push(c.type === 'service' ? MOTS.sansSeance : MOTS.sansCours);
        else if (jour.statut === 'reprise' && jour.jourRemplace) notes.push(MOTS.horaireDu(String(jour.jourRemplace).toLowerCase()));
        if (c.type !== 'service' && dates.remiseNotes === jour.date) notes.push(MOTS.remiseDesNotes);
        if (c.type === 'service' && dates.finTrimestre === jour.date) notes.push(MOTS.finDuTrimestre);
        return notes;
    }

    /**
     * L'échéance d'une production pour UN groupe-cours, en lecture stricte (celle du calendrier) : la date de
     * l'entrée du groupe si les consignes sont transmises ; pas de repli sur la date commune quand des dates par
     * groupe existent sans entrée pour ce groupe. Rend 'AAAA-MM-JJ' ou null.
     */
    function echeanceStricte(production, groupeCoursId) {
        if (!production) return null;
        let date = null;
        if (production.echeancesParGroupe) {
            const entree = groupeCoursId ? production.echeancesParGroupe[groupeCoursId] : null;
            if (entree && entree.assignee !== false) date = entree.date || null;
        } else {
            date = production.dateEcheance || null;
        }
        return date ? String(date).slice(0, 10) : null;
    }

    window.AccueilMoment = Object.freeze({
        MOTS, calculer, decrireSemaine, titreDeSemaine, notesDuJour, echeanceStricte, lundiRegarde, nomDeSaison,
        _datesDuCadre: datesDuCadre
    });
})();
