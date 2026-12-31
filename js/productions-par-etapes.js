/* ===============================
   MODULE PRODUCTIONS-PAR-ETAPES : les gestes de la démarche « Préparer une production » (30 déc. 2026, js/demarche-production.js)

   Une production y naît et s'y complète hors du formulaire de Conception › Productions. Chaque écriture passe par le témoin
   commun, sur la version EN BASE ; la fiche, si elle montre cette production, la suit (sinon son prochain enregistrement, qui
   relit tout le formulaire, réécrirait l'ancienne). Les règles (forme d'une production, pondération exigée, échéance) restent
   celles de productions.js.
   =============================== */
(function () {
    'use strict';

    const MOTS_NOM = { vide: 'Donne un nom à ta production.', pris: 'Une autre production porte déjà ce nom.' };

    const toutes = () => (db.getSync(cle('productions'), []) || []).filter((p) => p && p.id);

    /** Le nom peut-il servir ? Rend le motif du refus, ou ''. Pure. */
    function refusDuNom(nom, productions, idActuel) {
        const n = String(nom == null ? '' : nom).trim();
        if (!n) return MOTS_NOM.vide;
        return (productions || []).some((p) => p && p.id !== idActuel && String(p.titre || '').trim() === n) ? MOTS_NOM.pris : '';
    }

    /** Les menus et la liste de Conception › Productions suivent ; la fiche ouverte sur cette production aussi. */
    async function suivre(id) {
        if (typeof productionEnEdition !== 'undefined' && productionEnEdition === id) await chargerProductionPourModif(id);
        await rafraichirApresModificationProduction();
    }

    /**
     * Une production neuve, de la forme que la fiche écrit. Rend son identifiant, ou null (nom pris entre-temps, écriture refusée).
     * @param {{titre: string, type: string, ponderation: number, cibles: ?string[]}} d - `cibles` : null hors de « Par standards »
     */
    async function creer(d) {
        let id = null;
        await modifierEtAnnoncer(cle('productions'), (lues) => {
            const liste = lues || [];
            if (refusDuNom(d.titre, liste, null)) return undefined;
            const maintenant = new Date().toISOString();
            const neuve = construireProductionData({
                titre: String(d.titre).trim(), activiteApprentissage: '', type: d.type, ponderation: d.ponderation, objectif: '', tache: '', detailTache: '',
                grilleId: '', echelleId: '', cartoucheId: '', dateEcheance: null, diagnostique: false,
                ciblesRenseignees: d.cibles ? { affichees: d.cibles, cochees: d.cibles } : null
            }, liste, null);
            id = genererIdUnique('PROD_');
            Object.assign(neuve, { id, dateCreation: maintenant, dateModification: maintenant,
                metadata_cc: { auteur_original: obtenirIdentiteCCUtilisateur(), date_creation: maintenant.split('T')[0], contributeurs: [] } });
            return liste.concat([neuve]);
        }, [], { geste: 'Créer la production' });
        // Relue : une écriture refusée (trimestre clos) ne laisse rien.
        if (!id || !toutes().some((p) => p.id === id)) return null;
        await suivre(id);
        return id;
    }

    /** Change une production en base ; `muter(p, liste)` rend false pour ne rien écrire. Rend vrai si elle existe et a été écrite. */
    async function changer(id, muter) {
        let faite = false;
        const ecrite = await modifierEtAnnoncer(cle('productions'), (lues) => {
            const liste = lues || [];
            const p = liste.find((x) => x && x.id === id);
            if (!p || muter(p, liste) === false) return undefined;
            p.dateModification = new Date().toISOString();
            faite = true;
            return liste;
        }, [], { geste: 'Modifier la production' });
        if (!faite || ecrite === undefined) return false;
        await suivre(id);
        return true;
    }

    /** Les groupes du cours de la production : ceux à qui elle se remet. */
    const groupesDe = (production) => (!production || !production.coursId ? [] : (db.getSync(cle('groupesCours'), []) || []).filter((g) => g && g.id && g.coursId === production.coursId));

    /**
     * L'échéance d'un groupe, dans le modèle de la fiche (`echeancesParGroupe`) : `{ date }` ou `{ assignee }` change, l'autre reste.
     * Une date posée ne vaut pas transmission. `dateEcheance` suit le groupe actif, comme dans la fiche.
     * Chaque groupe du cours reçoit son entrée, comme dans la fiche : sans elle, il lirait la date d'un autre groupe. Pure.
     */
    function avecEcheance(production, groupeId, change, groupeActifId, groupeIds) {
        const echeances = Object.assign({}, production.echeancesParGroupe);
        (groupeIds || []).concat([groupeId]).forEach((id) => { if (!echeances[id]) echeances[id] = { assignee: !!production.dateEcheance, date: production.dateEcheance || null }; });
        echeances[groupeId] = Object.assign({}, echeances[groupeId], change);
        const active = [echeances[groupeActifId]].find((e) => e && e.date) || Object.values(echeances).find((e) => e && e.assignee !== false && e.date);
        return { echeancesParGroupe: echeances, dateEcheance: (active && active.date) || null };
    }

    const sansTrou = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();

    /**
     * Les objectifs des leçons d'une ou de plusieurs cartes d'alignement, dans leurs mots. `verifies` : ceux que vérifie un bloc
     * Évaluation qui désigne cette production ; `niveau` : le niveau cognitif de ce bloc. Pure, en lecture seule.
     * @param {Array<{noeuds: Array}>} contenus @param {string} productionId
     */
    function objectifsDesCartes(contenus, productionId) {
        const noeuds = (contenus || []).flatMap((c) => (c && Array.isArray(c.noeuds) ? c.noeuds : [])).filter((n) => n && n.metadata);
        const deLaLecon = (n) => (Array.isArray(n.metadata.objectifs) ? n.metadata.objectifs : []).filter((o) => o && sansTrou(o.texte));
        const lecons = noeuds.filter((n) => n.type === 'lecon' && deLaLecon(n).length);
        const blocs = noeuds.filter((n) => n.type === 'evaluation' && productionId && n.metadata.productionId === productionId);
        const coches = new Set(blocs.flatMap((n) => (Array.isArray(n.metadata.objectifsServis) ? n.metadata.objectifsServis : [])));
        const textes = (l) => [...new Set(l.map((o) => sansTrou(o.texte)))];
        return {
            verifies: textes(lecons.flatMap(deLaLecon).filter((o) => coches.has(o.id))),
            lecons: lecons.map((n) => ({ titre: sansTrou(n.titre), textes: textes(deLaLecon(n)) })),
            niveau: (blocs.map((n) => n.metadata.niveauCognitif).find(Boolean)) || ''
        };
    }

    /** Les mêmes, lus dans les cartes du cours de la production. */
    function objectifsDeLaCarte(production) {
        const pd = window.planificationDonnees;
        const fiches = (pd.getIndex() || {}).cartes;
        const contenus = pd.lireCartes();
        return objectifsDesCartes(window.GrilleObjectifs.cartesDuCours(fiches, production.coursId || null).map((id) => contenus[id]), production.id);
    }

    window.ProductionParEtapes = { objectifsDesCartes, objectifsDeLaCarte, toutes, refusDuNom, creer, changer, groupesDe, avecEcheance };
})();
