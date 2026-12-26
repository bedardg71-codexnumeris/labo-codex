/* ===============================
   MODULE 09-VUE: VUE CALENDAIRE DES PRÉSENCES
   Index: 60 17-10-2025 → Refonte après modularisation
   
   ⚠️ AVERTISSEMENT ⚠️
   Ce module gère l'affichage du calendrier scolaire dans
   la section Calendrier › Calendrier scolaire.
   
   Contenu de ce module:
   - Génération des semaines scolaires
   - Génération du calendrier visuel mensuel
   - Affichage des jours de cours, congés, reprises
   - Légende et statistiques
   - Illumination interactive des semaines
   =============================== */

(function() {
'use strict';

/* ===============================
   DÉPENDANCES DE CE MODULE
   
   Modules requis (doivent être chargés AVANT):
   - config.js : Variables globales
   - trimestre.js : Données du trimestre (localStorage)
   
   Fonctions utilisées:
   - echapperHtml() (depuis config.js)
   
   Éléments HTML requis:
   - #calendrier-vue : Section calendaire
   - #conteneur-calendrier : Conteneur du calendrier (dans la carte)
   
   LocalStorage utilisé:
   - 'cadreCalendrier' : Object avec dates clés du trimestre
   - 'journeesSansCours' : Array des congés/fériés/journées personnelles (fusion #374)
   - 'seancesHoraire' : Array des séances (pour déterminer jours de cours)
   
   MODULES DÉPENDANTS:
   - Module présences/saisie : Utilisera le calendrier pour saisie
   
   ÉVÉNEMENTS:
   - mouseover/mouseout sur les jours : illumination de semaine
   - click sur les jours : sélection de date (à implémenter si nécessaire)
   
   COMPATIBILITÉ:
   - ES6+ requis
   - Navigateurs modernes
   - Pas de dépendances externes
   =============================== */

/* ===============================
   🚀 INITIALISATION DU MODULE
   =============================== */

/**
 * Initialise le module de vue calendaire
 * Appelée automatiquement par main.js au chargement
 * 
 * FONCTIONNEMENT:
 * 1. Vérifie que les éléments DOM existent (section active)
 * 2. Génère et affiche le calendrier scolaire
 * 
 * RETOUR:
 * - Sortie silencieuse si les éléments n'existent pas
 */
function initialiserModuleVueCalendaire() {

    // Vérifier que nous sommes dans la bonne section
    const conteneurCalendrier = document.getElementById('calendrier-vue');
    if (!conteneurCalendrier) {
        return;
    }

    // Afficher le calendrier scolaire
    afficherCalendrierScolaire();

}

/* ===============================
   FONCTIONS UTILITAIRES DATES
   =============================== */

/**
 * Crée une date locale (évite les problèmes de timezone)
 * @param {string} dateStr - Date au format YYYY-MM-DD
 * @returns {Date} - Objet Date en heure locale
 */
function creerDateLocale(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') {
        console.warn('⚠️  creerDateLocale appelée avec une valeur invalide:', dateStr);
        return new Date();
    }

    const parties = dateStr.split('-');
    const annee = parseInt(parties[0], 10);
    const mois = parseInt(parties[1], 10);
    const jour = parseInt(parties[2], 10);
    return new Date(annee, mois - 1, jour);
}

/**
 * Formate une date en YYYY-MM-DD
 * @param {Date} date - Objet Date
 * @returns {string} - Date formatée
 */
function calendrierVue_formaterDate(date) {
    const annee = date.getFullYear();
    const mois = String(date.getMonth() + 1).padStart(2, '0');
    const jour = String(date.getDate()).padStart(2, '0');
    return annee + '-' + mois + '-' + jour;
}

/**
 * Obtient le nom du jour
 * @param {Date} date - Objet Date
 * @returns {string} - Nom du jour
 */
function obtenirNomJour(date) {
    const jours = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    return jours[date.getDay()];
}


/* ===============================
   🎨 GÉNÉRATION HTML DU CALENDRIER
   =============================== */

/**
 * Détermine le statut d'un jour (type, classe CSS, label)
 * @param {string} dateStr - Date au format YYYY-MM-DD
 * @param {Object} config - Configuration du calendrier
 * @param {Object} mapSemaines - Map date -> numéro de semaine
 * @returns {Object} - {type, classe, label}
 */
function obtenirStatutJour(dateStr, calendrierComplet) {
    // Lire les infos depuis le calendrier complet (source unique)
    const infosJour = calendrierComplet[dateStr];

    // Si la date n'existe pas dans le calendrier, retourner vide
    if (!infosJour) {
        return { type: 'vide', classe: '', label: '', numeroSemaine: null };
    }

    // Déterminer le label selon le type de jour
    let label = '';

    // 🆕 BETA 95 : Afficher le nom de l'événement pour les congés/reprises
    if (infosJour.statut === 'conge' && infosJour.motif) {
        // Congé personnel : afficher motif + numéro de sem (le rôle compte normalement)
        // Congé institutionnel : afficher motif seul (pas d'indice de sem par définition)
        if (infosJour.categorieEvenement === 'personnel' && infosJour.numeroSemaine) {
            label = 'S' + infosJour.numeroSemaine + ' · ' + infosJour.motif;
        } else {
            label = infosJour.motif;
        }
    } else if (infosJour.statut === 'reprise' && infosJour.jourRemplace) {
        // Afficher "Reprise" ou le jour remplacé
        label = 'Reprise ' + infosJour.jourRemplace;
    } else if (infosJour.numeroSemaine) {
        label = 'Sem. ' + infosJour.numeroSemaine;
    }

    if (infosJour.statut === 'semaine-examens') {
        label = 'Examen';
    } else if (infosJour.statut === 'semaine-planification') {
        label = 'Planif.';
    }
    
    // Mapper les statuts aux types utilisés par l'affichage
    const mapStatuts = {
        'weekend': 'weekend',
        'conge': 'conge',
        'reprise': 'reprise',
        'cours': 'cours',
        'jour-ouvrable': 'jour-ouvrable',
        'semaine-examens': 'examens',
        'semaine-planification': 'planification',
        'hors-cours': 'vide'
    };

    const type = mapStatuts[infosJour.statut] || 'cours';

    // 🆕 BETA 95.6 : Vérifier si c'est un jour de cours avec horaire du GROUPE-COURS ACTIF
    // Chaque groupe peut avoir un horaire différent (Lun-Jeu vs Mar-Ven)
    const seances = typeof obtenirSeancesHoraire === 'function'
        ? obtenirSeancesHoraire()
        : db.getSync('seancesHoraire', []);
    // Comparer en minuscules (seance.jour = "lundi", infosJour.jourSemaine = "Lundi")
    const jourSemaineLower = infosJour.jourSemaine ? infosJour.jourSemaine.toLowerCase() : '';
    const estCoursReel = seances.some(function(seance) {
        return seance.jour && seance.jour.toLowerCase() === jourSemaineLower;
    });

    // 🆕 BETA 95.6 : Logique améliorée
    // - Si jour potentiel (cours ou jour-ouvrable) ET dans l'horaire du groupe actif → cours-reel
    // - Si jour potentiel MAIS pas dans l'horaire du groupe actif → jour-ouvrable
    // - Sinon → type original (weekend, congé, etc.)
    let typeFinal = type;
    if (type === 'cours' || type === 'jour-ouvrable') {
        typeFinal = estCoursReel ? 'cours-reel' : 'jour-ouvrable';
    }
    
    return {
        type: typeFinal,
        classe: 'cal-' + typeFinal,
        label: label,
        numeroSemaine: infosJour.numeroSemaine || null,
        categorieEvenement: infosJour.categorieEvenement || null
    };
}

/**
 * Beta 99.30 : Construit une Map<date, Array<{titre, id}>> des échéances de
 * production pour le groupe-cours actif. Ne garde que les échéances assignées
 * (case "consignes transmises" cochée). Retourne une Map vide si pas de GC actif.
 */
function construireMapEcheancesProductions() {
    const map = new Map();
    try {
        // Source fiable du GC actif : flag `actif` dans la collection namespacée
        // (le raccourci global `groupeCoursActif` peut être obsolète).
        const groupesCours = db.getSync(cle('groupesCours'), []) || [];
        const gcActif = Array.isArray(groupesCours) ? groupesCours.find(function(gc) { return gc && gc.actif; }) : null;
        const gcId = gcActif && gcActif.id;
        if (!gcId) return map;

        const productions = db.getSync(cle('productions'), []) || [];
        if (!Array.isArray(productions)) return map;

        productions.forEach(function(p) {
            if (!p) return;
            // Lecture stricte : on n'utilise pas le fallback `production.dateEcheance`
            // legacy quand `echeancesParGroupe` existe (sinon une date d'un autre
            // groupe pourrait fuiter pour un GC sans entrée explicite).
            let date = null;
            let assignee = false;
            if (p.echeancesParGroupe && p.echeancesParGroupe[gcId]) {
                const entree = p.echeancesParGroupe[gcId];
                date = entree.date || null;
                assignee = entree.assignee !== false;
            } else if (!p.echeancesParGroupe && p.dateEcheance) {
                date = p.dateEcheance;
                assignee = true;
            }
            if (!date || !assignee) return;
            const liste = map.get(date) || [];
            liste.push({ titre: p.titre || p.nom || p.id || '(sans titre)', id: p.id });
            map.set(date, liste);
        });
    } catch (e) {
        console.warn('[Calendrier-Vue] Erreur construction échéances:', e);
    }
    return map;
}

/**
 * #1084, entrée 7.92 (lot C de la 1.287, 23 déc. 2026) : les rencontres du service actif, par jour. La règle (service
 * seulement, contexte actif, sans les brouillons, titre qui tient en mode anonymisé) vit dans interventions.js ; ici on
 * ne fait que la lire. Dans un cours, ou sans le module : une Map vide, et le calendrier ne change pas.
 * @returns {Map<string, Array<{id: string, titre: string}>>}
 */
function construireMapRencontresService() {
    try {
        if (typeof window.rencontresDuServiceParDate === 'function') return window.rencontresDuServiceParDate();
    } catch (e) {
        console.warn('[Calendrier-Vue] Erreur construction rencontres:', e);
    }
    return new Map();
}

// Mots du calendrier d'un service. PROPOSÉS (lot C de la 1.287), à valider par Grégoire.
const TEXTES_RENCONTRES_CALENDRIER = {
    legende: 'Rencontre',
    une: function(titre) { return 'Rencontre : ' + titre; },
    plusieurs: function(n, titres) { return n + ' rencontres · ' + titres.join(' · '); }
};

/**
 * #1084 (7.92) : ce qu'un jour de rencontre ajoute à sa cellule, ou null. Un badge, avec le nombre à partir de deux ;
 * l'infobulle, à la suite de celle de l'échéance du même jour ; le geste. Une infobulle ne se lit pas au toucher :
 * toucher le jour ouvre Suivi › Rencontres, et la cible est la cellule entière (le badge reste en pointer-events: none).
 * Ce geste prend le pas sur la saisie des présences du jour.
 * @param {Map} [mapRencontres]
 * @param {string} dateStr
 * @param {string} titleEcheance - l'attribut title déjà composé pour l'échéance (échappé), ou ''
 * @returns {{badge: string, title: string, action: string}|null}
 */
function marqueRencontresDuJour(mapRencontres, dateStr, titleEcheance) {
    const rencontres = mapRencontres ? mapRencontres.get(dateStr) : null;
    if (!rencontres || !rencontres.length) return null;
    const titres = rencontres.map(function(r) { return r.titre; });
    const plusieurs = rencontres.length > 1;
    const infobulle = plusieurs
        ? TEXTES_RENCONTRES_CALENDRIER.plusieurs(rencontres.length, titres)
        : TEXTES_RENCONTRES_CALENDRIER.une(titres[0]);
    const dejaDit = titleEcheance ? titleEcheance.slice(' title="'.length, -1) + ' · ' : '';
    return {
        badge: '<span class="cal-rencontre-badge"' + (plusieurs ? ' data-count="' + rencontres.length + '"' : '') + '>' + (plusieurs ? String(rencontres.length) : '') + '</span>',
        title: ' title="' + dejaDit + echapperHtml(infobulle) + '"',
        action: ' data-action="naviguerVers" data-param="suivi" data-param2="rencontres"'
    };
}

/** #1084 (7.92) : l'entrée « Rencontre » de la légende, sur un service seulement (dans un cours, la légende ne change pas). */
function legendeRencontreHtml() {
    if (typeof window.contexteActifEstService !== 'function' || !window.contexteActifEstService()) return '';
    return '<div class="calendrier-legende-item" data-legende="rencontre">'
        + '<div class="calendrier-legende-badge calendrier-legende-badge-echeance"><span class="cal-rencontre-badge cal-rencontre-badge-legende"></span></div>'
        + '<span class="calendrier-legende-label">' + echapperHtml(TEXTES_RENCONTRES_CALENDRIER.legende) + '</span>'
        + '</div>';
}

/**
 * Génère le HTML d'un mois de calendrier
 * @param {number} annee - Année
 * @param {number} mois - Mois (1-12)
 * @param {Object} calendrierComplet - Calendrier complet (source unique)
 * @param {Map} [mapEcheances] - Map<date YYYY-MM-DD, Array<{titre,id}>> des échéances
 * @param {Map} [mapRencontres] - Map<date YYYY-MM-DD, Array<{titre,id}>> des rencontres d'un service (#1084, 7.92)
 * @returns {string} - HTML du calendrier mensuel
 */
function genererHtmlMois(annee, mois, calendrierComplet, mapEcheances, mapRencontres) {
    const nomsJours = ['DIM', 'LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM'];
    const nomsMois = ['', 'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
        'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

    const premierJour = new Date(annee, mois - 1, 1);
    const dernierJour = new Date(annee, mois, 0);
    const jourSemaineDebut = premierJour.getDay();
    const nombreJours = dernierJour.getDate();

    let html = '<div class="calendrier-conteneur">';
    html += '<h3 class="calendrier-titre-mois">';
    html += nomsMois[mois] + ' ' + annee;
    html += '</h3>';
    html += '<table class="calendrier-tableau">';
    html += '<thead><tr>';

    // En-tête des jours
    for (let i = 0; i < nomsJours.length; i++) {
        const jour = nomsJours[i];
        const estWeekendHeader = (jour === 'DIM' || jour === 'SAM');
        const couleur = estWeekendHeader ? 'var(--gris-moyen)' : 'var(--accent-primaire)';
        html += '<th class="calendrier-jour-header" style="color: ' + couleur + ';">' + jour + '</th>';
    }

    html += '</tr></thead><tbody><tr>';

    // Cellules vides avant le premier jour
    for (let i = 0; i < jourSemaineDebut; i++) {
        html += '<td></td>';
    }

    // Jours du mois
    for (let jour = 1; jour <= nombreJours; jour++) {
        const dateStr = calendrierVue_formaterDate(new Date(annee, mois - 1, jour));

        const statut = obtenirStatutJour(dateStr, calendrierComplet);
        const jourSemaine = (jourSemaineDebut + jour - 1) % 7;

        // Couleurs selon le statut
        // 🆕 BETA 91: Déterminer la classe CSS selon le statut
        let classeJour = 'calendrier-jour';
        let estCliquable = false;

        if (statut.type === 'weekend') {
            classeJour += ' calendrier-jour-weekend';
        } else if (statut.type === 'examens') {
            classeJour += ' calendrier-jour-examens';
        } else if (statut.type === 'planification') {
            classeJour += ' calendrier-jour-planification';
        } else if (statut.type === 'conge') {
            classeJour += ' calendrier-jour-conge';
            if (statut.categorieEvenement === 'personnel') {
                classeJour += ' calendrier-jour-conge-personnel';
            }
        } else if (statut.type === 'reprise') {
            classeJour += ' calendrier-jour-reprise';
        } else if (statut.type === 'cours-reel') {
            classeJour += ' calendrier-jour-cours-reel';
            estCliquable = true;
        } else if (statut.type === 'jour-ouvrable') {
            // 🆕 BETA 95.6 : Jour ouvrable mais pas de cours pour CE groupe
            classeJour += ' calendrier-jour-ouvrable';
            estCliquable = false; // Pas cliquable car pas de cours à saisir
        } else if (statut.type === 'cours') {
            // Fallback pour compatibilité
            classeJour += ' calendrier-jour-ouvrable';
            estCliquable = true;
        }

        // Aujourd'hui ?
        const aujourdHui = calendrierVue_formaterDate(new Date());
        if (dateStr === aujourdHui) {
            classeJour += ' calendrier-aujourd-hui';
        }

        const numSemaine = statut.numeroSemaine || '';
        let actionAttr = estCliquable ? ' data-action="ouvrirSaisiePresence" data-param="' + dateStr + '"' : '';

        // Beta 99.30 : préparer infos du badge d'échéance (groupe-cours actif)
        // Le tooltip est posé sur le <td> entier pour que le hover sur le coin
        // (zone du badge, qui est en pointer-events:none) fonctionne aussi.
        let badgeHtml = '';
        let titleAttr = '';
        if (mapEcheances && mapEcheances.has(dateStr)) {
            const liste = mapEcheances.get(dateStr);
            const titres = liste.map(function(e) { return e.titre; });
            const tooltip = liste.length === 1
                ? 'Échéance : ' + titres[0]
                : liste.length + ' productions à remettre · ' + titres.join(' · ');
            const dataCount = liste.length > 1 ? ' data-count="' + liste.length + '"' : '';
            const contenu = liste.length > 1 ? String(liste.length) : '';
            badgeHtml = '<span class="cal-echeance-badge"' + dataCount + '>' + contenu + '</span>';
            titleAttr = ' title="' + echapperHtml(tooltip) + '"';
        }

        // #1084 (7.92) : sur un service, la marque d'un jour de rencontre (badge, infobulle, geste).
        const marque = marqueRencontresDuJour(mapRencontres, dateStr, titleAttr);
        if (marque) {
            badgeHtml += marque.badge;
            titleAttr = marque.title;
            classeJour += ' calendrier-jour-rencontre';
            actionAttr = marque.action;
        }

        html += '<td class="' + classeJour + '" ';
        html += 'data-date="' + dateStr + '" ';
        html += 'data-semaine="' + numSemaine + '" ';
        html += 'data-type="' + statut.type + '"';
        html += titleAttr;
        html += actionAttr + '>';
        html += '<div class="cal-texte-moyen">' + jour + '</div>';

        if (statut.label) {
            html += '<div class="cal-texte-mini-fade">' + statut.label + '</div>';
        }

        html += badgeHtml;

        html += '</td>';

        // Nouvelle ligne chaque dimanche
        if (jourSemaine === 6 && jour < nombreJours) {
            html += '</tr><tr>';
        }
    }

    // Cellules vides après le dernier jour
    const jourSemaineFin = dernierJour.getDay();
    for (let i = jourSemaineFin; i < 6; i++) {
        html += '<td></td>';
    }

    html += '</tr></tbody></table></div>';

    return html;
}

/* ===============================
   ✨ INTERACTIONS VISUELLES
   =============================== */

/**
 * Illumine tous les jours d'une semaine au survol
 * @param {string} dateStr - Date au format YYYY-MM-DD
 */
function illuminerSemaineAmelioree(dateStr) {
    const cellule = document.querySelector('[data-date="' + dateStr + '"]');
    if (!cellule) {
        return;
    }

    const numSemaine = cellule.getAttribute('data-semaine');
    if (!numSemaine) {
        return;
    }

    const joursSemaine = document.querySelectorAll('[data-semaine="' + numSemaine + '"]');
    joursSemaine.forEach(function (jour) {
        jour.style.outline = '3px solid var(--orange-accent)';
        jour.style.outlineOffset = '-3px';
        jour.style.zIndex = '10';
    });
}

/**
 * Désillumne toutes les semaines
 */
function desilluminerSemaines() {
    const tousLesJours = document.querySelectorAll('td[data-semaine]');
    tousLesJours.forEach(function (jour) {
        jour.style.outline = '';
        jour.style.outlineOffset = '';
        jour.style.zIndex = '';
    });
}

/* ===============================
   AFFICHAGE PRINCIPAL DU CALENDRIER
   =============================== */

/**
 * Affiche le calendrier scolaire complet
 * 
 * FONCTIONNEMENT:
 * 1. Récupère la configuration du calendrier depuis localStorage
 * 2. Génère les semaines scolaires
 * 3. Crée une map date -> numéro de semaine
 * 4. Génère le HTML des mois à afficher
 * 5. Ajoute les statistiques et la légende
 * 6. Injecte le tout dans le DOM
 */
// PROPOSÉ (lot « Vue simple », 9 nov. 2026 ; à valider par Grégoire) : un trimestre sans dates — né en vue simple, par
// exemple — montrait les mois vides d'août à décembre 2025. Il dit maintenant ce qui manque et où le donner.
const TEXTE_CALENDRIER_SANS_DATES = 'Le calendrier se construit à partir des dates de ton trimestre, et ce trimestre n\'en a pas encore. Tu peux les donner dans Cadre › Trimestre.';

/** Sans date de début : la phrase et le chemin, à la place des mois vides. @returns {boolean} vrai si la phrase a été posée */
function direCalendrierSansDates(cadreCalendrier) {
    const conteneur = document.getElementById('conteneur-calendrier');
    if (cadreCalendrier.dateDebut || cadreCalendrier.debutTrimestre || !conteneur) return false;   // `debutTrimestre` : l'ancien nom, encore lu par trimestre-v2.js
    conteneur.innerHTML = '<p class="cal-sans-dates">' + echapperHtml(TEXTE_CALENDRIER_SANS_DATES) + '</p>'
        + '<p><button type="button" class="btn btn-principal" data-action="naviguerVers" data-param="calendrier" data-param2="trimestre">Cadre › Trimestre</button></p>';
    return true;
}

function afficherCalendrierScolaire() {
    // Récupérer les paramètres depuis db.getSync (namespacés par trimestre)
    const cadreCalendrier = db.getSync(cle('cadreCalendrier'), {}) || {};
    if (direCalendrierSansDates(cadreCalendrier)) return;
    dessinerCalendrierScolaire(cadreCalendrier);
}

/** Le calendrier d'un trimestre qui a ses dates (le corps d'`afficherCalendrierScolaire` d'avant le lot « Vue simple »). */
function dessinerCalendrierScolaire(cadreCalendrier) {
    // #374 (5 août 2026) : clé unique journeesSansCours — utilisée plus bas
    // pour les congés avec reprise (cf. congesAvecReprise).
    const tousEvenements = db.getSync(cle('journeesSansCours'), []);

    // Utiliser le calendrier complet (source unique)
    const calendrierComplet = obtenirCalendrierComplet();

    // #366 (relais 4 août 2026) : statistiques par la fonction pure PARTAGÉE
    // (trimestre-v2.js) sur le MÊME calendrier — fini la lecture DOM d'ids
    // inexistants (`nombreSemaines`/`nombreJoursCours`) dont le repli
    // silencieux affichait 15/75 quelles que soient les données. Sans
    // calendrier : état vide explicite (—), jamais un chiffre inventé.
    const statsCalendrier = (typeof calculerStatistiquesCalendrier === 'function')
        ? calculerStatistiquesCalendrier(calendrierComplet)
        : null;
    const nombreSemainesReel = statsCalendrier ? statsCalendrier.semaines : '—';
    const nombreJoursReel = statsCalendrier ? statsCalendrier.joursCours : '—';

    // Beta 99.30 : construire la carte des échéances pour le groupe-cours actif
    const mapEcheances = construireMapEcheancesProductions();
    const mapRencontres = construireMapRencontresService();   // #1084 (7.92) : vide hors d'un service

    // Déterminer les mois à afficher selon la session (3 sessions : H/E/A)
    // Hiver = janvier–avril, Été = mai–juillet, Automne = août–décembre
    // #393 (24 déc. 2026) : plus de date de repli de 2025 ; `direCalendrierSansDates` a déjà parlé pour un
    // trimestre sans dates, et l'ancien nom `debutTrimestre` est lu comme elle le lit.
    const dateDebut = cadreCalendrier.dateDebut || cadreCalendrier.debutTrimestre;
    if (!dateDebut) return;
    const moisDebut = parseInt(dateDebut.split('-')[1], 10);
    const session = window.sessionDepuisMois ? window.sessionDepuisMois(moisDebut)
                  : ((moisDebut >= 1 && moisDebut <= 6) ? 'H' : 'A');
    const annee = parseInt(dateDebut.split('-')[0], 10);
    const moisAAfficher = session === 'A' ? [8, 9, 10, 11, 12]
                        : session === 'E' ? [5, 6, 7]
                        : [1, 2, 3, 4, 5];

    // Générer le HTML du calendrier complet
    let htmlCalendrier = '<div class="cal-grid-2col">';

    // Générer les mois
    for (let i = 0; i < moisAAfficher.length; i++) {
        htmlCalendrier += genererHtmlMois(annee, moisAAfficher[i], calendrierComplet, mapEcheances, mapRencontres);
    }

    // Fermer la grille des mois
    htmlCalendrier += '</div>';

    // 🔧 #344 (2 juillet 2026, décision Grégoire 29 juin) : carte Légende
    // FUSIONNÉE (légende des couleurs + les 3 métriques), remontée EN HAUT
    // de la page à la place des 3 cartes métriques retirées. Deux colonnes
    // qui s'empilent en étroit (.calendrier-legende-fusion, styles.css).
    const congesAvecReprise = tousEvenements.filter(function (evt) {
        return evt.dateReprise && evt.dateReprise !== '';
    }).length;

    let htmlLegende = '<div class="calendrier-legende">';
    htmlLegende += '<h3 class="calendrier-titre-mois">Légende</h3>';
    htmlLegende += '<div class="calendrier-legende-fusion">';
    htmlLegende += '<div class="calendrier-legende-grille">';

    htmlLegende += '<div class="calendrier-legende-item">';
    htmlLegende += '<div class="calendrier-legende-badge" style="background: var(--jour-cours-reel-bg); border: 2px solid var(--bleu-moyen);"></div>';
    htmlLegende += '<span class="calendrier-legende-label"><strong>Jour de cours régulier</strong></span>';
    htmlLegende += '</div>';

    htmlLegende += '<div class="calendrier-legende-item">';
    htmlLegende += '<div class="calendrier-legende-badge cal-carte-blanche"></div>';
    htmlLegende += '<span class="calendrier-legende-label">Jour ouvrable</span>';
    htmlLegende += '</div>';

    htmlLegende += '<div class="calendrier-legende-item">';
    htmlLegende += '<div class="calendrier-legende-badge" style="background: var(--weekend-bg);"></div>';
    htmlLegende += '<span class="calendrier-legende-label">Weekend</span>';
    htmlLegende += '</div>';

    htmlLegende += '<div class="calendrier-legende-item">';
    htmlLegende += '<div class="calendrier-legende-badge" style="background: var(--conge-bg); border: 2px solid #ef5350;"></div>';
    htmlLegende += '<span class="calendrier-legende-label">Congé prévu</span>';
    htmlLegende += '</div>';

    htmlLegende += '<div class="calendrier-legende-item">';
    htmlLegende += '<div class="calendrier-legende-badge" style="background: var(--reprise-bg); border: 2px solid #ff9800;"></div>';
    htmlLegende += '<span class="calendrier-legende-label">Reprise</span>';
    htmlLegende += '</div>';

    htmlLegende += '<div class="calendrier-legende-item">';
    htmlLegende += '<div class="calendrier-legende-badge" style="background: var(--examens-bg); border: 2px solid #f06292;"></div>';
    htmlLegende += '<span class="calendrier-legende-label">Semaine d\'examens</span>';
    htmlLegende += '</div>';

    htmlLegende += '<div class="calendrier-legende-item">';
    htmlLegende += '<div class="calendrier-legende-badge" style="background: var(--planification-bg); border: 2px solid #ba68c8;"></div>';
    htmlLegende += '<span class="calendrier-legende-label">Semaine de planification</span>';
    htmlLegende += '</div>';

    // Beta 99.30 : entrée légende pour les échéances de production
    htmlLegende += '<div class="calendrier-legende-item">';
    htmlLegende += '<div class="calendrier-legende-badge calendrier-legende-badge-echeance"><span class="cal-echeance-badge cal-echeance-badge-legende"></span></div>';
    htmlLegende += '<span class="calendrier-legende-label">Échéance de production</span>';
    htmlLegende += '</div>';

    htmlLegende += legendeRencontreHtml();   // #1084 (7.92) : vide hors d'un service

    htmlLegende += '</div>'; // fin .calendrier-legende-grille (colonne gauche)

    // Colonne droite : les 3 métriques (format harmonisé texte gauche / chiffre droite)
    htmlLegende += '<div class="calendrier-legende-metriques">';

    htmlLegende += '<div>';
    htmlLegende += '<div class="u-flex-between">';
    htmlLegende += '<span class="cal-texte-gris">Semaines scolaires</span>';
    htmlLegende += '<strong class="cal-valeur-grande-bleu">' + nombreSemainesReel + '</strong>';
    htmlLegende += '</div>';
    htmlLegende += '</div>';

    htmlLegende += '<div>';
    htmlLegende += '<div class="u-flex-between">';
    htmlLegende += '<span class="cal-texte-gris">Jours de cours</span>';
    htmlLegende += '<strong class="cal-valeur-grande-bleu">' + nombreJoursReel + '</strong>';
    htmlLegende += '</div>';
    htmlLegende += '</div>';

    htmlLegende += '<div>';
    htmlLegende += '<div class="u-flex-between">';
    htmlLegende += '<span class="cal-texte-gris">Congés avec reprise</span>';
    htmlLegende += '<strong class="cal-valeur-grande-bleu">' + congesAvecReprise + '</strong>';
    htmlLegende += '</div>';
    htmlLegende += '</div>';

    htmlLegende += '</div>'; // fin .calendrier-legende-metriques (colonne droite)
    htmlLegende += '</div>'; // fin .calendrier-legende-fusion

    htmlLegende += '<p class="calendrier-legende-astuce">';
    htmlLegende += '<strong>Astuce :</strong> Sur ordinateur, survole un jour pour mettre sa semaine en évidence.';
    htmlLegende += '</p>';
    htmlLegende += '</div>'; // fin .calendrier-legende

    htmlCalendrier = htmlLegende + htmlCalendrier;

    // Injecter dans le DOM
    const conteneurCalendrier = document.getElementById('calendrier-vue');
    if (conteneurCalendrier) {
        const carteCalendrier = conteneurCalendrier.querySelector('.carte') || conteneurCalendrier;
        const conteneur = carteCalendrier.querySelector('#conteneur-calendrier');

        if (conteneur) {
            conteneur.innerHTML = htmlCalendrier;

            // Délégation mouseover/mouseout pour illumination de semaine
            // (remplace onmouseenter/onmouseleave inline — ces événements ne bubblent pas,
            //  on utilise mouseover/mouseout qui bubblent)
            conteneur.addEventListener('mouseover', function(e) {
                var td = e.target.closest('td[data-date]');
                if (td) illuminerSemaineAmelioree(td.getAttribute('data-date'));
            });
            conteneur.addEventListener('mouseout', function(e) {
                var td = e.target.closest('td[data-date]');
                if (td) desilluminerSemaines();
            });

        } else {
            console.error('❌ Élément #conteneur-calendrier introuvable');
        }
    } else {
        console.error('❌ Section #calendrier-vue introuvable');
    }
}

/* ===============================
   📌 NOTES D'UTILISATION
   =============================== */

/*
 * ORDRE D'INITIALISATION:
 * 1. Charger le module config.js
 * 2. Charger le module trimestre.js (anciennement calendrier.js)
 * 3. Charger ce module calendrier-vue.js
 * 4. Appeler initialiserModuleVueCalendaire() depuis main.js
 * 
 * LOCALSTORAGE:
 * - 'cadreCalendrier' : Object avec dates clés
 * - 'journeesSansCours' : Array des congés/fériés/journées personnelles (fusion #374)
 * - 'seancesHoraire' : Array des séances (jours de cours)
 * 
 * MODULES DÉPENDANTS:
 * - calendrier-saisie.js : Utilisera le calendrier pour saisir présences
 * 
 * COMPATIBILITÉ:
 * - ES6+ requis
 * - Navigateurs modernes
 * - Pas de dépendances externes
 */

// Exports globaux (utilisés par main.js et HTML inline handlers)
window.initialiserModuleVueCalendaire = initialiserModuleVueCalendaire;
window.afficherCalendrierScolaire = afficherCalendrierScolaire;
window.illuminerSemaineAmelioree = illuminerSemaineAmelioree;
window.desilluminerSemaines = desilluminerSemaines;

})();
