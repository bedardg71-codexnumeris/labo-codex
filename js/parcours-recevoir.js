/* =================================================================
   LE PARCOURS « RECEVOIR LES PRODUCTIONS, RENDRE TES RÉTROACTIONS » (quatrième parcours, 9 nov. 2026)
   plans de travail/CONSIGNE-LOT-2026-11-08-parcours-4-recevoir-et-rendre.md.

   Le cycle pour lequel l'application existe : recevoir les productions (Évaluation › Préparer), les
   vérifier avant l'import, les annoter (les tampons d'abord), les évaluer, verrouiller la rétroaction,
   puis la rendre en PDF (« Exporter pour Léa ») et la remettre. Deux voies : avec des fichiers (neuf
   étapes) ; sans fichier (« Rien à importer », à la bulle 1 : les étapes 6 à 9, comptées « n sur 4 »).
   Il ne démarre jamais de lui-même.

   ⚠ Les textes sont ceux que Grégoire a validés le 8 nov. (8 h 49 à 9 h 15, revus de 14 h 24 à 14 h 30),
   avec les corrections du 9 nov. (10 h 01 à 10 h 04 : étapes 5 et 7), posés mot pour mot :
   tests/unit/sentinelle-parcours-recevoir-2026-11-09.test.js les confronte à la consigne.

   · Une étape avance sur l'état atteint : des fichiers dans la file, un fichier neuf en stock, la page
     d'annotation ouverte, « Enregistrer » touché dans « Tampons et rétroactions », le mode Évaluer,
     chaque critère avec son niveau ou ses points, une évaluation neuve verrouillée, l'export Léa fini.
   · Le parcours retient sa voie et ce qui existait à « Commencer » (`parcoursRecevoir`, une préférence :
     des identifiants, rien des données de la personne), pour « Reprendre » comme pour « Refaire ».
   · La condition d'entrée (question 7, Cowork, 9 nov.) : une production du groupe-cours actif qui nomme sa
     grille, son échelle et sa cartouche. Il se joue sur les vraies données : la démo ouverte se referme.
   ================================================================= */
(function () {
    'use strict';

    var ID = 'recevoir';
    var CLE_CTX = 'parcoursRecevoir';
    var M = function () { return window.ParcoursMoteur; };

    // Texte validé par Grégoire (8 nov., 14 h 30) : la phrase du panneau sans production prête.
    var REFUS = "Commence par « Évaluer une première production » : il te faut décrire ta production, avec sa grille, pour recevoir celles de tes étudiant·es.";

    // ---------- Utilitaires (ceux des parcours précédents ; le moteur ne les offre pas) ----------

    function attendre(condition, delai) {
        var restants = Math.ceil((delai || 2000) / 50);
        return new Promise(function (ok) {
            (function tour() {
                var v = false;
                try { v = !!condition(); } catch (e) { v = false; }
                if (v || restants-- <= 0) { ok(v); return; }
                setTimeout(tour, 50);
            })();
        });
    }

    function el(id) { return document.getElementById(id); }
    function vis(e) { return !!(e && M().visible(e)); }
    function qs(sel) { return document.querySelector(sel); }
    function sousSectionVisible(id) { return vis(el(id)); }

    function aller(section, sous) {
        if (sousSectionVisible(section + '-' + sous)) return;
        if (typeof naviguerVers === 'function') naviguerVers(section, sous);
    }

    function enDemo() { return typeof estEnModeDemo === 'function' && estEnModeDemo(); }

    /** Une fenêtre (9999) : la bulle, les flèches et le contour passent au-dessus d'elle (règle du parcours 9). */
    function surModale(oui) {
        document.body.classList.toggle('parcours-sur-modale', !!oui && window.innerWidth >= 700);
    }

    // ---------- Ce que le parcours retient (`parcoursRecevoir`) ----------
    // Dans le modèle (« Je regarde », js/parcours-recevoir-modele.js), le repère vit EN MÉMOIRE : rien ne s'écrit
    // hors de la démo, pas même la préférence (le patron du modèle d'« Évaluer »).

    var enModele = false;
    var ctxModele = {};

    function lireCtx() {
        if (enModele) return ctxModele;
        var v = typeof obtenirPreference === 'function' ? obtenirPreference(CLE_CTX) : null;
        return v && typeof v === 'object' ? v : {};
    }

    function majCtx(maj) {
        if (enModele) { ctxModele = Object.assign({}, ctxModele, maj); return ctxModele; }
        var ctx = Object.assign({}, lireCtx(), maj);
        if (typeof definirPreference === 'function') definirPreference(CLE_CTX, ctx);
        return ctx;
    }

    // ---------- Les données, lues ----------

    function lireMode(nom) {
        if (typeof obtenirDonneesSelonMode === 'function') return obtenirDonneesSelonMode(nom) || [];
        return [];
    }

    function fichiersDuGroupe() {
        var s = window.travauxStockage;
        return s && typeof s.obtenirFichiersGroupeActif === 'function' ? (s.obtenirFichiersGroupeActif() || []) : [];
    }

    function evaluationsVerrouillees() {
        return lireMode('evaluationsSauvegardees').filter(function (e) { return e && e.id && e.verrouillee === true && !e.remplaceeParId; });
    }

    function ids(liste) { return liste.map(function (x) { return x.id; }); }

    /** Une production prête : elle nomme sa grille, son échelle et sa cartouche (question 7, 9 nov.). */
    function productionPrete(p) { return !!(p && p.id && p.grilleId && p.echelleId && p.cartoucheId); }

    function condition() {
        if (enDemo()) return null;   // lue sur les vraies données, au lancement, une fois la démo refermée
        if (typeof contexteActifEstService === 'function' && contexteActifEstService()) return REFUS;
        var gc = typeof db !== 'undefined' ? db.getSync('groupeCoursActif', null) : null;
        if (!gc || !gc.id) return REFUS;
        return lireMode('productions').some(productionPrete) ? null : REFUS;
    }

    // ---------- La file, l'import, la page d'annotation ----------

    function fileDAttente() {
        var t = window.travauxImport;
        return t && typeof t.obtenirFileDAttente === 'function' ? (t.obtenirFileDAttente() || []) : [];
    }

    function fichierNeuf() {
        var avant = lireCtx().fichiersAvant || [];
        return fichiersDuGroupe().find(function (x) { return x && x.id && avant.indexOf(x.id) === -1; }) || null;
    }

    function fichierOuvert() {
        var v = window.travauxVisionneuse;
        var f = v && typeof v.getFichierActuel === 'function' ? v.getFichierActuel() : null;
        return f && f.id ? f : null;
    }

    function mode() {
        return window.travauxUI && typeof window.travauxUI.getModeCourant === 'function' ? window.travauxUI.getModeCourant() : null;
    }

    function annotationOuverte() { return sousSectionVisible('evaluations-annoter') && !!fichierOuvert(); }

    /** L'étape 3 : la production ouverte est retenue, pour que « Reprendre » la rouvre aux étapes 4 à 7. */
    function annotationOuverteRetenue() {
        if (!annotationOuverte()) return false;
        var f = fichierOuvert();
        if (lireCtx().fichierId !== f.id) majCtx({ fichierId: f.id, productionId: f.productionId || null });
        return true;
    }

    /**
     * « Reprendre » aux étapes 4 à 7 (relecture neuve du 9 nov. : après un rechargement, l'étape 4 retombait sur l'Accueil
     * sans rien à toucher) : la production retenue se rouvre comme « Actions › Annoter » l'ouvre,
     * puis, au besoin, en mode Évaluer, comme « Annoter ▾ › Évaluer ». Rien ne s'écrit.
     */
    async function revenirALaProduction(modeVoulu) {
        var c = lireCtx();
        if (!annotationOuverte() && c.fichierId && typeof window.ouvrirAnnotationDepuisListe === 'function') {
            window.ouvrirAnnotationDepuisListe(c.fichierId, c.productionId);
            await attendre(annotationOuverte, 4000);
        }
        if (modeVoulu === 'evaluer' && annotationOuverte() && mode() !== 'evaluer' && window.travauxUI
            && typeof window.travauxUI.basculerMode === 'function') {
            window.travauxUI.basculerMode('evaluer');
            await attendre(function () { return mode() === 'evaluer' && vis(el('travaux-palette-eval-droite')); }, 4000);
        }
    }

    function paletteTampons() { return el('travaux-palette-tampons'); }
    function engrenageTampons() { var p = paletteTampons(); return p ? p.querySelector('[title="Personnaliser"]') : null; }
    function fenetreTampons() { return el('modal-retro-observations'); }

    // « Enregistrer » touché dans « Tampons et rétroactions » : noté au toucher (la fenêtre se ferme ensuite).
    var tamponsEnregistres = false;
    document.addEventListener('click', function (ev) {
        var t = ev.target;
        if (t && t.closest && t.closest('#modal-retro-observations [data-action="travauxOutils.enregistrerRetroObservations"]')) tamponsEnregistres = true;
    }, true);

    // ---------- L'évaluation ----------

    function ecranEvaluationVisible() { return vis(el('evaluations-contenu-evaluation')); }

    function champsDesCriteres() {
        return [].slice.call(document.querySelectorAll('#listeCriteresGrille1 select[id^="eval_"], #listeCriteresGrille1 input[id^="eval_pts_"]'));
    }

    /** L'évaluation ouverte, telle qu'elle vit à l'écran (le pivot de evaluation.js), ou null. */
    function evaluationVivante() {
        if (typeof window.etatVivantEvaluationEnCours === 'function') return window.etatVivantEvaluationEnCours() || null;
        return window.evaluationEnCours || null;
    }

    /**
     * Chaque critère de la grille de l'évaluation ouverte a son niveau ou ses points. Lu dans l'évaluation, pas dans les
     * menus : au passage en mode Évaluer, les menus d'une autre copie restent un instant à l'écran (mesuré : l'étape 6
     * avançait sans aucun niveau choisi). Avec un fichier, l'évaluation doit être celle du fichier ouvert.
     */
    function chaqueCritereAttribue() {
        var ec = evaluationVivante();
        if (!ec || !ec.grilleId || !ec.etudiantDA || !evaluationDuFichierOuvert(ec)) return false;
        return champsTousRemplis() && criteresTousAttribues(ec);
    }

    /** Avec un fichier, l'évaluation ouverte est celle du fichier ouvert (même étudiant·e, même production). */
    function evaluationDuFichierOuvert(ec) {
        if (voie() !== 'fichiers') return true;
        var f = fichierOuvert();
        return !!(f && f.etudiantDA === ec.etudiantDA && f.productionId === ec.productionId);
    }

    /** À l'écran : chaque menu de niveau, chaque champ de points visible a sa valeur. */
    function champsTousRemplis() {
        var champs = champsDesCriteres().filter(vis);
        return champs.length > 0 && champs.every(function (c) { return String(c.value || '').trim() !== ''; });
    }

    /** Dans l'évaluation : chaque critère de sa grille a son niveau ou ses points. */
    function criteresTousAttribues(ec) {
        var g = (typeof db !== 'undefined' && typeof cle === 'function' ? (db.getSync(cle('grillesTemplates'), []) || []) : [])
            .find(function (x) { return x && x.id === ec.grilleId; });
        var criteres = g && Array.isArray(g.criteres) ? g.criteres : [];
        var niveaux = ec.criteres || {}, points = ec.pointsAnalytiques || {};
        return criteres.length > 0 && criteres.every(function (c) {
            return !!niveaux[c.id] || (typeof points[c.id] === 'number' && !isNaN(points[c.id]));
        });
    }

    /**
     * Vrai quand `condition` l'est trois passages de suite de la sonde (environ 360 ms), après un état non rempli (#1299, ci-dessous). Au passage en mode Évaluer,
     * l'écran et l'évaluation gardent un instant les niveaux de la copie précédente (mesuré sous Chromium : l'étape 6
     * avançait sans aucun niveau choisi) ; ils tiennent parfois plus de trois passages (#1299).
     * `condition` rend `null` tant que l'écran de l'évaluation n'est pas là : ce n'est pas « un état non rempli », et tout
     * repart de zéro. Mesuré le 24 déc. 2026 (WebKit, voie sans fichier) : la Liste comptait pour un état non rempli, et
     * les niveaux de l'évaluation précédente, à l'écran environ 200 ms, faisaient les étapes 1 et 2.
     * La sonde passe aussi à chaque défilement : un passage à moins de PASSAGE_MS du précédent ne compte pas.
     */
    function tenu(condition, horloge) {
        var maintenant = horloge || function () { return performance.now(); };   // une durée : l'heure de l'appareil peut changer
        var suite = 0;
        var vuFaux = false;
        var dernier = 0;
        var garde = function () {
            var ok = condition();
            if (ok === null) { suite = 0; vuFaux = false; return false; }
            if (!ok) { vuFaux = true; suite = 0; return false; }
            var t = maintenant();
            if (suite > 0 && t - dernier < PASSAGE_MS) return false;
            dernier = t;
            suite++;
            // #1299 : les niveaux de la copie précédente tiennent parfois plus de trois passages (mesuré sous Chromium :
            // « S, S, S, S » environ 800 ms, puis les menus se vident). Trois passages suffisent donc seulement après
            // un état non rempli vu depuis l'entrée dans l'étape (les niveaux sont choisis ici) ; sinon, l'évaluation
            // déjà complète à l'entrée (rouverte) doit tenir PASSAGES_SANS_VIDE passages (environ 1,4 s).
            return suite >= 3 && (vuFaux || suite >= PASSAGES_SANS_VIDE);
        };
        // Remise à zéro à l'entrée de l'étape : sans elle, le compte d'un passage précédent (« Refaire » sans recharger
        // la page) laissait avancer l'étape dès la première sonde (relecture neuve du 9 nov.).
        garde.reprendre = function () { suite = 0; vuFaux = false; };
        return garde;
    }
    var PASSAGES_SANS_VIDE = 12;
    var PASSAGE_MS = 60;   // la moitié du pas de la sonde (SONDE_MS, parcours-moteur.js)

    function critereAAttribuer() {
        return champsDesCriteres().find(function (c) { return vis(c) && String(c.value || '').trim() === ''; }) || null;
    }

    function verrouNeuf() {
        var avant = lireCtx().verrousAvant || [];
        return evaluationsVerrouillees().some(function (e) { return avant.indexOf(e.id) === -1; });
    }

    /**
     * L'évaluation ouverte est verrouillée (Grégoire, 22 nov. 2026, aperçu n° 53 ; tranché par Cowork le 27 nov.) : elle
     * fait l'étape « Ta rétroaction » comme un verrou neuf. Déjà verrouillée à « Commencer », elle ne pouvait jamais
     * satisfaire `verrouNeuf`, même déverrouillée puis reverrouillée (son identifiant est dans `verrousAvant`), et la bulle
     * disait « Verrouiller » sous un bouton « Déverrouiller ». L'évaluation ouverte : celle que le formulaire montre
     * (l'étudiant·e et la production, et l'identifiant qu'il modifie s'il en retient un) ; avec un fichier, celle du
     * fichier ouvert (`evaluationDuFichierOuvert`).
     */
    function evaluationOuverteVerrouillee() {
        var ec = evaluationVivante();
        if (!ec || !ec.etudiantDA || !ec.productionId || !evaluationDuFichierOuvert(ec)) return false;
        return evaluationsVerrouillees().some(function (e) {
            return (!ec.idModification || e.id === ec.idModification)
                && String(e.etudiantDA) === String(ec.etudiantDA) && e.productionId === ec.productionId;
        });
    }

    /** « Ta rétroaction » est faite : un verrou neuf, ou l'évaluation ouverte verrouillée. */
    function verrouPose() { return verrouNeuf() || evaluationOuverteVerrouillee(); }

    function boutonVerrou() { return el('btnVerrouillerEvaluation'); }

    /**
     * Le menu « Actions… » d'une ligne de la Liste qui offre ce geste (`evaluer`, `annoter`). Avec un `statut`
     * (l'identifiant que la Liste pose en classe sur la pastille de la ligne, `js/liste-evaluations.js`), celui d'une
     * ligne à ce statut s'il y en a une ; sinon, le premier qui offre le geste.
     */
    function menuActions(geste, statut) {
        var menus = [].filter.call(document.querySelectorAll('#evaluations-liste select.eval-actions-select'), function (s) {
            return vis(s) && !!s.querySelector('option[value^="' + geste + '|"]');
        });
        var aCeStatut = statut ? menus.filter(function (s) {
            var r = rangeeDe(s);
            return !!(r && r.querySelector('.travaux-badge-pill.' + statut));
        }) : [];
        return aCeStatut[0] || menus[0] || null;
    }

    /**
     * « Sur la ligne d'une production importée » (l'étape « La liste ») : vu le 22 nov. 2026, le halo et la flèche allaient
     * à la première ligne qui offre « Annoter », déjà « Évalué ». Une ligne « Importé » s'il y en a une ; sinon, comme avant.
     */
    function menuAAnnoter() { return menuActions('annoter', 'importe'); }

    function rangeeDe(s) { return s ? (s.closest('tr') || s.parentElement) : null; }

    /** Le menu « Actions… » amené dans la vue de côté : à 1180 px, la Liste dépasse l'écran (comme au troisième parcours). */
    function amenerDeCote(e) {
        if (!e) return;
        var r = e.getBoundingClientRect();
        if (r.right > window.innerWidth || r.left < 0) e.scrollIntoView({ block: 'nearest', inline: 'center' });
    }

    // ---------- L'export ----------

    // L'étape 8 avance quand l'export est TÉLÉCHARGÉ (la consigne) : l'export Léa le dit par un événement, émis après le
    // téléchargement. La barre « n/n fichiers traités » se remplit aussi quand tous les PDF échouent (relecture neuve).
    var exportTelecharge = false;
    window.addEventListener('travaux-export-lea-telecharge', function (ev) {
        if (ev && ev.detail && ev.detail.fichiers > 0) exportTelecharge = true;
    });
    function exportFini() { return exportTelecharge; }
    function boutonExportLea() { return qs('[data-action="travauxUI.lancerExportLea"]'); }
    function carteExportLea() { var b = boutonExportLea(); return b ? b.closest('.travaux-archivage-carte') : null; }

    // ---------- Les contours en plus (l'étape 2 en demande trois ; le moteur n'en pose qu'un) ----------
    // Le même dessin que le moteur (classe `parcours-contour`), posé ici et retiré avec l'étape, comme le second
    // contour du deuxième parcours. Le moteur n'est pas modifié.

    var extras = [];
    var extrasTimer = null;

    function majExtras() {
        extras.forEach(function (x) {
            var cible = x.cible();
            // Rien sur ce qui ne se voit pas (une palette, la bulle par-dessus : 11 nov. 2026, capture 25).
            if (!M().actif() || !vis(cible) || !M().seVoit(cible)) { x.div.hidden = true; return; }
            var r = cible.getBoundingClientRect();
            x.div.hidden = false;
            x.div.style.left = (r.left - 5) + 'px';
            x.div.style.top = (r.top - 5) + 'px';
            x.div.style.width = (r.width + 10) + 'px';
            x.div.style.height = (r.height + 10) + 'px';
        });
    }

    function poserExtras(cibles) {
        retirerExtras();
        extras = cibles.map(function (cible, k) {
            var div = document.createElement('div');
            div.className = 'parcours-contour';
            div.id = 'parcours-contour-extra-' + k;
            div.hidden = true;
            document.body.appendChild(div);
            return { div: div, cible: cible };
        });
        extrasTimer = setInterval(majExtras, 120);
        majExtras();
    }

    function retirerExtras() {
        if (extrasTimer) clearInterval(extrasTimer);
        extrasTimer = null;
        extras.forEach(function (x) { if (x.div.parentNode) x.div.parentNode.removeChild(x.div); });
        extras = [];
    }

    // ---------- Les étapes ----------
    // « NOUS FAISONS », RÉÉCRIT LE 19 NOV. 2026 avec Grégoire (11 h 17 à 11 h 44), dans la forme de « Je regarde » et du
    // « Nous faisons » de « Mettre ta classe en place » ; consigne : plans de travail/CONSIGNE-2026-11-19-nous-faisons-recevoir.md.
    // Mot pour mot : tests/unit/sentinelle-parcours-recevoir-2026-11-09.test.js les confronte à la consigne. Chaque ligne
    // est dans son genre : une explication (`note`, sans marque), un geste (une flèche ; il se grise quand la page le dit
    // fait), la consigne (en gras, la dernière de la liste). Un geste dont rien ne dit qu'il est fait garde sa flèche
    // (`sansTemoin`) ; un geste facultatif ou conditionnel est une explication.

    function note(texte) { return { texte: texte, note: true }; }

    /**
     * La consigne ; `champs` : ce qui la rend faite, et où vont ses flèches (les critères à remplir). ⚠ Mesuré le 19 nov. 2026 :
     * au passage en mode Évaluer, les menus ET l'évaluation gardent un instant (moins de 300 ms) les niveaux de la copie
     * précédente ; la consigne paraît alors faite, puis ne l'est plus. Le parcours ne s'y trompe pas (`tenu`) ; la ligne,
     * si : dit au rapport du lot.
     */
    function consigne(texte, champs) {
        var l = { texte: texte, geste: true };
        if (champs) l.champs = champs;
        return l;
    }

    /** Un geste que la page ne peut pas voir fait (hors de l'application, ou un regard) : la flèche reste, sans crochet. */
    function sansTemoin(texte) { return { texte: texte, fait: function () { return false; } }; }

    // L'objectif du parcours (validé par Grégoire, bulles 1 et 9, 19 nov. 2026) : posé par le moteur. Une seule écriture.
    var EN_MESURE = 'de recevoir les productions de ton groupe et de rendre à chacun·e sa rétroaction en PDF';

    // ---------- La confirmation : ce qui vient d'être fait, dans CE passage ----------

    // Le passage en cours : l'étape d'où il est parti (`choisirVoie`), et « Rien à importer » touché à sa bulle 1.
    var passage = { depuis: null, rienAImporter: false };

    /**
     * « C'est fait : … », au-dessus du titre, SEULEMENT si l'étape d'avant a été faite pendant ce passage (décision de
     * Cowork, relais du 19 nov. 2026) : une étape d'où l'on repart (« Reprendre ») n'en a pas. Les étapes avancent une à
     * une : une étape après celle du départ suit une étape faite ici. La première de la voie sans fichier confirme
     * « Rien à importer », s'il a été touché dans ce passage.
     */
    function confirmation(texte, apresRienAImporter) {
        var dire = function () {
            var i = M().etapeCourante();
            if (passage.depuis === null || typeof i !== 'number') return '';
            if (i > passage.depuis) return texte;
            return i === 0 && apresRienAImporter && passage.rienAImporter ? texte : '';
        };
        dire.texte = texte;   // pour la sentinelle des textes
        return dire;
    }

    // ---------- Ce que la page dit fait ----------

    function valeurDe(id) { var s = el(id); return !!(s && String(s.value || '').trim() !== ''); }

    /** La production ouverte, telle que l'annotation la tient (ses pages). Vide si l'annotation n'est pas celle du fichier ouvert. */
    function pagesAnnotees() {
        var t = window.travauxAnnotation;
        var a = t && typeof t.getAnnotationCourante === 'function' ? t.getAnnotationCourante() : null;
        var f = fichierOuvert();
        if (!a || !f || a.fichierId !== f.id || !a.pages) return [];
        return Object.keys(a.pages).map(function (k) { return a.pages[k] || {}; });
    }

    function porte(page, quoi) { return Array.isArray(page[quoi]) && page[quoi].length > 0; }

    /** Une marque est posée sur la production ouverte : un trait, un texte, une forme. */
    function marquePosee() {
        return pagesAnnotees().some(function (p) { return porte(p, 'strokes') || porte(p, 'textAnnotations') || porte(p, 'shapes'); });
    }

    /** Un tampon est posé sur la production ouverte. */
    function tamponPose() { return pagesAnnotees().some(function (p) { return porte(p, 'stickers'); }); }

    function qsVisible(sel) { var e = qs(sel); return vis(e) ? e : null; }

    // ---------- L'étape 2 : la bulle sous les trois colonnes ----------
    // Décision de Grégoire (9 nov., 15 h 55) : la bulle ne couvre ni les Originaux, ni l'Inspecteur, ni l'Aperçu ; elle se pose
    // sous les trois colonnes (mesuré avant : elle couvrait l'Inspecteur, là où l'on choisit l'étudiant·e). Le moteur ne change
    // pas, comme à l'étape 3 du sixième parcours : l'étape lui donne ses zones, élargit la bulle à la largeur des colonnes (elle
    // en devient basse) et laisse à la page la place de défiler sous elles (`parcours-place-sous-les-colonnes`).

    function colonnes() { return qs('.pipeline-3col-grid'); }
    function boutonImporter() { return qs('[data-action="travauxUI.appliquerEtImporter"]'); }

    function bulleSousLesColonnes(oui) {
        document.body.classList.toggle('parcours-place-sous-les-colonnes', !!oui);
        var b = el('parcours-bulle'), g = colonnes();
        if (!b) return;
        var largeur = oui && vis(g) ? Math.round(Math.min(g.getBoundingClientRect().width, window.innerWidth - 16)) : 0;
        b.style.width = largeur ? largeur + 'px' : '';
    }

    /**
     * Les colonnes et « Importer ». À l'entrée de l'étape, le moteur cadre leur ensemble et la bulle se pose dessous :
     * mesuré à 1180 × 900 (colonnes côte à côte, la bulle à leur largeur) et à 820 × 1180 (colonnes empilées : le haut des
     * Originaux défile au-dessus de l'écran, sans être couvert).
     */
    function zonesSousLesColonnes() { return [colonnes(), boutonImporter()].filter(vis); }

    var ETAPE_1 = {
        // Validée par Grégoire le 19 nov. 2026, 11 h 17. L'objectif et la phrase de la poignée : posés par le moteur.
        titre: 'Leurs productions',
        lieu: true,
        amener: true,
        lieuSuite: ": c'est là que tu reçois les productions de tes étudiant·es.",
        lignes: function () {
            return [
                note("Cette fois, ce sont les productions de ton groupe : chacune se rangera sous le nom de son étudiant·e, dans ton application."),
                // Validée par Grégoire le 22 nov. 2026, 15 h 11 à 15 h 15 (CONSIGNE-2026-11-22-parcours-6-7-8-suite.md, 4).
                note("Ce parcours suit des productions évaluées. Si ta pratique est « Par standards », commence plutôt par le parcours 9, « Suivre ton groupe par cibles »."),
                sansTemoin("Télécharge dans un dossier les fichiers que tes étudiant·es t'ont remis en ligne, sans les renommer (leur nom porte le DA de l'étudiant·e : l'application s'en sert pour trouver à qui est chaque production)"),
                sansTemoin("S'ils arrivent dans un fichier ZIP, dépose-le tel quel : l'application l'ouvre et nomme les fichiers qu'elle écarte"),
                // 1.291 (M2, validé par Grégoire le 23 déc. 2026) : la photo a sa phrase ; « Rien à importer » garde l'exposé, la performance, l'entrevue.
                note("Leur travail est sur papier ? « Photographier une production », sous la zone, te permet de le prendre en photo, une page à la fois."),
                note("Ta production est un exposé, une performance, une entrevue ? « Rien à importer » te mène directement à l'évaluation."),
                consigne("Dépose les fichiers dans la zone, ou touche « Rien à importer »")
            ];
        },
        avant: async function () {
            aller('evaluations', 'importer');
            await attendre(function () { return !!el('travaux-drop-zone'); }, 3000);
        },
        zones: function () { return [el('travaux-drop-zone')]; },
        contour: function () { return el('travaux-drop-zone'); },
        boutons: [{ libelle: 'Rien à importer', action: function () { passage.rienAImporter = true; choisirVoie('sans-fichier', 0); } }],
        atteint: function () { return fileDAttente().length > 0; }
    };

    var ETAPE_2 = {
        // Validée par Grégoire le 19 nov. 2026, 11 h 22. Pas de phrase du lieu : la page n'a pas changé.
        titre: "Vérifie avant d'importer",
        confirme: confirmation("C'est fait : tes fichiers sont dans la zone. Rien n'est encore importé."),
        lignes: function () {
            return [
                note("Sous « Originaux », les fichiers que tu viens de déposer : ceux d'une même production y sont encadrés ensemble, pour devenir un seul PDF."),
                note("Sous « Aperçu », chaque production a trouvé son étudiant·e grâce au DA dans le nom de ses fichiers."),
                sansTemoin("Vérifie que chaque production porte le bon nom (s'il en manque un, touche-la sous « Originaux », puis choisis l'étudiant·e sous « Inspecteur »)"),
                { texte: "Sous « Inspecteur », choisis la production que tu leur as demandée (sa grille et sa cartouche viendront avec elle)",
                  fait: function () { return valeurDe('pipeline-select-production'); } },
                consigne("Touche « Importer », puis « Oui, importer »"),
                note("Une photo prise de travers ou trop sombre ? Touche-la, puis l'engrenage « Réglages spécifiques ». C'est pour une photo d'exception : à l'import, l'application ajuste d'office les couleurs de chaque photo.")
            ];
        },
        avant: async function () {
            aller('evaluations', 'importer');
            await attendre(function () { return !!qs('.pipeline-col-originaux'); }, 3000);
            poserExtras([function () { return qs('.pipeline-col-confirmes'); }, function () { return qs('.pipeline-col-originaux'); }]);
            bulleSousLesColonnes(true);
        },
        zones: function () { bulleSousLesColonnes(true); return zonesSousLesColonnes(); },
        // Un geste à la fois (Grégoire, 11 nov. 2026, 12 h 05) : la production d'abord, puis « Importer ».
        contour: function () {
            // « puis « Oui, importer » » : la confirmation ouverte, son « Oui, importer ».
            var oui = [].slice.call(document.querySelectorAll('.modal-overlay.actif button')).find(function (b) {
                return vis(b) && b.textContent.trim().indexOf('Oui, importer') === 0;
            });
            if (oui) return oui;
            var s = qs('.pipeline-production-selecteur');
            var menu = s ? s.querySelector('select') : null;
            var importer = qs('[data-action="travauxUI.appliquerEtImporter"]');
            return menu && menu.value && vis(importer) ? importer : s;
        },
        // « Importer » ouvre la confirmation (une fenêtre à 9999) : elle reste au-dessus de la bulle et des contours, ses
        // boutons doivent rester touchables (mesuré : par-dessus, la bulle les couvrait).
        atteint: function () {
            var ok = !!fichierNeuf();
            if (ok) { retirerExtras(); bulleSousLesColonnes(false); }
            return ok;
        }
    };

    var ETAPE_3 = {
        // Validée par Grégoire le 19 nov. 2026, 11 h 24.
        titre: 'La liste',
        confirme: confirmation("C'est fait : les productions sont importées."),
        lieu: true,
        amener: true,
        lieuSuite: ": c'est là que tu vois où en est chaque production de ton groupe.",
        lignes: function () {
            return [
                note("Chaque production est rangée sous le nom de son étudiant·e, avec le statut « Importée ». Qui n'a rien remis reste « Non reçue » : tu vois d'un coup d'œil qui relancer."),
                note("Une production est sous le mauvais nom ? « Actions › Réassigner » la déplace."),
                consigne("Sur la ligne d'une production importée, touche « Actions › Annoter »")
            ];
        },
        avant: async function () {
            retirerExtras();
            aller('evaluations', 'liste');
            await attendre(function () { return !!menuAAnnoter(); }, 3000);
            amenerDeCote(menuAAnnoter());
        },
        zones: function () { return [rangeeDe(menuAAnnoter())]; },
        contour: menuAAnnoter,
        nommeLeContour: true,   // « Actions › Annoter » (Grégoire, 11 nov. 2026, 9 h 47 : la flèche va à ce que la bulle nomme)
        atteint: annotationOuverteRetenue
    };

    /** La fenêtre des tampons est ouverte : la bulle 4 passe à sa seconde forme. */
    function fenetreTamponsOuverte() { return vis(fenetreTampons()); }

    var ETAPE_4 = {
        // Validée par Grégoire le 19 nov. 2026, 11 h 29 (sa phrase du lieu, 11 h 28 : « tu y poses tes marques »). Deux
        // formes : la fenêtre « Tampons et rétroactions » ouverte, ce qui ouvrait la première (la confirmation, le
        // lieu) disparaît (`secondeForme`, comme la bulle 3 de « Je regarde »).
        titre: 'Tes tampons',
        confirme: confirmation("C'est fait : la production est ouverte."),
        lieu: function () { return !fenetreTamponsOuverte(); },
        amener: true,
        lieuSuite: ": c'est là que tu examines la production et que tu y poses tes marques.",
        lignesVivantes: true,
        secondeForme: fenetreTamponsOuverte,
        lignes: function () {
            if (fenetreTamponsOuverte()) {
                return [
                    note("Chaque tampon, avec la phrase qu'il ajoute. Ceux de départ sont des exemples : lis leurs phrases avant de t'en servir."),
                    sansTemoin("Garde les phrases qui disent ce que tu dirais, réécris les autres"),
                    consigne("Touche « Enregistrer »"),
                    note("Tu peux aussi changer leur image ou créer tes propres tampons. « Exporter mes tampons » te permet de les partager avec tes collègues.")
                ];
            }
            return [
                note("La palette « Tampons » : un tampon est un signe que tu poses sur la production ; chacun ajoute sa phrase à la rétroaction de l'étudiant·e."),
                note("Ces phrases sont les tiennes : tu les écris une fois, elles servent d'une production à l'autre et d'un trimestre à l'autre."),
                consigne("Touche l'engrenage de la palette « Tampons »")
            ];
        },
        avant: async function () {
            tamponsEnregistres = false;
            await revenirALaProduction();
            // « Affiche-la si elle est masquée » (la consigne) : masquée, la palette n'existe plus ; son bouton la recrée.
            if (annotationOuverte() && !paletteTampons() && window.travauxOutils
                && typeof window.travauxOutils.togglePaletteAutocollants === 'function') {
                window.travauxOutils.togglePaletteAutocollants();
            }
            await attendre(function () { return vis(paletteTampons()); }, 2000);
        },
        zones: function () {
            var f = fenetreTampons();
            surModale(vis(f));
            if (vis(f)) return [f.querySelector('.modal-contenu') || f];
            return [paletteTampons()];
        },
        contour: function () {
            var f = fenetreTampons();
            if (vis(f)) return f.querySelector('[data-action="travauxOutils.enregistrerRetroObservations"]');
            return engrenageTampons();
        },
        atteint: function () {
            var ok = tamponsEnregistres && !vis(fenetreTampons());
            if (ok) surModale(false);
            return ok;
        }
    };

    var ETAPE_5 = {
        // Validée par Grégoire le 19 nov. 2026, 11 h 31. Pas de phrase du lieu (même onglet). Les deux premiers gestes se
        // grisent : la production ouverte porte une marque, puis un tampon (lu dans l'annotation, sans rien écrire).
        titre: 'Annoter',
        confirme: confirmation("C'est fait : tes tampons sont enregistrés."),
        lignes: function () {
            return [
                note("Tu annotes déjà les productions ; ici, ton étudiant·e retrouvera tes marques dans le PDF que tu lui rendras."),
                note("Pour un commentaire, prends l'outil « Texte » : tu tapes un paragraphe lisible, qui reste d'un seul tenant."),
                note("Garde le « Stylo » pour encercler, souligner ou tracer une flèche : chaque trait y devient un élément à part."),
                note("Un tampon montre l'endroit sur la production ; dans la rétroaction, sa phrase dit ce que tu as observé, et combien de fois."),
                { texte: "Annote la production", fait: marquePosee },
                { texte: "Pose tes tampons là où tu observes quelque chose", fait: tamponPose },
                consigne("Quand tu as fini, touche « Annoter ▾ », puis choisis « Évaluer »")
            ];
        },
        avant: function () { return revenirALaProduction(); },
        // Groupe 3 (9 nov., WebKit) : « Annoter ▾ » ouvert, son menu entre dans l'étape. La bulle l'évite (elle couvrait
        // « Évaluer », le geste même qu'elle demande, mesuré à 1180 px) et le contour passe sur « Évaluer ».
        zones: function () { var m = menuAnnoterOuvert(); return m ? [el('travaux-btn-actions'), m] : [el('travaux-btn-actions')]; },
        contour: function () { return menuAnnoterOuvert() && vis(el('travaux-btn-evaluer')) ? el('travaux-btn-evaluer') : el('travaux-btn-actions'); },
        nommeLeContour: true,   // « Annoter ▾ », puis « Évaluer » (11 nov. 2026, 9 h 47)
        atteint: function () { return mode() === 'evaluer' && vis(el('travaux-palette-eval-droite')); }
    };

    /** Le menu de « Annoter ▾ », s'il est ouvert. */
    function menuAnnoterOuvert() {
        var m = el('travaux-actions-dropdown');
        return m && m.classList.contains('ouvert') && vis(m) ? m : null;
    }

    var critereTenu = tenu(chaqueCritereAttribue);
    var critereTenuSansFichier = tenu(function () { return ecranEvaluationVisible() ? chaqueCritereAttribue() : null; });

    // Les deux voies disent la même chose de la grille, de l'échelle et de la cartouche ; avec une production
    // ouverte, elles sont dans le menu « Paramètres » de la deuxième barre (1.276, lot C : la palette « Paramètres »
    // n'existe plus) ; sans fichier, dans le panneau « Paramètres » (mesuré : sans fichier, ce sont des panneaux).
    function ceQuePorteLaProduction(ou) {
        return "Dans " + ou + ", ce que porte la production que tu leur as demandée : sa grille (les critères), son échelle (les niveaux) et sa cartouche (une phrase de rétroaction prévue pour chaque critère et chaque niveau). L'application les a choisies pour toi.";
    }
    var VERIFIE = "Vérifie que ce sont les bonnes, au moins à ta première évaluation (ce sont elles qui feront la note et la rétroaction)";

    var ETAPE_6_FICHIER = {
        // Validée par Grégoire le 19 nov. 2026, 11 h 35 (sa correction : vérifier, au moins à la première évaluation).
        titre: 'Évaluer',
        confirme: confirmation("C'est fait : tu es en mode Évaluer."),
        lignes: function () {
            return [
                { texte: ceQuePorteLaProduction('le menu « Paramètres » de la barre'), note: true, montre: function () { var b = el('travaux-barre2-parametres'); return vis(b) ? [b] : []; } },
                sansTemoin(VERIFIE),
                consigne("Dans la palette « Évaluation », choisis le niveau ou les points de chaque critère (la note se calcule à mesure)", champsDesCriteres)
            ];
        },
        avant: async function () { critereTenu.reprendre(); await revenirALaProduction('evaluer'); },
        zones: function () { return [critereAAttribuer() || el('travaux-palette-eval-droite')]; },
        contour: critereAAttribuer,
        atteint: critereTenu
    };

    var ETAPE_6_SANS_FICHIER = {
        // Validée par Grégoire le 19 nov. 2026, 11 h 36. Deux formes : sur la Liste, puis l'évaluation ouverte (seconde forme :
        // le moteur n'y pose pas de phrase du lieu ; elle y est une ligne, comme le permet le relais).
        titre: 'Évaluer',
        confirme: confirmation("C'est fait : pas de fichier à importer.", true),
        lieu: true,
        amener: true,
        lieuSuite: ": c'est là que tu vois où en est chaque production de ton groupe.",
        lignesVivantes: true,
        secondeForme: ecranEvaluationVisible,
        lignes: function () {
            if (ecranEvaluationVisible()) {
                return [
                    note("Tu es dans l'onglet « Annoter » : sans fichier, il n'y a rien à annoter, tu évalues directement."),
                    note(ceQuePorteLaProduction('le panneau « Paramètres »')),
                    sansTemoin(VERIFIE),
                    consigne("Dans le panneau « Critères », choisis le niveau ou les points de chaque critère (la note se calcule à mesure)", champsDesCriteres)
                ];
            }
            return [consigne("Sur la ligne d'un·e étudiant·e, touche « Actions › Évaluer »")];
        },
        avant: async function () {
            critereTenuSansFichier.reprendre();
            if (ecranEvaluationVisible()) return;
            aller('evaluations', 'liste');
            await attendre(function () { return !!menuActions('evaluer'); }, 3000);
            amenerDeCote(menuActions('evaluer'));
        },
        zones: function () {
            if (ecranEvaluationVisible()) return [critereAAttribuer() || boutonVerrou()];
            return [rangeeDe(menuActions('evaluer'))];
        },
        contour: function () { return ecranEvaluationVisible() ? critereAAttribuer() : menuActions('evaluer'); },
        nommeLeContour: true,   // « Actions › Évaluer », puis chaque critère (11 nov. 2026, 9 h 47)
        atteint: critereTenuSansFichier
    };

    // Les lignes de « Ta rétroaction », communes aux deux voies ; sans fichier, ni tampons (« Spécifique ») ni palette.
    var VUES_RETROACTION = {
        generale: "« Générale » : les phrases de ta cartouche, choisies d'après ton évaluation de chaque critère",
        specifique: "« Spécifique » : les phrases de tes tampons, avec le nombre de fois où tu les as posés",
        bilan: "« Bilan » : ses défis et sa force du moment ; plus tard, son progrès d'une production à l'autre"
    };

    /** La bulle 7 : `ou` (« La palette », « La section »), la zone que montre sa première ligne, et les vues de la voie. */
    function lignes7(ou, zone, vues, ouEstLeVerrou) {
        return [{ texte: ou + " « Rétroaction » montre ce que ton étudiant·e lira dans sa synthèse :", note: true, montre: function () { var z = zone(); return z ? [z] : []; } }]
            .concat(vues.map(function (v) { return note(VUES_RETROACTION[v]); }), [
                note("Un mot personnel ? Écris-le dans « Un mot pour ton étudiant·e » : il s'imprime sur son PDF."),
                note("Verrouiller dit que l'évaluation est terminée : elle compte alors dans la note, et sa rétroaction ne bouge plus par mégarde."),
                sansTemoin("Relis la rétroaction comme ton étudiant·e la lira"),
                consigne("Touche le cadenas « Verrouiller », " + ouEstLeVerrou)
            ]);
    }

    function titrePaletteRetroaction() { return qsVisible('#travaux-palette-eval-retro > .palette-flottante-barre .palette-flottante-titre'); }
    /**
     * Sans fichier, la section « Rétroaction » elle-même : son titre (`<h4>Rétroaction</h4>`) est masqué par la page
     * (`.zone-retroaction-header.u-hide`), il ne peut pas recevoir de flèche (mesuré le 19 nov. 2026). À l'entrée de l'étape,
     * la section est sous le bas de l'écran (le verrou est en haut) : sa flèche paraît quand on y descend.
     */
    function titreSectionRetroaction() { return qsVisible('#travaux-eval-retroaction'); }

    /**
     * La palette « Rétroaction » ne se ferme pas, mais se replie (« − », classe `replie`, non retenue) : repliée à la bulle 6,
     * elle l'est encore à l'entrée de la bulle 7, dont les lignes la décrivent. Elle se déplie, sans rien écrire.
     */
    function deplierLaRetroaction() {
        var p = el('travaux-palette-eval-retro');
        if (p && p.classList.contains('replie') && window.travauxUI && typeof window.travauxUI.togglePaletteEvalReplie === 'function') {
            window.travauxUI.togglePaletteEvalReplie('travaux-palette-eval-retro');
        }
    }

    var ETAPE_7_FICHIER = {
        // Validée par Grégoire le 19 nov. 2026, 11 h 38. Deux flèches, au plus (comme la bulle 9 de « Je regarde ») : le titre
        // de la palette « Rétroaction », que montre la première ligne, et « Verrouiller ».
        titre: 'Ta rétroaction',
        confirme: confirmation("C'est fait : chaque critère est évalué."),
        lignes: function () { return lignes7('La palette', titrePaletteRetroaction, ['generale', 'specifique', 'bilan'], "dans la barre, à côté d'« Évaluer ▾ »"); },
        avant: async function () { await revenirALaProduction('evaluer'); deplierLaRetroaction(); },
        zones: function () { return [boutonVerrou()]; },
        contour: boutonVerrou,
        nommeLeContour: false,
        entiere: true,   // #1385 : voir ETAPE_7_SANS_FICHIER
        atteint: verrouPose
    };

    var ETAPE_7_SANS_FICHIER = {
        // Validée par Grégoire le 19 nov. 2026, 11 h 39 : « La section », sans « Spécifique » (pas de tampons sans fichier).
        titre: 'Ta rétroaction',
        confirme: confirmation("C'est fait : chaque critère est évalué."),
        lignes: function () { return lignes7('La section', titreSectionRetroaction, ['generale', 'bilan'], 'en haut de « Paramètres »'); },
        zones: function () { return [boutonVerrou()]; },
        contour: boutonVerrou,
        nommeLeContour: false,
        // #1385 (28 déc. 2026) : la bulle garde son texte entier. Limitée à la bande libre au-dessus de la section
        // « Rétroaction » (384 px à 1180 × 820, 254 px à 1180 × 690), elle coupait ses deux dernières phrases et la
        // consigne, qui seule dit où est le cadenas : il est plus haut, hors de la vue, quand on lit la section.
        entiere: true,
        atteint: verrouPose
    };

    var ETAPE_8 = {
        // Validée par Grégoire le 19 nov. 2026, 11 h 41 ; les deux voies.
        titre: 'Rends tes rétroactions',
        confirme: confirmation("C'est fait : l'évaluation est verrouillée."),
        lieu: true,
        amener: true,
        lieuSuite: ": c'est là que tu prépares ce que tu remets à tes étudiant·es.",
        lignes: function () {
            return [
                note("Évalue d'abord de la même façon les productions des autres étudiant·es : « Plus tard » garde le parcours ici, et « Reprendre » t'y ramène."),
                note("Seules les évaluations verrouillées partent. Chacun·e reçoit un PDF : sa production annotée et sa synthèse, ou sa synthèse seule s'il n'y a pas de fichier."),
                note("Chaque PDF porte dans son nom le nom et le DA de l'étudiant·e : c'est ce qui permet de le remettre à la bonne personne. Avec plusieurs étudiant·es, les PDF arrivent réunis dans un ZIP."),
                { texte: "Dans la carte « Export Léa », choisis la production que tu leur as demandée et laisse « Étudiant·e » à « — Tous — »",
                  fait: function () { return valeurDe('travaux-archivage-lea-production'); } },
                consigne("Touche « Exporter pour Léa »")
            ];
        },
        avant: async function () {
            exportTelecharge = false;
            aller('evaluations', 'exporter');
            await attendre(function () { return vis(boutonExportLea()); }, 3000);
        },
        zones: function () { return [carteExportLea()]; },
        contour: boutonExportLea,
        nommeLeContour: true,   // « Exporter pour Léa » (11 nov. 2026, 9 h 47)
        atteint: exportFini
    };

    var ETAPE_9 = {
        // Validée par Grégoire le 19 nov. 2026, 11 h 44 ; les deux voies. Des explications ; puis la fin du moteur (« Pour
        // revoir une étape… », l'objectif atteint, la phrase de la suite) et sa consigne, qui suit ses boutons.
        titre: 'Remets-les',
        confirme: confirmation("C'est fait : tes rétroactions sont exportées."),
        lignes: function () {
            return [
                note("Dernier geste, hors de l'application : remettre les PDF."),
                note("Garde le fichier exporté tel quel : son nom, avec la production et la date, en fait une archive facile à retrouver."),
                note("Pour Léa, fais-en une copie renommée « travaux.zip », dépose-la dans la liste des travaux de la production, puis touche « Transmettre » : chaque PDF rejoint l'étudiant·e dont il porte le nom et le DA."),
                note("Ailleurs, dépose chaque PDF là où tes étudiant·es reçoivent leurs travaux évalués. Sans fichier, tu peux aussi imprimer la synthèse et la remettre, avec la production si elle est sur papier."),
                consigne("Touche « Terminer »")
            ];
        },
        centre: true,
        sansSortie: true,
        boutons: [{ libelle: 'Terminer', primaire: true, action: function () { terminer(); } }]
    };

    var VOIES = {
        'fichiers': [ETAPE_1, ETAPE_2, ETAPE_3, ETAPE_4, ETAPE_5, ETAPE_6_FICHIER, ETAPE_7_FICHIER, ETAPE_8, ETAPE_9],
        'sans-fichier': [ETAPE_6_SANS_FICHIER, ETAPE_7_SANS_FICHIER, ETAPE_8, ETAPE_9]
    };

    function voie() { return lireCtx().voie === 'sans-fichier' ? 'sans-fichier' : 'fichiers'; }

    /**
     * La définition d'une voie. L'objectif est dit par la première bulle de la voie avec des fichiers (« Leurs productions ») ;
     * la voie sans fichier part de « Rien à importer », touché sous cette bulle : elle ne le redit pas. L'objectif atteint,
     * aux deux.
     */
    function definition(v) {
        var def = { id: ID, etapes: VOIES[v], lienSortie: 'Plus tard',
                    objectifAtteint: 'Objectif atteint : tu es en mesure ' + EN_MESURE + '.' };
        if (v === 'fichiers') def.objectif = 'À la fin de ce parcours, tu seras en mesure ' + EN_MESURE + '.';
        return def;
    }

    // ---------- Le lancement, la voie, « Plus tard », la fin ----------

    function poserLeRepere(v) {
        majCtx({ voie: v, fichiersAvant: ids(fichiersDuGroupe()), verrousAvant: ids(evaluationsVerrouillees()), fichierId: null, productionId: null });
    }

    function opts(depuis) {
        return {
            depuis: depuis,
            surEtape: function (i) {
                if (VOIES[voie()][i] !== ETAPE_2) bulleSousLesColonnes(false);
                window.Assistance.definirEtat(ID, 'en-cours', i);
            },
            surQuitter: function () { retirerExtras(); surModale(false); bulleSousLesColonnes(false); },
            surEchap: function () { terminer(); },
            verifier: function () { return !enDemo(); }
        };
    }

    /** « Rien à importer » : la voie sans fichier, de sa première étape (l'évaluation). Elle est retenue. */
    function choisirVoie(v, depuis) {
        retirerExtras();
        majCtx({ voie: v });
        window.Assistance.definirEtat(ID, 'en-cours', depuis);
        passage.depuis = depuis || 0;
        return M().lancer(definition(v), opts(depuis));
    }

    async function lancer(depuis) {
        enModele = false;
        passage.rienAImporter = false;
        if (enDemo() && typeof desactiverModeDemo === 'function') await desactiverModeDemo();
        if (enDemo()) return;
        if (condition()) {
            // La démo refermée ne laisse aucune production prête : le panneau se rouvre et dit pourquoi, sous le bouton.
            if (window.Assistance && typeof window.Assistance.ouvrirPanneau === 'function') {
                window.Assistance.ouvrirPanneau();
                var b = document.querySelector('#panneau-assistance [data-parcours="' + ID + '"] .assistance-parcours-bouton');
                if (b) b.click();
            }
            return;
        }
        // « Reprendre » (le parcours en cours) relit la voie et le repère, à toute étape (la leçon de la relecture du
        // troisième parcours) ; « Commencer » et « Refaire » les posent.
        var reprise = window.Assistance.etatDe(ID).etat === 'en-cours' && lireCtx().fichiersAvant;
        // « Refaire » repart de la voie retenue ; « Commencer », de la première bulle (avec ses deux voies).
        var v = reprise || window.Assistance.etatDe(ID).etat === 'fait' ? voie() : 'fichiers';
        if (!reprise) { depuis = 0; poserLeRepere(v); }
        return choisirVoie(v, depuis);
    }

    function terminer() {
        retirerExtras();
        surModale(false);
        bulleSousLesColonnes(false);
        window.Assistance.definirEtat(ID, 'fait', 0);
        M().fermer();
    }

    window.Assistance.enregistrer({
        id: ID,
        titre: 'Recevoir les productions, rendre tes rétroactions',
        ligne: 'De la remise de tes étudiant·es à leur rétroaction en PDF, avec ou sans fichier à importer.',
        // Sur la voie sans fichier, le panneau compte « n sur 4 » (tranché par Cowork).
        get total() { return VOIES[voie()].length; },
        refus: condition,
        prealable: 'evaluer',
        lancer: lancer,
        // Les deux temps (17 nov. 2026) : le modèle, dans la démo, sur le deuxième groupe (js/parcours-recevoir-modele.js).
        totalModele: 10,   // dix étapes depuis le 17 nov. 2026, soir (la vérification, le redressement, l'import séparés)
        lancerModele: function () { return modele() ? modele().lancer() : null; },
        refusModele: function () { return modele() ? modele().refus() : REFUS; }
    });

    function modele() { return window.ParcoursRecevoirModele || null; }

    /** Ce que le modèle emprunte au parcours : ses étapes, son repère en mémoire, son ménage. Rien d'autre. */
    var pourLeModele = {
        etapes: function () { return VOIES.fichiers; },
        entrer: function (ctx) { enModele = true; ctxModele = Object.assign({}, ctx); },
        contexte: lireCtx,
        majContexte: majCtx,
        fichiersDuGroupe: fichiersDuGroupe,
        fichierOuvert: fichierOuvert,
        fileDAttente: fileDAttente,
        bulleSousLesColonnes: bulleSousLesColonnes,
        surModale: surModale,
        nettoyer: function () { retirerExtras(); surModale(false); bulleSousLesColonnes(false); }
    };

    // Pour les bancs : la condition, le repère, les deux voies, lus sans lancer le parcours.
    window.ParcoursRecevoir = {
        refus: condition,
        contexte: lireCtx,
        voies: function () { return VOIES; },
        pourLeModele: pourLeModele
    };
})();
