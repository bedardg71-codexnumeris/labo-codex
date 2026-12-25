/* ===============================
   MODULE : LA NOTE RETENUE (Grégoire, 8 déc. 2026, 17 h 12 à 17 h 16)

   « Comme dans Léa, il faut laisser la possibilité à l'enseignant de mettre la note finale. » Une note que
   l'enseignant·e fixe lui-même ou elle-même pour un·e élève, à côté de la note que l'application calcule.
   Décisions (fil du lot du 8 déc.) :
     1. rangée à part, par élève et par trimestre (`<trim>_notesRetenues`, un objet { [da]: entrée }) : elle
        n'écrase jamais la note calculée, qui reste calculée comme avant ;
     2. à l'écran, la note retenue en gras avec « fixée par toi », la note calculée à côté, plus pâle ;
     3. si la note calculée change ensuite, la note retenue reste ; une alerte le dit (la note calculée au
        moment où la note a été fixée est gardée pour le savoir) ;
     4. un champ vidé rend sa place à la note calculée (l'entrée est retirée) ;
     5. le tableau de notation et l'export des résultats prennent la note retenue, marquée, la calculée à côté ;
     6. la rétroaction de l'élève montre la note retenue À LA PLACE de la calculée, sans la calculée ni la marque.
   Propriétaire unique de la clé (docs/DATA-OWNERSHIP.md). Écriture par le témoin commun (`modifierEtAnnoncer`).
   Mots à l'écran : acceptés tels quels par Grégoire (8 déc. 2026, 21 h 32).
   =============================== */

(function () {
    'use strict';

    const CLE = 'notesRetenues';
    // Une note calculée « a changé » quand elle s'écarte d'au moins un centième de ce qu'elle valait au moment fixé.
    const ECART = 0.01;

    function _toutes() {
        const v = db.getSync(cle(CLE), {});
        return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    }

    /**
     * Lit ce qu'une personne tape : « 59,5 », « 60 », « 72.3 % » (au dixième au plus). Vide : null (retour à la note calculée).
     * @returns {number|null|undefined} un nombre de 0 à 100 ; null pour vide ; undefined si illisible
     */
    function lireSaisie(texte) {
        const s = String(texte == null ? '' : texte).replace(/[\s %]/g, '').replace(',', '.');
        if (!s) return null;
        // Au dixième au plus, comme Léa (« Elle accepte. », Grégoire, 8 déc., 11 h 55) : « 72,25 » est refusée, pas arrondie.
        if (!/^\d+(\.\d)?$/.test(s)) return undefined;
        const n = Number(s);
        return n >= 0 && n <= 100 ? n : undefined;
    }

    /** L'entrée d'un·e élève, ou null. */
    function lire(da) {
        const e = _toutes()[String(da)];
        return e && typeof e.note === 'number' && isFinite(e.note) ? e : null;
    }

    /**
     * La note qui compte : la note retenue si elle existe, sinon la calculée. Pure (l'entrée est passée).
     * @param {Object|null} entree - `lire(da)`
     * @param {number|null} calculee - la note que l'application calcule aujourd'hui
     * @returns {{note: (number|null), retenue: boolean, calculee: (number|null), calculAChange: boolean}}
     */
    function appliquer(entree, calculee) {
        const calc = typeof calculee === 'number' && isFinite(calculee) ? calculee : null;
        if (!entree) return { note: calc, retenue: false, calculee: calc, calculAChange: false };
        const avant = typeof entree.calculeeAuMoment === 'number' ? entree.calculeeAuMoment : null;
        const calculAChange = avant === null ? calc !== null : (calc === null || Math.abs(calc - avant) >= ECART);
        return { note: entree.note, retenue: true, calculee: calc, calculAChange };
    }

    /**
     * La note que l'application calcule pour un·e élève, telle que le tableau de notation et l'export la lisent
     * (`simulerIndices`, pratique active du groupe-cours), sans arrondi. null : pas de note constructible.
     */
    function noteCalculee(da) {
        const id = typeof obtenirIdPratiqueActive === 'function' ? obtenirIdPratiqueActive() : null;
        const r = typeof simulerIndices === 'function' && id ? simulerIndices(da, id) : null;
        return r && r.noteConstructible && typeof r.P === 'number' ? r.P : null;
    }

    /** `appliquer` pour un·e élève, en lisant sa note retenue. */
    function pour(da, calculee) { return appliquer(lire(da), calculee); }

    /**
     * Fixe (ou retire, valeur null) la note retenue d'un·e élève. Par le témoin.
     * @param {string} da
     * @param {number|null} note
     * @param {number|null} calculee - la note calculée à ce moment (pour l'alerte du point 3)
     * @returns {Promise<boolean>} true si écrit
     */
    async function fixer(da, note, calculee) {
        const cleDA = String(da);
        try {
            await modifierEtAnnoncer(cle(CLE), (lues) => {
                const toutes = Object.assign({}, lues && typeof lues === 'object' && !Array.isArray(lues) ? lues : {});
                if (note === null) delete toutes[cleDA];
                else toutes[cleDA] = { note, calculeeAuMoment: typeof calculee === 'number' && isFinite(calculee) ? calculee : null, date: new Date().toISOString() };
                return toutes;
            }, {}, { geste: note === null ? 'Retirer la note retenue' : 'Fixer la note retenue' });
            return true;
        } catch (e) { return false; }
    }

    /**
     * 24 déc. 2026 (« la note livrée dans Léa EST la note retenue », Grégoire, 9 h 54) — fixe ou retire PLUSIEURS notes
     * retenues d'un trimestre NOMMÉ, en une écriture : la liste de la fenêtre « Clore », qui porte sur un trimestre
     * qu'on a quitté (`cle()` rendrait l'actif). Même forme d'entrée que `fixer` ; même témoin.
     * @param {string} trimestreId
     * @param {Object} changements - { [da]: { note: (number|null), calculee: (number|null) } } ; `note` null retire l'entrée
     * @returns {Promise<boolean>} true si écrit
     */
    async function fixerPlusieurs(trimestreId, changements) {
        const das = Object.keys(changements || {});
        if (!trimestreId || das.length === 0) return das.length === 0;
        const date = new Date().toISOString();
        let ecrit = false;
        try {
            await modifierEtAnnoncer(String(trimestreId) + '_' + CLE, (lues) => {
                const toutes = Object.assign({}, lues && typeof lues === 'object' && !Array.isArray(lues) ? lues : {});
                das.forEach((da) => {
                    const c = changements[da] || {};
                    if (typeof c.note !== 'number' || !isFinite(c.note)) delete toutes[da];
                    else toutes[da] = { note: c.note, calculeeAuMoment: typeof c.calculee === 'number' && isFinite(c.calculee) ? c.calculee : null, date };
                });
                ecrit = true;
                return toutes;
            }, {}, { geste: 'Fixer les notes livrées' });
            return ecrit;
        } catch (e) { return false; }
    }

    /** Le champ du profil (`data-on-change`) : lit, refuse ce qui n'est pas une note, fixe ou retire, redessine. */
    async function fixerNoteRetenueDepuisProfil(el) {
        const da = el && el.dataset ? el.dataset.da : null;
        if (!da) return;
        const valeur = lireSaisie(el.value);
        if (valeur === undefined) {
            if (window.notifications) notifications.erreur('Écris une note de 0 à 100, au dixième au plus (par exemple 59,5), ou vide le champ.');
            return;
        }
        const ok = await fixer(da, valeur, noteCalculee(da));
        if (ok && typeof window.afficherProfilComplet === 'function') window.afficherProfilComplet(da);
    }
    window.fixerNoteRetenueDepuisProfil = fixerNoteRetenueDepuisProfil;

    window.NoteRetenue = { CLE, lireSaisie, lire, appliquer, pour, fixer, fixerPlusieurs, noteCalculee };
})();
