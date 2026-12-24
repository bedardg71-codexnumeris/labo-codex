/**
 * materiel-aide.js — Conception › « Apporter mon matériel » : ce qui guide l'accueil et l'étiquetage, et la carte
 * d'aide de la page.
 *
 * Lot « La carte d'aide dans Apporter mon matériel » (13 nov. 2026 ; décision de Grégoire, 12 nov., 10 h 31 à 10 h 55).
 * L'étiquetage avait deux guides qui se superposaient : les consignes de la page et la carte du parcours « Évaluer une
 * première production ». Ils sont fusionnés : les consignes de la page entrent dans la carte et la complètent.
 *
 *   · UNE SEULE DÉFINITION, pour deux usages : ce qui guide l'accueil, l'étiquetage et l'exemple, et qui ne dépend que
 *     de la page (les zones, les flèches, ce que la carte évite, le halo, la ligne du geste, le complément). L'étape
 *     « Ta grille » du parcours (`parcours-evaluer.js`) et la carte de la page l'appellent toutes deux ; aucune copie.
 *   · LA CARTE DE LA PAGE passe par `ParcoursMoteur.lancer` : mêmes flèches, même halo, même place, même glisser. Elle
 *     n'est pas un parcours : elle n'entre pas dans la liste des parcours (`Assistance.enregistrer` n'est pas appelé),
 *     n'écrit ni progression ni reprise, n'allume aucune pastille. Elle suit l'écran ; sur la confirmation d'une grille
 *     créée ou sur une autre page, elle se ferme, et revient au retour si l'interrupteur est ouvert.
 *   · L'INTERRUPTEUR, en haut de la page (« M'accompagner pour étiqueter ma grille », mots de Grégoire) : ÉTEINT à la
 *     première arrivée dans la page ; ensuite, il garde l'état où la personne l'a laissé (Grégoire, 16 nov. 2026,
 *     15 h 48 ; plans de travail/CONSIGNE-2026-11-16-decouvrir-en-ligne.md). Seul un geste de la personne compte comme
 *     un choix : l'interrupteur touché, ou le lien de sortie de la carte, qui l'éteint. Arriver dans la page, créer
 *     une grille, lancer un parcours : rien de cela n'écrit. (La règle du 12 nov. — ouvert à chaque arrivée tant
 *     qu'aucune grille n'était créée par l'étiquetage — est retirée, avec `grilleCreee` et le cas des bancs.)
 *     Pendant un parcours, quel qu'il soit, il ne se montre pas et la carte de la page ne s'ouvre pas (une carte ouverte
 *     se ferme quand un parcours se lance : le moteur n'en joue qu'une). Fermer la carte par son lien de sortie ferme
 *     l'interrupteur : les deux ne se contredisent jamais.
 *   · CE QU'IL RETIENT : `laboCodex.aideMateriel` ({ ouvert }), dans `localStorage`, hors de `db` et hors trimestre (du
 *     genre de `laboCodex.vue`) : une préférence d'interface de l'appareil, qui n'entre ni dans le codex ni dans les
 *     données de la personne. Sans la clé, ou sans `ouvert`, l'interrupteur est éteint.
 *     STOCK, assumé (la clé écrite sous la règle du 12 nov.) : `ouvert: false` → éteint, comme laissé ; `ouvert: true`
 *     → allumé, y compris quand ce `true` a été noté à la création d'une grille sans que la personne ait touché
 *     l'interrupteur (c'est l'état qu'elle voyait) ; `grilleCreee` seul, ou rien → éteint. Un `grilleCreee` resté dans
 *     la clé n'est plus lu ; il part au prochain geste de la personne. Rien n'est écrit pour réparer.
 *   · VUE SIMPLE : sa navigation ne mène pas à cette page ; rien n'y est ajouté (ni interrupteur, ni carte).
 *   · UN GESTE À LA FOIS (#1281, 1.288 ; essai novice du 14 nov. 2026, lot 4 f) : dans l'étiquetage, les trois pas
 *     généraux se lisent une fois, jusqu'au premier geste, puis attendent derrière « Comment étiqueter ? » ; la carte ne
 *     garde que la consigne du moment. L'exercice sur l'exemple mène dans un ordre fixe sur sa première section
 *     (`materielDissection.aide()`, `sorte: 'ordre'`), puis dit « La première section est faite » (`lignes`). Sur la
 *     grille de la personne, aucun ordre imposé : l'aide suit le premier manque, comme avant.
 *
 * Les mots : ceux de l'accueil et de l'étiquetage sont ceux de la page, mot pour mot (les trois cartes de l'accueil ;
 * `materielDissection.consignes()`). PROPOSÉS le 13 nov. 2026, lus par l'enseignant·e, corrigeables : le titre de la
 * carte, son lien de sortie, la fin de la ligne de l'exemple hors du parcours (« Quitter l'exemple »).
 */
(function () {
    'use strict';

    var CLE = 'laboCodex.aideMateriel';

    function M() { return window.ParcoursMoteur; }
    function el(id) { return document.getElementById(id); }
    function qs(sel) { return document.querySelector(sel); }
    function vis(e) { var m = M(); return !!(e && m && m.visible(e)); }
    function dissection() { return window.materielDissection || null; }

    // ------------------------------------------------------------------
    // Ce qui guide la page (pour « Ta grille » et pour la carte de la page)
    // ------------------------------------------------------------------

    function pageVisible() { return vis(el('conception-materiel')); }
    function accueilVisible() { return vis(el('materiel-accueil')); }
    function dissectionOuverte() { return vis(el('materiel-dissection')); }
    function exempleOuvert() { var d = dissection(); return dissectionOuverte() && d ? d.exempleOuvert() : null; }

    /** L'aide de la dissection ouverte (celle de la personne, ou l'exercice de l'exemple), sinon null. */
    function aideOuverte() {
        var d = dissection();
        if (!dissectionOuverte() || !d || exempleOuvert() === 'complet') return null;
        return d.aide();
    }

    /** Ce que désigne l'aide : l'étiquette à prendre, le morceau où toucher, le champ sous la lecture. */
    function ciblesDeLAide(a) {
        return a ? [a.etiquetteEl, a.morceauEl, a.cibleEl].filter(vis) : [];
    }

    /** Le premier des deux gestes : prendre l'étiquette (si elle n'est pas en main), puis toucher le morceau, sinon le champ. */
    function premierGesteDeLAide(a) {
        if (!a) return null;
        if (vis(a.etiquetteEl) && !a.enMain) return a.etiquetteEl;
        // 13 nov. 2026 : un morceau défilé hors du canevas n'est pas entouré ; le moteur l'aurait amené (`suivreContour`),
        // et la feuille aurait bougé sous la personne qui étiquette ailleurs.
        if (vis(a.morceauEl)) return a.morceauVu ? a.morceauEl : null;
        return vis(a.cibleEl) ? a.cibleEl : null;
    }

    /** La lecture de l'application (« la grille lue en dessous »), si une partie en est à l'écran. */
    function lectureALEcran() {
        var r = qs('#materiel-dissection .dissection-resultat');
        if (!vis(r)) return null;
        var b = r.getBoundingClientRect();
        return b.bottom > 0 && b.top < window.innerHeight ? r : null;
    }

    /**
     * « Quitter l'exemple » (ou « Coller une autre grille »), dans l'en-tête de l'étiquetage : la carte ne le couvre pas.
     * ↻ 8 déc. 2026 (police Luciole, verdict WebKit de la 1.269.0) : à 1180 × 820, la carte, posée en haut à gauche, en
     * couvrait le bas (32 px sous Chromium) et prenait son toucher sous WebKit.
     */
    function sortieDeLEtiquetage() {
        var b = qs('#materiel-dissection [data-action="materielDissection.collerAutre"]');
        return vis(b) ? [b] : [];
    }

    function zones() {
        if (dissectionOuverte()) {
            if (exempleOuvert() === 'complet') return [el('dissection-palette'), el('dissection-canevas')].concat(sortieDeLEtiquetage());
            // La palette aussi, sans flèche (`fleches` ne nomme que les cibles de l'aide) : la carte ne se pose pas sur
            // les étiquettes qu'on prend (mesuré sous WebKit le 12 nov. : elle couvrait « Points »).
            var c = ciblesDeLAide(aideOuverte());
            return (c.length ? c : [el('materiel-dissection')]).concat(vis(el('dissection-palette')) ? [el('dissection-palette')] : [], sortieDeLEtiquetage());
        }
        return [qs('#materiel-accueil .materiel-collage')];
    }

    /** Les flèches : vers l'étiquette à prendre et le morceau (ou le champ) ; l'exemple complet : la légende et la grille. */
    function fleches() {
        if (!dissectionOuverte()) return null;
        if (exempleOuvert() === 'complet') return [el('dissection-palette'), el('dissection-canevas')];
        return ciblesDeLAide(aideOuverte());
    }

    /**
     * Dans la dissection, la carte ne couvre jamais ce que l'aide désigne (le halo ET l'autre geste). L'exemple complet
     * (essai du 12 nov., capture de 11 h 00 : la carte demandait de regarder « la grille lue en dessous » et en couvrait
     * une partie) : quand la lecture est à l'écran, la carte l'évite.
     */
    function aussiEviter() {
        // L'interrupteur (13 nov. 2026, sa place à droite) : la carte ne le couvre pas, il est ce qui la ferme.
        var i = [qs('#materiel-aide-interrupteur .interrupteur')].filter(vis);
        if (!dissectionOuverte()) return i;
        if (exempleOuvert() === 'complet') { var l = lectureALEcran(); return (l ? [l] : []).concat(i); }
        return ciblesDeLAide(aideOuverte()).concat(i);
    }

    function contour() {
        return dissectionOuverte() ? premierGesteDeLAide(aideOuverte()) : el('materiel-zone-collage');
    }

    // Lignes du geste PROPOSÉES (12 nov. 2026, à valider par Grégoire) : elles nomment les boutons tels qu'ils sont écrits.
    var GESTE_ACCUEIL = "Colle ta grille, montre ce qu'est chaque partie, puis touche « Créer ma grille » ; ou touche « Composer ma grille ».";
    // L'exemple ouvert : sa ligne nomme sa sortie, qui est sur la page, « Quitter l'exemple » (PROPOSÉES le 13 nov. 2026).
    // 14 nov. 2026 (lot 4c) : la carte du parcours n'offre plus l'exemple ni sa sortie (« Passer à ma grille ») ; les
    // deux lignes qui la nommaient sont parties avec elle.
    var GESTE_EXEMPLE_COMPLET_PAGE = "Regarde chaque étiquette, puis la grille lue en dessous ; touche ensuite « Quitter l'exemple ».";
    var GESTE_EXEMPLE_FAIT_PAGE = "L'exemple est étiqueté : touche « Quitter l'exemple ».";

    /**
     * La ligne du geste : dans l'étiquetage, elle suit le premier manque (`materielDissection.aide()`) ; l'exemple
     * complet, sa ligne ; à l'accueil, la sienne.
     *
     * ⚠ « L'exemple est étiqueté » NE S'AFFICHE JAMAIS TANT QUE DES PARTIES RESTENT SANS ÉTIQUETTE (vécu par Grégoire
     * le 14 nov. 2026 : après UN critère, UN descripteur et UNE valeur de points, la carte le disait déjà).
     * #1281 (1.288) : l'exercice sur l'exemple a son aide à lui (`aideDeLExercice`, js/materiel-dissection.js) : un pas
     * de l'ordre fixe tant que la première section n'est pas faite, puis le message de la section faite (des lignes,
     * `lignes()` : la ligne du geste se tait) tant qu'une partie reste sans étiquette. L'aide ordinaire, et son « prêt »,
     * ne reviennent que tout étiqueté. « Il reste N parties sans étiquette » (14 nov.) n'a plus de cas : retiré.
     */
    function geste() {
        var a = aideOuverte();
        if (a) {
            if (exempleOuvert() && (a.sorte === 'pret' || a.sorte === 'pretCodes')) return GESTE_EXEMPLE_FAIT_PAGE;
            return a.phrase;
        }
        if (exempleOuvert() === 'complet') return GESTE_EXEMPLE_COMPLET_PAGE;
        return GESTE_ACCUEIL;
    }

    /**
     * #1281 : « La première section est faite » (mots validés par Grégoire le 14 nov. 2026, `TEXTES_EXERCICE`). Le seul
     * moment où la carte porte des lignes : deux constats, puis les deux suites possibles.
     */
    function lignes() {
        var a = aideOuverte(), L = window.materielDissectionLecture;
        if (!a || a.sorte !== 'sectionFaite' || !L) return [];
        var t = L.TEXTES_EXERCICE.sectionFaite;
        return [
            { texte: t.titre, note: true },
            { texte: t.note, note: true },
            { texte: t.continuer, geste: true },
            { texte: t.suite, geste: true }
        ];
    }

    /**
     * #1281 : « Comment étiqueter ? ». Les trois pas généraux se lisent une fois, jusqu'au premier geste ; ensuite la
     * carte ne garde que la consigne du moment, et ce bouton les rend (ou les replie). Sans objet à l'accueil, devant
     * l'exemple complet, et tant que les pas sont encore à l'écran sans avoir été repliés.
     */
    function boutons() {
        var d = dissection(), L = window.materielDissectionLecture;
        if (!L || !d || !dissectionOuverte() || exempleOuvert() === 'complet' || !d.etatCourant().pasLus) return [];
        return [{ libelle: L.TEXTES_EXERCICE.commentEtiqueter, action: function () { dissection().montrerLesPas(); planifier(); } }];
    }

    // Les trois cartes de l'accueil, mot pour mot celles de la page (validées par Grégoire le 18 oct. 2026).
    var ETAPES_ACCUEIL = [
        { titre: 'Copie ton tableau', texte: 'Ouvre ta grille dans son fichier d’origine (Word, Pages ou un autre traitement de texte), sélectionne le tableau entier – pas seulement le texte de ses cases (ou ses cellules), mais bien le tableau –, puis copie-le. Le texte copié d’un PDF est accepté aussi, mais il arrive sans ses cases : le fichier d’origine donne un meilleur résultat.' },
        { titre: 'Colle-le ici', texte: 'Ta grille s’affiche telle quelle, chaque ligne de chaque case devenue une partie.' },
        { titre: 'Étiquette, puis crée', texte: 'Avec les étiquettes de la légende, tu identifies tes sections, tes critères, tes points ; l’application te montre ensuite la grille telle qu’elle la comprend. Clique sur « Créer ma grille » afin de la ranger dans « Grilles de critères ».' }
    ];

    /**
     * Le complément de la carte : ce que la page disait de faire, selon l'écran. À l'accueil, ses trois cartes ; dans
     * l'étiquetage, ses trois étapes, jusqu'au premier geste (#1281) ; un outil en main, sa phrase ; l'exemple complet, rien (ses étiquettes sont posées :
     * sa ligne du geste dit quoi regarder).
     */
    function complement() {
        if (dissectionOuverte()) {
            var d = dissection(), c = d ? d.consignes() : null;
            if (!c) return null;
            if (c.outil) return [{ texte: c.outil }];
            if (exempleOuvert() === 'complet') return null;
            // #1281 : une seule consigne à la fois. Les trois pas, lus une fois, attendent derrière « Comment étiqueter ? ».
            if (c.replie) return null;
            return c.etapes.map(function (t) { return { texte: t }; });
        }
        return accueilVisible() ? ETAPES_ACCUEIL : null;
    }

    // ------------------------------------------------------------------
    // La carte de la page
    // ------------------------------------------------------------------

    // PROPOSÉS (13 nov. 2026, lus par l'enseignant·e, corrigeables).
    var TITRE = 'Ta grille, pas à pas';
    var SORTIE = 'Fermer l’accompagnement';

    var DEF = {
        id: 'aide-materiel',
        sansRang: true,     // ce n'est pas un parcours : pas de « 1 sur 1 »
        sansEchap: true,    // Échap pose l'étiquette en main (la dissection) : il ne ferme pas la carte
        lienSortie: SORTIE,
        etapes: [{
            titre: TITRE,
            texte: '',
            get geste() { return geste(); },
            // #1281 : les lignes de « La première section est faite » et le bouton « Comment étiqueter ? » suivent l'écran.
            lignesVivantes: true,
            lignes: lignes,
            get boutons() { return boutons(); },
            complement: complement,
            zones: zones,
            fleches: fleches,
            aussiEviter: aussiEviter,
            contour: contour
        }]
    };

    // ------------------------------------------------------------------
    // L'interrupteur et ce qu'il retient
    // ------------------------------------------------------------------

    function lirePref() {
        try {
            var v = JSON.parse(window.localStorage.getItem(CLE) || 'null');
            return v && typeof v === 'object' ? v : {};
        } catch (e) { return {}; }
    }

    function ecrirePref(maj) {
        // Dans la démo (13 nov. 2026), rien ne se retient : un geste fait dans la démo n'écrit pas hors d'elle (le
        // confinement de la démo). L'état vaut pour la visite.
        if (typeof estEnModeDemo === 'function' && estEnModeDemo()) return;
        try { window.localStorage.setItem(CLE, JSON.stringify(maj)); } catch (e) { /* stockage refusé : l'état vaut pour la visite */ }
    }

    /**
     * L'état de l'interrupteur à l'arrivée dans la page : ÉTEINT, sauf si la personne l'a laissé allumé (16 nov. 2026).
     */
    function aLArrivee() {
        return lirePref().ouvert === true;
    }

    var ouvert = false;       // l'interrupteur, pour la visite en cours
    var surLaPage = false;    // la page était-elle affichée au dernier réglage ? (une arrivée : elle ne l'était pas)
    var prevu = false;

    function ecranGuide() { return accueilVisible() || dissectionOuverte(); }
    function vueSimple() { return !!(document.body && document.body.classList.contains('vue-simple')); }
    function joueLaCarte() { var m = M(); return !!(m && m.joue(DEF)); }
    function parcoursEnCours() { var m = M(); return !!(m && m.actif() && !m.joue(DEF)); }

    function fermerLaCarte() { if (joueLaCarte()) M().fermer(); }

    /** La carte tient tant que l'interrupteur est ouvert et que l'écran est l'accueil ou l'étiquetage. */
    function tient() { return ouvert && !vueSimple() && pageVisible() && ecranGuide(); }

    /** Le lien de sortie de la carte ferme l'interrupteur. */
    function surSortie() {
        ouvert = false;
        ecrirePref({ ouvert: false });
        planifier();
    }

    /**
     * La place de l'interrupteur (Grégoire, 13 nov. 2026, 10 h 00 : « après le paragraphe, à droite ») : à l'accueil,
     * sous le paragraphe d'introduction ; dans l'étiquetage, sous son en-tête. Un seul élément, déplacé : une seule
     * case à cocher, un seul état.
     */
    function placer(zone) {
        var apres = dissectionOuverte() ? qs('#materiel-dissection .dissection-tete')
            : accueilVisible() ? qs('#materiel-accueil .materiel-intro') : null;
        if (apres && zone.previousElementSibling !== apres) apres.insertAdjacentElement('afterend', zone);
    }

    /**
     * Règle l'interrupteur et la carte sur l'état de la page. Appelé après chaque changement : une sous-section
     * affichée, l'accueil ou la confirmation rendus, le moteur lancé ou fermé, l'interrupteur touché.
     */
    function regler() {
        prevu = false;
        var zone = el('materiel-aide-interrupteur'), bascule = el('materiel-aide-bascule');
        if (!zone || !bascule || !M()) return;
        if (!pageVisible() || vueSimple()) {
            surLaPage = false;
            zone.classList.add('u-hide');
            fermerLaCarte();
            return;
        }
        if (!surLaPage) { surLaPage = true; ouvert = aLArrivee(); }
        placer(zone);
        var parcours = parcoursEnCours();
        zone.classList.toggle('u-hide', parcours || !ecranGuide());
        bascule.checked = ouvert;
        if (parcours) return;
        if (!tient()) { fermerLaCarte(); return; }
        if (!joueLaCarte()) M().lancer(DEF, { surQuitter: surSortie, verifier: tient });
    }

    /** Au tour suivant : le moteur signale sa fermeture avant que la sortie de la carte ait fermé l'interrupteur. */
    function planifier() {
        if (prevu) return;
        prevu = true;
        setTimeout(regler, 0);
    }

    /** L'interrupteur touché (`data-on-change`). */
    function basculer(bascule) {
        ouvert = !!(bascule && bascule.checked);
        ecrirePref({ ouvert: ouvert });
        // 13 nov. 2026 : la carte rouverte par la personne amène dans le canevas le morceau qu'elle désigne (un geste
        // d'étiquetage, lui, ne déplace plus la feuille).
        var d = dissection();
        if (ouvert && d) d.amenerLeMorceauDesigne();
        regler();
    }

    function initialiser() {
        window.addEventListener('sectionAffichee', planifier);
        document.addEventListener('parcoursMoteur', planifier);
        planifier();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialiser);
    else initialiser();

    window.MaterielAide = {
        // Ce qui guide la page (« Ta grille » du parcours et la carte de la page).
        dissectionOuverte: dissectionOuverte,
        exempleOuvert: exempleOuvert,
        zones: zones,
        fleches: fleches,
        aussiEviter: aussiEviter,
        contour: contour,
        geste: geste,
        complement: complement,
        lignes: lignes,
        boutons: boutons,
        // L'interrupteur.
        basculer: basculer,
        regler: planifier,
        // Pour les bancs (lecture seule) : la définition de la carte, la clé de la préférence, l'état.
        definition: function () { return DEF; },
        CLE: CLE,
        ouvert: function () { return ouvert; }
    };
})();
