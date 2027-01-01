/**
 * « Accueil » de la vue d'orthopédagogie (8 déc. 2026), en ligne à la 1.269 pour être éprouvé.
 *
 * D'après la maquette « Vue d'orthopédagogie, accueil » et l'accueil « Aujourd'hui » de la vue étendue : l'agenda de la
 * semaine (les séances DÉJÀ inscrites, sans heure : le magasin n'en garde pas), puis trois blocs et quatre outils.
 * LECTURE SEULE : rien n'y écrit. Les données viennent du service rangé (`DossiersService.lireService`), que la vue passe.
 * Les mots sont PROPOSÉS par Claude Code, à relire par Grégoire. Tout texte de l'intervenant·e passe par `esc`.
 *
 * `construire(service, range, options)` rend le HTML ; options :
 *   nom(dossier)   → le nom à l'écran (la vue gère l'anonymisation)
 *   texte(t)       → un texte libre de l'intervenant·e tel qu'il se montre (1.290, lot A : filtré en mode anonymisé)
 *   esc(t)         → l'échappement de la vue
 *   decalage       → la semaine affichée, en semaines depuis la semaine en cours
 *   aujourdhui     → Date (pour les tests)
 *   centreAide     → vrai pour un service de type « centre d'aide » (10 déc. 2026) : ses mots (« besoins », « trimestres »)
 *   trimestreId    → au centre d'aide, le trimestre actif : un·e élève « suivi·e » a un épisode CE trimestre, et seules
 *                    les interventions de cet épisode sont « en attente »
 *   agenda         → 'semaine' (le départ) ou 'mois' (1.290, lot D : le mois des séances, `mois-seances.js`)
 *   decalageMois   → le mois affiché, en mois depuis le mois en cours ; jour → le jour choisi dans le mois (AAAA-MM-JJ)
 *   rencontres     → au centre d'aide, les rencontres ponctuelles NON annulées, dans les mots de l'écran :
 *                    [{ date, nom, sous }] (la vue gère l'anonymisation) ; elles ne paraissent qu'au mois
 *   calendrier     → (25 déc. 2026, lot A des cartes de l'accueil) le cadre, le calendrier et les trimestres du
 *                    trimestre actif, lus par la vue : { type: 'service', cadre, jours, trimestres }. La semaine nomme
 *                    alors les congés et les journées particulières, dit « Semaine sans cours », et, samedi et
 *                    dimanche, montre la semaine qui vient (`AccueilMoment`, accueil-moment.js). Sans lui : comme avant.
 *   salutation     → (25 déc. 2026, lot C) la salutation de l'enseignement (« Bon matin Grégoire ! »), calculée par la vue
 *                    avec la même fonction ; absente : aucune.
 *
 * LES CARTES SUIVENT LE MOMENT DU TRIMESTRE (25 déc. 2026, lot C des cartes de l'accueil, visé pour la 1.304 ; consigne :
 * plans de travail/CONSIGNE-2026-12-25-cartes-de-l-accueil.md). Avec `calendrier`, les trois cartes changent selon le
 * moment (`AccueilMoment.calculer`) et le type de service ; les faits viennent d'`AccueilOrthoFaits`
 * (accueil-ortho-faits.js), qui lit sans rien écrire :
 *   cours       les séances du jour et la séance d'avant (sinon la dernière séance), « Interventions en cours », « À relancer » ;
 *   sans-cours  le congé et le retour, « Dossiers à compléter », « Pour le retour » ;
 *   fin         les jours restants ; centre d'aide : « Avant de faire ton bilan », « Ton trimestre en chiffres » ;
 *               services adaptés : « Épisodes à fermer ou à poursuivre », « Le chemin parcouru ».
 *   entre       (lot D, 27 déc. 2026) le trimestre terminé et le début du suivant, « Pour terminer l'automne », « Pour
 *               préparer l'hiver » : centre d'aide, les bilans à copier, le trimestre à créer, les listes à revoir, les
 *               interventions à reprendre ; services adaptés, les bilans d'épisode, les épisodes qui se poursuivent,
 *               les processus et les codes. Une ligne faite se marque « Fait » quand une donnée le prouve.
 * Sans dates, sans `calendrier`, ou avant le tout premier trimestre : les trois cartes d'avant, inchangées.
 * Aucun bouton n'écrit, ne copie ni ne crée : chacun ouvre un dossier ou un écran. Mots PROPOSÉS (C1 à C6, A1 à A5 de la consigne).
 */
(function () {
    'use strict';

    const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    const MAX_LIGNES = 3;
    const JOURS_SANS_SEANCE = 21;

    // Icônes : correspondance arrêtée par Grégoire le 11 déc. 2026 (« Icônes de Luciole : dessins arrêtés »,
    // section « Accueil de l'orthopédagogie ») : Dossiers → profil, Interventions → interventions,
    // Processus et Besoins → processus, Échelle → echelle. Une image par fonction : les images provisoires
    // (groupe, annoter, observer, resultats) servaient déjà ailleurs.
    const OUTILS = [
        { ecran: 'dossiers', icone: 'ico-acc-profil', titre: 'Dossiers', desc: 'Le dossier de chaque élève : ses épisodes de service, ses séances, ses observations.', bouton: 'Ouvrir les dossiers' },
        { ecran: 'interventions', icone: 'ico-acc-interventions', titre: 'Interventions', desc: 'Les interventions de ton service et les dossiers où elles servent.', bouton: 'Voir mes interventions' },
        { ecran: 'processus', icone: 'ico-acc-processus', titre: 'Processus', desc: 'Les processus que tu observes et leurs critères.', bouton: 'Régler mes processus' },
        { ecran: 'echelle', icone: 'ico-acc-echelle', titre: 'Échelle', desc: 'Les niveaux de ton échelle d’observation.', bouton: 'Régler mon échelle' }
    ];

    // Centre d'aide (10 déc. 2026) : les mêmes outils, dans ses mots. PROPOSÉS (TEXTES-2026-12-10-centre-d-aide.md, C72 à C75).
    const OUTILS_CENTRE_AIDE = [
        { ecran: 'dossiers', icone: 'ico-acc-profil', titre: 'Dossiers', desc: 'Le dossier de chaque élève : ses trimestres, ses séances, ses observations.', bouton: 'Ouvrir les dossiers' },
        OUTILS[1],
        { ecran: 'processus', icone: 'ico-acc-processus', titre: 'Besoins', desc: 'Les besoins que tu suis chez tes élèves et leurs critères.', bouton: 'Régler mes besoins' },
        OUTILS[3]
    ];

    const pad = (n) => String(n).padStart(2, '0');
    const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const dateDe = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
    const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const jourDuMois = (d) => (window.dateEnLettres ? window.dateEnLettres.jourEnLettres(d.getDate()) : String(d.getDate()));
    const dateLongue = (d) => `${majuscule(JOURS[d.getDay()])} ${jourDuMois(d)} ${MOIS[d.getMonth()]}`;
    const dateCourte = (d) => `${jourDuMois(d)} ${MOIS[d.getMonth()]}`;
    /** « lundi 19 octobre » et « 5 octobre », depuis 'AAAA-MM-JJ' ; la chaîne telle quelle si elle n'est pas une date. */
    const jourDit = (s) => { const d = dateDe(s); return d ? dateLongue(d).toLowerCase() : String(s || ''); };
    const dateDite = (s) => { const d = dateDe(s); return d ? dateCourte(d) : String(s || ''); };
    const compte = (n, un, plusieurs) => `${n} ${n === 1 ? un : plusieurs}`;
    const LONGUEUR_RAPPEL = 140;
    const court = (t) => (t.length > LONGUEUR_RAPPEL ? t.slice(0, LONGUEUR_RAPPEL - 1).trimEnd() + '…' : t);
    const F = () => window.AccueilOrthoFaits;

    // Les mots des cartes selon le moment (lot C, 25 déc. 2026). PROPOSÉS, à relire par Grégoire.
    const C = Object.freeze({
        inscrire: 'Inscrire une séance',
        voirDossier: 'Voir le dossier', voir: 'Voir', ouvrir: 'Ouvrir', decider: 'Décider',
        rang: (n, centre) => `${n === 1 ? 'Première' : n + 'e'} séance ${centre ? 'du trimestre' : 'de l’épisode'}`,
        besoin: (nom) => `Besoin : ${nom}`,
        aLaDerniere: (date, texte) => `À la dernière séance, le ${date}${texte ? ' : ' + texte : ''}`,
        conge: (motif) => (motif ? `Congé : ${motif}.` : 'Congé.'),
        retour: 'Les cours reprennent ',
        prochaine: 'Prochaine séance inscrite : ',
        termines: 'Les cours sont terminés.',
        reste: (n) => `Il reste ${compte(n, 'jour', 'jours')}`,
        avantLaFin: (date) => ` avant la fin du trimestre, le ${date}.`,
        finAujourdhui: 'Le trimestre finit aujourd’hui.',
        enCours: 'Interventions en cours', aucuneEnCours: 'Aucune intervention en cours.',
        seancesDepuis: (n, date) => (n ? compte(n, 'séance', 'séances') : 'en cours') + (date ? ` depuis le ${date}` : ''),
        aRelancer: 'À relancer cette semaine', rien: 'Rien de particulier pour l’instant.',
        sansSeanceDepuis: (date) => (date ? `Aucune séance depuis le ${date}` : 'Aucune séance depuis l’ouverture du dossier'),
        memeNiveau: 'Même niveau aux trois dernières observations',
        baisse: (nom) => `Processus « ${nom} » : niveau en baisse`,
        aCompleter: 'Dossiers à compléter', rienACompleter: 'Aucun dossier à compléter.',
        sansCours: (n) => compte(n, 'dossier sans cours', 'dossiers sans cours'),
        sansBesoin: (n) => compte(n, 'intervention sans besoin', 'interventions sans besoin'),
        sansIntervention: (n) => compte(n, 'dossier sans intervention', 'dossiers sans intervention'),
        sansSeance: (n) => compte(n, 'intervention sans séance', 'interventions sans séance'),
        pourLeRetour: 'Pour le retour',
        seanceInscrite: (date) => `Séance inscrite ${date}`,
        avantLeBilan: 'Avant de faire ton bilan', rienNeManque: 'Rien ne manque à ton bilan.',
        etudiantsSansCours: (n) => compte(n, 'étudiant·e sans cours', 'étudiant·es sans cours'),
        pourLaRepartition: 'À préciser pour la répartition par cours',
        pourLesBesoins: 'À rattacher pour le tableau des besoins',
        sansFin: (n) => compte(n, 'intervention sans fin', 'interventions sans fin'),
        termineesOuNon: 'Terminées, ou à reprendre ?',
        enChiffres: 'Ton trimestre en chiffres', aucunChiffre: 'Aucune séance inscrite ce trimestre.',
        differents: (n) => compte(n, 'étudiant·e différent·e', 'étudiant·es différent·es'),
        seancesDont: (n, sansNom) => compte(n, 'séance', 'séances') + (sansNom ? `, dont ${compte(sansNom, 'rencontre sans nom', 'rencontres sans nom')}` : ''),
        besoinFrequent: 'Besoin le plus fréquent',
        besoinCompte: (nom, n) => `${nom}, ${compte(n, 'étudiant·e', 'étudiant·es')}`,
        voirLeBilan: 'Voir le bilan collectif',
        episodes: 'Épisodes à fermer ou à poursuivre', aucunEpisode: 'Aucun épisode ouvert.',
        ouvertLe: (date, n) => `Ouvert le ${date} · ${compte(n, 'séance', 'séances')}`,
        chemin: 'Le chemin parcouru', aucunChemin: 'Pas encore deux observations d’un même processus.',
        deA: (nom, de, a) => `« ${nom} » : de ${de} à ${a}`,
        sansChangement: (nom) => `« ${nom} » : sans changement`,
        etAutresProcessus: (n) => `et ${compte(n, 'autre processus', 'autres processus')}`,
        etAutres: (n) => `et ${compte(n, 'autre', 'autres')}`,
        // Entre deux trimestres (lot D ; C6 et A5 de la consigne). PROPOSÉS, à relire par Grégoire.
        trimestreTermine: (deSaison) => (deSaison ? `Le trimestre ${deSaison} est terminé.` : 'Le trimestre est terminé.'),
        commenceDans: (saison) => `${saison || 'Le prochain trimestre'} commence dans `,
        commenceAujourdhui: (saison) => `${saison || 'Le prochain trimestre'} commence aujourd’hui.`,
        pourTerminer: (saison) => `Pour terminer ${saison || 'le trimestre'}`,
        pourPreparer: (saison) => `Pour préparer ${saison || 'le prochain trimestre'}`,
        fait: 'Fait', copier: 'Copier',
        copierLeBilan: 'Copier le bilan collectif', pourLaDirection: 'Pour ton département ou ta direction',
        dansCeTrimestre: 'Se copie dans ce trimestre, à rouvrir dans l’espace enseignement, sous Cadre',
        copierLesBilans: 'Copier les bilans individuels', pourLesEtudiants: 'Pour les étudiant·es qui le demandent',
        creerLeTrimestre: 'Créer le trimestre', datesEtConges: 'Dates et congés, dans l’espace enseignement, sous Cadre',
        revoirCoursEtBesoins: 'Revoir les cours et les besoins', listesDuCentre: 'Les listes de ton centre d’aide',
        etudiantsARevoir: 'Étudiant·es à revoir',
        aReprendre: (n, mois) => (n ? compte(n, 'intervention à reprendre', 'interventions à reprendre') + (mois ? ` en ${mois}` : '') : 'Aucune intervention à reprendre'),
        copierLesBilansDEpisode: 'Copier les bilans d’épisode',
        episodesFermes: (n) => (n ? compte(n, 'épisode fermé ce trimestre', 'épisodes fermés ce trimestre') : 'Aucun épisode fermé ce trimestre'),
        sePoursuivent: (n) => (n === 1 ? '1 épisode se poursuit' : n ? `${n} épisodes se poursuivent` : 'Aucun épisode ne se poursuit'),
        aReprendreDes: (mois) => (mois ? `À reprendre dès ${mois}` : 'À reprendre au prochain trimestre'),
        revoirProcessus: 'Revoir tes processus', processusSous: 'Ceux que tu observes et leurs critères',
        revoirCodes: 'Revoir tes codes', codesSous: 'Tes codes d’erreurs et de processus'
    });

    /** Toutes les séances du service QUI COMPTENT (sans les retirées, 1.290, lot A), chacune avec son dossier : [{ seance, dossier }], par date. */
    function seancesDuService(range) {
        const DS = window.DossiersService;
        const rendu = [];
        (range.dossiers || []).forEach((dossier) => DS.seancesActives(dossier).forEach((x) => rendu.push({ seance: x.seance, dossier })));
        return rendu.sort((a, b) => String(a.seance.date).localeCompare(String(b.seance.date)));
    }

    /** L'épisode qui compte « maintenant » : l'épisode ouvert ; au centre d'aide (`trimestreId`), celui du trimestre actif. */
    function episodeCourant(dossier, trimestreId) {
        const DS = window.DossiersService;
        return trimestreId ? DS.episodeCourant(dossier, trimestreId) : DS.episodeOuvert(dossier);
    }

    function suivis(range, trimestreId) {
        return (range.dossiers || []).filter((d) => episodeCourant(d, trimestreId));
    }

    function ligne(o, titre, sous, bouton, dossierId) {
        return `<li class="auj-ligne"><div class="auj-ligne-texte"><div class="auj-ligne-titre">${o.esc(titre)}</div><div class="auj-attenue">${o.esc(sous)}</div></div>
            <button type="button" class="btn btn-neutre auj-ligne-bouton" data-action="VueOrthopedagogie.relire" data-param="${o.esc(dossierId)}">${o.esc(bouton)}</button></li>`;
    }

    /** « 1 élève suivi·e », « 3 élèves suivi·es ». */
    function compteDesSuivis(o, range) {
        const n = suivis(range, o.trimestreId).length;
        return n === 1 ? '1 élève suivi·e' : `${n} élèves suivi·es`;
    }

    /** Le mois des séances (1.290, lot D) : les séances qui comptent, de tous les trimestres, et les rencontres ponctuelles. */
    function agendaDuMois(o, range, seances, aujourdhui) {
        const entrees = seances.map((x) => ({ date: x.seance.date, nom: o.nom(x.dossier), sous: o.texte(x.seance.description) || 'Séance inscrite', dossierId: x.dossier.id }))
            .concat((o.rencontres || []).map((r) => ({ date: r.date, nom: r.nom, sous: r.sous, dossierId: null })));
        return window.MoisSeances.construire(o, entrees, aujourdhui, '· ' + compteDesSuivis(o, range));
    }

    /**
     * Les congés et les journées particulières d'un jour, nommés (25 déc. 2026). Un jour sans séance d'une semaine sans
     * cours le dit (« Sans séance ») ; un jour qui a une séance ne le dit jamais.
     */
    function notesDuJourHTML(o, lue, i, aUneSeance) {
        const AM = window.AccueilMoment;
        let notes = AM.notesDuJour(lue.jours[i], o.calendrier);
        if (aUneSeance) notes = notes.filter((n) => n !== AM.MOTS.sansSeance);
        else if (lue.nature === 'sans-cours' && !notes.length) notes = [AM.MOTS.sansSeance];
        return notes.map((n) => `<div class="auj-pill auj-pill--note">${o.esc(n)}</div>`).join('');
    }

    /**
     * Le titre de la semaine : « Semaine 9 » (la semaine du calendrier), « Semaine sans cours », « Semaine d'examens »,
     * « Entre l'automne et l'hiver » ; sinon, et sans calendrier, « Semaine du… ».
     */
    function titreDeLaSemaine(o, lue, moment, lundi) {
        const autre = lue ? window.AccueilMoment.titreDeSemaine(lue, moment) : null;
        if (autre) return `<strong>${o.esc(autre.fort)}</strong>${o.esc(autre.suite)}`;
        if (lue && lue.numeroSemaine) return `<strong>Semaine ${o.esc(lue.numeroSemaine)}</strong>`;
        return `<strong>Semaine du ${o.esc(jourDuMois(lundi))} ${o.esc(MOIS[lundi.getMonth()])}</strong>`;
    }

    function agenda(o, range, seances, aujourdhui) {
        if (o.agenda === 'mois' && window.MoisSeances) return agendaDuMois(o, range, seances, aujourdhui);
        const AM = window.AccueilMoment;
        const isoAuj = iso(aujourdhui);
        // Samedi et dimanche, la semaine qui vient ; les flèches décalent à partir d'elle.
        const lundi = (AM && dateDe(AM.lundiRegarde(isoAuj))) || new Date(aujourdhui);
        if (!AM) lundi.setDate(aujourdhui.getDate() - ((aujourdhui.getDay() + 6) % 7));
        lundi.setDate(lundi.getDate() + 7 * (o.decalage || 0));
        const lue = (AM && o.calendrier) ? AM.decrireSemaine(iso(lundi), o.calendrier) : null;
        const cols = [0, 1, 2, 3, 4].map((i) => {
            const d = new Date(lundi); d.setDate(lundi.getDate() + i);
            const di = iso(d);
            const estAuj = di === isoAuj;
            const duJour = seances.filter((x) => x.seance.date === di)
                .map((x) => `<div class="auj-pill${di < isoAuj ? ' auj-pill--passee' : ''}">${o.esc(o.nom(x.dossier))}</div>`).join('');
            const pills = ((lue ? notesDuJourHTML(o, lue, i, !!duJour) : '') + duJour)
                || '<div class="auj-pill auj-pill--vide" aria-hidden="true">—</div>';
            return `<div class="auj-jour${estAuj ? ' auj-jour--aujourdhui' : ''}"${estAuj ? ' aria-current="date"' : ''}>
                <div class="auj-jour-nom">${o.esc(majuscule(JOURS[d.getDay()]).slice(0, 3))}. ${o.esc(jourDuMois(d))}${estAuj ? ' · aujourd’hui' : ''}</div>${pills}</div>`;
        }).join('');
        const moment = lue ? AM.calculer(Object.assign({ aujourdhui }, o.calendrier)) : null;
        const titre = titreDeLaSemaine(o, lue, moment, lundi);
        const invite = (moment && moment.moment === 'inconnu') ? `<p class="auj-attenue auj-agenda-invite">${o.esc(AM.MOTS.poserLesDates)}</p>` : '';
        return `<section class="auj-agenda" aria-labelledby="ortho-auj-semaine">
            <h2 id="ortho-auj-semaine" class="auj-semaine">${titre} <span class="auj-attenue">· ${o.esc(compteDesSuivis(o, range))}</span></h2>
            <div class="auj-agenda-rangee">
                <button type="button" class="auj-fleche" data-action="VueOrthopedagogie.semaine" data-param="-1" aria-label="Semaine précédente">‹</button>
                <div class="auj-agenda-jours">${cols}</div>
                <button type="button" class="auj-fleche" data-action="VueOrthopedagogie.semaine" data-param="1" aria-label="Semaine suivante">›</button>
            </div>${invite}
        </section>`;
    }

    /** La tête de la première carte : la salutation (celle de l'enseignement, calculée par la vue), « Aujourd'hui », la date. */
    function teteAujourdhui(o, aujourdhui) {
        return (o.salutation ? `<p class="auj-salutation">${o.esc(o.salutation)}</p>` : '')
            + `<h3 class="auj-bloc-titre" id="ortho-auj-b1">Aujourd’hui</h3><div class="auj-date">${o.esc(dateLongue(aujourdhui))}</div>`;
    }

    function blocAujourdhui(o, seances, aujourdhui) {
        const isoAuj = iso(aujourdhui);
        const tete = teteAujourdhui(o, aujourdhui);
        const duJour = seances.filter((x) => x.seance.date === isoAuj);
        if (duJour.length) {
            return tete + `<ul class="auj-liste">${duJour.map((x) => ligne(o, o.nom(x.dossier), o.texte(x.seance.description) || 'Séance inscrite', 'Voir le dossier', x.dossier.id)).join('')}</ul>`;
        }
        const derniere = seances.filter((x) => x.seance.date <= isoAuj).pop();
        if (!derniere) return tete + '<p class="auj-attenue">Aucune séance inscrite pour l’instant.</p>';
        const d = dateDe(derniere.seance.date);
        return tete + `<p class="auj-attenue">Aucune séance inscrite aujourd’hui.</p>
            <p class="auj-texte">Dernière séance : ${o.esc(o.nom(derniere.dossier))}, ${o.esc(d ? dateLongue(d).toLowerCase() : derniere.seance.date)}.</p>
            <div class="auj-boutons"><button type="button" class="btn btn-neutre" data-action="VueOrthopedagogie.relire" data-param="${o.esc(derniere.dossier.id)}">Voir le dossier</button></div>`;
    }

    function blocEnAttente(o, range) {
        const DS = window.DossiersService;
        const tete = '<h3 class="auj-bloc-titre" id="ortho-auj-b2">En attente</h3>';
        const items = [];
        (range.dossiers || []).forEach((dossier) => DS.interventionsDuDossier(dossier).forEach((x) => {
            if (x.intervention.fin) return;
            if (o.trimestreId && x.episode !== episodeCourant(dossier, o.trimestreId)) return;   // centre d'aide : celles de ce trimestre
            const d = dateDe(x.intervention.debut);
            items.push({ dossier, titre: o.texte(x.intervention.nom) || 'Intervention', sous: `${o.nom(dossier)} · en cours${d ? ' depuis le ' + dateCourte(d) : ''}` });
        }));
        if (!items.length) return tete + '<p class="auj-attenue">Aucune intervention en cours.</p>';
        return tete + `<ul class="auj-liste">${items.slice(0, MAX_LIGNES).map((it) => ligne(o, it.titre, it.sous, 'Voir le dossier', it.dossier.id)).join('')}</ul>`
            + (items.length > MAX_LIGNES ? `<p class="auj-attenue">Et ${o.esc(items.length - MAX_LIGNES)} autre${items.length - MAX_LIGNES > 1 ? 's' : ''}.</p>` : '');
    }

    function blocCeQuiRessort(o, range, aujourdhui) {
        const DS = window.DossiersService;
        const tete = '<h3 class="auj-bloc-titre" id="ortho-auj-b3">Ce qui ressort cette semaine</h3>';
        const limite = new Date(aujourdhui); limite.setDate(aujourdhui.getDate() - JOURS_SANS_SEANCE);
        const isoLimite = iso(limite);
        const items = [];
        suivis(range, o.trimestreId).forEach((dossier) => {
            const derniere = DS.seancesActives(dossier).map((x) => String(x.seance.date || '')).sort().pop() || '';
            if (!derniere) items.push({ dossier, sous: 'Aucune séance depuis l’ouverture du dossier', cle: '' });
            else if (derniere < isoLimite) {
                const d = dateDe(derniere);
                items.push({ dossier, sous: `Aucune séance depuis le ${d ? dateCourte(d) : derniere}`, cle: derniere });
            }
        });
        if (!items.length) return tete + '<p class="auj-attenue">Rien de particulier pour l’instant.</p>';
        items.sort((a, b) => a.cle.localeCompare(b.cle));
        return tete + `<ul class="auj-liste">${items.slice(0, MAX_LIGNES).map((it) => ligne(o, o.nom(it.dossier), it.sous, 'Ouvrir', it.dossier.id)).join('')}</ul>`
            + (items.length > MAX_LIGNES ? `<p class="auj-attenue">Et ${o.esc(items.length - MAX_LIGNES)} autre${items.length - MAX_LIGNES > 1 ? 's' : ''}.</p>` : '');
    }

    /* ------------------------------------------------------------------ Les cartes selon le moment (lot C, 25 déc. 2026) */

    /**
     * Une ligne : un titre, une ou plusieurs lignes atténuées, et un bouton qui ouvre un dossier ou un écran (aucun n'écrit).
     * `vers` : { dossierId } ou { ecran } ; { fait: true } (lot D) : la marque « Fait » à la place du bouton ; absent : aucun geste.
     */
    function ligneVers(o, titre, sous, bouton, vers) {
        const geste = !vers ? '' : vers.fait ? `<span class="auj-fait">${o.esc(C.fait)}</span>` : vers.dossierId
            ? `<button type="button" class="btn btn-neutre auj-ligne-bouton" data-action="VueOrthopedagogie.relire" data-param="${o.esc(vers.dossierId)}">${o.esc(bouton)}</button>`
            : `<button type="button" class="btn btn-neutre auj-ligne-bouton" data-action="VueOrthopedagogie.aller" data-param="${o.esc(vers.ecran)}">${o.esc(bouton)}</button>`;
        return `<li class="auj-ligne"><div class="auj-ligne-texte"><div class="auj-ligne-titre">${o.esc(titre)}</div>${[].concat(sous).filter(Boolean).map((t) => `<div class="auj-attenue">${o.esc(t)}</div>`).join('')}</div>
            ${geste}</li>`;
    }

    /** Trois lignes au plus, puis « Et N autres. » */
    function listeBornee(o, items, rendu) {
        const reste = items.length - MAX_LIGNES;
        return `<ul class="auj-liste">${items.slice(0, MAX_LIGNES).map(rendu).join('')}</ul>`
            + (reste > 0 ? `<p class="auj-attenue">Et ${o.esc(reste)} autre${reste > 1 ? 's' : ''}.</p>` : '');
    }

    const titreDeCarte = (o, n, mot) => `<h3 class="auj-bloc-titre" id="ortho-auj-b${n}">${o.esc(mot)}</h3>`;
    const phraseVide = (o, mot) => `<p class="auj-attenue">${o.esc(mot)}</p>`;

    /** Les noms de quelques dossiers, à la suite : trois au plus, puis « et N autres ». Un dossier nommé deux fois ne l'est qu'une. */
    function nomsDe(o, items) {
        const noms = Array.from(new Set(items.map((x) => o.nom(x.dossier))));
        return noms.slice(0, MAX_LIGNES).join(', ') + (noms.length > MAX_LIGNES ? ', ' + C.etAutres(noms.length - MAX_LIGNES) : '');
    }

    /** Où mène « Voir » pour un groupe de dossiers : le dossier s'il est seul, sinon la liste des dossiers. */
    function versLesDossiers(items) {
        const ids = Array.from(new Set(items.map((x) => x.dossier.id)));
        return ids.length === 1 ? { dossierId: ids[0] } : { ecran: 'dossiers' };
    }

    /** Les séances du jour : l'élève, le rang de la séance (au centre d'aide, son cours et son besoin), et la séance d'avant. */
    function seancesDuJourHTML(o, duJour) {
        return `<ul class="auj-liste">${duJour.map((x) => {
            const sous = [o.centreAide ? x.cours : '', C.rang(x.rang, o.centreAide), (o.centreAide && x.besoin) ? C.besoin(x.besoin) : ''].filter(Boolean).join(' · ');
            const avant = x.precedente ? C.aLaDerniere(dateDite(x.precedente.date), court(o.texte(x.precedente.description))) : '';
            // Le rappel de la séance d'avant prend toute la largeur de la carte, sous la ligne et son bouton.
            return ligneVers(o, o.nom(x.dossier), sous, C.voirDossier, { dossierId: x.dossier.id })
                + (avant ? `<li class="auj-ligne auj-ligne--suite"><div class="auj-attenue">${o.esc(avant)}</div></li>` : '');
        }).join('')}</ul>`;
    }

    const boutonInscrire = (o) => `<button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.aller" data-param="dossiers">${o.esc(C.inscrire)}</button>`;

    /** Une semaine de cours : les séances du jour, chacune avec la séance d'avant ; sinon la dernière séance. Toujours « Inscrire une séance ». */
    function aujourdhuiEnCours(o, range, aujourdhui) {
        const jour = iso(aujourdhui);
        const duJour = F().seancesDuJour(range, jour);
        const tete = teteAujourdhui(o, aujourdhui);
        if (duJour.length) return tete + seancesDuJourHTML(o, duJour) + `<div class="auj-boutons">${boutonInscrire(o)}</div>`;
        const derniere = F().derniereSeance(range, jour);
        if (!derniere) return tete + phraseVide(o, 'Aucune séance inscrite pour l’instant.') + `<div class="auj-boutons">${boutonInscrire(o)}</div>`;
        return tete + phraseVide(o, 'Aucune séance inscrite aujourd’hui.')
            + `<p class="auj-texte">Dernière séance : ${o.esc(o.nom(derniere.dossier))}, ${o.esc(jourDit(derniere.seance.date))}.</p>
            <div class="auj-boutons">${boutonInscrire(o)}<button type="button" class="btn btn-neutre" data-action="VueOrthopedagogie.relire" data-param="${o.esc(derniere.dossier.id)}">${o.esc(C.voirDossier)}</button></div>`;
    }

    /** Un congé ou une semaine sans cours : le congé nommé, le retour des cours, les séances du jour s'il y en a, la prochaine séance inscrite. */
    function aujourdhuiSansCours(o, range, aujourdhui, moment) {
        const jour = iso(aujourdhui);
        const duJour = F().seancesDuJour(range, jour);
        const prochaine = F().seancesAVenir(range, jour)[0];
        return teteAujourdhui(o, aujourdhui)
            + (moment.conge ? `<p class="auj-texte">${o.esc(C.conge(moment.conge.motif))}</p>` : '')
            + (moment.retour ? `<p class="auj-texte">${o.esc(C.retour)}<strong>${o.esc(jourDit(moment.retour))}</strong>.</p>` : '')
            + (duJour.length ? seancesDuJourHTML(o, duJour) : '')
            + (prochaine ? `<p class="auj-texte">${o.esc(C.prochaine)}<strong>${o.esc(o.nom(prochaine.dossier))}, ${o.esc(jourDit(prochaine.seance.date))}</strong>.</p>` : '');
    }

    /** La fin du trimestre : les cours sont terminés, les jours qui restent, les séances du jour s'il y en a. */
    function aujourdhuiEnFin(o, range, aujourdhui, moment) {
        const duJour = F().seancesDuJour(range, iso(aujourdhui));
        const reste = moment.joursRestants > 0
            ? `<p class="auj-texte"><strong>${o.esc(C.reste(moment.joursRestants))}</strong>${o.esc(C.avantLaFin(jourDit(moment.limite)))}</p>`
            : `<p class="auj-texte">${o.esc(C.finAujourdhui)}</p>`;
        return teteAujourdhui(o, aujourdhui) + `<p class="auj-texte">${o.esc(C.termines)}</p>` + reste + (duJour.length ? seancesDuJourHTML(o, duJour) : '');
    }

    function carteInterventionsEnCours(o, range) {
        const items = F().interventionsEnCours(range, o);
        if (!items.length) return titreDeCarte(o, 2, C.enCours) + phraseVide(o, C.aucuneEnCours);
        return titreDeCarte(o, 2, C.enCours) + listeBornee(o, items, (x) => ligneVers(o, o.texte(x.intervention.nom) || 'Intervention',
            `${o.nom(x.dossier)} · ${C.seancesDepuis(x.seances, dateDe(x.intervention.debut) ? dateDite(x.intervention.debut) : '')}`, C.voir, { dossierId: x.dossier.id }));
    }

    /** Un fait de « À relancer », dit tel quel. */
    function faitDit(fait) {
        if (fait.type === 'sans-seance') return C.sansSeanceDepuis(fait.depuis ? dateDite(fait.depuis) : '');
        return fait.type === 'meme-niveau' ? C.memeNiveau : C.baisse(fait.processus);
    }

    const lignesARelancer = (o, items) => listeBornee(o, items, (x) => ligneVers(o, o.nom(x.dossier), x.faits.map(faitDit).join(' · '), C.ouvrir, { dossierId: x.dossier.id }));

    function carteARelancer(o, range, jour) {
        const items = F().aRelancer(range, { jour, trimestreId: o.trimestreId, centreAide: o.centreAide });
        return titreDeCarte(o, 3, C.aRelancer) + (items.length ? lignesARelancer(o, items) : phraseVide(o, C.rien));
    }

    function carteACompleter(o, range) {
        const f = F().aCompleter(range, o);
        const lignes = [[f.sansCours, C.sansCours], [f.sansBesoin, C.sansBesoin], [f.sansIntervention, C.sansIntervention], [f.sansSeance, C.sansSeance]]
            .filter(([items]) => items.length)
            .map(([items, mot]) => ligneVers(o, mot(items.length), nomsDe(o, items), C.voir, versLesDossiers(items)));
        return titreDeCarte(o, 2, C.aCompleter) + (lignes.length ? `<ul class="auj-liste">${lignes.join('')}</ul>` : phraseVide(o, C.rienACompleter));
    }

    /** « Pour le retour » : les séances inscrites d'avance ; s'il n'y en a aucune, les dossiers à relancer. */
    function cartePourLeRetour(o, range, jour) {
        const tete = titreDeCarte(o, 3, C.pourLeRetour);
        const aVenir = F().seancesAVenir(range, jour);
        if (aVenir.length) return tete + listeBornee(o, aVenir, (x) => ligneVers(o, o.nom(x.dossier), C.seanceInscrite(jourDit(x.seance.date)), C.voir, { dossierId: x.dossier.id }));
        const items = F().aRelancer(range, { jour, trimestreId: o.trimestreId, centreAide: o.centreAide });
        return tete + (items.length ? lignesARelancer(o, items) : phraseVide(o, C.rien));
    }

    /** Centre d'aide, fin du trimestre : ce qui manque au bilan collectif, lu dans le bilan lui-même, et les interventions sans fin. */
    function carteAvantLeBilan(o, range, bilan) {
        const sansCours = bilan ? ((bilan.parCours.find((c) => c.nom === '') || {}).eleves || 0) : 0;
        const sansBesoin = bilan ? bilan.sansBesoin : 0;
        const sansFin = F().interventionsEnCours(range, o);
        const lignes = [
            sansCours ? ligneVers(o, C.etudiantsSansCours(sansCours), C.pourLaRepartition, C.voir, { ecran: 'dossiers' }) : '',
            sansBesoin ? ligneVers(o, C.sansBesoin(sansBesoin), C.pourLesBesoins, C.voir, { ecran: 'dossiers' }) : '',
            sansFin.length ? ligneVers(o, C.sansFin(sansFin.length), C.termineesOuNon, C.voir, versLesDossiers(sansFin)) : ''
        ].join('');
        return titreDeCarte(o, 2, C.avantLeBilan) + (lignes ? `<ul class="auj-liste">${lignes}</ul>` : phraseVide(o, C.rienNeManque));
    }

    /** Centre d'aide, fin du trimestre : les chiffres du bilan collectif, tels qu'il les calcule. */
    function carteEnChiffres(o, bilan) {
        const tete = titreDeCarte(o, 3, C.enChiffres);
        if (!bilan || !bilan.seances) return tete + phraseVide(o, C.aucunChiffre);
        const premier = bilan.besoins[0];
        return tete + `<ul class="auj-liste">${ligneVers(o, C.differents(bilan.eleves), C.seancesDont(bilan.seances, bilan.sansNom))}${
            premier ? ligneVers(o, C.besoinFrequent, C.besoinCompte(premier.nom, premier.eleves)) : ''}</ul>
            <div class="auj-boutons"><button type="button" class="btn btn-neutre" data-action="VueOrthopedagogie.aller" data-param="bilan">${o.esc(C.voirLeBilan)}</button></div>`;
    }

    function carteEpisodes(o, range) {
        const items = F().episodesOuverts(range);
        return titreDeCarte(o, 2, C.episodes) + (items.length
            ? listeBornee(o, items, (x) => ligneVers(o, o.nom(x.dossier), C.ouvertLe(dateDite(x.episode.debut), x.seances), C.decider, { dossierId: x.dossier.id }))
            : phraseVide(o, C.aucunEpisode));
    }

    function carteChemin(o, range) {
        const items = F().cheminParcouru(range, o);
        const dit = (x) => x.processus.slice(0, 2).map((p) => (p.change ? C.deA(p.nom, p.de, p.a) : C.sansChangement(p.nom)))
            .concat(x.processus.length > 2 ? [C.etAutresProcessus(x.processus.length - 2)] : []).join(' ; ');
        return titreDeCarte(o, 3, C.chemin) + (items.length
            ? listeBornee(o, items, (x) => ligneVers(o, o.nom(x.dossier), dit(x), C.voir, { dossierId: x.dossier.id }))
            : phraseVide(o, C.aucunChemin));
    }

    /* ------------------------------------------------------------------ Entre deux trimestres (lot D, 27 déc. 2026) */
    const deSaison = (saison) => (saison ? (saison.startsWith('le ') ? 'de ' + saison.slice(3) : 'd’' + saison.slice(2)) : '');
    const moisDe = (s) => { const d = dateDe(s); return d ? MOIS[d.getMonth()] : ''; };

    /** Le trimestre est terminé ; le suivant commence dans N jours. Les séances du jour, s'il y en a. */
    function aujourdhuiEntre(o, range, aujourdhui, moment) {
        const s = moment.suivant;
        const saison = s && s.saison ? majuscule(s.saison) : '';
        const debut = !s ? '' : (s.dansJours >= 1
            ? `<p class="auj-texte">${o.esc(C.commenceDans(saison))}<strong>${o.esc(compte(s.dansJours, 'jour', 'jours'))}</strong>, le ${o.esc(jourDit(s.dateDebut))}.</p>`
            : `<p class="auj-texte">${o.esc(C.commenceAujourdhui(saison))}</p>`);
        const duJour = F().seancesDuJour(range, iso(aujourdhui));
        return teteAujourdhui(o, aujourdhui)
            + (moment.conge ? `<p class="auj-texte">${o.esc(C.conge(moment.conge.motif))}</p>` : '')
            + `<p class="auj-texte">${o.esc(C.trimestreTermine(deSaison(moment.termine.saison)))}</p>` + debut
            + (duJour.length ? seancesDuJourHTML(o, duJour) : '');
    }

    const carteDeLignes = (o, n, mot, lignes) => titreDeCarte(o, n, mot) + `<ul class="auj-liste">${lignes.join('')}</ul>`;

    /**
     * Centre d'aide. Le bilan collectif se copie à son écran, qui montre le trimestre ACTIF : tant que le trimestre
     * terminé l'est, le bouton l'ouvre ; ensuite, la ligne dit où il se copie encore. Les bilans individuels se copient
     * dans chaque dossier, où les trimestres précédents restent lisibles.
     */
    function cartePourTerminerCentre(o, moment) {
        const t = moment.termine;
        return carteDeLignes(o, 2, C.pourTerminer(t.saison), [
            t.actif ? ligneVers(o, C.copierLeBilan, C.pourLaDirection, C.copier, { ecran: 'bilan' }) : ligneVers(o, C.copierLeBilan, C.dansCeTrimestre),
            ligneVers(o, C.copierLesBilans, C.pourLesEtudiants, C.voir, { ecran: 'dossiers' })]);
    }

    /** « Créer le trimestre » : « Fait » dès qu'un trimestre à venir existe ; sinon la ligne dit où il se crée (la vue des services n'y mène pas). */
    const ligneCreer = (o, moment) => ligneVers(o, C.creerLeTrimestre, C.datesEtConges, '', moment.suivant ? { fait: true } : null);

    function cartePourPreparerCentre(o, range, moment) {
        const s = moment.suivant;
        const aReprendre = F().interventionsEnCours(range, { trimestreId: moment.termine.id });
        return carteDeLignes(o, 3, C.pourPreparer(s && s.saison), [
            ligneCreer(o, moment),
            ligneVers(o, C.revoirCoursEtBesoins, C.listesDuCentre, C.voir, { ecran: 'cours' }),
            ligneVers(o, C.etudiantsARevoir, C.aReprendre(aReprendre.length, s ? moisDe(s.dateDebut) : ''), C.voir, aReprendre.length ? versLesDossiers(aReprendre) : { ecran: 'dossiers' })]);
    }

    /** Services adaptés : ni note ni bilan collectif ; les bilans d'épisode se copient dans chaque dossier. */
    function cartePourTerminerAdaptes(o, range, moment, jour) {
        const fermes = F().episodesFermes(range, moment.termine.dateDebut, jour);
        return carteDeLignes(o, 2, C.pourTerminer(moment.termine.saison), [
            ligneVers(o, C.copierLesBilansDEpisode, C.episodesFermes(fermes), C.voir, { ecran: 'dossiers' })]);
    }

    function cartePourPreparerAdaptes(o, range, moment) {
        const s = moment.suivant;
        const ouverts = F().episodesOuverts(range);
        return carteDeLignes(o, 3, C.pourPreparer(s && s.saison), [
            ligneVers(o, C.sePoursuivent(ouverts.length), ouverts.length ? C.aReprendreDes(s ? moisDe(s.dateDebut) : '') : '', C.voir, ouverts.length ? versLesDossiers(ouverts) : null),
            ligneVers(o, C.revoirProcessus, C.processusSous, C.voir, { ecran: 'processus' }),
            ligneVers(o, C.revoirCodes, C.codesSous, C.voir, { ecran: 'codes' })]);
    }

    /** Entre deux trimestres ; null avant le tout premier trimestre (rien n'est terminé) : les cartes d'avant restent. */
    function cartesEntre(o, range, aujourdhui, moment) {
        if (!moment.termine) return null;
        const tete = aujourdhuiEntre(o, range, aujourdhui, moment);
        if (o.centreAide) return [tete, cartePourTerminerCentre(o, moment), cartePourPreparerCentre(o, range, moment)];
        return [tete, cartePourTerminerAdaptes(o, range, moment, iso(aujourdhui)), cartePourPreparerAdaptes(o, range, moment)];
    }

    /**
     * Les trois cartes du moment : [aujourd'hui, la deuxième, la troisième] ; null quand le moment n'a pas les siennes
     * (dates absentes, pas de calendrier, avant le tout premier trimestre) : les cartes d'avant restent.
     */
    function cartesDuMoment(o, range, aujourdhui) {
        const AM = window.AccueilMoment;
        if (!AM || !o.calendrier || !F()) return null;
        const moment = AM.calculer(Object.assign({ aujourdhui }, o.calendrier));
        const jour = iso(aujourdhui);
        if (moment.moment === 'cours') return [aujourdhuiEnCours(o, range, aujourdhui), carteInterventionsEnCours(o, range), carteARelancer(o, range, jour)];
        if (moment.moment === 'sans-cours') return [aujourdhuiSansCours(o, range, aujourdhui, moment), carteACompleter(o, range), cartePourLeRetour(o, range, jour)];
        if (moment.moment === 'entre') return cartesEntre(o, range, aujourdhui, moment);
        if (moment.moment !== 'fin') return null;
        if (!o.centreAide) return [aujourdhuiEnFin(o, range, aujourdhui, moment), carteEpisodes(o, range), carteChemin(o, range)];
        const bilan = F().bilanCollectif(range, o.trimestreId);
        return [aujourdhuiEnFin(o, range, aujourdhui, moment), carteAvantLeBilan(o, range, bilan), carteEnChiffres(o, bilan)];
    }

    function outils(o) {
        const carte = (t) => `<li class="auj-outil">
                <div class="accueil-action-icone"><span class="accueil-icone-mask ${t.icone}"></span></div>
                <div class="auj-outil-titre">${o.esc(t.titre)}</div>
                <div class="auj-outil-desc">${o.esc(t.desc)}</div>
                <button type="button" class="btn btn-neutre auj-outil-bouton" data-action="VueOrthopedagogie.aller" data-param="${o.esc(t.ecran)}">${o.esc(t.bouton)}</button>
            </li>`;
        return `<h2 class="auj-section-titre">Tes raccourcis</h2><ol class="auj-outils">${(o.centreAide ? OUTILS_CENTRE_AIDE : OUTILS).map(carte).join('')}</ol>`;
    }

    function construire(service, range, options) {
        const o = Object.assign({ esc: (t) => String(t), nom: () => '', texte: (t) => String(t == null ? '' : t), decalage: 0 }, options || {});
        const aujourdhui = o.aujourdhui || new Date();
        const seances = seancesDuService(range);
        const cartes = cartesDuMoment(o, range, aujourdhui) || [blocAujourdhui(o, seances, aujourdhui), blocEnAttente(o, range), blocCeQuiRessort(o, range, aujourdhui)];
        return `<div class="auj ortho-accueil">
            <div class="auj-agenda-bloc">${window.MoisSeances ? window.MoisSeances.choixHTML(o, o.agenda === 'mois' ? 'mois' : 'semaine') : ''}${agenda(o, range, seances, aujourdhui)}</div>
            <section class="auj-blocs" aria-label="Où tu en es">
                <section class="auj-bloc" aria-labelledby="ortho-auj-b1">${cartes[0]}</section>
                <section class="auj-bloc" aria-labelledby="ortho-auj-b2">${cartes[1]}</section>
                <section class="auj-bloc" aria-labelledby="ortho-auj-b3">${cartes[2]}</section>
            </section>
            ${outils(o)}
            ${typeof window.genererBanniereBienvenue === 'function' ? window.genererBanniereBienvenue({ quatreColonnes: true, id: 'ortho-apropos', classe: 'ortho-apropos' }) : ''}
        </div>`;
    }

    window.AccueilOrtho = Object.freeze({ construire, OUTILS, OUTILS_CENTRE_AIDE });
})();
