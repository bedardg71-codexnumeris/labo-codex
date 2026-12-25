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

    function blocAujourdhui(o, seances, aujourdhui) {
        const isoAuj = iso(aujourdhui);
        const tete = `<h3 class="auj-bloc-titre" id="ortho-auj-b1">Aujourd’hui</h3><div class="auj-date">${o.esc(dateLongue(aujourdhui))}</div>`;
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

    function outils(o) {
        const carte = (t) => `<li class="auj-outil">
                <div class="accueil-action-icone"><span class="accueil-icone-mask ${t.icone}"></span></div>
                <div class="auj-outil-titre">${o.esc(t.titre)}</div>
                <div class="auj-outil-desc">${o.esc(t.desc)}</div>
                <button type="button" class="btn btn-neutre auj-outil-bouton" data-action="VueOrthopedagogie.aller" data-param="${o.esc(t.ecran)}">${o.esc(t.bouton)}</button>
            </li>`;
        return `<h2 class="auj-section-titre">Tes outils</h2><ol class="auj-outils">${(o.centreAide ? OUTILS_CENTRE_AIDE : OUTILS).map(carte).join('')}</ol>`;
    }

    function construire(service, range, options) {
        const o = Object.assign({ esc: (t) => String(t), nom: () => '', texte: (t) => String(t == null ? '' : t), decalage: 0 }, options || {});
        const aujourdhui = o.aujourdhui || new Date();
        const seances = seancesDuService(range);
        return `<div class="auj ortho-accueil">
            <div class="auj-agenda-bloc">${window.MoisSeances ? window.MoisSeances.choixHTML(o, o.agenda === 'mois' ? 'mois' : 'semaine') : ''}${agenda(o, range, seances, aujourdhui)}</div>
            <section class="auj-blocs" aria-label="Où tu en es">
                <section class="auj-bloc" aria-labelledby="ortho-auj-b1">${blocAujourdhui(o, seances, aujourdhui)}</section>
                <section class="auj-bloc" aria-labelledby="ortho-auj-b2">${blocEnAttente(o, range)}</section>
                <section class="auj-bloc" aria-labelledby="ortho-auj-b3">${blocCeQuiRessort(o, range, aujourdhui)}</section>
            </section>
            ${outils(o)}
            ${typeof window.genererBanniereBienvenue === 'function' ? window.genererBanniereBienvenue({ quatreColonnes: true, portes: false, id: 'ortho-apropos', classe: 'ortho-apropos' }) : ''}
        </div>`;
    }

    window.AccueilOrtho = Object.freeze({ construire, OUTILS, OUTILS_CENTRE_AIDE });
})();
