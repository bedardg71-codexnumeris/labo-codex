/**
 * Le bilan individuel d'un dossier (centre d'aide, lot F, 14 déc. 2026), pour LES DEUX TYPES de service.
 *
 * Décisions de Grégoire (11 déc. 2026, 9 h 22 et 9 h 23) : le bilan individuel sort en TEXTE À COPIER-COLLER, comme le
 * bilan collectif (lot G, js/orthopedagogie/bilan-centre-aide.js). Supposé par le fil, non contesté : il vaut pour les deux
 * types (centre d'aide et services adaptés). Plan : plans de travail/PLAN-2026-12-10-centre-d-aide.md, lot F (« un bilan
 * d'épisode : les séances, les interventions, le dernier niveau par besoin, les remarques »).
 * Mots : PROPOSÉS, numérotés F1 à F24 dans plans de travail/TEXTES-2026-12-14-centre-d-aide-complet.md.
 *
 * UN BILAN PAR ÉPISODE (au centre d'aide : par trimestre). LECTURE SEULE : rien n'y écrit. La relecture vient de
 * `DossiersService.relireDossier`, la même que l'écran du dossier.
 *
 * CE QUE LE BILAN PREND (suppositions de la session, dites au rapport) :
 *   · les séances de l'épisode, de la plus ancienne à la plus récente, avec l'intervention à laquelle chacune se rattache ;
 *   · les interventions de l'épisode, avec leurs besoins rattachés, leur précision, leurs dates et leur nombre de séances ;
 *   · pour chaque processus (« besoin ») du service, le DERNIER NIVEAU inscrit PENDANT CET ÉPISODE (une trace annulée ou
 *     une simple remarque n'en est pas un), sinon « Aucun niveau inscrit » ;
 *   · les remarques (le texte libre des observations non annulées) de l'épisode, de la plus ancienne à la plus récente.
 * Le nom de l'étudiant·e est celui que la vue donne (en anonymisation : « Dossier N »). Les remarques et les descriptions
 * de séances sont recopiées telles quelles : un nom écrit dedans s'y lit (la limite de l'anonymisation à l'écran).
 *
 * `calculer(range, dossierId, episodeId, trimestreId)` rend le bilan (pur) ; `enTexte(bilan, o)` le texte à coller (pur).
 */
(function () {
    'use strict';

    // F1 à F24, PROPOSÉS (14 déc. 2026). `besoin` et `besoins` viennent de la vue : « Processus » aux services adaptés,
    // « Besoin », « Besoins » au centre d'aide.
    const MOTS = Object.freeze({
        copierEnCours: 'Copier le bilan de l\'épisode en cours',                       // F1
        copierTrimestre: 'Copier le bilan du trimestre',                                // F2 (centre d'aide)
        copierEpisode: 'Copier le bilan de cet épisode',                                // F3
        copierTrimestrePasse: 'Copier le bilan de ce trimestre',                        // F4 (centre d'aide)
        copie: 'Bilan copié. Colle-le dans ton document : il s\'y range en tableau.',   // F5 (= B7)
        echecCopie: 'La copie n\'a pas fonctionné. Sélectionne le texte ci-dessous et copie-le.',   // F6 (= B8)
        texteACopier: 'Le bilan, en texte',                                             // F7 (= B9)
        titre: (nom) => `Bilan de ${nom}`,                                              // F8
        depuis: (debut) => `Depuis le ${debut}`,                                        // F9
        duAu: (debut, fin) => `Du ${debut} au ${fin}`,                                  // F10
        cours: 'Cours',                                                                 // F11
        seances: 'Séances',                                                             // F12
        colDate: 'Date',                                                                // F13
        colFait: 'Ce qui s\'est fait',                                                  // F14
        colIntervention: 'Intervention',                                                // F15
        interventions: 'Interventions',                                                 // F16
        colPrecision: 'Précision',                                                      // F17
        colDebut: 'Début',                                                              // F18
        colFin: 'Fin',                                                                  // F19
        titreNiveaux: 'Dernier niveau inscrit',                                         // F20
        colNiveau: 'Niveau',                                                            // F21
        aucunNiveau: 'Aucun niveau inscrit',                                            // F22
        remarques: 'Remarques',                                                         // F23
        colRemarque: 'Remarque'                                                         // F24
    });

    const DS = () => window.DossiersService;
    const parDate = (a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.horodatage || '').localeCompare(String(b.horodatage || ''));

    /** Les observations d'un épisode relu qui COMPTENT : dans ses séances non retirées (par intervention ou non) et sans séance. */
    function observationsDeLEpisode(e) {
        const seances = e.interventions.reduce((t, x) => t.concat(x.seances), []).concat(e.seancesSansIntervention).filter((s) => !s.retiree);
        return seances.reduce((t, s) => t.concat(s.observations), []).concat(e.observationsSansSeance);
    }

    /**
     * Le bilan d'un épisode. Pure. Null si le dossier ou l'épisode est introuvable.
     * @param {object} range - le service rangé
     * @param {string} dossierId
     * @param {string} episodeId
     * @param {?string} trimestreId - centre d'aide seulement, comme pour `relireDossier`
     * @returns {{dossier, episode, coursEleve:string, seances:Array<{date, description, intervention:string}>,
     *   interventions:Array<{nom, besoins:string[], precision, debut, fin, seances:number}>,
     *   niveaux:Array<{besoin:string, niveau:?string, date:?string}>, remarques:Array<{date, besoin:string, texte}>}|null}
     */
    function calculer(range, dossierId, episodeId, trimestreId) {
        const lu = DS().relireDossier(range, dossierId, trimestreId);
        const e = lu ? lu.episodes.find((x) => x.episode.id === episodeId) : null;
        if (!e) return null;
        const IC = window.InscriptionsCibles;
        const nomsInterventions = new Map(e.interventions.map((x) => [x.intervention.id, x.intervention.nom]));
        // L'ordre d'inscription départage deux séances du même jour.
        const seances = DS().seancesActivesDeLEpisode(e.episode).map((s, rang) => ({ s, rang }))
            .sort((a, b) => parDate(a.s, b.s) || a.rang - b.rang).map((x) => x.s)
            .map((s) => ({ date: s.date, description: s.description, intervention: nomsInterventions.get(s.interventionId) || '' }));
        const interventions = e.interventions.map((x) => x.intervention).slice().sort((a, b) => parDate({ date: a.debut, horodatage: a.horodatage }, { date: b.debut, horodatage: b.horodatage }))
            .map((i) => ({
                nom: i.nom, besoins: DS().besoinsDeLIntervention(range, i).map((c) => String(c.etiquette || '')), precision: String(i.besoin || ''),
                debut: i.debut, fin: i.fin || null, seances: (e.interventions.find((x) => x.intervention.id === i.id) || { seances: [] }).seances.filter((s) => !s.retiree).length
            }));
        const observations = observationsDeLEpisode(e).filter((o) => o && o.inscription && !o.annulation);
        const niveaux = DS().processusDe(range).map((cible) => {
            const avecNiveau = observations.filter((o) => o.inscription.cibleId === cible.id && IC.lireNiveau(o.inscription.niveau) !== null)
                .map((o) => o.inscription).sort(parDate);
            const dernier = avecNiveau.length ? avecNiveau[avecNiveau.length - 1] : null;
            return { besoin: String(cible.etiquette || ''), niveau: dernier ? DS().nomDuNiveau(DS().echelleDuProcessus(range, cible), IC.lireNiveau(dernier.niveau)) : null,
                date: dernier ? dernier.date : null };
        });
        const remarques = observations.filter((o) => String(o.inscription.noteBreve || '').trim() !== '').map((o) => o.inscription).sort(parDate)
            .map((i) => {
                const cible = DS().processusDe(range).find((c) => c.id === i.cibleId);
                return { date: i.date, besoin: cible ? String(cible.etiquette || '') : '', texte: String(i.noteBreve) };
            });
        return { dossier: lu.dossier, episode: e.episode, coursEleve: DS().nomDuCoursEleve(range, e.episode.coursEleveId), seances, interventions, niveaux, remarques };
    }

    /** Une cellule du texte : sur une ligne, sans tabulation (elles sépareraient les colonnes). */
    const cellule = (v) => String(v == null ? '' : v).replace(/[\t\r\n]+/g, ' ').trim();

    /**
     * Le bilan en texte : une ligne par rangée, une tabulation entre les colonnes ; collé dans un traitement de texte ou un
     * tableur, il se range en tableaux. Pure. Une partie sans rangée ne paraît pas.
     * @param {object} bilan - rendu par `calculer`
     * @param {{nom:string, nomService?:string, date?:function(string):string, besoin?:string, besoins?:string}} o
     *   `nom` : le nom à l'écran (anonymisé au besoin) ; `date` : une date AAAA-MM-JJ en lettres ; `besoin`, `besoins` : les mots du type ;
     *   `texte` : un texte libre tel qu'il se montre (1.290, lot A : filtré en mode anonymisé).
     */
    function enTexte(bilan, o) {
        const q = o || {};
        const libre = (t) => (typeof q.texte === 'function' ? q.texte(t) : t);
        const date = (d) => (d ? (typeof q.date === 'function' ? q.date(d) : String(d)) : '');
        const besoin = q.besoin || 'Besoin';
        const besoins = q.besoins || 'Besoins';
        const ep = bilan.episode;
        const tete = [MOTS.titre(cellule(q.nom))];
        if (q.nomService) tete.push(cellule(q.nomService));
        tete.push(ep.fin ? MOTS.duAu(date(ep.debut), date(ep.fin)) : MOTS.depuis(date(ep.debut)));
        if (bilan.coursEleve) tete.push(MOTS.cours + '\t' + cellule(bilan.coursEleve));
        tete.push(MOTS.seances + '\t' + bilan.seances.length);
        const bloc = (titre, colonnes, lignes) => (lignes.length ? [titre, colonnes.map(cellule).join('\t')].concat(lignes.map((l) => l.map(cellule).join('\t'))).join('\n') : null);
        const blocs = [
            bloc(MOTS.seances, [MOTS.colDate, MOTS.colFait, MOTS.colIntervention], bilan.seances.map((s) => [date(s.date), libre(s.description), libre(s.intervention)])),
            bloc(MOTS.interventions, [MOTS.colIntervention, besoins, MOTS.colPrecision, MOTS.colDebut, MOTS.colFin, MOTS.seances],
                bilan.interventions.map((i) => [libre(i.nom), i.besoins.join(', '), libre(i.precision), date(i.debut), date(i.fin), i.seances])),
            bloc(MOTS.titreNiveaux, [besoin, MOTS.colNiveau, MOTS.colDate], bilan.niveaux.map((n) => [n.besoin, n.niveau === null ? MOTS.aucunNiveau : n.niveau, date(n.date)])),
            bloc(MOTS.remarques, [MOTS.colDate, besoin, MOTS.colRemarque], bilan.remarques.map((r) => [date(r.date), r.besoin, libre(r.texte)]))
        ].filter(Boolean);
        return [tete.join('\n')].concat(blocs).join('\n\n') + '\n';
    }

    window.BilanIndividuel = { MOTS, calculer, enTexte };
})();
