/**
 * LA MOYENNE DU GROUPE AU PROFIL — dépistage, lot 5 (30 déc. 2026, #1423)
 * Consigne : plans de travail/CONSIGNE-2026-12-29-lot-5-moyenne-du-groupe.md. Décidé par Grégoire le 29 déc. 2026 : offerte dans les
 * trois familles, éteinte au départ (`afficherMoyenneDuGroupe`). Un contexte pour situer un résultat, jamais un déclencheur : ni
 * niveau RàI, ni constat, ni qualification du contexte ne la lit. Rien n'est enregistré.
 */
(function () {
    'use strict';

    /** S1 : la part des élèves actifs qui doivent avoir un résultat pour qu'une moyenne par travail paraisse. */
    const PART_DU_GROUPE = 0.5;

    const allumee = () => obtenirPreference('afficherMoyenneDuGroupe') === true;
    const actifs = () => obtenirEtudiantsCoursActif().filter((e) => !estEtudiantExclu(e));
    const moyenne = (liste) => liste.reduce((s, v) => s + v, 0) / liste.length;

    /**
     * La moyenne de chaque travail, élève affiché·e compris·e : un résultat par personne, le plus récent de ceux qui comptent dans la note
     * (`Constats.resultatsQuiComptent` : ni brouillon, ni copie remplacée, non remise ou non recevable, ni production diagnostique).
     * @returns {Map<string, number>} vide quand la case est éteinte ou que les notes par travail sont masquées (note différée)
     */
    function parTravail() {
        if (!allumee() || noteDiffereeActive()) return new Map();
        const resultats = window.Constats.resultatsQuiComptent();
        const groupe = actifs();
        const parProduction = new Map();
        groupe.forEach((e) => {
            // Du plus ancien au plus récent : le dernier résultat d'une même production l'emporte.
            new Map((resultats.get(String(e.da)) || []).map((r) => [r.productionId, r.valeur])).forEach((valeur, id) => {
                parProduction.set(id, (parProduction.get(id) || []).concat(valeur));
            });
        });
        return new Map(Array.from(parProduction).filter(([, l]) => l.length >= groupe.length * PART_DU_GROUPE).map(([id, l]) => [id, moyenne(l)]));
    }

    /** M3 : sous la note d'un travail ; '' sans moyenne. */
    function sousLaNote(valeur) {
        return typeof valeur === 'number' ? `<div class="u-texte-petit u-texte-gris">groupe : ${formaterNotePourcentage(valeur)}</div>` : '';
    }

    /**
     * M4 : la ligne de la carte « Contexte d'apprentissage ». La performance est celle que le profil montre (`noteDuCoursAffichee`), la
     * moyenne celle de l'en-tête de Suivi › Étudiant·es, avec le même arrondi. '' quand l'une des deux manque.
     */
    function ligneDuContexte(da, indices, enAttente) {
        if (!allumee() || enAttente) return '';
        const note = window.noteDuCoursAffichee(da, indices);
        const groupe = window.moyennePerformanceDuGroupe();
        if (note === null || groupe === null) return '';
        return `<p class="profil-texte-paragraphe"><strong>Performance (P) :</strong> ${formaterNotePourcentage(note)} · groupe : ${formaterPourcentage(Math.round(groupe))}</p>`;
    }

    window.MoyenneDuGroupe = { parTravail, sousLaNote, ligneDuContexte };
})();
