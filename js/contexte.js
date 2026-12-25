/* ===============================
   MODULE: INFORMATIONS CONTEXTUELLES
   Gère l'affichage des informations contextuelles dans l'en-tête principal
   - Dropdown de sélection de cours (Beta 95)
   - Affichage à deux tons du groupe actif (7 nov. 2026)
   =============================== */

(function() {
'use strict';

/**
 * Met à jour l'affichage des informations contextuelles dans l'en-tête principal
 * ✅ BETA 95 : Dropdown de sélection de cours pour multi-cours
 * ✅ BETA 95.2 : Support groupe-cours entities + fallback legacy
 */
function mettreAJourContexteEntete() {
    // Consigne du 12 sept. 2026 (les étiquettes) : les mots du Cadre qui nomment la personne
    // suivent la nature du contexte actif, au même rythme que l'en-tête — au démarrage
    // (initialiserModuleContexte) et à chaque activation (orchestre, changerCoursActif).
    if (typeof appliquerMotsNatureCadre === 'function') appliquerMotsNatureCadre();
    // Lot E (consigne du 12 sept. 2026, 11 h) : la barre de Suivi suit aussi le contexte (« Interventions » n'a pas
    // d'onglet sur un service) — une bascule de contexte ne repasse pas par afficherSection (navigation.js).
    if (typeof rafraichirSousNavigationSelonContexte === 'function') rafraichirSousNavigationSelonContexte();
    // Orthopédagogie, lot 1 (2 déc. 2026) : la vue d'orthopédagogie se déduit du contexte actif (elle s'ouvre d'office
    // sur un service, se retire sur un cours). Même chemin commun que la barre de Suivi ; rien n'est écrit.
    if (window.HoteOrthopedagogie) window.HoteOrthopedagogie.suivreContexte();
    rafraichirAffichageGroupeEntete();
}

/**
 * « Le nouvel en-tête » (7 nov. 2026) — l'affichage à deux tons du groupe actif.
 * Le <select> natif est transparent, posé sur cet affichage : on y recopie le libellé
 * de l'option choisie, en deux parties portées par ses attributs data-principal
 * (« 601-101-MQ · gr. 00007 », blanc demi-gras) et data-secondaire (« Mar-Ven · A26 »,
 * plus pâle), posés par peuplerDropdownGroupeCoursActif (trimestre-v2-orchestre.js).
 * Appelée ici (chemin commun des bascules de contexte) et sur 'change' du select :
 * une affectation de select.value n'émet aucun événement.
 * La date et l'avis d'horaire qui occupaient l'en-tête sont retirés (même lot).
 */
function rafraichirAffichageGroupeEntete() {
    const select = document.getElementById('selectGroupeCoursHeader');
    const elPrincipal = document.getElementById('groupe-affichage-principal');
    const elSecondaire = document.getElementById('groupe-affichage-secondaire');
    if (!select || !elPrincipal || !elSecondaire) return;
    const option = select.options[select.selectedIndex] || null;
    const principal = option ? (option.getAttribute('data-principal') || option.textContent || '') : '';
    const secondaire = option ? (option.getAttribute('data-secondaire') || '') : '';
    elPrincipal.textContent = principal.trim();
    elSecondaire.textContent = secondaire.trim();
}

/**
 * Change le cours actif depuis le dropdown de l'en-tête
 * ✅ BETA 95 : Nouveau pour supporter multi-cours
 * ✅ BETA 95.2 : Support groupe-cours entities
 *
 * @param {string} id - ID du groupe-cours ou cours à activer
 * @param {boolean} [estGroupeCours=false] - true si c'est un groupe-cours Beta 95.2
 */
function changerCoursDepuisEntete(id, estGroupeCours) {
    if (!id) return;


    if (estGroupeCours) {
        // 🆕 BETA 95.2 : Mode groupe-cours
        const trimestres = db.getSync('trimestres', []);
        const trimestreActif = trimestres.find(t => t.actif);
        if (!trimestreActif) {
            console.warn('[Contexte] Aucun trimestre actif');
            return;
        }

        const cleGC = `${trimestreActif.id.toLowerCase()}_groupesCours`;
        const groupesCours = db.getSync(cleGC, []);
        const gcSelectionne = groupesCours.find(gc => gc.id === id);

        if (!gcSelectionne) {
            console.warn('[Contexte] Groupe-cours non trouvé:', id);
            return;
        }

        // Mettre à jour le flag actif
        groupesCours.forEach(gc => gc.actif = (gc.id === id));
        db.setSync(cleGC, groupesCours);

        // Mettre à jour groupeCoursActif
        db.setSync('groupeCoursActif', {
            id: gcSelectionne.id,
            trimestreId: gcSelectionne.trimestreId,
            coursId: gcSelectionne.coursId,
            enseignantId: gcSelectionne.enseignantId,
            horaireId: gcSelectionne.horaireId,
            groupe: gcSelectionne.groupeNum
        });

        // Synchroniser vers infoCours pour compatibilité
        if (typeof GroupeCoursEntite !== 'undefined' && typeof GroupeCoursEntite.synchroniserInfoCours === 'function') {
            GroupeCoursEntite.synchroniserInfoCours(id).then(() => {
            }).catch(e => {
                console.warn('[Contexte] Erreur sync infoCours:', e);
            });
        } else {
            // Fallback : construire infoCours manuellement
            const cours = db.getSync('cours', []);
            const enseignants = db.getSync('enseignants', []);
            const coursInfo = cours.find(c => c.id === gcSelectionne.coursId) || {};
            const enseignant = enseignants.find(e => e.id === gcSelectionne.enseignantId) || {};

            const infoCours = {
                id: gcSelectionne.id,
                trimestreId: gcSelectionne.trimestreId || trimestreActif.id,
                sigle: coursInfo.codeCours || (coursInfo.nature === 'service' ? coursInfo.nomCours : '') || '',
                codeCours: coursInfo.codeCours || (coursInfo.nature === 'service' ? coursInfo.nomCours : '') || '',
                titre: coursInfo.nomCours || '',
                nomCours: coursInfo.nomCours || '',
                groupe: gcSelectionne.groupeNum || '00001',
                prenomEnseignant: enseignant.prenom || '',
                nomEnseignant: enseignant.nom || '',
                pratiqueId: gcSelectionne.pratiqueId
            };
            db.setSync('infoCours', infoCours);
        }


    } else {
        // Mode legacy (listeCours)
        const listeCours = db.getSync('cours', []);
        const coursSelectionne = listeCours.find(c => c.id === id);

        if (!coursSelectionne) {
            console.warn('[Contexte] Cours non trouvé:', id);
            return;
        }

        // Mettre à jour infoCours
        db.setSync('infoCours', coursSelectionne);

        // Mettre à jour le flag actif dans listeCours
        listeCours.forEach(c => c.actif = (c.id === id));
        db.setSync('cours', listeCours);

    }

    // Mettre à jour l'en-tête (pratique peut changer)
    mettreAJourContexteEntete();

    // Rafraîchir les vues qui dépendent du cours actif
    rafraichirVuesApresCours();
}

/**
 * Rafraîchit les vues après changement de cours
 * ✅ BETA 95 : Nouveau
 * ✅ BETA 95.2 : Rafraîchit aussi la liste groupe-cours
 */
function rafraichirVuesApresCours() {

    // 🆕 BETA 95.2 : Rafraîchir la liste des groupe-cours dans l'UI
    if (typeof chargerListeGroupeCoursV2 === 'function') {
        try {
            chargerListeGroupeCoursV2();
        } catch (e) {
            console.warn('   ⚠️ Erreur rafraîchissement liste groupe-cours:', e);
        }
    }

    // Rafraîchir le tableau de bord aperçu
    // 1.294, lot B (#470) : dessiné seulement s'il est à l'écran ; sinon, seules ses données sont préparées.
    if (typeof chargerTableauBordApercu === 'function') {
        try {
            window.actualiserSuiviGroupe();
        } catch (e) {
            console.warn('   ⚠️ Erreur rafraîchissement tableau de bord:', e);
        }
    }

    // Rafraîchir la liste des étudiants (nom correct de la fonction)
    if (typeof rechargerListeEtudiants === 'function') {
        try {
            rechargerListeEtudiants();
        } catch (e) {
            console.warn('   ⚠️ Erreur rafraîchissement liste étudiants:', e);
        }
    }

    // Rafraîchir le dropdown V2 si présent (section Réglages)
    if (typeof chargerDropdownCoursV2 === 'function') {
        try {
            chargerDropdownCoursV2();
        } catch (e) {
            console.warn('   ⚠️ Erreur rafraîchissement dropdown V2:', e);
        }
    }

    // 🆕 BETA 95 : Rafraîchir l'affichage des séances horaire du nouveau cours
    // Interface V2 (trimestre-v2.js) - prioritaire
    if (typeof chargerSeancesV2 === 'function') {
        try {
            chargerSeancesV2();
        } catch (e) {
            console.warn('   ⚠️ Erreur rafraîchissement séances V2:', e);
        }
    }
    // Interface legacy (horaire.js) - fallback
    if (typeof afficherSeancesExistantes === 'function') {
        try {
            afficherSeancesExistantes();
        } catch (e) {
            console.warn('   ⚠️ Erreur rafraîchissement séances horaire:', e);
        }
    }

    // 🆕 BETA 95 : Régénérer les séances complètes pour le nouveau cours
    if (typeof genererSeancesCompletes === 'function') {
        try {
            genererSeancesCompletes(null);
        } catch (e) {
            console.warn('   ⚠️ Erreur régénération séances complètes:', e);
        }
    }

    // 🆕 BETA 95 : Rafraîchir la vue calendrier
    if (typeof afficherCalendrierScolaire === 'function') {
        try {
            afficherCalendrierScolaire();
        } catch (e) {
            console.warn('   ⚠️ Erreur rafraîchissement calendrier:', e);
        }
    }

    // 🆕 BETA 95 : Rafraîchir le cadre calendrier V2
    if (typeof chargerCadreCalendrierV2 === 'function') {
        try {
            chargerCadreCalendrierV2();
        } catch (e) {
            console.warn('   ⚠️ Erreur rafraîchissement cadre calendrier V2:', e);
        }
    }

    // 🆕 BETA 96.1 : Rafraîchir le tirage au sort si actif
    if (typeof window.initialiserTirage === 'function') {
        try {
            window.initialiserTirage();
        } catch (e) {
            console.warn('   ⚠️ Erreur rafraîchissement tirage:', e);
        }
    } else {
    }

    // Notification de succès
    notifications.succes('Cours changé');
}

/**
 * Initialise le module de contexte
 * Appelé par main.js au chargement
 */
function initialiserModuleContexte() {
    mettreAJourContexteEntete();
    const select = document.getElementById('selectGroupeCoursHeader');
    if (select) select.addEventListener('change', rafraichirAffichageGroupeEntete);
}

// Exporter les fonctions
window.mettreAJourContexteEntete = mettreAJourContexteEntete;
window.rafraichirAffichageGroupeEntete = rafraichirAffichageGroupeEntete;
window.initialiserModuleContexte = initialiserModuleContexte;
window.changerCoursDepuisEntete = changerCoursDepuisEntete;
window.rafraichirVuesApresCours = rafraichirVuesApresCours;


})();
