/* ===============================
   MODULE CARTOUCHES-PAR-ETAPES : les gestes de la démarche « Construire une cartouche » (30 déc. 2026, js/demarche-cartouche.js)

   Une cartouche y naît et s'y remplit hors du formulaire de Conception › Cartouches. Chaque écriture passe par le témoin
   commun, sur la version EN BASE ; la fiche, si elle montre cette cartouche, la suit (sinon son prochain enregistrement
   réécrirait l'ancienne). Les règles (cases, colonnes, lecture d'un texte, modèle) restent celles de cartouches.js.
   =============================== */
(function () {
    'use strict';

    const REFUS_NOM_CARTOUCHE = { vide: 'Donne un nom à ta cartouche.', pris: 'Une autre cartouche de cette grille porte déjà ce nom.' };

    /** Le nom peut-il servir sous cette grille ? Rend le motif du refus, ou ''. Pure. */
    function refusDuNomDeCartouche(nom, cartouches, idActuel) {
        const n = String(nom == null ? '' : nom).trim();
        if (!n) return REFUS_NOM_CARTOUCHE.vide;
        return (cartouches || []).some(c => c && c.id !== idActuel && String(c.nom || '').trim() === n) ? REFUS_NOM_CARTOUCHE.pris : '';
    }

    const _cartouchesDe = (grilleId) => (db.getSync(cle(`cartouches_${grilleId}`), []) || []).filter(c => c && c.id);

    /** Une cartouche neuve, vide, sous la grille. Un nom pris entre-temps reçoit un suffixe. Rend son identifiant, ou null (écriture refusée). */
    async function creerCartoucheParEtapes(nom, grille, echelle) {
        let neuve = null;
        await modifierEtAnnoncer(cle(`cartouches_${grille.id}`), (lues) => {
            const liste = lues || [];
            const libre = refusDuNomDeCartouche(nom, liste, null) ? nommerCopie(nom, liste) : String(nom).trim();
            neuve = window.cartoucheImportTexte.forger({ grille, echelle, lu: { commentaires: {} } }, libre);
            return liste.concat([neuve]);
        }, [], { geste: 'Créer la cartouche' });
        // Relue : une écriture refusée (trimestre clos) ne laisse rien.
        if (!neuve || !_cartouchesDe(grille.id).some(c => c.id === neuve.id)) return null;
        await afficherBanqueCartouches();
        return neuve.id;
    }

    /** Change une cartouche en base ; `muter` rend false pour ne rien écrire. Rend vrai si elle existe et a été écrite. */
    async function changerCartoucheParEtapes(id, grilleId, muter) {
        let faite = false;
        const ecrite = await modifierEtAnnoncer(cle(`cartouches_${grilleId}`), (lues) => {
            const liste = lues || [];
            const c = liste.find(x => x && x.id === id);
            if (!c || muter(c, liste) === false) return undefined;
            c.dateModification = new Date().toISOString();
            faite = true;
            return liste;
        }, [], { geste: 'Modifier la cartouche' });
        if (!faite || ecrite === undefined) return false;
        if (window.cartoucheActuel && window.cartoucheActuel.id === id) await chargerMatriceRetroaction(id, grilleId);
        return true;
    }

    /** Range des commentaires `{ critereId_code: texte }`. Un critère ajouté à la grille depuis rejoint la cartouche. */
    const commenterParEtapes = (id, grille, commentaires, ajouts) => changerCartoucheParEtapes(id, grille.id, (c) => {
        c.commentaires = Object.assign({}, c.commentaires, commentaires);
        const connus = new Set((c.criteres || []).map(x => x && x.id));
        c.criteres = (c.criteres || []).concat((grille.criteres || []).filter(x => x && String(x.nom || '').trim() && !connus.has(x.id)).map(x => ({ id: x.id, nom: x.nom })));
        Object.assign(c, ajouts);
    });

    async function renommerCartoucheParEtapes(id, grilleId, nom) {
        let refuse = '';
        const faite = await changerCartoucheParEtapes(id, grilleId, (c, liste) => {
            refuse = refusDuNomDeCartouche(nom, liste, id);
            if (refuse || c.nom === String(nom).trim()) return false;
            c.nom = String(nom).trim();
            return true;
        });
        if (faite) await afficherBanqueCartouches();
        return { refuse };
    }

    window.CartoucheParEtapes = {
        creer: creerCartoucheParEtapes, commenter: commenterParEtapes, renommer: renommerCartoucheParEtapes, toutes: _cartouchesDe,
        refusDuNom: refusDuNomDeCartouche, niveaux: niveauxDeLaMatrice, cases: casesDeLaMatrice, telechargerLeModele, lireTexte: lireCommentairesTexte,
        ecartsDuTexte: ecartsImportTexteCartouche, estDansSelection
    };
})();
