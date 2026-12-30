/* ===============================
   MODULE VUES-ECRANS : « Vue concise » et « Vue détaillée »
   Date : 30 décembre 2026 (accueil unique ; mots et règle de Grégoire, 29 déc. 2026, 23 h 01 à 23 h 11)

   LA RÈGLE
     Un écran a une vue concise seulement s'il montre nettement plus que ce qu'il faut pour commencer. Sinon il reste
     unique, sans sélecteur. Le sélecteur se tient en haut des deux vues, à la même place, par où qu'on entre.

   CE MODULE garde la dernière vue choisie de chaque écran et dessine le sélecteur. Il ne sait pas ce qu'une vue montre :
   l'écran pose le sélecteur (`selecteurHTML`), retient le choix (`choisir`) et affiche. Premier usage : js/vue-simple.js.

   DONNÉE : `vuesDesEcrans` (globale), { version: 1, depart: 'concise' | absent, ecrans: { '<sous-section>': vue } }. Seul
     écrivain : ce module, au geste du sélecteur, et une fois à la première ouverture (`mettreEnPlace`, `depart`). Absente :
     vue détaillée, ce que voit déjà qui utilise l'application. Dans la démonstration, le choix vaut pour la visite.
   =============================== */
(function () {
    'use strict';

    const CLE = 'vuesDesEcrans';
    const GESTE = 'Vue de l’écran';
    const CONCISE = 'concise';
    const DETAILLEE = 'detaillee';

    // ARRÊTÉS par Grégoire, 29 déc. 2026, 23 h 01. `groupe` est PROPOSÉ (lu par un lecteur d'écran seulement).
    const MOTS = Object.freeze({ concise: 'Vue concise', detaillee: 'Vue détaillée', groupe: 'Vue de cet écran' });

    /* ============================ Fonctions pures ============================ */

    /** Une valeur absente ou abîmée ne dit rien : aucun départ, aucun choix. */
    function nettoyer(valeur) {
        const v = valeur && typeof valeur === 'object' && !Array.isArray(valeur) ? valeur : {};
        const ecrans = v.ecrans && typeof v.ecrans === 'object' && !Array.isArray(v.ecrans) ? v.ecrans : {};
        const propre = { version: 1, ecrans: Object.fromEntries(Object.entries(ecrans).filter(([, vue]) => vue === CONCISE || vue === DETAILLEE)) };
        if (v.depart === CONCISE) propre.depart = CONCISE;
        return propre;
    }

    /** Le départ posé d'office, auquel personne n'a encore touché. */
    const estLeDepart = (valeur) => {
        const v = nettoyer(valeur);
        return v.depart === CONCISE && Object.keys(v.ecrans).length === 0;
    };

    /* ============================ Lecture et écriture ============================ */

    const enDemo = () => typeof estEnModeDemo === 'function' && estEnModeDemo();
    let dansLaDemo = null;

    function lire() {
        if (enDemo()) return nettoyer(dansLaDemo);
        try { return nettoyer(db.getSync(CLE, null)); } catch (e) { return nettoyer(null); }
    }

    /** La vue que la personne a choisie sur cet écran ; null si elle n'a jamais touché son sélecteur. */
    const choisie = (ecran) => lire().ecrans[ecran] || null;

    /** La vue à ouvrir quand on arrive par un onglet ou par une carte de l'accueil. */
    const aOuvrir = (ecran) => choisie(ecran) || lire().depart || DETAILLEE;

    function choisir(ecran, vue) {
        const v = lire();
        if (v.ecrans[ecran] === vue) return;
        v.ecrans[ecran] = vue;
        if (enDemo()) dansLaDemo = v;
        else window.sauvegarderDonneesSelonMode(CLE, v, { geste: GESTE });
    }

    /** Une personne nouvelle commence par les vues concises. Appelé par l'accueil de départ (accueil-demarches.js). */
    function mettreEnPlace() {
        if (enDemo() || db.getSync(CLE, null) !== null) return;
        window.sauvegarderDonneesSelonMode(CLE, { version: 1, depart: CONCISE, ecrans: {} }, { discret: true });
    }

    /** Un codex sans choix de vue vient d'être ouvert : le départ posé d'office sur cet appareil s'en va. */
    async function apresOuvertureDUnCodex(fichier) {
        if (enDemo() || CLE in fichier || !estLeDepart(db.getSync(CLE, null))) return;
        await db.remove(CLE);
    }

    /* ============================ Le sélecteur ============================ */

    /** @param {string} vue - la vue affichée ; @param {string} action - le `data-action` de l'écran, qui reçoit la vue touchée */
    function selecteurHTML(vue, action) {
        const bouton = (v) => `<button type="button" class="vc-choix" data-action="${echapperHtml(action)}" data-param="${v}" aria-pressed="${v === vue}">${MOTS[v]}</button>`;
        return `<div class="vc-selecteur" role="group" aria-label="${MOTS.groupe}">${bouton(CONCISE)}${bouton(DETAILLEE)}</div>`;
    }

    window.VuesEcrans = { CLE, CONCISE, DETAILLEE, MOTS, choisie, aOuvrir, choisir, mettreEnPlace, apresOuvertureDUnCodex, selecteurHTML, pur: { nettoyer, estLeDepart } };
})();
