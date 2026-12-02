/**
 * LA VUE D'ORTHOPÉDAGOGIE : lot 1 (2 déc. 2026)
 *
 * Une personne seule y ouvre le dossier d'un·e élève, inscrit une séance, pose un niveau ou une remarque sur un
 * processus, et relit le dossier. AUCUNE NOTE, nulle part.
 *
 * ELLE REÇOIT SON HÔTE, comme le tableau de notation : `afficherDans(hote, requetes)`. Elle ne connaît ni la navigation,
 * ni le contexte actif, ni la liste du trimestre : tout ce qu'elle demande passe par `requetes`, que l'hôte fournit
 * (js/orthopedagogie/hote-orthopedagogie.js) :
 *   requetes.service()        → { coursId, nom, eleves: [{ da, nom, prenom }] } ou null
 *   requetes.anonyme()        → vrai quand l'écran ne doit dire aucun nom
 *   requetes.versVueEtendue() → la personne demande la vue étendue
 * Elle n'écrit que par `DossiersService` (js/orthopedagogie/dossiers-service.js), seul écrivain du magasin.
 *
 * Mots de l'écran : PROPOSÉS, numérotés dans plans de travail/TEXTES-2026-12-02-ortho-lot-1.md (le numéro est en
 * commentaire à droite de chaque texte). Tutoiement ; seul·e l'intervenant·e les lit.
 * Sécurité : tout texte de l'intervenant·e passe par `esc` ; aucun gestionnaire en ligne (`data-action`).
 */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        ongletDossiers: 'Dossiers',                                                                  // T1
        ongletReglages: 'Processus et échelle',                                                      // T2
        introDossiers: 'Un dossier par élève. Tu y inscris tes séances et tu y suis chaque processus.',   // T3
        aucunEleve: 'Ce service n\'a encore aucun·e élève. Ajoute-les dans la vue étendue, sous Cadre.',  // T4
        titreOuverts: 'Dossiers ouverts',                                                            // T5
        titreSansDossier: 'Élèves sans dossier',                                                     // T6
        ouvrirDossier: 'Ouvrir le dossier',                                                          // T7
        relire: 'Relire le dossier',                                                                 // T8
        compteSeances: (n) => (n === 0 ? 'Aucune séance' : n === 1 ? '1 séance' : `${n} séances`),   // T9
        retour: 'Tous les dossiers',                                                                 // T10
        dossierOuvertLe: (date) => `Dossier ouvert le ${date}.`,                                     // T11
        episodeEnCours: (date) => `Épisode de service en cours depuis le ${date}.`,                  // T12
        episodeAucun: 'Aucun épisode de service en cours.',                                          // T13
        inscrireSeance: 'Inscrire une séance',                                                       // T14
        inscrireObservation: 'Inscrire une observation',                                             // T15
        titreProcessus: 'Processus',                                                                 // T16
        aucunProcessus: 'Aucun processus pour l\'instant. Ajoute-les sous « Processus et échelle ».',   // T17
        dernierNiveau: 'Dernier niveau inscrit',                                                     // T18
        aucunNiveau: 'Aucun niveau inscrit',                                                         // T19
        le: (date) => `le ${date}`,                                                                  // T20
        traces: (n) => (n === 1 ? '1 trace' : `${n} traces`),                                        // T21
        remarque: 'Remarque',                                                                        // T22
        annulee: 'Annulée',                                                                          // T23
        annuler: 'Annuler',                                                                          // T24
        confirmerAnnulation: 'Confirmer l\'annulation',                                              // T25
        garder: 'Garder',                                                                            // T26
        titreJournal: 'Séances et observations',                                                     // T27
        journalVide: 'Rien d\'inscrit pour l\'instant.',                                             // T28
        seanceDu: (date) => `Séance du ${date}`,                                                     // T29
        observationSansSeance: (date) => `Observation du ${date}, sans séance`,                      // T30
        observerDansSeance: 'Inscrire une observation dans cette séance',                            // T31
        aucuneObservationSeance: 'Aucune observation dans cette séance.',                            // T32
        // Le formulaire de la séance
        titreSeance: 'Nouvelle séance',                                                              // T33
        champDate: 'Date',                                                                           // T34
        champDescription: 'Ce qui s\'est fait',                                                      // T35
        aideDescription: 'Quelques mots suffisent.',                                                 // T36
        boutonSeance: 'Inscrire la séance',                                                          // T37
        fermer: 'Fermer sans inscrire',                                                              // T38
        // Le formulaire de l'observation
        titreObservation: 'Nouvelle observation',                                                    // T39
        dansLaSeance: (date) => `Dans la séance du ${date}.`,                                        // T40
        sansSeance: 'Sans séance. Elle paraîtra à sa date dans le dossier.',                         // T41
        champProcessus: 'Processus',                                                                 // T42
        choisirProcessus: 'Choisis un processus',                                                    // T43
        champNiveau: 'Niveau',                                                                       // T44
        sansNiveau: 'Aucun niveau, une simple remarque',                                             // T45
        champCriteres: 'Critères observés',                                                          // T46
        champRemarque: 'Remarque',                                                                   // T47
        boutonObservation: 'Inscrire l\'observation',                                                // T48
        // Processus et échelle
        introProcessus: 'Un processus est ce que tu suis d\'une séance à l\'autre. Ses critères sont facultatifs.',   // T49
        ajouterProcessus: 'Ajouter un processus',                                                    // T50
        modifier: 'Modifier',                                                                        // T51
        champNomProcessus: 'Nom du processus',                                                       // T52
        champCriteresProcessus: 'Critères, un par ligne (facultatif)',                               // T53
        boutonProcessus: 'Enregistrer le processus',                                                 // T54
        compteCriteres: (n) => (n === 0 ? 'Sans critère' : n === 1 ? '1 critère' : `${n} critères`),   // T55
        titreEchelle: 'Échelle du service',                                                          // T56
        introEchelle: 'Une seule échelle pour tout le service. Donne à chaque niveau un code et un nom, du plus bas au plus haut. Aucun niveau ne devient une note.',   // T57
        echelleProposee: 'Voici une échelle de départ. Change-la à ta guise, puis enregistre-la.',   // T58
        champCode: 'Code',                                                                           // T59
        champNom: 'Nom',                                                                             // T60
        niveauRang: (n) => `Niveau ${n}`,                                                            // T61
        ajouterNiveau: 'Ajouter un niveau',                                                          // T62
        retirer: 'Retirer',                                                                          // T63
        boutonEchelle: 'Enregistrer l\'échelle',                                                     // T64
        // Ce que l'écran répond
        faitDossier: 'Dossier ouvert.',                                                              // T65
        faitSeance: 'Séance inscrite.',                                                              // T66
        faitObservation: 'Observation inscrite.',                                                    // T67
        faitAnnulation: 'Observation annulée. Elle reste au dossier, barrée.',                       // T68
        faitProcessus: 'Processus enregistré.',                                                      // T69
        faitEchelle: 'Échelle enregistrée.',                                                         // T70
        echec: 'Rien n\'a été enregistré. Réessaie.',                                                // T71
        sansService: 'Aucun service n\'est actif.',                                                  // T72
        pseudonyme: (n) => `Dossier ${n}`,                                                           // T73
        sansNom: 'Élève sans nom',                                                                   // T74
        vueEtendue: 'Vue étendue',                                                                   // T75
        daLibelle: 'DA'                                                                              // T76
    });

    let _hote = null;
    let _requetes = null;
    let _ecran = 'dossiers';        // 'dossiers' | 'dossier' | 'reglages'
    let _dossierId = null;
    let _formulaire = null;         // null | { type: 'seance' | 'observation' | 'processus', … le brouillon }
    let _echelleBrouillon = null;   // les lignes de l'échelle en cours de saisie, ou null (celles du service)
    let _annulation = null;         // l'observation dont on a demandé l'annulation : elle se fait au second geste
    let _message = null;            // { type: 'succes' | 'erreur', texte }
    let _focus = null;              // l'id à qui rendre le focus après le rendu

    const DS = () => window.DossiersService;

    function esc(t) {
        return (typeof window.echapperHtml === 'function') ? window.echapperHtml(t) : String(t == null ? '' : t)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /* ------------------------------------------------------------------ Lire */

    function _service() { return (_requetes && typeof _requetes.service === 'function') ? _requetes.service() : null; }
    function _anonyme() { return !!(_requetes && typeof _requetes.anonyme === 'function' && _requetes.anonyme()); }

    /** « 2 décembre 2026 », par la seule source des dates en lettres (js/date-en-lettres.js) ; illisible : telle quelle. */
    function dateEnMots(iso) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso == null ? '' : iso));
        if (!m || typeof window.dateEnLettres !== 'function') return String(iso == null ? '' : iso);
        return window.dateEnLettres(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) || String(iso);
    }

    /** Le nom d'un dossier à l'écran ; en anonymisation, son rang parmi les dossiers du service. */
    function nomDuDossier(dossier, rang) {
        if (_anonyme()) return MOTS.pseudonyme(rang);
        const nom = [dossier.prenom, dossier.nom].map(x => String(x || '').trim()).filter(Boolean).join(' ');
        return nom || MOTS.sansNom;
    }

    /** Les élèves du service qui n'ont pas de dossier (par DA ; sans DA, par nom et prénom). */
    function elevesSansDossier(eleves, dossiers) {
        const das = new Set(dossiers.map(d => String(d.da || '')).filter(Boolean));
        const noms = new Set(dossiers.map(d => (String(d.nom || '') + '|' + String(d.prenom || '')).toLocaleLowerCase('fr')));
        return (Array.isArray(eleves) ? eleves : []).filter(e => e && (String(e.da || '') !== ''
            ? !das.has(String(e.da)) : !noms.has((String(e.nom || '') + '|' + String(e.prenom || '')).toLocaleLowerCase('fr'))));
    }

    /* ------------------------------------------------------------------ Le rendu */

    function _messageHTML() {
        if (!_message) return '<div class="ortho-annonce" role="status" aria-live="polite"></div>';
        const classe = _message.type === 'erreur' ? 'ortho-erreur' : 'ortho-succes';
        return `<div class="ortho-annonce" role="status" aria-live="polite"><p class="${classe}">${esc(_message.texte)}</p></div>`;
    }

    function _ongletsHTML() {
        const onglet = (ecran, mot) => `<button type="button" class="ortho-onglet${(_ecran === ecran || (ecran === 'dossiers' && _ecran === 'dossier')) ? ' actif' : ''}"
            data-action="VueOrthopedagogie.aller" data-param="${ecran}"${_ecran === ecran ? ' aria-current="page"' : ''}>${esc(mot)}</button>`;
        return `<nav class="ortho-onglets" aria-label="${esc(MOTS.ongletDossiers)}">${onglet('dossiers', MOTS.ongletDossiers)}${onglet('reglages', MOTS.ongletReglages)}
            <button type="button" class="ortho-onglet ortho-onglet-etendue" data-action="VueOrthopedagogie.versVueEtendue">${esc(MOTS.vueEtendue)}</button></nav>`;
    }

    function _enteteHTML(service) {
        return `<header class="ortho-entete"><h2 class="ortho-titre" id="ortho-titre" tabindex="-1">${esc(service.nom)}</h2>${_ongletsHTML()}</header>`;
    }

    /* ---------- L'écran des dossiers ---------- */

    function _ecranDossiersHTML(service, range) {
        const dossiers = range.dossiers;
        const sans = elevesSansDossier(service.eleves, dossiers);
        const anonyme = _anonyme();
        const ouverts = dossiers.map((d, i) => {
            const n = DS().seancesDuDossier(d).length;
            return `<li class="ortho-ligne">
                <span class="ortho-ligne-nom">${esc(nomDuDossier(d, i + 1))}</span>
                <span class="ortho-ligne-detail">${esc(MOTS.compteSeances(n))}</span>
                <button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.relire" data-param="${esc(d.id)}">${esc(MOTS.relire)}</button>
            </li>`;
        }).join('');
        const aOuvrir = sans.map((e, i) => {
            const nom = anonyme ? MOTS.pseudonyme(dossiers.length + i + 1) : ([e.prenom, e.nom].map(x => String(x || '').trim()).filter(Boolean).join(' ') || MOTS.sansNom);
            return `<li class="ortho-ligne">
                <span class="ortho-ligne-nom">${esc(nom)}</span>
                <button type="button" class="btn" data-action="VueOrthopedagogie.ouvrirDossier" data-param="e${i}">${esc(MOTS.ouvrirDossier)}</button>
            </li>`;
        }).join('');
        if (!dossiers.length && !sans.length) return `<p class="ortho-intro">${esc(MOTS.introDossiers)}</p><p class="ortho-vide">${esc(MOTS.aucunEleve)}</p>`;
        return `<p class="ortho-intro">${esc(MOTS.introDossiers)}</p>
            ${dossiers.length ? `<section class="ortho-bloc" aria-labelledby="ortho-t-ouverts"><h3 id="ortho-t-ouverts" class="ortho-sous-titre">${esc(MOTS.titreOuverts)}</h3><ul class="ortho-liste" id="ortho-dossiers-ouverts">${ouverts}</ul></section>` : ''}
            ${sans.length ? `<section class="ortho-bloc" aria-labelledby="ortho-t-sans"><h3 id="ortho-t-sans" class="ortho-sous-titre">${esc(MOTS.titreSansDossier)}</h3><ul class="ortho-liste" id="ortho-eleves-sans-dossier">${aOuvrir}</ul></section>` : ''}`;
    }

    /* ---------- L'écran d'un dossier ---------- */

    /** Ce qu'on peut faire d'une trace : rien si elle est annulée (le mot le dit), « Annuler », puis le second geste. */
    function _gesteDeTraceHTML(id, annulee, annulable) {
        if (annulee) return `<span class="ortho-etiquette-annulee">${esc(MOTS.annulee)}</span>`;
        if (_annulation === id) {
            return `<span class="ortho-trace-gestes"><button type="button" class="btn btn-secondaire" id="ortho-confirmer-${esc(id)}" data-action="VueOrthopedagogie.confirmerAnnulation" data-param="${esc(id)}">${esc(MOTS.confirmerAnnulation)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.garder">${esc(MOTS.garder)}</button></span>`;
        }
        return annulable ? `<span class="ortho-trace-gestes"><button type="button" class="ortho-lien" data-action="VueOrthopedagogie.demanderAnnulation" data-param="${esc(id)}">${esc(MOTS.annuler)}</button></span>` : '';
    }

    /** Une trace : sa date, son niveau ou « Remarque », ses critères respectés, sa remarque ; annulée, elle est barrée. */
    function _traceHTML(t, echelle, options) {
        const o = options || {};
        const i = t.inscription;
        const IC = window.InscriptionsCibles;
        const niveau = IC.lireNiveau(i.niveau);
        const annulee = !!t.annulation;
        const respectes = (i.criteres || []).filter(k => k && k.respecte === true).map(k => `<li>${esc(k.texte)}</li>`).join('');
        const ou = (o.avecProcessus && t.cible) ? `<span class="ortho-trace-processus">${esc(t.cible.etiquette)}</span>` : '';
        const quand = o.sansDate ? '' : `<span class="ortho-trace-date">${esc(dateEnMots(i.date))}</span>`;
        const seance = (o.avecSeance && t.seance) ? `<span class="ortho-trace-seance">${esc(MOTS.seanceDu(dateEnMots(t.seance.date)))}</span>` : '';
        const geste = _gesteDeTraceHTML(i.id, annulee, o.annulable);
        return `<li class="ortho-trace${annulee ? ' ortho-trace-annulee' : ''}" data-observation="${esc(i.id)}">
            <div class="ortho-trace-tete">${quand}${ou}
                <span class="ortho-niveau${niveau === null ? ' ortho-niveau-remarque' : ''}">${esc(niveau === null ? MOTS.remarque : DS().nomDuNiveau(echelle, niveau))}</span>${seance}${geste}</div>
            ${i.noteBreve ? `<p class="ortho-trace-texte">${esc(i.noteBreve)}</p>` : ''}
            ${respectes ? `<ul class="ortho-trace-criteres">${respectes}</ul>` : ''}
        </li>`;
    }

    function _processusHTML(lu) {
        if (!lu.processus.length) return `<p class="ortho-vide">${esc(MOTS.aucunProcessus)}</p>`;
        return '<ul class="ortho-processus" id="ortho-processus">' + lu.processus.map(p => {
            const etat = p.niveau
                ? `<span class="ortho-niveau" data-ortho="dernier-niveau">${esc(p.niveau.nom || p.niveau.code)}</span> <span class="ortho-ligne-detail">${esc(MOTS.le(dateEnMots(p.dernier.date)))}</span>`
                : `<span class="ortho-niveau ortho-niveau-aucun" data-ortho="dernier-niveau">${esc(MOTS.aucunNiveau)}</span>`;
            const traces = p.traces.length
                ? `<details class="ortho-traces"${p.traces.some(t => t.inscription.id === _annulation) ? ' open' : ''}><summary>${esc(MOTS.traces(p.traces.length))}</summary>
                    <ul class="ortho-liste-traces">${p.traces.map(t => _traceHTML(t, p.echelle, { avecSeance: true })).join('')}</ul></details>` : '';
            return `<li class="ortho-processus-ligne" data-processus="${esc(p.cible.id)}">
                <div class="ortho-processus-tete"><span class="ortho-ligne-nom">${esc(p.cible.etiquette)}</span>
                    <span class="ortho-processus-etat"><span class="ortho-libelle-discret">${esc(MOTS.dernierNiveau)}</span> ${etat}</span></div>
                ${p.motif ? `<p class="ortho-erreur">${esc(p.motif)}</p>` : ''}${traces}
            </li>`;
        }).join('') + '</ul>';
    }

    function _journalHTML(lu, service) {
        if (!lu.journal.length) return `<p class="ortho-vide">${esc(MOTS.journalVide)}</p>`;
        const echelleDe = (o) => DS().echelleDuProcessus(service, o.cible);
        return '<ol class="ortho-journal" id="ortho-journal">' + lu.journal.map(j => {
            if (j.type === 'observation') {
                return `<li class="ortho-journal-entree ortho-journal-observation"><h4 class="ortho-journal-titre">${esc(MOTS.observationSansSeance(dateEnMots(j.date)))}</h4>
                    <ul class="ortho-liste-traces">${_traceHTML(j.observation, echelleDe(j.observation), { avecProcessus: true, sansDate: true, annulable: true })}</ul></li>`;
            }
            const obs = j.observations.length
                ? `<ul class="ortho-liste-traces">${j.observations.map(o => _traceHTML(o, echelleDe(o), { avecProcessus: true, sansDate: true, annulable: true })).join('')}</ul>`
                : `<p class="ortho-vide">${esc(MOTS.aucuneObservationSeance)}</p>`;
            return `<li class="ortho-journal-entree ortho-journal-seance" data-seance="${esc(j.seance.id)}"><h4 class="ortho-journal-titre">${esc(MOTS.seanceDu(dateEnMots(j.date)))}</h4>
                <p class="ortho-seance-description">${esc(j.seance.description)}</p>${obs}
                <div class="ortho-gestes"><button type="button" class="btn" data-action="VueOrthopedagogie.ouvrirObservation" data-param="${esc(j.seance.id)}">${esc(MOTS.observerDansSeance)}</button></div></li>`;
        }).join('') + '</ol>';
    }

    function _formulaireSeanceHTML() {
        const f = _formulaire;
        return `<section class="ortho-bloc ortho-formulaire" id="ortho-form-seance" aria-labelledby="ortho-t-form"><h3 id="ortho-t-form" class="ortho-sous-titre">${esc(MOTS.titreSeance)}</h3>
            <div class="groupe-form"><label for="ortho-seance-date">${esc(MOTS.champDate)}</label>
                <input type="date" id="ortho-seance-date" class="controle-form ortho-champ-date" value="${esc(f.date)}"></div>
            <div class="groupe-form"><label for="ortho-seance-description">${esc(MOTS.champDescription)}</label>
                <textarea id="ortho-seance-description" class="controle-form" rows="4" maxlength="${DS().LONGUEUR_DESCRIPTION}" aria-describedby="ortho-seance-aide">${esc(f.description)}</textarea>
                <p class="ortho-aide" id="ortho-seance-aide">${esc(MOTS.aideDescription)}</p></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.inscrireSeance">${esc(MOTS.boutonSeance)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.fermer)}</button></div></section>`;
    }

    function _formulaireObservationHTML(service, lu) {
        const f = _formulaire;
        const seance = f.seanceId ? (DS().seancesDuDossier(lu.dossier).find(x => x.seance.id === f.seanceId) || {}).seance : null;
        const cibles = lu.processus.map(p => p.cible);
        const cible = cibles.find(c => c.id === f.cibleId) || null;
        const echelle = DS().echelleDuProcessus(service, cible);
        const options = cibles.map(c => `<option value="${esc(c.id)}"${c.id === f.cibleId ? ' selected' : ''}>${esc(c.etiquette)}</option>`).join('');
        const niveaux = ((echelle && echelle.niveaux) || []).map(n => `<option value="${esc(n.code)}"${String(n.code) === String(f.niveau) ? ' selected' : ''}>${esc(n.nom)}</option>`).join('');
        const criteres = (cible && cible.criteres.length) ? `<fieldset class="ortho-criteres"><legend>${esc(MOTS.champCriteres)}</legend>
            ${cible.criteres.map(k => `<label class="ortho-critere"><input type="checkbox" data-ortho-critere="${esc(k.id)}"${f.reponses[k.id] ? ' checked' : ''}> <span>${esc(k.texte)}</span></label>`).join('')}</fieldset>` : '';
        const date = seance ? `<p class="ortho-aide" id="ortho-observation-ou">${esc(MOTS.dansLaSeance(dateEnMots(seance.date)))}</p>`
            : `<p class="ortho-aide" id="ortho-observation-ou">${esc(MOTS.sansSeance)}</p>
               <div class="groupe-form"><label for="ortho-observation-date">${esc(MOTS.champDate)}</label>
                <input type="date" id="ortho-observation-date" class="controle-form ortho-champ-date" value="${esc(f.date)}"></div>`;
        if (!cibles.length) {
            return `<section class="ortho-bloc ortho-formulaire" id="ortho-form-observation"><h3 class="ortho-sous-titre">${esc(MOTS.titreObservation)}</h3>
                <p class="ortho-vide">${esc(MOTS.aucunProcessus)}</p>
                <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.aller" data-param="reglages">${esc(MOTS.ongletReglages)}</button>
                    <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.fermer)}</button></div></section>`;
        }
        return `<section class="ortho-bloc ortho-formulaire" id="ortho-form-observation" aria-labelledby="ortho-t-form"><h3 id="ortho-t-form" class="ortho-sous-titre">${esc(MOTS.titreObservation)}</h3>
            ${date}
            <div class="groupe-form"><label for="ortho-observation-processus">${esc(MOTS.champProcessus)}</label>
                <select id="ortho-observation-processus" class="controle-form" data-on-change="VueOrthopedagogie.choisirProcessus">
                    <option value="">${esc(MOTS.choisirProcessus)}</option>${options}</select></div>
            <div class="groupe-form"><label for="ortho-observation-niveau">${esc(MOTS.champNiveau)}</label>
                <select id="ortho-observation-niveau" class="controle-form"><option value="">${esc(MOTS.sansNiveau)}</option>${niveaux}</select></div>
            ${criteres}
            <div class="groupe-form"><label for="ortho-observation-remarque">${esc(MOTS.champRemarque)}</label>
                <textarea id="ortho-observation-remarque" class="controle-form" rows="3" maxlength="${window.InscriptionsCibles.LONGUEUR_NOTE_BREVE}">${esc(f.noteBreve)}</textarea></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.inscrireObservation">${esc(MOTS.boutonObservation)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.fermer)}</button></div></section>`;
    }

    function _ecranDossierHTML(service, range) {
        const lu = DS().relireDossier(range, _dossierId);
        if (!lu) return `<p class="ortho-erreur">${esc(DS().MOTIFS.DOSSIER_INTROUVABLE)}</p>`;
        const d = lu.dossier;
        const rang = range.dossiers.findIndex(x => x.id === d.id) + 1;
        const episode = DS().episodeOuvert(d);
        const formulaire = !_formulaire ? '' : _formulaire.type === 'seance' ? _formulaireSeanceHTML() : _formulaire.type === 'observation' ? _formulaireObservationHTML(range, lu) : '';
        const gestes = _formulaire ? '' : `<div class="ortho-gestes" id="ortho-gestes-dossier">
            <button type="button" class="btn btn-principal" id="ortho-btn-seance" data-action="VueOrthopedagogie.ouvrirSeance">${esc(MOTS.inscrireSeance)}</button>
            <button type="button" class="btn" id="ortho-btn-observation" data-action="VueOrthopedagogie.ouvrirObservation">${esc(MOTS.inscrireObservation)}</button></div>`;
        return `<p><button type="button" class="ortho-lien" data-action="VueOrthopedagogie.aller" data-param="dossiers">‹ ${esc(MOTS.retour)}</button></p>
            <section class="ortho-bloc ortho-dossier-tete" aria-labelledby="ortho-t-dossier">
                <h3 id="ortho-t-dossier" class="ortho-nom-dossier" tabindex="-1">${esc(nomDuDossier(d, rang))}</h3>
                <p class="ortho-ligne-detail">${(d.da && !_anonyme()) ? esc(MOTS.daLibelle) + ' ' + esc(d.da) + ' · ' : ''}${esc(MOTS.dossierOuvertLe(dateEnMots(d.dateOuverture)))}
                    ${esc(episode ? MOTS.episodeEnCours(dateEnMots(episode.debut)) : MOTS.episodeAucun)}</p>
                ${gestes}
            </section>
            ${formulaire}
            <section class="ortho-bloc" aria-labelledby="ortho-t-processus"><h3 id="ortho-t-processus" class="ortho-sous-titre">${esc(MOTS.titreProcessus)}</h3>${_processusHTML(lu)}</section>
            <section class="ortho-bloc" aria-labelledby="ortho-t-journal"><h3 id="ortho-t-journal" class="ortho-sous-titre">${esc(MOTS.titreJournal)}</h3>${_journalHTML(lu, range)}</section>`;
    }

    /* ---------- L'écran « Processus et échelle » ---------- */

    function _lignesEchelle(range) {
        if (_echelleBrouillon) return _echelleBrouillon;
        const echelle = DS().echelleDuService(range);
        return ((echelle && echelle.niveaux) || []).map(n => ({ code: n.code, nom: n.nom }));
    }

    function _ecranReglagesHTML(service, range) {
        const cibles = DS().processusDe(range);
        const f = (_formulaire && _formulaire.type === 'processus') ? _formulaire : null;
        const liste = cibles.map(c => `<li class="ortho-ligne" data-processus="${esc(c.id)}"><span class="ortho-ligne-nom">${esc(c.etiquette)}</span>
            <span class="ortho-ligne-detail">${esc(MOTS.compteCriteres(c.criteres.length))}</span>
            <button type="button" class="btn" data-action="VueOrthopedagogie.ouvrirProcessus" data-param="${esc(c.id)}">${esc(MOTS.modifier)}</button></li>`).join('');
        const formulaire = f ? `<div class="ortho-formulaire" id="ortho-form-processus">
            <div class="groupe-form"><label for="ortho-processus-nom">${esc(MOTS.champNomProcessus)}</label>
                <input type="text" id="ortho-processus-nom" class="controle-form" maxlength="${DS().LONGUEUR_ETIQUETTE}" value="${esc(f.etiquette)}"></div>
            <div class="groupe-form"><label for="ortho-processus-criteres">${esc(MOTS.champCriteresProcessus)}</label>
                <textarea id="ortho-processus-criteres" class="controle-form" rows="4">${esc(f.criteres)}</textarea></div>
            <div class="ortho-gestes"><button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerProcessus">${esc(MOTS.boutonProcessus)}</button>
                <button type="button" class="btn" data-action="VueOrthopedagogie.fermerFormulaire">${esc(MOTS.fermer)}</button></div></div>`
            : `<div class="ortho-gestes"><button type="button" class="btn btn-principal" id="ortho-btn-processus" data-action="VueOrthopedagogie.ouvrirProcessus">${esc(MOTS.ajouterProcessus)}</button></div>`;
        const lignes = _lignesEchelle(range);
        const echelle = lignes.map((n, i) => `<li class="ortho-niveau-ligne"><span class="ortho-libelle-discret">${esc(MOTS.niveauRang(i + 1))}</span>
            <label class="ortho-niveau-champ ortho-niveau-code"><span>${esc(MOTS.champCode)}</span><input type="text" class="controle-form" data-ortho-code="${i}" maxlength="${DS().LONGUEUR_CODE}" value="${esc(n.code)}"></label>
            <label class="ortho-niveau-champ ortho-niveau-nom"><span>${esc(MOTS.champNom)}</span><input type="text" class="controle-form" data-ortho-nom="${i}" maxlength="${DS().LONGUEUR_NOM_NIVEAU}" value="${esc(n.nom)}"></label>
            <button type="button" class="btn" data-action="VueOrthopedagogie.retirerNiveau" data-param="n${i}">${esc(MOTS.retirer)}</button></li>`).join('');
        return `<section class="ortho-bloc" aria-labelledby="ortho-t-proc"><h3 id="ortho-t-proc" class="ortho-sous-titre">${esc(MOTS.titreProcessus)}</h3>
                <p class="ortho-intro">${esc(MOTS.introProcessus)}</p>
                ${cibles.length ? `<ul class="ortho-liste" id="ortho-liste-processus">${liste}</ul>` : ''}${formulaire}</section>
            <section class="ortho-bloc" aria-labelledby="ortho-t-ech"><h3 id="ortho-t-ech" class="ortho-sous-titre">${esc(MOTS.titreEchelle)}</h3>
                <p class="ortho-intro">${esc(MOTS.introEchelle)}</p>
                ${range.propose ? `<p class="ortho-aide">${esc(MOTS.echelleProposee)}</p>` : ''}
                <ol class="ortho-echelle" id="ortho-echelle">${echelle}</ol>
                <div class="ortho-gestes"><button type="button" class="btn" data-action="VueOrthopedagogie.ajouterNiveau">${esc(MOTS.ajouterNiveau)}</button>
                    <button type="button" class="btn btn-principal" data-action="VueOrthopedagogie.enregistrerEchelle">${esc(MOTS.boutonEchelle)}</button></div></section>`;
    }

    /** Le HTML de la vue pour un service lu (`requetes.service()`), ou le mot « aucun service ». */
    function construireHTML() {
        const service = _service();
        if (!service || !service.coursId) return `<div class="ortho-page"><p class="ortho-vide">${esc(MOTS.sansService)}</p></div>`;
        const range = DS().lireService(service.coursId);
        if (_ecran === 'dossier' && !range.dossiers.some(d => d.id === _dossierId)) { _ecran = 'dossiers'; _dossierId = null; _formulaire = null; }
        const corps = _ecran === 'dossier' ? _ecranDossierHTML(service, range) : _ecran === 'reglages' ? _ecranReglagesHTML(service, range) : _ecranDossiersHTML(service, range);
        return `<div class="ortho-page" data-ortho-ecran="${esc(_ecran)}">${_enteteHTML(service)}${_messageHTML()}${corps}</div>`;
    }

    function rendre() {
        if (!_hote) return;
        _hote.innerHTML = construireHTML();   // security-ok: `construireHTML` échappe tout texte de l'intervenant·e (`esc`)
        const cible = _focus ? _hote.querySelector('#' + (window.CSS && CSS.escape ? CSS.escape(_focus) : _focus)) : null;
        _focus = null;
        if (cible && typeof cible.focus === 'function') cible.focus({ preventScroll: false });
    }

    /* ------------------------------------------------------------------ Les gestes */

    function _dire(type, texte) { _message = { type, texte }; }
    function _coursId() { const s = _service(); return s ? s.coursId : null; }
    function _valeur(id) { const el = _hote && _hote.querySelector('#' + id); return el ? el.value : ''; }

    /** Le résultat d'une écriture : son motif s'il y en a un, sinon le mot commun de l'échec. */
    function _direRefus(r) { _dire('erreur', (r && r.motif) || MOTS.echec); }

    function aller(ecran) {
        _ecran = ecran === 'reglages' ? 'reglages' : 'dossiers';
        _dossierId = null; _formulaire = null; _annulation = null; _message = null; _echelleBrouillon = null;
        _focus = 'ortho-titre';
        rendre();
        window.scrollTo(0, 0);
    }

    function relire(dossierId) {
        _ecran = 'dossier'; _dossierId = String(dossierId); _formulaire = null; _annulation = null; _message = null;
        _focus = 'ortho-t-dossier';
        rendre();
        window.scrollTo(0, 0);
    }

    async function ouvrirDossier(param) {
        const service = _service();
        if (!service) return;
        const range = DS().lireService(service.coursId);
        const eleve = elevesSansDossier(service.eleves, range.dossiers)[Number(String(param).slice(1))];
        if (!eleve) return;
        const r = await DS().ouvrirDossier(service.coursId, eleve);
        if (!r.ok) { _direRefus(r); rendre(); return; }
        _ecran = 'dossier'; _dossierId = r.dossier.id; _formulaire = null;
        _dire('succes', MOTS.faitDossier);
        _focus = 'ortho-t-dossier';
        rendre();
        window.scrollTo(0, 0);
    }

    function ouvrirSeance() {
        _formulaire = { type: 'seance', date: DS().dateDuJour(), description: '' };
        _message = null; _annulation = null; _focus = 'ortho-seance-description';
        rendre();
    }

    async function inscrireSeance() {
        if (!_formulaire || _formulaire.type !== 'seance') return;
        _formulaire.date = _valeur('ortho-seance-date');
        _formulaire.description = _valeur('ortho-seance-description');
        const r = await DS().inscrireSeance(_coursId(), _dossierId, _formulaire);
        if (!r.ok) { _direRefus(r); _focus = 'ortho-seance-description'; rendre(); return; }
        _formulaire = null;
        _dire('succes', MOTS.faitSeance);
        _focus = 'ortho-t-dossier';
        rendre();
    }

    /** `seanceId` : la séance où l'observation se range ; absent (ou l'élément cliqué) : sans séance. */
    function ouvrirObservation(seanceId) {
        const id = (typeof seanceId === 'string' && seanceId) ? seanceId : null;
        _formulaire = { type: 'observation', seanceId: id, cibleId: '', niveau: '', noteBreve: '', reponses: {}, date: DS().dateDuJour() };
        _message = null; _annulation = null; _focus = 'ortho-observation-processus';
        rendre();
    }

    /** Ce que le formulaire de l'observation porte à l'écran, recopié dans le brouillon. */
    function _lireObservation() {
        const f = _formulaire;
        f.cibleId = _valeur('ortho-observation-processus');
        f.niveau = _valeur('ortho-observation-niveau');
        f.noteBreve = _valeur('ortho-observation-remarque');
        if (!f.seanceId) f.date = _valeur('ortho-observation-date');
        f.reponses = {};
        _hote.querySelectorAll('[data-ortho-critere]').forEach(c => { if (c.checked) f.reponses[c.getAttribute('data-ortho-critere')] = true; });
    }

    /** Le processus change : ses critères se montrent ; ce qui est déjà écrit reste. */
    function choisirProcessus() {
        if (!_formulaire || _formulaire.type !== 'observation') return;
        _lireObservation();
        _formulaire.reponses = {};
        _focus = 'ortho-observation-processus';
        rendre();
    }

    async function inscrireObservation() {
        if (!_formulaire || _formulaire.type !== 'observation') return;
        _lireObservation();
        const f = _formulaire;
        const service = DS().lireService(_coursId());
        const dossier = service.dossiers.find(d => d.id === _dossierId);
        const seance = (f.seanceId && dossier) ? (DS().seancesDuDossier(dossier).find(x => x.seance.id === f.seanceId) || {}).seance : null;
        const r = await DS().inscrireObservation(_coursId(), { dossierId: _dossierId, cibleId: f.cibleId, niveau: f.niveau === '' ? null : f.niveau,
            noteBreve: f.noteBreve, reponses: f.reponses, date: seance ? seance.date : f.date, seanceId: seance ? seance.id : null });
        if (!r.ok) { _direRefus(r); _focus = 'ortho-observation-processus'; rendre(); return; }
        _formulaire = null;
        _dire('succes', MOTS.faitObservation);
        _focus = 'ortho-t-dossier';
        rendre();
    }

    function fermerFormulaire() {
        _formulaire = null; _message = null;
        _focus = _ecran === 'dossier' ? 'ortho-btn-seance' : 'ortho-btn-processus';
        rendre();
    }

    function demanderAnnulation(id) { _annulation = String(id); _message = null; _focus = 'ortho-confirmer-' + String(id); rendre(); }
    function garder() { _annulation = null; rendre(); }

    async function confirmerAnnulation(id) {
        const r = await DS().annulerObservation(_coursId(), String(id));
        _annulation = null;
        if (!r.ok) _direRefus(r); else _dire('succes', MOTS.faitAnnulation);
        _focus = 'ortho-t-dossier';
        rendre();
    }

    /** `id` : le processus à modifier ; absent (ou l'élément cliqué) : un processus neuf. */
    function ouvrirProcessus(id) {
        const range = DS().lireService(_coursId());
        const cible = (typeof id === 'string') ? DS().processusDe(range).find(c => c.id === id) : null;
        _lireEchelle();
        _formulaire = { type: 'processus', id: cible ? cible.id : null, etiquette: cible ? cible.etiquette : '', criteres: cible ? cible.criteres.map(k => k.texte).join('\n') : '' };
        _message = null; _focus = 'ortho-processus-nom';
        rendre();
    }

    async function enregistrerProcessus() {
        if (!_formulaire || _formulaire.type !== 'processus') return;
        _formulaire.etiquette = _valeur('ortho-processus-nom');
        _formulaire.criteres = _valeur('ortho-processus-criteres');
        _lireEchelle();
        const r = await DS().enregistrerProcessus(_coursId(), _formulaire);
        if (!r.ok) { _direRefus(r); _focus = 'ortho-processus-nom'; rendre(); return; }
        _formulaire = null;
        _dire('succes', MOTS.faitProcessus);
        _focus = 'ortho-btn-processus';
        rendre();
    }

    /** Les lignes de l'échelle telles qu'elles sont à l'écran, gardées en brouillon (rien n'est écrit). */
    function _lireEchelle() {
        if (!_hote || _ecran !== 'reglages') return;
        const codes = _hote.querySelectorAll('[data-ortho-code]');
        if (!codes.length) return;
        const lignes = [];
        codes.forEach((c, i) => {
            const nom = _hote.querySelector(`[data-ortho-nom="${i}"]`);
            lignes.push({ code: c.value, nom: nom ? nom.value : '' });
        });
        const range = DS().lireService(_coursId());
        const rangees = ((DS().echelleDuService(range) || {}).niveaux || []).map(n => ({ code: n.code, nom: n.nom }));
        if (_echelleBrouillon || JSON.stringify(lignes) !== JSON.stringify(rangees)) _echelleBrouillon = lignes;
    }

    function ajouterNiveau() {
        _lireEchelle();
        const lignes = _lignesEchelle(DS().lireService(_coursId())).slice();
        lignes.push({ code: '', nom: '' });
        _echelleBrouillon = lignes;
        _message = null;
        rendre();
        const dernier = _hote.querySelector(`[data-ortho-code="${lignes.length - 1}"]`);
        if (dernier) dernier.focus();
    }

    function retirerNiveau(param) {
        _lireEchelle();
        const lignes = _lignesEchelle(DS().lireService(_coursId())).slice();
        lignes.splice(Number(String(param).slice(1)), 1);
        _echelleBrouillon = lignes;
        _message = null;
        rendre();
    }

    async function enregistrerEchelle() {
        _lireEchelle();
        const lignes = _lignesEchelle(DS().lireService(_coursId()));
        const r = await DS().enregistrerEchelle(_coursId(), lignes);
        if (!r.ok) { _direRefus(r); rendre(); return; }
        _echelleBrouillon = null;
        _dire('succes', MOTS.faitEchelle);
        _focus = 'ortho-titre';
        rendre();
    }

    function versVueEtendue() {
        if (_requetes && typeof _requetes.versVueEtendue === 'function') _requetes.versVueEtendue();
    }

    /* ------------------------------------------------------------------ L'hôte */

    /** La vue montée dans l'hôte donné. Un autre service que le précédent : la vue repart de ses dossiers. */
    function afficherDans(hote, requetes) {
        const avant = _coursId();
        _hote = hote;
        _requetes = requetes || null;
        if (_coursId() !== avant) { _ecran = 'dossiers'; _dossierId = null; _formulaire = null; _annulation = null; _message = null; _echelleBrouillon = null; }
        rendre();
    }

    /** L'hôte est quitté : il est vidé. L'écran où l'on était est gardé pour le retour (rien n'est mémorisé hors de la page). */
    function quitter() {
        if (_hote) _hote.innerHTML = '';   // security-ok: chaîne vide
        _hote = null;
        _formulaire = null; _annulation = null; _message = null; _echelleBrouillon = null;
    }

    window.VueOrthopedagogie = {
        MOTS, dateEnMots, elevesSansDossier, construireHTML,
        afficherDans, quitter, rendre,
        aller, relire, ouvrirDossier, ouvrirSeance, inscrireSeance, ouvrirObservation, choisirProcessus, inscrireObservation,
        fermerFormulaire, demanderAnnulation, garder, confirmerAnnulation,
        ouvrirProcessus, enregistrerProcessus, ajouterNiveau, retirerNiveau, enregistrerEchelle, versVueEtendue
    };
})();
