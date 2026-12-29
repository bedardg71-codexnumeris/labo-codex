/**
 * accompagnement.js — Système d'accompagnement unifié (Phase 1 drop-in)
 *
 * Fusionne en un seul moteur les 6 modules historiques :
 *   - tooltips.js                (mode hover)
 *   - fleches-didactiques.js     (mode autoReveal — retiré le 9 déc. 2026 avec ses six flèches,
 *                                  décision de Grégoire ; les clés `accompagnement-vu__*` déjà écrites
 *                                  chez les gens restent, plus rien ne les lit)
 *   - primo-tooltips.js          (mode popup — déclencheur)
 *   - aide-contextuelle.js       (mode popup — rendu riche)
 *   - guidage.js                 (mode tour — retiré le 8 nov. 2026 : les parcours
 *                                  du panneau « Assistance » le remplacent)
 *   - glossaire.js               (mode terme)
 *
 * Catalogue central CATALOGUE_ACCOMPAGNEMENT peuplé par 3 fichiers de contenu
 * chargés après ce moteur :
 *   - js/accompagnement-contenu-hover.js   (~283 entrées mode hover)
 *   - js/accompagnement-contenu-popup.js   (~40 entrées mode popup)
 *   - js/accompagnement-contenu-terme.js   (48 entrées mode terme)
 *
 * Rétrocompatibilité :
 *   - Les attributs HTML existants (~220 usages : data-tooltip, data-aide,
 *     data-target, data-glossaire) fonctionnent sans modification.
 *   - Globals conservés pour le dispatcher data-action de main.js :
 *     fermerPopupPrimo, fermerAideContextuelle.
 *   - API sémantique : window.afficherAideContextuelle (ouverture par clé).
 *   - Toute autre API passe par window.accompagnement.*
 *   - Les 4 anciennes prefs (tooltips, aideContextuelle, tourGuide,
 *     flechesDidactiquesActives) sont consolidées dans `accompagnementActif`
 *     (flag accompagnement-pref-migration-v2). La valeur migrée reprend la
 *     formule historique : true ssi les 4 étaient actifs.
 *
 * Plan : plans de travail/PLAN-INFOBULLES-UNIFIEES.md
 */
(function() {
'use strict';

// ============================================================================
// CORE — utilitaires partagés, préférence unifiée, migration
// ============================================================================

const CLE_MIGRATION_PREF = 'accompagnement-pref-migration-v2';

// ---- Catalogue unifié (Phase 2+) --------------------------------------------
// Une entrée par concept pédagogique. Chaque entrée peut porter plusieurs modes :
//   hover      → string (bulle sobre au hover/long-press)
//   popup      → { titre, sections, voirAussi } (sera alimenté en Phase 3)
//   tour       → { ordre, titre, texte, actions, correspond } (Phase 4)
//   terme      → { resume, fiche, categorie, etape, voir } (Phase 5)
// Les contenus externes (tooltips-contenu.js, aide-contextuelle-contenu.js,
// glossaire-data.js) se déversent ici via ajouterEntrees().
const CATALOGUE_ACCOMPAGNEMENT = {};

function ajouterEntrees(obj) {
    if (!obj || typeof obj !== 'object') return;
    for (const cle in obj) {
        if (!Object.prototype.hasOwnProperty.call(obj, cle)) continue;
        const existante = CATALOGUE_ACCOMPAGNEMENT[cle] || {};
        Object.assign(existante, obj[cle]);
        CATALOGUE_ACCOMPAGNEMENT[cle] = existante;
    }
}

function obtenirEntree(cle) {
    return CATALOGUE_ACCOMPAGNEMENT[cle] || null;
}

function echapper(s) {
    if (typeof echapperHtml === 'function') return echapperHtml(s);
    const d = document.createElement('div');
    d.textContent = String(s);
    return d.innerHTML;
}

function lireFlag(cle) {
    try { return localStorage.getItem(cle) === '1'; } catch (e) { return false; }
}

function ecrireFlag(cle, valeur) {
    try { localStorage.setItem(cle, valeur ? '1' : '0'); } catch (e) { /* quota */ }
}

// Migration idempotente des 4 anciennes prefs (tooltips, aideContextuelle,
// tourGuide, flechesDidactiquesActives localStorage) vers la pref unique
// accompagnementActif. Ne s'exécute qu'une seule fois par utilisateur.
//
// ⚠ L'AIDE ÉTEINTE CHEZ UNE PERSONNE NOUVELLE (30 nov. 2026, audit des fenêtres d'aide ; né le 8 août 2026 avec
// eda8b9060, #414, qui a réveillé la migration V3). Au premier chargement, `migrerPreferencesV3` (preferences.js,
// au portillon db-ready) écrit `{}` AVANT que cette migration ne lise : elle prenait ce `{}` pour un ancien profil et
// calculait `!!undefined && …`, donc `false`, que rien ne distinguait ensuite d'un vrai choix. Un profil n'a quelque
// chose à migrer que s'il porte AU MOINS UNE des quatre anciennes prefs ; sans aucune, il n'y a rien à calculer :
// on n'écrit rien, et le défaut (`accompagnementActif: true`, preferences.js) s'applique. Un vrai choix
// (`accompagnementActif` déjà présent, allumé ou éteint) n'est jamais touché. Banc : aide-allumee-profil-vierge.
const ANCIENNES_PREFS_AIDE = ['tourGuide', 'tooltips', 'aideContextuelle'];
function porteUneAnciennePrefAide(stored) {
    if (ANCIENNES_PREFS_AIDE.some(function(nom) { return nom in stored; })) return true;
    try { return localStorage.getItem('flechesDidactiquesActives') !== null; } catch (e) { return false; }
}

function migrerPrefAccompagnement() {
    try {
        if (lireFlag(CLE_MIGRATION_PREF)) return;
        const raw = localStorage.getItem('preferencesUtilisateur');
        if (!raw) {
            // Pas de prefs existantes = nouvel utilisateur. Default true via DEFAUTS.
            ecrireFlag(CLE_MIGRATION_PREF, true);
            return;
        }
        const stored = JSON.parse(raw);
        if (!stored || typeof stored !== 'object') {
            ecrireFlag(CLE_MIGRATION_PREF, true);
            return;
        }
        if (!('accompagnementActif' in stored) && porteUneAnciennePrefAide(stored)) {
            // Reprend la formule de l'ancien accompagnementEstActif d'accueil.js :
            // l'accompagnement était actif uniquement si les 4 sous-systèmes l'étaient.
            const tour = !!stored.tourGuide;
            const tooltips = stored.tooltips !== false;
            const aide = stored.aideContextuelle !== false;
            let fleches = true;
            try { fleches = localStorage.getItem('flechesDidactiquesActives') !== '0'; } catch (e) {}
            stored.accompagnementActif = tour && tooltips && aide && fleches;
            localStorage.setItem('preferencesUtilisateur', JSON.stringify(stored));
        }
        ecrireFlag(CLE_MIGRATION_PREF, true);
    } catch (e) {
        console.warn('[Accompagnement] migration pref v2 ignorée :', e.message || e);
    }
}

// ---- Préférence unifiée -----------------------------------------------------

function lirePref(cle, defaut) {
    try {
        if (typeof obtenirPreference === 'function') {
            const v = obtenirPreference(cle);
            return v == null ? defaut : v;
        }
    } catch (e) { /* ignore */ }
    return defaut;
}

function ecrirePref(cle, valeur) {
    try {
        if (typeof definirPreference === 'function') {
            definirPreference(cle, valeur);
        }
    } catch (e) { /* ignore */ }
}

// Préférence unique depuis le 20 avril 2026. Les 4 sous-systèmes (tooltips
// hover, aide popup) partagent cette pref.
function estAccompagnementActif() {
    // Vue simple (9 nov. 2026, arrêté par Grégoire) : aucun parcours ne se lance ni ne se propose, et les infobulles,
    // flèches et bulles nomment des objets de la vue étendue. La préférence n'est pas touchée : elle reprend en vue étendue.
    if (document.body && document.body.classList.contains('vue-simple')) return false;
    return lirePref('accompagnementActif', true) !== false;
}

function definirAccompagnementActif(actif) {
    const bool = !!actif;
    ecrirePref('accompagnementActif', bool);
    // Classes body qui contrôlent la visibilité CSS des .btn-aide-contextuelle
    // et .primo-aide (voir accompagnement.css).
    document.body.classList.toggle('tour-guide-actif', bool);
    document.body.classList.toggle('aide-contextuelle-active', bool);
    if (!bool) masquerTout();
    // Notifier les modules qui écoutent (primo visibility, etc.)
    window.dispatchEvent(new Event('modeChanged'));
}

/**
 * Corrections du huitième parcours (9 nov. 2026, décision de Cowork) : pendant tout parcours, les bulles de l'aide
 * dans les pages se taisent : l'infobulle du survol, les flèches didactiques, les bulles de découverte. Le parcours
 * a sa propre bulle ; une seconde la couvrait (« Clique ici pour activer les outils d'annotation… », à l'étape 9).
 * Même lecture que le rappel du codex au sixième parcours : `ParcoursMoteur.actif()`, sans toucher au moteur ; c'est
 * aussi la garde des flèches didactiques (lot « Les deux parcours », partie 2 ; alignée au groupe 2).
 * Restent : le « i » et sa fenêtre, que la personne ouvre elle-même ; la bulle d'une description touchée
 * (`basculerBulleAncree`), qui n'est pas une aide. Ce qui était déjà affiché au lancement est caché par
 * css/accompagnement.css (`body.parcours-actif`).
 */
function parcoursEnCours() {
    return !!(window.ParcoursMoteur && typeof window.ParcoursMoteur.actif === 'function' && window.ParcoursMoteur.actif());
}

// Accès granulaire conservé comme alias (tous retournent l'état unifié).
// Simplifie la conversion des call sites existants sans diff inutile.
function prefTooltipsActive() { return estAccompagnementActif(); }
function prefAideActive()     { return estAccompagnementActif(); }
function prefTourActif()      { return estAccompagnementActif(); }

function masquerTout() {
    masquerHover();
    fermerPopup();
    fermerMicroPopupGlossaire();
}

// ============================================================================
// MODE HOVER — bulle sobre au survol/long-press/focus (ex-tooltips.js)
// ============================================================================

const HOVER_DELAI_AFFICHAGE = 400;
const HOVER_DELAI_DISPARITION = 200;
const HOVER_MARGE = 4;
const HOVER_LARGEUR_MAX = 320;
const HOVER_DELAI_LONG_PRESS = 400;
const HOVER_TOLERANCE_MOUVEMENT = 20;

let hoverTimerAffichage = null;
let hoverTimerDisparition = null;
let hoverBulleActive = null;
let hoverCibleActive = null;
let hoverTimerLongPress = null;
let hoverTouchStartX = 0;
let hoverTouchStartY = 0;
let hoverCibleLongPress = null;
let hoverTooltipJusteAffiche = false;
let hoverCibleAncree = null;   // la bulle ouverte d'un toucher : elle tient jusqu'au toucher suivant

// AU DOIGT (lot « points i », 2 déc. 2026). Mesuré à 820 px, écran tactile : un toucher bref n'ouvrait aucune infobulle,
// seul l'appui long (400 ms) le faisait, et sur une étiquette de champ la bulle se refermait au relâchement.
//   · Un REPÈRE DE TEXTE (étiquette, titre, mot, en-tête de colonne) ouvre son infobulle au toucher bref ; elle tient
//     jusqu'au toucher suivant : sur lui-même (elle se ferme), ailleurs (elle se ferme), sur un autre repère (l'autre s'ouvre).
//   · Un bouton, un lien, un menu, un champ, un en-tête d'accordéon ou un conteneur gardent leur geste au toucher bref ;
//     leur infobulle reste à l'appui long, et tient elle aussi jusqu'au toucher suivant.
// La bulle n'intercepte aucun toucher (`pointer-events: none`), ne pose aucun voile et reste dans l'écran.
//
// RETOUCHE DU 3 DÉC. 2026 (essai de Grégoire sur l'iPad, WebKit). Le toucher bref d'un repère ouvre la bulle et RIEN
// d'autre : le relâchement est annulé (`preventDefault`), si bien que le navigateur ne fabrique ni clic, ni focus. Sans
// cela, une étiquette donnait le focus à son champ (la page défilait, et ce défilement refermait la bulle : il fallait
// toucher deux fois), ou ouvrait le menu qu'elle enveloppe. Le repère touché ne reçoit pas non plus le contour de
// « cible active » (le rectangle bleu), réservé au survol, au clavier et à l'appui long.
// À la souris et au clavier, rien ne change : l'étiquette garde son comportement.
const HOVER_REPERES_TEXTE = /^(LABEL|H[1-6]|SPAN|TH|TD|LEGEND|STRONG|EM|P|DT|DD|LI)$/;
const HOVER_SELECTEUR_GESTE = 'button, a[href], select, input, textarea, summary, [role="button"], [data-action], '
    + '.accordeon-header, .primo-aide, nav, .sous-navigation';
const HOVER_GRACE_TOUCHER = 500;   // le clic, le focus et le défilement que le toucher engendre ne referment pas la bulle

// DÉCISION DE GRÉGOIRE DU 5 DÉC. 2026 (11 h 34). L'étiquette d'une case à cocher ou d'un bouton radio, qu'elle l'enveloppe
// ou la désigne (`for`), garde son geste : la toucher coche ou choisit. Son infobulle reste au survol et à l'appui long,
// et elle ne porte pas le pointillé (css/accompagnement.css). Mesuré au verdict WebKit de l'assemblage 1.266.0 : la règle
// du 3 déc. annulait le toucher du texte de ces étiquettes, et la case ne changeait plus (14 étiquettes).
function hoverEtiquetteDeCase(cible) {
    if (cible.tagName !== 'LABEL') return false;
    const champ = cible.control || cible.querySelector('input');
    return !!champ && champ.tagName === 'INPUT' && (champ.type === 'checkbox' || champ.type === 'radio');
}

/** Le toucher bref de `touche`, dans `cible`, ouvre-t-il l'infobulle de `cible` ? */
function hoverOuvreAuToucher(cible, touche) {
    if (!HOVER_REPERES_TEXTE.test(cible.tagName)) return false;
    if (hoverEtiquetteDeCase(cible)) return false;
    if (cible.closest(HOVER_SELECTEUR_GESTE)) return false;
    const geste = touche && typeof touche.closest === 'function' ? touche.closest(HOVER_SELECTEUR_GESTE) : null;
    return !(geste && cible.contains(geste));
}

// RETOUCHE DU 4 DÉC. 2026, AU SOIR (défaut vu par Grégoire sur l'iPad, Suivi › Groupe). Toucher l'icône « i » d'un titre
// porteur d'infobulle ouvrait la fenêtre « Conseil » ET l'infobulle du titre, dessinée par-dessus (la bulle est à la
// profondeur 100 001, voulue : l'aperçu avant écriture, à 99 999, en dépend). Deux règles, qui ne touchent pas à cette
// profondeur :
//   · une icône « i » n'ouvre que sa fenêtre : ni son survol, ni son toucher (bref ou long), ni son focus n'ouvrent
//     l'infobulle de l'élément qui la contient ;
//   · aucune infobulle ne s'ouvre ni ne reste quand son repère est sous une couche fixe qui ne le contient pas (une
//     fenêtre, son voile).
// Cause, mesurée sous Chromium à la souris comme au doigt (le toucher y reproduit le défaut) : `mouseenter`, écouté en
// capture, arrive une fois par élément traversé (le titre, puis l'icône et ses enveloppes) ; chaque arrivée armait une
// minuterie sans désarmer la précédente, et le clic n'en désarmait qu'une. Les autres ouvraient la bulle 400 ms plus
// tard, la fenêtre déjà ouverte. Que WebKit sur l'iPad suive le même chemin est INFÉRÉ, pas mesuré.
const HOVER_SELECTEUR_ICONE_AIDE = '.primo-aide, .btn-aide-contextuelle';

/** `origine` est-elle (dans) une icône « i » logée dans `cible`, le porteur de l'infobulle ? */
function hoverVientDUneIcone(cible, origine) {
    const icone = origine && typeof origine.closest === 'function' ? origine.closest(HOVER_SELECTEUR_ICONE_AIDE) : null;
    return !!icone && icone !== cible && cible.contains(icone);
}

/** Le centre de `cible` est-il sous une couche fixe qui ne la contient pas (une fenêtre ouverte, son voile) ? */
function hoverRepereCouvert(cible) {
    if (!cible || typeof cible.getBoundingClientRect !== 'function' || typeof document.elementFromPoint !== 'function') return false;
    const r = cible.getBoundingClientRect();
    if (!r.width && !r.height) return false;
    const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!dessus || cible.contains(dessus)) return false;
    for (let el = dessus; el && el !== document.body && !el.contains(cible); el = el.parentElement) {
        if (window.getComputedStyle(el).position === 'fixed') return true;
    }
    return false;
}

/** L'infobulle de `cible` ne s'ouvre pas : un parcours est en cours, ou son repère est couvert. */
function hoverDoitSeTaire(cible) {
    return parcoursEnCours() || hoverRepereCouvert(cible);
}

/** Une fenêtre vient peut-être de s'ouvrir : la bulle dont le repère est passé dessous se ferme. */
function hoverFermerSiCouverte() {
    const repere = hoverCibleAncree || hoverCibleActive;
    if (hoverBulleActive && repere && hoverRepereCouvert(repere)) {
        clearTimeout(hoverTimerAffichage);
        masquerHover();
    }
}

/**
 * RÈGLE GÉNÉRALE (25 déc. 2026, vu par Grégoire sur l'iPad : l'infobulle « Ton calendrier du trimestre… » restée
 * par-dessus la fenêtre « Clore »). Une fenêtre qui s'ouvre ferme la bulle dont elle couvre le repère, quel que soit le
 * chemin qui l'ouvre. Jusqu'ici, seul le clic relisait la bulle, une fois, au tour suivant : une fenêtre ouverte sans
 * clic (au clavier, par une minuterie, par un autre module) ou après une attente (`await`) passait à côté. Les fenêtres
 * construites à la demande entrent dans `body` : c'est ce moment qu'on écoute, une image plus tard (la fenêtre a sa
 * place). Celles qui sont déjà dans la page et se montrent par une classe s'ouvrent d'un clic : le clic relit deux fois.
 */
function hoverSurveillerLesFenetres() {
    if (typeof MutationObserver !== 'function' || !document.body) return;
    new MutationObserver(function(mutations) {
        if (!hoverBulleActive) return;
        const fenetre = mutations.some(function(m) {
            return Array.prototype.some.call(m.addedNodes, function(n) { return n.nodeType === 1 && n.id !== 'tooltip-bulle'; });
        });
        if (fenetre) requestAnimationFrame(hoverFermerSiCouverte);
    }).observe(document.body, { childList: true });
}
const HOVER_RELECTURE_APRES_CLIC = 350;   // une fenêtre ouverte après une attente (lecture en base) : le clic relit encore

function hoverOuvrirGrace() {
    hoverTooltipJusteAffiche = true;
    clearTimeout(hoverTimerGrace);
    hoverTimerGrace = setTimeout(function() { hoverTooltipJusteAffiche = false; }, HOVER_GRACE_TOUCHER);
}
let hoverTimerGrace = null;
let hoverAncreeAuRepere = false;   // la bulle ouverte par le toucher bref d'un repère de texte

/**
 * La page a défilé ou changé de taille. Une bulle ouverte au doigt sur un repère SUIT son repère tant qu'il est à
 * l'écran (3 déc. 2026 : sur l'iPad, la page remontait au premier toucher et ce défilement refermait la bulle) ;
 * toute autre bulle se ferme, comme avant.
 */
function hoverSuivreOuMasquer() {
    if (hoverTooltipJusteAffiche && !hoverAncreeAuRepere) return;
    if (hoverAncreeAuRepere && hoverCibleAncree && hoverBulleActive) {
        const r = hoverCibleAncree.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth) {
            hoverPositionnerBulle(hoverCibleAncree, hoverBulleActive);
            return;
        }
    }
    masquerHover();
}

function hoverObtenirBulle() {
    let bulle = document.getElementById('tooltip-bulle');
    if (!bulle) {
        bulle = document.createElement('div');
        bulle.id = 'tooltip-bulle';
        bulle.className = 'tooltip-bulle';
        bulle.setAttribute('role', 'tooltip');

        const fleche = document.createElement('div');
        fleche.className = 'tooltip-fleche';
        bulle.appendChild(fleche);

        const contenu = document.createElement('div');
        contenu.className = 'tooltip-contenu';
        bulle.appendChild(contenu);

        document.body.appendChild(bulle);
    }
    return bulle;
}

function hoverPositionnerBulle(cible, bulle) {
    const rect = cible.getBoundingClientRect();
    const bulleRect = bulle.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let top, left;
    let position = 'droite';

    left = rect.right + HOVER_MARGE;
    top = rect.top + (rect.height / 2) - (bulleRect.height / 2);

    if (left + bulleRect.width > vw) {
        left = rect.left - bulleRect.width - HOVER_MARGE;
        position = 'gauche';

        if (left < 0) {
            left = rect.left + (rect.width / 2) - (bulleRect.width / 2);
            top = rect.bottom + HOVER_MARGE;
            position = 'bas';

            if (top + bulleRect.height > vh) {
                top = rect.top - bulleRect.height - HOVER_MARGE;
                position = 'haut';
            }
        }
    }

    left = Math.max(HOVER_MARGE, Math.min(left, vw - bulleRect.width - HOVER_MARGE));
    top = Math.max(HOVER_MARGE, Math.min(top, vh - bulleRect.height - HOVER_MARGE));

    bulle.style.top = `${top + window.scrollY}px`;
    bulle.style.left = `${left + window.scrollX}px`;
    bulle.dataset.position = position;
}

function afficherHover(cible, auToucher, sansContour) {
    if (hoverCibleAncree && !auToucher) return;   // jamais deux bulles à la fois : celle qu'on a demandée reste
    if (!prefTooltipsActive()) return;
    // 9 nov. : l'aide dans les pages se tait pendant tout parcours. 4 déc. 2026 : et jamais par-dessus une fenêtre
    // ouverte sur son repère.
    if (hoverDoitSeTaire(cible)) return;
    const cle = cible.dataset.tooltip;
    if (!cle) return;

    const entree = CATALOGUE_ACCOMPAGNEMENT[cle];
    const texte = entree && entree.hover;
    if (!texte) return;

    if (auToucher) masquerHover();
    const bulle = hoverObtenirBulle();
    const contenu = bulle.querySelector('.tooltip-contenu');

    bulle.classList.remove('tooltip-bulle--ancree');   // ici et pas en fermant : sa forme ne change pas pendant qu'elle s'efface
    contenu.textContent = texte;
    bulle.style.maxWidth = `${HOVER_LARGEUR_MAX}px`;

    if (hoverCibleActive && hoverCibleActive !== cible) {
        hoverCibleActive.classList.remove('tooltip-cible-active');
    }
    if (!sansContour) cible.classList.add('tooltip-cible-active');

    bulle.classList.add('tooltip-mesure');
    bulle.classList.remove('tooltip-visible');

    requestAnimationFrame(() => {
        // #1356 (29 déc. 2026) : entre la préparation et cette image, un défilement (ou la fin du survol) a pu fermer la
        // bulle, ou une autre la prendre. La montrer quand même laissait une bulle que plus rien ne tenait pour ouverte,
        // donc que rien ne refermait.
        if (hoverBulleActive !== bulle || hoverCibleActive !== cible) {
            if (!hoverBulleActive) bulle.classList.remove('tooltip-mesure');
            return;
        }
        hoverPositionnerBulle(cible, bulle);
        bulle.classList.remove('tooltip-mesure');
        bulle.classList.add('tooltip-visible');
    });

    hoverBulleActive = bulle;
    hoverCibleActive = cible;
    if (auToucher) hoverCibleAncree = cible;   // ouverte au doigt : ni le survol ni le focus ne la ferment
}

/**
 * Une bulle ouverte par un toucher, sous `ancre` (consigne du 1er nov. 2026 : la description d'un critère en version
 * compacte). Même bulle que les aides, mais ce n'est pas une aide : elle ne dépend pas de la préférence, et ni le survol
 * ni le focus ne la ferment. Toucher `cible` à nouveau, ou n'importe où ailleurs, la ferme.
 */
function basculerBulleAncree(cible, ancre, texte) {
    const dejaOuverte = hoverCibleAncree === cible;
    masquerHover();
    if (dejaOuverte) return;
    clearTimeout(hoverTimerAffichage);

    const bulle = hoverObtenirBulle();
    bulle.querySelector('.tooltip-contenu').textContent = texte;
    bulle.style.maxWidth = '';
    bulle.classList.add('tooltip-bulle--ancree', 'tooltip-mesure');

    const rect = ancre.getBoundingClientRect();
    const taille = bulle.getBoundingClientRect();
    const dessous = rect.bottom + HOVER_MARGE + taille.height <= window.innerHeight;
    const top = dessous ? rect.bottom + HOVER_MARGE : rect.top - HOVER_MARGE - taille.height;
    const left = Math.max(HOVER_MARGE, Math.min(rect.left, window.innerWidth - taille.width - HOVER_MARGE));
    bulle.style.top = `${Math.max(HOVER_MARGE, top) + window.scrollY}px`;
    bulle.style.left = `${left + window.scrollX}px`;
    bulle.dataset.position = dessous ? 'bas' : 'haut';
    bulle.classList.remove('tooltip-mesure');
    bulle.classList.add('tooltip-visible');

    cible.setAttribute('aria-expanded', 'true');
    hoverBulleActive = bulle;
    hoverCibleAncree = cible;
}

function masquerHover() {
    hoverAncreeAuRepere = false;
    if (hoverCibleAncree) {
        if (hoverCibleAncree.hasAttribute('aria-expanded')) hoverCibleAncree.setAttribute('aria-expanded', 'false');
        hoverCibleAncree = null;
    }
    if (hoverBulleActive) {
        hoverBulleActive.classList.remove('tooltip-visible');
        hoverBulleActive = null;
    }
    if (hoverCibleActive) {
        hoverCibleActive.classList.remove('tooltip-cible-active');
        hoverCibleActive = null;
    }
}

let _hoverInitialise = false;
/** La fin d'un survol ou d'un focus ne ferme pas une bulle ouverte d'un toucher. */
function masquerHoverSurvol() {
    if (!hoverCibleAncree) masquerHover();
}

function initialiserHover() {
    if (_hoverInitialise) return;
    _hoverInitialise = true;
    document.addEventListener('mouseenter', function(e) {
        if (!e.target || typeof e.target.closest !== 'function') return;
        const cible = e.target.closest('[data-tooltip]');
        if (!cible) return;
        clearTimeout(hoverTimerDisparition);
        clearTimeout(hoverTimerAffichage);   // 4 déc. 2026 : une seule minuterie, que le clic sait désarmer
        if (hoverVientDUneIcone(cible, e.target)) return;
        hoverTimerAffichage = setTimeout(() => afficherHover(cible), HOVER_DELAI_AFFICHAGE);
    }, true);

    document.addEventListener('mouseleave', function(e) {
        if (!e.target || typeof e.target.closest !== 'function') return;
        const cible = e.target.closest('[data-tooltip]');
        if (!cible) return;
        clearTimeout(hoverTimerAffichage);
        hoverTimerDisparition = setTimeout(masquerHoverSurvol, HOVER_DELAI_DISPARITION);
    }, true);

    // iPad : long-press 400 ms avec tolérance 20 px (A.5-bis)
    document.addEventListener('touchstart', function(e) {
        const cible = e.target.closest('[data-tooltip]');
        if (!cible) return;
        clearTimeout(hoverTimerLongPress);
        if (hoverVientDUneIcone(cible, e.target)) { hoverTimerLongPress = null; hoverCibleLongPress = null; return; }
        const touch = e.touches[0];
        hoverTouchStartX = touch.clientX;
        hoverTouchStartY = touch.clientY;
        hoverCibleLongPress = cible;
        hoverTimerLongPress = setTimeout(function() {
            hoverTimerLongPress = null;
            afficherHover(cible, true);
            hoverOuvrirGrace();
        }, HOVER_DELAI_LONG_PRESS);
    }, true);

    document.addEventListener('touchmove', function(e) {
        if (!hoverTimerLongPress) return;
        const touch = e.touches[0];
        if (Math.abs(touch.clientX - hoverTouchStartX) > HOVER_TOLERANCE_MOUVEMENT ||
            Math.abs(touch.clientY - hoverTouchStartY) > HOVER_TOLERANCE_MOUVEMENT) {
            clearTimeout(hoverTimerLongPress);
            hoverTimerLongPress = null;
            hoverCibleLongPress = null;
        }
    }, { passive: true, capture: true });

    document.addEventListener('touchend', function(e) {
        if (!hoverTimerLongPress) {
            // Le doigt se relève après un appui long qui a ouvert la bulle : le clic qui suit ne la referme pas.
            if (hoverCibleAncree) hoverOuvrirGrace();
            hoverCibleLongPress = null;
            return;
        }
        // Relâché avant l'appui long, sans avoir glissé : un toucher bref.
        clearTimeout(hoverTimerLongPress);
        hoverTimerLongPress = null;
        const cible = hoverCibleLongPress;
        hoverCibleLongPress = null;
        if (!cible) return;
        const repere = hoverOuvreAuToucher(cible, e.target);
        // Le toucher d'un repère n'a qu'un effet, la bulle : ni clic, ni focus, ni menu (voir la retouche du 3 déc.).
        if (repere && e.cancelable) e.preventDefault();
        if (hoverCibleAncree === cible) { masquerHover(); return; }   // le second toucher de la même cible la ferme
        if (!repere) return;
        afficherHover(cible, true, true);
        if (hoverCibleAncree === cible) { hoverAncreeAuRepere = true; hoverOuvrirGrace(); }
    }, { capture: true, passive: false });

    document.addEventListener('contextmenu', function(e) {
        if (hoverCibleLongPress && e.target.closest('[data-tooltip]') === hoverCibleLongPress) {
            e.preventDefault();
        }
    });

    // Clavier (Tab → focus)
    document.addEventListener('focusin', function(e) {
        if (!e.target || typeof e.target.closest !== 'function') return;
        const cible = e.target.closest('[data-tooltip]');
        if (!cible) return;
        clearTimeout(hoverTimerDisparition);
        clearTimeout(hoverTimerAffichage);
        if (hoverVientDUneIcone(cible, e.target)) return;
        hoverTimerAffichage = setTimeout(function() { afficherHover(cible); }, HOVER_DELAI_AFFICHAGE);
    });

    document.addEventListener('focusout', function(e) {
        if (!e.target || typeof e.target.closest !== 'function') return;
        const cible = e.target.closest('[data-tooltip]');
        if (!cible) return;
        clearTimeout(hoverTimerAffichage);
        hoverTimerDisparition = setTimeout(masquerHoverSurvol, HOVER_DELAI_DISPARITION);
    });

    window.addEventListener('scroll', hoverSuivreOuMasquer, { passive: true });
    window.addEventListener('resize', hoverSuivreOuMasquer);

    // Le défilement d'un élément (la palette) ne remonte pas à `window` : la bulle, dans `body`, resterait en place.
    document.addEventListener('scroll', function() {
        if (hoverCibleAncree) hoverSuivreOuMasquer();
    }, { passive: true, capture: true });

    // iPad : le toucher d'un élément qui n'est pas cliquable n'émet pas de `click`. « Toucher ailleurs » passe par ici.
    document.addEventListener('pointerdown', function(e) {
        if (hoverCibleAncree && !hoverCibleAncree.contains(e.target)) masquerHover();
    }, true);

    document.addEventListener('click', function(e) {
        setTimeout(hoverFermerSiCouverte, 0);   // 4 déc. 2026 : le clic a pu ouvrir une fenêtre sur le repère
        setTimeout(hoverFermerSiCouverte, HOVER_RELECTURE_APRES_CLIC);   // 25 déc. 2026 : ou l'ouvrir après une attente
        if (hoverCibleAncree && hoverCibleAncree.contains(e.target)) return;   // sa cible décide (`basculerBulleAncree`)
        if (hoverTooltipJusteAffiche) return;
        clearTimeout(hoverTimerAffichage);
        masquerHover();
    }, true);

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            clearTimeout(hoverTimerAffichage);
            masquerHover();
        }
    });

    hoverSurveillerLesFenetres();

    // Synchroniser les checkboxes miroirs
    const actif = prefTooltipsActive();
    document.querySelectorAll('#checkbox-tooltips, #checkbox-tooltips-accueil').forEach(cb => cb.checked = actif);
}


// ============================================================================
// MODE POPUP — modale riche au clic sur l'icône info (fusion primo-tooltips + aide-contextuelle)
// ============================================================================

let popupListenersAttaches = false;

function rendreSectionAide(section) {
    switch (section.type) {
        case 'texte':
            return `<p class="aide-texte">${section.contenu}</p>`;
        case 'liste':
            const titreHTML = section.titre ? `<p class="aide-liste-titre"><strong>${section.titre}</strong></p>` : '';
            const itemsHTML = section.items.map(item => `<li>${item}</li>`).join('');
            return `${titreHTML}<ul class="aide-liste">${itemsHTML}</ul>`;
        case 'conseil':
            return `<div class="aide-conseil"><span class="aide-icone"><span class="icone-inline icone-inline--lightbulb" aria-hidden="true"></span></span><div class="aide-conseil-contenu">${section.contenu}</div></div>`;
        case 'exemple':
            const exTitre = section.titre ? `<strong>${section.titre}</strong><br>` : '';
            return `<div class="aide-exemple"><span class="aide-icone"><span class="icone-inline icone-inline--seule icone-inline--guide" aria-hidden="true"></span></span><div class="aide-exemple-contenu">${exTitre}${section.contenu}</div></div>`;
        case 'alerte':
            const iconeA = '<span class="icone-inline icone-inline--seule icone-inline--warning" aria-hidden="true"></span>';
            const classeA = section.niveau === 'important' ? 'aide-alerte-important' : 'aide-alerte-attention';
            return `<div class="aide-alerte ${classeA}"><span class="aide-icone">${iconeA}</span><div class="aide-alerte-contenu">${section.contenu}</div></div>`;
        case 'action':
            return `<div class="aide-action"><button class="btn btn-principal" data-action="${section.action}"${section.param ? ` data-param="${section.param}"` : ''}>${section.libelle}</button></div>`;
        default:
            return `<p>${section.contenu || ''}</p>`;
    }
}

function obtenirPopup(cle) {
    const entree = CATALOGUE_ACCOMPAGNEMENT[cle];
    return (entree && entree.popup) || null;
}

function rendreContenuAide(aide) {
    if (!aide) return '<p>Contenu non disponible.</p>';

    let sectionsHTML = aide.sections.map(rendreSectionAide).join('');

    // Enrichissement glossaire (termes soulignés dans le texte)
    try {
        sectionsHTML = enrichirTermesGlossaire(sectionsHTML);
    } catch (e) {
        console.warn('[Accompagnement/popup] Enrichissement glossaire non appliqué :', e);
    }

    let voirAussiHTML = '';
    if (aide.voirAussi && aide.voirAussi.length > 0) {
        const liens = aide.voirAussi
            .map(cle => {
                const ref = obtenirPopup(cle);
                if (!ref) return null;
                return `<button class="aide-lien-voir-aussi" data-aide="${cle}">${ref.titre}</button>`;
            })
            .filter(Boolean)
            .join('');
        if (liens) {
            voirAussiHTML = `<div class="aide-voir-aussi"><span class="aide-voir-aussi-label">Voir aussi :</span>${liens}</div>`;
        }
    }

    return sectionsHTML + voirAussiHTML;
}

/**
 * Parcours 6 (9 nov. 2026) : le niveau d'empilement de ce qui porte un « i » — le plus haut
 * z-index de ses ancêtres positionnés. L'aperçu « Mettre à jour le codex » est à 99999
 * (securite-export-preview.js) : son « i » ouvrait l'aide DESSOUS, cachée tant qu'il restait ouvert.
 */
function niveauDEmpilement(el) {
    let niveau = 0;
    for (let n = el; n && n.nodeType === 1 && n !== document.body; n = n.parentElement) {
        const s = getComputedStyle(n);
        const z = parseInt(s.zIndex, 10);
        if (!isNaN(z) && s.position !== 'static') niveau = Math.max(niveau, z);
    }
    return niveau;
}

/**
 * L'aide passe au-dessus de ce qui porte son « i ». L'étage entier monte (voile, aide, et le
 * micro-popup de ses termes, #1152) par une classe du body : css/accompagnement.css, fin du
 * fichier. Un lien « Voir aussi » vit dans l'aide elle-même : l'étage reste où il est. Sans
 * déclencheur connu (ouverture par clé, data-action), l'aide reste à sa place habituelle.
 */
function placerLEtageDeLAide(modal, declencheur) {
    if (declencheur && declencheur.closest && declencheur.closest('.aide-contextuelle-modal')) return;
    document.body.classList.remove('aide-par-dessus-les-fenetres');
    if (!declencheur) return;
    const base = parseInt(getComputedStyle(modal).zIndex, 10) || 0;
    if (niveauDEmpilement(declencheur) >= base) document.body.classList.add('aide-par-dessus-les-fenetres');
}

function afficherAideContextuelle(cleAide, declencheur) {
    const aide = obtenirPopup(cleAide);
    if (!aide) {
        console.warn(`[Accompagnement/popup] Aide non trouvée : ${cleAide}`);
        return;
    }

    let overlay = document.querySelector('.aide-contextuelle-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'aide-contextuelle-overlay primo-overlay';
        overlay.addEventListener('click', fermerAideContextuelle);
        document.body.appendChild(overlay);
    }

    let modal = document.querySelector('.aide-contextuelle-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.className = 'aide-contextuelle-modal primo-popup';
        document.body.appendChild(modal);
    }

    placerLEtageDeLAide(modal, declencheur);

    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'aide-ctx-titre');

    modal.innerHTML = `
        <div class="primo-popup-header">
            <span id="aide-ctx-titre" class="primo-popup-titre"><span class="icone-info-aide taille-inline" aria-hidden="true"></span> ${typeof echapperHtml === 'function' ? echapperHtml(aide.titre || '') : (aide.titre || '')}</span>
            <button class="primo-popup-fermer" data-action="fermerAideContextuelle" aria-label="Fermer">×</button>
        </div>
        <div class="primo-popup-body aide-contextuelle-body">
            ${rendreContenuAide(aide)}
        </div>
    `;

    overlay.classList.add('active');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';

    const btnFermer = modal.querySelector('.primo-popup-fermer');
    if (btnFermer) btnFermer.focus();
    modal._declencheur = document.activeElement;
}

function fermerAideContextuelle() {
    const overlay = document.querySelector('.aide-contextuelle-overlay');
    const modal = document.querySelector('.aide-contextuelle-modal');
    const declencheur = modal && modal._declencheur;

    if (overlay) overlay.classList.remove('active');
    if (modal) modal.classList.remove('active');
    document.body.classList.remove('aide-par-dessus-les-fenetres');
    document.body.style.overflow = '';

    if (declencheur && typeof declencheur.focus === 'function') declencheur.focus();
}

// --- Popup Primo (déclenché par .primo-aide[data-target]) -------------------

function afficherPopupPrimo(contentHTML) {
    let overlay = document.getElementById('primo-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'primo-overlay';
        overlay.className = 'primo-overlay';
        overlay.setAttribute('data-close-on-bg', 'fermerPopupPrimo');
        document.body.appendChild(overlay);
    }

    let popup = document.getElementById('primo-popup');
    if (!popup) {
        popup = document.createElement('div');
        popup.id = 'primo-popup';
        popup.className = 'primo-popup';
        document.body.appendChild(popup);
    }

    // 🔧 #305 (2 juillet 2026) : nom accessible + sémantique de dialogue + focus,
    // même patron que la modale sœur afficherAideContextuelle (reliquat du 19 juin).
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'true');
    popup.setAttribute('aria-labelledby', 'primo-popup-titre');

    popup.innerHTML = `
        <div class="primo-popup-header">
            <span id="primo-popup-titre"><span class="primo-icon"><span class="icone-info-aide taille-inline" aria-hidden="true"></span></span> Conseil</span>
            <button class="primo-popup-close" data-action="fermerPopupPrimo" aria-label="Fermer">×</button>
        </div>
        <div class="primo-popup-body">
            ${contentHTML}
        </div>
    `;

    popup._declencheur = document.activeElement;
    overlay.classList.add('active');
    popup.classList.add('active');
    document.body.style.overflow = 'hidden';

    const btnFermer = popup.querySelector('.primo-popup-close');
    if (btnFermer) btnFermer.focus();
}

function fermerPopupPrimo() {
    const overlay = document.getElementById('primo-overlay');
    const popup = document.getElementById('primo-popup');
    const declencheur = popup && popup._declencheur;
    if (overlay) overlay.classList.remove('active');
    if (popup) popup.classList.remove('active');
    document.body.style.overflow = '';
    // #305 : rendre le focus au déclencheur (navigation clavier)
    if (declencheur && typeof declencheur.focus === 'function') declencheur.focus();
}

function fermerPopup() {
    fermerAideContextuelle();
    fermerPopupPrimo();
}

function gererClicPrimo(icone) {
    const targetId = icone.dataset.target;
    if (!targetId) {
        console.warn('[Accompagnement/popup] Pas de data-target sur l\'icône', icone);
        return;
    }
    const contenuElement = document.getElementById(targetId);
    if (!contenuElement) {
        console.warn('[Accompagnement/popup] Élément target non trouvé :', targetId);
        return;
    }
    afficherPopupPrimo(contenuElement.innerHTML);
}

function gererVisibilitePrimoSelonMode() {
    const afficher = prefTourActif() || prefAideActive();
    document.querySelectorAll('.primo-aide').forEach(icone => {
        if (typeof toggleDisplay === 'function') {
            toggleDisplay(icone, afficher);
        } else {
            icone.style.display = afficher ? '' : 'none';
        }
    });
}

function initialiserPopup() {
    if (popupListenersAttaches) {
        gererVisibilitePrimoSelonMode();
        return;
    }
    popupListenersAttaches = true;

    // .btn-aide-contextuelle[data-aide] et liens « Voir aussi »
    document.addEventListener('click', function(event) {
        const bouton = event.target.closest('.btn-aide-contextuelle');
        if (bouton) {
            event.preventDefault();
            event.stopPropagation();
            const cle = bouton.getAttribute('data-aide');
            if (cle) afficherAideContextuelle(cle, bouton);
            return;
        }
        const lienVoirAussi = event.target.closest('.aide-lien-voir-aussi');
        if (lienVoirAussi) {
            event.preventDefault();
            const nouvelleCle = lienVoirAussi.getAttribute('data-aide');
            if (nouvelleCle) afficherAideContextuelle(nouvelleCle, lienVoirAussi);
            return;
        }
    });

    // .primo-aide[data-target] (délégation globale)
    document.addEventListener('click', function(event) {
        const icone = event.target.closest('.primo-aide');
        if (!icone) return;
        event.preventDefault();
        event.stopPropagation();
        gererClicPrimo(icone);
    });

    // Escape + focus trap
    document.addEventListener('keydown', function(event) {
        const modal = document.querySelector('.aide-contextuelle-modal.active');
        if (modal) {
            // #1258 : l'aide est la fenêtre du dessus. Elle marque la touche comme prise (`preventDefault`) :
            // la fenêtre qui porte son « i » (l'aperçu du codex) lit cette marque et reste ouverte.
            if (event.key === 'Escape') { event.preventDefault(); fermerAideContextuelle(); return; }
            if (event.key === 'Tab') {
                const focusables = modal.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])');
                if (focusables.length === 0) return;
                const premier = focusables[0];
                const dernier = focusables[focusables.length - 1];
                if (event.shiftKey && document.activeElement === premier) {
                    event.preventDefault();
                    dernier.focus();
                } else if (!event.shiftKey && document.activeElement === dernier) {
                    event.preventDefault();
                    premier.focus();
                }
            }
            return;
        }
        if (event.key === 'Escape') fermerPopupPrimo();
    });

    window.addEventListener('modeChanged', gererVisibilitePrimoSelonMode);

    gererVisibilitePrimoSelonMode();
}

// --- Bulle de découverte (petit helper de aide-contextuelle.js) --------------

function afficherBulleDecouverte({ cible, message, position = 'bas', duree = 8000 }) {
    // 9 nov. : l'aide dans les pages se tait pendant tout parcours. Sans suite (relecture du 9 nov.) : travaux-ui.js marque
    // la bulle « Clique ici pour activer les outils d'annotation… » vue même quand elle se tait ; elle ne reparaît pas de la session.
    if (parcoursEnCours()) return;
    const el = document.querySelector(cible);
    if (!el) return;
    const existante = document.querySelector('.bulle-decouverte');
    if (existante) existante.remove();

    const bulle = document.createElement('div');
    bulle.className = 'bulle-decouverte bulle-decouverte--' + position;
    bulle.innerHTML =
        '<span>' + message + '</span>' +
        '<button class="bulle-decouverte-fermer" aria-label="Fermer"><img src="icons/icon-close-window.svg" alt="" class="modal-close-icon"></button>';

    bulle.querySelector('.bulle-decouverte-fermer').addEventListener('click', function() { bulle.remove(); });

    document.body.appendChild(bulle);
    const rect = el.getBoundingClientRect();
    bulle.style.position = 'fixed';
    bulle.style.zIndex = '9998';

    if (position === 'bas') {
        bulle.style.top = (rect.bottom + 8) + 'px';
        bulle.style.left = rect.left + 'px';
    } else if (position === 'haut') {
        bulle.style.bottom = (window.innerHeight - rect.top + 8) + 'px';
        bulle.style.left = rect.left + 'px';
    } else if (position === 'droite') {
        bulle.style.top = rect.top + 'px';
        bulle.style.left = (rect.right + 8) + 'px';
    }

    setTimeout(function() { if (bulle.parentElement) bulle.remove(); }, duree);
}

// ============================================================================
// MODE TOUR — retiré (lot « Les deux parcours », 8 nov. 2026)
// ============================================================================
// La visite en sept étapes est remplacée par les parcours du panneau « Assistance »
// (js/assistance.js, js/parcours-moteur.js, js/parcours-*.js). Les préférences
// tourGuide_* déjà écrites chez les gens restent dans leur stockage : rien ne les
// lit plus, rien ne les réécrit.

// ============================================================================
// MODE TERME — micro-popup inline sur terme souligné (ex-glossaire.js)
// ============================================================================

const ID_MICROPOPUP = 'glossaire-micropopup';
const ETAPE_LIBELLES = {
    'numerisation': 'Num\u00e9risation',
    'croisement':   'Croisement',
    'observation':  'Observation',
    'competence':   'Comp\u00e9tence',
    'transversal':  'Pratiques de notation',
    'interface':    'Interface'
};
let _etapeFiltre = '';
let _regexEnrichissement = null;
let _glossaireInitialise = false;
let _glossaireRenduAideFait = false;

function glossaireDict() {
    // Vue { cle: termeEntry } construite depuis CATALOGUE_ACCOMPAGNEMENT
    // (entrées publiées sous clés `terme-<cle>` par accompagnement-contenu-terme.js).
    const dict = {};
    for (const k in CATALOGUE_ACCOMPAGNEMENT) {
        const t = CATALOGUE_ACCOMPAGNEMENT[k].terme;
        if (t && t.cle) dict[t.cle] = t;
    }
    return dict;
}

function resumeDefinition(definition) {
    if (!definition) return '';
    const m = definition.match(/^([^.!?]*[.!?])(\s|$)/);
    return (m ? m[1] : definition).trim();
}

function fermerMicroPopupGlossaire() {
    const el = document.getElementById(ID_MICROPOPUP);
    if (el && el.parentNode) el.parentNode.removeChild(el);
}

function afficherMicroPopupGlossaire(terme, cible) {
    fermerMicroPopupGlossaire();

    const popup = document.createElement('div');
    popup.id = ID_MICROPOPUP;
    popup.className = 'glossaire-micropopup';
    popup.setAttribute('role', 'tooltip');

    const titre = document.createElement('div');
    titre.className = 'glossaire-micropopup-titre';
    titre.textContent = terme.terme;
    popup.appendChild(titre);

    const resume = document.createElement('div');
    resume.className = 'glossaire-micropopup-resume';
    resume.textContent = resumeDefinition(terme.definition);
    popup.appendChild(resume);

    const actions = document.createElement('div');
    actions.className = 'glossaire-micropopup-actions';

    const lien = document.createElement('button');
    lien.type = 'button';
    lien.className = 'glossaire-lien-ensavoirplus';
    lien.textContent = 'En savoir plus';
    lien.addEventListener('click', function(e) {
        e.stopPropagation();
        fermerMicroPopupGlossaire();
        afficherTermeGlossaire(terme.cle);
    });
    actions.appendChild(lien);

    // Renvoi optionnel vers le guide pédagogique associé (découvrabilité, juin
    // 2026). data-action → dispatcher de main.js ; ouvrirGuidePedagogique ferme
    // le micro-popup avant d'ouvrir le panneau.
    if (terme.guide) {
        const btnGuide = document.createElement('button');
        btnGuide.type = 'button';
        btnGuide.className = 'glossaire-lien-ensavoirplus glossaire-lien-guide';
        btnGuide.setAttribute('data-action', 'ouvrirGuidePedagogique');
        btnGuide.setAttribute('data-param', terme.guide);
        btnGuide.textContent = 'Ouvrir le guide';
        actions.appendChild(btnGuide);
    }

    const btnFermer = document.createElement('button');
    btnFermer.type = 'button';
    btnFermer.className = 'glossaire-micropopup-fermer';
    btnFermer.setAttribute('aria-label', 'Fermer');
    btnFermer.textContent = '\u2715';
    btnFermer.addEventListener('click', function(e) {
        e.stopPropagation();
        fermerMicroPopupGlossaire();
    });
    actions.appendChild(btnFermer);

    popup.appendChild(actions);
    document.body.appendChild(popup);
    positionnerProcheGlossaire(popup, cible);

    requestAnimationFrame(function() { popup.classList.add('visible'); });
}

function positionnerProcheGlossaire(popup, cible) {
    if (!cible) return;
    const rect = cible.getBoundingClientRect();
    const pw = popup.offsetWidth || 320;
    const ph = popup.offsetHeight || 140;
    const marge = 8;
    let left = rect.left + window.scrollX;
    let top = rect.bottom + window.scrollY + marge;

    const maxLeft = window.scrollX + document.documentElement.clientWidth - pw - marge;
    if (left > maxLeft) left = maxLeft;
    if (left < window.scrollX + marge) left = window.scrollX + marge;

    const maxBottom = window.scrollY + document.documentElement.clientHeight - marge;
    if (top + ph > maxBottom) top = rect.top + window.scrollY - ph - marge;

    popup.style.left = Math.round(left) + 'px';
    popup.style.top = Math.round(top) + 'px';
}

function listerTermesTries() {
    const dict = glossaireDict();
    return Object.keys(dict).map(k => dict[k]).sort((a, b) => a.terme.localeCompare(b.terme, 'fr'));
}

function rendreListeComplete(conteneur) {
    conteneur.innerHTML = '';
    conteneur.className = (conteneur.className || '') + ' glossaire-page';

    const barre = document.createElement('div');
    barre.className = 'glossaire-filtres';

    const boutons = [['', 'Tous']];
    Object.keys(ETAPE_LIBELLES).forEach(k => boutons.push([k, ETAPE_LIBELLES[k]]));

    boutons.forEach(function(b) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'glossaire-filtre' + (b[0] === _etapeFiltre ? ' actif' : '');
        btn.setAttribute('data-etape', b[0]);
        btn.textContent = b[1];
        btn.addEventListener('click', function() {
            _etapeFiltre = b[0];
            rendreListeComplete(conteneur);
        });
        barre.appendChild(btn);
    });
    conteneur.appendChild(barre);

    const liste = document.createElement('div');
    liste.className = 'glossaire-liste';

    let termes = listerTermesTries();
    if (_etapeFiltre) termes = termes.filter(t => t.etape === _etapeFiltre);

    if (termes.length === 0) {
        const vide = document.createElement('p');
        vide.className = 'glossaire-vide';
        vide.textContent = 'Aucun terme dans cette cat\u00e9gorie.';
        liste.appendChild(vide);
    } else {
        termes.forEach(t => liste.appendChild(creerFicheGlossaire(t)));
    }
    conteneur.appendChild(liste);
}

function creerFicheGlossaire(t) {
    const fiche = document.createElement('article');
    fiche.className = 'glossaire-fiche';
    fiche.id = 'glossaire-' + t.cle;

    const enTete = document.createElement('header');
    enTete.className = 'glossaire-fiche-entete';

    const h = document.createElement('h3');
    h.className = 'glossaire-fiche-terme';
    h.textContent = t.terme;
    enTete.appendChild(h);

    const meta = document.createElement('div');
    meta.className = 'glossaire-fiche-meta';
    if (t.categorie) {
        const cat = document.createElement('span');
        cat.className = 'glossaire-fiche-categorie';
        cat.textContent = t.categorie;
        meta.appendChild(cat);
    }
    if (t.etape && ETAPE_LIBELLES[t.etape]) {
        const et = document.createElement('span');
        et.className = 'glossaire-fiche-etape glossaire-fiche-etape-' + t.etape;
        et.textContent = ETAPE_LIBELLES[t.etape];
        meta.appendChild(et);
    }
    enTete.appendChild(meta);
    fiche.appendChild(enTete);

    const corps = document.createElement('div');
    corps.className = 'glossaire-fiche-definition';
    t.definition.split(/\n\n+/).forEach(function(p) {
        const pEl = document.createElement('p');
        pEl.textContent = p.trim();
        corps.appendChild(pEl);
    });
    fiche.appendChild(corps);

    if (t.voir) {
        const voir = document.createElement('div');
        voir.className = 'glossaire-fiche-voir';
        voir.innerHTML = '<strong>Voir\u00a0:</strong> ' + echapper(t.voir);
        fiche.appendChild(voir);
    }
    // D\u00e9couvrabilit\u00e9 des guides (juin 2026) : renvoi vers le guide p\u00e9dagogique
    // associ\u00e9 au terme, le cas \u00e9ch\u00e9ant. Catalogue statique \u2192 pas d'\u00e9chappement.
    if (t.guide) {
        const guideWrap = document.createElement('div');
        guideWrap.className = 'glossaire-fiche-guide';
        const btnGuide = document.createElement('button');
        btnGuide.type = 'button';
        btnGuide.className = 'btn btn-secondaire';
        btnGuide.setAttribute('data-action', 'ouvrirGuidePedagogique');
        btnGuide.setAttribute('data-param', t.guide);
        btnGuide.textContent = 'Ouvrir le guide';
        guideWrap.appendChild(btnGuide);
        fiche.appendChild(guideWrap);
    }
    return fiche;
}

// #1152, lot 3 (28 oct. 2026) : la fiche est dans Aide › Référence, sous l'accordéon du glossaire, qui n'est rendu
// qu'à l'ouverture de Référence ; afficherSection('aide') seul ouvrait Commencer. L'aide contextuelle d'où vient le
// terme se referme : elle couvrirait la fiche.
function afficherTermeGlossaire(cle) {
    const t = glossaireDict()[cle];
    if (!t) return;
    fermerAideContextuelle();
    if (typeof afficherSection === 'function') afficherSection('aide');
    if (typeof afficherSousSection === 'function') afficherSousSection('aide-reference');
    const conteneur = document.getElementById('glossaire-rendu');
    if (conteneur && (!_glossaireRenduAideFait || !document.getElementById('glossaire-' + cle))) {
        if (_etapeFiltre && t.etape !== _etapeFiltre) _etapeFiltre = '';
        afficherDansConteneurGlossaire(conteneur);
        _glossaireRenduAideFait = true;
    }
    const carte = document.getElementById('accordeon-aide-glossaire');
    if (carte && carte.classList.contains('ferme') && typeof toggleAccordeonV2 === 'function') {
        toggleAccordeonV2(carte.querySelector('.accordeon-header'));
    }
    setTimeout(function() {
        const fiche = document.getElementById('glossaire-' + cle);
        if (fiche) {
            fiche.scrollIntoView({ behavior: 'smooth', block: 'start' });
            fiche.classList.add('glossaire-fiche-active');
            setTimeout(function() { fiche.classList.remove('glossaire-fiche-active'); }, 1600);
        }
    }, 150);
}

function afficherDansConteneurGlossaire(conteneur) {
    if (typeof conteneur === 'string') conteneur = document.getElementById(conteneur);
    if (!conteneur) return;
    rendreListeComplete(conteneur);
}

function regexEnrichissement() {
    if (_regexEnrichissement) return _regexEnrichissement;
    const dict = glossaireDict();
    const termes = Object.keys(dict).map(k => dict[k].terme);
    termes.sort((a, b) => b.length - a.length);
    // Le trait d'union n'est pas échappé : sous le drapeau `u`, « \- » hors d'une classe est une erreur de syntaxe.
    const escaped = termes.map(t => t.replace(/[\/\\^$*+?.()|[\]{}]/g, '\\$&'));
    // #1152, lot 5 (décision de Cowork du 28 oct. 2026) : aux mots ENTIERS — « critère » n'est plus souligné dans
    // « critères », ni « cours » dans « parcours ». `\b` ignore les lettres accentuées : la borne est une lettre ou un
    // chiffre Unicode. Le caractère qui précède est capturé (groupe 1) plutôt que lu en arrière, comme _MOTIF_ELEVE_N.
    _regexEnrichissement = new RegExp('(^|[^\\p{L}\\p{N}_])(' + escaped.join('|') + ')(?![\\p{L}\\p{N}_])', 'giu');
    return _regexEnrichissement;
}

function trouverCleParTerme(termeCandidat) {
    const dict = glossaireDict();
    const cible = termeCandidat.toLowerCase();
    const keys = Object.keys(dict);
    for (let i = 0; i < keys.length; i++) {
        if (dict[keys[i]].terme.toLowerCase() === cible) return keys[i];
    }
    return null;
}

function enrichirTermesGlossaire(html) {
    if (typeof html !== 'string' || !html) return html;
    const regex = regexEnrichissement();
    const vus = {};
    return html.replace(regex, function(match, avant, terme) {
        const cle = trouverCleParTerme(terme);
        if (!cle || vus[cle]) return match;
        vus[cle] = true;
        return avant + '<span class="glossaire-terme" data-glossaire="' + cle + '" role="button" tabindex="0">' + terme + '</span>';
    });
}

function initialiserTerme() {
    if (_glossaireInitialise) return;
    _glossaireInitialise = true;

    document.addEventListener('click', function(e) {
        const terme = e.target.closest('[data-glossaire]');
        if (terme) {
            e.preventDefault();
            e.stopPropagation();
            const cle = terme.getAttribute('data-glossaire');
            const entree = glossaireDict()[cle];
            if (entree) afficherMicroPopupGlossaire(entree, terme);
            return;
        }
        const popup = e.target.closest('#' + ID_MICROPOPUP);
        if (!popup) fermerMicroPopupGlossaire();
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') { fermerMicroPopupGlossaire(); return; }
        if (e.key === 'Enter' || e.key === ' ') {
            const terme = e.target.closest && e.target.closest('[data-glossaire]');
            if (terme) {
                e.preventDefault();
                const cle = terme.getAttribute('data-glossaire');
                const entree = glossaireDict()[cle];
                if (entree) afficherMicroPopupGlossaire(entree, terme);
            }
        }
    });

    window.addEventListener('sectionAffichee', function(e) {
        const id = e && e.detail && e.detail.idSousSection;
        if (id !== 'aide-reference') return;
        setTimeout(function() {
            const conteneur = document.getElementById('glossaire-rendu');
            if (conteneur && !_glossaireRenduAideFait) {
                afficherDansConteneurGlossaire(conteneur);
                _glossaireRenduAideFait = true;
            }
        }, 150);
    });
}

// ============================================================================
// API PUBLIQUE + ALIAS RÉTRO-COMPAT
// ============================================================================

window.accompagnement = {
    // Core
    estActif: estAccompagnementActif,
    definirActif: definirAccompagnementActif,
    masquerTout: masquerTout,
    ajouterEntrees: ajouterEntrees,
    obtenirEntree: obtenirEntree,
    catalogue: CATALOGUE_ACCOMPAGNEMENT,

    // Hover
    afficherHover: afficherHover,
    masquerHover: masquerHover,

    // Popup
    afficherAide: afficherAideContextuelle,
    fermerAide: fermerAideContextuelle,
    afficherPopupPrimo: afficherPopupPrimo,
    fermerPopupPrimo: fermerPopupPrimo,
    afficherBulleDecouverte: afficherBulleDecouverte,
    initialiserPopup: initialiserPopup,

    // Terme / glossaire
    afficherTerme: afficherTermeGlossaire,
    afficherDansConteneur: afficherDansConteneurGlossaire,
    afficherMicroPopup: afficherMicroPopupGlossaire,
    fermerMicroPopup: fermerMicroPopupGlossaire,
    enrichirTermesGlossaire: enrichirTermesGlossaire,
    listerTermesTries: listerTermesTries
};

// ---- Globals nécessaires au dispatcher data-action de main.js ---------------
// Ces 4 noms sont référencés dans des attributs HTML data-action et/ou des
// handlers de rendu DOM. main.js:608 fait `fn = window[action]; fn()`.
window.basculerBulleAncree = basculerBulleAncree;
window.fermerPopupPrimo = fermerPopupPrimo;
window.fermerAideContextuelle = fermerAideContextuelle;

// Bascule globale de l'aide dans les pages. Pref unique → pilote les 4 sous-systèmes.
// Cette fonction reflète l'état courant sur l'interrupteur « Aide dans les pages » du
// panneau « Assistance » (lot « Les deux parcours », 8 nov. 2026 ; il était dans le menu).
function synchroniserControlesAssistance() {
    var actif = estAccompagnementActif();
    var inter = document.getElementById('assistance-interrupteur');
    if (inter) inter.setAttribute('aria-checked', actif ? 'true' : 'false');
}
window.synchroniserControlesAssistance = synchroniserControlesAssistance;
window.basculerAssistance = function() {
    var actif = !estAccompagnementActif();
    definirAccompagnementActif(actif);
    synchroniserControlesAssistance();
    if (window.notifications && typeof window.notifications.info === 'function') {
        window.notifications.info(actif ? 'Assistance activée' : 'Assistance désactivée');
    }
};
if (document.readyState !== 'loading') {
    synchroniserControlesAssistance();
} else {
    document.addEventListener('DOMContentLoaded', synchroniserControlesAssistance);
}

// ---- API sémantique conservée -----------------------------------------------
// afficherAideContextuelle : API publique pour ouvrir une popup par clé.
window.afficherAideContextuelle = afficherAideContextuelle;

// ============================================================================
// INITIALISATION
// ============================================================================

function initialiserTout() {
    migrerPrefAccompagnement();
    // Synchroniser les body classes au démarrage pour refléter la pref
    // (utilisées par CSS pour la visibilité des .btn-aide-contextuelle et
    // .primo-aide).
    const actif = estAccompagnementActif();
    document.body.classList.toggle('tour-guide-actif', actif);
    document.body.classList.toggle('aide-contextuelle-active', actif);
    initialiserHover();
    initialiserPopup();
    initialiserTerme();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialiserTout);
} else {
    initialiserTout();
}

})();
