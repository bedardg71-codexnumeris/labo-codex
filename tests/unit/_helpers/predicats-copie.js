import { chargerScript } from './charger-script.js';

/**
 * Les DEUX prédicats RÉELS de `js/pratiques/pratique-registre.js`, posés sur le bac `win` d'un banc :
 *   · `evaluationEntreDansLaNote` (#706) — la copie COMPTE (enregistrée, non remplacée, avec note) ;
 *   · `evaluationNonRemise` (lot A du 16 sept. 2026) — la copie est NON REMISE (« non-remis » ou « non-recu »).
 *
 * Depuis le lot A, les calculs du profil (`profil-etudiant-calculs.js`), les complétions des familles,
 * `snapshots.js`, `profil-etudiant-rapport.js` et `profil-etudiant-sections-affichage.js` les appellent
 * par `window.…` : un banc qui charge l'un de ces modules SANS le registre tombe en TypeError avant de
 * mesurer quoi que ce soit. Le registre est chargé dans un bac jetable et seuls les deux prédicats sont
 * recopiés : le banc garde ses propres stubs pour tout le reste (`designerPratiqueActive`…).
 * Pas une copie de la règle — le code de js/, pour que la sentinelle rougisse si la règle change.
 *
 * @param {object} win - le bac à sable du banc (l'objet `window` vu par les modules chargés)
 * @returns {object} le même `win`
 */
export function chargerPredicatsCopie(win) {
    const registre = chargerScript('js/pratiques/pratique-registre.js', {}, {});
    win.evaluationEntreDansLaNote = registre.evaluationEntreDansLaNote;
    win.evaluationNonRemise = registre.evaluationNonRemise;
    win.evaluationNonRecevable = registre.evaluationNonRecevable;   // lot 30 (17 sept. 2026)
    // 28 oct. 2026 — ce que vaut une copie non recevable dans la note (la règle par défaut du registre)
    win.valeurCopieNonRecevable = registre.valeurCopieNonRecevable;
    win.noteRetenueParLeCalcul = registre.noteRetenueParLeCalcul;
    // #1176 (9 nov. 2026) — la règle de la pratique et le choix de la copie. ⚠ Le registre jetable n'a pas de pratique
    // active : sans règle nommée, une copie non recevable s'y lit « 0 » (la valeur d'avant ce lot).
    win.copieNonRecevableEcartee = registre.copieNonRecevableEcartee;
    win.sortCopieNonRecevableDeLaPratique = registre.sortCopieNonRecevableDeLaPratique;
    win.sortCopieNonRecevableDeLaPratiqueActive = registre.sortCopieNonRecevableDeLaPratiqueActive;
    win.terminaleManquante = registre.terminaleManquante;
    win.libelleCopieNonRecevable = registre.libelleCopieNonRecevable;
    // Statut « Incomplet ; travail en cours » (25 oct. 2026) — la règle de la remise pour C, et le statut
    win.evaluationCompteCommeRemise = registre.evaluationCompteCommeRemise;
    win.evaluationTravailEnCours = registre.evaluationTravailEnCours;
    // La complétion suit la remise, en sommative (8 nov. 2026) : la règle par production des complétions et des captures.
    // Elle demande sa famille à la pratique (`obtenirCode`, qui lit `obtenirCodePratique`) : le vrai, si le banc n'a pas le sien.
    win.receptionVautRemise = registre.receptionVautRemise;
    win.lireCopiesRecues = registre.lireCopiesRecues;
    win.receptionNonCorrigee = registre.receptionNonCorrigee;
    win.productionRemiseParEleve = registre.productionRemiseParEleve;
    win.niveauxTiresDesProductions = registre.niveauxTiresDesProductions;   // #1420 : null hors « Par standards »
    win.niveauTireNonCorrige = registre.niveauTireNonCorrige;
    if (typeof win.obtenirCodePratique !== 'function') win.obtenirCodePratique = registre.obtenirCodePratique;
    // Lot 2 des standards sans portfolio (29 oct. 2026) — le pool de la note, lu par les lecteurs secondaires
    win.obtenirIdsPoolStdDuCorpus = registre.obtenirIdsPoolStdDuCorpus;
    // Tableau de notation, lot 1 (9 nov. 2026) — le jugement binaire sans grille, lu par les spécifications
    win.resultatAcceptableSansGrille = registre.resultatAcceptableSansGrille;
    win.evaluationCompteEnSpecifications = registre.evaluationCompteEnSpecifications;
    Object.assign(win, predicatsTableauNotation(registre));
    return win;
}

/**
 * Tableau de notation, lot 1 (9 nov. 2026) — les prédicats d'AFFICHAGE du registre que lisent la Liste, la pastille d'une
 * copie et le rythme (« la copie porte une évaluation », « Acceptable / Non acceptable »). Les VRAIS, pour les bancs qui
 * chargent ces modules dans leur propre `window`.
 * @param {object} [registre] - un registre déjà chargé (sinon chargé ici)
 */
export function predicatsTableauNotation(registre) {
    const r = registre || chargerScript('js/pratiques/pratique-registre.js', {}, {});
    return {
        copiePorteUneEvaluation: r.copiePorteUneEvaluation,
        libelleJugementSansGrille: r.libelleJugementSansGrille,
        resultatAcceptableSansGrille: r.resultatAcceptableSansGrille
    };
}
