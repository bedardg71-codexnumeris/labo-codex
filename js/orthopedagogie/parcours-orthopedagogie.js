/* =================================================================
   LE PARCOURS « OUVRIR TON SERVICE D'ORTHOPÉDAGOGIE » (lot ortho-3, 2 déc. 2026)
   plans de travail/RAPPORT-2026-12-02-ortho-parcours.md ; textes : TEXTES-2026-12-02-ortho-parcours.md.

   Dix bulles, un seul temps, « Nous faisons » : la personne le joue dans son propre espace, avec ses propres élèves, depuis un
   espace vide jusqu'à relire un dossier. Son squelette est celui des gestes essayés par Grégoire (rapports des lots 1
   et 2 de l'orthopédagogie, § 9 et § 8). Son modèle : le « Nous faisons » de « Mettre ta classe en place »
   (js/parcours-classe.js). Le moteur (js/parcours-moteur.js) est réemployé.

   · IL NE DÉMARRE JAMAIS DE LUI-MÊME. Deux entrées : « Assistance », dans le menu de la vue d'orthopédagogie (lot 3 de
     la navigation, 7 déc. 2026 : le panneau, dans la vue, n'offre que ce parcours ; js/assistance.js), et l'offre posée
     sur l'écran des trois questions (js/orthopedagogie/hote-orthopedagogie.js).
   · IL NE S'INSCRIT PAS AU REGISTRE DE L'ASSISTANCE (`Assistance.enregistrer` n'est pas appelé) : hors de la vue, le
     panneau ne le montre pas ; il ne porte pas de rang et ne retient rien sur l'appareil. « Plus tard » ferme la bulle ;
     relancé, il repart de la première étape qui reste à faire.
   · CE QUI EXISTE FAIT L'ÉTAPE (la règle du parcours 3 depuis #1273) : un service déjà créé, un processus déjà
     enregistré, une intervention déjà au dossier ne bloquent rien ; le parcours va droit à ce qui reste.
   · Chaque étape avance quand l'état est RÉELLEMENT atteint, lu dans la page de la vue ou dans le magasin.

   LA NAVIGATION DE LA VUE A ÉTÉ REFAITE le 7 déc. 2026 (lot 3) : les deux onglets sont dans le bandeau du haut
   (#ortho-navigation, hors de l'hôte), « Processus et échelle » est devenu « Réglages du service », et sa deuxième rangée
   (#ortho-sous-navigation) sépare « Processus » et « Échelle » en deux écrans. Les bulles 3 et 4 se jouent chacune sur
   son écran. Pour survivre à la suite : chaque contrôle visé l'est par un repère stable, tenu dans `REPERES` et nulle part ailleurs ;
   le nom d'un onglet ou d'une section est LU à l'écran (`nomDe`), jamais recopié ; le libellé d'un bouton vient du
   point unique de la vue (`VueOrthopedagogie.MOTS`).

   Les mots sont PROPOSÉS (tutoiement, « clique sur » : ce parcours se joue à la souris). Aucun nom d'élève, aucune
   donnée : les bulles ne lisent de la page que des noms d'onglets, de sections et de boutons.
   ================================================================= */
(function () {
    'use strict';

    var ID = 'orthopedagogie';
    var M = function () { return window.ParcoursMoteur; };
    var V = function () { return window.VueOrthopedagogie; };
    var H = function () { return window.HoteOrthopedagogie; };

    // ---------- Les repères : le seul point où un contrôle de la vue est nommé ----------

    var HOTE = '#orthopedagogie-hote';
    var REPERES = {
        page: '.ortho-page',
        // Dans le bandeau du haut, hors de l'hôte (`DANS_LE_BANDEAU`)
        ongletDossiers: '#ortho-navigation [data-action="VueOrthopedagogie.aller"][data-param="dossiers"]',
        ongletReglages: '#ortho-navigation [data-action="VueOrthopedagogie.aller"][data-param="processus"]',
        sousProcessus: '#ortho-sous-navigation [data-action="VueOrthopedagogie.aller"][data-param="processus"]',
        sousEchelle: '#ortho-sous-navigation [data-action="VueOrthopedagogie.aller"][data-param="echelle"]',
        // L'écran des trois questions (dessiné par js/rencontres.js), et celui du choix d'un service
        questions: '#ortho-avant-service',
        dateDebut: '#rencontres-dateDebut',
        dateFin: '#rencontres-dateFin',
        nomService: '#rencontres-nomService',
        eleves: '#rencontres-eleves',
        creerService: '[data-action="creerMonService"]',
        choisirService: '[data-action="HoteOrthopedagogie.activer"]',
        // « Réglages du service » : les écrans « Processus » et « Échelle »
        titreProcessus: '#ortho-t-proc',
        titreEchelle: '#ortho-t-ech',
        echelle: '#ortho-echelle',
        ajouterProcessus: '#ortho-btn-processus',
        formProcessus: '#ortho-form-processus',
        nomProcessus: '#ortho-processus-nom',
        enregistrerProcessus: '[data-action="VueOrthopedagogie.enregistrerProcessus"]',
        // « Dossiers »
        titreSansDossier: '#ortho-t-sans',
        titreOuverts: '#ortho-t-ouverts',
        dossiersOuverts: '#ortho-dossiers-ouverts',
        ouvrirDossier: '[data-action="VueOrthopedagogie.ouvrirDossier"]',
        relireDossier: '[data-action="VueOrthopedagogie.relire"]',
        // Le dossier d'un·e élève
        titreDossier: '#ortho-t-dossier',
        episode: '#ortho-episode-en-cours',
        titreEpisode: '#ortho-t-episode',
        ouvrirNouvelEpisode: '#ortho-btn-ouvrir-episode',
        formOuvrirEpisode: '#ortho-form-ouvrir-episode',
        ouvrirEpisode: '[data-action="VueOrthopedagogie.ouvrirEpisode"]',
        ajouterIntervention: '#ortho-btn-intervention',
        formIntervention: '#ortho-form-intervention',
        nomIntervention: '#ortho-intervention-nom',
        besoin: '#ortho-intervention-besoin',
        besoinACocher: '#ortho-form-intervention [data-ortho-besoin]',
        enregistrerIntervention: '[data-action="VueOrthopedagogie.ajouterIntervention"]',
        intervention: '#ortho-episode-en-cours [data-intervention]',
        inscrireSeance: '#ortho-btn-seance',
        formSeance: '#ortho-form-seance',
        menuIntervention: '#ortho-seance-intervention',
        descriptionSeance: '#ortho-seance-description',
        enregistrerSeance: '[data-action="VueOrthopedagogie.inscrireSeance"]',
        seance: '#ortho-episode-en-cours [data-seance]',
        observerDansSeance: '#ortho-episode-en-cours [data-seance] [data-action="VueOrthopedagogie.ouvrirObservation"]',
        formObservation: '#ortho-form-observation',
        processusObserve: '#ortho-observation-processus',
        niveauObserve: '#ortho-observation-niveau',
        enregistrerObservation: '[data-action="VueOrthopedagogie.inscrireObservation"]',
        titreProcessusDossier: '#ortho-t-processus',
        niveauInscrit: '[data-ortho="dernier-niveau"]:not(.ortho-niveau-aucun)',
        traces: 'details.ortho-traces',
        titreTraces: 'details.ortho-traces > summary',
        // Le titre du formulaire ouvert dans le dossier (« Nouvelle intervention », « Nouvelle séance »…)
        titreForm: '#ortho-t-form'
    };

    function hote() { return document.querySelector(HOTE); }

    /** Les repères qui vivent dans le bandeau du haut, hors de l'hôte. */
    var DANS_LE_BANDEAU = { ongletDossiers: true, ongletReglages: true, sousProcessus: true, sousEchelle: true };

    /** L'élément d'un repère, dans l'hôte de la vue ou, pour la navigation, dans le bandeau (le premier), ou rien. */
    function r(nom) {
        if (!REPERES[nom]) return null;
        if (DANS_LE_BANDEAU[nom]) return document.querySelector(REPERES[nom]);
        var h = hote();
        return h ? h.querySelector(REPERES[nom]) : null;
    }

    function vu(nom) { var e = r(nom); return !!(e && M().visible(e)); }

    /** Le nom qu'un contrôle ou un titre porte À L'ÉCRAN (sans le triangle d'un repli) ; `repli` : le mot à dire s'il n'y est pas. */
    function nomDe(nom, repli) {
        var e = r(nom);
        if (!e) return repli || '';
        var copie = e.cloneNode(true);
        [].forEach.call(copie.querySelectorAll('[aria-hidden="true"]'), function (x) { x.remove(); });
        return String(copie.textContent || '').replace(/\s+/g, ' ').trim() || repli || '';
    }

    /** Le bloc (la section de la page) que coiffe un titre. */
    function blocDe(nom) {
        var t = r(nom);
        return t ? (t.closest('.ortho-bloc') || t.parentElement) : null;
    }

    // ---------- Ce que la vue montre, ce que le magasin contient ----------

    /** L'écran de la vue : 'creation' | 'choix' | 'dossiers' | 'dossier' | 'processus' | 'echelle' | 'interventions', ou '' hors de la vue. */
    function ecran() {
        var p = r('page');
        return p ? String(p.getAttribute('data-ortho-ecran') || '') : '';
    }

    function formulaire() {
        var p = r('page');
        return p ? String(p.getAttribute('data-ortho-formulaire') || '') : '';
    }

    function vuePosee() {
        return !!document.body && document.body.classList.contains('vue-ortho');
    }

    function service() {
        var h = H();
        try { return h && h.requetes ? h.requetes.service() : null; } catch (e) { return null; }
    }

    /** Le service est actif et sa vue est à l'écran (les dossiers, un dossier, ou un écran de « Réglages du service »). */
    function serviceOuvert() {
        return !!service() && ['dossiers', 'dossier', 'processus', 'echelle', 'interventions'].indexOf(ecran()) !== -1;
    }

    function aUnProcessus() {
        var s = service(), ds = window.DossiersService;
        if (!s || !ds) return false;
        try { var range = ds.lireService(s.coursId); return !!range && ds.processusDe(range).length > 0; } catch (e) { return false; }
    }

    function episodeEnCours() {
        var e = r('episode');
        return !!e && e.getAttribute('data-ortho-episode') !== 'aucun';
    }

    /** Au centre d'aide : un besoin de la liste du service est coché dans le formulaire de l'intervention. */
    function besoinCoche() {
        var h = hote();
        return !!h && [].some.call(h.querySelectorAll(REPERES.besoinACocher), function (c) { return c.checked; });
    }

    function traceOuverte() {
        var d = r('traces');
        return !!(d && d.open);
    }

    // ---------- Les mots (PROPOSÉS) ----------

    function motsDuService() { return window.motsNature('service'); }

    /** Le nom du parcours : « Ouvrir ton service », sans nommer une spécialité (validé par Grégoire, 11 déc. 2026, 8 h 31 ;
     *  le mot « service » vient du point unique). */
    function titre() { return 'Ouvrir ton ' + motsDuService().objet; }

    /** Les mots des deux entrées. Une seule écriture. */
    function mots() {
        return {
            titre: titre(),
            temps: 'Nous faisons',
            // Sa carte dans « Assistance », dans la vue (lot 3 de la navigation, 7 déc. 2026 ; PROPOSÉ, T191 de
            // TEXTES-2026-12-07-ortho-navigation-et-menu.md). La ligne « Parcours guidé » du menu est retirée.
            ligne: 'Un parcours te guide pas à pas, de la création de ton service jusqu\'à la relecture d\'un dossier.',
            // L'offre, sur l'écran des trois questions
            offre: 'C\'est ta première fois ? Un parcours te guide pas à pas, de la création de ton service jusqu\'à la relecture d\'un dossier.',
            offreBouton: 'Commencer le parcours'
        };
    }

    /**
     * LE CENTRE D'AIDE (11 déc. 2026, phrases P1 à P11 validées par Grégoire à 8 h 47 : plans de travail/
     * TEXTES-2026-12-10-services-d-aide.md). Joué dans un centre d'aide, le parcours dit « besoin » là où un service adapté
     * dit « processus », et « le trimestre » là où il dit « épisode de service » ; les bulles d'un service adapté ne
     * changent pas. Avant que le service existe (bulles 1 et 2), rien ne dépend du type.
     */
    function centreAide() { var s = service(); return !!s && s.typeService === 'centre-aide'; }
    /** L'une ou l'autre phrase, selon le type du service. */
    function selon(adaptes, centre) { return centreAide() ? centre : adaptes; }
    /**
     * 1.291, lot B (M14, validé par Grégoire le 23 déc. 2026) : LA PERSONNE SUIVIE PORTE LE MOT DE L'ÉCRAN. Les textes de
     * ce parcours sont écrits avec « élève », le mot des services adaptés ; dans un centre d'aide, où l'écran dit
     * « étudiant·e » (« Étudiant·es sans dossier »), chaque bulle le dit aussi. Posé en UN point, à la sortie des lignes,
     * du lieu et de l'objectif (plus bas), pour qu'aucune phrase ne l'oublie.
     */
    function auMotDeLEcran(texte) {
        if (typeof texte !== 'string' || !centreAide()) return texte;
        return texte.replace(/élèves/g, 'étudiant·es').replace(/élève/g, 'étudiant·e');
    }

    /** Un libellé de la vue, mot pour mot, dans les mots du type affiché (`VueOrthopedagogie.MOTS` ou `MOTS_CENTRE_AIDE`). */
    function mot(cle) {
        var v = V(), mots = v && (centreAide() && v.MOTS_CENTRE_AIDE ? v.MOTS_CENTRE_AIDE : v.MOTS);
        return mots && typeof mots[cle] === 'string' ? mots[cle] : '';
    }

    function note(texte) { return { texte: texte, note: true }; }
    function consigne(texte) { return { texte: texte, geste: true }; }
    function clique(libelle, suite) { return 'Clique sur « ' + libelle + ' »' + (suite || ''); }
    function champs() {
        var noms = [].slice.call(arguments);
        return function () { return noms.map(r); };
    }
    /** Un bouton à cliquer en dernier : un geste à faire, qui ne se « fait » pas dans la bulle (l'étape suivante le confirme). */
    function bouton(texte) { return { texte: texte, fait: function () { return false; } }; }
    function exemple(mots) { return ', par exemple « ' + mots + ' »'; }

    // ---------- La relecture d'une étape (retouche du 3 déc. 2026, second essai) ----------
    //
    // Une étape choisie dans la liste (« 5 sur 10 ») se RELIT : sa bulle entière, ses gestes cochés, rien d'exigé, rien
    // d'écrit, aucun formulaire ouvert. Une bulle en deux temps montre ses deux temps à la suite. Le moteur n'offre
    // alors qu'un bouton, celui du retour à l'étape en cours (`relecture`, réglage facultatif de la définition).
    var RETOUR = 'Revenir à l\'étape en cours';
    var RELIS = 'Tu relis cette étape : rien n\'est à refaire.';

    function relecture() { var m = M(); return !!(m && m.visiteDemandee && m.visiteDemandee()); }

    function fait() { return true; }
    /** Les lignes d'une étape relue : les notes telles quelles, chaque geste coché. Ni champ, ni geste à faire. */
    function relu(lignes) {
        return lignes.filter(Boolean).map(function (l) { return l.note ? l : { texte: l.texte, fait: fait }; });
    }

    /**
     * LE GESTE À FAIRE MAINTENANT est celui que la bulle met en valeur (retouche du 3 déc. 2026 : le moteur met en
     * valeur la consigne, que les neuf parcours placent en dernier ; ici, c'est le premier geste qui reste à faire).
     * Les lignes `note` passent telles quelles.
     */
    function gestes(lignes) {
        if (relecture()) return relu(lignes);
        var trouve = false;
        return lignes.filter(Boolean).map(function (l) {
            if (l.note) return l;
            var faite = false;
            try {
                faite = l.fait ? !!l.fait() : l.champs().every(function (c) { return !!c && String(c.value || '').trim() !== ''; });
            } catch (e) { faite = false; }
            var copie = {};
            Object.keys(l).forEach(function (k) { copie[k] = l[k]; });
            copie.geste = !trouve && !faite;
            if (copie.geste) trouve = true;
            return copie;
        });
    }

    /**
     * Ce que les flèches de la bulle ne traversent pas (`obstacles`, réglage facultatif du moteur) : les boutons et les
     * textes de la vue qui sont à l'écran. Le moteur écarte lui-même ce qui touche la cible d'une flèche.
     */
    function obstacles() {
        var h = hote();
        if (!h) return [];
        var rects = [], H = window.innerHeight, W = window.innerWidth;
        var garder = function (q) {
            if (q.width > 1 && q.height > 1 && q.bottom > 0 && q.top < H && q.right > 0 && q.left < W) {
                rects.push({ left: q.left - 2, top: q.top - 2, right: q.right + 2, bottom: q.bottom + 2 });
            }
        };
        [].forEach.call(h.querySelectorAll('button, summary, select, input, textarea'), function (b) {
            if (b.offsetParent !== null) garder(b.getBoundingClientRect());
        });
        var marche = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
        var plage = document.createRange();
        for (var n = marche.nextNode(); n; n = marche.nextNode()) {
            if (!n.nodeValue.trim() || !n.parentElement || n.parentElement.offsetParent === null) continue;
            plage.selectNodeContents(n);
            [].forEach.call(plage.getClientRects(), garder);
        }
        return rects;
    }

    /** « Tu es dans le formulaire « Nouvelle séance ». » : le titre est lu à l'écran (`repli` : sa clé dans les mots de la vue). */
    function dansLeFormulaire(repli) { return 'Tu es dans le formulaire « ' + nomDe('titreForm', mot(repli)) + ' ».'; }

    /** « Tu es à l'onglet « X », dans la section « S » » : les deux noms sont lus à l'écran. */
    function lieu(onglet, repliOnglet, section, repliSection, suite) {
        return 'Tu es à l\'onglet « ' + nomDe(onglet, repliOnglet) + ' », dans la section « ' + nomDe(section, repliSection) + ' »' + suite;
    }

    // ---------- Ce qui est fait ----------

    // « L'échelle » est une explication : elle est faite quand on l'a lue (« Continuer »), ou quand le parcours part
    // d'un service qui a déjà ses processus.
    var echelleVue = false;
    // L'entrée aussi : elle est faite quand on a cliqué sur « Continuer ».
    var entreeVue = false;

    var FAIT = [
        function () { return entreeVue; },
        serviceOuvert,
        aUnProcessus,
        function () { return echelleVue; },
        function () { return ecran() === 'dossier'; },
        function () { return ecran() === 'dossier' && !!r('intervention'); },
        function () { return ecran() === 'dossier' && !!r('seance'); },
        function () { return ecran() === 'dossier' && !!r('niveauInscrit'); },
        function () { return ecran() === 'dossier' && traceOuverte(); }
    ];

    /** L'index (de 0) de la première étape qui reste à faire ; la dernière quand tout l'est. */
    function premiereNonFaite() {
        for (var k = 0; k < FAIT.length; k++) {
            var ok = false;
            try { ok = !!FAIT[k](); } catch (e) { ok = false; }
            if (!ok) return k;
        }
        return FAIT.length;
    }

    // Les étapes vues « à faire » pendant ce passage : la confirmation ne dit que ce qui s'y est fait (la règle de
    // « Mettre ta classe en place », 19 nov. 2026).
    var vuesAFaire = {};

    function confirmation(k, texte) {
        var lire = function () { return typeof texte === 'function' ? texte() : texte; };
        var dire = function () { return vuesAFaire[k] && !relecture() ? lire() : ''; };
        Object.defineProperty(dire, 'texte', { get: lire });
        return dire;
    }

    // ---------- Les dix étapes ----------

    /** Attendre qu'une condition tienne (compte ses tours : sous une horloge figée, l'heure ne bouge pas). */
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

    /**
     * Amène la vue à un écran : 'processus', 'echelle', ou 'dossiers' (un dossier ouvert y compte). Idempotent : sert
     * aussi à la reprise.
     */
    async function allerALEcran(quel) {
        if (!serviceOuvert() || !V()) return;
        // Une étape relue depuis un dossier ouvert ne le referme pas : sa bulle se lit sans sa section.
        if (relecture() && ecran() === 'dossier') return;
        var la = function () { return quel === 'dossiers' ? ['dossiers', 'dossier'].indexOf(ecran()) !== -1 : ecran() === quel; };
        if (!la()) V().aller(quel);
        await attendre(la, 1000);
    }

    var epOuvertIci = false;   // l'épisode en cours a été ouvert pendant l'étape « Une intervention » (un dossier qui n'en avait pas)

    var ETAPES = [
        {
            // 1. L'entrée : l'objectif, où l'on est, ce qu'est un service. Le bouton est dans la bulle. Toujours montrée :
            // un parcours repris ou joué sur un service qui existe dit aussi son objectif.
            titre: 'Ton service',
            lieuDit: function () {
                if (serviceOuvert()) return 'Tu es dans ton ' + String(H().mots().nomVue || '').toLowerCase() + '.';
                return ecran() === 'choix' ? 'Tu es à l\'écran qui liste tes services.'
                    : 'Tu es à l\'écran qui crée ton ' + motsDuService().objet + '.';
            },
            lignes: function () {
                return [
                    note('Un service réunit les élèves que tu suis. Leurs dossiers y restent d\'un trimestre à l\'autre.'),
                    serviceOuvert() && !relecture() ? note('Le tien existe déjà : le parcours reprend à ce qui reste à faire.') : null,
                    relecture() ? null : consigne(clique('Continuer'))
                ];
            },
            avant: async function () {
                // Sans service actif et hors de l'écran qui en crée un : le chemin du menu (les trois questions, ou le choix).
                if (!serviceOuvert() && ['creation', 'choix'].indexOf(ecran()) === -1 && H()) await H().versVue();
            },
            atteint: FAIT[0],
            boutons: [{ libelle: 'Continuer', primaire: true, action: function () { entreeVue = true; } }]
        },
        {
            // 2. L'écran des trois questions (ou, avec plusieurs services dont aucun n'est actif, leur liste).
            titre: 'Trois choses',
            // La page s'ouvre sur la première question (le nom de la section n'est pas dit : c'est celui de la question).
            section: function () { return ecran() === 'creation' ? r('questions') : null; },
            lieuDit: function () {
                return ecran() === 'choix' ? 'Tu es à l\'écran qui liste tes services.'
                    : 'Tu es toujours à l\'écran qui crée ton service. Donne les trois choses qu\'il demande.';
            },
            lignesVivantes: true,
            lignes: function () {
                if (ecran() === 'choix') {
                    return [note('Tu as plus d\'un service : le parcours se joue dans celui que tu ouvres.'),
                        consigne(clique(nomDe('choisirService', ''), ', à la ligne du service à ouvrir'))];
                }
                return gestes([
                    vu('dateDebut') ? { texte: 'Donne le début et la fin de ton trimestre', champs: champs('dateDebut', 'dateFin') } : null,
                    { texte: 'Écris le nom de ton service', champs: champs('nomService') },
                    { texte: 'Écris tes élèves, une ligne par élève', champs: champs('eleves') },
                    bouton(clique(nomDe('creerService', '')))
                ]);
            },
            // Le bouton est au bas d'un écran plus haut que la fenêtre : il n'est désigné (et amené à l'écran) qu'une fois
            // les élèves écrits. D'ici là, la page reste en haut, sur la première question, et les flèches vont aux champs vides.
            contour: function () {
                if (ecran() === 'choix') return r('choisirService');
                var liste = r('eleves');
                return liste && String(liste.value || '').trim() ? r('creerService') : null;
            },
            obstacles: obstacles,
            atteint: FAIT[1]
        },
        {
            // 3. « Processus et échelle », section « Processus ».
            // Le moteur lit `titre` comme un texte : un accesseur le rend selon le type du service.
            get titre() { return selon('Un processus', 'Un besoin'); },
            confirme: confirmation(1, 'C\'est fait : ton service est créé.'),
            section: function () { return blocDe('titreProcessus'); },
            lieuDit: function () {
                return lieu('ongletReglages', mot('ongletReglages'), 'titreProcessus', mot('titreProcessus'), ' : c\'est là que tu dis ce que tu suivras chez tes élèves.');
            },
            lignesVivantes: true,
            lignes: function () {
                // Deux temps, comme aux bulles 6 à 8 : la notion et le bouton qui ouvre le formulaire ; puis ses champs.
                var un = [
                    note(selon('Un processus', 'Un besoin') + ' est ce que tu suis chez l\'élève au fil du temps, par exemple « Réviser son texte ».'),
                    consigne(clique(mot('ajouterProcessus')))
                ];
                if (relecture()) un = relu(un);
                else if (!vu('formProcessus')) return un;
                return (relecture() ? un : []).concat(gestes([
                    { texte: selon('Écris le nom du processus', 'Écris le nom du besoin') + exemple('Réviser son texte'), champs: champs('nomProcessus') },
                    bouton(clique(mot('boutonProcessus'))),
                    note('Les critères peuvent attendre.')
                ]));
            },
            avant: function () { return allerALEcran('processus'); },
            contour: function () { return vu('formProcessus') ? r('enregistrerProcessus') : r('ajouterProcessus'); },
            obstacles: obstacles,
            atteint: FAIT[2]
        },
        {
            // 4. L'écran « Échelle » de « Réglages du service » (lot 3, 7 déc. 2026 : il était la seconde section de la même
            // page) : une explication, le bouton est dans la bulle.
            titre: 'L\'échelle',
            confirme: confirmation(2, function () { return selon('C\'est fait : ton processus est enregistré.', 'C\'est fait : ton besoin est enregistré.'); }),
            section: function () { return blocDe('titreEchelle'); },
            lieuDit: function () {
                return lieu('ongletReglages', mot('ongletReglages'), 'sousEchelle', mot('sousEchelle'), ' : c\'est là que se trouvent les niveaux.');
            },
            lignes: function () {
                return [
                    note(selon('Un niveau dit où en est l\'élève dans un processus, du plus bas au plus haut.', 'Un niveau dit où en est l\'élève pour un besoin, du plus bas au plus haut.')),
                    note('L\'application propose une échelle de départ. Tu pourras renommer ses niveaux ici, plus tard.'),
                    note('Aucun niveau ne devient une note.'),
                    relecture() ? null : consigne(clique('Continuer'))
                ];
            },
            avant: function () { return allerALEcran('echelle'); },
            // La bulle évite l'échelle et la navigation de la vue (retouche du 3 déc. 2026 : elle la recouvrait ; depuis le
            // 7 déc., les onglets et la deuxième rangée sont dans le bandeau).
            zones: function () { return [r('echelle'), r('ongletDossiers'), r('ongletReglages'), r('sousEchelle')]; },
            fleches: function () { return []; },
            atteint: FAIT[3],
            boutons: [{ libelle: 'Continuer', primaire: true, action: function () { echelleVue = true; } }]
        },
        {
            // 5. « Dossiers » : ouvrir le dossier d'un·e élève (ou en relire un, quand tous les élèves ont le leur).
            titre: 'Un dossier',
            section: function () { return blocDe(r('titreSansDossier') ? 'titreSansDossier' : 'titreOuverts'); },
            lieuDit: function () {
                if (!r('titreSansDossier') && !r('titreOuverts')) return 'Tu es à l\'onglet « ' + nomDe('ongletDossiers', mot('ongletDossiers')) + ' ».';
                return r('titreSansDossier')
                    ? lieu('ongletDossiers', mot('ongletDossiers'), 'titreSansDossier', mot('titreSansDossier'), ' : c\'est là que tu ouvres le dossier d\'un·e élève.')
                    : lieu('ongletDossiers', mot('ongletDossiers'), 'titreOuverts', mot('titreOuverts'), ' : c\'est là que tu retrouves chaque dossier.');
            },
            lignesVivantes: true,
            lignes: function () {
                if (!relecture() && !r('ouvrirDossier') && !r('relireDossier')) {
                    return [note('Ce service n\'a pas encore d\'élève : l\'écran dit où en ajouter.'),
                        note('Le parcours reprendra ici quand tu le relanceras.')];
                }
                if (relecture()) {
                    return relu([note('Un dossier garde tout ce que tu inscris pour un·e élève.'),
                        consigne(clique(mot('ouvrirDossier'), ', à la ligne d\'un·e élève'))]);
                }
                return [
                    note('Un dossier garde tout ce que tu inscris pour un·e élève.'),
                    consigne(clique(r('ouvrirDossier') ? mot('ouvrirDossier') : mot('relire'), ', à la ligne d\'un·e élève'))
                ];
            },
            avant: function () { return allerALEcran('dossiers'); },
            contour: function () { return r('ouvrirDossier') || r('relireDossier'); },
            // Les dossiers déjà ouverts restent à portée : la bulle les évite, sans flèche (on peut en relire un).
            zones: function () { return [r('dossiersOuverts')]; },
            fleches: function () { return []; },
            obstacles: obstacles,
            atteint: FAIT[4]
        },
        {
            // 6. Le dossier, section « Épisode de service en cours » : l'épisode s'est ouvert avec le dossier ; l'intervention.
            // Un dossier déjà ouvert dont l'épisode est fermé : la bulle fait d'abord ouvrir un épisode.
            titre: 'Une intervention',
            confirme: confirmation(4, 'C\'est fait : le dossier est ouvert.'),
            section: function () { return r('episode'); },
            lieuDit: function () {
                if (vu('formIntervention') && !relecture()) return dansLeFormulaire('titreIntervention');
                return 'Tu es dans le dossier, à la section « ' + nomDe('titreEpisode', mot('titreEpisodeEnCours')) + ' » : c\'est là que tu inscris ce que tu fais avec l\'élève.';
            },
            lignesVivantes: true,
            lignes: function () {
                if (!episodeEnCours() && !relecture()) {
                    epOuvertIci = true;
                    return [
                        note('Un épisode de service est une période où tu suis l\'élève. Ce dossier n\'en a aucun en cours.'),
                        { texte: clique(mot('ouvrirEpisode')), fait: function () { return vu('formOuvrirEpisode'); } },
                        consigne(clique(mot('boutonOuvrirEpisode')))
                    ];
                }
                // Deux temps, pour que la bulle reste courte : les notions d'abord, les champs une fois le formulaire ouvert.
                var un = [
                    note(selon('Un épisode de service est une période où tu suis l\'élève. ' + (epOuvertIci ? 'Tu viens de l\'ouvrir.' : 'Il s\'est ouvert avec le dossier.'),
                        'Ce que tu inscris se range dans le trimestre en cours.')),
                    note('Une intervention est ce que tu mets en place pour répondre à un besoin de l\'élève.'),
                    consigne(clique(mot('ajouterIntervention')))
                ];
                if (relecture()) un = relu(un);
                else if (!vu('formIntervention')) return un;
                return (relecture() ? un : []).concat(gestes([
                    { texte: 'Écris le nom de l\'intervention' + exemple('Relecture ciblée des accords'), champs: champs('nomIntervention') },
                    // Au centre d'aide, le besoin se coche dans la liste du service (lot D) ; le champ de texte n'y est qu'une précision.
                    centreAide()
                        ? { texte: 'Coche le besoin auquel elle répond', champs: champs('besoinACocher'), fait: function () { return besoinCoche(); } }
                        : { texte: 'Écris le besoin auquel elle répond' + exemple('Repérer ses erreurs d\'accord sans aide'), champs: champs('besoin') },
                    bouton(clique(mot('boutonIntervention')))
                ]));
            },
            contour: function () {
                if (!episodeEnCours()) return vu('formOuvrirEpisode') ? r('ouvrirEpisode') : r('ouvrirNouvelEpisode');
                return vu('formIntervention') ? r('enregistrerIntervention') : r('ajouterIntervention');
            },
            obstacles: obstacles,
            atteint: FAIT[5]
        },
        {
            // 7. La même section : la séance, rattachée à l'intervention par le menu du formulaire.
            titre: 'Une séance',
            confirme: confirmation(5, 'C\'est fait : l\'intervention est ajoutée.'),
            section: function () { return r('episode'); },
            lieuDit: function () {
                if (vu('formSeance') && !relecture()) return dansLeFormulaire('titreSeance');
                return 'Tu es toujours dans la section « ' + nomDe('titreEpisode', mot('titreEpisodeEnCours')) + ' ».';
            },
            lignesVivantes: true,
            lignes: function () {
                var un = [
                    note('Une séance est un moment de travail avec l\'élève.'),
                    // 1.291, lot B (M18) : la 1.290 permet de corriger une séance ou de la retirer.
                    note('Une erreur ? Tu pourras corriger la séance ou la retirer : retirée, elle reste au dossier, barrée. Tu peux la reprendre.'),
                    consigne(clique(mot('inscrireSeance')))
                ];
                if (relecture()) un = relu(un);
                else if (!vu('formSeance')) return un;
                return (relecture() ? un : []).concat(gestes([
                    note('La date d\'aujourd\'hui est proposée.'),
                    { texte: 'Choisis ton intervention dans le menu « ' + mot('champIntervention') + ' »', champs: champs('menuIntervention') },
                    { texte: 'Écris ce qui s\'est fait' + exemple('Appliquer des stratégies de relecture ciblée sur un paragraphe'), champs: champs('descriptionSeance') },
                    bouton(clique(mot('boutonSeance')))
                ]));
            },
            contour: function () { return vu('formSeance') ? r('enregistrerSeance') : r('inscrireSeance'); },
            obstacles: obstacles,
            atteint: FAIT[6]
        },
        {
            // 8. La séance qu'on vient d'inscrire : l'observation, un processus, un niveau.
            titre: 'Une observation',
            confirme: confirmation(6, 'C\'est fait : la séance est inscrite.'),
            section: function () { return r('episode'); },
            lieuDit: function () {
                return vu('formObservation') && !relecture() ? dansLeFormulaire('titreObservation') : selon('Tu es devant la séance, dans le même épisode de service.', 'Tu es devant la séance, dans le même trimestre.');
            },
            lignesVivantes: true,
            lignes: function () {
                var un = [
                    note('Une observation dit ce que tu as vu chez l\'élève pendant la séance.'),
                    consigne(clique(mot('observerDansSeance')))
                ];
                if (relecture()) un = relu(un);
                else if (!vu('formObservation')) return un;
                return (relecture() ? un : []).concat(gestes([
                    { texte: selon('Choisis un processus', 'Choisis un besoin'), champs: champs('processusObserve') },
                    { texte: 'Choisis le niveau que tu observes', champs: champs('niveauObserve') },
                    note('Tu peux écrire une remarque' + exemple('Identifie mieux les verbes') + '.'),
                    bouton(clique(mot('boutonObservation')))
                ]));
            },
            contour: function () { return vu('formObservation') ? r('enregistrerObservation') : r('observerDansSeance'); },
            obstacles: obstacles,
            atteint: FAIT[7]
        },
        {
            // 9. Le dossier, section « Processus » : le dernier niveau, la trace.
            titre: 'Les traces',
            confirme: confirmation(7, 'C\'est fait : l\'observation est inscrite.'),
            section: function () { return blocDe('titreProcessusDossier'); },
            lieuDit: function () { return 'Tu es dans la section « ' + nomDe('titreProcessusDossier', mot('titreProcessus')) + ' » : c\'est là que tu lis où en est l\'élève.'; },
            lignes: function () {
                return [
                    note(selon('Chaque processus', 'Chaque besoin') + ' montre le dernier niveau que tu as inscrit.'),
                    note('Une trace est une observation gardée au dossier, avec sa date.'),
                    relecture() ? { texte: clique(nomDe('titreTraces', '')), fait: fait } : consigne(clique(nomDe('titreTraces', '')))
                ];
            },
            zones: function () { return [r('niveauInscrit')]; },
            contour: function () { return r('titreTraces'); },
            obstacles: obstacles,
            atteint: FAIT[8]
        },
        {
            // 10. La fin : le dossier relu. « Pour revoir une étape… » et « Objectif atteint : … » : posés par le moteur.
            titre: 'Ton dossier, relu',
            confirme: confirmation(8, 'C\'est fait : la trace est ouverte.'),
            lieuDit: 'Tu es dans le dossier de l\'élève. Fais défiler la page pour le relire de haut en bas.',
            lignes: function () {
                return [
                    note(selon('L\'épisode de service', 'Le trimestre') + ' montre ton intervention, sa séance et ton observation.'),
                    note('Tout ce que tu inscriras s\'ajoutera ici, à sa date.'),
                    // 1.291, lot B (M16 et M17) : où trouver la suite, selon ce que ce type de service offre.
                    note(selon(
                        'Pour la suite : le bilan se prépare depuis le dossier et tes codes d\'observation se règlent sous « ' + mot('ongletReglages') + ' », à « ' + (mot('sousCodes') || 'Codes') + ' ».',
                        'Pour la suite : le bilan d\'un·e étudiant·e se prépare depuis son dossier et celui du service a son propre écran. Une visite sans dossier s\'inscrit sous « ' + (mot('titreRencontres') || 'Rencontres ponctuelles') + ' », à l\'onglet des dossiers.')),
                    consigne(clique('Terminer'))
                ];
            },
            sansSortie: true,
            zones: function () { return [r('titreDossier')]; },
            fleches: function () { return []; },
            // 1.278 : ce parcours ne tient pas d'état à l'Assistance ; le compteur de pages le compte ici (lancé) et à « Terminer ».
            boutons: [{ libelle: 'Terminer', primaire: true, action: function () { window.MesureUsage?.mesurerParcours(ID, 'termine'); terminer(); } }]
        }
    ];

    // CE QUI EXISTE FAIT L'ÉTAPE : faite, le parcours va droit à la première qui reste (le moteur n'avance que d'une étape
    // à la fois, et ouvrirait chacune : js/parcours-evaluer.js, #1273). Et la page d'une étape quittée (la vue revenue aux
    // dossiers pendant qu'une bulle parle du dossier ouvert) ramène à l'étape qui la retrouve.
    var PAGE_DE = ['', '', 'processus', 'echelle', '', 'dossier', 'dossier', 'dossier', 'dossier', 'dossier'];
    var ETAPE_DU_DOSSIER = 4;   // « Un dossier » : celle qui ramène à un dossier ouvert
    ETAPES.forEach(function (e, k) {
        // Aucune bulle de ce parcours ne coupe ni n'estompe son texte (`entiere`, réglage facultatif du moteur).
        e.entiere = true;
        // RELUE : la phrase qui le dit, puis celle du lieu si sa section est à l'écran ; rien n'est désigné.
        var lieuDit = e.lieuDit, contour = e.contour;
        e.lieuDit = function () {
            var dit = typeof lieuDit === 'function' ? lieuDit() : (lieuDit || '');
            dit = auMotDeLEcran(dit);
            if (!relecture()) return dit;
            var s = null;
            try { s = e.section ? e.section() : null; } catch (err) { s = null; }
            return RELIS + (!e.section || (s && s.offsetParent !== null) ? ' ' + dit : '');
        };
        if (contour) e.contour = function () { return relecture() ? null : contour(); };
        var lignes = e.lignes;
        if (typeof lignes === 'function') e.lignes = function () {
            var l = lignes.apply(this, arguments);
            if (!Array.isArray(l) || !centreAide()) return l;
            return l.map(function (x) {
                if (!x || typeof x.texte !== 'string') return x;
                var copie = {};
                Object.keys(x).forEach(function (c) { copie[c] = x[c]; });
                copie.texte = auMotDeLEcran(x.texte);
                return copie;
            });
        };
        var faite = e.atteint;
        e.atteint = function () {
            if (M().etapeCourante() !== k) return false;
            // Une étape déjà passée, choisie dans la liste, se relit : elle ne saute nulle part et ne ramène à rien.
            if (relecture()) return k < M().plusLoin();
            var page = PAGE_DE[k];
            if (page === 'dossier' && ecran() !== 'dossier') { M().allerA(ETAPE_DU_DOSSIER); return false; }
            if ((page === 'processus' || page === 'echelle') && ecran() !== page && !(faite && faite())) { M().allerA(k); return false; }
            if (!faite) return false;
            if (!faite()) { vuesAFaire[k] = true; return false; }
            var suite = premiereNonFaite();
            if (suite <= k + 1) return true;
            M().allerA(Math.min(suite, ETAPES.length - 1));
            return false;
        };
    });

    var EN_MESURE = 'd\'ouvrir le dossier d\'un·e élève, d\'y inscrire une intervention, une séance et une observation, puis de le relire';

    var DEF = {
        id: ID, etapes: ETAPES, lienSortie: 'Plus tard',
        relecture: { retour: RETOUR },
        // Trois réglages facultatifs du moteur (2 déc. 2026), que seul ce parcours emploie : sa ligne d'entrée (il n'est
        // pas au panneau, qui la compose pour les neuf autres), le verbe du geste (« clique sur »), et pas de phrase de
        // la suite (aucun parcours ne le suit).
        get entree() { return titre() + ' · ' + mots().temps; },
        verbe: 'clique sur',
        sansSuite: true,
        get objectif() { return auMotDeLEcran('À la fin de ce parcours, tu seras en mesure ' + EN_MESURE + '.'); },
        get objectifAtteint() { return auMotDeLEcran('Objectif atteint : tu es en mesure ' + EN_MESURE + '.'); }
    };

    // ---------- Le lancement, la fin ----------

    async function lancer() {
        var m = M(), h = H();
        if (!m || !h) return;
        if (m.actif()) m.fermer();
        // Le parcours se joue dans la vue : sans elle à l'écran, le chemin de son menu (les trois questions, le choix
        // d'un service, ou la vue du service).
        if (!vuePosee() || !ecran()) await h.versVue();
        // Un service déjà ouvert : le parcours part de ses dossiers, d'où que la personne le lance.
        if (serviceOuvert() && ecran() !== 'dossiers' && V()) V().aller('dossiers');
        vuesAFaire = {};
        epOuvertIci = false;
        echelleVue = aUnProcessus();
        entreeVue = false;
        window.MesureUsage?.mesurerParcours(ID, 'lance');
        // Toujours depuis sa première bulle, qui dit l'objectif ; « Continuer » mène à la première étape qui reste.
        return m.lancer(DEF, {
            depuis: 0,
            // La dernière bulle n'a pas de « Plus tard » : Échap vaut « Terminer ».
            surEchap: function () { terminer(); },
            // La vue quittée (« Vue étendue ») : le parcours se ferme. Relancé, il repartira de ce qui reste.
            verifier: vuePosee
        });
    }

    function terminer() { if (M()) M().fermer(); }

    // ---------- Les deux entrées ----------

    /** L'offre de l'écran des trois questions (posée par l'hôte de la vue). Mots fixes. */
    function offreHTML() {
        var m = mots(), esc = window.echapperHtml;
        return '<div class="carte ortho-offre-parcours" id="ortho-offre-parcours"><p>' + esc(m.offre) + '</p>'
            + '<p><button type="button" class="btn" data-action="ParcoursOrthopedagogie.lancer">' + esc(m.offreBouton) + '</button></p></div>';
    }

    window.ParcoursOrthopedagogie = Object.freeze({
        lancer: lancer,
        terminer: terminer,
        offreHTML: offreHTML,
        mots: mots,
        // Pour les essais et la liste des textes : les étapes, la définition, les repères, ce qui est fait.
        etapes: ETAPES,
        definition: DEF,
        reperes: REPERES,
        premiereNonFaite: premiereNonFaite
    });
})();
