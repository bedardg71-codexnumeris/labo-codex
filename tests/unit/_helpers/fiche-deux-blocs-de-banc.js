/**
 * LA FICHE À DEUX BLOCS, POUR UN BANC QUI CHARGE LE VRAI ÉDITEUR DE PRATIQUES (29 nov. 2026, calcul hybride unique).
 *
 * Depuis ce lot, `js/pratiques-gestion.js` lit et écrit le bloc « Construction de la note » par
 * `window.FicheDeuxBlocs` (js/pratiques/fiche-deux-blocs.js), qui lit le modèle du calcul au registre
 * (`lireModeleDeuxBlocs`). Un banc qui charge l'éditeur dans un bac pose ici, en une ligne, les trois vrais modules
 * dont il dépend : le registre, le formateur de pourcentages, le module de la fiche.
 *
 * @param {Object} win - le bac qui chargera (ou a chargé) pratiques-gestion.js
 * @param {Object} [globaux] - `db`, `cle`, `obtenirDonneesSelonMode` du banc (le cours actif lu par la liste)
 * @returns {Object} le même bac
 */
import { chargerScript } from './charger-script.js';

export function poserFicheDeuxBlocs(win, globaux = {}) {
    const base = Object.assign({
        db: { getSync: (k, d) => (d !== undefined ? d : null), setSync() {} },
        cle: (k) => k,
        obtenirDonneesSelonMode: () => []
    }, globaux);
    chargerScript('js/pratiques/pratique-registre.js', base, win);
    chargerScript('js/note-pourcentage.js', {}, win);
    chargerScript('js/pratiques/fiche-deux-blocs.js', base, win);
    return win;
}
