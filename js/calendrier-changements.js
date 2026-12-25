/* ===============================
   MODULE : CE QU'UN NOUVEAU CALENDRIER CHANGE (#378, lot A de la 1.299, 24 déc. 2026)

   Décision de Grégoire (4 août et 15 oct. 2026, `plans de travail/DECISIONS-2026-10-15-groupe-3.md`,
   question 3) : AUCUN AUTOMATISME. Quand le calendrier du trimestre change (dates du trimestre,
   semaines spéciales, journées sans cours), les remises et les présences déjà saisies restent à leur
   date. L'application SIGNALE, sans rien déplacer, ce qui change de semaine ou tombe sur un jour
   devenu congé. Déplacer une remise reste un geste de l'enseignant·e.

   Ce module ne fait que LIRE et DIRE :
     - `comparer(avant, apres, …)` : fonction pure, le calendrier d'avant le geste contre celui d'après ;
     - `remisesSurConge(calendrier, remises)` : fonction pure, ce qui se recalcule plus tard (une remise
       assignée qui tombe sur un congé), sans calendrier d'avant ;
     - `signaler(avant)` et `afficher()` : la liste de Cadre › Trimestre (`#v2-changementsCalendrier`).
   RIEN N'EST ÉCRIT dans les données : ni étiquette sur les productions (#1079, 2.27, rayé le 11 déc. :
   « la semaine d'une production se lit dans le calendrier »), ni trace de la liste. Le calendrier de
   référence vit en mémoire, le temps d'une visite de Cadre › Trimestre.

   ⚠ La régénération du calendrier au démarrage ou au changement de trimestre ne passe JAMAIS par
   `signaler` : seuls les trois gestes de trimestre-v2-init.js l'appellent.

   Dépendances (lues à l'appel) : db, cle, echapperHtml, window.dateEnLettres, window.dateLocaleYMD,
   naviguerVers, window.modifierProduction.
   =============================== */

(function () {
    'use strict';

    const ID_ZONE = 'v2-changementsCalendrier';

    /* Mots proposés (consigne du 23 déc. 2026, T1 à T3), à valider par Grégoire. */
    const MOTS = {
        titre: 'Ce que le nouveau calendrier change',
        intro: 'Luciole n\'a déplacé aucune remise ni aucune présence. Voici celles que le nouveau calendrier touche.',
        titrePlusTard: 'Remises qui tombent sur un congé',
        semaine: (avant, apres) => `passe de la semaine ${avant} à la semaine ${apres}.`,
        conge: 'ce jour est maintenant un congé.',
        congePlusTard: 'ce jour est un congé.',
        plusCours: 'ce jour n\'est plus un jour de cours.',
        conservees: 'Elles sont conservées.',
        remiseDu: (date) => `remise du ${date}`,
        presencesDu: (date) => `Présences du ${date}`,
        titreLien: 'Ouvrir cette production'
    };

    /* ---------- Fonctions pures ---------- */

    /**
     * Ce qu'un jour EST dans un calendrier, pour la comparaison :
     *   'ouvrable' : un jour où le collège tient ses cours (cours, reprise, jour ouvrable hors horaire) ;
     *   'conge'    : une journée sans cours déclarée (institutionnelle, fériée ou personnelle) ;
     *   'ferme'    : fin de semaine, semaine de planification ou d'examens, après la fin des cours ;
     *   'hors'     : la date n'est pas dans le calendrier du trimestre.
     */
    function etatDuJour(infos) {
        if (!infos || !infos.statut) return 'hors';
        if (infos.statut === 'conge') return 'conge';
        if (infos.statut === 'cours' || infos.statut === 'reprise' || infos.statut === 'jour-ouvrable') return 'ouvrable';
        return 'ferme';
    }

    function semaineDuJour(infos) {
        const n = infos ? parseInt(infos.numeroSemaine, 10) : NaN;
        return n > 0 ? n : null;
    }

    /**
     * Les remises ASSIGNÉES des productions, une par (production, date). Même lecture que le calendrier et les
     * graphiques (`assignee !== false` et une date) : une case décochée n'est pas une remise. Une production à
     * échéances par groupe ne lit pas son ancienne `dateEcheance` (elle peut dater d'avant les groupes).
     * Les groupes ne sont nommés que si la production a des dates différentes selon le groupe.
     *
     * @param {Array} productions
     * @param {Array} groupesCours - ceux du trimestre ; une échéance d'un groupe disparu n'est plus une remise
     * @returns {Array<{productionId: string, titre: string, date: string, groupes: Array<string>}>}
     */
    function remisesAssignees(productions, groupesCours) {
        const gcs = Array.isArray(groupesCours) ? groupesCours.filter(Boolean) : [];
        const remises = [];
        (Array.isArray(productions) ? productions : []).forEach((p) => {
            if (!p || !p.id) return;
            const titre = String(p.titre || p.nom || p.id);
            const parGroupe = p.echeancesParGroupe && typeof p.echeancesParGroupe === 'object' ? p.echeancesParGroupe : null;
            if (!parGroupe) {
                if (p.dateEcheance) remises.push({ productionId: String(p.id), titre, date: String(p.dateEcheance), groupes: [] });
                return;
            }
            const parDate = new Map();
            gcs.forEach((gc) => {
                const entree = parGroupe[gc.id];
                if (!entree || entree.assignee === false || !entree.date) return;
                const liste = parDate.get(entree.date) || [];
                liste.push(String(gc.groupeNum || ''));
                parDate.set(entree.date, liste);
            });
            const plusieursDates = parDate.size > 1;
            [...parDate.keys()].sort().forEach((date) => {
                remises.push({ productionId: String(p.id), titre, date: String(date),
                    groupes: plusieursDates ? parDate.get(date).filter(Boolean) : [] });
            });
        });
        return remises;
    }

    /** Les dates où l'appel du cours a été noté. Une présence d'intervention (`facultatif`) n'est pas l'appel. */
    function datesAvecPresences(presences) {
        const dates = new Set();
        (Array.isArray(presences) ? presences : []).forEach((p) => {
            if (p && p.date && p.facultatif !== true) dates.add(String(p.date));
        });
        return [...dates].sort();
    }

    /**
     * LE CALENDRIER D'AVANT CONTRE CELUI D'APRÈS. Pure : ni lecture, ni écriture.
     *
     * Une remise est signalée quand son jour est devenu un congé, quand il n'est plus un jour de cours (fin de
     * semaine, semaine spéciale, après la fin des cours, hors du trimestre), ou quand sa semaine a changé.
     * Une seule ligne par remise ; le congé prime sur la semaine.
     * Supposition SA1 de la consigne : une remise DÉJÀ PASSÉE n'est signalée que si elle tombe sur un congé.
     *
     * Une date de présences est signalée quand elle était un jour de cours et ne l'est plus. Un changement de
     * semaine n'y est pas dit : la présence reste à sa date, et un congé ajouté tôt les listerait toutes.
     *
     * Sans calendrier d'avant (premier calendrier du trimestre), il n'y a rien à comparer.
     *
     * @param {Object|null} avant - calendrierComplet d'avant le geste
     * @param {Object|null} apres - calendrierComplet d'après ({} quand il vient d'être retiré)
     * @param {{remises?: Array, datesPresences?: Array<string>, aujourdhui?: string}} [quoi]
     * @returns {Array<Object>} lignes { type: 'remise'|'presences', nature: 'conge'|'plus-cours'|'semaine', date, … },
     *   les remises d'abord, chaque famille par date
     */
    function comparer(avant, apres, quoi) {
        if (!avant || typeof avant !== 'object' || Object.keys(avant).length === 0) return [];
        const calApres = apres && typeof apres === 'object' ? apres : {};
        const remises = (quoi && quoi.remises) || [];
        const datesPresences = (quoi && quoi.datesPresences) || [];
        const aujourdhui = (quoi && quoi.aujourdhui) || '';
        const lignes = [];

        remises.forEach((r) => {
            const eAvant = etatDuJour(avant[r.date]);
            const eApres = etatDuJour(calApres[r.date]);
            const base = { type: 'remise', date: r.date, productionId: r.productionId, titre: r.titre, groupes: r.groupes || [] };
            if (eApres === 'conge' && eAvant !== 'conge') {
                lignes.push(Object.assign(base, { nature: 'conge' }));
                return;
            }
            const passee = !!aujourdhui && r.date < aujourdhui;
            if (passee) return;   // SA1
            if (eAvant === 'ouvrable' && eApres !== 'ouvrable') {
                lignes.push(Object.assign(base, { nature: 'plus-cours' }));
                return;
            }
            const sAvant = semaineDuJour(avant[r.date]);
            const sApres = semaineDuJour(calApres[r.date]);
            if (sAvant && sApres && sAvant !== sApres) {
                lignes.push(Object.assign(base, { nature: 'semaine', semaineAvant: sAvant, semaineApres: sApres }));
            }
        });

        datesPresences.forEach((date) => {
            if (etatDuJour(avant[date]) !== 'ouvrable') return;
            const eApres = etatDuJour(calApres[date]);
            if (eApres === 'ouvrable') return;
            lignes.push({ type: 'presences', date, nature: eApres === 'conge' ? 'conge' : 'plus-cours' });
        });

        return trier(lignes);
    }

    /**
     * CE QUI SE RECALCULE PLUS TARD, sans calendrier d'avant : les remises assignées qui tombent sur un congé.
     * Tant qu'il en reste une, la liste se retrouve dans Cadre › Trimestre. Pure.
     */
    function remisesSurConge(calendrier, remises) {
        if (!calendrier || typeof calendrier !== 'object') return [];
        return trier((remises || []).filter((r) => etatDuJour(calendrier[r.date]) === 'conge').map((r) => ({
            type: 'remise', nature: 'conge', plusTard: true, date: r.date, productionId: r.productionId, titre: r.titre, groupes: r.groupes || []
        })));
    }

    function trier(lignes) {
        const rang = (l) => (l.type === 'remise' ? 0 : 1);
        return lignes.sort((a, b) => rang(a) - rang(b) || String(a.date).localeCompare(String(b.date))
            || String(a.titre || '').localeCompare(String(b.titre || '')));
    }

    /** « 12 mars », « 1er octobre » : la date d'une ligne, sans l'année (le trimestre la donne). */
    function dateDeLigne(iso) {
        const d = new Date(String(iso) + 'T12:00:00');
        const ecrite = typeof window.dateEnLettres === 'function' ? window.dateEnLettres(d, { day: 'numeric', month: 'long' }) : '';
        return ecrite || String(iso);
    }

    function etiquetteGroupes(groupes) {
        if (!groupes || groupes.length === 0) return '';
        const anonyme = typeof window.estModeAnonymisation === 'function' && window.estModeAnonymisation()
            && typeof window.nomAnonymeDuGroupe === 'function';
        return ' (' + groupes.map((g) => (anonyme ? window.nomAnonymeDuGroupe(g) : 'gr. ' + g)).join(', ') + ')';
    }

    /**
     * Les mots d'une ligne, en trois morceaux : le titre de la production (le lien), ce qui le suit, et rien d'autre.
     * @returns {{titre: string, suite: string}} `titre` vide pour une ligne de présences
     */
    function motsDeLigne(ligne) {
        const date = dateDeLigne(ligne.date);
        if (ligne.type === 'presences') {
            const quoi = ligne.nature === 'conge' ? MOTS.conge : MOTS.plusCours;
            return { titre: '', suite: `${MOTS.presencesDu(date)} : ${quoi} ${MOTS.conservees}` };
        }
        let quoi;
        if (ligne.nature === 'semaine') quoi = MOTS.semaine(ligne.semaineAvant, ligne.semaineApres);
        else if (ligne.nature === 'conge') quoi = ligne.plusTard ? MOTS.congePlusTard : MOTS.conge;
        else quoi = MOTS.plusCours;
        return { titre: ligne.titre, suite: `${etiquetteGroupes(ligne.groupes)}, ${MOTS.remiseDu(date)} : ${quoi}` };
    }

    /** La phrase entière d'une ligne, en texte (essais, lecteurs d'écran). */
    function phrase(ligne) {
        const mots = motsDeLigne(ligne);
        return mots.titre + mots.suite;
    }

    /* ---------- Lecture des données du trimestre actif ---------- */

    function lire(nom, defaut) {
        try {
            const v = db.getSync(cle(nom), defaut);
            return v === null || v === undefined ? defaut : v;
        } catch (e) {
            console.warn('[Calendrier] lecture impossible :', nom, e);
            return defaut;
        }
    }

    function trimestreActifId() {
        return typeof window.obtenirTrimestreId === 'function' ? (window.obtenirTrimestreId() || '') : '';
    }

    function remisesDuTrimestre() {
        return remisesAssignees(lire('productions', []), lire('groupesCours', []));
    }

    /* ---------- La liste de Cadre › Trimestre ---------- */

    // Le calendrier de référence : celui d'avant le PREMIER geste de la visite. Deux dates changées l'une après
    // l'autre se comparent ainsi au même point de départ, et un changement annulé vide la liste. En mémoire seulement.
    let reference = null;   // { trimestreId, calendrier }

    /** Nouvelle visite de Cadre › Trimestre, ou autre trimestre : la comparaison repart de zéro. */
    function oublier() {
        reference = null;
    }

    /**
     * Après l'un des trois gestes (dates du trimestre, semaines spéciales, journées sans cours) : retient le
     * calendrier d'avant s'il est le premier de la visite, puis redessine la liste.
     * @param {Object|null} avant - `calendrierComplet` lu juste AVANT la régénération
     */
    function signaler(avant) {
        const trimestreId = trimestreActifId();
        if (!trimestreId) return;
        if (reference && reference.trimestreId !== trimestreId) reference = null;
        if (!reference && avant && typeof avant === 'object' && Object.keys(avant).length > 0) {
            reference = { trimestreId, calendrier: avant };
        }
        afficher();
    }

    /** Les lignes à montrer maintenant : celles de la comparaison, puis les remises sur un congé qui n'y sont pas. */
    function lignesAMontrer() {
        const trimestreId = trimestreActifId();
        if (!trimestreId) return { lignes: [], compare: false };
        const calendrier = lire('calendrierComplet', {});
        const remises = remisesDuTrimestre();
        const surConge = remisesSurConge(calendrier, remises);
        if (!reference || reference.trimestreId !== trimestreId) return { lignes: surConge, compare: false };
        const comparees = comparer(reference.calendrier, calendrier, {
            remises, datesPresences: datesAvecPresences(lire('presences', [])),
            aujourdhui: typeof window.dateLocaleYMD === 'function' ? window.dateLocaleYMD() : ''
        });
        if (comparees.length === 0) return { lignes: surConge, compare: false };
        const dites = new Set(comparees.filter((l) => l.type === 'remise').map((l) => l.productionId + '|' + l.date));
        const restantes = surConge.filter((l) => !dites.has(l.productionId + '|' + l.date));
        return { lignes: trier(comparees.concat(restantes)), compare: true };
    }

    /** Dessine la liste, ou la cache quand il n'y a rien à signaler. Rien n'est écrit. */
    function afficher() {
        const zone = document.getElementById(ID_ZONE);
        if (!zone) return;
        const { lignes, compare } = lignesAMontrer();
        if (lignes.length === 0) {
            zone.classList.add('u-hide');
            zone.innerHTML = '';
            return;
        }
        const items = lignes.map((ligne) => {
            const mots = motsDeLigne(ligne);
            const lien = mots.titre
                ? `<button type="button" class="lien-production-calendrier" data-action="ChangementsCalendrier.ouvrirProduction" data-param="${echapperHtml(ligne.productionId)}" title="${echapperHtml(MOTS.titreLien)}">${echapperHtml(mots.titre)}</button>`
                : '';
            return `<li>${lien}${echapperHtml(mots.suite)}</li>`;
        }).join('');
        zone.innerHTML = `<strong>${echapperHtml(compare ? MOTS.titre : MOTS.titrePlusTard)}</strong>`
            + (compare ? `<p class="intro-changements-calendrier">${echapperHtml(MOTS.intro)}</p>` : '')
            + `<ul class="liste-changements-calendrier">${items}</ul>`;
        zone.classList.remove('u-hide');
    }

    /** Le lien d'une ligne : la sous-section des productions, la fiche de la production ouverte. Rien n'est écrit. */
    async function ouvrirProduction(id) {
        const production = lire('productions', []).find((p) => p && String(p.id) === String(id));
        if (!production) {
            afficher();   // la production n'existe plus : la liste se recalcule
            return;
        }
        if (typeof naviguerVers === 'function') naviguerVers('conception', 'productions');
        if (typeof window.modifierProduction === 'function') await window.modifierProduction(production.id);
    }

    window.ChangementsCalendrier = {
        MOTS, etatDuJour, remisesAssignees, datesAvecPresences, comparer, remisesSurConge, phrase,
        signaler, afficher, oublier, ouvrirProduction
    };
})();
