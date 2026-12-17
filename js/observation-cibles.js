/**
 * L'ÉCRAN D'OBSERVATION — la pratique « Par standards » (22 nov. 2026, première version réduite, « à l'essai »)
 *
 * Décisions de Grégoire du 22 nov. 2026 (conception le matin, périmètre réduit à 10 h 24).
 * Mots de l'écran : PROPOSÉS (plans de travail/TEXTES-2026-11-22-observation-par-standards.md).
 *
 * À QUOI ÇA SERT. Pendant une pratique guidée, l'enseignant·e circule et note ce qu'il ou elle voit, sans copie. Le
 * critère de réussite est le temps du geste : quelques secondes par étudiant·e, sur un iPad tenu d'une main.
 *
 * LES GESTES.
 *   1. Au tableau des cibles, « Observer » (le bandeau, en vue étendue comme en vue simple : un seul composant).
 *   2. Choisir une cible, une fois. D'office, tout le groupe défile ; on peut n'en garder que quelques-un·es.
 *   3. Un·e étudiant·e à la fois, son nom en grand ; les critères de la cible (« Respecté », « Non respecté » ou laissés
 *      vides) et un texte bref. Une cible sans critère : le texte seul, et l'écran le dit.
 *   4. « Inscrire et passer au suivant » écrit l'observation et passe au suivant ; le carrousel mène à n'importe qui.
 *   5. L'origine est « observation » d'office ; une touche la passe à « conversation ».
 *
 * CE QUE PORTE LE CARROUSEL, ET RIEN DE PLUS : le nom, « vu aujourd'hui » (une observation ou une conversation inscrite à
 * la date du jour pour cette cible, `InscriptionsCibles.vusALaDate`) et « absent aujourd'hui » (d'après les présences du
 * groupe : la règle de l'Animation, `EquipesLogique.separerAbsentsDuJour`, js/equipes.js ; sans fiche du jour, rien n'est dit). JAMAIS
 * le niveau retenu : il biaiserait le regard. Ce module ne lit pas `NoteCibles`.
 *
 * L'ÉCRAN NE POSE PAS DE NIVEAU. Une observation est une inscription de `inscriptionsCibles` sans niveau ni production
 * (`niveau: null`) : elle n'entre jamais au niveau retenu ni à la note. Seul écrivain : `InscriptionsCibles.inscrire`.
 *
 * LES TAMPONS D'OBSERVATION (24 nov. 2026, « Tampons d'observation », lot 2 ; décisions de Grégoire du 24 nov.).
 * Mots PROPOSÉS : plans de travail/TEXTES-2026-11-24-tampons-observation-lot-2.md.
 *   · L'écran offre les tampons des catégories dites « d'observation » (`travauxOutils.tamponsDObservation`). Un tampon
 *     qui déclare un critère de la cible se place SUR LA RANGÉE de ce critère ; les autres tiennent en une rangée
 *     au-dessus des critères. Toucher un tampon le RETIENT pour l'étudiant·e affiché·e (état pressé : un contour épais et
 *     un ✓, pas seulement une couleur) ; le toucher encore le relâche ; passer à quelqu'un d'autre repart à vide.
 *   · « Inscrire et passer au suivant » range, dans la même inscription, la COPIE de chaque tampon retenu. UN TAMPON NE
 *     COCHE AUCUN CRITÈRE et ne pose aucun niveau : les coches ne sont lues que de leurs boutons (`TableauCibles.lireCoches`).
 *   · Un tampon seul suffit à inscrire. Le compte des touches : un tampon, puis « Inscrire » : deux par étudiant·e.
 *   · « Régler mes tampons » ouvre la fenêtre des tampons (travaux-outils.js) sans qu'aucune copie soit ouverte (#1307) ;
 *     à sa fermeture, les tampons de l'écran sont relus, et ce qui était en cours (coches, texte) est gardé.
 *   · « DÉJÀ INSCRIT AUJOURD'HUI » (retouche du 24 nov., Grégoire, 18 h 55) : revenu sur quelqu'un qui porte déjà une
 *     trace à la date de l'écran pour cette cible, on lit sous son nom les tampons déjà inscrits. Les tampons et les
 *     coches restent relâchés : inscrire AJOUTE une trace, rien n'est réécrit ni fusionné.
 *   · SANS CATÉGORIE D'OBSERVATION, l'écran est celui d'avant, hors de cette porte. Les tampons n'ont pas la classe des
 *     critères (`tc-critere`) : un banc lit les coches sur tous les éléments de cette classe.
 *
 * LE MODE « CRITÈRES », HORS DE « PAR STANDARDS » (15 déc. 2026, lot B des traces d'apprentissage, 1.277 ; consigne
 * plans de travail/CONSIGNE-2026-12-15-traces-lot-B-observer-criteres-1.277.md ; Q6, QB1 à QB3 de Grégoire).
 * Mots VALIDÉS (15 déc. 2026, 12 h 33) : plans de travail/TEXTES-2026-12-15-traces-lot-B.md.
 *   · `ouvrir(ctx)` reçoit `ctx.mode = 'criteres'`, `ctx.ensemble = { id: 'criteres:<groupe-cours>' }` et, pour
 *     `ctx.cibles`, les critères du cours (`CriteresDuCours.lister`). La porte : js/observation-criteres.js.
 *   · L'écran dit « critère » là où il dit « cible ». Un critère de grille n'a pas de sous-critères : aucune rangée
 *     « Respecté / Non respecté ». Les tampons qui DÉCLARENT ce critère viennent d'abord, les autres ensuite.
 *   · Jamais de niveau (QB2), comme en « Par standards ». Un tampon ou un texte suffit ; vide, l'observation est refusée.
 *   · L'écriture est la même (`InscriptionsCibles.inscrire`, sans magasin) : `cibleId` = la clé du critère.
 *   · SANS `ctx.mode`, l'écran « Par standards » ne change pas d'un octet (banc B-NR).
 *
 * LE MODE « SERVICE » (17 déc. 2026, lot 4 de la 1.280, « Observer dans les services » ; cadrage
 * plans de travail/CADRAGE-2026-12-17-lot-4-observer-dans-les-services.md ; décision de Grégoire du 15 déc., 13 h 17 :
 * « la pratique est inspirée de l'orthopédagogie et doit y être » ; questions A, B, C tranchées le 17 déc.).
 * Mots VALIDÉS (17 déc. 2026, 18 h 16) : plans de travail/TEXTES-2026-12-17-observer-dans-les-services.md. La porte : la vue du service
 * (js/orthopedagogie/vue-orthopedagogie.js, `observer`).
 *   · `ouvrir(ctx)` reçoit `ctx.mode = 'service'`, l'ensemble du service, ses processus pour `ctx.cibles`, et pour
 *     `ctx.etudiants` les DOSSIERS qui défilent (`da` y est l'identité du dossier, jamais un DA ; le nom est celui que la
 *     vue montre, pseudonyme compris). `ctx.magasin` : le magasin du service (`DossiersService.magasinObservations`),
 *     SANS séance. `ctx.mots` : les mots du service (« processus » ou « besoin », « élève » ou « étudiant·e »), qui
 *     remplacent ceux du même nom. `ctx.sautes` : le nombre de dossiers sans épisode en cours, que l'écran DIT et ne fait
 *     pas défiler (question C). `ctx.apresFermeture(ecrit)` : la vue se redessine.
 *   · L'écran est celui de « Par standards » : les critères du processus (« Respecté », « Non respecté »), les tampons,
 *     le texte bref, l'origine. Jamais de niveau (S1 : le niveau reste au formulaire du dossier).
 *   · Un service n'a pas de feuille de présences : « absent aujourd'hui » n'y est jamais dit.
 *   · L'écriture passe par `ctx.magasin` : rien ne s'écrit dans le trimestre.
 *
 * Sécurité : tout nom, étiquette, critère passe par `echapperHtml` ; aucun handler inline (attribut `data-oc` et une
 * écoute posée sur la fenêtre). Sur iPad : des zones de 48 px, rien qui dépende d'un survol.
 */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        titre: 'Observer',
        intro: 'Choisis une cible. Tu passes ensuite d’un·e étudiant·e à l’autre : coche ce que tu vois, écris une note brève si tu veux.',
        cible: 'La cible',
        nCriteres: (n) => (n === 0 ? 'sans critère' : `${n} ${n > 1 ? 'critères' : 'critère'}`),
        qui: 'Qui',
        toutLeGroupe: (n) => `Tout le groupe (${n})`,
        quelques: 'Quelques étudiant·es',
        quelquesAide: 'Touche les noms à garder.',
        gardes: (n) => `${n} ${n > 1 ? 'gardé·es' : 'gardé·e'}`,
        commencer: 'Commencer',
        choisisCible: 'Choisis une cible.',
        choisisQuelquun: 'Garde au moins un·e étudiant·e.',
        changerCible: 'Changer de cible',
        origine: 'Origine',
        observation: 'Observation',
        conversation: 'Conversation',
        conversationAide: 'Un échange hors séance : au bureau, par message.',
        vu: 'vu aujourd’hui',
        absent: 'absent aujourd’hui',
        criteresAide: 'Touche « Respecté » ou « Non respecté » ; laisse vide ce que tu n’as pas vu.',
        sansCritere: 'Cette cible n’a pas de critère : écris ce que tu observes.',
        note: 'Ce que tu as vu',
        noteAide: 'Facultatif, bref.',
        inscrire: 'Inscrire et passer au suivant',
        inscrireDernier: 'Inscrire',
        passer: 'Passer',
        fermer: 'Fermer',
        position: (i, n) => `${i} sur ${n}`,
        inscrit: (nom) => `Inscrit pour ${nom}.`,
        finTitre: 'Fin de la liste',
        fin: (vus, n) => `${vus} sur ${n} ${n > 1 ? 'étudiant·es vu·es' : 'étudiant·e vu·e'} aujourd’hui pour cette cible. Touche un nom pour revenir à quelqu’un.`,
        recommencer: 'Revenir au début',
        carrousel: 'Les étudiant·es',
        // 24 nov. 2026, les tampons d'observation : mots PROPOSÉS (TEXTES-2026-11-24-tampons-observation-lot-2.md).
        reglerTampons: 'Régler mes tampons',
        tampons: 'Tampons d’observation',
        tamponsDuCritere: (critere) => `Tampons d’observation : ${critere}`,
        tamponsRetenus: (noms) => (noms.length ? `\u00a0: ${noms.join(', ')}` : ''),   // espace insécable : elle ouvre un bloc, une espace simple y serait mangée
        tamponRetenu: (tampon, nom) => `« ${tampon} » retenu pour ${nom}.`,
        tamponRelache: (tampon) => `« ${tampon} » relâché.`,
        tamponsRelus: 'Tes tampons sont à jour.',
        // Retouche du 24 nov. (Grégoire, 18 h 55) : ce qui est déjà inscrit ce jour-là pour cet·te étudiant·e et cette cible.
        dejaInscrit: (noms) => (noms.length ? `Déjà inscrit aujourd’hui\u00a0: ${noms.join(', ')}` : 'Déjà inscrit aujourd’hui.'),
        // 15 déc. 2026, lot B des traces (1.277) : le mode « critères », hors de « Par standards ». Mots VALIDÉS
        // (TEXTES-2026-12-15-traces-lot-B.md). Chaque mot remplace celui du même nom ci-dessus ; les autres sont communs.
        criteres: Object.freeze({
            intro: 'Choisis un critère. Tu passes ensuite d’un·e étudiant·e à l’autre : touche un tampon, écris une note brève si tu veux.',
            cible: 'Le critère',
            choisisCible: 'Choisis un critère.',
            changerCible: 'Changer de critère',
            fin: (vus, n) => `${vus} sur ${n} ${n > 1 ? 'étudiant·es vu·es' : 'étudiant·e vu·e'} aujourd’hui pour ce critère. Touche un nom pour revenir à quelqu’un.`,
            aide: 'Touche un tampon ou écris ce que tu vois pour ce critère. Aucun niveau n’est posé.',
            aideSansTampon: 'Écris ce que tu vois pour ce critère. Aucun niveau n’est posé.',
            autresTampons: 'Autres tampons d’observation',
            vide: 'Écris ce que tu as vu : une observation vide ne s’inscrit pas.',
            videTampons: 'Touche un tampon ou écris ce que tu as vu : une observation vide ne s’inscrit pas.'
        })
    });
    const MODE_CRITERES = 'criteres';
    const MODE_SERVICE = 'service';

    const I = () => window.InscriptionsCibles;
    const T = () => window.TableauCibles;
    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const PREFIXE = 'oc';

    let _etat = null;   // { overlay, ctx, etape: 'choix'|'observer', cibleId, groupeEntier, gardes:Set, index, origine, date, absents:Set, retour,
                        //   tampons: ceux que l'écran offre, retenus: Set des identifiants retenus pour l'étudiant·e affiché·e }
    const FENETRE_TAMPONS = 'modal-retro-observations';   // la fenêtre des réglages des tampons (travaux-outils.js)

    /* ============================== Fonctions pures ============================== */

    function nomEleve(e) { return `${(e && e.prenom) || ''} ${(e && e.nom) || ''}`.trim() || String((e && e.da) || ''); }

    /** Les étudiant·es qui défilent : tout le groupe, ou ceux et celles gardé·es, dans l'ordre du tableau. */
    function quiDefile(etudiants, groupeEntier, gardes) {
        const liste = Array.isArray(etudiants) ? etudiants : [];
        if (groupeEntier) return liste.slice();
        const g = gardes instanceof Set ? gardes : new Set(gardes || []);
        return liste.filter(e => g.has(String(e.da)));
    }

    /**
     * Ce que porte chaque pastille du carrousel : `{ da, nom, vu, absent }`. Rien d'autre (jamais un niveau).
     * @param {Array} eleves - ceux qui défilent
     * @param {Array} liste - les entrées de `inscriptionsCibles`
     * @param {{ensembleId, cibleId, date, absents:Set}} o
     */
    function etatDuCarrousel(eleves, liste, o) {
        const vus = I().vusALaDate(liste, o.ensembleId, o.cibleId, o.date);
        const absents = o.absents instanceof Set ? o.absents : new Set();
        return (eleves || []).map(e => ({ da: String(e.da), nom: nomEleve(e), vu: vus.has(String(e.da)), absent: absents.has(String(e.da)) }));
    }

    /** Les DA absents à cette date d'après les présences du groupe actif (règle de l'Animation). Sans fiche : personne. */
    function absentsDuJour(eleves, presences, date, coursId) {
        const logique = window.EquipesLogique;   // js/equipes.js : la règle « absent = fiche du jour à 0 période »
        const separer = logique && logique.separerAbsentsDuJour;
        if (typeof separer !== 'function') return new Set();
        const duGroupe = (Array.isArray(presences) ? presences : []).filter(p => p && (!coursId || !p.coursId || p.coursId === coursId));
        return new Set(separer(eleves || [], duGroupe, date).absents.map(e => String(e.da)));
    }

    /** La saisie d'une observation (la forme de `InscriptionsCibles.inscrire`) : aucun niveau, aucune production. Les
     *  tampons retenus y sont copiés tels quels ; les critères ne viennent QUE des réponses : un tampon n'en coche aucun. */
    function saisieObservation(o) {
        const saisie = { da: String(o.da), ensembleId: o.ensembleId, cibleId: o.cible.id, niveau: null, echelleId: null, date: o.date,
            productionId: null, origine: o.origine, noteBreve: o.noteBreve || '', criteres: I().etatDesCriteres(o.cible, o.reponses || {}),
            tampons: I().construireTampons(o.tampons) };
        // Mode « critères » (15 déc. 2026) : l'inscription garde le nom du critère tel qu'il se lit maintenant.
        if (o.mode === MODE_CRITERES) saisie.cibleNom = String(o.cible.etiquette || '');
        return saisie;
    }

    /** Les refus d'une observation : vide (ni critère renseigné, ni texte, ni tampon), puis ceux du module propriétaire
     *  (date…). `tamponsOfferts` : l'écran offre des tampons, et le refus le dit ; sinon c'est le mot d'avant.
     *  `mode` : 'criteres' hors de « Par standards » (les mots du refus changent, pas la règle). */
    function motifsObservation(saisie, tamponsOfferts, mode) {
        const vide = !I().aUnCritereRenseigne(saisie.criteres) && String(saisie.noteBreve || '').trim() === '' && !I().aUnTampon(saisie.tampons);
        // Mode « critères » (15 déc. 2026) : la même règle, dite sans « renseigne un critère » (l'écran n'en a pas à cocher).
        if (vide && mode === MODE_CRITERES) return [tamponsOfferts ? MOTS.criteres.videTampons : MOTS.criteres.vide];
        if (vide) return [tamponsOfferts ? I().MOTIFS.OBSERVATION_VIDE_TAMPONS : I().MOTIFS.OBSERVATION_VIDE];
        return I().motifsRefus(saisie, null);
    }

    /** Les tampons que l'écran offre (ceux des catégories d'observation), ou `[]` : lus des réglages, jamais nommés ici. */
    function tamponsOfferts() {
        const outils = window.travauxOutils;
        const lus = (outils && typeof outils.tamponsDObservation === 'function') ? outils.tamponsDObservation() : [];
        return I().construireTampons(lus);
    }

    /** Parmi `tampons`, ceux que `retenus` désigne, dans l'ordre de l'écran. */
    function tamponsRetenus(tampons, retenus) {
        const r = retenus instanceof Set ? retenus : new Set(retenus || []);
        return (tampons || []).filter(t => r.has(t.id));
    }

    /* ============================== Le dessin ============================== */

    function _cible() { return _etat.ctx.cibles.find(c => c.id === _etat.cibleId) || null; }
    /** Vrai hors de « Par standards » : on observe un critère de grille (15 déc. 2026). */
    function _modeCriteres() { return !!_etat && _etat.ctx.mode === MODE_CRITERES; }
    /** Le mot de l'écran : celui du mode « critères » quand il en a un, sinon le mot commun. */
    function _mot(nom) {
        const duMode = _modeCriteres() ? MOTS.criteres : (_modeService() ? (_etat.ctx.mots || null) : null);
        return (duMode && Object.prototype.hasOwnProperty.call(duMode, nom)) ? duMode[nom] : MOTS[nom];
    }
    /** Vrai dans la vue d'un service : on observe un processus, dossier par dossier (17 déc. 2026). */
    function _modeService() { return !!_etat && _etat.ctx.mode === MODE_SERVICE; }
    function _defile() { return quiDefile(_etat.ctx.etudiants, _etat.groupeEntier, _etat.gardes); }

    function _fermerHTML() {
        return `<button type="button" class="modal-fermer" data-oc="fermer" aria-label="${esc(MOTS.fermer)}"><img src="icons/icon-close-window.svg" alt="" class="modal-close-icon"></button>`;
    }

    function _titreHTML() {
        return `<h3 class="modal-titre" id="oc-titre">${esc(MOTS.titre)}</h3>`;
    }

    function _choixHTML() {
        const ctx = _etat.ctx;
        const critereSeul = _modeCriteres();   // un critère de grille n'a pas de sous-critères : la tuile ne porte que son nom
        const cibles = ctx.cibles.map(c => {
            const n = (c.criteres || []).length;
            return `<button type="button" class="oc-tuile" data-oc="cible" data-cible="${esc(c.id)}" aria-pressed="${c.id === _etat.cibleId}">`
                + `<span class="oc-tuile-nom">${esc(c.etiquette)}</span>${critereSeul ? '' : `<span class="oc-tuile-detail">${esc(MOTS.nCriteres(n))}</span>`}</button>`;
        }).join('');
        const tous = ctx.etudiants.length;
        // Mode « service » (17 déc. 2026) : les dossiers sans épisode en cours ne défilent pas, et l'écran le dit.
        const sautes = (_modeService() && Number(ctx.sautes) > 0 && typeof _mot('sautes') === 'function')
            ? `<p class="tc-aide" data-oc-sautes>${esc(_mot('sautes')(Number(ctx.sautes)))}</p>` : '';
        const noms = _etat.groupeEntier ? '' : `<p class="tc-aide">${esc(MOTS.quelquesAide)} <span>${esc(MOTS.gardes(_etat.gardes.size))}</span></p>
            <div class="oc-noms">${ctx.etudiants.map(e => `<button type="button" class="oc-nom-choix" data-oc="garder" data-da="${esc(e.da)}" aria-pressed="${_etat.gardes.has(String(e.da))}">${esc(nomEleve(e))}</button>`).join('')}</div>`;
        return `${_fermerHTML()}${_titreHTML()}
            <p class="tc-aide">${esc(_mot('intro'))}</p>
            <section class="oc-section"><h4 class="tc-section-titre" id="oc-cible-titre">${esc(_mot('cible'))}</h4>
                <div class="oc-tuiles" role="group" aria-labelledby="oc-cible-titre">${cibles}</div></section>
            <section class="oc-section"><h4 class="tc-section-titre" id="oc-qui-titre">${esc(MOTS.qui)}</h4>
                <div class="oc-bascule" role="group" aria-labelledby="oc-qui-titre">
                    <button type="button" class="oc-bascule-choix" data-oc="groupe-entier" aria-pressed="${_etat.groupeEntier}">${esc(_mot('toutLeGroupe')(tous))}</button>
                    <button type="button" class="oc-bascule-choix" data-oc="quelques" aria-pressed="${!_etat.groupeEntier}">${esc(_mot('quelques'))}</button>
                </div>${noms}${sautes}</section>
            <p class="tc-alerte u-hide" role="alert"></p>
            <div class="modal-actions"><button type="button" class="btn btn-neutre" data-oc="fermer">${esc(MOTS.fermer)}</button>
                <button type="button" class="btn btn-principal" data-oc="commencer">${esc(MOTS.commencer)}</button></div>`;
    }

    function _carrouselHTML(etats) {
        const pastilles = etats.map((x, i) => {
            const marques = (x.vu ? `<span class="oc-marque oc-marque--vu">${esc(MOTS.vu)}</span>` : '')
                + (x.absent ? `<span class="oc-marque oc-marque--absent">${esc(MOTS.absent)}</span>` : '');
            return `<li><button type="button" class="oc-pastille${x.vu ? ' oc-pastille--vu' : ''}${x.absent ? ' oc-pastille--absent' : ''}" data-oc="aller" data-index="${i}"`
                + `${i === _etat.index ? ' aria-current="true"' : ''}><span class="oc-pastille-nom">${esc(x.nom)}</span>${marques}</button></li>`;
        }).join('');
        return `<nav class="oc-carrousel" aria-label="${esc(_mot('carrousel'))}"><ol class="oc-carrousel-liste">${pastilles}</ol></nav>`;
    }

    function _origineHTML() {
        const o = _etat.origine;
        const C = I().ORIGINES;
        return `<div class="oc-origine"><span class="oc-origine-nom" id="oc-origine-titre">${esc(MOTS.origine)}</span>
            <div class="oc-bascule" role="group" aria-labelledby="oc-origine-titre">
                <button type="button" class="oc-bascule-choix" data-oc="origine" data-valeur="${C.OBSERVATION}" aria-pressed="${o === C.OBSERVATION}">${esc(MOTS.observation)}</button>
                <button type="button" class="oc-bascule-choix" data-oc="origine" data-valeur="${C.CONVERSATION}" aria-pressed="${o === C.CONVERSATION}">${esc(MOTS.conversation)}</button>
            </div>${o === C.CONVERSATION ? `<span class="tc-aide">${esc(_mot('conversationAide'))}</span>` : ''}</div>`;
    }

    function _observerHTML() {
        const ctx = _etat.ctx;
        const cible = _cible();
        const eleves = _defile();
        const etats = etatDuCarrousel(eleves, ctx.inscriptions, { ensembleId: ctx.ensemble.id, cibleId: cible.id, date: _etat.date, absents: _etat.absents });
        const tete = `${_fermerHTML()}${_titreHTML()}
            <div class="oc-tete"><p class="oc-cible">${esc(cible.etiquette)}</p>
                <span class="oc-tete-gestes">${_porteReglagesHTML()}<button type="button" class="btn btn-neutre btn-mini" data-oc="changer">${esc(_mot('changerCible'))}</button></span></div>
            ${_origineHTML()}${_carrouselHTML(etats)}`;
        if (_etat.index >= eleves.length) {
            const vus = etats.filter(x => x.vu).length;
            return `${tete}<section aria-labelledby="oc-fin-titre"><h4 class="oc-nom" id="oc-fin-titre" tabindex="-1">${esc(MOTS.finTitre)}</h4>
                <p class="tc-aide">${esc(_mot('fin')(vus, eleves.length))}</p>
                <div class="modal-actions"><button type="button" class="btn btn-neutre" data-oc="recommencer">${esc(MOTS.recommencer)}</button>
                    <button type="button" class="btn btn-principal" data-oc="fermer">${esc(MOTS.fermer)}</button></div></section>
                <p class="oc-annonce" role="status" aria-live="polite"></p>`;
        }
        const x = etats[_etat.index];
        const marques = (x.vu ? `<span class="oc-marque oc-marque--vu">${esc(MOTS.vu)}</span>` : '')
            + (x.absent ? `<span class="oc-marque oc-marque--absent">${esc(MOTS.absent)}</span>` : '');
        const dernier = _etat.index === eleves.length - 1;
        // Ce qui est déjà inscrit à la date de l'écran pour cette personne et cette cible : dit sous son nom, et lu à
        // l'arrivée (le nom, qui reçoit le focus, est décrit par cette ligne). Rien n'est pressé pour autant.
        const deja = I().dejaInscritALaDate(ctx.inscriptions, x.da, ctx.ensemble.id, cible.id, _etat.date);
        const dejaHTML = deja.inscriptions > 0 ? `<p class="oc-deja" id="oc-deja">${esc(MOTS.dejaInscrit(deja.tampons))}</p>` : '';
        // Les tampons : sur la rangée du critère qu'ils déclarent (rapprochés aux critères de la cible), sinon en tête.
        const places = I().rapprocherTampons(_etat.tampons, cible.criteres);
        // Mode « critères » (15 déc. 2026) : ni rangée « Respecté / Non respecté », ni tampon rangé par sous-critère.
        const corps = _modeCriteres() ? _corpsCriteresHTML(cible)
            : `${_tamponsBlocHTML(places.sousLaCible)}
                <section class="oc-section">${T().criteresHTML(cible, PREFIXE, { aide: MOTS.criteresAide, sansCritere: _mot('sansCritere'),
                    aCote: (k) => _tamponsDuCritereHTML(k, places.parCritere[k.id]) })}</section>`;
        return `${tete}
            <form data-oc-bloc novalidate>
                <div class="oc-qui${dejaHTML ? ' oc-qui--deja' : ''}"><h4 class="oc-nom" id="oc-nom" tabindex="-1"${dejaHTML ? ' aria-describedby="oc-deja"' : ''}>${esc(x.nom)}</h4>
                    <span class="oc-position">${esc(MOTS.position(_etat.index + 1, eleves.length))}</span>${marques}${dejaHTML}</div>
                ${corps}
                <label class="tc-champ" for="oc-note"><span class="tc-champ-nom">${esc(MOTS.note)}</span>
                    <textarea id="oc-note" class="controle-form oc-note" rows="2" maxlength="${I().LONGUEUR_NOTE_BREVE}" placeholder="${esc(MOTS.noteAide)}"></textarea></label>
                <p class="tc-alerte u-hide" role="alert"></p>
                <div class="modal-actions oc-actions"><button type="button" class="btn btn-neutre" data-oc="passer">${esc(MOTS.passer)}</button>
                    <button type="button" class="btn btn-principal oc-inscrire" data-oc="inscrire">${esc(dernier ? MOTS.inscrireDernier : MOTS.inscrire)}</button></div>
            </form>
            <p class="oc-annonce" role="status" aria-live="polite"></p>`;
    }

    /* ----- Les tampons d'observation (24 nov. 2026) ----- */

    /** La porte vers les réglages des tampons : là dès que la fenêtre des tampons existe, avec ou sans catégorie cochée. */
    function _porteReglagesHTML() {
        const outils = window.travauxOutils;
        if (!outils || typeof outils.ouvrirEditionRetroObservations !== 'function') return '';
        return `<button type="button" class="btn btn-neutre btn-mini" data-oc="reglages">${esc(MOTS.reglerTampons)}</button>`;
    }

    /** Un tampon à toucher : son image si le poste l'a, sinon son emoji, sinon ses premières lettres ; son nom est lu. */
    function _tamponHTML(t) {
        const outils = window.travauxOutils;
        const image = (outils && typeof outils.imageDuTampon === 'function') ? outils.imageDuTampon(t.id) : null;
        const dessin = image ? `<img class="oc-tampon-image${image.emoji ? ' oc-tampon-image--emoji' : ''}" src="${esc(image.src)}" alt="">`
            : `<span class="oc-tampon-lettres" aria-hidden="true">${esc(t.emoji || String(t.nom || '?').slice(0, 2))}</span>`;
        return `<button type="button" class="oc-tampon" data-oc="tampon" data-tampon="${esc(t.id)}" aria-pressed="${_etat.retenus.has(t.id)}"`
            + ` aria-label="${esc(t.nom)}" title="${esc(t.nom)}">${dessin}<span class="oc-tampon-coche" aria-hidden="true">✓</span></button>`;
    }

    function _nomsRetenus() { return tamponsRetenus(_etat.tampons, _etat.retenus).map(t => t.nom); }

    /** La rangée du haut : l'étiquette, les noms des tampons retenus (lisibles sans survol), puis les tampons sans critère de la cible. */
    function _tamponsBlocHTML(sousLaCible) {
        if (!_etat.tampons.length) return '';
        const rangee = sousLaCible.length ? `<div class="oc-tampons" role="group" aria-labelledby="oc-tampons-titre">${sousLaCible.map(_tamponHTML).join('')}</div>` : '';
        return `<section class="oc-section oc-tampons-bloc"><p class="oc-tampons-tete"><span class="tc-champ-nom" id="oc-tampons-titre">${esc(MOTS.tampons)}</span>`
            + `<span class="oc-tampons-retenus">${esc(MOTS.tamponsRetenus(_nomsRetenus()))}</span></p>${rangee}</section>`;
    }

    /** Sur la rangée d'un critère : les tampons qui le déclarent. Une autre classe que celle des critères. */
    function _tamponsDuCritereHTML(k, tampons) {
        if (!tampons || !tampons.length) return '';
        return `<span class="oc-tampons oc-tampons--critere" role="group" aria-label="${esc(MOTS.tamponsDuCritere(k.texte))}">${tampons.map(_tamponHTML).join('')}</span>`;
    }

    /**
     * LE CORPS DE L'ÉCRAN EN MODE « CRITÈRES » (15 déc. 2026) : les tampons qui déclarent ce critère d'abord, les autres
     * ensuite (deux rangées quand il y a des deux), puis la phrase qui dit quoi faire. Aucune coche, aucun niveau.
     */
    function _corpsCriteresHTML(critere) {
        const M = MOTS.criteres;
        if (!_etat.tampons.length) return `<p class="tc-aide oc-aide-critere">${esc(M.aideSansTampon)}</p>`;
        const cleDe = (typeof window.cleCritere === 'function') ? window.cleCritere : null;
        const places = I().tamponsDuCritereDAbord(_etat.tampons, critere.id, cleDe);
        const rangee = (tampons, nom, id) => (tampons.length
            ? `<div class="oc-tampons" role="group" ${id ? `aria-labelledby="${id}"` : `aria-label="${esc(nom)}"`}>${tampons.map(_tamponHTML).join('')}</div>` : '');
        const deux = places.duCritere.length > 0 && places.autres.length > 0;
        const rangees = deux
            ? rangee(places.duCritere, MOTS.tamponsDuCritere(critere.etiquette), null)
                + `<p class="oc-tampons-suite tc-champ-nom">${esc(M.autresTampons)}</p>` + rangee(places.autres, M.autresTampons, null)
            : rangee(places.duCritere.concat(places.autres), '', 'oc-tampons-titre');
        return `<section class="oc-section oc-tampons-bloc"><p class="oc-tampons-tete"><span class="tc-champ-nom" id="oc-tampons-titre">`
            + `${esc(deux ? MOTS.tamponsDuCritere(critere.etiquette) : MOTS.tampons)}</span>`
            + `<span class="oc-tampons-retenus">${esc(MOTS.tamponsRetenus(_nomsRetenus()))}</span></p>${rangees}</section>`
            + `<p class="tc-aide oc-aide-critere">${esc(M.aide)}</p>`;
    }

    /** Toucher un tampon : retenu, ou relâché. Rien d'autre ne change (aucune coche), et la fenêtre n'est pas redessinée. */
    function _basculerTampon(bouton) {
        const id = String(bouton.dataset.tampon);
        const tampon = _etat.tampons.find(t => t.id === id);
        if (!tampon) return;
        const retenu = !_etat.retenus.has(id);
        if (retenu) _etat.retenus.add(id); else _etat.retenus.delete(id);
        bouton.setAttribute('aria-pressed', String(retenu));
        const noms = _etat.overlay.querySelector('.oc-tampons-retenus');
        if (noms) noms.textContent = MOTS.tamponsRetenus(_nomsRetenus());
        const zone = _etat.overlay.querySelector('.oc-annonce');
        const eleve = _defile()[_etat.index];
        if (zone) zone.textContent = retenu ? MOTS.tamponRetenu(tampon.nom, nomEleve(eleve)) : MOTS.tamponRelache(tampon.nom);
        _alerte([]);
    }

    /** Ouvre les réglages des tampons par-dessus l'écran (aucune copie requise) ; à leur fermeture, relit les tampons. */
    function _ouvrirReglages() {
        const outils = window.travauxOutils;
        if (!outils || typeof outils.ouvrirEditionRetroObservations !== 'function') return;
        outils.ouvrirEditionRetroObservations();
        if (!document.getElementById(FENETRE_TAMPONS) || typeof MutationObserver !== 'function') return;
        const veille = new MutationObserver(() => {
            if (document.getElementById(FENETRE_TAMPONS)) return;
            veille.disconnect();
            if (_etat) _relireTampons();
        });
        veille.observe(document.body, { childList: true });
    }

    /** Les tampons relus après un passage aux réglages ; ce qui était en cours (coches, texte, tampons encore offerts) est gardé. */
    function _relireTampons() {
        const bloc = _etat.overlay.querySelector('[data-oc-bloc]');
        const enCours = bloc ? { reponses: T().lireCoches(bloc), note: bloc.querySelector('.oc-note').value } : null;
        _etat.tampons = tamponsOfferts();
        const offerts = new Set(_etat.tampons.map(t => t.id));
        _etat.retenus = new Set([..._etat.retenus].filter(id => offerts.has(id)));
        _dessiner(_etat.etape === 'observer' ? MOTS.tamponsRelus : null, '[data-oc="reglages"]');
        const neuf = _etat.overlay.querySelector('[data-oc-bloc]');
        if (!enCours || !neuf) return;
        neuf.querySelector('.oc-note').value = enCours.note;
        neuf.querySelectorAll('.tc-critere').forEach(li => {
            if (!Object.prototype.hasOwnProperty.call(enCours.reponses, li.dataset.critere)) return;
            const coche = li.querySelector(`.tc-coche[data-valeur="${enCours.reponses[li.dataset.critere] ? 'oui' : 'non'}"]`);
            if (coche) coche.setAttribute('aria-pressed', 'true');
        });
    }

    /** Redessine la fenêtre ; garde l'annonce et place la pastille courante en vue. */
    function _dessiner(annonce, focus) {
        const contenu = _etat.overlay.querySelector('.oc-fenetre');
        contenu.classList.toggle('oc-fenetre--tampons', _etat.etape === 'observer' && _etat.tampons.length > 0);
        // security-ok : tout texte des données passe par `esc` (echapperHtml) dans les gabarits.
        contenu.innerHTML = _etat.etape === 'choix' ? _choixHTML() : _observerHTML();
        const zone = contenu.querySelector('.oc-annonce');
        if (zone && annonce) zone.textContent = annonce;
        const courante = contenu.querySelector('.oc-pastille[aria-current="true"]');
        if (courante && typeof courante.scrollIntoView === 'function') courante.scrollIntoView({ block: 'nearest', inline: 'center' });
        const cible = focus ? contenu.querySelector(focus) : null;
        if (cible) cible.focus();
    }

    function _alerte(motifs) {
        const zone = _etat.overlay.querySelector('.tc-alerte');
        if (!zone) return;
        zone.textContent = (motifs || []).join(' ');
        zone.classList.toggle('u-hide', !(motifs && motifs.length));
    }

    /* ============================== Les gestes ============================== */

    function _lireAbsents(ctx, date) {
        if (ctx.mode === MODE_SERVICE) return new Set();   // un service n'a pas de feuille de présences : rien n'est dit
        const presences = (typeof obtenirDonneesSelonMode === 'function') ? (obtenirDonneesSelonMode('presences') || []) : [];
        const coursId = (typeof obtenirCoursActifId === 'function') ? obtenirCoursActifId() : null;
        return absentsDuJour(ctx.etudiants, presences, date, coursId);
    }

    /**
     * Ouvre l'écran d'observation sur le contexte du tableau des cibles (`TableauCibles.completerContexte`).
     * @returns {HTMLElement|null} la fenêtre
     */
    function ouvrir(ctx, retour) {
        if (!ctx || ctx.vide || !ctx.ensemble || !(ctx.cibles || []).length || !(ctx.etudiants || []).length) return null;
        // Mode « service » : sans le magasin du service, l'écriture irait au trimestre. L'écran ne s'ouvre pas.
        if (ctx.mode === MODE_SERVICE && !I().estUnMagasin(ctx.magasin)) return null;
        fermer();
        if (T() && typeof T().fermer === 'function') T().fermer();
        const date = I().dateDuJour();
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay actif tc-overlay oc-overlay';
        overlay.setAttribute('role', 'presentation');
        // security-ok : contenu dessiné par `_dessiner`, dont les gabarits échappent tout texte.
        overlay.innerHTML = '<div class="modal-contenu tc-fenetre oc-fenetre" role="dialog" aria-modal="true" aria-labelledby="oc-titre"></div>';
        overlay.addEventListener('click', _surClic);
        overlay.addEventListener('submit', (e) => e.preventDefault());
        document.body.appendChild(overlay);
        document.addEventListener('keydown', _surTouche, true);
        _etat = { overlay, ctx, etape: 'choix', cibleId: ctx.cibles.length === 1 ? ctx.cibles[0].id : null, groupeEntier: true,
            gardes: new Set(), index: 0, origine: I().ORIGINES.OBSERVATION, date, absents: _lireAbsents(ctx, date), retour, ecrit: false,
            tampons: tamponsOfferts(), retenus: new Set() };
        _dessiner(null, '.oc-tuile');
        return overlay;
    }

    function fermer() {
        if (!_etat) return;
        const { overlay, retour, ecrit } = _etat;
        document.removeEventListener('keydown', _surTouche, true);
        if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        const { ctx } = _etat;
        _etat = null;
        // Le tableau des cibles derrière : ses comptes ont changé. En mode « critères », aucun tableau des cibles n'est derrière.
        // En mode « service », c'est la vue du service qui est derrière : elle se redessine elle-même.
        if (ctx.mode === MODE_SERVICE) { if (typeof ctx.apresFermeture === 'function') ctx.apresFermeture(!!ecrit); }
        else if (ecrit && ctx.mode !== MODE_CRITERES && T() && typeof T().rerendre === 'function') T().rerendre(null);
        if (retour && document.contains(retour)) retour.focus();
    }

    /**
     * La date des observations de l'écran ouvert, à la place de celle du jour (23 nov. 2026, le parcours « Suivre ton
     * groupe par cibles » : l'observation de son exemple porte la date de son histoire, une séance de la démo). Les
     * absent·es et « vu aujourd'hui » suivent cette date. Refusée : l'écran fermé, une date qui n'en est pas une.
     * @param {string} date - AAAA-MM-JJ
     * @returns {boolean} true si la date est posée
     */
    function dater(date) {
        if (!_etat || !/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return false;
        _etat.date = String(date);
        _etat.absents = _lireAbsents(_etat.ctx, _etat.date);
        _dessiner(null, null);
        return true;
    }

    function _surTouche(e) {
        if (e.key !== 'Escape' || !_etat) return;
        if (document.getElementById('overlay-ui-dialogue')) return;
        if (document.getElementById(FENETRE_TAMPONS)) return;   // les réglages des tampons sont ouverts par-dessus : Échap ne ferme pas l'écran dessous
        e.preventDefault();
        fermer();
    }

    function _commencer() {
        const motifs = [];
        if (!_etat.cibleId) motifs.push(_mot('choisisCible'));
        if (_defile().length === 0) motifs.push(_mot('choisisQuelquun'));
        if (motifs.length) { _alerte(motifs); return false; }
        _etat.etape = 'observer';
        _etat.index = 0;
        _etat.retenus = new Set();
        _dessiner(null, '#oc-nom');
        return true;
    }

    function _aller(index, annonce) {
        _etat.index = Math.max(0, index);
        _etat.retenus = new Set();   // passer à quelqu'un d'autre repart à vide
        _dessiner(annonce, _etat.index >= _defile().length ? '#oc-fin-titre' : '#oc-nom');
    }

    async function _inscrire() {
        const bloc = _etat.overlay.querySelector('[data-oc-bloc]');
        const eleve = _defile()[_etat.index];
        if (!bloc || !eleve) return false;
        const saisie = saisieObservation({ da: eleve.da, ensembleId: _etat.ctx.ensemble.id, cible: _cible(), date: _etat.date,
            origine: _etat.origine, noteBreve: bloc.querySelector('.oc-note').value, reponses: T().lireCoches(bloc), mode: _etat.ctx.mode,
            tampons: tamponsRetenus(_etat.tampons, _etat.retenus) });
        const motifs = motifsObservation(saisie, _etat.tampons.length > 0, _etat.ctx.mode);
        _alerte(motifs);
        if (motifs.length) return false;
        // Mode « service » (17 déc. 2026) : le magasin du service, sans séance ; sinon le trimestre, comme toujours.
        const magasin = (_etat.ctx.mode === MODE_SERVICE) ? _etat.ctx.magasin : undefined;
        const r = await I().inscrire([saisie], { geste: 'Inscrire une observation', magasin });
        if (!r.ok || !_etat) return false;
        _etat.ctx.inscriptions = I().ajouter(_etat.ctx.inscriptions, r.entrees);   // « vu aujourd'hui » sans relire le stock
        _etat.ecrit = true;
        window.mesurerGeste?.('Observation notée');
        _aller(_etat.index + 1, MOTS.inscrit(nomEleve(eleve)));
        return true;
    }

    function _garder(da) {
        if (_etat.gardes.has(da)) _etat.gardes.delete(da); else _etat.gardes.add(da);
        _dessiner(null, `.oc-nom-choix[data-da="${CSS.escape(da)}"]`);
    }

    function _choisirOrigine(valeur) {
        const C = I().ORIGINES;
        _etat.origine = valeur === C.CONVERSATION ? C.CONVERSATION : C.OBSERVATION;
        _rafraichirOrigine();
    }

    /** Les gestes de la fenêtre, par la valeur de `data-oc`. */
    const GESTES = {
        fermer: () => fermer(),
        cible: (g) => { _etat.cibleId = g.dataset.cible; _dessiner(null, `.oc-tuile[data-cible="${CSS.escape(_etat.cibleId)}"]`); },
        'groupe-entier': () => { _etat.groupeEntier = true; _dessiner(null, '[data-oc="groupe-entier"]'); },
        quelques: () => { _etat.groupeEntier = false; _dessiner(null, '[data-oc="quelques"]'); },
        garder: (g) => _garder(String(g.dataset.da)),
        commencer: () => _commencer(),
        changer: () => { _etat.etape = 'choix'; _dessiner(null, '.oc-tuile[aria-pressed="true"]'); },
        origine: (g) => _choisirOrigine(g.dataset.valeur),
        aller: (g) => _aller(Number(g.dataset.index) || 0),
        passer: () => _aller(_etat.index + 1),
        recommencer: () => _aller(0),
        tampon: (g) => _basculerTampon(g),
        reglages: () => _ouvrirReglages(),
        inscrire: () => _inscrire()
    };

    function _surClic(e) {
        if (!_etat) return;
        if (e.target === _etat.overlay) { fermer(); return; }
        const geste = e.target.closest('[data-oc], [data-tc="coche"]');
        if (!geste) return;
        if (geste.dataset.tc === 'coche') { T().basculerCoche(geste); _alerte([]); return; }
        const faire = Object.prototype.hasOwnProperty.call(GESTES, geste.dataset.oc) ? GESTES[geste.dataset.oc] : null;
        if (faire) faire(geste);
    }

    /** La bascule de l'origine sans redessiner le formulaire (les coches en cours restent). */
    function _rafraichirOrigine() {
        const zone = _etat.overlay.querySelector('.oc-origine');
        if (!zone) return;
        const tmp = document.createElement('div');
        // security-ok : `_origineHTML` n'écrit que des mots de l'écran, échappés.
        tmp.innerHTML = _origineHTML();
        zone.replaceWith(tmp.firstElementChild);
        const presse = _etat.overlay.querySelector('.oc-origine [aria-pressed="true"]');
        if (presse) presse.focus();
    }

    window.ObservationCibles = {
        MOTS,
        ouvrir,
        fermer,
        dater,
        quiDefile,
        etatDuCarrousel,
        absentsDuJour,
        saisieObservation,
        motifsObservation,
        tamponsOfferts,
        tamponsRetenus
    };
})();
