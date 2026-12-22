/**
 * VUE DE CAPTATION — premier temps (consigne du 20 déc. 2026, approuvée par Grégoire ; décisions D11 à D19)
 *
 * Sur l'iPad, codex ouvert, une vue réservée à la captation en classe : le groupe qu'on a devant soi, puis deux gestes,
 * « Photographier une production » et « Observer ». Rapport : `plans de travail/RAPPORT-2026-12-21-vue-de-captation.md`.
 *
 * LA RÈGLE (D13) : la vue est un sous-ensemble de l'application. Elle n'écrit rien elle-même et n'offre aucun geste qui
 * n'existe pas ailleurs :
 *   - le groupe se choisit par le chemin du menu de l'en-tête (`changerGroupeCoursActifV2`, seul écrivain appelé ici) ;
 *   - la photo passe par `PhotoCopie.ouvrir()` (js/photo-copie.js), puis par « Préparer », comme partout ;
 *   - l'observation ouvre la porte de la pratique du groupe : `TableauCibles.observer` (« Par standards ») ou
 *     `ObserverCriteres.ouvrir` (les autres pratiques).
 * La vue ne montre aucun résultat, aucune note, aucun tableau (D10).
 *
 * LA VUE ELLE-MÊME (la troisième valeur, la classe du `<body>`, le choix gardé sur l'appareil, hors des données) est posée par
 * js/vue-simple.js (`VueSimple.basculer('captation')`), qui pose déjà les deux autres : basculer n'écrit rien dans `db`.
 * `js/config.js` et `js/navigation.js` (zones protégées) ne sont pas touchés : une section neuve, `#section-captation`.
 *
 * L'ENTRÉE (Grégoire, 21 déc. 2026, 15 h 19 à 15 h 22) : la fonction s'appelle « Captation » et ne loge pas dans le menu de
 * l'en-tête (D18 revu) : une carte « Captation » de « Tes outils », à l'accueil, à la place de la carte « Listes »
 * (js/accueil-aujourdhui.js). On en sort par le bouton « Revenir à l'accueil » de l'écran
 * (22 déc.), ou par « Vue étendue », au menu de l'en-tête.
 *
 * MOTS : C4 à C6 approuvés avec la consigne (20 déc. 2026) ; le titre « Captation » et « Revenir à la captation »
 * approuvés le 21 déc. `choisir` est repris de la fenêtre « Photographier une production ».
 *
 * Sécurité : tout texte passe par `echapperHtml` ; aucun handler inline (`data-action`, `data-on-change`, main.js).
 */
(function () {
    'use strict';

    const SECTION = 'captation';

    const MOTS = Object.freeze({
        titre: 'Captation',                                         // C3, revu par Grégoire le 21 déc. (15 h 19)
        groupe: 'Groupe',                                           // C4
        photographier: 'Photographier une production',              // C5 (le mot de js/photo-copie.js)
        observer: 'Observer',                                       // C6 (le mot des deux portes)
        choisir: '— Choisir —',                                     // repris de la fenêtre « Photographier une production »
        accueil: 'Revenir à l’accueil',                             // la sortie, approuvée le 22 déc. (8 h 14)
        revenir: 'Revenir à la captation'                           // C7, approuvé le 21 déc. (15 h 22)
    });

    const esc = (t) => echapperHtml(t == null ? '' : String(t));   // eslint-disable-line no-undef

    /* ============================== FONCTIONS PURES ============================== */

    /**
     * Les groupes-cours que le menu de la vue offre : ceux de l'enseignant·e. Un service (orthopédagogie, centre d'aide)
     * a son « Observer » dans sa propre vue ; un groupe retiré du menu de l'en-tête (`dansSidebar === false`) l'est ici aussi.
     * @param {Array<Object>} groupesCours - `<trimestre>_groupesCours`
     * @param {Array<Object>} cours - la clé globale `cours`
     * @returns {Array<Object>}
     */
    function groupesOfferts(groupesCours, cours) {
        const natures = new Map((Array.isArray(cours) ? cours : []).filter((c) => c && c.id).map((c) => [c.id, c.nature]));
        return (Array.isArray(groupesCours) ? groupesCours : [])
            .filter((g) => g && g.id && g.dansSidebar !== false && natures.get(g.coursId) !== 'service');
    }

    /** Le nom d'un groupe quand le menu de l'en-tête n'en donne pas (il n'est pas encore peuplé). */
    function nomParDefaut(groupe, cours) {
        const c = (Array.isArray(cours) ? cours : []).find((x) => x && x.id === groupe.coursId) || null;
        const nomCours = c ? (c.codeCours || c.nomCours || '') : '';
        return [nomCours, `gr. ${groupe.groupeNum || ''}`.trim()].filter(Boolean).join(' · ');
    }

    /**
     * La porte d'« Observer » suit la pratique du groupe : 'cibles' (« Par standards », l'écran du tableau des cibles) ou
     * 'criteres' (toute autre pratique, et un groupe sans pratique : la fenêtre des critères dit alors ce qui manque).
     * @param {{parStandards: boolean}} p
     * @returns {('cibles'|'criteres')}
     */
    function porteObserver(p) {
        return (p && p.parStandards) ? 'cibles' : 'criteres';
    }

    /**
     * L'écran : le titre, le menu du groupe, les deux gestes. Rien d'autre.
     * @param {{groupes: Array<{id: string, nom: string}>, actifId: (string|null), photo: boolean}} p
     * @returns {string}
     */
    function construireHTML(p) {
        const groupes = (p && p.groupes) || [];
        const actif = groupes.find((g) => g.id === (p && p.actifId)) || null;
        const options = groupes.map((g) => `<option value="${esc(g.id)}"${actif && actif.id === g.id ? ' selected' : ''}>${esc(g.nom)}</option>`).join('');
        const vide = actif ? '' : `<option value="" selected>${esc(MOTS.choisir)}</option>`;
        const inerte = actif ? '' : ' disabled';
        const photo = (p && p.photo)
            ? `<button type="button" class="btn btn-principal vc-geste" data-action="VueCaptation.photographier"${inerte}>${esc(MOTS.photographier)}</button>` : '';
        // 22 déc. 2026 (Grégoire) : on entre par une carte de l'accueil, on en sort par un bouton qui y ramène.
        const sortie = `<p class="vc-sortie"><button type="button" class="btn btn-secondaire" data-action="VueCaptation.quitter"><span aria-hidden="true">‹ </span>${esc(MOTS.accueil)}</button></p>`;
        return `${sortie}<h2 class="vc-titre">${esc(MOTS.titre)}</h2>
            <div class="vc-groupe"><label for="vc-select-groupe">${esc(MOTS.groupe)}</label>
                <select id="vc-select-groupe" class="controle-form vc-select" data-on-change="VueCaptation.changerGroupe">${vide}${options}</select></div>
            <div class="vc-gestes">${photo}<button type="button" class="btn btn-principal vc-geste" data-action="VueCaptation.observer"${inerte}>${esc(MOTS.observer)}</button></div>`;
    }

    /* ============================== LIRE (rien n'est écrit) ============================== */

    function _groupes() {
        if (typeof db === 'undefined' || typeof cle !== 'function') return [];   // eslint-disable-line no-undef
        const actif = (db.getSync('trimestres', []) || []).find((t) => t && t.actif);   // eslint-disable-line no-undef
        if (!actif) return [];
        return groupesOfferts(db.getSync(cle('groupesCours'), []), db.getSync('cours', []));   // eslint-disable-line no-undef
    }

    /** Le groupe actif, s'il est de ceux que la vue offre (un service actif : aucun, le menu attend un choix). */
    function _actifId() {
        const actif = db.getSync('groupeCoursActif', null);   // eslint-disable-line no-undef
        if (!actif || !actif.id || actif.modeCours) return null;
        return _groupes().some((g) => g.id === actif.id) ? actif.id : null;
    }

    /** Le nom d'un groupe : celui du menu de l'en-tête (il suit le mode anonymisé et la démo), à défaut le sien. */
    function _nom(groupe) {
        const entete = document.getElementById('selectGroupeCoursHeader');
        const option = entete ? Array.from(entete.options).find((o) => o.value === groupe.id) : null;
        const lu = option ? String(option.textContent || '').trim() : '';
        return lu || nomParDefaut(groupe, db.getSync('cours', []));   // eslint-disable-line no-undef
    }

    /** La vue se prend dès qu'il y a un groupe à avoir devant soi. Un codex qui n'a rien ne l'offre pas. */
    function estOfferte() {
        return _groupes().length > 0;
    }

    /**
     * La carte « Captation » de l'accueil (22 déc. 2026, Grégoire, 8 h 12) : elle prend la place de « Listes » dès qu'une
     * première production existe dans le trimestre. Avant, on retouche encore ses listes, et une photo n'aurait aucune
     * production à laquelle se rattacher. La vue elle-même garde sa règle (`estOfferte`).
     */
    function carteOfferte() {
        if (!estOfferte()) return false;
        const productions = db.getSync(cle('productions'), []);   // eslint-disable-line no-undef
        return Array.isArray(productions) && productions.length > 0;
    }

    function estPosee() {
        return !!document.body && document.body.classList.contains('vue-captation');
    }

    /* ============================== L'ÉCRAN ============================== */

    function _rendre() {
        const hote = document.getElementById('captation-contenu');
        if (!hote) return;
        const groupes = _groupes().map((g) => ({ id: g.id, nom: _nom(g) }));
        // security-ok : `construireHTML` échappe chaque texte (noms de groupes, mots de l'écran).
        hote.innerHTML = construireHTML({ groupes, actifId: _actifId(), photo: !!window.PhotoCopie });
    }

    /** Affiche la vue (la carte de l'accueil, le retour après une photo importée, la ligne « Revenir »). */
    function afficher() {
        if (typeof afficherSection === 'function') afficherSection(SECTION);   // eslint-disable-line no-undef
        _rendre();
        window.scrollTo(0, 0);
    }

    /** Le menu du groupe : le chemin du menu de l'en-tête, qui règle `groupeCoursActif` et tout ce qui le suit. */
    async function changerGroupe(el) {
        const id = el && el.value;
        if (!id || typeof changerGroupeCoursActifV2 !== 'function') return;   // eslint-disable-line no-undef
        await changerGroupeCoursActifV2(id);   // eslint-disable-line no-undef
        _rendre();
        const menu = document.getElementById('vc-select-groupe');
        if (menu) menu.focus();
    }

    /** La fenêtre demande l'étudiant·e et la production ; sa liste est celle du groupe actif (`obtenirEtudiantsCoursActif`). */
    function photographier() {
        if (!_actifId() || !window.PhotoCopie) return;
        window.PhotoCopie.ouvrir();
    }

    function observer(geste) {
        if (!_actifId()) return null;
        const O = window.ObserverCriteres;
        if (!O) return null;
        if (porteObserver({ parStandards: O.estParStandards() }) === 'cibles') {
            return window.TableauCibles ? window.TableauCibles.observer(geste) : null;
        }
        return O.ouvrir(geste);
    }

    /** Une importation vient de finir (« Préparer ») : prise depuis la vue de captation, on y revient, groupe gardé. */
    function apresImport() {
        if (estPosee()) afficher();
    }

    /* ============================== LA LIGNE DE RETOUR, L'ENTRÉE ============================== */

    function _poserLesMots() {
        document.querySelectorAll('[data-captation-mot]').forEach((n) => {
            const mot = MOTS[n.getAttribute('data-captation-mot')];
            if (typeof mot === 'string') n.textContent = mot;
        });
    }

    /** La carte « Captation » de l'accueil (js/accueil-aujourdhui.js) : la vue se prend, comme les deux autres. */
    function ouvrir() {
        if (window.VueSimple) window.VueSimple.basculer('captation');
    }

    /** Le bouton « Revenir à l'accueil » : la vue étendue se reprend (rien n'est écrit dans les données), à l'accueil. */
    function quitter() {
        if (window.VueSimple) window.VueSimple.basculer('etendue');
        if (typeof afficherSection === 'function') afficherSection('accueil');   // eslint-disable-line no-undef
    }

    function demarrer() {
        _poserLesMots();
    }

    window.VueCaptation = {
        MOTS, SECTION,
        groupesOfferts, nomParDefaut, porteObserver, construireHTML,
        estOfferte, carteOfferte, estPosee, ouvrir, quitter, afficher, revenir: afficher, changerGroupe, photographier, observer, apresImport, demarrer
    };

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
        else demarrer();
    }
})();
