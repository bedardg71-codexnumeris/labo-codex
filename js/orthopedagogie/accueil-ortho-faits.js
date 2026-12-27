/**
 * LES FAITS DES CARTES DE L'ACCUEIL DES SERVICES (25 déc. 2026, lot C des cartes de l'accueil, visé pour la 1.304).
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-25-cartes-de-l-accueil.md (§ 3 et § 4, lot C).
 *
 * LECTURE SEULE, SANS HTML : ce module lit le service rangé (`DossiersService.lireService`) et rend ce que les cartes
 * disent, tel quel. `accueil-ortho.js` l'écrit à l'écran. Aucune note, aucun pronostic : des faits datés.
 *   - Les séances passent par `DossiersService.seancesActives` (et `seancesActivesDeLEpisode`), seul lecteur des séances.
 *   - Les observations passent par `DossiersService.relireDossier` (le niveau retenu ignore les annulées et les séances
 *     retirées) ; seules comptent ici celles de l'épisode COURANT du dossier.
 *   - Les chiffres du bilan collectif viennent de `BilanCentreAide.calculer`, jamais recomptés ici.
 *
 * L'épisode courant : l'épisode ouvert ; au centre d'aide (`trimestreId`), celui du trimestre actif.
 * Deux comparaisons de niveaux, chacune sur UN même processus et SA même échelle :
 *   centre d'aide     même niveau aux trois dernières observations d'un même besoin ;
 *   services adaptés  niveau plus bas à la dernière observation qu'à la précédente d'un même processus.
 */
(function () {
    'use strict';

    const JOURS_SANS_SEANCE = 21;

    const DS = () => window.DossiersService;
    const pad = (n) => String(n).padStart(2, '0');
    const moins = (isoJour, n) => {
        const [a, m, j] = isoJour.split('-').map(Number);
        const d = new Date(a, m - 1, j - n);
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    };
    const code = (v) => String(v == null ? '' : v).trim().toUpperCase();
    const parDate = (a, b) => String(a.seance.date || '').localeCompare(String(b.seance.date || ''));

    function episodeCourant(dossier, trimestreId) {
        return trimestreId ? DS().episodeCourant(dossier, trimestreId) : DS().episodeOuvert(dossier);
    }

    /** Les dossiers suivis, chacun avec son épisode courant : [{ dossier, episode }]. */
    function suivis(range, trimestreId) {
        return ((range && range.dossiers) || []).map((dossier) => ({ dossier, episode: episodeCourant(dossier, trimestreId) }))
            .filter((x) => x.episode);
    }

    /** Toutes les séances qui comptent, par date : [{ seance, episode, dossier }]. */
    function seancesDuService(range) {
        const rendu = [];
        ((range && range.dossiers) || []).forEach((dossier) => DS().seancesActives(dossier)
            .forEach((x) => rendu.push({ seance: x.seance, episode: x.episode, dossier })));
        return rendu.sort(parDate);
    }

    /** Le premier besoin (processus) rattaché à l'intervention d'une séance, ou ''. */
    function besoinDeLaSeance(range, x) {
        const intervention = ((x.episode && x.episode.interventions) || []).find((i) => i && i.id && i.id === x.seance.interventionId);
        const lies = intervention ? DS().besoinsDeLIntervention(range, intervention) : [];
        return lies.length ? String(lies[0].etiquette || '') : '';
    }

    /**
     * Les séances d'un jour, chacune avec son rang dans son épisode (1 = la première), la séance précédente du même
     * dossier (ou null), le cours de l'élève cet épisode-là et le besoin de son intervention ('' si absents).
     */
    function seancesDuJour(range, jour) {
        const toutes = seancesDuService(range);
        return toutes.filter((x) => x.seance.date === jour).map((x) => {
            const avant = toutes.filter((y) => y.dossier === x.dossier && String(y.seance.date || '') < jour);
            const memeJourAvant = toutes.filter((y) => y.episode === x.episode && y.seance.date === jour);
            return {
                seance: x.seance, episode: x.episode, dossier: x.dossier,
                rang: avant.filter((y) => y.episode === x.episode).length + memeJourAvant.indexOf(x) + 1,
                precedente: avant.length ? avant[avant.length - 1].seance : null,
                cours: x.episode && x.episode.coursEleveId ? String(DS().nomDuCoursEleve(range, x.episode.coursEleveId) || '') : '',
                besoin: besoinDeLaSeance(range, x)
            };
        });
    }

    /** La dernière séance inscrite à ce jour ou avant, ou null. */
    function derniereSeance(range, jour) {
        return seancesDuService(range).filter((x) => String(x.seance.date || '') <= jour).pop() || null;
    }

    /** Les séances inscrites d'avance (après ce jour), la plus proche d'abord. */
    function seancesAVenir(range, jour) {
        return seancesDuService(range).filter((x) => String(x.seance.date || '') > jour);
    }

    /** Une observation appartient-elle à cet épisode ? Par sa séance ; sans séance, par l'épisode qu'elle nomme, sinon par sa date. */
    function estDeLEpisode(inscription, episode, idsDesSeances) {
        if (inscription.seanceId) return idsDesSeances.has(inscription.seanceId);
        if (inscription.episodeId) return inscription.episodeId === episode.id;
        return String(inscription.date || '') >= String(episode.debut || '');
    }

    /**
     * Les observations qui comptent d'un dossier, dans son épisode courant, par processus, la plus récente d'abord :
     * [{ cible, traces: [{ date, niveau, rang }] }]. `rang` : la place du niveau dans l'échelle du processus (0 = le plus
     * bas). Une observation annulée, celle d'une séance retirée ou dont le niveau n'est plus dans l'échelle ne compte pas.
     */
    function observationsCourantes(range, dossier, episode, trimestreId) {
        const lu = DS().relireDossier(range, dossier.id, trimestreId);
        if (!lu) return [];
        const ids = new Set(DS().seancesActivesDeLEpisode(episode).map((s) => s.id));
        return lu.processus.map((p) => {
            const niveaux = ((p.echelle && p.echelle.niveaux) || []).slice().sort((a, b) => (a.min || 0) - (b.min || 0)).map((n) => code(n.code));
            const traces = (p.traces || [])
                .filter((t) => !t.annulation && !t.retiree && estDeLEpisode(t.inscription, episode, ids) && niveaux.indexOf(code(t.inscription.niveau)) !== -1)
                .map((t) => ({ date: String(t.inscription.date || ''), niveau: String(t.inscription.niveau), rang: niveaux.indexOf(code(t.inscription.niveau)) }));
            return { cible: p.cible, traces };
        }).filter((p) => p.traces.length);
    }

    /** Le fait d'observation d'un dossier, s'il y en a un : le plus récent parmi ses processus. */
    function faitDObservation(observations, centreAide) {
        const trouves = observations.filter((p) => (centreAide
            ? p.traces.length >= 3 && p.traces[0].rang === p.traces[1].rang && p.traces[1].rang === p.traces[2].rang
            : p.traces.length >= 2 && p.traces[0].rang < p.traces[1].rang))
            .sort((a, b) => b.traces[0].date.localeCompare(a.traces[0].date));
        if (!trouves.length) return null;
        return { type: centreAide ? 'meme-niveau' : 'baisse', processus: String(trouves[0].cible.etiquette || ''), date: trouves[0].traces[0].date };
    }

    /** Le fait « aucune séance depuis 21 jours » d'un dossier, s'il y en a un. */
    function faitSansSeance(x, jour) {
        const derniere = DS().seancesActives(x.dossier).map((y) => String(y.seance.date || '')).sort().pop() || '';
        if (!derniere) return { type: 'sans-seance', depuis: null, date: String(x.episode.debut || '') };
        if (derniere < moins(jour, JOURS_SANS_SEANCE)) return { type: 'sans-seance', depuis: derniere, date: derniere };
        return null;
    }

    /**
     * « À relancer » : un dossier suivi = une ligne, même avec deux faits. Plus d'un fait d'abord, puis le plus récent.
     * @returns {Array<{dossier, faits:Array<{type, date, depuis?, processus?}>}>}
     */
    function aRelancer(range, o) {
        const lignes = [];
        suivis(range, o.trimestreId).forEach((x) => {
            const faits = [faitSansSeance(x, o.jour),
                faitDObservation(observationsCourantes(range, x.dossier, x.episode, o.trimestreId), !!o.centreAide)].filter(Boolean);
            if (faits.length) lignes.push({ dossier: x.dossier, faits, date: faits.map((f) => f.date).sort().pop() });
        });
        return lignes.sort((a, b) => ((b.faits.length > 1) - (a.faits.length > 1)) || b.date.localeCompare(a.date));
    }

    /** Les interventions sans fin des épisodes courants, chacune avec le nombre de ses séances : [{ dossier, intervention, seances }]. */
    function interventionsEnCours(range, o) {
        const rendu = [];
        suivis(range, o.trimestreId).forEach((x) => (x.episode.interventions || []).forEach((intervention) => {
            if (!intervention || !intervention.id || intervention.fin) return;
            const seances = DS().seancesActivesDeLEpisode(x.episode).filter((s) => s.interventionId === intervention.id).length;
            rendu.push({ dossier: x.dossier, intervention, seances });
        }));
        return rendu;
    }

    /**
     * « Dossiers à compléter ». Centre d'aide : les dossiers suivis sans cours ce trimestre, les interventions en cours
     * sans besoin rattaché. Services adaptés : les dossiers suivis sans intervention, les interventions en cours sans séance.
     * @returns {{sansCours:Array, sansBesoin:Array, sansIntervention:Array, sansSeance:Array}} des listes de { dossier, intervention? }
     */
    function aCompleter(range, o) {
        const enCours = interventionsEnCours(range, o);
        const tous = suivis(range, o.trimestreId);
        if (o.centreAide) {
            return { sansCours: tous.filter((x) => !x.episode.coursEleveId),
                sansBesoin: enCours.filter((x) => !DS().besoinsDeLIntervention(range, x.intervention).length), sansIntervention: [], sansSeance: [] };
        }
        return { sansCours: [], sansBesoin: [],
            sansIntervention: tous.filter((x) => !(x.episode.interventions || []).some((i) => i && i.id)),
            sansSeance: enCours.filter((x) => x.seances === 0) };
    }

    /** Les épisodes ouverts (services adaptés), le plus ancien d'abord : [{ dossier, episode, seances }]. */
    function episodesOuverts(range) {
        return suivis(range, null).map((x) => ({ dossier: x.dossier, episode: x.episode, seances: DS().seancesActivesDeLEpisode(x.episode).length }))
            .sort((a, b) => String(a.episode.debut || '').localeCompare(String(b.episode.debut || '')));
    }

    /**
     * « Le chemin parcouru » : pour chaque dossier suivi, chaque processus observé au moins deux fois dans l'épisode
     * courant, son premier et son dernier niveau inscrits : [{ dossier, processus: [{ nom, de, a, change }] }].
     */
    function cheminParcouru(range, o) {
        return suivis(range, o.trimestreId).map((x) => ({
            dossier: x.dossier,
            processus: observationsCourantes(range, x.dossier, x.episode, o.trimestreId).filter((p) => p.traces.length >= 2).map((p) => {
                const premier = p.traces[p.traces.length - 1];
                const dernier = p.traces[0];
                return { nom: String(p.cible.etiquette || ''), de: premier.niveau, a: dernier.niveau, change: premier.rang !== dernier.rang };
            })
        })).filter((x) => x.processus.length);
    }

    /** Les chiffres du bilan collectif du trimestre, lus tels quels ; null sans trimestre ou sans le module. */
    function bilanCollectif(range, trimestreId) {
        const B = window.BilanCentreAide;
        return (B && trimestreId) ? B.calculer(range, trimestreId) : null;
    }

    /**
     * Entre deux trimestres (lot D, 27 déc. 2026), services adaptés : combien d'épisodes ont été fermés pendant le
     * trimestre terminé (de `debut` à `jour`, bornes comprises). Lecture seule.
     */
    function episodesFermes(range, debut, jour) {
        let n = 0;
        ((range && range.dossiers) || []).forEach((dossier) => ((dossier && dossier.episodes) || []).forEach((e) => {
            const fin = e && e.fin ? String(e.fin) : '';
            if (fin && fin <= jour && (!debut || fin >= debut)) n += 1;
        }));
        return n;
    }

    window.AccueilOrthoFaits = Object.freeze({
        JOURS_SANS_SEANCE, suivis, seancesDuService, seancesDuJour, derniereSeance, seancesAVenir, observationsCourantes,
        aRelancer, interventionsEnCours, aCompleter, episodesOuverts, cheminParcouru, bilanCollectif, episodesFermes
    });
})();
