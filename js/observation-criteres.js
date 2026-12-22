/**
 * LA PORTE D'« OBSERVER » HORS DE « PAR STANDARDS » — lot B des traces d'apprentissage, 1.277 (15 déc. 2026)
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-15-traces-lot-B-observer-criteres-1.277.md (§ 3, B3).
 * Décision de Grégoire (QB1, 15 déc. 2026, 11 h 36) : la porte est dans ÉVALUATION.
 * Mots VALIDÉS (15 déc. 2026, 12 h 33) : plans de travail/TEXTES-2026-12-15-traces-lot-B.md.
 *
 * OÙ. Un bouton « Observer » au-dessus des filtres d'Évaluation › Liste, et le même au bandeau du Tableau de notation
 * (vue étendue). En « Par standards », rien ne change : le bouton du tableau des cibles reste le seul. Dans un service
 * (orthopédagogie, centre d'aide), CETTE porte n'est pas offerte : un service n'a pas de grille. Depuis le 17 déc. 2026
 * (lot 4 de la 1.280), le service a la sienne, sur ses processus : `VueOrthopedagogie.observer`.
 *
 * CE QU'ELLE FAIT. Elle lit les critères du cours (`CriteresDuCours.lister`), les étudiant·es du tableau, et ouvre
 * l'écran Observer en mode « critères » (js/observation-cibles.js). Sans critère (aucune grille), elle DIT pourquoi et
 * où créer une grille : jamais un écran vide.
 *
 * L'ENSEMBLE. `criteres:<id du groupe-cours actif>` (`InscriptionsCibles.ensembleDesCriteres`). Le groupe-cours actif
 * est celui de `groupeCoursActif` (la règle des jetons, #1043) ; à défaut, le cours actif. Le profil relit les
 * pseudo-ensembles de TOUS les groupes-cours du cours actif (`ensemblesDuCours`) : en vue « tous groupes », une
 * observation rangée sous le dernier groupe actif reste lue pour l'étudiant·e d'un autre groupe du même cours.
 *
 * Sécurité : tout texte passe par `echapperHtml` ; aucun handler inline (`data-action`, répartiteur de main.js).
 */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        observer: 'Observer',
        observerAide: 'Note ce que tu vois en classe ou ce qu’on t’a dit, critère par critère, sans production.',
        sansCritereTitre: 'Aucun critère à observer',
        sansCritere: 'Ce groupe n’a encore aucun critère : aucune de ses productions n’a de grille. Crée une grille dans Conception › Grilles, puis choisis-la dans une production (Conception › Productions).',
        sansEleveTitre: 'Aucun·e étudiant·e',
        sansEleve: 'Ce groupe n’a encore aucun·e étudiant·e à observer.'
    });

    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const I = () => window.InscriptionsCibles;

    /* ------------------------------------------------------------------ Lire ce qui est en mémoire */

    function _lire(cleDeBase, defaut) {
        return (typeof db !== 'undefined' && typeof cle === 'function') ? db.getSync(cle(cleDeBase), defaut) : defaut;
    }

    /** Vrai quand la pratique du groupe-cours actif est « Par standards » (la règle de `ProfilCibles.estActive`). */
    function estParStandards() {
        const d = (typeof window.designerPratiqueActive === 'function') ? window.designerPratiqueActive() : null;
        const conf = d && d.etat === 'ok' && d.donnees ? (d.donnees.configuration || {}) : null;
        return !!(conf && conf.type === 'cibles');
    }

    /** Vrai quand la porte se montre : l'écran Observer est chargé, hors de « Par standards », hors d'un service. */
    function estOfferte() {
        if (!window.ObservationCibles || !window.CriteresDuCours || !I()) return false;
        if (typeof window.contexteActifEstService === 'function' && window.contexteActifEstService()) return false;
        return !estParStandards();
    }

    /** L'identifiant du groupe-cours actif (la règle des jetons, #1043) ; à défaut, celui du cours actif ; sinon ''. */
    function groupeCoursId() {
        const gc = (typeof db !== 'undefined') ? db.getSync('groupeCoursActif', null) : null;
        if (gc && gc.id) return String(gc.id);
        const coursId = (typeof window.obtenirCoursActifId === 'function') ? window.obtenirCoursActifId() : null;
        return coursId ? String(coursId) : '';
    }

    /** Le pseudo-ensemble où s'écrivent les observations du groupe-cours actif ; '' sans groupe-cours. */
    function ensembleActif() {
        return I() ? I().ensembleDesCriteres(groupeCoursId()) : '';
    }

    /**
     * Les pseudo-ensembles du COURS actif : celui du groupe-cours actif, ceux des autres groupes-cours du même cours,
     * et celui du cours lui-même (le repli). Pour LIRE (profil, export) : ce qu'un·e étudiant·e du cours peut porter.
     * @returns {Array<string>}
     */
    function ensemblesDuCours() {
        if (!I()) return [];
        const ids = [];
        const poser = (id) => { const e = I().ensembleDesCriteres(id); if (e && ids.indexOf(e) === -1) ids.push(e); };
        poser(groupeCoursId());
        const coursId = (typeof window.obtenirCoursActifId === 'function') ? window.obtenirCoursActifId() : null;
        if (coursId) {
            const groupes = _lire('groupesCours', []);
            (Array.isArray(groupes) ? groupes : []).forEach(g => { if (g && g.id && g.coursId === coursId) poser(g.id); });
            poser(coursId);
        }
        return ids;
    }

    /** Les critères du cours actif, dans la forme d'une cible pour l'écran Observer. */
    function criteres() {
        const lire = (k) => (typeof window.obtenirDonneesSelonMode === 'function') ? (window.obtenirDonneesSelonMode(k) || []) : [];
        return window.CriteresDuCours.lister({
            productions: lire('productions'),
            grilles: _lire('grillesTemplates', []) || [],
            evaluations: lire('evaluationsSauvegardees')
        });
    }

    /** Les étudiant·es qui défilent : ceux et celles du tableau de notation (hors exclu·es), par nom puis prénom. */
    function etudiants() {
        const tous = (typeof window.obtenirEtudiantsCoursActif === 'function') ? window.obtenirEtudiantsCoursActif() : [];
        const exclu = (e) => typeof window.estEtudiantExclu === 'function' && window.estEtudiantExclu(e);
        return (Array.isArray(tous) ? tous : []).filter(e => e && e.da && !exclu(e))
            .sort((a, b) => String(a.nom || '').localeCompare(String(b.nom || ''), 'fr') || String(a.prenom || '').localeCompare(String(b.prenom || ''), 'fr'));
    }

    /** Le contexte de l'écran Observer en mode « critères ». */
    function contexte() {
        return { mode: 'criteres', ensemble: { id: ensembleActif() }, cibles: criteres(), etudiants: etudiants(), inscriptions: I().lireToutes() };
    }

    /* ------------------------------------------------------------------ L'écran */

    function _dire(titre, message) {
        const dialogues = window.uiDialogues;
        if (dialogues && typeof dialogues.informer === 'function') return dialogues.informer({ titre, message });
        return Promise.resolve();
    }

    /**
     * Ouvre Observer sur les critères du cours. Sans critère ou sans étudiant·e : une fenêtre le dit, rien ne s'ouvre.
     * @param {HTMLElement} [geste] - le bouton touché (le focus y revient à la fermeture)
     * @returns {HTMLElement|null} la fenêtre d'Observer, ou null
     */
    function ouvrir(geste) {
        if (!estOfferte()) return null;
        const ctx = contexte();
        if (!ctx.ensemble.id) return null;
        if (!ctx.cibles.length) { _dire(MOTS.sansCritereTitre, MOTS.sansCritere); return null; }
        if (!ctx.etudiants.length) { _dire(MOTS.sansEleveTitre, MOTS.sansEleve); return null; }
        const retour = (geste && typeof geste.focus === 'function') ? geste : null;
        return window.ObservationCibles.ouvrir(ctx, retour);
    }

    /** Le bouton de la porte, ou '' quand elle n'est pas offerte. `classe` : la classe de bouton de l'écran qui le reçoit. */
    function boutonHTML(classe) {
        if (!estOfferte()) return '';
        return `<button type="button" class="btn ${esc(classe || 'btn-secondaire')}" data-action="ObserverCriteres.ouvrir" title="${esc(MOTS.observerAide)}">${esc(MOTS.observer)}</button>`;
    }

    /** Pose (ou retire) la porte dans l'en-tête d'Évaluation › Liste. Appelée à chaque chargement de la Liste. */
    function poserLaPorte() {
        const hote = (typeof document !== 'undefined') ? document.getElementById('eval-liste-porte-observer') : null;
        if (!hote) return;
        const html = boutonHTML('btn-secondaire');
        // security-ok : `boutonHTML` n'écrit que des mots de l'écran, échappés.
        hote.innerHTML = html;
        hote.classList.toggle('u-hide', html === '');
    }

    window.ObserverCriteres = { MOTS, estParStandards, estOfferte, groupeCoursId, ensembleActif, ensemblesDuCours, criteres, etudiants, contexte, ouvrir, boutonHTML, poserLaPorte };
})();
